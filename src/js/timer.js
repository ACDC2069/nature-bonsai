export class PrecisionTimer {
    constructor(durationSeconds, onTick, onComplete) {
        this.duration = durationSeconds;
        this.onTick = onTick;
        this.onComplete = onComplete;
        this.startTime = null;
        this.endTime = null;
        this.timerId = null;
        this.isPaused = false;
        this.remainingAtPause = null;
    }

    start() {
        this.startTime = Date.now();
        this.endTime = this.startTime + (this.duration * 1000);
        this.isPaused = false;
        this.tick();
    }

    tick() {
        if (this.isPaused) return;
        const now = Date.now();
        const remaining = Math.max(0, this.endTime - now);
        const elapsed = this.duration * 1000 - remaining;
        const progress = (elapsed / (this.duration * 1000)) * 100;

        this.onTick({
            remainingSeconds: Math.ceil(remaining / 1000),
            progress
        });

        if (remaining <= 0) {
            this.onComplete();
            this.stop();
        } else {
            this.timerId = requestAnimationFrame(() => this.tick());
        }
    }

    pause() {
        this.isPaused = true;
        this.remainingAtPause = this.endTime - Date.now();
        if (this.timerId) cancelAnimationFrame(this.timerId);
    }

    resume() {
        if (!this.isPaused) return;
        this.startTime = Date.now();
        this.endTime = this.startTime + this.remainingAtPause;
        this.isPaused = false;
        this.tick();
    }

    stop() {
        if (this.timerId) cancelAnimationFrame(this.timerId);
        this.isPaused = false;
    }

    getRemainingSeconds() {
        if (this.isPaused) return Math.ceil(this.remainingAtPause / 1000);
        return Math.max(0, Math.ceil((this.endTime - Date.now()) / 1000));
    }
}