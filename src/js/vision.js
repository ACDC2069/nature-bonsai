/**
 * Neural Vision Module
 * Uses TF.js & BlazeFace for low-FPS, lightweight edge AI presence detection.
 */
export class VisionTracker {
    constructor() {
        this.model = null;
        this.video = document.createElement('video');
        this.video.style.display = 'none'; // 隐藏视频流，不在界面显示
        this.video.width = 320; // 降低分辨率以提升推理速度
        this.video.height = 240;
        document.body.appendChild(this.video);

        this.trackingInterval = null;
        this.lostTicks = 0;
        this.maxLostTicks = 15; // 连续 15 秒没检测到脸，判定为作弊
        this.isActive = false;
    }

    // 初始化摄像头与模型
    async initialize() {
        // 加载模型 (单例模式)
        if (!this.model) {
            console.log("[AI] Loading BlazeFace model...");
            // 加载模型，设置不需要太高的精度阈值
            this.model = await blazeface.load({ maxFaces: 1, scoreThreshold: 0.75 });
            console.log("[AI] Model loaded.");
        }

        // 请求摄像头权限
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        this.video.srcObject = stream;

        return new Promise((resolve) => {
            this.video.onloadedmetadata = () => {
                this.video.play();
                resolve();
            };
        });
    }

    // 开始以 1FPS 的频率进行推理
    start(onFocusLost, onFocusRestored) {
        this.lostTicks = 0;
        this.isActive = true;

        this.trackingInterval = setInterval(async () => {
            if (!this.model || !this.isActive) return;

            // 截取当前视频帧进行推理，false 表示不翻转图像
            const predictions = await this.model.estimateFaces(this.video, false);

            if (predictions.length > 0) {
                // 检测到人脸
                if (this.lostTicks >= this.maxLostTicks) {
                    onFocusRestored(); // 如果之前判定作弊了，现在人回来了，恢复状态
                }
                this.lostTicks = 0;
            } else {
                // 脸消失了
                this.lostTicks++;
                console.log(`[AI] Face lost for ${this.lostTicks} seconds...`);
                if (this.lostTicks === this.maxLostTicks) {
                    onFocusLost(); // 达到容忍阈值，触发警告
                }
            }
        }, 1000); // 1000ms = 1 FPS
    }

    stop() {
        this.isActive = false;
        if (this.trackingInterval) clearInterval(this.trackingInterval);
        if (this.video.srcObject) {
            this.video.srcObject.getTracks().forEach(track => track.stop()); // 关闭摄像头绿灯
        }
    }
}