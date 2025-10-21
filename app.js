// --- System State ---
export const state = {
    mode: 'normal',
    voiceSynthesis: true,
    energy: {
        reactor: 75,
        aux: 50,
        shields: 85
    },
    chatHistory: []
};

// --- Local Storage Persistence ---
export function saveState() {
    localStorage.setItem('cyberdeckOSState', JSON.stringify(state));
}

export function loadState() {
    const savedState = localStorage.getItem('cyberdeckOSState');
    if (savedState) {
        Object.assign(state, JSON.parse(savedState));
    }
}

// --- Clock Update ---
export function updateClock() {
    const clockElement = document.getElementById("clock");
    if (clockElement) {
        const now = new Date();
        clockElement.textContent = now.toLocaleTimeString('en-US', {
            hour12: false
        });
    }
}

// --- Audio Context ---
const audioContext = new(window.AudioContext || window.webkitAudioContext)();
let globalGain = audioContext.createGain();
globalGain.gain.value = 0.3;
globalGain.connect(audioContext.destination);

function createAmbience(type, freq, vol, withLFO = false) {
    const source = audioContext.createOscillator();
    const gain = audioContext.createGain();
    source.type = type;
    source.frequency.value = freq;
    gain.gain.value = vol;
    source.connect(gain);
    gain.connect(globalGain);
    if (withLFO) {
        const lfo = audioContext.createOscillator();
        const lfoGain = audioContext.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = 5;
        lfoGain.gain.value = 0.01;
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);
        lfo.start();
    }
    return {
        source,
        gain
    };
}

const sounds = {
    click: {
        freq: 440,
        type: 'sine',
        vol: 0.1
    },
    hover: {
        freq: 1200,
        type: 'triangle',
        vol: 0.05
    },
    wake: {
        freq: 880,
        type: 'sine',
        vol: 0.2
    },
    // We will create ambience on the fly instead of pre-creating it.
    // ambience_normal: createAmbience('sawtooth', 50, 0.02),
    // ambience_stealth: createAmbience('sine', 30, 0.03),
    // ambience_combat: createAmbience('square', 60, 0.04, true),
};

let currentAmbience = null;

export function playSound(type) {
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    const s = sounds[type];
    if (!s) return;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(globalGain);
    oscillator.type = s.type;
    oscillator.frequency.setValueAtTime(s.freq, audioContext.currentTime);
    gainNode.gain.setValueAtTime(s.vol, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.5);
}

function setAmbience(mode) {
    if (currentAmbience && currentAmbience.source) {
        currentAmbience.source.stop();
    }
    
    // Create a new ambience oscillator each time the mode changes.
    let newAmbience;
    if (mode === 'stealth') {
        newAmbience = createAmbience('sine', 30, 0.03);
    } else if (mode === 'combat') {
        newAmbience = createAmbience('square', 60, 0.04, true);
    } else { // 'normal'
        newAmbience = createAmbience('sawtooth', 50, 0.02);
    }

    newAmbience.source.start();
    currentAmbience = newAmbience;
}

// --- Operating Modes ---
export function setOperatingMode(mode) {
    state.mode = mode;
    document.documentElement.className = `dark mode-${mode}`;
    document.querySelectorAll('[id^=mode-]').forEach(b => {
        b.classList.remove('bg-primary/20', 'border-primary');
        b.classList.add('border-gray-500/50');
    });
    const activeBtn = document.getElementById(`mode-${mode}`);
    if (activeBtn) {
        activeBtn.classList.add('bg-primary/20', 'border-primary');
        activeBtn.classList.remove('border-gray-500/50');
    }
    setAmbience(mode);
    if (window.app && window.app.updateChartTheme) {
        window.app.updateChartTheme();
    }
    saveState();
}

// --- Data Visualization (Chart.js) ---
export let dataChart;

export function createChart() {
    const ctx = document.getElementById('dataChart')?.getContext('2d');
    if (!ctx) return;
    const initialData = {
        labels: Array.from({
            length: 10
        }, (_, i) => `${i*2}s`),
        datasets: [{
            label: 'Energy Fluctuations',
            data: [],
            borderColor: 'var(--primary)',
            backgroundColor: 'rgba(var(--primary-rgb), 0.1)',
            borderWidth: 2,
            tension: 0.4,
            pointBackgroundColor: 'var(--primary)',
            pointRadius: 0,
            fill: true
        }, {
            label: 'Signal Noise',
            data: [],
            borderColor: 'var(--magenta)',
            backgroundColor: 'rgba(var(--magenta-rgb), 0.1)',
            borderWidth: 2,
            tension: 0.4,
            pointBackgroundColor: 'var(--magenta)',
            pointRadius: 0,
            fill: true,
            hidden: true
        }]
    };
    const config = {
        type: 'line',
        data: initialData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    ticks: {
                        color: 'rgba(255,255,255,0.5)'
                    },
                    grid: {
                        color: 'rgba(255,255,255,0.1)'
                    }
                },
                y: {
                    ticks: {
                        color: 'rgba(255,255,255,0.5)'
                    },
                    grid: {
                        color: 'rgba(255,255,255,0.1)'
                    },
                    beginAtZero: true
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: 'rgba(255,255,255,0.8)'
                    }
                }
            },
            animation: {
                duration: 500
            }
        }
    };
    dataChart = new Chart(ctx, config);
}

export function updateChartData() {
    if (!dataChart) return;
    dataChart.data.datasets.forEach(dataset => {
        const newData = Math.random() * 100;
        dataset.data.push(newData);
        if (dataset.data.length > 10) {
            dataset.data.shift();
        }
    });
    dataChart.update('none');
}

export function updateChartTheme() {
    if (!dataChart) return;
    const style = getComputedStyle(document.body);
    dataChart.data.datasets[0].borderColor = style.getPropertyValue('--primary').trim();
    dataChart.data.datasets[1].borderColor = style.getPropertyValue('--magenta').trim();
    dataChart.data.datasets[0].pointBackgroundColor = style.getPropertyValue('--primary').trim();
    dataChart.data.datasets[1].pointBackgroundColor = style.getPropertyValue('--magenta').trim();
    // Note: This relies on CSS variables being hex codes.
    const primaryColor = style.getPropertyValue('--primary').trim().substring(1);
    const primaryRgb = parseInt(primaryColor.slice(0,2), 16) + ',' + parseInt(primaryColor.slice(2,4), 16) + ',' + parseInt(primaryColor.slice(4,6), 16);
    dataChart.data.datasets[0].backgroundColor = `rgba(${primaryRgb}, 0.1)`;

    const magentaColor = style.getPropertyValue('--magenta').trim().substring(1);
    const magentaRgb = parseInt(magentaColor.slice(0,2), 16) + ',' + parseInt(magentaColor.slice(2,4), 16) + ',' + parseInt(magentaColor.slice(4,6), 16);
    dataChart.data.datasets[1].backgroundColor = `rgba(${magentaRgb}, 0.1)`;
    
    dataChart.update();
}

// --- AI Core ---
export function updateAICore() {
    const aiVoiceBtn = document.getElementById('ai-voice-btn');
    if (!aiVoiceBtn) return;
    if (state.voiceSynthesis) {
        aiVoiceBtn.innerHTML = `<span class="material-symbols-outlined text-base">volume_up</span> Voice Synthesis: ON`;
    } else {
        aiVoiceBtn.innerHTML = `<span class="material-symbols-outlined text-base">volume_off</span> Voice Synthesis: OFF`;
    }
}

export function speak(text) {
    if (state.voiceSynthesis && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = speechSynthesis.getVoices().find(v => v.name.includes("Google US English") || v.lang === "en-US") || speechSynthesis.getVoices()[0];
        utterance.pitch = 0.8;
        utterance.rate = 1.1;
        utterance.volume = 0.8;
        speechSynthesis.speak(utterance);
    }
}

let chat; // Will be initialized later

export function initAI() {
    // CRITICAL: Do NOT commit your real API key to a public repository.
    // Replace this with your actual key for local testing only.
    const API_KEY = "PASTE_YOUR_GEMINI_API_KEY_HERE"; // e.g., "AIzaSy..."
    const genAI = new google.generativeai.GoogleGenerativeAI(API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    chat = model.startChat({
        history: [
          {
            role: "user",
            parts: "You are the onboard AI for a futuristic starship, the 'Cyberdeck'. Your name is 'CORE'. You are assisting the Commander. Keep your responses concise, thematic, and slightly robotic, like a sci-fi computer. Never break character.",
          },
          {
            role: "model",
            parts: "Acknowledged. CORE online. Awaiting command.",
          },
        ],
        generationConfig: {
          maxOutputTokens: 100,
        },
    });
}

export async function getAiResponse(userInput) {
    // First, check for local commands that change the UI state
     const input = userInput.toLowerCase();
     if (input.startsWith("mode ")) {
         const newMode = input.split(' ').pop();
         if (['normal', 'stealth', 'combat'].includes(newMode)) {
             setOperatingMode(newMode);
             return `Affirmative. Operating mode shifted to ${newMode}.`;
         }
         return "Invalid mode parameter. Available modes: normal, stealth, combat.";
     }

    if (!chat) {
        console.error("AI Chat not initialized.");
        return "Intelligence core is offline. Awaiting initialization signal.";
    }

    // If it's not a local command, send it to the Gemini API
    try {
        const result = await chat.sendMessage(userInput);
        const response = await result.response;
        const text = response.text();
        return text;
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "Connection to intelligence core lost. Please check neural link.";
    }
}

export function addLogMessage(message, sender = 'USER', logContainerId = 'mission-log') {
    const logContainer = document.getElementById(logContainerId);
    if (!logContainer) return;

    const p = document.createElement('p');
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
    if (sender === 'AI') {
        p.innerHTML = `<span class="text-magenta glow-magenta">[AI RESPONSE]:</span> ${message}`;
        p.className = 'ai-chat-bubble p-2 rounded-md';
        speak(message);
    } else {
        p.innerHTML = `<span class="text-primary">[${timestamp}]</span> <span class="text-neon-green">[USER]:</span> ${message}`;
    }
    const logContent = logContainer.querySelector('.space-y-3') || logContainer;
    logContent.appendChild(p);
    logContainer.scrollTop = logContainer.scrollHeight;

    // Only save USER and AI messages to the persistent chat history
    if (sender === 'USER' || sender === 'AI') {
        state.chatHistory.push({ sender, message, timestamp });
        if (state.chatHistory.length > 50) state.chatHistory.shift(); // Limit history
        saveState();
    }
}

export function renderLog(logContainerId) {
    const logContainer = document.getElementById(logContainerId);
    if (!logContainer) return;

    const logContent = logContainer.querySelector('.space-y-3') || logContainer;
    if (!logContent) return;

    // logContent.innerHTML = ''; // We will now append instead of clearing
    state.chatHistory.forEach(msg => {
        const p = document.createElement('p');
        if (msg.sender === 'AI') {
            p.innerHTML = `<span class="text-magenta glow-magenta">[AI RESPONSE]:</span> ${msg.message}`;
        } else {
            p.innerHTML = `<span class="text-primary">[${msg.timestamp}]</span> <span class="text-neon-green">[USER]:</span> ${msg.message}`;
        }
        logContent.appendChild(p);
    });
    logContainer.scrollTop = logContainer.scrollHeight;
}

// --- Sleep Mode ---
let sleepTimeout;
const sleepOverlay = document.getElementById('sleep-mode-overlay');
const mainContent = document.querySelector('.relative.z-10');

export function wakeSystem() {
    if (sleepOverlay.style.display === 'flex') {
        sleepOverlay.style.display = 'none';
        mainContent.style.filter = 'none';
        if (currentAmbience && currentAmbience.source) currentAmbience.source.stop();
        setAmbience(state.mode);
        playSound('wake');
    }
}

export function sleepSystem() {
    sleepOverlay.style.display = 'flex';
    mainContent.style.filter = 'blur(5px) brightness(0.5)';
    if (currentAmbience && currentAmbience.source) currentAmbience.source.stop();
}

export function resetSleepTimer() {
    wakeSystem();
    clearTimeout(sleepTimeout);
    sleepTimeout = setTimeout(sleepSystem, 60000); // 60 seconds idle
}

// --- Event Listeners & Initialization ---
export function initGlobalListeners() {
    document.body.addEventListener('click', () => { if (audioContext.state === 'suspended') audioContext.resume() }, { once: true });
    document.querySelectorAll('a, button, input[type="range"]').forEach(el => {
        el.addEventListener('click', () => playSound('click'));
        el.addEventListener('mouseover', () => playSound('hover'));
    });

    document.getElementById('mode-normal').addEventListener('click', () => setOperatingMode('normal'));
    document.getElementById('mode-stealth').addEventListener('click', () => setOperatingMode('stealth'));
    document.getElementById('mode-combat').addEventListener('click', () => setOperatingMode('combat'));
    setOperatingMode(state.mode);

    document.addEventListener('mousemove', resetSleepTimer);
    document.addEventListener('keypress', resetSleepTimer);
}