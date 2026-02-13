let display = document.getElementById("display");
let historyDisplay = document.getElementById("history");
let historyPanel = document.getElementById("historyPanel");
let historyList = document.getElementById("historyList");

let currentValue = "0";
let previousValue = "";
let operation = null;
let shouldResetDisplay = false;
let calculationHistory = [];
let currentMode = "basic";
let modalCallback = null;

window.addEventListener('DOMContentLoaded', () => {
    loadHistory();
    loadTheme();
    updateDisplay();
    setupKeyboardSupport();
});

// Atualiza o display
function updateDisplay() {
    display.value = currentValue;
}

// Adiciona valor ao display
function appendValue(value) {
    if (shouldResetDisplay) {
        currentValue = "";
        shouldResetDisplay = false;
    }
    
    if (currentValue === "0" && value !== ".") {
        currentValue = value;
    } else if (value === "." && currentValue.includes(".")) {
        return;
    } else {
        currentValue += value;
    }
    
    updateDisplay();
    updateHistory(currentValue);
}

function appendFunction(func) {
    if (shouldResetDisplay) {
        currentValue = "";
        shouldResetDisplay = false;
    }
    
    if (currentValue === "0") {
        currentValue = func;
    } else {
        currentValue += func;
    }
    
    updateDisplay();
    updateHistory(currentValue);
}

function clearAll() {
    currentValue = "0";
    previousValue = "";
    operation = null;
    historyDisplay.textContent = "";
    updateDisplay();
}

function deleteLast() {
    if (currentValue.length > 1) {
        currentValue = currentValue.slice(0, -1);
    } else {
        currentValue = "0";
    }
    updateDisplay();
}

function toggleSign() {
    if (currentValue !== "0") {
        if (currentValue.startsWith("-")) {
            currentValue = currentValue.substring(1);
        } else {
            currentValue = "-" + currentValue;
        }
        updateDisplay();
    }
}

function calculateResult() {
    try {
        let expression = currentValue;
        let originalExpression = expression;
        
        expression = expression.replace(/×/g, '*');
        expression = expression.replace(/÷/g, '/');
        expression = expression.replace(/\^/g, '**');
        
        expression = prepareExpression(expression);
        
        let result = eval(expression);
        
        if (typeof result === 'number') {
            result = Math.round(result * 100000000000) / 100000000000;
            
            addToHistory(originalExpression, result);
            
            currentValue = result.toString();
            shouldResetDisplay = true;
            updateDisplay();
            historyDisplay.textContent = originalExpression + " =";
            
            showNotification('Cálculo realizado!', 'success');
        }
    } catch (error) {
        currentValue = "Erro";
        updateDisplay();
        showNotification('Erro na expressão!', 'error');
        setTimeout(() => {
            currentValue = "0";
            updateDisplay();
        }, 1500);
    }
}

function prepareExpression(expr) {

    expr = expr.replace(/sin\(/g, 'Math.sin(toRadians(');
    expr = expr.replace(/cos\(/g, 'Math.cos(toRadians(');
    expr = expr.replace(/tan\(/g, 'Math.tan(toRadians(');
    

    expr = expr.replace(/log\(/g, 'Math.log10(');
    expr = expr.replace(/ln\(/g, 'Math.log(');
    expr = expr.replace(/sqrt\(/g, 'Math.sqrt(');
    

    let openCount = (expr.match(/toRadians\(/g) || []).length;
    for (let i = 0; i < openCount; i++) {
        if (expr.lastIndexOf(')') < expr.length - 1) {
            expr += ')';
        }
    }
    
    return expr;
}


function toRadians(degrees) {
    return degrees * Math.PI / 180;
}


function factorial() {
    try {
        let num = parseInt(currentValue);
        if (num < 0) {
            currentValue = "Erro";
            updateDisplay();
            return;
        }
        
        let result = 1;
        for (let i = 2; i <= num; i++) {
            result *= i;
        }
        
        addToHistory(num + "!", result);
        currentValue = result.toString();
        shouldResetDisplay = true;
        updateDisplay();
    } catch (error) {
        currentValue = "Erro";
        updateDisplay();
    }
}


function updateHistory(value) {
    historyDisplay.textContent = value;
}


function addToHistory(expression, result) {
    const historyItem = {
        expression: expression,
        result: result,
        timestamp: new Date().toLocaleString()
    };
    
    calculationHistory.unshift(historyItem);
    

    if (calculationHistory.length > 50) {
        calculationHistory.pop();
    }
    
    saveHistory();
    renderHistory();
}


function renderHistory() {
    historyList.innerHTML = "";
    
    if (calculationHistory.length === 0) {
        historyList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">Nenhum cálculo ainda</p>';
        return;
    }
    
    calculationHistory.forEach((item, index) => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <div class="expression">${item.expression}</div>
            <div class="result">= ${item.result}</div>
            <div style="font-size: 10px; color: var(--text-secondary); margin-top: 5px;">${item.timestamp}</div>
        `;
        
        historyItem.onclick = () => {
            currentValue = item.result.toString();
            updateDisplay();
            toggleHistory();
        };
        
        historyList.appendChild(historyItem);
    });
}


function saveHistory() {
    localStorage.setItem('calculatorHistory', JSON.stringify(calculationHistory));
}


function loadHistory() {
    const saved = localStorage.getItem('calculatorHistory');
    if (saved) {
        calculationHistory = JSON.parse(saved);
        renderHistory();
    }
}


function clearHistory() {
    showModal(
        'Limpar Histórico',
        'Deseja realmente limpar todo o histórico de cálculos?',
        () => {
            calculationHistory = [];
            saveHistory();
            renderHistory();
            showNotification('Histórico limpo com sucesso!', 'success');
        }
    );
}


function toggleHistory() {
    historyPanel.classList.toggle('active');
}


function setMode(mode) {
    currentMode = mode;
    
    const basicButtons = document.getElementById('basicButtons');
    const scientificButtons = document.getElementById('scientificButtons');
    const modeBtns = document.querySelectorAll('.mode-btn');
    
    modeBtns.forEach(btn => btn.classList.remove('active'));
    
    if (mode === 'scientific') {
        basicButtons.style.display = 'none';
        scientificButtons.style.display = 'grid';
        modeBtns[1].classList.add('active');
    } else {
        basicButtons.style.display = 'grid';
        scientificButtons.style.display = 'none';
        modeBtns[0].classList.add('active');
    }
}


function toggleTheme() {
    const html = document.documentElement;
    const themeBtn = document.getElementById('themeBtn');
    const currentTheme = html.getAttribute('data-theme');
    
    if (currentTheme === 'light') {
        html.removeAttribute('data-theme');
        themeBtn.innerHTML = '<span class="icon">🌙</span>';
        localStorage.setItem('theme', 'dark');
    } else {
        html.setAttribute('data-theme', 'light');
        themeBtn.innerHTML = '<span class="icon">☀️</span>';
        localStorage.setItem('theme', 'light');
    }
}


function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    const html = document.documentElement;
    const themeBtn = document.getElementById('themeBtn');
    
    if (savedTheme === 'light') {
        html.setAttribute('data-theme', 'light');
        themeBtn.innerHTML = '<span class="icon">☀️</span>';
    } else {
        themeBtn.innerHTML = '<span class="icon">🌙</span>';
    }
}


function setupKeyboardSupport() {
    document.addEventListener('keydown', (e) => {
        // Números e operadores
        if (e.key >= '0' && e.key <= '9') {
            appendValue(e.key);
        } else if (e.key === '.') {
            appendValue('.');
        } else if (e.key === '+') {
            appendValue('+');
        } else if (e.key === '-') {
            appendValue('-');
        } else if (e.key === '*') {
            appendValue('*');
        } else if (e.key === '/') {
            e.preventDefault();
            appendValue('/');
        } else if (e.key === '%') {
            appendValue('%');
        }
        

        else if (e.key === 'Enter' || e.key === '=') {
            e.preventDefault();
            calculateResult();
        } else if (e.key === 'Escape' || e.key === 'c') {
            clearAll();
        } else if (e.key === 'Backspace') {
            deleteLast();
        } else if (e.key === '(' || e.key === ')') {
            appendFunction(e.key);
        }
    });
}


document.addEventListener('keydown', (e) => {

    if ((e.ctrlKey || e.metaKey) && e.key === 'h') {
        e.preventDefault();
        toggleHistory();
    }
    

    if ((e.ctrlKey || e.metaKey) && e.key === 't') {
        e.preventDefault();
        toggleTheme();
    }
    

    if ((e.ctrlKey || e.metaKey) && e.key === 'm') {
        e.preventDefault();
        setMode(currentMode === 'basic' ? 'scientific' : 'basic');
    }
});


document.addEventListener('click', (e) => {
    if (historyPanel.classList.contains('active')) {
        if (!historyPanel.contains(e.target) && !e.target.classList.contains('history-toggle')) {
            toggleHistory();
        }
    }
});


document.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', function(e) {
        const ripple = document.createElement('span');
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        ripple.classList.add('ripple');
        
        this.appendChild(ripple);
        
        setTimeout(() => ripple.remove(), 600);
    });
});


let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault();
    }
    lastTouchEnd = now;
}, false);


function playSound(type) {
  
}


console.log('%c Calculadora Científica Avançada ', 'background: #00d4ff; color: white; font-size: 20px; padding: 10px;');
console.log('%c Atalhos de Teclado: ', 'background: #16213e; color: white; font-size: 14px; padding: 5px;');
console.log('• Números e operadores: digite normalmente');
console.log('• Enter/=: calcular');
console.log('• Escape/C: limpar');
console.log('• Backspace: deletar');
console.log('• Ctrl+H: histórico');
console.log('• Ctrl+T: tema');
console.log('• Ctrl+M: modo científico');

// ================================
// FUNÇÕES DO MODAL
// ================================

function showModal(title, message, onConfirm) {
    const modalOverlay = document.getElementById('modalOverlay');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessage = document.getElementById('modalMessage');
    
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modalCallback = onConfirm;
    
    modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    const modalOverlay = document.getElementById('modalOverlay');
    modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
    modalCallback = null;
}

function confirmModal() {
    if (modalCallback) {
        modalCallback();
    }
    closeModal();
}

document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'modalOverlay') {
        closeModal();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('modalOverlay').classList.contains('active')) {
        closeModal();
    }
});

// ================================
// SISTEMA DE NOTIFICAÇÕES
// ================================

function showNotification(message, type = 'info') {
    // Remove notificação anterior se existir
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const icons = {
        success: '✓',
        error: '✕',
        info: 'ℹ',
        warning: '⚠'
    };
    
    notification.innerHTML = `
        <div class="notification-icon">${icons[type] || icons.info}</div>
        <div class="notification-message">${message}</div>
    `;
    
    document.body.appendChild(notification);
    
    // Anima entrada
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Remove após 3 segundos
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Adiciona estilos de notificação dinamicamente
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--bg-calculator);
        padding: 16px 20px;
        border-radius: 12px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
        display: flex;
        align-items: center;
        gap: 12px;
        z-index: 10000;
        transform: translateX(400px);
        opacity: 0;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        border-left: 4px solid var(--accent-color);
        max-width: 350px;
    }
    
    .notification.show {
        transform: translateX(0);
        opacity: 1;
    }
    
    .notification-icon {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        font-weight: bold;
        flex-shrink: 0;
    }
    
    .notification-success {
        border-left-color: #48bb78;
    }
    
    .notification-success .notification-icon {
        background: #48bb78;
        color: white;
    }
    
    .notification-error {
        border-left-color: #f56565;
    }
    
    .notification-error .notification-icon {
        background: #f56565;
        color: white;
    }
    
    .notification-info {
        border-left-color: #4299e1;
    }
    
    .notification-info .notification-icon {
        background: #4299e1;
        color: white;
    }
    
    .notification-warning {
        border-left-color: #ed8936;
    }
    
    .notification-warning .notification-icon {
        background: #ed8936;
        color: white;
    }
    
    .notification-message {
        color: var(--text-primary);
        font-size: 14px;
        line-height: 1.4;
    }
    
    @media (max-width: 600px) {
        .notification {
            right: 10px;
            left: 10px;
            max-width: none;
        }
    }
`;
document.head.appendChild(notificationStyles);