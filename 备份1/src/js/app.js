import { Storage } from './storage.js';
import { BonsaiCanvas } from './canvas.js';
import { PrecisionTimer } from './timer.js';

class NatureBonsaiApp {
    constructor() {
        this.state = 'LOGIN';
        this.user = Storage.getUser();
        this.canvas = null;
        this.timer = null;
        this.focusDuration = 25 * 60;
        this.clockInterval = null;
        this.todos = Storage.getTodos();
        this.init();
    }

    init() {
        this.render();
        this.startRealTimeClock();
    }

    startRealTimeClock() {
        this.clockInterval = setInterval(() => {
            const timeEl = document.getElementById('real-time');
            const dateEl = document.getElementById('real-date');
            if (timeEl && dateEl) {
                const now = new Date();
                timeEl.innerText = now.toLocaleTimeString('en-US', { hour12: false });
                dateEl.innerText = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' });
            }
        }, 1000);
    }

    setState(newState) {
        this.state = newState;
        this.render();
    }

    startFocus() {
        this.setState('GROWING');
        this.canvas.setState('GROWING');
        this.timer = new PrecisionTimer(
            this.focusDuration,
            (tickData) => {
                this.updateTimerUI(tickData);
                this.canvas.setProgress(tickData.progress);
            },
            () => this.flourish()
        );
        this.timer.start();
    }

    requestCancel() {
        if (this.timer) this.timer.pause();
        this.setState('CONFIRM_CANCEL');
    }

    resumeFocus() {
        if (this.timer) this.timer.resume();
        this.setState('GROWING');
    }

    flourish() {
        this.setState('FLOURISHING');
        this.canvas.setState('FLOURISHING');
        Storage.updateStats(Math.floor(this.focusDuration / 60), true);
        Storage.addRecord(this.focusDuration, 'FLOURISHING');
    }

    wither() {
        this.setState('WITHERED');
        this.canvas.setState('WITHERED');
        if (this.timer) this.timer.stop();
        Storage.addRecord(0, 'WITHERED');
    }

    reset() {
        this.setState('DASHBOARD');
        if (this.timer) this.timer.stop();
        if (this.canvas) {
            this.canvas.setProgress(0);
            this.canvas.setState('SEED');
        }
    }

    render() {
        const app = document.getElementById('app');
        if (!this.user && this.state !== 'LOGIN') {
            this.state = 'LOGIN';
        }
        switch (this.state) {
            case 'LOGIN':
                app.innerHTML = this.getLoginHTML();
                this.bindLoginEvents();
                break;
            default:
                app.innerHTML = this.getMainHTML();
                this.bindMainEvents();
                this.updateDashboardStats();
                this.renderTodos();
                this.initCanvas();
                break;
        }
    }

    getLoginHTML() {
        return `
            <div class="flex flex-col items-center justify-center min-h-screen p-6 relative z-10">
                <div class="glass-panel w-full max-w-md p-10 text-center">
                    <div class="text-6xl mb-4">🌱</div>
                    <h1 class="text-3xl font-black mb-8 text-slate-800 font-title tracking-wide">Bonsai Time</h1>
                    <div class="space-y-6 text-left">
                        <div>
                            <label class="block text-xs font-bold text-slate-500 uppercase mb-2">Phone Number</label>
                            <input id="phone" type="text" placeholder="Enter your number" 
                                class="w-full bg-white/60 border border-slate-200 p-3 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-green-400 transition-all">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-500 uppercase mb-2">Verification Code</label>
                            <div class="flex gap-2">
                                <input id="otp" type="text" placeholder="0000" 
                                    class="flex-1 bg-white/60 border border-slate-200 p-3 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-green-400 transition-all">
                                <button id="btn-otp" class="px-5 bg-slate-100 border border-slate-200 rounded-xl hover:bg-slate-200 font-bold text-slate-600 transition-colors text-sm">GET OTP</button>
                            </div>
                        </div>
                        <button id="btn-login" class="w-full bg-green-500 text-white font-bold py-4 rounded-xl hover:bg-green-600 transition-all shadow-lg shadow-green-500/30 transform active:scale-95 text-lg mt-2">
                            Access System
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    getMainHTML() {
        const stats = Storage.getStats();
        return `
            <div class="relative w-full h-full flex flex-col items-center justify-center">
                <div class="absolute top-6 left-6 z-10 glass-panel px-6 py-4 pointer-events-none w-80">
                    <div id="real-time" class="text-3xl font-black text-slate-800 font-title tracking-tight drop-shadow-sm">00:00:00</div>
                    <div id="real-date" class="text-sm font-bold text-slate-500 uppercase tracking-wide mt-1">Loading Date...</div>
                </div>

                <div class="absolute top-32 left-6 z-10 glass-panel p-5 w-80 max-h-[50vh] flex flex-col pointer-events-auto shadow-sm">
                    <h2 class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-200/60 pb-2">To-Do List</h2>
                    <ul id="todo-list" class="flex-1 overflow-y-auto space-y-2 mb-3 pr-1"></ul>
                    <div class="flex gap-2">
                        <input id="todo-input" type="text" placeholder="Task..." class="flex-1 bg-white/50 border border-slate-200 p-2 rounded-lg text-sm outline-none focus:ring-1 focus:ring-green-400">
                        <input id="todo-time" type="number" placeholder="Min" class="w-16 bg-white/50 border border-slate-200 p-2 rounded-lg text-sm outline-none focus:ring-1 focus:ring-green-400">
                        <button id="btn-add-todo" class="px-3 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition-colors">+</button>
                    </div>
                </div>

                <div class="absolute top-6 right-6 z-10 glass-panel px-6 py-4 min-w-[200px] pointer-events-none">
                    <h2 class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-200/60 pb-2">Your Forest</h2>
                    <div class="space-y-3">
                        <div class="flex justify-between items-center">
                            <span class="text-sm text-slate-600 font-bold">Today</span>
                            <span class="text-lg font-black text-green-600"><span id="stat-today">${stats.todayMinutes}</span>m</span>
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-sm text-slate-600 font-bold">Total</span>
                            <span class="text-lg font-black text-blue-600"><span id="stat-total">${stats.totalMinutes}</span>m</span>
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-sm text-slate-600 font-bold">Trees</span>
                            <span class="text-lg font-black text-amber-500"><span id="stat-trees">${stats.treesGrown}</span> 🌳</span>
                        </div>
                    </div>
                </div>

                <div class="absolute inset-0 w-full h-full z-0 overflow-hidden">
                    <canvas id="bonsai-canvas" class="w-full h-full"></canvas>
                </div>

                ${this.state === 'CONFIRM_CANCEL' ? `
                    <div class="absolute inset-0 flex items-center justify-center bg-white/20 backdrop-blur-md z-50 pointer-events-auto">
                        <div class="text-center p-8 glass-panel border border-slate-300 shadow-2xl scale-in">
                            <div class="text-5xl mb-4">🤔</div>
                            <h3 class="text-slate-800 text-2xl font-black mb-2">Give up now?</h3>
                            <p class="text-slate-500 font-bold mb-8">Your tree is growing well. It will wither if you stop.</p>
                            <div class="flex gap-4 justify-center">
                                <button onclick="window.app.resumeFocus()" class="px-6 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 shadow-lg active:scale-95 transition-all">Keep Growing</button>
                                <button onclick="window.app.wither()" class="px-6 py-3 bg-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-300 active:scale-95 transition-all">Yes, Quit</button>
                            </div>
                        </div>
                    </div>
                ` : ''}

                ${this.state === 'WITHERED' ? `
                    <div class="absolute inset-0 flex items-center justify-center bg-slate-900/60 backdrop-blur-md z-50 pointer-events-auto">
                        <div class="text-center glass-panel p-10 border border-slate-400 scale-in">
                            <div class="text-6xl mb-4">🍂</div>
                            <h3 class="text-slate-800 text-3xl font-black mb-2">Tree Withered</h3>
                            <p class="text-slate-500 mb-8 font-bold">Your focus was interrupted.</p>
                            <button onclick="window.app.reset()" class="px-8 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 shadow-lg transition-all active:scale-95">Try Again</button>
                        </div>
                    </div>
                ` : ''}

                ${this.state === 'FLOURISHING' ? `
                    <div class="absolute inset-0 flex items-center justify-center bg-white/20 backdrop-blur-sm z-50 pointer-events-auto">
                        <div class="text-center glass-panel p-10 border border-green-200 scale-in shadow-2xl">
                            <div class="text-7xl mb-4 animate-bounce">🏆</div>
                            <h3 class="text-green-600 text-4xl font-black mb-2">Excellent Work!</h3>
                            <p class="text-slate-600 font-bold mb-8">A magnificent tree has joined your forest.</p>
                            <button onclick="window.app.reset()" class="px-8 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 shadow-lg shadow-green-500/30 transition-all active:scale-95">Collect Reward</button>
                        </div>
                    </div>
                ` : ''}

                <div class="absolute bottom-10 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center pointer-events-none">
                    <div id="timer-display" class="text-[5.5rem] leading-none font-black mb-4 tracking-tighter tabular-nums text-slate-800 drop-shadow-md font-title pointer-events-auto">25:00</div>
                    
                    ${this.state === 'DASHBOARD' ? `
                        <div class="glass-panel p-6 flex flex-col items-center gap-6 w-[360px] pointer-events-auto">
                            <div class="w-full text-center">
                                <p class="text-sm font-bold text-slate-500 uppercase tracking-widest mb-3">Target: <span id="duration-label" class="text-green-600 text-xl font-black">25</span> min</p>
                                <input id="duration-slider" type="range" min="1" max="120" value="25" class="w-full">
                            </div>
                            <button id="btn-start" class="w-full py-4 bg-green-500 text-white rounded-xl font-black text-xl hover:bg-green-400 transition-all shadow-xl shadow-green-500/30 transform active:scale-95">
                                Plant Seed
                            </button>
                        </div>
                    ` : ''}

                    ${this.state === 'GROWING' ? `
                        <div class="flex flex-col items-center gap-4 pointer-events-auto">
                            <div class="glass-panel px-6 py-3 rounded-full flex items-center gap-3 shadow-md">
                                <span class="relative flex h-3 w-3">
                                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                  <span class="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                                </span>
                                <p class="text-sm font-bold text-slate-600 uppercase tracking-widest">Growing...</p>
                            </div>
                            <button onclick="window.app.requestCancel()" class="px-5 py-2 bg-white/60 text-slate-500 hover:text-red-500 hover:bg-red-50 rounded-full text-xs font-bold uppercase tracking-widest transition-colors backdrop-blur-md shadow-sm border border-white/50">
                                Give Up
                            </button>
                        </div>
                    ` : ''}
                </div>

                <button id="btn-logout" class="absolute bottom-6 left-6 z-10 px-4 py-2 text-xs font-bold text-slate-400 hover:text-red-500 bg-white/40 rounded-lg backdrop-blur-md transition-colors uppercase tracking-wider shadow-sm pointer-events-auto">
                    Log Out
                </button>
            </div>
        `;
    }

    bindLoginEvents() {
        const btnOtp = document.getElementById('btn-otp');
        const btnLogin = document.getElementById('btn-login');
        const phoneInput = document.getElementById('phone');
        const otpInput = document.getElementById('otp');

        btnOtp?.addEventListener('click', () => {
            otpInput.value = Math.floor(1000 + Math.random() * 9000);
        });

        btnLogin?.addEventListener('click', () => {
            if (phoneInput.value.length < 5) return alert('Please enter a valid phone number.');
            if (!otpInput.value) return alert('Please get and enter the OTP.');
            this.user = Storage.saveUser(phoneInput.value);
            this.setState('DASHBOARD');
        });
    }

    bindMainEvents() {
        const btnLogout = document.getElementById('btn-logout');
        const btnStart = document.getElementById('btn-start');
        const slider = document.getElementById('duration-slider');
        const label = document.getElementById('duration-label');
        const display = document.getElementById('timer-display');
        const btnAddTodo = document.getElementById('btn-add-todo');

        btnLogout?.addEventListener('click', () => {
            Storage.logout();
            this.user = null;
            this.setState('LOGIN');
        });

        slider?.addEventListener('input', (e) => {
            const val = e.target.value;
            this.focusDuration = val * 60;
            if (label) label.innerText = val;
            if (display) display.innerText = `${val.padStart(2, '0')}:00`;
        });

        btnStart?.addEventListener('click', () => this.startFocus());

        btnAddTodo?.addEventListener('click', () => {
            const textInput = document.getElementById('todo-input');
            const timeInput = document.getElementById('todo-time');
            if (textInput.value.trim() === '') return;

            this.todos.push({
                id: Date.now(),
                text: textInput.value.trim(),
                time: timeInput.value || '-',
                done: false
            });
            Storage.saveTodos(this.todos);
            this.renderTodos();
            textInput.value = '';
            timeInput.value = '';
        });
    }

    renderTodos() {
        const list = document.getElementById('todo-list');
        if (!list) return;
        list.innerHTML = '';
        this.todos.forEach(todo => {
            const li = document.createElement('li');
            li.className = `flex justify-between items-center p-2 rounded-lg ${todo.done ? 'bg-green-50 opacity-60' : 'bg-white/60'} border border-slate-200/50 shadow-sm`;
            li.innerHTML = `
                <div class="flex items-center gap-2 overflow-hidden">
                    <input type="checkbox" class="accent-green-500 w-4 h-4 cursor-pointer" ${todo.done ? 'checked' : ''}>
                    <span class="text-sm font-bold text-slate-700 truncate ${todo.done ? 'line-through' : ''}">${todo.text}</span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <span class="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded">${todo.time}m</span>
                    <button class="text-slate-300 hover:text-red-500 transition-colors text-lg leading-none">&times;</button>
                </div>
            `;
            li.querySelector('input').addEventListener('change', (e) => {
                todo.done = e.target.checked;
                Storage.saveTodos(this.todos);
                this.renderTodos();
            });
            li.querySelector('button').addEventListener('click', () => {
                this.todos = this.todos.filter(t => t.id !== todo.id);
                Storage.saveTodos(this.todos);
                this.renderTodos();
            });
            list.appendChild(li);
        });
    }

    initCanvas() {
        if (!this.canvas) {
            this.canvas = new BonsaiCanvas('bonsai-canvas');
        } else {
            this.canvas.rebind('bonsai-canvas');
        }
    }

    updateDashboardStats() {
        const stats = Storage.getStats();
        const elToday = document.getElementById('stat-today');
        const elTotal = document.getElementById('stat-total');
        const elTrees = document.getElementById('stat-trees');
        if (elToday) elToday.innerText = stats.todayMinutes;
        if (elTotal) elTotal.innerText = stats.totalMinutes;
        if (elTrees) elTrees.innerText = stats.treesGrown;
    }

    updateTimerUI(tickData) {
        const display = document.getElementById('timer-display');
        if (display) {
            const mins = Math.floor(tickData.remainingSeconds / 60);
            const secs = tickData.remainingSeconds % 60;
            display.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
    }
}

window.app = new NatureBonsaiApp();