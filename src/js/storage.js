const STORAGE_KEYS = {
    USER: 'cyber_bonsai_user',
    STATS: 'cyber_bonsai_stats',
    RECORDS: 'cyber_bonsai_records',
    TODOS: 'cyber_bonsai_todos'
};

export const Storage = {
    saveUser(phone) {
        const user = { phone, loginAt: Date.now() };
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
        return user;
    },
    getUser() {
        const user = localStorage.getItem(STORAGE_KEYS.USER);
        return user ? JSON.parse(user) : null;
    },
    logout() {
        localStorage.removeItem(STORAGE_KEYS.USER);
    },
    getStats() {
        const stats = localStorage.getItem(STORAGE_KEYS.STATS);
        return stats ? JSON.parse(stats) : {
            totalMinutes: 0,
            treesGrown: 0,
            todayMinutes: 0,
            lastUpdateDay: new Date().toDateString()
        };
    },
    updateStats(minutes, success = true) {
        let stats = this.getStats();
        const today = new Date().toDateString();
        if (stats.lastUpdateDay !== today) {
            stats.todayMinutes = 0;
            stats.lastUpdateDay = today;
        }
        if (success) {
            stats.totalMinutes += minutes;
            stats.todayMinutes += minutes;
            stats.treesGrown += 1;
        }
        localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
        return stats;
    },
    addRecord(duration, state) {
        const records = this.getRecords();
        records.push({ timestamp: Date.now(), duration, state });
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
    },
    getRecords() {
        const records = localStorage.getItem(STORAGE_KEYS.RECORDS);
        return records ? JSON.parse(records) : [];
    },
    getTodos() {
        const todos = localStorage.getItem(STORAGE_KEYS.TODOS);
        return todos ? JSON.parse(todos) : [];
    },
    saveTodos(todos) {
        localStorage.setItem(STORAGE_KEYS.TODOS, JSON.stringify(todos));
    }
};