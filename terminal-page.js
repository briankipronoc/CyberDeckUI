export function initTerminalPage() {
    const commandInput = document.getElementById('command-input');
    const diagnosticsMeters = document.querySelectorAll('#diagnostics > div > div');
    const terminalLog = document.getElementById('terminal-log');
    const voiceBtn = document.getElementById('voice-command-btn');

    let idleTimer;
    function resetIdleTimer() {
        clearTimeout(idleTimer);
        if (window.app && window.app.resetSleepTimer) {
            window.app.resetSleepTimer();
        } else {
            idleTimer = setTimeout(goToSleep, 60000);
        }
    }
    function goToSleep() {
        const sleepLog = document.createElement('div');
        sleepLog.innerHTML = `<p class="text-cyan-500 text-shadow-glow-cyan text-base font-normal leading-normal">[SYSTEM] Entering sleep mode..."</p>`;
        if (terminalLog && terminalLog.firstElementChild) {
            terminalLog.firstElementChild.appendChild(sleepLog);
            terminalLog.scrollTop = terminalLog.scrollHeight;
        }
    }

    if (commandInput) {
        commandInput.addEventListener('input', () => {
            resetIdleTimer();
            const commandLength = commandInput.value.length;
            const meter1Width = Math.min(100, commandLength * 5);
            const meter2Width = Math.min(100, Math.max(0, commandLength - 10) * 8);
            const meter3Width = Math.min(100, Math.max(0, commandLength - 20) * 10);
            if (diagnosticsMeters[0]) diagnosticsMeters[0].style.width = `${meter1Width}%`;
            if (diagnosticsMeters[1]) diagnosticsMeters[1].style.width = `${meter2Width}%`;
            if (diagnosticsMeters[2]) diagnosticsMeters[2].style.width = `${meter3Width}%`;
            if (commandLength > 0 && window.app && window.app.playSound) {
                window.app.playSound('click');
            }
        });
    }

    async function handleCommand() {
        const userMessage = commandInput.value.trim();
        if (userMessage) {
            if (window.app && window.app.addLogMessage) {
                window.app.addLogMessage(userMessage, 'USER', 'terminal-log');
            }
            commandInput.value = '';
            diagnosticsMeters.forEach(meter => meter.style.width = '0%');

            const aiMessage = (window.app && window.app.getAiResponse) ? await window.app.getAiResponse(userMessage) : "AI offline.";
            if (window.app && window.app.addLogMessage) {
                window.app.addLogMessage(aiMessage, 'AI', 'terminal-log');
            }
        }
    }

    if (commandInput) {
        commandInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleCommand();
        });
    }

    if (voiceBtn) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.lang = 'en-US';
            recognition.interimResults = false;
            let isListening = false;

            voiceBtn.addEventListener('click', () => {
                if (isListening) return;
                recognition.start();
            });

            recognition.onstart = () => {
                isListening = true;
                if (window.app && window.app.addLogMessage) window.app.addLogMessage('Listening...', 'SYSTEM', 'terminal-log');
            };

            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                commandInput.value = transcript;
                handleCommand();
            };

            recognition.onend = () => {
                isListening = false;
            };

            recognition.onerror = (event) => {
                isListening = false;
                if (window.app && window.app.addLogMessage) {
                    window.app.addLogMessage(`Speech recognition error: ${event.error}`, 'ERROR', 'terminal-log');
                }
            };
        } else {
            voiceBtn.style.display = 'none';
        }
    }

    const logContent = terminalLog.querySelector('.space-y-3');
    if (window.app && window.app.state && window.app.state.chatHistory.length > 0 && logContent.childElementCount <= 7) {
        window.app.renderLog('terminal-log');
    }

    document.addEventListener('mousemove', resetIdleTimer);
    document.addEventListener('keypress', resetIdleTimer);
    resetIdleTimer();
}