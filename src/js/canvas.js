/**
 * Organic Bonsai Canvas Module
 * Features: Sky gradient, Flocking Birds, PRNG fix for structural stability.
 */

class PRNG {
    constructor(seed) { this.seed = seed; }
    next() {
        this.seed = (this.seed * 16807) % 2147483647;
        return (this.seed - 1) / 2147483646;
    }
}

class Particle {
    constructor(x, y) {
        this.x = x; this.y = y;
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = (Math.random() - 0.5) * 2 - 1;
        this.life = 1.0;
        this.size = Math.random() * 3 + 2;
    }
}

// 飞鸟引擎
class Bird {
    constructor(canvasWidth, canvasHeight) {
        this.y = canvasHeight * 0.1 + Math.random() * canvasHeight * 0.4;
        this.direction = Math.random() > 0.5 ? 1 : -1;
        this.x = this.direction === 1 ? -50 : canvasWidth + 50;
        this.vx = (1 + Math.random() * 1.5) * this.direction;
        this.vyOffset = Math.random() * Math.PI * 2;
        this.size = 1 + Math.random() * 0.5;
    }
    update() {
        this.x += this.vx;
        this.y += Math.sin(Date.now() * 0.003 + this.vyOffset) * 0.4;
    }
    draw(ctx, isWithered) {
        ctx.save();
        ctx.translate(this.x, this.y);
        if (this.direction === -1) ctx.scale(-1, 1);
        ctx.fillStyle = isWithered ? 'rgba(0, 0, 0, 0.6)' : 'rgba(15, 23, 42, 0.3)';
        ctx.beginPath();
        const flap = Math.sin(Date.now() * 0.015 + this.vyOffset) * 6;
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-6 * this.size, -flap * this.size, -12 * this.size, -6 * this.size);
        ctx.quadraticCurveTo(-6 * this.size, 0, 0, 2 * this.size);
        ctx.quadraticCurveTo(6 * this.size, 0, 12 * this.size, -6 * this.size);
        ctx.quadraticCurveTo(6 * this.size, -flap * this.size, 0, 0);
        ctx.fill();
        ctx.restore();
    }
}

class Confetti {
    constructor(canvasWidth, canvasHeight) {
        this.x = canvasWidth / 2;
        this.y = canvasHeight * 0.3;
        this.vx = (Math.random() - 0.5) * 20;
        this.vy = (Math.random() - 1.0) * 15;
        this.color = `hsl(${Math.random() * 360}, 100%, 50%)`;
        this.size = Math.random() * 6 + 4;
        this.rotation = Math.random() * 360;
        this.rs = (Math.random() - 0.5) * 10;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.4;
        this.rotation += this.rs;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation * Math.PI / 180);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size * 0.6);
        ctx.restore();
    }
}

export class BonsaiCanvas {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
        this.progress = 0;
        this.targetProgress = 0;
        this.state = 'SEED';
        this.animationId = null;
        this.particles = [];
        this.confettis = [];
        this.birds = [];
        this.prng = new PRNG(8888);
        this.init();
    }

    rebind(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
            this.resize();
            this.bindEvents();
        }
    }

    init() {
        if (this.canvas) {
            this.resize();
            this.bindEvents();
        }
        window.addEventListener('resize', () => this.resize());
        this.animate();
    }

    bindEvents() {
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            for (let i = 0; i < 2; i++) {
                this.particles.push(new Particle(e.clientX - rect.left, e.clientY - rect.top));
            }
        });
    }

    resize() {
        if (!this.canvas) return;
        const parent = this.canvas.parentElement;
        if (parent) {
            this.canvas.width = parent.clientWidth;
            this.canvas.height = parent.clientHeight;
        }
    }

    setProgress(progress) {
        this.targetProgress = progress;
    }

    setState(state) {
        this.state = state;
        if (state === 'FLOURISHING' && this.confettis.length === 0) {
            for (let i = 0; i < 150; i++) {
                this.confettis.push(new Confetti(this.canvas.width, this.canvas.height));
            }
        } else if (state !== 'FLOURISHING') {
            this.confettis = [];
        }
    }

    // 颜色插值算法
    lerpColor(c1, c2, t) {
        const r = Math.round(c1.r + (c2.r - c1.r) * t);
        const g = Math.round(c1.g + (c2.g - c1.g) * t);
        const b = Math.round(c1.b + (c2.b - c1.b) * t);
        return `rgb(${r},${g},${b})`;
    }

    animate() {
        const diff = this.targetProgress - this.progress;
        if (Math.abs(diff) > 0.1) {
            this.progress += diff * 0.05;
        } else {
            this.progress = this.targetProgress;
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.x += p.vx; p.y += p.vy; p.life -= 0.02;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        // 飞鸟生成与回收
        if (Math.random() < 0.008 && this.birds.length < 6) {
            this.birds.push(new Bird(this.canvas.width, this.canvas.height));
        }
        for (let i = this.birds.length - 1; i >= 0; i--) {
            this.birds[i].update();
            if (this.birds[i].x < -100 || this.birds[i].x > this.canvas.width + 100) {
                this.birds.splice(i, 1);
            }
        }

        this.confettis.forEach(c => c.update());
        this.draw();
        this.animationId = requestAnimationFrame(() => this.animate());
    }

    draw() {
        if (!this.ctx || !this.canvas) return;
        const { ctx, canvas, progress, state } = this;
        const cx = canvas.width / 2;
        const groundY = canvas.height * 0.9;
        const isWithered = state === 'WITHERED';

        // 1. 动态天空背景渲染
        let topColor, bottomColor;
        if (isWithered) {
            topColor = 'rgb(71, 85, 105)'; // 阴霾天
            bottomColor = 'rgb(15, 23, 42)';
        } else {
            const t = progress / 100;
            if (t < 0.5) {
                const ratio = t / 0.5;
                topColor = this.lerpColor({ r: 251, g: 113, b: 133 }, { r: 56, g: 189, b: 248 }, ratio); // 朝霞到正午
                bottomColor = this.lerpColor({ r: 254, g: 240, b: 138 }, { r: 224, g: 242, b: 254 }, ratio);
            } else {
                const ratio = (t - 0.5) / 0.5;
                topColor = this.lerpColor({ r: 56, g: 189, b: 248 }, { r: 79, g: 70, b: 229 }, ratio); // 正午到夕阳
                bottomColor = this.lerpColor({ r: 224, g: 242, b: 254 }, { r: 249, g: 115, b: 22 }, ratio);
            }
        }
        const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        skyGrad.addColorStop(0, topColor);
        skyGrad.addColorStop(1, bottomColor);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 2. 太阳与飞鸟
        if (!isWithered) this.drawDynamicSun(cx, groundY, progress);
        this.birds.forEach(b => b.draw(ctx, isWithered));

        // 3. 互动光粒
        this.particles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = '#fef08a';
            ctx.shadowBlur = 10; ctx.shadowColor = '#fef08a';
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });

        // 4. 地平线基座
        ctx.fillStyle = isWithered ? '#334155' : 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.ellipse(cx, groundY, canvas.width * 0.45, 30, 0, 0, Math.PI * 2);
        ctx.fill();

        // 5. 画树：硬性重置种子，保证结构稳定
        this.prng.seed = 8888;
        const initialLen = canvas.height * 0.22;
        const maxDepth = 8;
        this.drawRevivingBranch(cx, groundY, initialLen, -Math.PI / 2, maxDepth, maxDepth, isWithered, progress);

        // 6. 彩屑
        if (state === 'FLOURISHING') this.confettis.forEach(c => c.draw(ctx));
    }

    drawDynamicSun(cx, groundY, progress) {
        const { ctx, canvas } = this;
        const orbitRadiusX = canvas.width * 0.55;
        const orbitRadiusY = canvas.height * 0.8;
        const angle = Math.PI - (progress / 100) * Math.PI;
        const sunX = cx + Math.cos(angle) * orbitRadiusX;
        const sunY = groundY - Math.sin(angle) * orbitRadiusY;

        const t = progress / 100;
        let sunCenter, sunRay;
        if (t < 0.5) {
            const ratio = t / 0.5;
            sunCenter = this.lerpColor({ r: 253, g: 186, b: 116 }, { r: 254, g: 252, b: 165 }, ratio);
            sunRay = this.lerpColor({ r: 251, g: 146, b: 60 }, { r: 253, g: 224, b: 71 }, ratio);
        } else {
            const ratio = (t - 0.5) / 0.5;
            sunCenter = this.lerpColor({ r: 254, g: 252, b: 165 }, { r: 251, g: 113, b: 133 }, ratio);
            sunRay = this.lerpColor({ r: 253, g: 224, b: 71 }, { r: 244, g: 63, b: 94 }, ratio);
        }

        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.shadowBlur = 40; ctx.shadowColor = sunRay;

        const time = Date.now() * 0.001;
        ctx.rotate(time * 0.3);
        ctx.fillStyle = sunRay;
        for (let i = 0; i < 8; i++) {
            ctx.rotate(Math.PI / 4);
            ctx.beginPath();
            ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(0, 45); ctx.fill();
        }

        ctx.rotate(-time * 0.3);
        ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = sunCenter;
        ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    drawRevivingBranch(x, y, len, angle, depth, maxDepth, isWithered, progress) {
        const { ctx } = this;
        const endX = x + Math.cos(angle) * len;
        const endY = y + Math.sin(angle) * len;

        let trunkColor;
        if (isWithered) {
            trunkColor = 'rgb(87, 83, 78)';
        } else {
            const p = progress / 100;
            const r = Math.floor(87 + (70 - 87) * p);
            const g = Math.floor(83 + (58 - 83) * p);
            const b = Math.floor(78 + (37 - 78) * p);
            trunkColor = `rgb(${r}, ${g}, ${b})`;
        }

        const isTrunk = depth === maxDepth;
        ctx.lineCap = 'round';
        ctx.lineWidth = isTrunk ? 32 : Math.pow(depth, 1.4) * 1.6;
        ctx.strokeStyle = trunkColor;
        ctx.shadowBlur = isTrunk ? 15 : 5;
        ctx.shadowColor = 'rgba(0,0,0,0.2)';

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 【核心漏洞修复】：将PRNG消耗移出条件外，保证不管叶子是否可见，随机数列消耗始终恒定
        if (depth <= 0) {
            const randR1 = this.prng.next();
            const randR2 = this.prng.next();
            const randBerry = this.prng.next();

            if (!isWithered) {
                const leafScale = Math.max(0, Math.min(1, (progress - 10) / 80));
                if (leafScale > 0) {
                    ctx.save();
                    ctx.fillStyle = `rgba(74, 222, 128, ${0.12 * leafScale})`;
                    ctx.beginPath();
                    ctx.arc(endX, endY, (60 + randR1 * 60) * leafScale, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = `rgba(22, 163, 74, ${0.18 * leafScale})`;
                    ctx.beginPath();
                    ctx.arc(endX, endY - 10, (40 + randR2 * 40) * leafScale, 0, Math.PI * 2);
                    ctx.fill();

                    if (randBerry > 0.7) {
                        ctx.fillStyle = `rgba(163, 230, 53, ${0.15 * leafScale})`;
                        ctx.beginPath();
                        ctx.arc(endX + 10, endY, 30 * leafScale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.restore();
                }
            }
            return;
        }

        const sway = Math.sin(Date.now() * 0.0005 + depth) * 0.01;
        const upwardPull = (-Math.PI / 2 - angle) * 0.03;

        const angleVar1 = 0.25 + this.prng.next() * 0.45;
        const angleVar2 = 0.25 + this.prng.next() * 0.45;
        const lenMultiplier1 = 0.7 + this.prng.next() * 0.2;
        const lenMultiplier2 = 0.7 + this.prng.next() * 0.2;

        this.drawRevivingBranch(endX, endY, len * lenMultiplier1, angle - angleVar1 + upwardPull + sway, depth - 1, maxDepth, isWithered, progress);
        this.drawRevivingBranch(endX, endY, len * lenMultiplier2, angle + angleVar2 + upwardPull + sway, depth - 1, maxDepth, isWithered, progress);

        if (depth > 2 && depth < 7 && this.prng.next() > 0.4) {
            const angleVar3 = (this.prng.next() - 0.5) * 0.3;
            const lenMultiplier3 = 0.6 + this.prng.next() * 0.25;
            this.drawRevivingBranch(endX, endY, len * lenMultiplier3, angle + angleVar3 + upwardPull + sway, depth - 1, maxDepth, isWithered, progress);
        }
    }

    stop() {
        if (this.animationId) cancelAnimationFrame(this.animationId);
    }
}