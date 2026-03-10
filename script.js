(function () {
    'use strict';

    const displayCurrent = document.getElementById('display-current');
    const displayHistory = document.getElementById('display-history');
    const displayEl      = document.getElementById('display');
    const buttons        = document.querySelectorAll('.btn');

    let currentValue   = '0';
    let previousValue  = '';
    let operator       = null;
    let shouldReset    = false;
    let lastEquals     = false;

    function formatDisplay(value) {
        if (value === 'Error') return 'Error';

        const num = parseFloat(value);
        if (isNaN(num)) return '0';

        if (!value.includes('.') && Number.isInteger(num) && Math.abs(num) < 1e15) {
            return num.toLocaleString('en-US');
        }

        const parts = value.split('.');
        const intPart = parseInt(parts[0], 10);
        const formattedInt = isNaN(intPart) ? '0' : intPart.toLocaleString('en-US');

        return formattedInt + '.' + (parts[1] || '');
    }

    function updateDisplay() {
        const formatted = formatDisplay(currentValue);
        displayCurrent.textContent = formatted;

        displayCurrent.classList.remove('shrink', 'shrink-more');
        if (formatted.length > 14) {
            displayCurrent.classList.add('shrink-more');
        } else if (formatted.length > 9) {
            displayCurrent.classList.add('shrink');
        }
    }

    function updateHistory() {
        if (operator && previousValue !== '') {
            const opSymbol = { '/': '÷', '*': '×', '-': '−', '+': '+' }[operator] || operator;
            displayHistory.textContent = `${formatDisplay(previousValue)} ${opSymbol}`;
        } else {
            displayHistory.textContent = '';
        }
    }

    function flashResult() {
        displayCurrent.classList.remove('flash');
        void displayCurrent.offsetWidth;
        displayCurrent.classList.add('flash');
    }

    function shakeDisplay() {
        displayEl.classList.remove('shake');
        void displayEl.offsetWidth;
        displayEl.classList.add('shake');
    }

    function inputNumber(num) {
        if (shouldReset) {
            currentValue = num;
            shouldReset  = false;
        } else {
            if (currentValue === '0' && num !== '.') {
                currentValue = num;
            } else {
                if (currentValue.replace(/[^0-9]/g, '').length >= 15) return;
                currentValue += num;
            }
        }
        lastEquals = false;
        updateDisplay();
    }

    function inputDecimal() {
        if (shouldReset) {
            currentValue = '0.';
            shouldReset  = false;
            lastEquals   = false;
            updateDisplay();
            return;
        }
        if (currentValue.includes('.')) return;
        currentValue += '.';
        lastEquals = false;
        updateDisplay();
    }

    function inputOperator(op) {
        if (operator && !shouldReset && !lastEquals) {
            calculate();
        }
        previousValue = currentValue;
        operator      = op;
        shouldReset   = true;
        lastEquals    = false;
        updateHistory();
        highlightOperator(op);
    }

    function calculate() {
        if (!operator || previousValue === '') return;

        const prev = parseFloat(previousValue);
        const curr = parseFloat(currentValue);
        let result;

        switch (operator) {
            case '+': result = prev + curr; break;
            case '-': result = prev - curr; break;
            case '*': result = prev * curr; break;
            case '/':
                if (curr === 0) {
                    currentValue  = 'Error';
                    previousValue = '';
                    operator      = null;
                    shouldReset   = true;
                    lastEquals    = true;
                    shakeDisplay();
                    updateDisplay();
                    updateHistory();
                    clearOperatorHighlight();
                    return;
                }
                result = prev / curr;
                break;
            default: return;
        }

        result = parseFloat(result.toPrecision(12));

        displayHistory.textContent = `${formatDisplay(previousValue)} ${{ '/': '÷', '*': '×', '-': '−', '+': '+' }[operator]} ${formatDisplay(currentValue)} =`;

        currentValue  = String(result);
        previousValue = '';
        operator      = null;
        shouldReset   = true;
        lastEquals    = true;

        flashResult();
        updateDisplay();
        clearOperatorHighlight();
    }

    function clearAll() {
        currentValue  = '0';
        previousValue = '';
        operator      = null;
        shouldReset   = false;
        lastEquals    = false;
        updateDisplay();
        updateHistory();
        clearOperatorHighlight();
    }

    function toggleSign() {
        if (currentValue === '0' || currentValue === 'Error') return;
        currentValue = String(parseFloat(currentValue) * -1);
        updateDisplay();
    }

    function inputPercent() {
        if (currentValue === 'Error') return;
        currentValue = String(parseFloat(currentValue) / 100);
        updateDisplay();
    }

    function highlightOperator(op) {
        clearOperatorHighlight();
        const opMap = { '/': 'btn-divide', '*': 'btn-multiply', '-': 'btn-subtract', '+': 'btn-add' };
        const btnId = opMap[op];
        if (btnId) {
            document.getElementById(btnId).classList.add('active');
        }
    }

    function clearOperatorHighlight() {
        document.querySelectorAll('.btn-operator').forEach(btn => btn.classList.remove('active'));
    }

    function triggerRipple(btn, e) {
        const rect = btn.getBoundingClientRect();
        let x, y;
        if (e && e.clientX) {
            x = ((e.clientX - rect.left) / rect.width) * 100;
            y = ((e.clientY - rect.top) / rect.height) * 100;
        } else {
            x = 50;
            y = 50;
        }
        btn.style.setProperty('--ripple-x', x + '%');
        btn.style.setProperty('--ripple-y', y + '%');
        btn.classList.remove('ripple');
        void btn.offsetWidth;
        btn.classList.add('ripple');
        setTimeout(() => btn.classList.remove('ripple'), 600);
    }

    function handleButton(btn, e) {
        const action = btn.dataset.action;
        const value  = btn.dataset.value;

        triggerRipple(btn, e);

        switch (action) {
            case 'number':   inputNumber(value); break;
            case 'decimal':  inputDecimal();     break;
            case 'operator': inputOperator(value); break;
            case 'equals':   calculate();        break;
            case 'clear':    clearAll();          break;
            case 'sign':     toggleSign();        break;
            case 'percent':  inputPercent();      break;
        }
    }

    buttons.forEach(btn => {
        btn.addEventListener('click', (e) => handleButton(btn, e));
    });

    const keyMap = {
        '0': 'btn-0', '1': 'btn-1', '2': 'btn-2', '3': 'btn-3',
        '4': 'btn-4', '5': 'btn-5', '6': 'btn-6', '7': 'btn-7',
        '8': 'btn-8', '9': 'btn-9', '.': 'btn-decimal',
        '+': 'btn-add', '-': 'btn-subtract',
        '*': 'btn-multiply', '/': 'btn-divide',
        'Enter': 'btn-equals', '=': 'btn-equals',
        'Escape': 'btn-clear', 'Delete': 'btn-clear',
        '%': 'btn-percent'
    };

    document.addEventListener('keydown', (e) => {
        const btnId = keyMap[e.key];
        if (!btnId) {
            if (e.key === 'Backspace') {
                e.preventDefault();
                if (currentValue === 'Error') {
                    clearAll();
                    return;
                }
                if (currentValue.length > 1) {
                    currentValue = currentValue.slice(0, -1);
                } else {
                    currentValue = '0';
                }
                updateDisplay();
                return;
            }
            return;
        }

        e.preventDefault();
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.classList.add('keyboard-press');
            setTimeout(() => btn.classList.remove('keyboard-press'), 120);
            handleButton(btn, null);
        }
    });

    updateDisplay();
})();
