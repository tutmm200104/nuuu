/* ╔══════════════════════════════════════════════════════════════╗
   ║  Birthday App — 120 Features Complete Implementation         ║
   ║  极繁主义梦幻可爱风 · 全功能版                                  ║
   ╚══════════════════════════════════════════════════════════════╝ */

// ============================================================
// 1. BirthdayStore — 数据持久化
// ============================================================
class BirthdayStore {
    constructor() {
        this._cache = null;
        this.init();
    }
    async init() {
        let d = await window.getLatestSharedData('birthday_data');
        if (!d || Object.keys(d).length === 0 || !d.settings) {
            const initialData = {
                gifts: [],
                wishes: [],
                timeCapsules: [],
                cakeAlbum: [],
                badges: [],
                giftCollection: {},
                diaries: [],
                yearlyStats: {},
                settings: {
                    fireworks: true, confetti: true, balloons: true, stars: true,
                    sakura: false, snow: false, meteor: true, rainbow: false,
                    sound: true, bgmVolume: 0.5, sfxVolume: 0.7,
                    bgmTrack: 'default',
                    maxWishesPerYear: 3,
                    theme: 'default'
                },
                surprises: {},
                friendSignatures: [],
                friendTitles: {},
                giftRatings: {},
                                fortuneCollection: [],
                characterBirthdays: {},

                // ========== 游戏增强系统数据 ==========
                gameStats: {
                    totalGamesPlayed: 0,
                    totalScore: 0,
                    exp: 0,
                    level: 1,
                    title: '🌱 新手',
                    winStreak: 0,
                    highScores: {},       // { gameId: number }
                    playCount: {},        // { gameId: number }
                    feverCount: 0,
                    maxCombo: 0,
                    dailyFirstWin: null,  // 日期字符串
                    dailyChallenge: null, // { id, desc, target, gameId, reward, completed, date }
                    tickets: 0,           // 抽奖券
                    fragments: {          // 碎片
                        heart: 0,
                        star: 0,
                        rainbow: 0,
                        dream: 0
                    },
                    stickers: [],         // 已获得贴纸
                    unlockedSkins: [],    // 已解锁皮肤
                    unlockedDecos: [],    // 已解锁装饰道具
                    achievementWall: []   // 成就墙记录
                }
            };
            this.set(initialData);
            d = initialData;
        }
        this._cache = d;
    }
    get() {
        if (this._cache) {
            return JSON.parse(JSON.stringify(this._cache));
        }
        const data = window.getSharedData('birthday_data');
        if (data) {
            this._cache = data;
            return JSON.parse(JSON.stringify(data));
        }
        
        const d = {};
        // 兼容旧数据
        if (!d.timeCapsules) d.timeCapsules = [];
        if (!d.cakeAlbum) d.cakeAlbum = [];
        if (!d.badges) d.badges = [];
        if (!d.giftCollection) d.giftCollection = {};
        if (!d.diaries) d.diaries = [];
        if (!d.yearlyStats) d.yearlyStats = {};
        if (!d.settings) d.settings = { fireworks: true, confetti: true, balloons: true, stars: true, sakura: false, snow: false, meteor: true, rainbow: false, sound: true, bgmVolume: 0.5, sfxVolume: 0.7, bgmTrack: 'default', maxWishesPerYear: 3, theme: 'default' };
        if (!d.surprises) d.surprises = {};
        if (!d.friendSignatures) d.friendSignatures = [];
        if (!d.friendTitles) d.friendTitles = {};
        if (!d.giftRatings) d.giftRatings = {};
                if (!d.gameStats) d.gameStats = {
            totalGamesPlayed: 0, totalScore: 0, exp: 0, level: 1, title: '🌱 新手',
            winStreak: 0, highScores: {}, playCount: {}, feverCount: 0, maxCombo: 0,
            dailyFirstWin: null, dailyChallenge: null, tickets: 0,
            fragments: { heart: 0, star: 0, rainbow: 0, dream: 0 },
            stickers: [], unlockedSkins: [], unlockedDecos: [], achievementWall: []
        };
        if (!d.fortuneCollection) d.fortuneCollection = [];
        if (!d.characterBirthdays) d.characterBirthdays = {};

        return d;
    }
    
    set(data) {
        this._cache = JSON.parse(JSON.stringify(data));
        window.setSharedData('birthday_data', this._cache);
        if (window.db) {
            window.db.saveData('birthday_data', this._cache).catch(e => console.error("Birthday DB save failed", e));
        }
    }
    
    update(fn) { const data = this.get(); fn(data); this.set(data); }
}

// ============================================================
// 2. BirthdayAudio — 音乐与音效系统 (功能31-40)
// ============================================================
class BirthdayAudio {
    constructor(store) {
        this.store = store;
        this.audioCtx = null;
        this.bgmNode = null;
        this.bgmPlaying = false;
        this.customBgmUrl = null;
        // 生日歌音符频率 (简化版 Happy Birthday)
        this.songs = {
            default: { name: '经典版', notes: [262,262,294,262,349,330, 262,262,294,262,392,349, 262,262,523,440,349,330,294, 466,466,440,349,392,349] },
            cn: { name: '中文版', notes: [262,262,294,262,349,330, 262,262,294,262,392,349, 262,262,523,440,349,330,294, 466,466,440,349,392,349] },
            funny: { name: '搞笑版', notes: [523,466,440,392,349,330,294,262, 262,294,330,349,392,440,466,523, 523,523,262,262,523,262] },
            jp: { name: '日文版', notes: [330,330,349,330,440,392, 330,330,349,330,494,440, 330,330,523,440,392,349, 466,466,440,392,494,440] }
        };
        this.durations = [0.3,0.3,0.6,0.6,0.6,1.0, 0.3,0.3,0.6,0.6,0.6,1.0, 0.3,0.3,0.6,0.6,0.6,0.6,1.2, 0.3,0.3,0.6,0.6,0.6,1.2];
    }

getCtx() {
    if (!this.audioCtx) {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    // 如果被挂起尝试恢复
    if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
}


    getSettings() { return this.store.get().settings; }

    playNote(freq, startTime, duration, vol = 0.15) {
        const ctx = this.getCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(vol, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
    }

playSong(trackKey) {
    const s = this.getSettings();
    if (!s.sound) return;
    const ctx = this.getCtx();
    if (ctx.state === 'suspended') return; // 未获得用户手势静默跳过
    const track = this.songs[trackKey] || this.songs.default;

        let t = ctx.currentTime + 0.1;
        const vol = (s.bgmVolume || 0.5) * 0.2;
        track.notes.forEach((freq, i) => {
            const dur = this.durations[i] || 0.4;
            this.playNote(freq, t, dur, vol);
            t += dur;
        });
    }

playSfx(type) {
    const s = this.getSettings();
    if (!s.sound) return;
    const ctx = this.getCtx();
    if (ctx.state === 'suspended') return; // 未获得用户手势静默跳过
    const vol = (s.sfxVolume || 0.7) * 0.15;
    const t = ctx.currentTime;

        switch (type) {
            case 'blow': {
                const noise = ctx.createBufferSource();
                const buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
                const data = buf.getChannelData(0);
                for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.3;
                noise.buffer = buf;
                const g = ctx.createGain();
                g.gain.setValueAtTime(vol, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
                const filter = ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.value = 800;
                noise.connect(filter);
                filter.connect(g);
                g.connect(ctx.destination);
                noise.start(t);
                noise.stop(t + 0.5);
                break;
            }
            case 'pop': {
                this.playNote(800, t, 0.05, vol);
                this.playNote(1200, t + 0.05, 0.08, vol * 0.7);
                break;
            }
            case 'firework': {
                for (let i = 0; i < 5; i++) {
                    this.playNote(300 + Math.random() * 1000, t + i * 0.05, 0.1, vol * 0.5);
                }
                break;
            }
            case 'unwrap': {
                const noise2 = ctx.createBufferSource();
                const buf2 = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
                const d2 = buf2.getChannelData(0);
                for (let i = 0; i < d2.length; i++) d2[i] = (Math.random() * 2 - 1) * 0.2;
                noise2.buffer = buf2;
                const g2 = ctx.createGain();
                g2.gain.setValueAtTime(vol, t);
                g2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
                const f2 = ctx.createBiquadFilter();
                f2.type = 'highpass';
                f2.frequency.value = 2000;
                noise2.connect(f2);
                f2.connect(g2);
                g2.connect(ctx.destination);
                noise2.start(t);
                noise2.stop(t + 0.3);
                break;
            }
            case 'cheer': {
                [523, 659, 784, 1047].forEach((f, i) => {
                    this.playNote(f, t + i * 0.1, 0.3, vol);
                });
                break;
            }
            case 'coin': {
                this.playNote(1047, t, 0.1, vol);
                this.playNote(1319, t + 0.1, 0.2, vol);
                break;
            }
            case 'scratch': {
                const noise3 = ctx.createBufferSource();
                const buf3 = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
                const d3 = buf3.getChannelData(0);
                for (let i = 0; i < d3.length; i++) d3[i] = (Math.random() * 2 - 1) * 0.15;
                noise3.buffer = buf3;
                const g3 = ctx.createGain();
                g3.gain.setValueAtTime(vol * 0.5, t);
                g3.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
                noise3.connect(g3);
                g3.connect(ctx.destination);
                noise3.start(t);
                noise3.stop(t + 0.2);
                break;
            }
            default: {
                this.playNote(660, t, 0.15, vol);
            }
        }
    }

    playTTS(text) {
        if ('speechSynthesis' in window) {
            const u = new SpeechSynthesisUtterance(text);
            u.lang = 'zh-CN';
            u.rate = 0.9;
            u.pitch = 1.2;
            speechSynthesis.speak(u);
        }
    }
        // ========== 29. 古风排盘音效 ==========
    playAncientBgm() {
        const s = this.getSettings();
        if (!s.sound) return;
        const ctx = this.getCtx();
        if (ctx.state === 'suspended') return;
        const vol = (s.bgmVolume || 0.5) * 0.08;

        // 古琴模拟 — 五声音阶 (宫商角徵羽)
        const pentatonic = [262, 294, 330, 392, 440, 523, 587, 659];
        let t = ctx.currentTime + 0.1;
        for (let i = 0; i < 16; i++) {
            const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
            const dur = 0.8 + Math.random() * 1.2;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + dur);
            t += 0.5 + Math.random() * 1.0;
        }
    }

}

// ============================================================
// 3. BirthdayEffects — 视觉特效引擎 (功能1-15)
// ============================================================
class BirthdayEffects {
    constructor(audio) {
        this.audio = audio;
        this.canvas = document.getElementById('bdayEffectsCanvas');
        this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
        this.particleLayer = document.getElementById('bdayParticleLayer');
        this.fireworks = [];
        this.running = {};
        this.intervals = {};
        this.animFrame = null;
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    toggle(effect, on) {
        if (on && !this.running[effect]) {
            this.running[effect] = true;
            this['start_' + effect]?.();
        } else if (!on && this.running[effect]) {
            this.running[effect] = false;
            this['stop_' + effect]?.();
        }
    }

    stopAll() {
        // 先把所有 running 标记设为 false这样动画循环会自行退出
        Object.keys(this.running).forEach(k => {
            this.running[k] = false;
        });

        // 清空粒子层
        if (this.particleLayer) this.particleLayer.innerHTML = '';

        // 清空 canvas
        if (this.ctx) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 取消动画帧
        if (this.animFrame) {
            cancelAnimationFrame(this.animFrame);
            this.animFrame = null;
        }

        // 清除所有定时器
        Object.values(this.intervals).forEach(id => clearInterval(id));
        this.intervals = {};

        // 清空烟花数组
        this.fireworks = [];

        // 移除彩虹
        const rb = document.querySelector('.bday-rainbow');
        if (rb) rb.classList.remove('active');

        // 移除所有动态特效元素
        if (this.particleLayer) {
            this.particleLayer.querySelectorAll('.bday-confetti, .bday-balloon, .bday-star, .bday-sakura, .bday-snow, .bday-meteor, .bday-halo').forEach(el => el.remove());
        }
    }


    // --- 烟花 (1) ---
    start_fireworks() {
        this.fireworks = [];
        const loop = () => {
            if (!this.running.fireworks) return;
            this.ctx.fillStyle = 'rgba(0,0,0,0.15)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            if (Math.random() < 0.04) this.launchFirework();
            this.fireworks.forEach(fw => {
                if (fw.phase === 'rise') {
                    fw.y -= fw.speed;
                    this.ctx.beginPath();
                    this.ctx.arc(fw.x, fw.y, 2, 0, Math.PI * 2);
                    this.ctx.fillStyle = fw.color;
                    this.ctx.fill();
                    if (fw.y <= fw.targetY) {
                        fw.phase = 'explode';
                        fw.particles = [];
                        const shapes = ['circle', 'heart', 'star'];
                        fw.shape = shapes[Math.floor(Math.random() * shapes.length)];
                        const count = 40 + Math.floor(Math.random() * 40);
                        for (let i = 0; i < count; i++) {
                            let angle, speed;
                            if (fw.shape === 'heart') {
                                const t = (i / count) * Math.PI * 2;
                                const hx = 16 * Math.pow(Math.sin(t), 3);
                                const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                                angle = Math.atan2(hy, hx);
                                speed = Math.sqrt(hx * hx + hy * hy) * 0.15 + Math.random();
                            } else if (fw.shape === 'star') {
                                const t = (i / count) * Math.PI * 2;
                                const r = (i % 2 === 0) ? 3 : 1.5;
                                angle = t;
                                speed = r + Math.random();
                            } else {
                                angle = (i / count) * Math.PI * 2;
                                speed = 1 + Math.random() * 3;
                            }
                            fw.particles.push({
                                x: fw.x, y: fw.y,
                                vx: Math.cos(angle) * speed,
                                vy: Math.sin(angle) * speed,
                                life: 1,
                                color: `hsl(${Math.random() * 360}, 100%, ${50 + Math.random() * 30}%)`
                            });
                        }
                        this.audio.playSfx('firework');
                    }
                } else if (fw.phase === 'explode') {
                    fw.particles.forEach(p => {
                        p.x += p.vx;
                        p.y += p.vy;
                        p.vy += 0.03;
                        p.life -= 0.015;
                        if (p.life > 0) {
                            this.ctx.beginPath();
                            this.ctx.arc(p.x, p.y, Math.max(0.5, p.life * 2.5), 0, Math.PI * 2);
                            this.ctx.fillStyle = p.color;
                            this.ctx.globalAlpha = p.life;
                            this.ctx.fill();
                            this.ctx.globalAlpha = 1;
                        }
                    });
                    fw.particles = fw.particles.filter(p => p.life > 0);
                    if (fw.particles.length === 0) fw.phase = 'done';
                }
            });
            this.fireworks = this.fireworks.filter(fw => fw.phase !== 'done');
            this.animFrame = requestAnimationFrame(loop);
        };
        loop();
    }

    launchFirework() {
        this.fireworks.push({
            x: Math.random() * this.canvas.width,
            y: this.canvas.height,
            targetY: 80 + Math.random() * (this.canvas.height * 0.4),
            speed: 4 + Math.random() * 3,
            color: `hsl(${Math.random() * 360}, 100%, 70%)`,
            phase: 'rise'
        });
    }

    stop_fireworks() {
        if (this.ctx) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // --- 纸屑 (2) ---
    start_confetti() {
        this.intervals.confetti = setInterval(() => {
            if (!this.running.confetti) return;
            for (let i = 0; i < 3; i++) this.spawnConfetti();
        }, 200);
    }

    spawnConfetti() {
        const el = document.createElement('div');
        el.className = 'bday-confetti';
        const shapes = ['■', '●', '▲', '♦', '♡'];
        el.innerText = shapes[Math.floor(Math.random() * shapes.length)];
        el.style.left = Math.random() * 100 + '%';
        el.style.top = '-10px';
        el.style.color = `hsl(${Math.random() * 360}, 80%, 60%)`;
        el.style.fontSize = (6 + Math.random() * 10) + 'px';
        el.style.animationDuration = (2 + Math.random() * 3) + 's';
        this.particleLayer.appendChild(el);
        setTimeout(() => el.remove(), 5000);
    }

    stop_confetti() { clearInterval(this.intervals.confetti); }

    // --- 气球 (3) ---
    start_balloons() {
        this.intervals.balloons = setInterval(() => {
            if (!this.running.balloons) return;
            this.spawnBalloon();
        }, 1500);
    }

    spawnBalloon() {
        const el = document.createElement('div');
        el.className = 'bday-balloon';
        const colors = ['#FFB6C1', '#E8D5F5', '#D4F0E7', '#FFF3C4', '#D6EAF8', '#FF8FAB', '#C9A7EB'];
        el.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        el.style.left = (5 + Math.random() * 85) + '%';
        el.style.animationDuration = (6 + Math.random() * 6) + 's';
        el.onclick = (e) => {
            e.stopPropagation();
            el.classList.add('bday-balloon-pop');
            this.audio.playSfx('pop');
            setTimeout(() => el.remove(), 300);
        };
        this.particleLayer.appendChild(el);
        setTimeout(() => el.remove(), 14000);
    }

    stop_balloons() { clearInterval(this.intervals.balloons); }

    // --- 星星 (4) ---
    start_stars() {
        for (let i = 0; i < 20; i++) {
            const el = document.createElement('div');
            el.className = 'bday-star';
            el.innerText = ['✦', '⊹', '✧', '★'][Math.floor(Math.random() * 4)];
            el.style.left = Math.random() * 100 + '%';
            el.style.top = Math.random() * 100 + '%';
            el.style.fontSize = (8 + Math.random() * 14) + 'px';
            el.style.color = `hsl(${40 + Math.random() * 20}, 100%, ${70 + Math.random() * 20}%)`;
            el.style.animationDuration = (1.5 + Math.random() * 3) + 's';
            el.style.animationDelay = Math.random() * 3 + 's';
            el.dataset.effectType = 'stars';
            this.particleLayer.appendChild(el);
        }
    }

    stop_stars() {
        this.particleLayer.querySelectorAll('[data-effect-type="stars"]').forEach(e => e.remove());
    }

    // --- 樱花 (5) ---
    start_sakura() {
        this.intervals.sakura = setInterval(() => {
            if (!this.running.sakura) return;
            const el = document.createElement('div');
            el.className = 'bday-sakura';
            el.style.left = Math.random() * 100 + '%';
            el.style.top = '-15px';
            el.style.animationDuration = (4 + Math.random() * 4) + 's';
            el.style.width = (8 + Math.random() * 8) + 'px';
            el.style.height = el.style.width;
            this.particleLayer.appendChild(el);
            setTimeout(() => el.remove(), 9000);
        }, 300);
    }

    stop_sakura() { clearInterval(this.intervals.sakura); }

    // --- 飘雪 (6) ---
    start_snow() {
        this.intervals.snow = setInterval(() => {
            if (!this.running.snow) return;
            const el = document.createElement('div');
            el.className = 'bday-snow';
            el.innerText = ['❄', '❅', '❆', '✻'][Math.floor(Math.random() * 4)];
            el.style.left = Math.random() * 100 + '%';
            el.style.top = '-10px';
            el.style.fontSize = (8 + Math.random() * 12) + 'px';
            el.style.animationDuration = (4 + Math.random() * 5) + 's';
            this.particleLayer.appendChild(el);
            setTimeout(() => el.remove(), 10000);
        }, 400);
    }

    stop_snow() { clearInterval(this.intervals.snow); }

    // --- 流星 (7) ---
    start_meteor() {
        this.intervals.meteor = setInterval(() => {
            if (!this.running.meteor) return;
            const el = document.createElement('div');
            el.className = 'bday-meteor';
            el.style.left = (30 + Math.random() * 60) + '%';
            el.style.top = Math.random() * 30 + '%';
            this.particleLayer.appendChild(el);
            setTimeout(() => el.remove(), 1200);
        }, 3000);
    }

    stop_meteor() { clearInterval(this.intervals.meteor); }

    // --- 彩虹 (8) ---
    start_rainbow() {
        let rb = document.querySelector('.bday-rainbow');
        if (!rb) {
            rb = document.createElement('div');
            rb.className = 'bday-rainbow';
            const party = document.getElementById('birthdayParty');
            if (party) party.appendChild(rb);
        }
        rb.classList.add('active');
    }

    stop_rainbow() {
        const rb = document.querySelector('.bday-rainbow');
        if (rb) rb.classList.remove('active');
    }

    // --- 光晕脉冲 (14) ---
    spawnHalo(x, y, parent) {
        const el = document.createElement('div');
        el.className = 'bday-halo';
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        (parent || this.particleLayer).appendChild(el);
        setTimeout(() => el.remove(), 3000);
    }

    // --- 一次性纸屑爆发 ---
    burstConfetti(count = 60) {
        for (let i = 0; i < count; i++) {
            setTimeout(() => this.spawnConfetti(), i * 20);
        }
    }
}
// ============================================================
// BaziEngine — 八字命理计算引擎（完整版）
// ============================================================
class BaziEngine {
    constructor() {
        this.TIAN_GAN = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
        this.DI_ZHI   = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
        this.WU_XING_GAN = ['木','木','火','火','土','土','金','金','水','水'];
        this.WU_XING_ZHI = ['水','土','木','木','土','火','火','土','金','金','土','水'];
        this.YIN_YANG_GAN = ['阳','阴','阳','阴','阳','阴','阳','阴','阳','阴'];
        this.YIN_YANG_ZHI = ['阳','阴','阳','阴','阳','阴','阳','阴','阳','阴','阳','阴'];
        this.SHENG_XIAO = ['鼠','牛','虎','兔','龙','蛇','马','羊','猴','鸡','狗','猪'];

        // 藏干表: 每个地支所藏天干 [本气, 中气, 余气]
        this.CANG_GAN = {
            '子': ['癸'],
            '丑': ['己','辛','癸'],
            '寅': ['甲','丙','戊'],
            '卯': ['乙'],
            '辰': ['戊','乙','癸'],
            '巳': ['丙','庚','戊'],
            '午': ['丁','己'],
            '未': ['己','丁','乙'],
            '申': ['庚','壬','戊'],
            '酉': ['辛'],
            '戌': ['戊','辛','丁'],
            '亥': ['壬','甲']
        };

        // 纳音表（60甲子）
        this.NA_YIN = [
            '海中金','海中金','炉中火','炉中火','大林木','大林木',
            '路旁土','路旁土','剑锋金','剑锋金','山头火','山头火',
            '涧下水','涧下水','城头土','城头土','白蜡金','白蜡金',
            '杨柳木','杨柳木','泉中水','泉中水','屋上土','屋上土',
            '霹雳火','霹雳火','松柏木','松柏木','长流水','长流水',
            '砂石金','砂石金','山下火','山下火','平地木','平地木',
            '壁上土','壁上土','金箔金','金箔金','覆灯火','覆灯火',
            '天河水','天河水','大驿土','大驿土','钗钏金','钗钏金',
            '桑柘木','桑柘木','大溪水','大溪水','沙中土','沙中土',
            '天上火','天上火','石榴木','石榴木','大海水','大海水'
        ];

        // 十神关系表 (日干 -> 其他干 的关系)
        // 五行相生相克: 木→火→土→金→水→木
        this.WU_XING_ORDER = { '木':0, '火':1, '土':2, '金':3, '水':4 };

        // 节气近似日期 [月, 日] — 用于确定月柱边界
        // 每月以"节"为界(非"气")
        this.JIE_QI = [
            [2, 4],   // 立春 → 寅月开始
            [3, 6],   // 惊蛰 → 卯月
            [4, 5],   // 清明 → 辰月
            [5, 6],   // 立夏 → 巳月
            [6, 6],   // 芒种 → 午月
            [7, 7],   // 小暑 → 未月
            [8, 7],   // 立秋 → 申月
            [9, 8],   // 白露 → 酉月
            [10, 8],  // 寒露 → 戌月
            [11, 7],  // 立冬 → 亥月
            [12, 7],  // 大雪 → 子月
            [1, 6]    // 小寒 → 丑月
        ];

        // 时辰对应表
        this.SHI_CHEN = [
            { name: '子时', range: '23:00-01:00', branch: 0 },
            { name: '丑时', range: '01:00-03:00', branch: 1 },
            { name: '寅时', range: '03:00-05:00', branch: 2 },
            { name: '卯时', range: '05:00-07:00', branch: 3 },
            { name: '辰时', range: '07:00-09:00', branch: 4 },
            { name: '巳时', range: '09:00-11:00', branch: 5 },
            { name: '午时', range: '11:00-13:00', branch: 6 },
            { name: '未时', range: '13:00-15:00', branch: 7 },
            { name: '申时', range: '15:00-17:00', branch: 8 },
            { name: '酉时', range: '17:00-19:00', branch: 9 },
            { name: '戌时', range: '19:00-21:00', branch: 10 },
            { name: '亥时', range: '21:00-23:00', branch: 11 }
        ];

        // 空亡表 (按旬分)
        this.KONG_WANG = [
            ['戌','亥'], // 甲子旬
            ['申','酉'], // 甲戌旬
            ['午','未'], // 甲申旬
            ['辰','巳'], // 甲午旬
            ['寅','卯'], // 甲辰旬
            ['子','丑']  // 甲寅旬
        ];
    }

    // ========== 核心: 完整排盘 ==========
    calculate(solarYear, solarMonth, solarDay, birthHour) {
        const yearPillar  = this.calcYearPillar(solarYear, solarMonth, solarDay);
        const monthPillar = this.calcMonthPillar(solarYear, solarMonth, solarDay, yearPillar.stemIdx);
        const dayPillar   = this.calcDayPillar(solarYear, solarMonth, solarDay);
        const hourPillar  = this.calcHourPillar(birthHour, dayPillar.stemIdx);

        const pillars = [yearPillar, monthPillar, dayPillar, hourPillar];
        const dayMaster = dayPillar.stem; // 日主

        // 计算十神
        pillars.forEach(p => {
            p.tenGod = this.calcTenGod(dayPillar.stemIdx, p.stemIdx);
            p.hiddenStems = this.CANG_GAN[p.branch] || [];
            p.hiddenGods = p.hiddenStems.map(hs => {
                const hsIdx = this.TIAN_GAN.indexOf(hs);
                return { stem: hs, god: this.calcTenGod(dayPillar.stemIdx, hsIdx) };
            });
            p.nayin = this.calcNayin(p.stemIdx, p.branchIdx);
            p.wuxing = this.WU_XING_GAN[p.stemIdx];
            p.yinyang = this.YIN_YANG_GAN[p.stemIdx];
            p.branchWuxing = this.WU_XING_ZHI[p.branchIdx];
            p.branchYinyang = this.YIN_YANG_ZHI[p.branchIdx];
            p.selfSit = this.calcSelfSit(p.stemIdx, p.branchIdx);
        });

        // 空亡
        const kongWang = this.calcKongWang(dayPillar.stemIdx, dayPillar.branchIdx);

        // 神煞
        const shenSha = this.calcShenSha(yearPillar, monthPillar, dayPillar, hourPillar);

        // 五行统计
        const wuxingCount = this.countWuxing(pillars);

        // 日主强弱简析
        const strength = this.analyzeStrength(dayPillar, pillars, wuxingCount);

        return {
            pillars,
            names: ['年柱','月柱','日柱','时柱'],
            dayMaster,
            dayMasterIdx: dayPillar.stemIdx,
            kongWang,
            shenSha,
            wuxingCount,
            strength,
            shengXiao: this.SHENG_XIAO[yearPillar.branchIdx],
            solarDate: { year: solarYear, month: solarMonth, day: solarDay },
            birthHour
        };
    }

    // ========== 年柱 ==========
    calcYearPillar(y, m, d) {
        // 八字以立春为年界, 立春前仍属上一年
        let baziYear = y;
        const lichun = this.JIE_QI[0]; // [2, 4]
        if (m < lichun[0] || (m === lichun[0] && d < lichun[1])) {
            baziYear = y - 1;
        }
        const stemIdx = (baziYear - 4) % 10;
        const branchIdx = (baziYear - 4) % 12;
        return {
            stem: this.TIAN_GAN[stemIdx >= 0 ? stemIdx : stemIdx + 10],
            branch: this.DI_ZHI[branchIdx >= 0 ? branchIdx : branchIdx + 12],
            stemIdx: stemIdx >= 0 ? stemIdx : stemIdx + 10,
            branchIdx: branchIdx >= 0 ? branchIdx : branchIdx + 12,
            label: '年柱'
        };
    }

    // ========== 月柱 ==========
    calcMonthPillar(y, m, d, yearStemIdx) {
        // 确定月支 (以节气为界)
        let monthBranchIdx = this.getMonthBranch(m, d);

        // 月干: 五虎遁元 (年干决定正月天干)
        // 甲己之年丙作首, 乙庚之岁戊为头, 丙辛必定寻庚起,
        // 丁壬壬位顺行流, 戊癸之年何方觅, 甲寅之上好追求
        const monthStemStart = [2, 4, 6, 8, 0]; // 丙, 戊, 庚, 壬, 甲
        const startStem = monthStemStart[yearStemIdx % 5];
        // 寅月=0, 卯月=1, ..., 丑月=11
        const monthOrder = (monthBranchIdx - 2 + 12) % 12;
        const stemIdx = (startStem + monthOrder) % 10;

        return {
            stem: this.TIAN_GAN[stemIdx],
            branch: this.DI_ZHI[monthBranchIdx],
            stemIdx,
            branchIdx: monthBranchIdx,
            label: '月柱'
        };
    }

    getMonthBranch(m, d) {
        // 按公历月份升序排列的节气边界和对应月支
        // 遍历找到最后一个「在给定日期之前或当天」的节气
        const jieqi = [
            { jm: 1,  jd: 6,  branch: 1 },   // 小寒 → 丑月
            { jm: 2,  jd: 4,  branch: 2 },   // 立春 → 寅月
            { jm: 3,  jd: 6,  branch: 3 },   // 惊蛰 → 卯月
            { jm: 4,  jd: 5,  branch: 4 },   // 清明 → 辰月
            { jm: 5,  jd: 6,  branch: 5 },   // 立夏 → 巳月
            { jm: 6,  jd: 6,  branch: 6 },   // 芒种 → 午月
            { jm: 7,  jd: 7,  branch: 7 },   // 小暑 → 未月
            { jm: 8,  jd: 7,  branch: 8 },   // 立秋 → 申月
            { jm: 9,  jd: 8,  branch: 9 },   // 白露 → 酉月
            { jm: 10, jd: 8,  branch: 10 },  // 寒露 → 戌月
            { jm: 11, jd: 7,  branch: 11 },  // 立冬 → 亥月
            { jm: 12, jd: 7,  branch: 0 },   // 大雪 → 子月
        ];

        let result = 0; // 默认子月（大雪之后、小寒之前）
        for (const jq of jieqi) {
            if (m > jq.jm || (m === jq.jm && d >= jq.jd)) {
                result = jq.branch;
            }
        }
        return result;
    }


    // ========== 日柱 ==========
    calcDayPillar(y, m, d) {
        // 使用儒略日计算
        const jdn = this.toJDN(y, m, d);
        // 参考: 公元前4713年1月1日JDN=0, 1900年1月1日JDN=2415021
        // 1900年1月1日 = 甲戌日 (干支序号10)
        const ganzhiIdx = ((jdn + 49) % 60 + 60) % 60;

        const stemIdx = ganzhiIdx % 10;
        const branchIdx = ganzhiIdx % 12;

        return {
            stem: this.TIAN_GAN[stemIdx],
            branch: this.DI_ZHI[branchIdx],
            stemIdx,
            branchIdx,
            label: '日柱'
        };
    }

    toJDN(y, m, d) {
        // 格里高利历 → 儒略日数
        const a = Math.floor((14 - m) / 12);
        const yy = y + 4800 - a;
        const mm = m + 12 * a - 3;
        return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
    }

    // ========== 时柱 ==========
    calcHourPillar(hour, dayStemIdx) {
        // hour: 0-23
        let branchIdx;
        if (hour === 23 || hour === 0) branchIdx = 0;       // 子
        else branchIdx = Math.floor((hour + 1) / 2);

        // 五鼠遁元: 日干决定子时天干
        // 甲己还加甲, 乙庚丙作初, 丙辛从戊起, 丁壬庚子居, 戊癸何方发, 壬子是真途
        const hourStemStart = [0, 2, 4, 6, 8]; // 甲, 丙, 戊, 庚, 壬
        const startStem = hourStemStart[dayStemIdx % 5];
        const stemIdx = (startStem + branchIdx) % 10;

        return {
            stem: this.TIAN_GAN[stemIdx],
            branch: this.DI_ZHI[branchIdx],
            stemIdx,
            branchIdx,
            label: '时柱'
        };
    }

    // ========== 十神 ==========
    calcTenGod(dayStemIdx, targetStemIdx) {
        if (dayStemIdx === targetStemIdx) return '比肩';

        const dayWx = this.WU_XING_ORDER[this.WU_XING_GAN[dayStemIdx]];
        const tgtWx = this.WU_XING_ORDER[this.WU_XING_GAN[targetStemIdx]];
        const sameYinYang = (dayStemIdx % 2) === (targetStemIdx % 2);

        // 同我
        if (dayWx === tgtWx) return sameYinYang ? '比肩' : '劫财';
        // 我生
        if ((dayWx + 1) % 5 === tgtWx) return sameYinYang ? '食神' : '伤官';
        // 我克
        if ((dayWx + 2) % 5 === tgtWx) return sameYinYang ? '偏财' : '正财';
        // 克我
        if ((tgtWx + 2) % 5 === dayWx) return sameYinYang ? '偏官' : '正官';
        // 生我
        if ((tgtWx + 1) % 5 === dayWx) return sameYinYang ? '偏印' : '正印';

        return '—';
    }

    // ========== 纳音 ==========
    calcNayin(stemIdx, branchIdx) {
        const idx = this.ganzhiToIdx(stemIdx, branchIdx);
        return this.NA_YIN[Math.floor(idx / 2)] || '未知';
    }

    ganzhiToIdx(stemIdx, branchIdx) {
        // 天干地支 → 60甲子序号
        // 甲子=0, 乙丑=1, ...
        for (let i = 0; i < 60; i++) {
            if (i % 10 === stemIdx && i % 12 === branchIdx) return i;
        }
        return 0;
    }

    // ========== 自坐 (十二长生) ==========
    calcSelfSit(stemIdx, branchIdx) {
        // 天干在地支上的十二长生
        const stages = ['长生','沐浴','冠带','临官','帝旺','衰','病','死','墓','绝','胎','养'];
        // 各天干长生地支
        const changSheng = {
            0: 11, // 甲 → 亥
            1: 6,  // 乙 → 午
            2: 2,  // 丙 → 寅
            3: 9,  // 丁 → 酉
            4: 2,  // 戊 → 寅
            5: 9,  // 己 → 酉
            6: 5,  // 庚 → 巳
            7: 0,  // 辛 → 子
            8: 8,  // 壬 → 申
            9: 3   // 癸 → 卯
        };
        const csZhi = changSheng[stemIdx];
        const isYang = stemIdx % 2 === 0;
        let offset;
        if (isYang) {
            offset = (branchIdx - csZhi + 12) % 12;
        } else {
            offset = (csZhi - branchIdx + 12) % 12;
        }
        return stages[offset] || '—';
    }

    // ========== 空亡 ==========
    calcKongWang(dayStemIdx, dayBranchIdx) {
        // 日柱所在旬
        const xunIdx = Math.floor(this.ganzhiToIdx(dayStemIdx, dayBranchIdx) / 10);
        return this.KONG_WANG[xunIdx] || [];
    }

    // ========== 神煞 (简化版常用神煞) ==========
    calcShenSha(year, month, day, hour) {
        const sha = [];
        const yb = year.branchIdx;
        const db = day.branchIdx;
        const ds = day.stemIdx;

        // 天乙贵人
        const tianYi = { 0:[1,7], 1:[0,8], 2:[11,9], 3:[11,9], 4:[1,7], 5:[0,8], 6:[1,7], 7:[2,6], 8:[3,5], 9:[3,5] };
        if (tianYi[ds] && (tianYi[ds].includes(yb) || tianYi[ds].includes(db))) {
            sha.push('天乙贵人');
        }

        // 文昌
        const wenChang = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
        if (wenChang[ds] === yb || wenChang[ds] === db) sha.push('文昌贵人');

        // 驿马
        const yiMa = { 2:8, 8:2, 5:11, 11:5, 0:6, 6:0, 3:9, 9:3, 1:7, 7:1, 4:10, 10:4 };
        // 简化: 寅午戌马在申, 申子辰马在寅, 亥卯未马在巳, 巳酉丑马在亥
        const maMap = [[2,6,10,8], [8,0,4,2], [11,3,7,5], [5,9,1,11]];
        maMap.forEach(group => {
            if (group.slice(0,3).includes(yb) && group[3] === db) sha.push('驿马');
        });

        // 桃花
        const taoHua = { 2:3, 6:3, 10:3, 8:9, 0:9, 4:9, 11:0, 3:0, 7:0, 5:6, 9:6, 1:6 };
        if (taoHua[yb] === db) sha.push('桃花');

        // 华盖
        const huaGai = { 2:10, 6:10, 10:10, 8:4, 0:4, 4:4, 11:7, 3:7, 7:7, 5:1, 9:1, 1:1 };
        if (huaGai[yb] === db) sha.push('华盖');

        // 将星
        const jiangXing = { 2:6, 6:6, 10:6, 8:0, 0:0, 4:0, 11:3, 3:3, 7:3, 5:9, 9:9, 1:9 };
        if (jiangXing[yb] === db) sha.push('将星');

        // 天德贵人 (月支决定)
        const tianDe = [7, 8, 0, 11, 9, 2, 3, 1, 5, 4, 6, 10]; // 寅月天德在丁(stem)
        // 简化处理

        // 羊刃
        const yangRen = [3, 2, 6, 5, 6, 5, 9, 8, 0, 11];
        if (yangRen[ds] === db) sha.push('羊刃');

        // 天医
        if (((month.branchIdx + 1) % 12) === db) sha.push('天医');

        if (sha.length === 0) sha.push('无明显神煞');
        return sha;
    }

    // ========== 五行统计 ==========
    countWuxing(pillars) {
        const count = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
        pillars.forEach(p => {
            count[this.WU_XING_GAN[p.stemIdx]]++;
            count[this.WU_XING_ZHI[p.branchIdx]]++;
            // 藏干也计入(权重低)
            (this.CANG_GAN[p.branch] || []).forEach(cg => {
                const idx = this.TIAN_GAN.indexOf(cg);
                if (idx >= 0) count[this.WU_XING_GAN[idx]] += 0.3;
            });
        });
        // 四舍五入
        Object.keys(count).forEach(k => count[k] = Math.round(count[k] * 10) / 10);
        return count;
    }

    // ========== 日主强弱简析 ==========
    analyzeStrength(dayPillar, pillars, wuxingCount) {
        const dayWx = this.WU_XING_GAN[dayPillar.stemIdx];
        const wxOrder = this.WU_XING_ORDER;
        const dayWxIdx = wxOrder[dayWx];

        // 同我 + 生我 = 身强因素
        const shengWo = Object.keys(wxOrder).find(k => (wxOrder[k] + 1) % 5 === dayWxIdx); // 生我的五行
        const strong = (wuxingCount[dayWx] || 0) + (wuxingCount[shengWo] || 0);

        // 我克 + 克我 + 我生 = 身弱因素
        const total = Object.values(wuxingCount).reduce((a, b) => a + b, 0);
        const weak = total - strong;

        if (strong > weak * 1.2) return { level: '偏强', desc: '日主得令得势/身强', color: '#e74c3c' };
        if (weak > strong * 1.2) return { level: '偏弱', desc: '日主失令失势/身弱', color: '#3498db' };
        return { level: '中和', desc: '日主不强不弱/中和', color: '#27ae60' };
    }

    // ========== 大运排列 ==========
    calcDaYun(gender, yearStemIdx, monthPillar, solarYear) {
        // 阳年男/阴年女 → 顺行; 阴年男/阳年女 → 逆行
        const yearYang = yearStemIdx % 2 === 0;
        const isMale = gender === 'male';
        const forward = (yearYang && isMale) || (!yearYang && !isMale);

        const daYun = [];
        let stemIdx = monthPillar.stemIdx;
        let branchIdx = monthPillar.branchIdx;

        for (let i = 0; i < 10; i++) {
            if (forward) {
                stemIdx = (stemIdx + 1) % 10;
                branchIdx = (branchIdx + 1) % 12;
            } else {
                stemIdx = (stemIdx - 1 + 10) % 10;
                branchIdx = (branchIdx - 1 + 12) % 12;
            }
            const startAge = (i + 1) * 10; // 简化: 每步大运10年
            // 实际起运时间需要更复杂计算, 这里简化处理
            const approxStartAge = 2 + i * 10; // 大约2岁起运
            daYun.push({
                stem: this.TIAN_GAN[stemIdx],
                branch: this.DI_ZHI[branchIdx],
                stemIdx, branchIdx,
                nayin: this.calcNayin(stemIdx, branchIdx),
                startAge: approxStartAge,
                endAge: approxStartAge + 9,
                startYear: solarYear + approxStartAge
            });
        }
        return daYun;
    }

    // ========== 流年 ==========
    calcLiuNian(startYear, count = 10) {
        const liuNian = [];
        for (let i = 0; i < count; i++) {
            const yr = startYear + i;
            const stemIdx = ((yr - 4) % 10 + 10) % 10;
            const branchIdx = ((yr - 4) % 12 + 12) % 12;
            liuNian.push({
                year: yr,
                stem: this.TIAN_GAN[stemIdx],
                branch: this.DI_ZHI[branchIdx],
                stemIdx, branchIdx,
                nayin: this.calcNayin(stemIdx, branchIdx),
                shengXiao: this.SHENG_XIAO[branchIdx]
            });
        }
        return liuNian;
    }

    // ========== 小时 → 时辰索引 ==========
    hourToBranch(hour) {
        if (hour === 23 || hour === 0) return 0;
        return Math.floor((hour + 1) / 2);
    }

    // ========== 时辰名称 ==========
    getShiChenName(hour) {
        const idx = this.hourToBranch(hour);
        return this.SHI_CHEN[idx];
    }
    // ========== 7. 喜用神分析 ==========
    calcXiYongShen(dayPillar, pillars, wuxingCount) {
        const dayWx = this.WU_XING_GAN[dayPillar.stemIdx];
        const wxOrder = this.WU_XING_ORDER;
        const wxNames = ['木','火','土','金','水'];
        const dayIdx = wxOrder[dayWx];

        const shengWoWx = wxNames[(dayIdx + 4) % 5]; // 生我
        const woShengWx = wxNames[(dayIdx + 1) % 5]; // 我生
        const keWoWx   = wxNames[(dayIdx + 3) % 5]; // 克我
        const woKeWx   = wxNames[(dayIdx + 2) % 5]; // 我克

        const selfCount = (wuxingCount[dayWx] || 0) + (wuxingCount[shengWoWx] || 0);
        const total = Object.values(wuxingCount).reduce((a,b) => a+b, 0);

        let xi = [], yong = [], ji = [];

        if (selfCount > total * 0.5) {
            // 身强 → 喜克泄耗
            xi = [woKeWx, woShengWx];
            yong = [keWoWx];
            ji = [dayWx, shengWoWx];
        } else {
            // 身弱 → 喜生扶
            xi = [shengWoWx, dayWx];
            yong = [dayWx];
            ji = [woKeWx, woShengWx, keWoWx];
        }

        return { xi, yong, ji, dayWx, isStrong: selfCount > total * 0.5 };
    }

    // ========== 8. 地支刑冲合害 ==========
    calcBranchRelations(pillars) {
        const branches = pillars.map(p => p.branchIdx);
        const branchNames = pillars.map(p => p.branch);
        const relations = [];

        // 六合
        const liuHe = [[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
        // 三合
        const sanHe = [[8,0,4],[2,6,10],[11,3,7],[5,9,1]];
        // 六冲
        const liuChong = [[0,6],[1,7],[2,8],[3,9],[4,10],[5,11]];
        // 相刑
        const xiang = [[2,5],[5,8],[8,2],[1,10],[10,7],[7,1],[0,3],[3,0],[6,6],[9,9],[4,4],[11,11]];
        // 相害
        const xiangHai = [[0,7],[1,6],[2,5],[3,4],[8,11],[9,10]];

        for (let i = 0; i < branches.length; i++) {
            for (let j = i+1; j < branches.length; j++) {
                const a = branches[i], b = branches[j];
                // 六合
                for (const [x,y] of liuHe) {
                    if ((a===x && b===y) || (a===y && b===x)) {
                        relations.push({ type:'合', color:'#27ae60', a:i, b:j, desc:`${branchNames[i]}${branchNames[j]}相合` });
                    }
                }
                // 六冲
                for (const [x,y] of liuChong) {
                    if ((a===x && b===y) || (a===y && b===x)) {
                        relations.push({ type:'冲', color:'#e74c3c', a:i, b:j, desc:`${branchNames[i]}${branchNames[j]}相冲` });
                    }
                }
                // 相刑
                for (const [x,y] of xiang) {
                    if (a===x && b===y) {
                        relations.push({ type:'刑', color:'#e67e22', a:i, b:j, desc:`${branchNames[i]}刑${branchNames[j]}` });
                    }
                }
                // 相害
                for (const [x,y] of xiangHai) {
                    if ((a===x && b===y) || (a===y && b===x)) {
                        relations.push({ type:'害', color:'#9b59b6', a:i, b:j, desc:`${branchNames[i]}${branchNames[j]}相害` });
                    }
                }
            }
        }

        // 三合检查
        for (const group of sanHe) {
            const found = group.filter(g => branches.includes(g));
            if (found.length >= 2) {
                const idxs = found.map(g => branches.indexOf(g));
                relations.push({ type:'三合', color:'#3498db', a:idxs[0], b:idxs[1], desc:`${found.map(g=>this.DI_ZHI[g]).join('')}三合局` });
            }
        }

        return relations;
    }

    // ========== 9. 十神详解 ==========
    getTenGodDetail(god) {
        const details = {
            '比肩': { meaning:'自我/兄弟/朋友', traits:'独立自主/竞争意识强', career:'合伙经营/同业竞争', emotion:'重义气/易固执' },
            '劫财': { meaning:'争夺/竞争/兄弟', traits:'好胜心强/行动力佳', career:'投资/投机/竞争行业', emotion:'异性缘佳/易破财' },
            '食神': { meaning:'才华/口福/子女', traits:'温和/有艺术天赋/爱美食', career:'餐饮/艺术/教育', emotion:'乐观开朗/享受生活' },
            '伤官': { meaning:'反叛/智慧/表现欲', traits:'聪明/叛逆/不服输', career:'技术/法律/自由职业', emotion:'情感丰富/易与人冲突' },
            '偏财': { meaning:'外财/父亲/异性', traits:'大方/交际广/理财能力', career:'金融/贸易/社交行业', emotion:'异性缘旺/多情' },
            '正财': { meaning:'正财/妻子/稳定', traits:'勤俭/踏实/重信用', career:'会计/银行/稳定行业', emotion:'重家庭/守本分' },
            '偏官': { meaning:'权威/压力/冲劲', traits:'有魄力/不服管/好斗', career:'军警/外科/管理', emotion:'有压迫感/刚烈' },
            '正官': { meaning:'正统/丈夫/职权', traits:'守规矩/有责任心/正派', career:'公务员/管理/正统行业', emotion:'重礼教/端正' },
            '偏印': { meaning:'偏门学问/继母', traits:'思维独特/好研究/孤僻', career:'宗教/哲学/玄学/医学', emotion:'内向/多愁善感' },
            '正印': { meaning:'母亲/学业/贵人', traits:'善良/有爱心/好学', career:'教育/学术/慈善', emotion:'依赖性/受保护' },
            '比肩': { meaning:'自我/同辈', traits:'独立/刚强', career:'同行业', emotion:'重情义' }
        };
        return details[god] || { meaning:'—', traits:'—', career:'—', emotion:'—' };
    }

    // ========== 10. 十二宫位分析 ==========
    calcTwelvePalaces(pillars) {
        const p = pillars;
        return [
            { name:'命宫', pillar:'年柱', stem:p[0].stem, branch:p[0].branch, desc:'先天命格/整体格局' },
            { name:'财帛宫', pillar:'日支', stem:'—', branch:p[2].branch, desc:'财富能力/理财方式' },
            { name:'官禄宫', pillar:'月柱', stem:p[1].stem, branch:p[1].branch, desc:'事业/职场/社会地位' },
            { name:'夫妻宫', pillar:'日支', stem:'—', branch:p[2].branch, desc:'婚姻/配偶/感情' },
            { name:'子女宫', pillar:'时柱', stem:p[3].stem, branch:p[3].branch, desc:'子女/晚年/学生' },
            { name:'福德宫', pillar:'年支', stem:'—', branch:p[0].branch, desc:'精神生活/福气' }
        ];
    }

    // ========== 11. 袁天罡称骨算命 ==========
    calcBoneWeight(year, month, day, hour) {
        const yearWeights = {
            '甲子':1.2,'乙丑':0.9,'丙寅':0.6,'丁卯':0.7,'戊辰':1.2,'己巳':0.5,'庚午':0.9,'辛未':0.8,
            '壬申':0.7,'癸酉':0.8,'甲戌':1.5,'乙亥':0.9,'丙子':1.6,'丁丑':0.8,'戊寅':0.8,'己卯':1.9,
            '庚辰':1.2,'辛巳':0.6,'壬午':0.8,'癸未':0.7,'甲申':0.5,'乙酉':1.5,'丙戌':0.6,'丁亥':1.6,
            '戊子':1.5,'己丑':0.7,'庚寅':0.9,'辛卯':1.2,'壬辰':1.0,'癸巳':0.7,'甲午':1.5,'乙未':0.6,
            '丙申':0.5,'丁酉':1.4,'戊戌':1.4,'己亥':0.9,'庚子':0.7,'辛丑':0.7,'壬寅':0.9,'癸卯':1.2,
            '甲辰':0.8,'乙巳':0.7,'丙午':1.3,'丁未':0.5,'戊申':1.4,'己酉':0.5,'庚戌':0.9,'辛亥':1.7,
            '壬子':0.5,'癸丑':0.7,'甲寅':1.2,'乙卯':0.8,'丙辰':0.8,'丁巳':0.6,'戊午':1.9,'己未':0.6,
            '庚申':0.8,'辛酉':1.6,'壬戌':1.0,'癸亥':0.7
        };
        const monthWeights = [0,0.6,0.7,1.8,0.9,0.5,1.6,0.9,1.5,1.8,0.8,0.9,0.5];
        const dayWeights = [0,0.5,1.0,0.8,1.5,1.6,1.5,0.8,1.6,0.8,1.6,0.9,1.7,0.8,1.7,1.0,0.8,0.9,1.8,0.5,1.5,1.0,0.9,0.8,0.9,1.5,1.8,0.7,0.8,1.6,0.6];
        const hourWeights = [1.6,0.6,0.7,1.0,0.9,1.6,1.0,0.8,0.8,0.9,0.6,0.6];

        const stemIdx = ((year - 4) % 10 + 10) % 10;
        const branchIdx = ((year - 4) % 12 + 12) % 12;
        const ganzhi = this.TIAN_GAN[stemIdx] + this.DI_ZHI[branchIdx];
        const yw = yearWeights[ganzhi] || 0.7;
        const mw = monthWeights[month] || 0.7;
        const dw = dayWeights[day] || 0.8;
        const hourBranch = this.hourToBranch(hour);
        const hw = hourWeights[hourBranch] || 0.8;
        const total = yw + mw + dw + hw;
        const totalStr = total.toFixed(1);

        const interpretations = {
            '2': '一生劳碌奔波/需自强不息',
            '3': '中等之命/衣食无忧/勤劳致富',
            '4': '福禄双全/一生较为顺遂',
            '5': '富贵之命/福寿绑全/名利兼收',
            '6': '大富大贵/权倾一方',
            '7': '极贵之命/非同一般'
        };
        const level = Math.min(7, Math.max(2, Math.floor(total)));
        const interp = interpretations[level] || '中等之命';

        return { total: parseFloat(totalStr), year: yw, month: mw, day: dw, hour: hw, ganzhi, interpretation: interp, level };
    }

    // ========== 12. 纳音五行详解 ==========
    getNayinDetail(nayin) {
        const details = {
            '海中金':'深藏不露/潜力巨大/大器晚成','炉中火':'热情如火/脾气急躁/有冲劲',
            '大林木':'根基深厚/稳重踏实/适合团队','路旁土':'随遇而安/包容性强/平和温顺',
            '剑锋金':'锋利决断/意志坚定/不畏困难','山头火':'志向远大/高处不胜寒/独立',
            '涧下水':'清澈纯净/灵活聪明/低调内敛','城头土':'稳固根基/保守安全/有城府',
            '白蜡金':'精致细腻/追求完美/洁身自好','杨柳木':'柔韧有余/适应力强/多情善感',
            '泉中水':'源源不断/生命力强/智慧内敛','屋上土':'安居乐业/务实保守/重家庭',
            '霹雳火':'爆发力强/瞬间成就/变化莫测','松柏木':'坚韧不拔/四季常青/长寿之象',
            '长流水':'绵延不绝/感情丰富/难以停歇','砂石金':'埋藏于土/需经磨砺/大器晚成',
            '山下火':'温和持久/默默耕耘/不张扬','平地木':'根浅易摇/需要保护/适应力一般',
            '壁上土':'装饰之土/注重表面/讲究体面','金箔金':'光鲜亮丽/薄而易碎/需小心维护',
            '覆灯火':'微光持久/照亮他人/内心温暖','天河水':'高远辽阔/不食人间烟火/清高',
            '大驿土':'承载万物/胸怀宽广/能者居之','钗钏金':'装饰之金/讲究美观/精致优雅',
            '桑柘木':'实用之木/养蚕纺织/勤劳务实','大溪水':'奔流不息/气势磅礴/难以阻挡',
            '沙中土':'沙漠之土/环境艰难/需自强','天上火':'至高无上/光芒万丈/尊贵之象',
            '石榴木':'硕果累累/晚年丰收/子孙满堂','大海水':'包容万象/深不可测/大智若愚'
        };
        return details[nayin] || '纳音含义未录入';
    }

    // ========== 13. 五行补救方案 ==========
    calcWuxingRemedy(wuxingCount) {
        const remedies = {
            '木': { color:'绿色/青色', direction:'东方', food:'蔬菜/酸味食物', career:'教育/文化/园艺/木材', number:'3和8', advice:'多亲近自然/养植物' },
            '火': { color:'红色/紫色', direction:'南方', food:'苦味食物/辣椒', career:'电子/能源/餐饮/演艺', number:'2和7', advice:'多运动/保持热情' },
            '土': { color:'黄色/棕色', direction:'中央', food:'甜味食物/五谷', career:'房地产/建筑/农业', number:'5和0', advice:'稳重处事/脚踏实地' },
            '金': { color:'白色/金色', direction:'西方', food:'辛辣食物/肉类', career:'金融/机械/法律/军警', number:'4和9', advice:'做事果断/讲究原则' },
            '水': { color:'黑色/蓝色', direction:'北方', food:'咸味食物/水产', career:'航运/旅游/传媒/IT', number:'1和6', advice:'灵活应变/增长智慧' }
        };

        const sorted = Object.entries(wuxingCount).sort((a,b) => a[1] - b[1]);
        const weakest = sorted[0];
        const strongest = sorted[sorted.length - 1];

        return {
            lack: weakest[0],
            lackCount: weakest[1],
            excess: strongest[0],
            excessCount: strongest[1],
            remedy: remedies[weakest[0]],
            all: remedies
        };
    }

    // ========== 14. 今日运势 ==========
    calcDailyFortune(result) {
        const today = new Date();
        const todayPillar = this.calcDayPillar(today.getFullYear(), today.getMonth()+1, today.getDate());
        const tenGod = this.calcTenGod(result.dayMasterIdx, todayPillar.stemIdx);

        const fortuneMap = {
            '比肩': { level:3, text:'平稳之日/适合合作/谨慎投资', yi:'社交/合作/运动', ji:'借钱/冒险/独断' },
            '劫财': { level:2, text:'需防破财/注意竞争/管好钱包', yi:'运动/锻炼', ji:'大额消费/赌博/借贷' },
            '食神': { level:4, text:'好运之日/才华横溢/享受美食', yi:'创作/美食/约会/面试', ji:'争吵/诉讼' },
            '伤官': { level:2, text:'口舌之日/注意言辞/小心冲突', yi:'创新/艺术/独处', ji:'谈判/见领导/签合同' },
            '偏财': { level:4, text:'偏财运佳/有意外收获/社交活跃', yi:'投资/社交/约会/购物', ji:'保守/宅家' },
            '正财': { level:4, text:'财运稳定/工作顺利/适合理财', yi:'工作/理财/签约/购物', ji:'投机/冒险' },
            '偏官': { level:2, text:'压力较大/有挑战/需谨慎行事', yi:'健身/挑战/改变', ji:'冲动/争执/签约' },
            '正官': { level:4, text:'贵人相助/事业顺利/适合求职', yi:'面试/求职/见领导', ji:'违规/迟到' },
            '偏印': { level:3, text:'思绪纷飞/适合学习/灵感丰富', yi:'学习/冥想/研究/看书', ji:'社交/聚会' },
            '正印': { level:5, text:'大吉之日/贵人运旺/考试顺利', yi:'考试/学习/拜访长辈', ji:'冒险/争吵' }
        };

        const fortune = fortuneMap[tenGod] || { level:3, text:'平平淡淡/随遇而安', yi:'休息', ji:'无' };

        return {
            todayGanZhi: todayPillar.stem + todayPillar.branch,
            todayWuxing: this.WU_XING_GAN[todayPillar.stemIdx],
            tenGod,
            ...fortune,
            todayNayin: this.calcNayin(todayPillar.stemIdx, todayPillar.branchIdx)
        };
    }

    // ========== 15. 月运分析 ==========
    calcMonthlyFortune(result, year) {
        const months = [];
        for (let m = 1; m <= 12; m++) {
            const midDay = 15;
            const dayP = this.calcDayPillar(year, m, midDay);
            const yearStemIdx = ((year - 4) % 10 + 10) % 10;
            const monthP = this.calcMonthPillar(year, m, midDay, yearStemIdx);
            const tenGod = this.calcTenGod(result.dayMasterIdx, monthP.stemIdx);

            const fortuneMap = {
                '比肩':3, '劫财':2, '食神':4, '伤官':2,
                '偏财':4, '正财':4, '偏官':2, '正官':4,
                '偏印':3, '正印':5
            };
            months.push({
                month: m,
                stem: monthP.stem,
                branch: monthP.branch,
                tenGod,
                level: fortuneMap[tenGod] || 3,
                nayin: this.calcNayin(monthP.stemIdx, monthP.branchIdx)
            });
        }
        return months;
    }

    // ========== 19. 流年详解 ==========
    getLiuNianDetail(result, lnStemIdx, lnBranchIdx) {
        const tenGod = this.calcTenGod(result.dayMasterIdx, lnStemIdx);
        const detail = this.getTenGodDetail(tenGod);
        const nayin = this.calcNayin(lnStemIdx, lnBranchIdx);
        const nayinDetail = this.getNayinDetail(nayin);

        // 与日支的关系
        const dayBranch = result.pillars[2].branchIdx;
        let branchRelation = '平和';
        const liuChong = [[0,6],[1,7],[2,8],[3,9],[4,10],[5,11]];
        for (const [a,b] of liuChong) {
            if ((dayBranch === a && lnBranchIdx === b) || (dayBranch === b && lnBranchIdx === a)) {
                branchRelation = '冲（变动/波折）';
            }
        }
        const liuHe = [[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
        for (const [a,b] of liuHe) {
            if ((dayBranch === a && lnBranchIdx === b) || (dayBranch === b && lnBranchIdx === a)) {
                branchRelation = '合（和顺/机遇）';
            }
        }

        return { tenGod, detail, nayin, nayinDetail, branchRelation };
    }

    // ========== 格式化四柱为文本 (供AI阅读) ==========
    toTextSummary(result, gender) {
        const p = result.pillars;
        return `
【八字排盘】
性别: ${gender === 'male' ? '男' : '女'}
公历: ${result.solarDate.year}年${result.solarDate.month}月${result.solarDate.day}日 ${result.birthHour !== null ? result.birthHour + '时' : '时辰未知'}
属相: ${result.shengXiao}

四柱:
  年柱: ${p[0].stem}${p[0].branch} (${p[0].nayin}) 十神:${p[0].tenGod}
  月柱: ${p[1].stem}${p[1].branch} (${p[1].nayin}) 十神:${p[1].tenGod}
  日柱: ${p[2].stem}${p[2].branch} (${p[2].nayin}) [日主:${p[2].stem}${p[2].wuxing}]
  时柱: ${p[3].stem}${p[3].branch} (${p[3].nayin}) 十神:${p[3].tenGod}

日主: ${result.dayMaster} (${result.strength.level} - ${result.strength.desc})

藏干:
  年支${p[0].branch}: ${p[0].hiddenStems.join('/')}
  月支${p[1].branch}: ${p[1].hiddenStems.join('/')}
  日支${p[2].branch}: ${p[2].hiddenStems.join('/')}
  时支${p[3].branch}: ${p[3].hiddenStems.join('/')}

自坐: 年${p[0].selfSit} 月${p[1].selfSit} 日${p[2].selfSit} 时${p[3].selfSit}
空亡: ${result.kongWang.join('/')}
神煞: ${result.shenSha.join('/')}

五行统计: 木${result.wuxingCount['木']} 火${result.wuxingCount['火']} 土${result.wuxingCount['土']} 金${result.wuxingCount['金']} 水${result.wuxingCount['水']}
`.trim();
    }
}

window.BaziEngine = new BaziEngine();

// ============================================================
// 4. BirthdayGames — 小游戏系统 (功能111-118)
// ============================================================
// ============================================================
// 4. BirthdayGames — 小游戏系统 (功能111-118 + 30种玩法增强)
// ============================================================
class BirthdayGames {
    constructor(store, audio, effects) {
        this.store = store;
        this.audio = audio;
        this.effects = effects;

        // ========== 礼物掉落池 ==========
        this.giftPool = {
            common:    [
                { name: '小蛋糕', emoji: '🧁', desc: '可爱的迷你蛋糕', rarity: '普通' },
                { name: '彩虹糖', emoji: '🍬', desc: '五彩缤纷的糖果', rarity: '普通' },
                { name: '小花束', emoji: '🌸', desc: '一小束鲜花', rarity: '普通' },
                { name: '气球一束', emoji: '🎈', desc: '五颜六色的气球', rarity: '普通' },
                { name: '饼干礼盒', emoji: '🍪', desc: '手工饼干礼盒', rarity: '普通' },
                { name: '奶茶券', emoji: '☕', desc: '一杯虚拟奶茶', rarity: '普通' }
            ],
            rare:      [
                { name: '小熊玩偶', emoji: '🧸', desc: '软绵绵的小熊', rarity: '稀有' },
                { name: '大花束', emoji: '💐', desc: '一大捧鲜花', rarity: '稀有' },
                { name: '音乐盒', emoji: '🎵', desc: '旋转的音乐盒', rarity: '稀有' },
                { name: '香薰蜡烛', emoji: '🕯️', desc: '薰衣草香薰', rarity: '稀有' },
                { name: '精装绘本', emoji: '📖', desc: '精美插画绘本', rarity: '稀有' },
                { name: '软绵围巾', emoji: '🧣', desc: '温暖的手织围巾', rarity: '稀有' }
            ],
            epic:      [
                { name: '水晶球', emoji: '💎', desc: '透明的魔法水晶球', rarity: '史诗' },
                { name: '皇冠头饰', emoji: '👑', desc: '闪耀的公主皇冠', rarity: '史诗' },
                { name: '迷你小提琴', emoji: '🎻', desc: '精致的小提琴模型', rarity: '史诗' },
                { name: '星空灯', emoji: '✨', desc: '投射星空的小灯', rarity: '史诗' },
                { name: '蝴蝶标本', emoji: '🦋', desc: '美丽的蝴蝶标本', rarity: '史诗' },
                { name: '彩虹瓶', emoji: '🌈', desc: '装着彩虹的玻璃瓶', rarity: '史诗' }
            ],
            legendary: [
                { name: '梦幻城堡模型', emoji: '🏰', desc: '精致的城堡微缩模型', rarity: '传说' },
                { name: '独角兽玩偶', emoji: '🦄', desc: '梦幻独角兽大玩偶', rarity: '传说' },
                { name: '流星许愿瓶', emoji: '💫', desc: '封存流星的许愿瓶', rarity: '传说' },
                { name: '月光宝盒', emoji: '🌙', desc: '散发月光的神秘宝盒', rarity: '传说' }
            ],
            limited:   [
                { name: '黄金蛋糕', emoji: '🎂', desc: '镀金的传奇蛋糕', rarity: '限定' },
                { name: '永恒之心', emoji: '💝', desc: '永不凋谢的心形宝石', rarity: '限定' }
            ]
        };

        // ========== 装饰道具池 ==========
        this.decoPool = ['🍓', '🫐', '🍫', '🌺', '⭐', '👑'];

        // ========== 贴纸池 ==========
        this.stickerDefs = {
            shining_star:  { id: 'shining_star',  emoji: '⭐', name: '闪亮之星',  condition: '任意游戏得分≥20' },
            champion_cup:  { id: 'champion_cup',  emoji: '🏆', name: '冠军杯',    condition: '任意游戏得分≥50' },
            heart_bubble:  { id: 'heart_bubble',  emoji: '💖', name: '爱心泡泡',  condition: '记忆配对一次通关' },
            supernova:     { id: 'supernova',     emoji: '🌟', name: '超新星',    condition: '触发Fever模式' },
            circus:        { id: 'circus',         emoji: '🎪', name: '马戏团',    condition: '弹珠机连续3次好运' },
            burning:       { id: 'burning',        emoji: '🔥', name: '燃烧吧',    condition: '达成10连击Combo' },
            unicorn:       { id: 'unicorn',        emoji: '🦄', name: '独角兽',    condition: '任意游戏达到S评级' },
            rainbow_bridge:{ id: 'rainbow_bridge', emoji: '🌈', name: '彩虹桥',    condition: '累计玩30局游戏' }
        };

        // ========== 徽章定义 ==========
        this.badgeDefs = {
            first_play:    { id: 'game_first_play',   name: '🎮 初次游玩',     condition: '第一次玩任意游戏' },
            combo_master:  { id: 'game_combo_master',  name: '🔥 连击大师',     condition: '单局达成20 Combo' },
            fever_expert:  { id: 'game_fever_expert',  name: '💥 Fever达人',    condition: '触发5次Fever模式' },
            sharpshooter:  { id: 'game_sharpshooter',  name: '🎯 神枪手',       condition: '打蜡烛得分≥30' },
            memory_genius: { id: 'game_memory_genius', name: '🧠 记忆天才',     condition: '记忆配对20步内完成' },
            lucky_king:    { id: 'game_lucky_king',    name: '🎰 欧皇',         condition: '转盘抽到传说奖品' },
            all_rounder:   { id: 'game_all_rounder',   name: '🏆 全能王',       condition: '8个游戏都玩过' },
            game_king:     { id: 'game_king',          name: '👑 游戏之王',     condition: '累计总得分达5000' },
            collector:     { id: 'game_collector',     name: '💎 收藏家',       condition: '礼物柜集齐20种不同礼物' },
            lightning:     { id: 'game_lightning',     name: '⚡ 闪电手',       condition: '戳气球单局≥60分' }
        };

        // ========== 每日挑战池 ==========
        this.challengePool = [
            { id: 'catch_25',      desc: '接礼物得分≥25',         gameId: 'catch',   target: 25,  reward: { type: 'gift', rarity: 'epic' } },
            { id: 'pop_45',        desc: '戳气球得分≥45',         gameId: 'pop',     target: 45,  reward: { type: 'tickets', amount: 2 } },
            { id: 'memory_25',     desc: '记忆配对25步内完成',     gameId: 'memory',  target: 25,  reward: { type: 'fragments', kind: 'star', amount: 3 } },
            { id: 'whack_20',      desc: '打蜡烛得分≥20',         gameId: 'whack',   target: 20,  reward: { type: 'decos', amount: 2 } },
            { id: 'fever_any',     desc: '任意游戏触发Fever',      gameId: 'any',     target: 1,   reward: { type: 'stickers', amount: 2 } },
            { id: 'play_3',        desc: '连续玩3局游戏',          gameId: 'any',     target: 3,   reward: { type: 'exp_multi', amount: 3 } },
            { id: 's_rank',        desc: '任意游戏达成S评级',      gameId: 'any',     target: 1,   reward: { type: 'gift', rarity: 'legendary' } }
        ];

        // ========== 等级定义 ==========
        this.levelDefs = [
            { level: 1,  exp: 0,    title: '🌱 新手',     unlock: null },
            { level: 2,  exp: 50,   title: '🌿 初级玩家', unlock: '篮子皮肤-粉色' },
            { level: 3,  exp: 150,  title: '🌸 进阶玩家', unlock: '篮子皮肤-紫色' },
            { level: 4,  exp: 300,  title: '🌺 熟练玩家', unlock: null },
            { level: 5,  exp: 500,  title: '⭐ 高级玩家', unlock: '气球皮肤-星星款' },
            { level: 6,  exp: 750,  title: '💫 资深玩家', unlock: null },
            { level: 7,  exp: 1000, title: '🌟 专家',     unlock: null },
            { level: 8,  exp: 1200, title: '💎 钻石玩家', unlock: '全金色UI特效' },
            { level: 9,  exp: 1600, title: '✨ 大师',     unlock: null },
            { level: 10, exp: 2000, title: '👑 传奇玩家', unlock: '专属烟花样式' }
        ];

        // ========== 游戏及格阈值 ==========
        this.thresholds = {
            catch: 15, pop: 30, memory: 30, whack: 15, puzzle: 50,
            scratch: 0, pinball: 0, wheel: 0
        };

        // 初始化每日挑战
        this.checkDailyChallenge();
    }

    // ================================================================
    // 通用：创建模态框
    // ================================================================
    createModal(title, bodyHtml, onClose) {
        const overlay = document.createElement('div');
        overlay.className = 'bday-modal-overlay';
        overlay.innerHTML = `
            <div class="bday-modal-card bday-modal-large">
                <div class="bday-modal-header">
                    <button class="bday-back-btn" id="gameCloseBtn"><i class="fas fa-chevron-left"></i></button>
                    <span>${title}</span>
                    <span></span>
                </div>
                <div class="bday-modal-body" style="padding:0;position:relative;overflow:hidden;">${bodyHtml}</div>
            </div>
        `;
        document.getElementById('birthdayApp').appendChild(overlay);
        overlay.querySelector('#gameCloseBtn').onclick = () => {
            overlay.remove();
            onClose?.();
        };
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) { overlay.remove(); onClose?.(); }
        });
        return overlay;
    }

    // ================================================================
    // 通用：每日挑战检查
    // ================================================================
    checkDailyChallenge() {
        const todayStr = new Date().toISOString().split('T')[0];
        const data = this.store.get();
        const gs = data.gameStats;
        if (!gs.dailyChallenge || gs.dailyChallenge.date !== todayStr) {
            const challenge = this.challengePool[Math.floor(Math.random() * this.challengePool.length)];
            this.store.update(d => {
                d.gameStats.dailyChallenge = {
                    ...challenge,
                    completed: false,
                    date: todayStr,
                    progress: 0
                };
            });
        }
    }

    // ================================================================
    // 通用：获取评级
    // ================================================================
    getRating(gameId, score, moves) {
        const threshold = this.thresholds[gameId] || 15;
        // 对于 memory 和 puzzle，分数其实是步数越低越好
        if (gameId === 'memory' || gameId === 'puzzle') {
            if (moves <= threshold * 0.6) return 'S';
            if (moves <= threshold) return 'A';
            if (moves <= threshold * 1.5) return 'B';
            return 'C';
        }
        if (score >= threshold * 1.5) return 'S';
        if (score >= threshold) return 'A';
        if (score >= threshold * 0.6) return 'B';
        return 'C';
    }

    getRatingEmoji(rating) {
        return { S: '✨ S', A: '🌟 A', B: '⭐ B', C: 'C' }[rating] || 'C';
    }

    getRatingColor(rating) {
        return { S: '#FFD700', A: '#C9A7EB', B: '#98D8C8', C: '#ccc' }[rating] || '#ccc';
    }

    // ================================================================
    // 通用：根据评级掉落礼物
    // ================================================================
    rollGift(rating) {
        let pool;
        if (rating === 'S') {
            // 必得史诗以上
            const roll = Math.random();
            if (roll < 0.01) pool = this.giftPool.limited;
            else if (roll < 0.15) pool = this.giftPool.legendary;
            else pool = this.giftPool.epic;
        } else if (rating === 'A') {
            const roll = Math.random();
            if (roll < 0.05) pool = this.giftPool.epic;
            else pool = this.giftPool.rare;
        } else if (rating === 'B') {
            const roll = Math.random();
            if (roll < 0.50) pool = this.giftPool.common;
            else if (roll < 0.80) pool = this.giftPool.rare;
            else if (roll < 0.95) pool = this.giftPool.epic;
            else if (roll < 0.99) pool = this.giftPool.legendary;
            else pool = this.giftPool.limited;
        } else {
            pool = this.giftPool.common;
        }
        return pool[Math.floor(Math.random() * pool.length)];
    }

    // ================================================================
    // 通用：随机碎片类型
    // ================================================================
    rollFragment() {
        const kinds = ['heart', 'star', 'rainbow', 'dream'];
        const weights = [0.4, 0.3, 0.2, 0.1];
        const r = Math.random();
        let sum = 0;
        for (let i = 0; i < kinds.length; i++) {
            sum += weights[i];
            if (r < sum) return kinds[i];
        }
        return 'heart';
    }

    fragmentEmoji(kind) {
        return { heart: '❤️', star: '⭐', rainbow: '🌈', dream: '🦄' }[kind] || '🧩';
    }

    fragmentName(kind) {
        return { heart: '爱心碎片', star: '星光碎片', rainbow: '彩虹碎片', dream: '梦幻碎片' }[kind] || '碎片';
    }

    // ================================================================
    // 通用：检查幸运暴击
    // ================================================================
    checkLuckyCrit() {
        return Math.random() < 0.08; // 8%概率暴击
    }

    // ================================================================
    // 通用：检查每日首胜
    // ================================================================
    isDailyFirstWin() {
        const todayStr = new Date().toISOString().split('T')[0];
        const gs = this.store.get().gameStats;
        return gs.dailyFirstWin !== todayStr;
    }

    // ================================================================
    // 通用：计算经验
    // ================================================================
    calcExp(baseScore, rating) {
        let exp = 10 + baseScore;
        const ratingMulti = { S: 3, A: 2, B: 1.5, C: 1 }[rating] || 1;
        exp = Math.floor(exp * ratingMulti);
        if (this.isDailyFirstWin()) {
            exp *= 2;
        }
        return exp;
    }

    // ================================================================
    // 通用：升级检查
    // ================================================================
    checkLevelUp(gs) {
        for (let i = this.levelDefs.length - 1; i >= 0; i--) {
            if (gs.exp >= this.levelDefs[i].exp) {
                if (gs.level < this.levelDefs[i].level) {
                    gs.level = this.levelDefs[i].level;
                    gs.title = this.levelDefs[i].title;
                    if (this.levelDefs[i].unlock) {
                        gs.unlockedSkins.push(this.levelDefs[i].unlock);
                    }
                    return this.levelDefs[i]; // 返回升级信息
                }
                break;
            }
        }
        return null;
    }

    // ================================================================
    // 通用：检查贴纸解锁
    // ================================================================
    checkStickers(gs, gameId, score, hadFever, maxCombo) {
        const earned = [];
        if (score >= 20 && !gs.stickers.includes('shining_star')) {
            gs.stickers.push('shining_star');
            earned.push(this.stickerDefs.shining_star);
        }
        if (score >= 50 && !gs.stickers.includes('champion_cup')) {
            gs.stickers.push('champion_cup');
            earned.push(this.stickerDefs.champion_cup);
        }
        if (hadFever && !gs.stickers.includes('supernova')) {
            gs.stickers.push('supernova');
            earned.push(this.stickerDefs.supernova);
        }
        if (maxCombo >= 10 && !gs.stickers.includes('burning')) {
            gs.stickers.push('burning');
            earned.push(this.stickerDefs.burning);
        }
        const rating = this.getRating(gameId, score);
        if (rating === 'S' && !gs.stickers.includes('unicorn')) {
            gs.stickers.push('unicorn');
            earned.push(this.stickerDefs.unicorn);
        }
        if (gs.totalGamesPlayed >= 30 && !gs.stickers.includes('rainbow_bridge')) {
            gs.stickers.push('rainbow_bridge');
            earned.push(this.stickerDefs.rainbow_bridge);
        }
        return earned;
    }

    // ================================================================
    // 通用：检查徽章
    // ================================================================
    checkBadges(gs, gameId, score, maxCombo, moves) {
        const earned = [];
        const award = (defKey) => {
            const def = this.badgeDefs[defKey];
            if (def && !gs.achievementWall.includes(def.id)) {
                gs.achievementWall.push(def.id);
                earned.push(def);
                // 也存到全局徽章
                if (window.BirthdayApp) {
                    window.BirthdayApp.awardBadge(def.id, def.name, def.name.substring(0, 2));
                }
            }
        };

        if (gs.totalGamesPlayed === 1) award('first_play');
        if (maxCombo >= 20) award('combo_master');
        if (gs.feverCount >= 5) award('fever_expert');
        if (gameId === 'whack' && score >= 30) award('sharpshooter');
        if (gameId === 'memory' && moves && moves <= 20) award('memory_genius');
        if (gs.totalScore >= 5000) award('game_king');
        if (gameId === 'pop' && score >= 60) award('lightning');

        // 全能王：8个游戏都玩过
        const allGames = ['catch', 'pop', 'memory', 'wheel', 'puzzle', 'whack', 'pinball', 'scratch'];
        if (allGames.every(g => (gs.playCount[g] || 0) > 0)) award('all_rounder');

        // 收藏家：检查礼物柜
        const data = this.store.get();
        const uniqueGifts = new Set((data.gifts || []).map(g => g.name));
        if (uniqueGifts.size >= 20) award('collector');

        return earned;
    }

    // ================================================================
    // 通用：每日挑战进度检查
    // ================================================================
    updateDailyChallenge(gameId, score, hadFever, rating) {
        const data = this.store.get();
        const ch = data.gameStats.dailyChallenge;
        if (!ch || ch.completed) return null;

        let completed = false;
        if (ch.gameId === gameId || ch.gameId === 'any') {
            if (ch.id === 'catch_25' && score >= 25) completed = true;
            if (ch.id === 'pop_45' && score >= 45) completed = true;
            if (ch.id === 'memory_25' && score <= 25) completed = true;
            if (ch.id === 'whack_20' && score >= 20) completed = true;
            if (ch.id === 'fever_any' && hadFever) completed = true;
            if (ch.id === 's_rank' && rating === 'S') completed = true;
            if (ch.id === 'play_3') {
                ch.progress = (ch.progress || 0) + 1;
                if (ch.progress >= 3) completed = true;
            }
        }

        if (completed) {
            this.store.update(d => { d.gameStats.dailyChallenge.completed = true; });
            return ch;
        } else {
            this.store.update(d => {
                if (d.gameStats.dailyChallenge) d.gameStats.dailyChallenge.progress = ch.progress || 0;
            });
            return null;
        }
    }

    // ================================================================
    // 通用：发放每日挑战奖励
    // ================================================================
    giveChallengeReward(challenge) {
        if (!challenge || !challenge.reward) return '';
        const r = challenge.reward;
        let rewardText = '';
        this.store.update(d => {
            const gs = d.gameStats;
            switch (r.type) {
                case 'gift': {
                    const pool = r.rarity === 'legendary' ? this.giftPool.legendary :
                                 r.rarity === 'epic' ? this.giftPool.epic :
                                 this.giftPool.rare;
                    const gift = pool[Math.floor(Math.random() * pool.length)];
                    d.gifts.push({ ...gift, id: Date.now(), time: Date.now() });
                    rewardText = `${gift.emoji} ${gift.name}`;
                    break;
                }
                case 'tickets':
                    gs.tickets = (gs.tickets || 0) + r.amount;
                    rewardText = `🎫 抽奖券x${r.amount}`;
                    break;
                case 'fragments':
                    gs.fragments[r.kind] = (gs.fragments[r.kind] || 0) + r.amount;
                    rewardText = `🧩 ${this.fragmentName(r.kind)}x${r.amount}`;
                    break;
                case 'decos':
                    for (let i = 0; i < r.amount; i++) {
                        const deco = this.decoPool[Math.floor(Math.random() * this.decoPool.length)];
                        if (!gs.unlockedDecos.includes(deco)) gs.unlockedDecos.push(deco);
                    }
                    rewardText = `🎨 装饰道具x${r.amount}`;
                    break;
                case 'stickers':
                    // 随机给未拥有的贴纸
                    const allStickerIds = Object.keys(this.stickerDefs);
                    const unowned = allStickerIds.filter(s => !gs.stickers.includes(s));
                    for (let i = 0; i < Math.min(r.amount, unowned.length); i++) {
                        gs.stickers.push(unowned[i]);
                    }
                    rewardText = `🏷️ 贴纸x${Math.min(r.amount, unowned.length)}`;
                    break;
                case 'exp_multi':
                    // 下一局经验倍率由结算时处理这里标记
                    gs._expMultiBonus = r.amount;
                    rewardText = `📊 经验x${r.amount}倍（下局生效）`;
                    break;
            }
        });
        return rewardText;
    }

    // ================================================================
    // 通用：游戏结算 — 核心方法
    // ================================================================
    settleGame(gameId, score, extra = {}) {
        const { moves, hadFever, maxCombo, pinballStreak } = extra;
        const rating = (gameId === 'memory' || gameId === 'puzzle')
            ? this.getRating(gameId, 0, moves || score)
            : this.getRating(gameId, score);

        // 幸运暴击
        const isCrit = this.checkLuckyCrit();
        const critMulti = isCrit ? 3 : 1;

        // 金币
        let coinReward = score * critMulti;

        // 每日首胜
        const isFirstWin = this.isDailyFirstWin();

        // 经验
        let expEarned = this.calcExp(score, rating);
        // 检查是否有挑战的经验倍率
        const gs0 = this.store.get().gameStats;
        if (gs0._expMultiBonus) {
            expEarned *= gs0._expMultiBonus;
        }

        // 抽奖券
        let ticketsEarned = { S: 3, A: 2, B: 1, C: 0 }[rating] || 0;

        // 礼物掉落
        const gift = this.rollGift(rating);

        // 碎片
        const fragKind = this.rollFragment();
        const fragCount = rating === 'S' ? 3 : rating === 'A' ? 2 : 1;

        // 装饰道具（B以上）
        let decoEarned = null;
        if (rating === 'S' || rating === 'A' || rating === 'B') {
            decoEarned = this.decoPool[Math.floor(Math.random() * this.decoPool.length)];
        }

        // 连胜
        let winStreak = 0;
        const passThreshold = (gameId === 'memory' || gameId === 'puzzle')
            ? (moves || score) <= this.thresholds[gameId]
            : score >= this.thresholds[gameId] * 0.6;

        // 高分记录
        let isNewHighScore = false;

        // 写入存储
        let levelUpInfo = null;
        let earnedStickers = [];
        let earnedBadges = [];
        let challengeCompleted = null;

        this.store.update(d => {
            const gs = d.gameStats;

            // 总计
            gs.totalGamesPlayed++;
            gs.totalScore += score;
            gs.playCount[gameId] = (gs.playCount[gameId] || 0) + 1;

            // 高分
            const prevHigh = gs.highScores[gameId] || 0;
            if (gameId === 'memory' || gameId === 'puzzle') {
                if (prevHigh === 0 || (moves || score) < prevHigh) {
                    gs.highScores[gameId] = moves || score;
                    isNewHighScore = true;
                }
            } else {
                if (score > prevHigh) {
                    gs.highScores[gameId] = score;
                    isNewHighScore = true;
                }
            }

            // 连胜
            if (passThreshold) {
                gs.winStreak++;
            } else {
                gs.winStreak = 0;
            }
            winStreak = gs.winStreak;

            // 连胜额外奖励
            if (winStreak >= 3) {
                coinReward += winStreak * 2;
                ticketsEarned += 1;
            }

            // Combo/Fever记录
            if (maxCombo && maxCombo > gs.maxCombo) gs.maxCombo = maxCombo;
            if (hadFever) gs.feverCount++;

            // 每日首胜标记
            if (isFirstWin) {
                gs.dailyFirstWin = new Date().toISOString().split('T')[0];
                coinReward *= 2;
            }

            // 暴击
            if (isCrit) {
                ticketsEarned *= 3;
            }

            // 经验
            gs.exp += expEarned;

            // 清除经验倍率 bonus
            delete gs._expMultiBonus;

            // 升级
            levelUpInfo = this.checkLevelUp(gs);

            // 抽奖券
            gs.tickets = (gs.tickets || 0) + ticketsEarned;

            // 碎片
            gs.fragments[fragKind] = (gs.fragments[fragKind] || 0) + fragCount;

            // 装饰道具
            if (decoEarned && !gs.unlockedDecos.includes(decoEarned)) {
                gs.unlockedDecos.push(decoEarned);
            }

            // 礼物存入礼物柜
            d.gifts.push({ ...gift, id: Date.now(), time: Date.now() });

            // 贴纸
            earnedStickers = this.checkStickers(gs, gameId, score, hadFever, maxCombo || 0);

            // 徽章
            earnedBadges = this.checkBadges(gs, gameId, score, maxCombo || 0, moves);
        });

        // 每日挑战
        challengeCompleted = this.updateDailyChallenge(gameId, score, hadFever, rating);
        let challengeRewardText = '';
        if (challengeCompleted) {
            challengeRewardText = this.giveChallengeReward(challengeCompleted);
        }

        // 金币存入QQ钱包
        if (coinReward > 0 && window.BirthdayApp) {
            window.BirthdayApp.bridgeToQQWallet(coinReward, `${this.getGameName(gameId)}奖励`);
        }

        // S级触发礼物雨
        if (rating === 'S') {
            this.effects.burstConfetti(80);
            this.audio.playSfx('cheer');
        }

        // 新高分触发烟花
        if (isNewHighScore) {
            this.effects.toggle('fireworks', true);
            setTimeout(() => this.effects.toggle('fireworks', false), 3000);
        }

        // 暴击提示
        if (isCrit) {
            this.showCritPopup();
        }

        // 返回结算数据
        return {
            gameId, score, moves, rating, isCrit, critMulti,
            coinReward, expEarned, ticketsEarned,
            gift, fragKind, fragCount, decoEarned,
            isFirstWin, winStreak, isNewHighScore,
            levelUpInfo, earnedStickers, earnedBadges,
            challengeCompleted, challengeRewardText
        };
    }

    getGameName(id) {
        return {
            catch: '接礼物', pop: '戳气球', memory: '记忆配对',
            wheel: '转盘抽奖', puzzle: '拼图', whack: '打蜡烛',
            pinball: '弹珠祝福机', scratch: '刮刮卡'
        }[id] || '游戏';
    }

    // ================================================================
    // 通用：暴击弹窗
    // ================================================================
    showCritPopup() {
        const popup = document.createElement('div');
        popup.className = 'coin-popup';
        popup.innerHTML = '💥 幸运暴击！奖励x3！';
        document.body.appendChild(popup);
        setTimeout(() => popup.remove(), 1500);
    }

    // ================================================================
    // 通用：屏幕闪光（得分反馈）
    // ================================================================
    screenFlash(color = 'rgba(255,215,0,0.3)') {
        const flash = document.createElement('div');
        flash.style.cssText = `position:fixed;top:0;left:0;width:100%;height:100%;background:${color};pointer-events:none;z-index:9998;transition:opacity 0.3s;`;
        document.body.appendChild(flash);
        setTimeout(() => { flash.style.opacity = '0'; }, 50);
        setTimeout(() => flash.remove(), 350);
    }

    // ================================================================
    // 通用：屏幕震动（失误反馈）
    // ================================================================
    screenShake() {
        const app = document.getElementById('birthdayApp');
        if (!app) return;
        app.style.transition = 'transform 0.05s';
        let i = 0;
        const shake = () => {
            const x = (Math.random() - 0.5) * 8;
            const y = (Math.random() - 0.5) * 8;
            app.style.transform = `translate(${x}px, ${y}px)`;
            i++;
            if (i < 6) requestAnimationFrame(shake);
            else app.style.transform = '';
        };
        shake();
    }

    // ================================================================
    // 通用：Combo+Fever 条UI
    // ================================================================
    createComboUI(parent) {
        const wrap = document.createElement('div');
        wrap.id = 'comboUI';
        wrap.style.cssText = 'position:absolute;top:36px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:2px;z-index:20;pointer-events:none;';
        wrap.innerHTML = `
            <div id="comboText" style="font-size:16px;font-weight:bold;color:#FFD700;font-family:var(--bday-font);text-shadow:0 0 8px rgba(255,215,0,0.6);opacity:0;transition:all 0.2s;">COMBO x0</div>
            <div style="width:120px;height:6px;background:rgba(255,255,255,0.2);border-radius:3px;overflow:hidden;">
                <div id="feverBar" style="width:0%;height:100%;background:linear-gradient(90deg,#FF6B6B,#FFD93D,#98D8C8);border-radius:3px;transition:width 0.3s;"></div>
            </div>
            <div id="feverText" style="font-size:12px;color:#FF6B6B;font-family:var(--bday-font);opacity:0;transition:all 0.2s;">🔥 FEVER!</div>
        `;
        parent.appendChild(wrap);
        return {
            combo: 0,
            maxCombo: 0,
            feverProgress: 0,
            isFever: false,
            hadFever: false,
            hit() {
                this.combo++;
                if (this.combo > this.maxCombo) this.maxCombo = this.combo;
                const comboText = wrap.querySelector('#comboText');
                comboText.style.opacity = '1';
                comboText.innerText = `COMBO x${this.combo}`;
                comboText.style.transform = 'scale(1.3)';
                setTimeout(() => { comboText.style.transform = 'scale(1)'; }, 100);

                // Fever进度
                this.feverProgress = Math.min(100, this.feverProgress + (this.isFever ? 0 : 8));
                wrap.querySelector('#feverBar').style.width = this.feverProgress + '%';

                if (this.feverProgress >= 100 && !this.isFever) {
                    this.isFever = true;
                    this.hadFever = true;
                    const feverText = wrap.querySelector('#feverText');
                    feverText.style.opacity = '1';
                    feverText.style.animation = 'bdayPulse 0.5s infinite';
                    // Fever持续5秒
                    setTimeout(() => {
                        this.isFever = false;
                        this.feverProgress = 0;
                        feverText.style.opacity = '0';
                        feverText.style.animation = '';
                        wrap.querySelector('#feverBar').style.width = '0%';
                    }, 5000);
                }
            },
            miss() {
                this.combo = 0;
                this.feverProgress = Math.max(0, this.feverProgress - 20);
                wrap.querySelector('#comboText').style.opacity = '0';
                wrap.querySelector('#feverBar').style.width = this.feverProgress + '%';
            },
            getMultiplier() {
                let m = 1;
                if (this.combo >= 5) m = 1.5;
                if (this.combo >= 10) m = 2;
                if (this.combo >= 20) m = 3;
                if (this.isFever) m *= 2;
                return m;
            }
        };
    }

    // ================================================================
    // 通用：生命条UI
    // ================================================================
    createLivesUI(parent, maxLives = 3) {
        const wrap = document.createElement('div');
        wrap.style.cssText = 'position:absolute;top:10px;right:10px;display:flex;gap:4px;z-index:20;';
        let lives = maxLives;
        const hearts = [];
        for (let i = 0; i < maxLives; i++) {
            const h = document.createElement('span');
            h.innerText = '❤️';
            h.style.cssText = 'font-size:16px;transition:all 0.3s;';
            wrap.appendChild(h);
            hearts.push(h);
        }
        parent.appendChild(wrap);
        return {
            lives,
            maxLives,
            lose() {
                if (this.lives > 0) {
                    this.lives--;
                    hearts[this.lives].style.transform = 'scale(0)';
                    hearts[this.lives].style.opacity = '0';
                }
                return this.lives;
            },
            gain() {
                if (this.lives < this.maxLives) {
                    hearts[this.lives].style.transform = 'scale(1)';
                    hearts[this.lives].style.opacity = '1';
                    this.lives++;
                }
            },
            isDead() { return this.lives <= 0; }
        };
    }

    // ================================================================
    // 通用：结算卡片UI
    // ================================================================
    showSettlementCard(container, result) {
        const r = result;
        container.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:20px;box-sizing:border-box;font-family:var(--bday-font);color:var(--bday-text);gap:8px;">

                <div style="font-size:48px;font-weight:bold;color:${this.getRatingColor(r.rating)};text-shadow:0 0 20px ${this.getRatingColor(r.rating)};">${this.getRatingEmoji(r.rating)}</div>

                ${r.isNewHighScore ? '<div style="font-size:14px;color:#FFD700;animation:bdayPulse 0.5s infinite;">🎉 新纪录！</div>' : ''}
                ${r.isCrit ? '<div style="font-size:14px;color:#FF6B6B;">💥 幸运暴击 x3！</div>' : ''}
                ${r.isFirstWin ? '<div style="font-size:12px;color:#98D8C8;">🌅 每日首胜 双倍奖励！</div>' : ''}
                ${r.winStreak >= 3 ? `<div style="font-size:12px;color:#C9A7EB;">🔥 ${r.winStreak}连胜！额外奖励！</div>` : ''}


                <div style="font-size:18px;margin:4px 0;">得分: ${r.score}${r.moves ? ` (${r.moves}步)` : ''}</div>


                <div style="background:rgba(255,255,255,0.5);border-radius:16px;padding:12px 16px;width:100%;max-width:260px;display:flex;flex-direction:column;gap:6px;font-size:13px;">
                    <div style="font-weight:bold;text-align:center;margin-bottom:4px;">🎁 奖励</div>
                    <div>💰 金币: ¥${r.coinReward}</div>
                    <div>📊 经验: +${r.expEarned} EXP</div>
                    <div>🎫 抽奖券: +${r.ticketsEarned}</div>
                    <div>${r.gift.emoji} 礼物: ${r.gift.name} <span style="font-size:11px;color:${this.getRarityColor(r.gift.rarity)};">[${r.gift.rarity}]</span></div>
                    <div>🧩 ${this.fragmentName(r.fragKind)}: +${r.fragCount}</div>
                    ${r.decoEarned ? `<div>🎨 装饰道具: ${r.decoEarned}</div>` : ''}
                </div>


                ${r.earnedStickers.length > 0 ? `
                <div style="background:rgba(255,230,200,0.5);border-radius:12px;padding:8px 12px;width:100%;max-width:260px;font-size:12px;">
                    🏷️ 新贴纸：${r.earnedStickers.map(s => s.emoji + ' ' + s.name).join('、')}
                </div>` : ''}


                ${r.earnedBadges.length > 0 ? `
                <div style="background:rgba(200,230,255,0.5);border-radius:12px;padding:8px 12px;width:100%;max-width:260px;font-size:12px;">
                    🏅 新徽章：${r.earnedBadges.map(b => b.name).join('、')}
                </div>` : ''}


                ${r.levelUpInfo ? `
                <div style="background:linear-gradient(135deg,#FFD700,#FFA500);border-radius:12px;padding:10px 14px;width:100%;max-width:260px;font-size:14px;color:#fff;text-align:center;font-weight:bold;">
                    ⬆️ 升级！${r.levelUpInfo.title}
                    ${r.levelUpInfo.unlock ? `<br><span style="font-size:11px;">解锁: ${r.levelUpInfo.unlock}</span>` : ''}
                </div>` : ''}


                ${r.challengeCompleted ? `
                <div style="background:linear-gradient(135deg,#98D8C8,#6BCFCF);border-radius:12px;padding:10px 14px;width:100%;max-width:260px;font-size:13px;color:#fff;text-align:center;">
                    ✅ 每日挑战完成！<br>${r.challengeCompleted.desc}<br>奖励: ${r.challengeRewardText}
                </div>` : ''}


                <div style="font-size:11px;color:var(--bday-text-light);margin-top:4px;">
                    ${this.store.get().gameStats.title} | EXP: ${this.store.get().gameStats.exp} | 🎫 ${this.store.get().gameStats.tickets}
                </div>
            </div>
        `;
    }

    getRarityColor(rarity) {
        return { '普通': '#999', '稀有': '#5B9BD5', '史诗': '#9B59B6', '传说': '#E67E22', '限定': '#E74C3C' }[rarity] || '#999';
    }

    // ================================================================
    // 通用：游戏内道具生成
    // ================================================================
    spawnPowerUp(area, onCollect) {
        const types = [
            { emoji: '🛡️', name: 'shield', desc: '+1命' },
            { emoji: '🧲', name: 'magnet', desc: '自动吸引3秒' },
            { emoji: '⏸️', name: 'freeze', desc: '冻结3秒' },
            { emoji: '⏱️', name: 'timeplus', desc: '+5秒' }
        ];
        const type = types[Math.floor(Math.random() * types.length)];
        const el = document.createElement('div');
        el.style.cssText = `position:absolute;font-size:20px;cursor:pointer;z-index:15;animation:bdayFloat 1.5s ease-in-out infinite;left:${10+Math.random()*70}%;top:${20+Math.random()*40}%;filter:drop-shadow(0 0 6px gold);`;
        el.innerText = type.emoji;
        el.onclick = (e) => {
            e.stopPropagation();
            el.remove();
            onCollect(type);
            this.audio.playSfx('coin');
            // 显示道具名
            const tip = document.createElement('div');
            tip.style.cssText = `position:absolute;left:${el.style.left};top:${el.style.top};font-size:12px;color:#FFD700;font-family:var(--bday-font);pointer-events:none;animation:bdayToastIn 0.3s;z-index:20;`;
            tip.innerText = type.desc;
            area.appendChild(tip);
            setTimeout(() => tip.remove(), 1000);
        };
        area.appendChild(el);
        setTimeout(() => el.remove(), 4000);
    }

    // ================================================================
    // 通用：炸弹
    // ================================================================
    spawnBomb(area, onHit) {
        const el = document.createElement('div');
        el.style.cssText = `position:absolute;font-size:22px;cursor:pointer;z-index:15;left:${10+Math.random()*70}%;top:-30px;transition:none;pointer-events:auto;`;
        el.innerText = '💣';
        el.dataset.isBomb = 'true';
        area.appendChild(el);
        let y = -30;
        const speed = 2 + Math.random() * 2;
        const fall = () => {
            if (!el.parentNode) return;
            y += speed;
            el.style.top = y + 'px';
            if (y > 420) { el.remove(); return; }
            requestAnimationFrame(fall);
        };
        el.onclick = (e) => {
            e.stopPropagation();
            el.remove();
            onHit();
            this.screenShake();
        };
        requestAnimationFrame(fall);
        setTimeout(() => el.remove(), 6000);
    }

    // ================================================================
    // 通用：金色特殊目标
    // ================================================================
    spawnGoldenTarget(area, onHit) {
        const el = document.createElement('div');
        el.style.cssText = `position:absolute;font-size:26px;cursor:pointer;z-index:15;left:${10+Math.random()*70}%;top:${10+Math.random()*60}%;filter:drop-shadow(0 0 10px gold);animation:bdayPulse 0.5s infinite;`;
        el.innerText = '⭐';
        el.onclick = (e) => {
            e.stopPropagation();
            el.remove();
            onHit();
            this.audio.playSfx('cheer');
            this.screenFlash('rgba(255,215,0,0.4)');
        };
        area.appendChild(el);
        setTimeout(() => el.remove(), 2500);
    }

    // ================================================================
    // 通用：Boss目标
    // ================================================================
    spawnBoss(area, onHit, hitsNeeded = 5) {
        const el = document.createElement('div');
        let hp = hitsNeeded;
        el.style.cssText = `position:absolute;font-size:40px;cursor:pointer;z-index:15;left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 0 15px rgba(255,0,0,0.5));transition:transform 0.1s;`;
        el.innerHTML = `<div style="text-align:center;">👾<div style="font-size:10px;color:#FF6B6B;font-family:var(--bday-font);">HP: ${hp}</div></div>`;
        el.onclick = (e) => {
            e.stopPropagation();
            hp--;
            el.querySelector('div div').innerText = `HP: ${hp}`;
            el.style.transform = 'translate(-50%,-50%) scale(0.9)';
            setTimeout(() => { el.style.transform = 'translate(-50%,-50%) scale(1)'; }, 100);
            this.audio.playSfx('pop');
            if (hp <= 0) {
                el.remove();
                onHit();
                this.audio.playSfx('firework');
                this.screenFlash('rgba(255,100,100,0.3)');
            }
        };
        area.appendChild(el);
        setTimeout(() => el.remove(), 8000);
    }

    // ================================================================
    // 111. 接礼物小游戏 (增强版)
    // ================================================================
    catchGifts() {
        let score = 0;
        let gameOver = false;
        let elapsed = 0;
        let magnetActive = false;
        let freezeActive = false;

        const modal = this.createModal('🎁 接礼物', `
            <div style="width:100%;height:400px;position:relative;background:linear-gradient(180deg,#1a0a2e,#2d1b4e);overflow:hidden;touch-action:none;" id="catchArea">
                <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:60px;height:20px;background:var(--bday-pink);border-radius:10px 10px 0 0;transition:left 0.05s;z-index:10;" id="catchBasket"></div>
                <div style="position:absolute;top:10px;left:10px;color:#fff;font-size:14px;font-family:var(--bday-font);z-index:20;">分数: <span id="catchScore">0</span></div>
            </div>
        `);
        const area = modal.querySelector('#catchArea');
        const basket = modal.querySelector('#catchBasket');
        const scoreEl = modal.querySelector('#catchScore');
        const areaRect = () => area.getBoundingClientRect();

        // 生命UI
        const livesUI = this.createLivesUI(area, 3);

        // Combo UI
        const comboUI = this.createComboUI(area);

        const moveBasket = (clientX) => {
            const r = areaRect();
            let x = clientX - r.left - 30;
            x = Math.max(0, Math.min(r.width - 60, x));
            basket.style.left = x + 'px';
            basket.style.transform = 'none';
        };

        area.addEventListener('touchmove', (e) => {
            e.preventDefault();
            moveBasket(e.touches[0].clientX);
        }, { passive: false });
        area.addEventListener('mousemove', (e) => moveBasket(e.clientX));

        const spawnGift = () => {
            if (gameOver) return;
            const gift = document.createElement('div');
            const items = ['🎁', '🎀', '🧸', '💎', '🌟', '💝', '🎂', '🍰'];
            gift.innerText = items[Math.floor(Math.random() * items.length)];
            gift.style.cssText = `position:absolute;top:-30px;font-size:24px;left:${Math.random() * 85}%;transition:none;pointer-events:none;`;
            area.appendChild(gift);
            let y = -30;
            // 难度递增(16)
            const speed = 2 + score * 0.05 + elapsed * 0.001;
            const fall = () => {
                if (gameOver) { gift.remove(); return; }
                if (freezeActive) { requestAnimationFrame(fall); return; } // 冻结
                y += speed;
                gift.style.top = y + 'px';

                // 磁铁吸引(13)
                if (magnetActive) {
                    const bRect = basket.getBoundingClientRect();
                    const gRect = gift.getBoundingClientRect();
                    const bCenterX = bRect.left + bRect.width / 2;
                    const gCenterX = gRect.left + gRect.width / 2;
                    const dx = bCenterX - gCenterX;
                    if (Math.abs(dx) < 100) {
                        const currentLeft = parseFloat(gift.style.left);
                        gift.style.left = (currentLeft + dx * 0.05) + '%';
                    }
                }

                const bRect = basket.getBoundingClientRect();
                const gRect = gift.getBoundingClientRect();
                if (gRect.bottom >= bRect.top && gRect.left < bRect.right && gRect.right > bRect.left && gRect.top < bRect.bottom) {
                    const multi = comboUI.getMultiplier();
                    const points = Math.round(1 * multi);
                    score += points;
                    scoreEl.innerText = score;
                    comboUI.hit();
                    this.audio.playSfx('coin');
                    this.screenFlash();
                    gift.remove();
                    return;
                }
                if (y > 400) {
                    comboUI.miss();
                    const remaining = livesUI.lose();
                    gift.remove();
                    this.screenShake();
                    if (livesUI.isDead()) {
                        gameOver = true;
                        clearInterval(spawnInterval);
                        clearInterval(powerUpInterval);
                        clearInterval(bombInterval);
                        clearInterval(goldenInterval);
                        clearInterval(bossInterval);
                        clearInterval(elapsedInterval);

                        // 结算
                        const result = this.settleGame('catch', score, {
                            hadFever: comboUI.hadFever,
                            maxCombo: comboUI.maxCombo
                        });
                        this.showSettlementCard(area, result);
                    }
                    return;
                }
                requestAnimationFrame(fall);
            };
            requestAnimationFrame(fall);
        };

        // 主循环计时
        const elapsedInterval = setInterval(() => { elapsed += 100; }, 100);

        // 生成间隔（难度递增）
        const spawnInterval = setInterval(() => {
            if (gameOver) { clearInterval(spawnInterval); return; }
            spawnGift();
        }, Math.max(400, 800 - elapsed * 0.01));

        // 道具(13)
        const powerUpInterval = setInterval(() => {
            if (gameOver) { clearInterval(powerUpInterval); return; }
            if (Math.random() < 0.3) {
                this.spawnPowerUp(area, (type) => {
                    switch (type.name) {
                        case 'shield': livesUI.gain(); break;
                        case 'magnet':
                            magnetActive = true;
                            setTimeout(() => { magnetActive = false; }, 3000);
                            break;
                        case 'freeze':
                            freezeActive = true;
                            setTimeout(() => { freezeActive = false; }, 3000);
                            break;
                        case 'timeplus': /* 不适用于接礼物 */ break;
                    }
                });
            }
        }, 5000);

        // 炸弹(14)
        const bombInterval = setInterval(() => {
            if (gameOver) { clearInterval(bombInterval); return; }
            if (elapsed > 5000 && Math.random() < 0.25) {
                this.spawnBomb(area, () => {
                    score = Math.max(0, score - 3);
                    scoreEl.innerText = score;
                    comboUI.miss();
                    livesUI.lose();
                    if (livesUI.isDead()) {
                        gameOver = true;
                        const result = this.settleGame('catch', score, { hadFever: comboUI.hadFever, maxCombo: comboUI.maxCombo });
                        this.showSettlementCard(area, result);
                    }
                });
            }
        }, 4000);

        // 金色目标(17)
        const goldenInterval = setInterval(() => {
            if (gameOver) { clearInterval(goldenInterval); return; }
            if (Math.random() < 0.15) {
                this.spawnGoldenTarget(area, () => {
                    score += 10;
                    scoreEl.innerText = score;
                    comboUI.hit();
                });
            }
        }, 8000);

        // Boss(15)
        const bossInterval = setInterval(() => {
            if (gameOver) { clearInterval(bossInterval); return; }
            if (elapsed > 15000 && Math.random() < 0.3) {
                this.spawnBoss(area, () => {
                    score += 20;
                    scoreEl.innerText = score;
                }, 5);
            }
        }, 30000);
    }

    // ================================================================
    // 112. 戳气球小游戏 (增强版)
    // ================================================================
    popBalloons() {
        let score = 0;
        let timeLeft = 30;
        let gameOver = false;
        let elapsed = 0;
        let freezeActive = false;

        const modal = this.createModal('🎈 戳气球', `
            <div style="width:100%;height:400px;position:relative;background:linear-gradient(180deg,#D6EAF8,#E8D5F5);overflow:hidden;" id="popArea">
                <div style="position:absolute;top:10px;left:10px;color:var(--bday-text);font-size:14px;font-family:var(--bday-font);z-index:20;">⏱ <span id="popTimer">30</span>s | 分数: <span id="popScore">0</span></div>
            </div>
        `);
        const area = modal.querySelector('#popArea');
        const timerEl = modal.querySelector('#popTimer');
        const scoreEl = modal.querySelector('#popScore');

        const comboUI = this.createComboUI(area);

        const spawnBalloon = () => {
            if (gameOver) return;
            const b = document.createElement('div');
            const colors = ['#FFB6C1', '#E8D5F5', '#D4F0E7', '#FFF3C4', '#FF8FAB', '#C9A7EB', '#98D8C8'];
            const size = Math.max(25, 45 - elapsed * 0.0005); // 难度递增：越来越小(16)
            b.style.cssText = `position:absolute;bottom:-60px;width:${size}px;height:${size*1.2}px;border-radius:50% 50% 50% 50%/55% 55% 45% 45%;background:${colors[Math.floor(Math.random()*colors.length)]};left:${5+Math.random()*80}%;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.15));transition:none;`;
            area.appendChild(b);
            let y = 410;
            const speed = 1 + Math.random() * 2 + elapsed * 0.0003; // 越来越快(16)
            const rise = () => {
                if (gameOver) { b.remove(); return; }
                if (freezeActive) { requestAnimationFrame(rise); return; }
                y -= speed;
                b.style.bottom = 'auto';
                b.style.top = y + 'px';
                if (y < -60) { b.remove(); comboUI.miss(); return; }
                requestAnimationFrame(rise);
            };
            b.onclick = (e) => {
                e.stopPropagation();
                const multi = comboUI.getMultiplier();
                const points = Math.round(1 * multi);
                score += points;
                scoreEl.innerText = score;
                comboUI.hit();
                this.audio.playSfx('pop');
                this.screenFlash();
                b.style.transform = 'scale(1.5)';
                b.style.opacity = '0';
                b.style.transition = 'all 0.2s';
                setTimeout(() => b.remove(), 200);
            };
            requestAnimationFrame(rise);
        };

        const elapsedInt = setInterval(() => { elapsed += 100; }, 100);

        const spawnInt = setInterval(() => {
            if (gameOver) { clearInterval(spawnInt); return; }
            spawnBalloon();
        }, 400);

        // 炸弹气球(14)
        const bombInt = setInterval(() => {
            if (gameOver) { clearInterval(bombInt); return; }
            if (elapsed > 5000 && Math.random() < 0.2) {
                const bomb = document.createElement('div');
                bomb.style.cssText = `position:absolute;bottom:-60px;width:40px;height:48px;border-radius:50%;background:#333;left:${5+Math.random()*80}%;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:20px;`;
                bomb.innerText = '💣';
                area.appendChild(bomb);
                let by = 410;
                const bspeed = 1.5 + Math.random() * 2;
                const brise = () => {
                    if (gameOver) { bomb.remove(); return; }
                    by -= bspeed;
                    bomb.style.bottom = 'auto';
                    bomb.style.top = by + 'px';
                    if (by < -60) { bomb.remove(); return; }
                    requestAnimationFrame(brise);
                };
                bomb.onclick = (e) => {
                    e.stopPropagation();
                    bomb.remove();
                    score = Math.max(0, score - 5);
                    scoreEl.innerText = score;
                    comboUI.miss();
                    this.screenShake();
                    timeLeft = Math.max(1, timeLeft - 3);
                    timerEl.innerText = timeLeft;
                };
                requestAnimationFrame(brise);
            }
        }, 3000);

        // 金色气球(17)
        const goldenInt = setInterval(() => {
            if (gameOver) { clearInterval(goldenInt); return; }
            if (Math.random() < 0.12) {
                const g = document.createElement('div');
                g.style.cssText = `position:absolute;bottom:-60px;width:35px;height:42px;border-radius:50% 50% 50% 50%/55% 55% 45% 45%;background:linear-gradient(135deg,#FFD700,#FFA500);left:${5+Math.random()*80}%;cursor:pointer;filter:drop-shadow(0 0 8px gold);`;
                area.appendChild(g);
                let gy = 410;
                const gspeed = 2 + Math.random() * 2;
                const grise = () => {
                    if (gameOver) { g.remove(); return; }
                    gy -= gspeed;
                    g.style.bottom = 'auto';
                    g.style.top = gy + 'px';
                    if (gy < -60) { g.remove(); return; }
                    requestAnimationFrame(grise);
                };
                g.onclick = (e) => {
                    e.stopPropagation();
                    g.remove();
                    score += 10;
                    scoreEl.innerText = score;
                    comboUI.hit();
                    this.audio.playSfx('cheer');
                    this.screenFlash('rgba(255,215,0,0.4)');
                };
                requestAnimationFrame(grise);
            }
        }, 6000);

        // 道具(13)
        const powerUpInt = setInterval(() => {
            if (gameOver) { clearInterval(powerUpInt); return; }
            if (Math.random() < 0.2) {
                this.spawnPowerUp(area, (type) => {
                    switch (type.name) {
                        case 'freeze':
                            freezeActive = true;
                            setTimeout(() => { freezeActive = false; }, 3000);
                            break;
                        case 'timeplus':
                            timeLeft += 5;
                            timerEl.innerText = timeLeft;
                            break;
                        default: break;
                    }
                });
            }
        }, 7000);

        // Boss(15)
        const bossInt = setInterval(() => {
            if (gameOver) { clearInterval(bossInt); return; }
            if (elapsed > 15000 && Math.random() < 0.3) {
                this.spawnBoss(area, () => {
                    score += 20;
                    scoreEl.innerText = score;
                    timeLeft += 5;
                    timerEl.innerText = timeLeft;
                }, 5);
            }
        }, 25000);

        const timerInt = setInterval(() => {
            if (gameOver) { clearInterval(timerInt); return; }
            timeLeft--;
            timerEl.innerText = timeLeft;
            if (timeLeft <= 0) {
                gameOver = true;
                clearInterval(timerInt);
                clearInterval(spawnInt);
                clearInterval(bombInt);
                clearInterval(goldenInt);
                clearInterval(powerUpInt);
                clearInterval(bossInt);
                clearInterval(elapsedInt);

                const result = this.settleGame('pop', score, {
                    hadFever: comboUI.hadFever,
                    maxCombo: comboUI.maxCombo
                });
                this.showSettlementCard(area, result);
            }
        }, 1000);
    }

    // ================================================================
    // 113. 记忆翻牌配对 (增强版)
    // ================================================================
    memoryMatch() {
        const emojis = ['🎂', '🎁', '🎈', '🌟', '🎀', '💝', '🍰', '🧸'];
        const cards = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
        let flipped = [];
        let matched = 0;
        let moves = 0;
        let locked = false;
        let comboCount = 0;
        let maxCombo = 0;

        const modal = this.createModal('🃏 记忆配对', `
            <div style="padding:16px;">
                <div style="text-align:center;color:var(--bday-text);font-size:14px;margin-bottom:12px;font-family:var(--bday-font);">翻转: <span id="memMoves">0</span> | 配对: <span id="memMatched">0</span>/8 | 连击: <span id="memCombo">0</span></div>
                <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;" id="memGrid"></div>
            </div>
        `);
        const grid = modal.querySelector('#memGrid');
        const movesEl = modal.querySelector('#memMoves');
        const matchedEl = modal.querySelector('#memMatched');
        const comboEl = modal.querySelector('#memCombo');

        cards.forEach((emoji, i) => {
            const card = document.createElement('div');
            card.style.cssText = `width:100%;aspect-ratio:1;background:var(--bday-pink-light);border:2px solid var(--bday-pink);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:28px;cursor:pointer;transition:all 0.3s;user-select:none;`;
            card.innerText = '♡';
            card.dataset.idx = i;
            card.dataset.emoji = emoji;
            card.dataset.flipped = 'false';
            card.onclick = () => {
                if (locked || card.dataset.flipped === 'true') return;
                card.dataset.flipped = 'true';
                card.innerText = emoji;
                card.style.background = '#fff';
                flipped.push(card);
                if (flipped.length === 2) {
                    moves++;
                    movesEl.innerText = moves;
                    locked = true;
                    if (flipped[0].dataset.emoji === flipped[1].dataset.emoji) {
                        matched++;
                        matchedEl.innerText = matched;
                        comboCount++;
                        if (comboCount > maxCombo) maxCombo = comboCount;
                        comboEl.innerText = comboCount;
                        flipped[0].style.borderColor = '#98D8C8';
                        flipped[1].style.borderColor = '#98D8C8';
                        this.audio.playSfx('coin');
                        this.screenFlash();
                        flipped = [];
                        locked = false;
                        if (matched === 8) {
                            // 贴纸检查：记忆配对一次通关
                            this.store.update(d => {
                                if (!d.gameStats.stickers.includes('heart_bubble')) {
                                    d.gameStats.stickers.push('heart_bubble');
                                }
                            });
                            setTimeout(() => {
                                const result = this.settleGame('memory', matched, {
                                    moves: moves,
                                    maxCombo: maxCombo,
                                    hadFever: false
                                });
                                grid.innerHTML = '';
                                grid.style.display = 'block';
                                this.showSettlementCard(grid, result);
                            }, 500);
                        }
                    } else {
                        comboCount = 0;
                        comboEl.innerText = 0;
                        setTimeout(() => {
                            flipped.forEach(c => {
                                c.dataset.flipped = 'false';
                                c.innerText = '♡';
                                c.style.background = 'var(--bday-pink-light)';
                            });
                            flipped = [];
                            locked = false;
                        }, 800);
                    }
                }
            };
            grid.appendChild(card);
        });
    }

    // ================================================================
    // 114. 生日转盘抽奖 (增强版 — 奖品池扩展+抽奖券)
    // ================================================================
    spinWheel() {
        const prizes = [
            { name: '🎁 神秘礼物', type: 'gift', rarity: 'rare' },
            { name: '💎 稀有卡片', type: 'gift', rarity: 'epic' },
            { name: '🌟 幸运星', type: 'fragments', kind: 'star', amount: 3 },
            { name: '🍰 虚拟蛋糕', type: 'gift', rarity: 'common' },
            { name: '💌 AI情书', type: 'sticker' },
            { name: '🧸 虚拟玩偶', type: 'gift', rarity: 'rare' },
            { name: '✨ 双倍祝福', type: 'tickets', amount: 5 },
            { name: '🦄 传说礼物', type: 'gift', rarity: 'legendary' }
        ];
        let spinning = false;

        const gs = this.store.get().gameStats;
        const ticketCount = gs.tickets || 0;

        const modal = this.createModal('🎰 转盘抽奖', `
            <div style="display:flex;flex-direction:column;align-items:center;padding:20px;gap:16px;">
                <div style="font-size:13px;color:var(--bday-text-light);font-family:var(--bday-font);">🎫 抽奖券: <span id="wheelTickets">${ticketCount}</span></div>
                <div style="position:relative;width:250px;height:250px;" id="wheelContainer">
                    <canvas id="wheelCanvas" width="250" height="250"></canvas>
                    <div style="position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-size:24px;">▼</div>
                </div>
                <div style="display:flex;gap:8px;">
                    <button class="bday-btn bday-btn-primary" id="spinBtn"><i class="fas fa-sync-alt"></i> 免费转</button>
                    <button class="bday-btn" id="spinTicketBtn" style="background:linear-gradient(135deg,#FFD700,#FFA500);color:#fff;border:none;">🎫 用券转(+1次)</button>
                </div>
                <div id="wheelResult" style="font-size:16px;color:var(--bday-text);font-family:var(--bday-font);min-height:24px;text-align:center;"></div>
            </div>
        `);

        const canvas = modal.querySelector('#wheelCanvas');
        const ctx = canvas.getContext('2d');
        const resultEl = modal.querySelector('#wheelResult');
        const ticketsEl = modal.querySelector('#wheelTickets');
        let rotation = 0;
        const colors = ['#FFB6C1', '#E8D5F5', '#D4F0E7', '#FFF3C4', '#D6EAF8', '#FF8FAB', '#C9A7EB', '#98D8C8'];

        const drawWheel = (rot) => {
            ctx.clearRect(0, 0, 250, 250);
            ctx.save();
            ctx.translate(125, 125);
            ctx.rotate(rot);
            const sliceAngle = (Math.PI * 2) / prizes.length;
            prizes.forEach((p, i) => {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, 115, i * sliceAngle, (i + 1) * sliceAngle);
                ctx.closePath();
                ctx.fillStyle = colors[i % colors.length];
                ctx.fill();
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.save();
                ctx.rotate(i * sliceAngle + sliceAngle / 2);
                ctx.translate(55, 0);
                ctx.rotate(Math.PI / 2);
                ctx.fillStyle = '#5C4A5A';
                ctx.font = '11px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(p.name, 0, 0);
                ctx.restore();
            });
            ctx.beginPath();
            ctx.arc(0, 0, 20, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
            ctx.strokeStyle = 'var(--bday-pink)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        };

        drawWheel(0);

        const doSpin = () => {
            if (spinning) return;
            spinning = true;
            resultEl.innerText = '转动中...';
            const targetRotation = rotation + Math.PI * 6 + Math.random() * Math.PI * 4;
            const startTime = Date.now();
            const duration = 3000;

            const animate = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                const currentRot = rotation + (targetRotation - rotation) * eased;
                drawWheel(currentRot);
                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    rotation = targetRotation % (Math.PI * 2);
                    const normalizedAngle = (Math.PI * 2 - rotation) % (Math.PI * 2);
                    const sliceAngle = (Math.PI * 2) / prizes.length;
                    const prizeIndex = Math.floor(normalizedAngle / sliceAngle) % prizes.length;
                    const prize = prizes[prizeIndex];

                    // 发放奖品
                    let rewardDesc = '';
                    this.store.update(d => {
                        const gs2 = d.gameStats;
                        switch (prize.type) {
                            case 'gift': {
                                const pool = prize.rarity === 'legendary' ? this.giftPool.legendary :
                                             prize.rarity === 'epic' ? this.giftPool.epic :
                                             prize.rarity === 'rare' ? this.giftPool.rare :
                                             this.giftPool.common;
                                const g = pool[Math.floor(Math.random() * pool.length)];
                                d.gifts.push({ ...g, id: Date.now(), time: Date.now() });
                                rewardDesc = `${g.emoji} ${g.name} [${g.rarity}]`;

                                // 欧皇徽章
                                if (prize.rarity === 'legendary') {
                                    if (!gs2.achievementWall.includes('game_lucky_king')) {
                                        gs2.achievementWall.push('game_lucky_king');
                                        if (window.BirthdayApp) window.BirthdayApp.awardBadge('game_lucky_king', '🎰 欧皇', '🎰');
                                    }
                                }
                                break;
                            }
                            case 'fragments':
                                gs2.fragments[prize.kind] = (gs2.fragments[prize.kind] || 0) + prize.amount;
                                rewardDesc = `🧩 ${this.fragmentName(prize.kind)} x${prize.amount}`;
                                break;
                            case 'tickets':
                                gs2.tickets = (gs2.tickets || 0) + prize.amount;
                                rewardDesc = `🎫 抽奖券 x${prize.amount}`;
                                ticketsEl.innerText = gs2.tickets;
                                break;
                            case 'sticker': {
                                const allS = Object.keys(this.stickerDefs);
                                const unowned = allS.filter(s => !gs2.stickers.includes(s));
                                if (unowned.length > 0) {
                                    const pick = unowned[Math.floor(Math.random() * unowned.length)];
                                    gs2.stickers.push(pick);
                                    rewardDesc = `🏷️ 贴纸: ${this.stickerDefs[pick].emoji} ${this.stickerDefs[pick].name}`;
                                } else {
                                    rewardDesc = '🏷️ 已集齐所有贴纸！额外获得碎片';
                                    gs2.fragments.dream = (gs2.fragments.dream || 0) + 2;
                                }
                                break;
                            }
                        }
                        gs2.totalGamesPlayed++;
                        gs2.playCount.wheel = (gs2.playCount.wheel || 0) + 1;
                    });

                    resultEl.innerHTML = `🎉 ${prize.name}<br><span style="font-size:13px;color:var(--bday-text-light);">${rewardDesc}</span>`;
                    this.audio.playSfx('cheer');
                    this.effects.burstConfetti(30);
                    spinning = false;
                }
            };
            animate();
        };

        modal.querySelector('#spinBtn').onclick = doSpin;
        modal.querySelector('#spinTicketBtn').onclick = () => {
            const currentGs = this.store.get().gameStats;
            if ((currentGs.tickets || 0) < 1) {
                resultEl.innerText = '抽奖券不足！';
                return;
            }
            this.store.update(d => { d.gameStats.tickets--; });
            ticketsEl.innerText = this.store.get().gameStats.tickets;
            doSpin();
        };
    }

    // ================================================================
    // 115. 拼图游戏 (增强版)
    // ================================================================
    puzzle() {
        const size = 3;
        let tiles = [];
        for (let i = 0; i < size * size - 1; i++) tiles.push(i + 1);
        tiles.push(0);

        for (let i = 0; i < 200; i++) {
            const empty = tiles.indexOf(0);
            const row = Math.floor(empty / size);
            const col = empty % size;
            const neighbors = [];
            if (row > 0) neighbors.push(empty - size);
            if (row < size - 1) neighbors.push(empty + size);
            if (col > 0) neighbors.push(empty - 1);
            if (col < size - 1) neighbors.push(empty + 1);
            const swap = neighbors[Math.floor(Math.random() * neighbors.length)];
            [tiles[empty], tiles[swap]] = [tiles[swap], tiles[empty]];
        }

        let moves = 0;
        let comboCount = 0;
        let maxCombo = 0;
        const emojis = ['', '🎂', '🎁', '🎈', '🌟', '🎀', '💝', '🍰', '🧸'];

        const modal = this.createModal('🧩 拼图游戏', `
            <div style="display:flex;flex-direction:column;align-items:center;padding:20px;gap:12px;">
                <div style="font-size:14px;color:var(--bday-text);font-family:var(--bday-font);">步数: <span id="puzzleMoves">0</span> | 连击: <span id="puzzleCombo">0</span></div>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;width:240px;" id="puzzleGrid"></div>
                <div style="font-size:11px;color:var(--bday-text-light);font-family:var(--bday-font);">提示: 把数字/图案按顺序排好</div>
            </div>
        `);
        const grid = modal.querySelector('#puzzleGrid');
        const movesEl = modal.querySelector('#puzzleMoves');
        const comboEl = modal.querySelector('#puzzleCombo');

        // 检查某个位置的块是否在正确位置
        const isCorrectPosition = (idx) => {
            if (idx === size * size - 1) return tiles[idx] === 0;
            return tiles[idx] === idx + 1;
        };

        const render = () => {
            grid.innerHTML = '';
            tiles.forEach((t, i) => {
                const cell = document.createElement('div');
                cell.style.cssText = `width:76px;height:76px;display:flex;align-items:center;justify-content:center;font-size:28px;border-radius:10px;cursor:pointer;transition:all 0.15s;user-select:none;font-family:var(--bday-font);`;
                if (t === 0) {
                    cell.style.background = 'rgba(0,0,0,0.05)';
                } else {
                    cell.style.background = isCorrectPosition(i) ? '#D4F0E7' : 'var(--bday-pink-light)';
                    cell.style.border = `2px solid ${isCorrectPosition(i) ? '#98D8C8' : 'var(--bday-pink)'}`;
                    cell.innerText = emojis[t] || t;
                }
                cell.onclick = () => {
                    if (t === 0) return;
                    const emptyIdx = tiles.indexOf(0);
                    const tileRow = Math.floor(i / size), tileCol = i % size;
                    const emptyRow = Math.floor(emptyIdx / size), emptyCol = emptyIdx % size;
                    if ((Math.abs(tileRow - emptyRow) === 1 && tileCol === emptyCol) || (Math.abs(tileCol - emptyCol) === 1 && tileRow === emptyRow)) {
                        [tiles[i], tiles[emptyIdx]] = [tiles[emptyIdx], tiles[i]];
                        moves++;
                        movesEl.innerText = moves;

                        // 如果移动后在正确位置，Combo++
                        if (isCorrectPosition(emptyIdx)) {
                            comboCount++;
                            if (comboCount > maxCombo) maxCombo = comboCount;
                            this.audio.playSfx('coin');
                            this.screenFlash();
                        } else {
                            comboCount = 0;
                        }
                        comboEl.innerText = comboCount;

                        this.audio.playSfx('pop');
                        render();

                        let win = true;
                        for (let j = 0; j < size * size - 1; j++) {
                            if (tiles[j] !== j + 1) { win = false; break; }
                        }
                        if (win) {
                            setTimeout(() => {
                                const result = this.settleGame('puzzle', 8, {
                                    moves: moves,
                                    maxCombo: maxCombo,
                                    hadFever: false
                                });
                                grid.innerHTML = '';
                                grid.style.display = 'block';
                                this.showSettlementCard(grid, result);
                            }, 300);
                        }
                    }
                };
                grid.appendChild(cell);
            });
        };
        render();
    }

    // ================================================================
    // 116. 打蜡烛 (增强版)
    // ================================================================
    whackCandle() {
        let score = 0;
        let timeLeft = 20;
        let gameOver = false;
        let elapsed = 0;
        let freezeActive = false;

        const modal = this.createModal('🕯️ 打蜡烛', `
            <div style="padding:16px;">
                <div style="text-align:center;color:var(--bday-text);font-size:14px;margin-bottom:12px;font-family:var(--bday-font);">⏱ <span id="whackTimer">20</span>s | 分数: <span id="whackScore">0</span></div>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;position:relative;" id="whackGrid"></div>
            </div>
        `);
        const grid = modal.querySelector('#whackGrid');
        const timerEl = modal.querySelector('#whackTimer');
        const scoreEl = modal.querySelector('#whackScore');

        const comboUI = this.createComboUI(grid);

        for (let i = 0; i < 9; i++) {
            const hole = document.createElement('div');
            hole.style.cssText = `width:100%;aspect-ratio:1;background:var(--bday-cream);border:2px solid var(--bday-pink-light);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:32px;cursor:pointer;transition:all 0.15s;user-select:none;`;
            hole.dataset.idx = i;
            hole.onclick = () => {
                if (gameOver) return;
                if (hole.dataset.active === 'bomb') {
                    // 点到炸弹
                    score = Math.max(0, score - 3);
                    scoreEl.innerText = score;
                    comboUI.miss();
                    this.screenShake();
                    hole.dataset.active = 'false';
                    hole.innerText = '💥';
                    setTimeout(() => { hole.innerText = ''; }, 300);
                    return;
                }
                if (hole.dataset.active === 'golden') {
                    score += 10;
                    scoreEl.innerText = score;
                    comboUI.hit();
                    this.audio.playSfx('cheer');
                    this.screenFlash('rgba(255,215,0,0.4)');
                    hole.dataset.active = 'false';
                    hole.innerText = '✨';
                    setTimeout(() => { hole.innerText = ''; }, 300);
                    return;
                }
                if (hole.dataset.active !== 'true') return;
                const multi = comboUI.getMultiplier();
                const points = Math.round(1 * multi);
                score += points;
                scoreEl.innerText = score;
                hole.dataset.active = 'false';
                hole.innerText = '💨';
                comboUI.hit();
                this.audio.playSfx('blow');
                this.screenFlash();
                setTimeout(() => { hole.innerText = ''; }, 300);
            };
            grid.appendChild(hole);
        }

        const holes = grid.querySelectorAll('div[data-idx]');

        const popUp = () => {
            if (gameOver) return;
            const available = Array.from(holes).filter(h => h.dataset.active !== 'true' && h.dataset.active !== 'bomb' && h.dataset.active !== 'golden');
            if (available.length === 0) return;
            const hole = available[Math.floor(Math.random() * available.length)];

            // 随机类型
            const rand = Math.random();
            if (rand < 0.1 && elapsed > 5000) {
                // 炸弹(14)
                hole.dataset.active = 'bomb';
                hole.innerText = '💣';
            } else if (rand < 0.15) {
                // 金色目标(17)
                hole.dataset.active = 'golden';
                hole.innerText = '⭐';
            } else {
                hole.dataset.active = 'true';
                hole.innerText = '🕯️';
            }

            const dur = Math.max(400, 1500 - score * 30 - elapsed * 0.01); // 难度递增(16)
            setTimeout(() => {
                if (hole.dataset.active === 'true' || hole.dataset.active === 'bomb' || hole.dataset.active === 'golden') {
                    if (hole.dataset.active === 'true') comboUI.miss();
                    hole.dataset.active = 'false';
                    hole.innerText = '';
                }
            }, dur);
        };

        const elapsedInt = setInterval(() => { elapsed += 100; }, 100);

        const popInt = setInterval(() => {
            if (gameOver) { clearInterval(popInt); return; }
            popUp();
        }, Math.max(300, 700 - elapsed * 0.005));

        // 道具(13)
        const powerInt = setInterval(() => {
            if (gameOver) { clearInterval(powerInt); return; }
            if (Math.random() < 0.2) {
                this.spawnPowerUp(grid, (type) => {
                    if (type.name === 'timeplus') {
                        timeLeft += 5;
                        timerEl.innerText = timeLeft;
                    } else if (type.name === 'freeze') {
                        freezeActive = true;
                        setTimeout(() => { freezeActive = false; }, 3000);
                    }
                });
            }
        }, 6000);

        const timerInt = setInterval(() => {
            if (freezeActive) return;
            timeLeft--;
            timerEl.innerText = timeLeft;
            if (timeLeft <= 0) {
                gameOver = true;
                clearInterval(timerInt);
                clearInterval(popInt);
                clearInterval(powerInt);
                clearInterval(elapsedInt);

                const result = this.settleGame('whack', score, {
                    hadFever: comboUI.hadFever,
                    maxCombo: comboUI.maxCombo
                });
                grid.innerHTML = '';
                grid.style.display = 'block';
                this.showSettlementCard(grid, result);
            }
        }, 1000);
    }

    // ================================================================
    // 117. 弹珠机 (增强版 — 连续好运追踪+碎片掉落)
    // ================================================================
    pinball() {
        const blessings = ['生日快乐！', '万事如意！', '心想事成！', '天天开心！', '越来越美！', '学业有成！', '恋爱顺利！', '暴富！'];
        let pinballStreak = 0;

        const modal = this.createModal('🔮 弹珠祝福机', `
            <div style="display:flex;flex-direction:column;align-items:center;padding:20px;gap:16px;">
                <div style="font-size:13px;color:var(--bday-text-light);font-family:var(--bday-font);">连续好运: <span id="pinStreak">0</span></div>
                <div style="width:250px;height:300px;background:linear-gradient(180deg,#E8D5F5,#FFE4EC);border:3px solid var(--bday-pink);border-radius:20px;position:relative;overflow:hidden;" id="pinballArea">
                    <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);font-size:12px;color:var(--bday-text-light);font-family:var(--bday-font);">点击发射弹珠</div>
                </div>
                <div id="pinballResult" style="font-size:18px;color:var(--bday-pink-deep);font-family:var(--bday-font);min-height:28px;text-align:center;"></div>
                <div id="pinballReward" style="font-size:13px;color:var(--bday-text-light);font-family:var(--bday-font);min-height:20px;text-align:center;"></div>
            </div>
        `);
        const area = modal.querySelector('#pinballArea');
        const resultEl = modal.querySelector('#pinballResult');
        const rewardEl = modal.querySelector('#pinballReward');
        const streakEl = modal.querySelector('#pinStreak');

        // 添加挡板
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < (row % 2 === 0 ? 3 : 4); col++) {
                const peg = document.createElement('div');
                const offsetX = row % 2 === 0 ? 45 : 20;
                peg.style.cssText = `position:absolute;width:10px;height:10px;background:var(--bday-pink);border-radius:50%;left:${offsetX + col * 60}px;top:${50 + row * 55}px;`;
                area.appendChild(peg);
            }
        }

        // 底部奖品槽
        const slotColors = ['#FFB6C1', '#D4F0E7', '#FFF3C4', '#E8D5F5', '#D6EAF8'];
        for (let i = 0; i < 5; i++) {
            const slot = document.createElement('div');
            slot.style.cssText = `position:absolute;bottom:0;left:${i*50}px;width:50px;height:25px;background:${slotColors[i]};border-top:2px solid rgba(0,0,0,0.1);display:flex;align-items:center;justify-content:center;font-size:10px;color:var(--bday-text-light);`;
            slot.innerText = ['🧩', '🎫', '💰', '🎁', '⭐'][i];
            area.appendChild(slot);
        }

        area.onclick = () => {
            const ball = document.createElement('div');
            ball.style.cssText = `position:absolute;width:16px;height:16px;background:var(--bday-yellow-deep);border-radius:50%;top:5px;left:${100 + (Math.random() - 0.5) * 80}px;transition:none;z-index:10;box-shadow:0 2px 4px rgba(0,0,0,0.2);`;
            area.appendChild(ball);
            this.audio.playSfx('coin');

            let bx = parseFloat(ball.style.left);
            let by = 5;
            let vx = (Math.random() - 0.5) * 2;
            let vy = 0;

            const fall = () => {
                vy += 0.3;
                vx += (Math.random() - 0.5) * 0.5;
                bx += vx;
                by += vy;
                if (bx < 5) { bx = 5; vx = Math.abs(vx) * 0.7; }
                if (bx > 230) { bx = 230; vx = -Math.abs(vx) * 0.7; }
                ball.style.left = bx + 'px';
                ball.style.top = by + 'px';
                if (by >= 270) {
                    ball.remove();
                    const blessing = blessings[Math.floor(Math.random() * blessings.length)];
                    resultEl.innerText = `✨ ${blessing}`;
                    this.audio.playSfx('cheer');

                    // 根据落点决定奖励
                    const slotIdx = Math.floor(bx / 50);
                    let rewardText = '';
                    this.store.update(d => {
                        const gs = d.gameStats;
                        gs.totalGamesPlayed++;
                        gs.playCount.pinball = (gs.playCount.pinball || 0) + 1;

                        switch (slotIdx) {
                            case 0: // 碎片
                                const fk = this.rollFragment();
                                gs.fragments[fk] = (gs.fragments[fk] || 0) + 1;
                                rewardText = `🧩 ${this.fragmentName(fk)} +1`;
                                break;
                            case 1: // 抽奖券
                                gs.tickets = (gs.tickets || 0) + 1;
                                rewardText = '🎫 抽奖券 +1';
                                break;
                            case 2: // 金币
                                const coinAmount = 5 + Math.floor(Math.random() * 10);
                                if (window.BirthdayApp) window.BirthdayApp.bridgeToQQWallet(coinAmount, '弹珠机奖励');
                                rewardText = `💰 ¥${coinAmount}`;
                                break;
                            case 3: // 随机礼物
                                const g = this.rollGift('B');
                                d.gifts.push({ ...g, id: Date.now(), time: Date.now() });
                                rewardText = `${g.emoji} ${g.name}`;
                                break;
                            case 4: // 经验
                                gs.exp += 15;
                                this.checkLevelUp(gs);
                                rewardText = '📊 EXP +15';
                                break;
                            default:
                                rewardText = '🌟 好运+1';
                        }
                        pinballStreak++;
                        streakEl.innerText = pinballStreak;

                        // 连续3次好运 -> 马戏团贴纸
                        if (pinballStreak >= 3 && !gs.stickers.includes('circus')) {
                            gs.stickers.push('circus');
                            rewardText += ' | 🎪 解锁马戏团贴纸！';
                        }
                    });
                    rewardEl.innerText = rewardText;
                    return;
                }
                requestAnimationFrame(fall);
            };
            requestAnimationFrame(fall);
        };
    }

    // ================================================================
    // 118. 刮刮卡 (增强版)
    // ================================================================
    scratchCard() {
        // 增强奖品池
        const prizePool = [
            { name: '🎁 限定头像框', type: 'gift', rarity: 'rare', money: 18.88 },
            { name: '💎 稀有称号', type: 'gift', rarity: 'epic', money: 52.00 },
            { name: '🌟 双倍运气', type: 'tickets', amount: 3, money: 28.88 },
            { name: '🍰 虚拟甜点', type: 'gift', rarity: 'common', money: 8.88 },
            { name: '✨ 生日祝福x10', type: 'fragments', kind: 'heart', amount: 3, money: 38.88 },
            { name: '💝 神秘彩蛋', type: 'gift', rarity: 'legendary', money: 88.88 },
            { name: '🦄 梦幻碎片', type: 'fragments', kind: 'dream', amount: 2, money: 66.66 },
            { name: '🎫 抽奖券x5', type: 'tickets', amount: 5, money: 18.88 }
        ];
        const prizeEntry = prizePool[Math.floor(Math.random() * prizePool.length)];

        const modal = this.createModal('🎫 刮刮卡', `
            <div style="display:flex;flex-direction:column;align-items:center;padding:20px;gap:16px;">
                <div style="font-size:14px;color:var(--bday-text-light);font-family:var(--bday-font);">用手指刮开涂层</div>
                <div style="position:relative;width:260px;height:160px;border-radius:16px;overflow:hidden;border:3px solid var(--bday-pink);">
                    <div style="position:absolute;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#FFF3C4,#FFE4EC);font-size:22px;font-family:var(--bday-font);color:var(--bday-pink-deep);text-align:center;padding:20px;box-sizing:border-box;z-index:1;">${prizeEntry.name}</div>
                    <canvas id="scratchCanvas" width="260" height="160" style="position:absolute;top:0;left:0;z-index:2;cursor:crosshair;touch-action:none;"></canvas>
                </div>
                <div id="scratchResult" style="font-size:14px;color:var(--bday-text);font-family:var(--bday-font);min-height:40px;text-align:center;"></div>
            </div>
        `);

        const canvas = modal.querySelector('#scratchCanvas');
        const ctx = canvas.getContext('2d');
        const resultEl = modal.querySelector('#scratchResult');

        const gradient = ctx.createLinearGradient(0, 0, 260, 160);
        gradient.addColorStop(0, '#C9A7EB');
        gradient.addColorStop(1, '#FFB6C1');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 260, 160);
        ctx.fillStyle = '#fff';
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('刮开这里 ♡', 130, 85);

        let isDrawing = false;
        let scratched = 0;
        let revealed = false;

        const scratch = (x, y) => {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.beginPath();
            ctx.arc(x, y, 20, 0, Math.PI * 2);
            ctx.fill();
            scratched++;
            this.audio.playSfx('scratch');

            if (scratched > 50 && !revealed) {
                revealed = true;
                this.audio.playSfx('cheer');

                // 发放奖励
                let rewardLines = [];
                this.store.update(d => {
                    const gs = d.gameStats;
                    gs.totalGamesPlayed++;
                    gs.playCount.scratch = (gs.playCount.scratch || 0) + 1;

                    switch (prizeEntry.type) {
                        case 'gift': {
                            const pool = prizeEntry.rarity === 'legendary' ? this.giftPool.legendary :
                                         prizeEntry.rarity === 'epic' ? this.giftPool.epic :
                                         prizeEntry.rarity === 'rare' ? this.giftPool.rare :
                                         this.giftPool.common;
                            const g = pool[Math.floor(Math.random() * pool.length)];
                            d.gifts.push({ ...g, id: Date.now(), time: Date.now() });
                            rewardLines.push(`${g.emoji} ${g.name} [${g.rarity}]`);
                            break;
                        }
                        case 'tickets':
                            gs.tickets = (gs.tickets || 0) + prizeEntry.amount;
                            rewardLines.push(`🎫 抽奖券 x${prizeEntry.amount}`);
                            break;
                        case 'fragments':
                            gs.fragments[prizeEntry.kind] = (gs.fragments[prizeEntry.kind] || 0) + prizeEntry.amount;
                            rewardLines.push(`🧩 ${this.fragmentName(prizeEntry.kind)} x${prizeEntry.amount}`);
                            break;
                    }

                    // 额外经验
                    gs.exp += 10;
                    this.checkLevelUp(gs);
                    rewardLines.push('📊 EXP +10');
                });

                // 金币
                if (prizeEntry.money > 0 && window.BirthdayApp) {
                    window.BirthdayApp.bridgeToQQWallet(prizeEntry.money, `刮刮卡: ${prizeEntry.name}`);
                    rewardLines.push(`💰 ¥${prizeEntry.money}`);
                }

                resultEl.innerHTML = `🎉 恭喜获得: ${prizeEntry.name}<br><span style="font-size:12px;color:var(--bday-text-light);">${rewardLines.join(' | ')}</span>`;

                this.effects.burstConfetti(30);
            }
        };

        const getPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            return { x: clientX - rect.left, y: clientY - rect.top };
        };

        canvas.addEventListener('mousedown', () => isDrawing = true);
        canvas.addEventListener('mouseup', () => isDrawing = false);
        canvas.addEventListener('mousemove', (e) => { if (isDrawing) { const p = getPos(e); scratch(p.x, p.y); } });
        canvas.addEventListener('touchstart', (e) => { isDrawing = true; e.preventDefault(); }, { passive: false });
        canvas.addEventListener('touchend', () => isDrawing = false);
        canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (isDrawing) { const p = getPos(e); scratch(p.x, p.y); }
        }, { passive: false });
    }

    // ================================================================
    // 游戏档案墙（功能30 — 查看所有游戏统计）
    // ================================================================
    showGameArchive() {
        const data = this.store.get();
        const gs = data.gameStats;
        const allGames = [
            { id: 'catch', name: '🎁 接礼物' },
            { id: 'pop', name: '🎈 戳气球' },
            { id: 'memory', name: '🃏 记忆配对' },
            { id: 'wheel', name: '🎰 转盘抽奖' },
            { id: 'puzzle', name: '🧩 拼图' },
            { id: 'whack', name: '🕯️ 打蜡烛' },
            { id: 'pinball', name: '🔮 弹珠机' },
            { id: 'scratch', name: '🎫 刮刮卡' }
        ];

        // 碎片合成信息
        const synthDefs = [
            { name: '💝 友情之心', kind: 'heart', need: 5 },
            { name: '✨ 星光瓶', kind: 'star', need: 8 },
            { name: '🌈 彩虹信笺', kind: 'rainbow', need: 10 },
            { name: '🦄 梦幻礼盒', kind: 'dream', need: 15 }
        ];

        const fragHtml = Object.keys(gs.fragments).map(k => {
            const synth = synthDefs.find(s => s.kind === k);
            return `<div style="display:flex;align-items:center;gap:4px;font-size:12px;">
                ${this.fragmentEmoji(k)} ${this.fragmentName(k)}: ${gs.fragments[k] || 0}${synth ? `/${synth.need}` : ''}
                ${synth && (gs.fragments[k] || 0) >= synth.need ? `<button class="btn-send-gift" onclick="window._synthFragment('${k}')" style="font-size:10px;padding:2px 8px;">合成 ${synth.name}</button>` : ''}
            </div>`;
        }).join('');

        const stickerHtml = gs.stickers.map(s => {
            const def = this.stickerDefs[s];
            return def ? `<span title="${def.name}" style="font-size:20px;">${def.emoji}</span>` : '';
        }).join(' ');

        const badgeHtml = gs.achievementWall.map(bid => {
            const def = Object.values(this.badgeDefs).find(b => b.id === bid);
            return def ? `<div style="font-size:11px;background:rgba(255,255,255,0.5);border-radius:8px;padding:4px 8px;">${def.name}</div>` : '';
        }).join('');

        // 每日挑战
        const ch = gs.dailyChallenge;
        const challengeHtml = ch ? `
            <div style="background:${ch.completed ? 'rgba(152,216,200,0.3)' : 'rgba(255,182,193,0.3)'};border-radius:12px;padding:10px;font-size:13px;">
                📋 今日挑战: ${ch.desc} ${ch.completed ? '✅ 已完成' : `(进度: ${ch.progress || 0})`}
            </div>
        ` : '';

        const modal = this.createModal('🎮 游戏档案', `
            <div style="padding:16px;font-family:var(--bday-font);color:var(--bday-text);overflow-y:auto;max-height:500px;">

                <div style="text-align:center;margin-bottom:12px;">
                    <div style="font-size:24px;">${gs.title}</div>
                    <div style="font-size:13px;color:var(--bday-text-light);">Lv.${gs.level} | EXP: ${gs.exp} | 🎫 ${gs.tickets}</div>
                    <div style="width:100%;height:8px;background:rgba(0,0,0,0.1);border-radius:4px;margin-top:6px;overflow:hidden;">
                        <div style="width:${Math.min(100, (gs.exp / (this.levelDefs[Math.min(gs.level, this.levelDefs.length - 1)].exp || 2000)) * 100)}%;height:100%;background:linear-gradient(90deg,#FFB6C1,#C9A7EB);border-radius:4px;"></div>
                    </div>
                </div>


                ${challengeHtml}


                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0;">
                    <div style="background:rgba(255,255,255,0.5);border-radius:10px;padding:8px;text-align:center;font-size:12px;">
                        <div style="font-size:18px;font-weight:bold;">${gs.totalGamesPlayed}</div>总场次
                    </div>
                    <div style="background:rgba(255,255,255,0.5);border-radius:10px;padding:8px;text-align:center;font-size:12px;">
                        <div style="font-size:18px;font-weight:bold;">${gs.totalScore}</div>总得分
                    </div>
                    <div style="background:rgba(255,255,255,0.5);border-radius:10px;padding:8px;text-align:center;font-size:12px;">
                        <div style="font-size:18px;font-weight:bold;">${gs.maxCombo}</div>最高连击
                    </div>
                    <div style="background:rgba(255,255,255,0.5);border-radius:10px;padding:8px;text-align:center;font-size:12px;">
                        <div style="font-size:18px;font-weight:bold;">${gs.feverCount}</div>Fever次数
                    </div>
                </div>


                <div style="font-size:14px;font-weight:bold;margin:8px 0;">📊 各游戏记录</div>
                ${allGames.map(g => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(0,0,0,0.05);font-size:12px;">
                        <span>${g.name}</span>
                        <span>🎯 最高: ${gs.highScores[g.id] || '-'} | 🎮 ${gs.playCount[g.id] || 0}次</span>
                    </div>
                `).join('')}


                <div style="font-size:14px;font-weight:bold;margin:12px 0 6px;">🧩 碎片</div>
                ${fragHtml}


                <div style="font-size:14px;font-weight:bold;margin:12px 0 6px;">🏷️ 贴纸 (${gs.stickers.length}/${Object.keys(this.stickerDefs).length})</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">${stickerHtml || '<span style="font-size:12px;color:var(--bday-text-light);">暂无贴纸</span>'}</div>


                <div style="font-size:14px;font-weight:bold;margin:12px 0 6px;">🏅 成就 (${gs.achievementWall.length}/${Object.keys(this.badgeDefs).length})</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">${badgeHtml || '<span style="font-size:12px;color:var(--bday-text-light);">暂无成就</span>'}</div>


                ${gs.unlockedSkins.length > 0 ? `
                <div style="font-size:14px;font-weight:bold;margin:12px 0 6px;">🎨 已解锁</div>
                <div style="font-size:12px;">${gs.unlockedSkins.join('、')}</div>
                ` : ''}
            </div>
        `);

        // 碎片合成全局函数
        window._synthFragment = (kind) => {
            const synthDef = synthDefs.find(s => s.kind === kind);
            if (!synthDef) return;
            const currentGs = this.store.get().gameStats;
            if ((currentGs.fragments[kind] || 0) < synthDef.need) {
                alert('碎片不足！');
                return;
            }
            this.store.update(d => {
                d.gameStats.fragments[kind] -= synthDef.need;
                // 合成礼物存入礼物柜
                const synthGift = {
                    name: synthDef.name.replace(/^[^\s]+\s/, ''),
                    emoji: synthDef.name.substring(0, 2),
                    desc: `由${synthDef.need}个${this.fragmentName(kind)}合成`,
                    rarity: kind === 'dream' ? '传说' : kind === 'rainbow' ? '史诗' : '稀有',
                    id: Date.now(),
                    time: Date.now(),
                    canSend: true
                };
                d.gifts.push(synthGift);
            });
            this.audio.playSfx('cheer');
            this.effects.burstConfetti(40);
            modal.remove();
            this.showGameArchive(); // 刷新
        };
    }

    // ================================================================
    // 辅助：颜色变亮
    // ================================================================
    lightenColor(hex, percent) {
        const num = parseInt(hex.replace('#', ''), 16);
        const r = Math.min(255, (num >> 16) + percent);
        const g = Math.min(255, ((num >> 8) & 0x00FF) + percent);
        const b = Math.min(255, (num & 0x0000FF) + percent);
        return `#${(1 << 24 | r << 16 | g << 8 | b).toString(16).slice(1)}`;
    }
}


// ============================================================
// 5. BirthdayApp — 主应用 (所有120个功能集成)
// ============================================================
const BdayLunarHelper = (function() {
    const lunarInfo = [
        0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x05ac0,0x0ab60,0x096d5,0x092e0,0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,0x0a2e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,0x0d520
    ];
    function lYearDays(y) { let i, sum = 348; for(i=0x8000; i>0x8; i>>=1) sum += (lunarInfo[y-1900] & i)? 1: 0; return sum + leapDays(y); }
    function leapDays(y) { if(leapMonth(y)) return (lunarInfo[y-1900] & 0x10000)? 30: 29; return 0; }
    function leapMonth(y) { return lunarInfo[y-1900] & 0xf; }
    function monthDays(y,m) { return (lunarInfo[y-1900] & (0x10000>>m))? 30: 29; }
    const nStr1 = ['日','一','二','三','四','五','六','七','八','九','十'];
    const nStr2 = ['初','十','廿','卅'];
    function getDayCn(d) { return d === 10 ? '初十' : d === 20 ? '二十' : d === 30 ? '三十' : nStr2[Math.floor(d/10)] + nStr1[d%10]; }
    function getMonthCn(m) { return (m>10 ? '十' + nStr1[m-10] : nStr1[m]) + '月'; }
    return {
        solar2lunar: function(y,m,d) {
            let offset = Math.round((Date.UTC(y, parseInt(m)-1, d) - Date.UTC(1900,0,31))/86400000);
            let temp = 0, i = 0, leap = 0, isLeap = false;
            for(i=1900; i<2100 && offset>0; i++) { temp = lYearDays(i); offset -= temp; }
            if(offset<0) { offset += temp; i--; }
            let lYear = i; leap = leapMonth(i);
            for(i=1; i<13 && offset>0; i++) {
                if(leap>0 && i==(leap+1) && isLeap==false) { --i; isLeap = true; temp = leapDays(lYear); }
                else { temp = monthDays(lYear, i); }
                if(isLeap==true && i==(leap+1)) isLeap = false;
                offset -= temp;
            }
            if(offset==0 && leap>0 && i==leap+1) { if(isLeap) isLeap = false; else { isLeap = true; --i; } }
            if(offset<0) { offset += temp; --i; }
            return { lYear, lMonth: i, lDay: Math.floor(offset+1), IMonthCn: (isLeap?'闰':'')+getMonthCn(i), IDayCn: getDayCn(Math.floor(offset+1)) };
        },
        lunar2solar: function(y,m,d,isLeapMonth=false) {
            let leap = leapMonth(y), offset = 0;
            for(let i=1900; i<y; i++) offset += lYearDays(i);
            for(let i=1; i<m; i++) { offset += monthDays(y,i); if(i==leap) offset += leapDays(y); }
            if(m==leap && isLeapMonth) offset += monthDays(y,m);
            offset += d - 1;
            let date = new Date(Date.UTC(1900, 0, 31) + offset*86400000);
            return { cYear: date.getUTCFullYear(), cMonth: date.getUTCMonth()+1, cDay: date.getUTCDate() };
        }
    };
})();
window.BdayLunarHelper = BdayLunarHelper;

class BirthdayApp {
    constructor() {
        this.store = new BirthdayStore();
        this.audio = new BirthdayAudio(this.store);
        this.effects = new BirthdayEffects(this.audio);
        this.games = new BirthdayGames(this.store, this.audio, this.effects);
                // 暴露到全局供游戏内调用
        window.BirthdayApp = this;

        this.selectedFriendIds = [];
        this.cakeConfig = { layers: 2, flavor: 'strawberry', color: '#FFB6C1', text: 'Happy Birthday ♡' };
        this.candleCount = 0;
        this.candlesLit = 0;
        this.decoMode = 'cream';
        this.decoItems = [];
        this.giftUnwrapPhase = 0; // 0=wrapped, 1=paper torn, 2=lid on, 3=revealed
        this._letterGenerating = false;   // ← 新增这一行
        this._letterAbort = null; 
        this.dailyQuotes = [
            '每一天都是通往生日的倒计时 ♡',
            '美好的事情正在路上 ✦',
            '今天也要开开心心的哦 🌟',
            '你值得世界上所有的美好 🎀',
            '倒计时的每一秒都充满期待 ⊹',
            '有人在悄悄为你准备惊喜哦 🎁',
            '你是这个世界独一无二的存在 💎',
            '每过一天就离快乐更近一步 🌈',
            '今天的你比昨天更闪耀 ✨',
            '被期待的日子最幸福 💕',
            '你的笑容是最好的礼物 😊',
            '愿所有美好都奔你而来 🌸',
            '你是最特别的存在 ♡',
            '好运正在加载中... 🍀',
            '生活因为有你而美好 🌺'
        ];
        this.initUI();
        this.checkBirthday();
    }
/*
   📍 位置：BirthdayApp 类中
   🛠️ 操作：新增 bridgeToQQWallet 和 sendGiftToOneQQFriend 方法
   💡 作用：建立两个APP之间的资金和物品通道
*/
    // 💰 通用方法：小游戏赚钱同步到 QQ 钱包
    bridgeToQQWallet(amount, reason) {
        if (window.QQApp && window.QQApp.store) {
            window.QQApp.store.update(d => {
                d.wallet.balance = (parseFloat(d.wallet.balance) + amount).toFixed(2);
                d.wallet.history.unshift({
                    date: new Date().toLocaleString(),
                    amount: `+${amount.toFixed(2)}`,
                    reason: `[生日游戏] ${reason}`
                });
            });
            window.Utils.showToast(`已存入钱包：¥${amount}`);
}
    }

    // 🎁 通用方法：将生日礼物转送给 QQ 好友
    async sendGiftToOneQQFriend(gift, friendId) {
        const qqData = await window.getLatestQQData();
        const friend = qqData.friends.find(f => f.id === friendId);

        if (!friend) return window.Utils.showToast('好友不存在');

        // 1. 在 QQ 中生成一条发送消息
        if (window.QQApp) {
            window.QQApp.store.update(d => {
                if (!d.messages[friendId]) d.messages[friendId] = [];
                // 模拟用户发送礼物卡片
                d.messages[friendId].push({
                    id: Date.now(),
                    senderId: 'user',
                    senderName: d.user.name,
                    content: `[送出礼物] ${gift.name}`,
                    type: 'system_card',
                    subType: 'gift_share', // 🔴 下面会在QQApp里渲染这个新类型
                    shareData: {
                        giftName: gift.name,
                        giftEmoji: gift.emoji,
                        giftDesc: gift.desc,
                        giftRarity: gift.rarity
                    },
                    timestamp: Date.now(),
                    status: 'normal'
                });
            });

            // 2. 强制触发 AI 针对礼物的回复
            const giftPrompt = `
[事件：用户将珍贵礼物转送给了你]
礼物名称：${gift.name} (${gift.emoji})
稀有度：${gift.rarity}
描述：${gift.desc}

请根据你的人设表现出收到礼物的反应。
如果礼物很贵重（传说/史诗），请表现得惊讶或感动。
如果礼物很有趣请进行吐槽或开心。
`;
            // 手动调用 QQApp 的回复逻辑接口
            window.QQApp.currentChatId = friendId; // 临时切换上下文
            window.QQApp.currentChatType = 'friend';
            // 注入 prompt 并触发回复
            window.QQApp.handleAIResponseWithContext ?
                window.QQApp.handleAIResponseWithContext(giftPrompt) :
                window.QQApp.handleAIResponse();

            window.Utils.showToast(`已送给 ${friend.name}`);
        }
    }


    // ========== UI 初始化 ==========
    initUI() {
        /*
   📍 位置：BirthdayApp 类 -> initUI 方法的第一行
   💡 作用：注入转送功能所需的梦幻风 CSS 样式
*/
const style = document.createElement('style');
style.textContent = `
    /* 礼物卡片操作栏 */
    .gift-card-actions {
        margin-top: 10px;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
    }
    .btn-send-gift {
        background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
        border: none;
        border-radius: 20px;
        padding: 6px 12px;
        color: #576b95;
        font-size: 11px;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 2px 6px rgba(0,0,0,0.1);
        transition: all 0.2s;
        display: flex;
        align-items: center;
        gap: 4px;
    }
    .btn-send-gift:active { transform: scale(0.95); }

    /* 好友选择器网格 */
    .friend-selector-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
        gap: 15px;
        padding: 20px;
        max-height: 300px;
        overflow-y: auto;
    }
    .friend-select-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        cursor: pointer;
        transition: transform 0.2s;
    }
    .friend-select-card:hover { transform: translateY(-3px); }
    .friend-select-avatar {
        width: 50px; height: 50px;
        border-radius: 50%;
        background-size: cover;
        background-position: center;
        border: 2px solid #fff;
        box-shadow: 0 4px 10px rgba(255,182,193,0.4);
        margin-bottom: 6px;
    }
    .friend-select-name {
        font-size: 11px;
        color: #666;
        text-align: center;
        width: 100%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    /* 金币入账弹窗动画 */
    @keyframes coinPop {
        0% { transform: translate(-50%, -50%) scale(0.5); opacity: 0; }
        50% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
        100% { transform: translate(-50%, -150%) scale(1); opacity: 0; }
    }
    .coin-popup {
        position: fixed;
        top: 50%; left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #FFD700, #FFA500);
        color: #fff;
        padding: 15px 25px;
        border-radius: 30px;
        font-weight: bold;
        font-family: var(--bday-font);
        box-shadow: 0 10px 30px rgba(255, 165, 0, 0.4);
        z-index: 9999;
        pointer-events: none;
        animation: coinPop 1.5s forwards;
        display: flex;
        align-items: center;
        gap: 8px;
    }
      /* ========== 命理功能样式 ========== */
    .fortune-tab {
        transition: all 0.2s;
        font-family: var(--bday-font);
    }
    .fortune-tab:active {
        transform: scale(0.95);
    }
    .fortune-panel {
        min-height: 300px;
    }
    .fortune-time-btn:active {
        transform: scale(0.95);
    }
    @keyframes fortunePulse {
        0%, 100% { opacity: 0.6; }
        50% { opacity: 1; }
    }
    .bday-modal-overlay {
        overflow-y: auto !important;
        -webkit-overflow-scrolling: touch;
        align-items: flex-start !important;
        padding: 20px 0 !important;
    }

/* ========== 命理30功能增强样式（宣纸米色版） ========== */

.fortune-pillar-card {
    background: #faf6e8 !important;
    border: 1.5px solid rgba(139,69,19,0.2) !important;
    border-radius: 14px;
    padding: 12px 6px;
    text-align: center;
    position: relative;
    overflow: hidden;
    transition: transform 0.3s, box-shadow 0.3s;
    box-shadow: 0 2px 8px rgba(139,69,19,0.06);
}
.fortune-pillar-card::before {
    content: '';
    position: absolute;
    top: -50%;
    left: -50%;
    width: 200%;
    height: 200%;
    background: radial-gradient(circle at center, rgba(139,69,19,0.03) 0%, transparent 70%);
    pointer-events: none;
}
.fortune-pillar-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(139,69,19,0.12);
}
.fortune-pillar-card.is-day-pillar {
    border-color: rgba(184,134,11,0.5) !important;
    box-shadow: 0 0 15px rgba(184,134,11,0.1);
}
.fortune-pillar-card.is-day-pillar::after {
    content: '日主';
    position: absolute;
    top: 2px;
    right: 4px;
    font-size: 8px;
    color: #8b4513;
    opacity: 0.7;
}
.fortune-stem-char {
    font-size: 26px;
    font-weight: 900;
    text-shadow: 0 0 8px var(--glow-color, rgba(139,69,19,0.2));
    margin: 4px 0;
    transition: text-shadow 0.3s;
}
.fortune-branch-char {
    font-size: 26px;
    font-weight: 900;
    text-shadow: 0 0 8px var(--glow-color, rgba(52,152,219,0.2));
    margin: 4px 0;
}
.fortune-divider {
    width: 80%;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(139,69,19,0.2), transparent);
    margin: 6px auto;
}
.fortune-hidden-stem {
    font-size: 11px;
    color: #8b6914;
    letter-spacing: 2px;
}
.fortune-nayin-tag {
    font-size: 9px;
    color: rgba(60,36,21,0.55);
    background: rgba(139,69,19,0.06);
    padding: 2px 6px;
    border-radius: 6px;
    margin-top: 4px;
    display: inline-block;
}
.fortune-tengod-tag {
    font-size: 10px;
    padding: 2px 8px;
    border-radius: 8px;
    margin-bottom: 4px;
    display: inline-block;
    font-weight: bold;
}
.fortune-selfSit-tag {
    font-size: 10px;
    color: #8b4513;
    font-weight: bold;
}
.fortune-yinyang {
    font-size: 9px;
    color: rgba(60,36,21,0.5);
}

@keyframes fortunePillarEnter {
    0% { opacity: 0; transform: translateY(30px) scale(0.9); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
}
.fortune-pillar-card { animation: fortunePillarEnter 0.5s ease-out both; }
.fortune-pillar-card:nth-child(1) { animation-delay: 0.05s; }
.fortune-pillar-card:nth-child(2) { animation-delay: 0.15s; }
.fortune-pillar-card:nth-child(3) { animation-delay: 0.25s; }
.fortune-pillar-card:nth-child(4) { animation-delay: 0.35s; }

@keyframes fortuneFlipIn {
    0% { transform: rotateX(90deg); opacity: 0; }
    100% { transform: rotateX(0deg); opacity: 1; }
}
.fortune-flip-anim { animation: fortuneFlipIn 0.4s ease-out both; }

/* 主题皮肤 */
.fortune-theme-ink { --fortune-bg: linear-gradient(180deg,#f5f0e8,#e8ddd0); --fortune-card-bg: #fffef8; --fortune-text: #3c2415; --fortune-accent: #8b4513; --fortune-border: rgba(139,69,19,0.2); }
.fortune-theme-cyber { --fortune-bg: linear-gradient(180deg,#0a0a1a,#1a0a2e); --fortune-card-bg: rgba(0,255,200,0.06); --fortune-text: #00ffc8; --fortune-accent: #ff00ff; --fortune-border: rgba(0,255,200,0.3); }
.fortune-theme-palace { --fortune-bg: linear-gradient(180deg,#2c0a0a,#4a1a1a); --fortune-card-bg: rgba(255,215,0,0.08); --fortune-text: #ffd700; --fortune-accent: #ff4444; --fortune-border: rgba(255,215,0,0.3); }
.fortune-theme-default { --fortune-bg: linear-gradient(180deg,#f5f0e0,#ede5d0); --fortune-card-bg: #faf6e8; --fortune-text: #3c2415; --fortune-accent: #8b4513; --fortune-border: rgba(139,69,19,0.2); }

/* 术语浮窗 */
.fortune-term {
    cursor: help;
    border-bottom: 1px dashed rgba(139,69,19,0.35);
    position: relative;
    display: inline;
}
.fortune-tooltip {
    position: fixed;
    max-width: 240px;
    background: #faf6e8;
    border: 1px solid rgba(139,69,19,0.25);
    border-radius: 10px;
    padding: 10px 14px;
    font-size: 12px;
    color: #3c2415;
    line-height: 1.6;
    z-index: 9999;
    box-shadow: 0 8px 30px rgba(139,69,19,0.15);
    pointer-events: none;
    animation: fortuneTooltipIn 0.2s ease;
}
@keyframes fortuneTooltipIn {
    0% { opacity: 0; transform: translateY(4px); }
    100% { opacity: 1; transform: translateY(0); }
}

.fortune-relation-line {
    position: absolute;
    height: 2px;
    z-index: 5;
    border-radius: 1px;
}
.fortune-relation-tag {
    position: absolute;
    font-size: 9px;
    padding: 1px 5px;
    border-radius: 4px;
    z-index: 6;
    white-space: nowrap;
}

.fortune-radar-wrap {
    display: flex;
    justify-content: center;
    margin: 16px 0;
}

.fortune-trend-wrap {
    margin: 16px 0;
    border-radius: 12px;
    overflow: hidden;
    background: rgba(139,69,19,0.04);
    padding: 8px;
}

.fortune-calendar {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 3px;
    font-size: 11px;
}
.fortune-cal-header { text-align: center; color: rgba(60,36,21,0.45); font-size: 10px; padding: 4px; }
.fortune-cal-day {
    text-align: center;
    padding: 6px 2px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.2s;
    position: relative;
}
.fortune-cal-day:hover { transform: scale(1.1); }
.fortune-cal-day.today { border: 1px solid #8b4513; }
.fortune-cal-dot {
    width: 5px; height: 5px;
    border-radius: 50%;
    margin: 2px auto 0;
}

.fortune-liunian-card {
    cursor: pointer;
    transition: all 0.2s;
}
.fortune-liunian-card:hover {
    transform: scale(1.05);
    box-shadow: 0 4px 15px rgba(139,69,19,0.12);
}
.fortune-liunian-card:active { transform: scale(0.97); }

@keyframes fortuneHeartBeat {
    0%,100% { transform: scale(1); }
    50% { transform: scale(1.3); }
}
@keyframes fortuneScoreRoll {
    0% { opacity: 0; transform: scale(0.5); }
    60% { transform: scale(1.2); }
    100% { opacity: 1; transform: scale(1); }
}
.fortune-heart-anim { animation: fortuneHeartBeat 0.8s ease 3; }
.fortune-score-anim { animation: fortuneScoreRoll 1s ease-out; }

.fortune-particle-layer {
    position: absolute;
    top: 0; left: 0; width: 100%; height: 100%;
    pointer-events: none;
    overflow: hidden;
    z-index: 0;
}
.fortune-particle {
    position: absolute;
    color: rgba(139,69,19,0.1);
    font-size: 14px;
    animation: fortuneParticleFloat 15s linear infinite;
}
@keyframes fortuneParticleFloat {
    0% { transform: translateY(100vh) rotate(0deg); opacity: 0; }
    10% { opacity: 0.2; }
    90% { opacity: 0.2; }
    100% { transform: translateY(-20px) rotate(360deg); opacity: 0; }
}

.fortune-hexagon-wrap { display: flex; justify-content: center; margin: 12px 0; }

.fortune-share-card-wrap {
    text-align: center;
    padding: 16px;
}

.fortune-persona-btn {
    padding: 6px 12px;
    border-radius: 20px;
    border: 1px solid rgba(139,69,19,0.2);
    background: transparent;
    color: #3c2415;
    font-size: 11px;
    cursor: pointer;
    transition: all 0.2s;
}
.fortune-persona-btn.active {
    border-color: #8b4513;
    background: rgba(139,69,19,0.1);
    color: #8b4513;
    font-weight: bold;
}

.fortune-collection-card {
    background: rgba(139,69,19,0.04);
    border: 1px solid rgba(139,69,19,0.12);
    border-radius: 12px;
    padding: 12px;
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
    transition: all 0.2s;
}
.fortune-collection-card:hover { background: rgba(139,69,19,0.08); }

.fortune-daily-push {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 280px;
    background: #faf6e8;
    border: 1.5px solid rgba(139,69,19,0.25);
    border-radius: 20px;
    padding: 24px;
    z-index: 9998;
    box-shadow: 0 20px 60px rgba(139,69,19,0.2);
    animation: fortuneScoreRoll 0.5s ease;
    color: #3c2415;
    font-family: var(--bday-font);
}

.fortune-bone-result {
    background: linear-gradient(135deg, rgba(139,69,19,0.08), rgba(184,134,11,0.06));
    border: 1px solid rgba(139,69,19,0.2);
    border-radius: 14px;
    padding: 16px;
    margin: 12px 0;
}

.fortune-palace-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    margin: 12px 0;
}
.fortune-palace-card {
    background: rgba(139,69,19,0.04);
    border: 1px solid rgba(139,69,19,0.1);
    border-radius: 10px;
    padding: 8px;
    text-align: center;
    font-size: 11px;
}

.fortune-month-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
}
.fortune-month-card {
    background: rgba(139,69,19,0.04);
    border: 1px solid rgba(139,69,19,0.1);
    border-radius: 10px;
    padding: 10px 6px;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;
}
.fortune-month-card:hover { background: rgba(139,69,19,0.08); }
.fortune-month-card.current-month {
    border-color: rgba(139,69,19,0.4);
    box-shadow: 0 0 10px rgba(139,69,19,0.08);
}
/* ========== 命理模块：米色纸张主题色覆盖 ========== */
.fortune-page-beige {
    background: linear-gradient(180deg, #f5f0e0, #ede5d0) !important;
}
.fortune-page-beige .sub-header {
    background: #f5f0e0 !important;
    border-bottom-color: rgba(139,69,19,0.12) !important;
}
.fortune-page-beige .sub-title {
    color: #3c2415 !important;
}
.fortune-page-beige .back-btn,
.fortune-page-beige .back-btn i {
    color: #8b4513 !important;
}

/* 把浅色/透明文字覆盖为深褐色 */
.fortune-page-beige [style*="color:#e8d5f5"] { color: #3c2415 !important; }
.fortune-page-beige [style*="color: #e8d5f5"] { color: #3c2415 !important; }
.fortune-page-beige [style*="color:#fff"] { color: #3c2415 !important; }
.fortune-page-beige [style*="color: #fff"] { color: #3c2415 !important; }
.fortune-page-beige [style*="color:#C9A7EB"] { color: #8b6914 !important; }
.fortune-page-beige [style*="color:#ccc"] { color: #8b7355 !important; }

/* 半透明白色文字 → 半透明深褐色 */
.fortune-page-beige [style*="color:rgba(255,255,255,0.3)"] { color: rgba(60,36,21,0.4) !important; }
.fortune-page-beige [style*="color:rgba(255,255,255,0.35)"] { color: rgba(60,36,21,0.45) !important; }
.fortune-page-beige [style*="color:rgba(255,255,255,0.4)"] { color: rgba(60,36,21,0.5) !important; }
.fortune-page-beige [style*="color:rgba(255,255,255,0.45)"] { color: rgba(60,36,21,0.55) !important; }
.fortune-page-beige [style*="color:rgba(255,255,255,0.5)"] { color: rgba(60,36,21,0.6) !important; }
.fortune-page-beige [style*="color:rgba(255,255,255,0.6)"] { color: rgba(60,36,21,0.7) !important; }
.fortune-page-beige [style*="color:rgba(255,255,255,0.7)"] { color: rgba(60,36,21,0.8) !important; }

/* 金色标题 → 深棕色（在米色背景上金色太浅看不清） */
.fortune-page-beige [style*="color:#FFD700"] { color: #8b4513 !important; }

/* tab 按钮文字 */
.fortune-page-beige .fortune-tab { color: rgba(60,36,21,0.5) !important; border-bottom-color: transparent !important; }
.fortune-page-beige .fortune-tab.active { color: #8b4513 !important; border-bottom-color: #8b4513 !important; }

/* 半透明白色背景 → 半透明褐色 */
.fortune-page-beige [style*="background:rgba(255,255,255,0.05)"] { background: rgba(139,69,19,0.04) !important; }
.fortune-page-beige [style*="background:rgba(255,255,255,0.06)"] { background: rgba(139,69,19,0.04) !important; }
.fortune-page-beige [style*="background:rgba(255,255,255,0.08)"] { background: rgba(139,69,19,0.05) !important; }
.fortune-page-beige [style*="background:rgba(255,255,255,0.1)"] { background: rgba(139,69,19,0.06) !important; }
.fortune-page-beige [style*="background:rgba(255,255,255,0.03)"] { background: rgba(139,69,19,0.03) !important; }

/* 半透明白色边框 → 半透明褐色 */
.fortune-page-beige [style*="border:1px solid rgba(255,255,255"] { border-color: rgba(139,69,19,0.15) !important; }
.fortune-page-beige [style*="border-bottom:1px solid rgba(255,255,255"] { border-bottom-color: rgba(139,69,19,0.1) !important; }

/* 深紫色背景覆盖（头部渐变等） */
.fortune-page-beige [style*="background:linear-gradient(180deg,rgba(26,10,46"] { background: linear-gradient(180deg,rgba(245,240,224,0.9),transparent) !important; }

/* 暗色金色高亮背景 → 棕色淡底 */
.fortune-page-beige [style*="background:rgba(255,215,0,0.06)"] { background: rgba(139,69,19,0.05) !important; }
.fortune-page-beige [style*="background:rgba(255,215,0,0.08)"] { background: rgba(139,69,19,0.05) !important; }
.fortune-page-beige [style*="background:linear-gradient(135deg,rgba(255,215,0"] { background: rgba(139,69,19,0.05) !important; }

/* 紫色背景覆盖 */
.fortune-page-beige [style*="background:rgba(155,89,182,0.15)"] { background: rgba(139,69,19,0.06) !important; }
.fortune-page-beige [style*="background:rgba(155,89,182,0.3)"] { background: rgba(139,69,19,0.08) !important; }

/* 红色/绿色背景保持但略调深以配合米色 */
.fortune-page-beige [style*="background:rgba(39,174,96,0.12)"] { background: rgba(39,174,96,0.1) !important; }
.fortune-page-beige [style*="background:rgba(231,76,60,0.12)"] { background: rgba(231,76,60,0.1) !important; }
.fortune-page-beige [style*="background:rgba(39,174,96,0.15)"] { background: rgba(39,174,96,0.12) !important; }
.fortune-page-beige [style*="background:rgba(231,76,60,0.15)"] { background: rgba(231,76,60,0.12) !important; }

/* persona 按钮在米色下 */
.fortune-page-beige .fortune-persona-btn {
    border-color: rgba(139,69,19,0.2) !important;
    color: #3c2415 !important;
}
.fortune-page-beige .fortune-persona-btn.active {
    border-color: #8b4513 !important;
    background: rgba(139,69,19,0.1) !important;
    color: #8b4513 !important;
}

/* theme-btn 同上 */
.fortune-page-beige .fortune-theme-btn {
    border-color: rgba(139,69,19,0.2) !important;
    color: #3c2415 !important;
    background: transparent !important;
}
.fortune-page-beige .fortune-theme-btn.active {
    border-color: #8b4513 !important;
    background: rgba(139,69,19,0.1) !important;
    color: #8b4513 !important;
}

/* 输入框 */
.fortune-page-beige textarea,
.fortune-page-beige input[type="time"],
.fortune-page-beige input[type="date"],
.fortune-page-beige input[type="text"] {
    background: rgba(139,69,19,0.04) !important;
    border-color: rgba(139,69,19,0.2) !important;
    color: #3c2415 !important;
}

/* 命理粒子颜色 */
.fortune-page-beige .fortune-particle {
    color: rgba(139,69,19,0.08) !important;
}

/* 强度标签在米色上保持原色（红/蓝/绿）不覆盖 */
.fortune-page-beige [style*="background:#e74c3c"],
.fortune-page-beige [style*="background:#3498db"],
.fortune-page-beige [style*="background:#27ae60"] {
    color: #fff !important;
}

/* AI聊天气泡 */
.fortune-page-beige [style*="background:rgba(155,89,182,0.3)"] { background: rgba(139,69,19,0.1) !important; }
.fortune-page-beige [style*="background:rgba(155,89,182,0.2)"] { background: rgba(139,69,19,0.08) !important; }

/* 运势日历 */
.fortune-page-beige .fortune-cal-header { color: rgba(60,36,21,0.45) !important; }
.fortune-page-beige .fortune-cal-day { color: rgba(60,36,21,0.7) !important; }
.fortune-page-beige .fortune-cal-day.today { border-color: #8b4513 !important; color: #8b4513 !important; }

/* 发送按钮保留醒目色 */
.fortune-page-beige #fortuneChatSendBtn {
    background: linear-gradient(135deg,#8b4513,#a0522d) !important;
    color: #fff !important;
}

/* details / summary */
.fortune-page-beige details summary { color: inherit !important; }

/* 编辑按钮 */
.fortune-page-beige #fortuneEditTimeBtn {
    background: rgba(139,69,19,0.08) !important;
    color: #8b4513 !important;
    border-color: rgba(139,69,19,0.25) !important;
}


`;
document.head.appendChild(style);

        // 返回按钮
            const closeBtn = document.getElementById('closeBirthdayApp');
        if (closeBtn) closeBtn.onclick = () => {
            this.effects.stopAll();
            this.cleanupAllPopups();
            // 停止倒计时定时器
            if (this._countdownInterval) {
                clearInterval(this._countdownInterval);
                this._countdownInterval = null;
            }
            window.showPage('homeScreen');
        };


        // 设置页面
        document.getElementById('saveBirthdayBtn').onclick = () => this.saveBirthday();

        // 农历切换
        const lunarToggle = document.getElementById('bdayLunarToggle');
        if (lunarToggle) {
            lunarToggle.onchange = () => {
                document.getElementById('bdayLunarInputWrap').style.display = lunarToggle.checked ? 'block' : 'none';
            };
        }

        // 倒计时页面按钮
        document.getElementById('btnGiftCabinet').onclick = () => this.openGiftCabinet();
        document.getElementById('btnWishingWell').onclick = () => this.openWishingWell();
        document.getElementById('btnEditBirthday').onclick = () => this.editBirthday();
        document.getElementById('btnBdayTimeCapsule').onclick = () => this.openTimeCapsule();
        document.getElementById('btnBdaySettings').onclick = () => this.openSettings();

        // 派对页面 - 特效按钮
        document.querySelectorAll('.bday-effect-toggle').forEach(btn => {
            btn.onclick = () => {
                btn.classList.toggle('active');
                this.effects.toggle(btn.dataset.effect, btn.classList.contains('active'));
                this.store.update(d => { d.settings[btn.dataset.effect] = btn.classList.contains('active'); });
            };
        });

        // 派对 - 开始派对
        document.getElementById('startPartyBtn').onclick = () => this.startParty();
        document.getElementById('skipCakeBtn').onclick = () => this.skipCake();

        // 蛋糕定制
        document.getElementById('confirmCakeBtn').onclick = () => this.confirmCake();
        this.initCakeOptions();

        // 蛋糕装饰工具栏
        document.querySelectorAll('.bday-deco-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.bday-deco-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.decoMode = btn.dataset.deco;
            };
        });

        // 蜡烛阶段
        document.getElementById('bdayBlowBtn').onclick = () => this.blowCandles();
        const micBtn = document.getElementById('bdayMicBlowBtn');
        if (micBtn) micBtn.onclick = () => this.micBlowCandles();

        // 许愿
        document.getElementById('bdayWishConfirm').onclick = () => this.confirmWish();

        // 蛋糕照片
        const savePhotoBtn = document.getElementById('bdaySaveCakePhoto');
        if (savePhotoBtn) savePhotoBtn.onclick = () => this.saveCakePhoto();
        const continueBtn = document.getElementById('bdayContinueFromCake');
        if (continueBtn) continueBtn.onclick = () => this.continueFromCake();

        // 好友选择 -> 庆祝
        document.getElementById('startCelebrationBtn').onclick = () => this.startCelebration();

        // 拆礼物 — 由 startCelebration 流程中的按钮控制不在此绑定
        // document.getElementById('openGiftBtn').onclick = () => this.startGiftUnwrap();

                // 命理入口
        const fortuneBtn = document.getElementById('btnFortune');
        if (fortuneBtn) fortuneBtn.onclick = () => this.openFortunePage();

                // 游戏档案入口
        const archiveBtn = document.getElementById('btnGameArchive');
        if (archiveBtn) archiveBtn.onclick = () => this.games.showGameArchive();
                // 全局用户手势恢复 AudioContext（修复浏览器安全策略报错）
        const resumeAudio = () => {
            if (this.audio.audioCtx && this.audio.audioCtx.state === 'suspended') {
                this.audio.audioCtx.resume().catch(() => {});
            }
            document.removeEventListener('click', resumeAudio);
            document.removeEventListener('touchstart', resumeAudio);
        };

        document.addEventListener('click', resumeAudio, { once: true });
        document.addEventListener('touchstart', resumeAudio, { once: true });
        // 角色生日入口
        const charBdayBtn = document.getElementById('btnCharBirthday');
        if (charBdayBtn) charBdayBtn.onclick = () => this.openCharacterBirthdayList();


    }

    // ========== 保存生日 ==========

    // ========== 保存生日 (接入自选面板) ==========
    saveBirthday() {
        this.editBirthday(true);
    }

    // ========== 检查生日 (支持新旧历动态跟踪与每年推算) ==========
    checkBirthday() {
        const bdaySolarStr = localStorage.getItem('bday_solar') || localStorage.getItem('birthday_date');
        if (!bdaySolarStr) {
            this.editBirthday(true); // 首次进入自动弹出全新的历法设置框
            return;
        }

        const bdayType = localStorage.getItem('bday_type') || 'solar';
        const today = new Date();
        const todayReset = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        let targetMonth, targetDay;
        let nextBdayTarget;

        if (bdayType === 'lunar') {
            const lunarStr = localStorage.getItem('bday_lunar') || '2000-01-01';
            const [ly, lm, ld] = lunarStr.split('-').map(Number);
            // 推算【今年】农历这一天对应的现实公历是哪一天
            const thisYearSolar = window.BdayLunarHelper.lunar2solar(today.getFullYear(), lm, ld);
            let checkThisYear = new Date(thisYearSolar.cYear, thisYearSolar.cMonth - 1, thisYearSolar.cDay);

            if (checkThisYear < todayReset) {
                // 如果今年这天已经过了，算【明年】的农历对应公历
                const nextYearSolar = window.BdayLunarHelper.lunar2solar(today.getFullYear() + 1, lm, ld);
                nextBdayTarget = new Date(nextYearSolar.cYear, nextYearSolar.cMonth - 1, nextYearSolar.cDay);
            } else {
                nextBdayTarget = checkThisYear;
            }
            targetMonth = nextBdayTarget.getMonth();
            targetDay = nextBdayTarget.getDate();
        } else {
            const b = new Date(bdaySolarStr);
            targetMonth = b.getMonth();
            targetDay = b.getDate();
            nextBdayTarget = new Date(today.getFullYear(), targetMonth, targetDay);
            if (nextBdayTarget < todayReset) {
                nextBdayTarget.setFullYear(today.getFullYear() + 1);
            }
        }

        if (today.getMonth() === targetMonth && today.getDate() === targetDay) {
            this.showPage('birthdayParty');
            // 避免重复初始化派对（退出再进入时不重新生成信件）
            if (!this._partyInitialized) {
                this._partyInitialized = true;
                this.initParty();
            }

            this.store.update(d => {
                const year = today.getFullYear().toString();
                if (!d.yearlyStats[year]) d.yearlyStats[year] = { celebrated: true, date: today.toISOString() };
            });
            this.awardBadge('birthday_celebrated', `${today.getFullYear()}年生日`, '🎂');
        } else {
            this.showPage('birthdayCountdown');
            const originalSolarBday = new Date(bdaySolarStr);
            this.startCountdown(nextBdayTarget); // 传入计算好的下一次真实公历日期
            this.updateCountdownInfo(originalSolarBday); // 星座和生肖必须基于【最早破壳那天的原始公历】计算
            this.updateDailyQuote();
            this.checkDailySurprise(nextBdayTarget);
                        // 检查角色生日
            this.checkCharacterBirthdays();

        }
    }

    // ========== 倒计时 ==========
    startCountdown(targetDate) {
        if (this._countdownInterval) clearInterval(this._countdownInterval);
        const circumference = 2 * Math.PI * 54;

        const update = () => {
            const now = new Date();
            const target = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());

            const diff = target - now;
            let days = 0, hours = 0, mins = 0, secs = 0;

            if (diff > 0) {
                days = Math.floor(diff / (1000 * 60 * 60 * 24));
                hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                secs = Math.floor((diff % (1000 * 60)) / 1000);
            }

            this.updateFlip('flipDayTop', 'flipDayBottom', days);
            this.updateFlip('flipHourTop', 'flipHourBottom', hours);
            this.updateFlip('flipMinTop', 'flipMinBottom', mins);
            this.updateFlip('flipSecTop', 'flipSecBottom', secs);

            const totalDaysInYear = 365;
            const progress = 1 - (days / totalDaysInYear);
            const offset = circumference - (Math.max(0, Math.min(1, progress)) * circumference);
            const ringFill = document.getElementById('bdayRingFill');
            if (ringFill) {
                ringFill.style.strokeDasharray = circumference;
                ringFill.style.strokeDashoffset = offset;
            }
            const ringPercent = document.getElementById('bdayRingPercent');
            if (ringPercent) ringPercent.innerText = Math.round(progress * 100) + '%';
        };

        update();
        this._countdownInterval = setInterval(update, 1000);
    }

    // ========== 每日惊喜 ==========
    checkDailySurprise(targetDate) {
        const now = new Date();
        const target = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
        const daysLeft = Math.ceil((target - now) / (1000 * 60 * 60 * 24));

        if (daysLeft <= 30 && daysLeft >= 0) {
            const data = this.store.get();
            const todayKey = now.toISOString().split('T')[0];
            if (!data.surprises[todayKey]) {
                this.store.update(d => { d.surprises[todayKey] = true; });
                const surprises = [
                    '今日惊喜：你的好友正在偷偷准备礼物哦 🎁',
                    '今日惊喜：有人在想你！💕',
                    '今日惊喜：解锁一个虚拟拥抱 🤗',
                    '今日惊喜：幸运星+1 ⭐',
                    '今日惊喜：获得一朵小花 🌸',
                    '今日惊喜：收到一封匿名鼓励信 💌'
                ];
                setTimeout(() => {
                    const msg = surprises[Math.floor(Math.random() * surprises.length)];
                    this.showToast(msg);
                }, 2000);
            }
        }
    }

    // ========== 检查生日 ==========


    showPage(id) {
        document.querySelectorAll('.birthday-page').forEach(el => el.style.display = 'none');
        const page = document.getElementById(id);
        if (page) page.style.display = 'flex';

        // 动态注入角色生日按钮（放在游戏档案按钮旁边）
        if (id === 'birthdayCountdown') {
            const existingBtn = document.getElementById('btnCharBirthday');
            if (!existingBtn) {
                const archiveBtn = document.getElementById('btnGameArchive');
                if (archiveBtn && archiveBtn.parentNode) {
                    // 插到游戏档案按钮的正后方
                    const btn = document.createElement('button');
                    btn.className = archiveBtn.className; // 继承相同样式
                    btn.id = 'btnCharBirthday';
                    btn.innerHTML = '<span class="bday-btn-emoji">🎂</span><span>角色生日</span>';
                    btn.onclick = () => this.openCharacterBirthdayList();
                    archiveBtn.parentNode.insertBefore(btn, archiveBtn.nextSibling);
                } else {
                    // 兜底：遍历倒计时页面所有按钮容器
                    const containers = page.querySelectorAll('div');
                    for (const c of containers) {
                        if (c.querySelector('#btnGiftCabinet') || c.querySelector('#btnBdaySettings') || c.querySelector('#btnFortune')) {
                            const btn = document.createElement('button');
                            btn.className = 'bday-btn bday-btn-icon';
                            btn.id = 'btnCharBirthday';
                            btn.innerHTML = '<span class="bday-btn-emoji">🎂</span><span>角色生日</span>';
                            btn.onclick = () => this.openCharacterBirthdayList();
                            c.appendChild(btn);
                            break;
                        }
                    }
                }
            }
        }

    }


    // ========== 倒计时 (41-55) ==========


    updateFlip(topId, bottomId, value) {
        const str = String(value).padStart(2, '0');
        const topEl = document.getElementById(topId);
        const bottomEl = document.getElementById(bottomId);
        if (topEl) topEl.innerText = str;
        if (bottomEl) bottomEl.innerText = str;
    }

    // ========== 倒计时信息卡 (45-47) ==========
    // ========== 倒计时信息卡 ==========
    updateCountdownInfo(bday) {
        const month = bday.getMonth();
        const day = bday.getDate();

// ... 上一行是 const day = bday.getDate();
        const year = bday.getFullYear();

        // 修复：精准的星座边界判断逻辑
        const zodiacSigns = ['♑摩羯座', '♒水瓶座', '♓双鱼座', '♈白羊座', '♉金牛座', '♊双子座', '♋巨蟹座', '♌狮子座', '♍处女座', '♎天秤座', '♏天蝎座', '♐射手座'];
        const zodiacCutoffs = [20, 19, 21, 20, 21, 22, 23, 23, 23, 24, 23, 22];
        let zodiacIdx;
        if (day < zodiacCutoffs[month]) {
            zodiacIdx = month;
        } else {
            zodiacIdx = (month + 1) % 12;
        }
        const zStr = zodiacSigns[zodiacIdx];
        let zodiac = { icon: zStr.substring(0, 1), name: zStr.substring(1) };

        const zodiacIcon = document.getElementById('bdayZodiacIcon');
// ... 下一行是 const zodiacText = document.getElementById('bdayZodiacText');

        

        const zodiacText = document.getElementById('bdayZodiacText');
        if (zodiacIcon) zodiacIcon.innerText = zodiac.icon;
        if (zodiacText) zodiacText.innerText = zodiac.name;

        // 生肖
        const animals = ['🐀鼠', '🐂牛', '🐅虎', '🐇兔', '🐉龙', '🐍蛇', '🐴马', '🐑羊', '🐒猴', '🐔鸡', '🐶狗', '🐷猪'];
        const animalIdx = (year - 4) % 12;
        const animalIcon = document.getElementById('bdayAnimalIcon');
        const animalText = document.getElementById('bdayAnimalText');
        if (animalIcon) animalIcon.innerText = animals[Math.abs(animalIdx)].substring(0, 2);
        if (animalText) animalText.innerText = animals[Math.abs(animalIdx)].substring(2);

        // 幸运数字与颜色
        const luckyNum = ((month + 1 + day) % 9) + 1;
        const luckyText = document.getElementById('bdayLuckyText');
        if (luckyText) luckyText.innerText = `幸运数字 ${luckyNum}`;

        const luckyColors = ['粉色', '紫色', '薄荷绿', '柠檬黄', '天蓝色', '珊瑚色', '薰衣草', '蜜桃色', '奶油白'];
        const luckyColor = document.getElementById('bdayLuckyColor');
        if (luckyColor) luckyColor.innerText = `幸运色 ${luckyColors[luckyNum - 1]}`;
    }


    // ========== 每日鼓励语 (44) ==========
    updateDailyQuote() {
        const today = new Date();
        const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
        const quote = this.dailyQuotes[dayOfYear % this.dailyQuotes.length];
        const el = document.getElementById('bdayQuoteText');
        if (el) el.innerText = quote;
    }

    // ========== 每日惊喜 (48) ==========


    showToast(msg) {
        const toast = document.createElement('div');
        toast.style.cssText = `position:fixed;top:80px;left:50%;transform:translateX(-50%);background:var(--bday-glass);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1.5px solid var(--bday-glass-border);border-radius:20px;padding:12px 20px;font-size:14px;color:var(--bday-text);font-family:var(--bday-font);z-index:1000;box-shadow:0 4px 20px var(--bday-shadow-pink);white-space:nowrap;animation:bdayToastIn 0.3s ease;`;
        toast.innerText = msg;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // ========== 徽章系统 (105) ==========
    awardBadge(id, name, icon) {
        this.store.update(d => {
            if (!d.badges.find(b => b.id === id)) {
                d.badges.push({ id, name, icon, time: Date.now() });
            }
        });
    }

    // ========== 派对初始化 ==========
    initParty() {
        const settings = this.store.get().settings;

        // 同步特效按钮状态（但不自动启动特效让用户先看信件）
        document.querySelectorAll('.bday-effect-toggle').forEach(btn => {
            const effect = btn.dataset.effect;
            if (settings[effect]) {
                btn.classList.add('active');
            }
        });

        // 不自动播放生日歌等用户点击"开始派对"后再播放

        // 生成信件
        this.generateLetter();
    }


    // ========== AI 信件 ==========
    async generateLetter() {
        // 防重入：如果已经在生成先中止前一次
        if (this._letterGenerating) {
            if (this._letterAbort) this._letterAbort.aborted = true;
        }
        this._letterGenerating = true;
        const abortToken = { aborted: false };
        this._letterAbort = abortToken;

        const letterContent = document.getElementById('birthdayLetter');
        const letterSection = document.getElementById('letterSection');

        let friends = [];
        try {
            const qqData = await window.getLatestQQData();
            friends = qqData.friends || [];
        } catch (e) { }

        if (abortToken.aborted) return;

        if (friends.length === 0) {
            letterContent.innerText = '（通讯录暂无好友快去添加角色来收信吧！）';
            letterSection.style.display = 'flex';
            this._letterGenerating = false;
            return;
        }

        const bestFriend = friends.find(f => f.pinned) || friends[0];

        const globalContext = window.MemoryManager ? window.MemoryManager.getGlobalContext() : { recentChats: [] };
        const memoryPrompt = globalContext.recentChats.length > 0 ? `\n[你们最近的回忆]:\n${globalContext.recentChats.join('\n')}\n` : '';

        const prompt = `你扮演 ${bestFriend.name}。
人设: ${bestFriend.persona}

${memoryPrompt}

【任务】
今天是用户的生日。请给用户写一封【感人的生日手写信】。
要求：
1. 语气真诚、温暖完全符合你的人设。
2. 提到你们由于最近经历产生的情感羁绊。
3. 不需要太长，300字左右。
4. 就像你亲手递给TA的一样。`;

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');

        if (apiConfig.chatApiKey) {
            try {
                letterContent.innerHTML = '<i class="fas fa-pen-fancy fa-spin"></i> 正在书写中...';
                letterSection.style.display = 'flex';

                const letter = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);

                // 检查是否已被中止
                if (abortToken.aborted) return;

                letterContent.innerHTML = '';
                letterSection.style.display = 'flex';
                // 逐字打字 + Markdown 渲染
                for (let i = 0; i < letter.length; i++) {
                    if (abortToken && abortToken.aborted) return;
                    letterContent.innerHTML = this.simpleMarkdown(letter.substring(0, i + 1));
                    await new Promise(r => setTimeout(r, 50));
                }


            } catch (e) {
                console.error(e);
                if (!abortToken.aborted) {
                    letterContent.innerText = '生日快乐！(AI 连接失败但我依然祝福你)';
                }
            }
        } else {
            letterContent.innerText = '生日快乐！\n(配置 API Key 后，你的好友会亲自为你写信哦)';
            letterSection.style.display = 'flex';
        }

        this._letterGenerating = false;
    }


    async typeWriter(el, text, speed = 50, abortToken = null) {
        for (let i = 0; i < text.length; i++) {
            if (abortToken && abortToken.aborted) return;
            el.innerText += text[i];
            await new Promise(r => setTimeout(r, speed));
        }
    }
    // ========== 简易 Markdown → HTML ==========
    simpleMarkdown(text) {
        return text
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
    }


    // ========== 开始派对（进入蛋糕阶段） ==========
    startParty() {
        document.getElementById('letterSection').style.display = 'none';
        document.getElementById('cakeSection').style.display = 'flex';

        // 此时用户已有手势交互可以安全启动音频和特效
        const settings = this.store.get().settings;
        this.audio.playSong(settings.bgmTrack || 'default');
        this.audio.playSfx('cheer');

        // 根据设置启动特效
        document.querySelectorAll('.bday-effect-toggle').forEach(btn => {
            const effect = btn.dataset.effect;
            if (settings[effect]) {
                this.effects.toggle(effect, true);
            }
        });
    }


    // ========== 蛋糕定制 (16-30) ==========
    initCakeOptions() {
        // 层数按钮
        document.querySelectorAll('#cakeLayerBtns .bday-opt-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('#cakeLayerBtns .bday-opt-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.cakeConfig.layers = parseInt(btn.dataset.layers);
            };
        });

        // 口味按钮
        document.querySelectorAll('#cakeFlavorBtns .bday-opt-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('#cakeFlavorBtns .bday-opt-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.cakeConfig.flavor = btn.dataset.flavor;
                this.cakeConfig.color = btn.dataset.color;
            };
        });
    }

    confirmCake() {
        const textInput = document.getElementById('cakeTextInput');
        if (textInput && textInput.value) this.cakeConfig.text = textInput.value;

        // 计算蜡烛数量=年龄 (20)
        const bdayStr = localStorage.getItem('birthday_date');
        if (bdayStr) {
            const bdayYear = new Date(bdayStr).getFullYear();
            const age = new Date().getFullYear() - bdayYear;
            this.candleCount = Math.min(Math.max(age, 1), 20); // 最多20根
        } else {
            this.candleCount = 5;
        }

        document.getElementById('bdayCakeCustomizer').style.display = 'none';
        document.getElementById('bdayCakeArena').style.display = 'flex';

        this.buildCake();
    }

    buildCake() {
        const stage = document.getElementById('bdayCakeStage');
        stage.innerHTML = '';

        const { layers, color, text } = this.cakeConfig;
        const layerSizes = [
            { w: 100, h: 50 },
            { w: 85, h: 45 },
            { w: 70, h: 40 },
            { w: 58, h: 35 },
            { w: 46, h: 30 }
        ];

        // 构建蛋糕层
        for (let i = layers - 1; i >= 0; i--) {
            const layer = document.createElement('div');
            layer.className = `bday-cake-layer bday-cake-layer-${i + 1}`;
            const lighterColor = this.lightenColor(color, 20 + i * 10);
            layer.style.background = `linear-gradient(180deg, ${lighterColor} 0%, ${color} 100%)`;
            layer.style.width = layerSizes[i].w + '%';
            layer.style.height = layerSizes[i].h + 'px';
            layer.style.boxShadow = `0 4px 8px rgba(0,0,0,0.1), inset 0 -3px 0 rgba(0,0,0,0.05)`;

            // 奶油纹理
            const cream = document.createElement('div');
            cream.style.cssText = `position:absolute;top:-4px;left:0;width:100%;height:8px;background:rgba(255,255,255,0.6);border-radius:0 0 50% 50%;`;
            layer.appendChild(cream);

            // 点击蛋糕添加装饰 (19)
            layer.onclick = (e) => this.addDecoration(e, layer);

            stage.appendChild(layer);
        }

        // 蛋糕盘
        const plate = document.createElement('div');
        plate.className = 'bday-cake-plate';
        stage.appendChild(plate);

        // 蛋糕文字 (18)
        if (text) {
            const textEl = document.createElement('div');
            textEl.className = 'bday-cake-text-display';
            textEl.innerText = text;
            textEl.style.bottom = '60px';
            textEl.style.left = '50%';
            textEl.style.transform = 'translateX(-50%)';
            stage.appendChild(textEl);
        }

        // 放置蜡烛 (20, 22)
        this.placeCandlesOnCake(stage);

        document.getElementById('bdayCakeHint').innerText = '点击蛋糕添加装饰 / 点击蜡烛点燃它们';
    }

    placeCandlesOnCake(stage) {
        const topLayer = stage.querySelector('.bday-cake-layer:first-child');
        if (!topLayer) return;

        this.candlesLit = 0;
        const count = this.candleCount;
        const stageWidth = 260;
        const layerWidth = stageWidth * (parseFloat(topLayer.style.width) / 100);
        const spacing = layerWidth / (count + 1);

        for (let i = 0; i < count; i++) {
            const candle = document.createElement('div');
            candle.className = 'bday-candle-item';
            candle.style.left = ((stageWidth - layerWidth) / 2 + spacing * (i + 1) - 3) + 'px';
            candle.style.bottom = (parseFloat(topLayer.style.height) + 14 + 28) + 'px';

            const flame = document.createElement('div');
            flame.className = 'bday-candle-flame';
            candle.appendChild(flame);

            const body = document.createElement('div');
            body.className = 'bday-candle-body';
            // 随机蜡烛颜色
            const candleColors = ['#FFD93D,#FF6B6B', '#FF8FAB,#C9A7EB', '#98D8C8,#6BCFCF', '#FFB347,#FF6B6B'];
            const cc = candleColors[Math.floor(Math.random() * candleColors.length)];
            body.style.background = `linear-gradient(180deg, ${cc.split(',')[0]} 0%, ${cc.split(',')[1]} 100%)`;
            candle.appendChild(body);

            candle.onclick = (e) => {
                e.stopPropagation();
                if (!flame.classList.contains('lit')) {
                    flame.classList.add('lit');
                    this.candlesLit++;
                    this.audio.playSfx('pop');
                    if (this.candlesLit >= count) {
                        this.allCandlesLit();
                    }
                }
            };

            stage.appendChild(candle);
        }
    }

    allCandlesLit() {
        document.getElementById('bdayCakeHint').innerText = '所有蜡烛都点燃了！';
        document.getElementById('bdayCandlePhase').style.display = 'block';
        document.getElementById('bdayBlowBtn').style.display = 'inline-flex';
        document.getElementById('bdayMicBlowBtn').style.display = 'inline-flex';
    }

    // ========== 装饰蛋糕 (19) ==========
    addDecoration(e, layer) {
        const rect = layer.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const decoEmojis = {
            cream: ['🍦', '🧁', '💮', '🌼'],
            fruit: ['🍓', '🍒', '🫐', '🍇', '🥝', '🍊'],
            sprinkle: ['✨', '⭐', '💎', '🌟'],
            flag: ['🚩', '🏳️', '🎌', '🏴'],
            candle: ['🕯️']
        };

        const options = decoEmojis[this.decoMode] || decoEmojis.cream;
        const emoji = options[Math.floor(Math.random() * options.length)];

        const item = document.createElement('div');
        item.className = 'bday-deco-item';
        item.innerText = emoji;
        item.style.left = (x - 8) + 'px';
        item.style.top = (y - 8) + 'px';

        // 拖拽
        let dragging = false;
        let offsetX, offsetY;
        item.onmousedown = item.ontouchstart = (ev) => {
            ev.stopPropagation();
            dragging = true;
            const touch = ev.touches ? ev.touches[0] : ev;
            const itemRect = item.getBoundingClientRect();
            offsetX = touch.clientX - itemRect.left;
            offsetY = touch.clientY - itemRect.top;
        };
        const onMove = (ev) => {
            if (!dragging) return;
            const touch = ev.touches ? ev.touches[0] : ev;
            const parentRect = layer.getBoundingClientRect();
            item.style.left = (touch.clientX - parentRect.left - offsetX) + 'px';
            item.style.top = (touch.clientY - parentRect.top - offsetY) + 'px';
        };
        const onUp = () => { dragging = false; };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
        document.addEventListener('touchmove', onMove);
        document.addEventListener('touchend', onUp);

        layer.appendChild(item);
        this.decoItems.push({ emoji, x, y });
        this.audio.playSfx('pop');
    }

    // ========== 吹蜡烛 (21, 23) ==========
    blowCandles() {
        this.audio.playSfx('blow');
        const flames = document.querySelectorAll('.bday-candle-flame.lit');
        let i = 0;
        const interval = setInterval(() => {
            if (i >= flames.length) {
                clearInterval(interval);
                setTimeout(() => this.showWishModal(), 500);
                return;
            }
            flames[i].classList.remove('lit');
            flames[i].style.opacity = '0';
            i++;
        }, 100);
    }

    // 麦克风吹蜡烛 (21)
    async micBlowCandles() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            const dataArray = new Uint8Array(analyser.frequencyBinCount);

            document.getElementById('bdayCandleHint').innerText = '对着麦克风吹气...';

            let blownCount = 0;
            const flames = document.querySelectorAll('.bday-candle-flame.lit');

            const check = () => {
                analyser.getByteFrequencyData(dataArray);
                const avg = dataArray.reduce((a, b) => a + b) / dataArray.length;
                if (avg > 40 && blownCount < flames.length) {
                    flames[blownCount].classList.remove('lit');
                    flames[blownCount].style.opacity = '0';
                    blownCount++;
                    this.audio.playSfx('blow');
                }
                if (blownCount >= flames.length) {
                    stream.getTracks().forEach(t => t.stop());
                    audioCtx.close();
                    setTimeout(() => this.showWishModal(), 500);
                    return;
                }
                requestAnimationFrame(check);
            };
            check();
        } catch (e) {
            console.error('麦克风权限被拒绝', e);
            this.blowCandles();
        }
    }

    // ========== 许愿 (23) ==========
    showWishModal() {
        document.getElementById('bdayWishModal').style.display = 'flex';
    }

    confirmWish() {
        const input = document.getElementById('bdayWishInput');
        const content = input.value.trim();
        if (content) {
            this.store.update(d => {
                d.wishes.unshift({
                    id: Date.now(),
                    content,
                    time: Date.now(),
                    status: 'pending',
                    category: 'general'
                });
            });
        }
        document.getElementById('bdayWishModal').style.display = 'none';
        this.audio.playSfx('coin');
        this.effects.burstConfetti(40);

        // 进入切蛋糕阶段 (24)
        this.startCutCake();
    }

    // ========== 切蛋糕 (24, 25) ==========
    startCutCake() {
        document.getElementById('bdayCandlePhase').style.display = 'none';
        document.getElementById('bdayCutPhase').style.display = 'block';
        document.getElementById('bdayCakeHint').innerText = '在蛋糕上滑动来切割！';

        const cutArea = document.getElementById('bdayCutArea');
        const cutLine = document.getElementById('bdayCutLine');
        let cutting = false;
        let cutCount = 0;

        // 把蛋糕画到切割区
        cutArea.style.background = `linear-gradient(180deg, ${this.lightenColor(this.cakeConfig.color, 20)} 0%, ${this.cakeConfig.color} 100%)`;

        const onCutMove = (e) => {
            if (!cutting) return;
            const rect = cutArea.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const x = clientX - rect.left;
            cutLine.style.left = x + 'px';
        };

        const onCutEnd = () => {
            if (!cutting) return;
            cutting = false;
            cutCount++;
            this.audio.playSfx('scratch');

            // 留下切痕
            const mark = document.createElement('div');
            mark.style.cssText = `position:absolute;width:2px;height:100%;background:rgba(255,255,255,0.5);left:${cutLine.style.left};top:0;`;
            cutArea.appendChild(mark);

            if (cutCount >= 3) {
                setTimeout(() => this.showCakePhoto(), 500);
            }
        };

        cutArea.addEventListener('mousedown', () => cutting = true);
        cutArea.addEventListener('touchstart', () => cutting = true);
        cutArea.addEventListener('mousemove', onCutMove);
        cutArea.addEventListener('touchmove', (e) => { e.preventDefault(); onCutMove(e); }, { passive: false });
        document.addEventListener('mouseup', onCutEnd);
        document.addEventListener('touchend', onCutEnd);
    }

    // ========== 蛋糕拍照 (29, 30) ==========
    showCakePhoto() {
        document.getElementById('bdayCutPhase').style.display = 'none';
        document.getElementById('bdayCakePhoto').style.display = 'flex';
        document.getElementById('bdayCakeHint').style.display = 'none';
        document.getElementById('bdayDecoToolbar').style.display = 'none';

        const canvas = document.getElementById('bdayCakeCanvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 300, 400);

        // 画背景
        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, '#2d1b4e');
        gradient.addColorStop(1, '#1a0a2e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 300, 400);

        // 画蛋糕
        const { layers, color, text } = this.cakeConfig;
        let y = 320;
        for (let i = 0; i < layers; i++) {
            const w = 200 - i * 30;
            const h = 40 - i * 4;
            const x = (300 - w) / 2;
            y -= h;
            ctx.fillStyle = color;
            ctx.roundRect(x, y, w, h, 6);
            ctx.fill();
            // 奶油
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.beginPath();
            ctx.ellipse(150, y, w / 2, 4, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // 蜡烛
        for (let i = 0; i < Math.min(this.candleCount, 8); i++) {
            const cx = 100 + i * 15;
            const cy = y - 20;
            ctx.fillStyle = '#FFD93D';
            ctx.fillRect(cx - 2, cy, 4, 20);
            // 火焰
            ctx.fillStyle = '#FF6B6B';
            ctx.beginPath();
            ctx.arc(cx, cy - 3, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        // 文字
        if (text) {
            ctx.fillStyle = '#fff';
            ctx.font = '14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(text, 150, y + 25);
        }

        // 日期
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '12px sans-serif';
        ctx.fillText(new Date().toLocaleDateString(), 150, 380);

        // 保存到相册
        this.store.update(d => {
            d.cakeAlbum.unshift({
                id: Date.now(),
                config: { ...this.cakeConfig },
                decos: [...this.decoItems],
                dataUrl: canvas.toDataURL('image/png'),
                time: Date.now()
            });
        });
    }

    saveCakePhoto() {
        const canvas = document.getElementById('bdayCakeCanvas');
        const link = document.createElement('a');
        link.download = `birthday-cake-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        this.showToast('蛋糕照片已保存 📸');
    }

    continueFromCake() {
        document.getElementById('cakeSection').style.display = 'none';
        document.getElementById('friendSelectSection').style.display = 'flex';
        this.renderFriendSelector();
    }

    skipCake() {
        document.getElementById('cakeSection').style.display = 'none';
        document.getElementById('friendSelectSection').style.display = 'flex';
        this.renderFriendSelector();
    }

    // ========== 好友选择 ==========
    async renderFriendSelector() {
        const list = document.getElementById('friendSelector');
        list.innerHTML = '<div style="grid-column:1/-1;padding:20px;text-align:center;color:rgba(255,255,255,0.5);"><i class="fas fa-spinner fa-spin"></i> 加载好友中...</div>';

        let friends = [];
        try {
            const data = await window.getLatestQQData();
            friends = data.friends || [];
        } catch (e) { }

        list.innerHTML = '';

        if (friends.length === 0) {
            list.innerHTML = '<div style="grid-column:1/-1;padding:20px;text-align:center;color:rgba(255,255,255,0.5);">QQ通讯录暂无好友<br>请先去QQ添加角色</div>';
            return;
        }

        for (const f of friends) {
            const div = document.createElement('div');
            div.className = 'select-item';

            let avatarUrl = f.avatar;
            if (avatarUrl && avatarUrl.startsWith('img_')) {
                try { avatarUrl = await window.db.getImage(avatarUrl); } catch (e) { }
            }
            if (!avatarUrl) avatarUrl = window.Utils ? window.Utils.generateDefaultAvatar(f.name) : '';

            div.innerHTML = `<div class="select-avatar" style="background-image:url('${avatarUrl}')"></div><span>${f.name}</span>`;
            div.onclick = () => {
                div.classList.toggle('selected');
            };
            div.dataset.id = f.id;
            list.appendChild(div);
        }
    }

    // ========== 开始庆祝 ==========
    async startCelebration() {
        // 防止重复调用
        if (this._celebrationRunning) return;
        this._celebrationRunning = true;

        const selectedEls = document.querySelectorAll('#friendSelector .select-item.selected');
        const selectedIds = Array.from(selectedEls).map(el => el.dataset.id);

        if (selectedIds.length === 0) { this._celebrationRunning = false; return alert('请至少选择一个好友'); }

        this.selectedFriendIds = selectedIds;

        document.getElementById('friendSelectSection').style.display = 'none';
        document.getElementById('dialogueSection').style.display = 'flex';
        let userName = '你';
        try {
            const qqDataForName = await window.getLatestQQData();
            if (qqDataForName.user && qqDataForName.user.name) userName = qqDataForName.user.name;
        } catch (e) { }

        const dialogueBox = document.getElementById('birthdayDialogue');
        dialogueBox.innerHTML = '<div style="padding:20px;text-align:center;color:rgba(255,255,255,0.6);"><i class="fas fa-magic fa-spin"></i> 正在策划派对对话...</div>';


        let friends = [];
        try {
            const qqData = await window.getLatestQQData();
            friends = qqData.friends.filter(f => selectedIds.includes(f.id));
        } catch (e) { }

        const globalContext = window.MemoryManager ? window.MemoryManager.getGlobalContext() : { recentChats: [] };
        const memoryPrompt = globalContext.recentChats.length > 0 ? `\n[最近发生的事]:\n${globalContext.recentChats.join('\n')}\n请根据这些近期聊天内容生成相关的庆祝对话。\n` : '';

        const roles = friends.map(f => `${f.name} (人设:${f.persona ? f.persona.substring(0, 100) : '未知'}...)`).join('\n');

        // 好友互动增强 (56-75)
        const prompt = `今天是【${userName}】的生日。

参与角色:
${roles}

${memoryPrompt}

【任务】
请生成一段这些角色聚在一起为用户庆祝生日的【群口相声/剧本对话】。
场景：生日派对现场蛋糕刚刚推出来。
要求：
1. 每个角色必须符合自己的人设（比如傲娇的依然傲娇温柔的继续温柔）。
2. 如果角色之间有性格冲突（如修罗场）可以体现出来互相吃醋。
3. 包含动作描写格式参考剧本。
4. 包含以下环节（自然穿插不要标序号）：
   - 好友排队送祝福
   - 好友之间互相吐槽的搞笑环节
   - 好友给你戴生日帽的互动
   - 好友抢着喂你吃蛋糕
   - 好友弹幕祝福满屏飘字描写
   - 如果有多个异性角色要有修罗场争风吃醋桥段
   - 好友醉酒真心话环节
5. 结尾要大家一起祝贺合影。
6. 为每个角色生成一个专属生日称号如【最佳损友】【最暖闺蜜】等。
7. 800字左右。
8. 不要输出任何编号或序号像小说一样自然叙述。`;


        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');


        if (apiConfig.chatApiKey) {
            try {
                const dialogue = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);
                // 检查 dialogueBox 是否还在 DOM 中（用户可能已经离开）
                if (!dialogueBox.parentNode) { this._celebrationRunning = false; return; }
                dialogueBox.innerHTML = '';
                const tempDiv = document.createElement('div');
                dialogueBox.appendChild(tempDiv);
                // 逐字打字但最终用 HTML 渲染
                for (let i = 0; i < dialogue.length; i++) {
                    if (!tempDiv.parentNode) { this._celebrationRunning = false; return; } // 元素被移除则停止
                    tempDiv.innerHTML = this.simpleMarkdown(dialogue.substring(0, i + 1));
                    await new Promise(r => setTimeout(r, 30));
                }
                if (!dialogueBox.parentNode) { this._celebrationRunning = false; return; }
                this.audio.playSfx('cheer');

                // 防止重复添加按钮
                if (dialogueBox.parentElement.querySelector('.char-continue-btn')) {
                    this._celebrationRunning = false;
                    return;
                }

                // 显示"继续"按钮用户点击后才进入拆礼物
                const continueBtn = document.createElement('button');

                continueBtn.className = 'bday-btn bday-btn-primary char-continue-btn';

                continueBtn.style.cssText = 'margin-top:20px;width:100%;';
                continueBtn.innerHTML = '🎁 继续拆礼物 →';
                continueBtn.onclick = () => {
                    continueBtn.remove();
                    this._celebrationRunning = false;
                    this.startGiftUnwrap();
                };
                dialogueBox.parentElement.appendChild(continueBtn);



                // 好友签名墙数据 (63)
                this.store.update(d => {
                    friends.forEach(f => {
                        if (!d.friendSignatures.find(s => s.friendId === f.id && s.year === new Date().getFullYear())) {
                            d.friendSignatures.push({
                                friendId: f.id,
                                friendName: f.name,
                                year: new Date().getFullYear(),
                                signature: `祝你生日快乐！—— ${f.name}`,
                                time: Date.now()
                            });
                        }
                    });
                });

                // 好友称号 (69)
                const titles = ['最佳损友', '最暖闺蜜', '灵魂伴侣', '快乐源泉', '守护骑士', '甜蜜天使', '搞笑担当', '可靠后盾'];
                this.store.update(d => {
                    friends.forEach((f, i) => {
                        d.friendTitles[f.id] = titles[i % titles.length];
                    });
                });
                // 注入角色记忆：让所有参与的角色记住这次生日
                if (window.MemoryManager) {
                    const partySummary = `今天是${userName}的生日大家一起为${userName}举办了生日派对。参加的角色有：${friends.map(f => f.name).join('、')}。大家唱了生日歌、吹了蜡烛、互送祝福度过了非常温馨快乐的一天。`;
                    friends.forEach(f => {
                        window.MemoryManager.addMemory(f.id, {
                            type: 'birthday_party',
                            summary: partySummary,
                            timestamp: Date.now(),
                            importance: 'high'
                        });
                    });
                }

            } catch (e) {
                if (!dialogueBox.parentNode) { this._celebrationRunning = false; return; }
                // 如果已经有按钮了说明 try 块已成功不要覆盖
                if (dialogueBox.parentElement.querySelector('.char-continue-btn')) {
                    this._celebrationRunning = false;
                    return;
                }
                dialogueBox.innerText = '生成失败请检查网络或 Key。';
                // 同样需要手动按钮才继续
                const continueBtn2 = document.createElement('button');
                continueBtn2.className = 'bday-btn bday-btn-primary char-continue-btn';

                continueBtn2.style.cssText = 'margin-top:20px;width:100%;';
                continueBtn2.innerHTML = '🎁 继续拆礼物 →';
                continueBtn2.onclick = () => {
                    continueBtn2.remove();
                    this._celebrationRunning = false;
                    this.startGiftUnwrap();
                };
                dialogueBox.parentElement.appendChild(continueBtn2);
            }

        } else {
            dialogueBox.innerText = '请在设置中配置 API Key 以体验 AI 剧情。';
            const continueBtn3 = document.createElement('button');
            continueBtn3.className = 'bday-btn bday-btn-primary char-continue-btn';

            continueBtn3.style.cssText = 'margin-top:20px;width:100%;';
            continueBtn3.innerHTML = '🎁 继续拆礼物 →';
            continueBtn3.onclick = () => {
                continueBtn3.remove();
                this._celebrationRunning = false;
                this.startGiftUnwrap();
            };
            dialogueBox.parentElement.appendChild(continueBtn3);
        }


    }


    // ========== 礼物拆开 (76-90) ==========
    startGiftUnwrap() {
                // 防止重复调用
        if (this._giftUnwrapping) return;
        this._giftUnwrapping = true;

        document.getElementById('dialogueSection').style.display = 'none';
        document.getElementById('bdayGiftUnwrap').style.display = 'flex';
        this.giftUnwrapPhase = 0;

        const wrapper = document.getElementById('bdayGiftWrapper');
        const innerBox = document.getElementById('bdayGiftInnerBox');
        const reveal = document.getElementById('bdayGiftReveal');
        const hint = document.getElementById('bdayGiftHint');
        const paper = document.getElementById('bdayGiftPaper');

        wrapper.style.display = 'block';
        innerBox.style.display = 'none';
        reveal.style.display = 'none';
        paper.style.animation = 'bdayGiftShake 1.5s ease-in-out infinite';
        hint.innerText = '点击撕开包装纸';

        let tearClicks = 0;

        wrapper.onclick = () => {
            if (this.giftUnwrapPhase === 0) {
                tearClicks++;
                this.audio.playSfx('unwrap');

                // 撕裂效果
                const tearMark = document.createElement('div');
                tearMark.style.cssText = `position:absolute;width:${10+Math.random()*30}px;height:${10+Math.random()*30}px;background:rgba(255,255,255,0.3);border-radius:50%;left:${Math.random()*80}%;top:${Math.random()*80}%;pointer-events:none;`;
                paper.appendChild(tearMark);

                if (tearClicks >= 5) {
                    // 包装纸全撕开
                    paper.style.animation = 'none';
                    wrapper.style.transition = 'all 0.5s';
                    wrapper.style.transform = 'scale(0)';
                    wrapper.style.opacity = '0';
                    setTimeout(() => {
                        wrapper.style.display = 'none';
                        innerBox.style.display = 'block';
                        this.giftUnwrapPhase = 1;
                        hint.innerText = '点击打开盒盖';
                    }, 500);
                }
            }
        };

        // 盒盖
        const lid = document.getElementById('bdayGiftLid');
        if (lid) {
            lid.onclick = () => {
                if (this.giftUnwrapPhase === 1) {
                    this.giftUnwrapPhase = 2;
                    lid.style.transform = 'translateY(-60px) rotate(-30deg)';
                    lid.style.opacity = '0';
                    this.audio.playSfx('pop');
                    setTimeout(() => this.revealGift(), 600);
                }
            };
        }
    }

    async revealGift() {
        const innerBox = document.getElementById('bdayGiftInnerBox');
        const reveal = document.getElementById('bdayGiftReveal');
        const hint = document.getElementById('bdayGiftHint');

        innerBox.style.display = 'none';
        reveal.style.display = 'flex';
        hint.style.display = 'none';
        this.giftUnwrapPhase = 3;

        this.effects.burstConfetti(80);
        this.audio.playSfx('cheer');

        // 生成礼物内容
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        let giftDesc = '装满了心意的神秘礼物！';
        let senderName = '神秘人';
        let giftCard = '生日快乐！';
        let giftEmoji = '🎁';

        const giftEmojis = ['🎁', '💎', '🧸', '👑', '🌹', '📿', '🎭', '🏆', '🔮', '📱', '🎸', '🎨'];
        giftEmoji = giftEmojis[Math.floor(Math.random() * giftEmojis.length)];

        // 稀有度 (76)
        const rarityRoll = Math.random();
        let rarity = 'common';
        let rarityName = '普通';
        if (rarityRoll > 0.95) { rarity = 'legendary'; rarityName = '传说'; }
        else if (rarityRoll > 0.85) { rarity = 'epic'; rarityName = '史诗'; }
        else if (rarityRoll > 0.65) { rarity = 'rare'; rarityName = '稀有'; }

        if (apiConfig.chatApiKey && this.selectedFriendIds.length > 0) {
            try {
                let friends = [];
                try {
                    const qqData = await window.getLatestQQData();
                    friends = qqData.friends.filter(f => this.selectedFriendIds.includes(f.id));
                } catch (e) { }

                if (friends.length > 0) {
                    senderName = friends.map(f => f.name).join('、');
                    const senders = friends.map(f => `${f.name}(${f.persona ? f.persona.substring(0, 30) : '未知'})`).join('、');

                    const prompt = `送礼人是: ${senders}。
礼物稀有度: ${rarityName}
请根据送礼人的人设和礼物稀有度生成一份他们会合伙送给用户的【生日礼物】。
稀有度越高礼物越珍贵独特。
回复格式（严格按照）：
礼物名称：XXX
礼物描述：XXX（50字内）
礼品卡寄语：XXX（30字内）
礼物图标建议：（一个emoji）`;

                    const result = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);
                    giftDesc = result;

                    // 尝试解析
                    const lines = result.split('\n').filter(l => l.trim());
                    const descLine = lines.find(l => l.includes('描述'));
                    const cardLine = lines.find(l => l.includes('寄语'));
                    const iconLine = lines.find(l => l.includes('图标'));

                    if (descLine) giftDesc = descLine.replace(/.*[：:]/, '').trim();
                    if (cardLine) giftCard = cardLine.replace(/.*[：:]/, '').trim();
                    if (iconLine) {
                        const emojiMatch = iconLine.match(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u);
                        if (emojiMatch) giftEmoji = emojiMatch[0];
                    }
                }
            } catch (e) {
                console.error(e);
            }
        }

        // 显示
        document.getElementById('bdayGiftItem').innerText = giftEmoji;
        document.getElementById('bdayGiftDesc').innerText = giftDesc;
        document.getElementById('bdayGiftSender').innerText = `来自: ${senderName}`;
        const rarityEl = document.getElementById('bdayGiftRarity');
        rarityEl.innerText = rarityName;
        rarityEl.dataset.rarity = rarity;
        document.getElementById('bdayGiftCard').innerText = `"${giftCard}"`;

        // 保存礼物
        this.store.update(d => {
            const gift = {
                id: Date.now(),
                name: giftEmoji,
                desc: giftDesc,
                sender: senderName,
                time: Date.now(),
                rarity,
                card: giftCard,
                emoji: giftEmoji
            };
            d.gifts.unshift(gift);

            // 礼物图鉴 (83)
            if (!d.giftCollection[giftEmoji]) {
                d.giftCollection[giftEmoji] = { count: 0, firstTime: Date.now() };
            }
            d.giftCollection[giftEmoji].count++;
        });

        // 徽章
        this.awardBadge('first_gift', '收到第一份礼物', '🎁');
        if (rarity === 'legendary') this.awardBadge('legendary_gift', '传说级礼物', '💎');

        // 添加"完成"按钮让用户可以返回
        const doneBtn = document.createElement('button');
        doneBtn.className = 'bday-btn bday-btn-primary';
        doneBtn.style.cssText = 'margin-top:20px;width:80%;';
        doneBtn.innerHTML = '🎉 太棒了！返回';
        doneBtn.onclick = () => {
            document.getElementById('bdayGiftUnwrap').style.display = 'none';
                        this._giftUnwrapping = false;
            this._celebrationRunning = false;

            document.getElementById('giftSection').style.display = 'none';
            document.getElementById('dialogueSection').style.display = 'none';
            document.getElementById('friendSelectSection').style.display = 'none';
            document.getElementById('cakeSection').style.display = 'none';
            document.getElementById('letterSection').style.display = 'none';
            this.effects.stopAll();
            this.showPage('birthdayCountdown');
            this.checkBirthday();
        };
        reveal.appendChild(doneBtn);

    }


// 📍 修复：礼物柜显示 (解决 undefined 问题 + 传递完整数据)
openGiftCabinet() {
    
    const data = this.store.get();
        if (!data.gifts) data.gifts = [];
    if (!data.giftCollection) data.giftCollection = {};
    if (!data.giftRatings) data.giftRatings = {};

    let giftsHtml = '';

    if (data.gifts.length === 0) {
        giftsHtml = '<div style="text-align:center;padding:40px;color:var(--bday-text-light);font-family:var(--bday-font);">暂无礼物 🎁</div>';
    } else {
        // 按稀有度分组
        const groups = { legendary: [], epic: [], rare: [], common: [] };
        data.gifts.forEach(g => {
            const r = g.rarity || 'common';
            if (!groups[r]) groups[r] = [];
            groups[r].push(g);
        });

        const rarityNames = { legendary: '🌟 传说', epic: '💜 史诗', rare: '💙 稀有', common: '⬜ 普通' };
        const rarityColors = { legendary: '#FFD700', epic: '#BA55D3', rare: '#6495ED', common: '#999' };

        Object.entries(groups).forEach(([rarity, gifts]) => {
            if (gifts.length === 0) return;
            giftsHtml += `<div style="padding:10px 16px;font-size:14px;font-weight:700;color:${rarityColors[rarity]};font-family:var(--bday-font);border-bottom:1px solid var(--bday-pink-light);">${rarityNames[rarity]} (${gifts.length})</div>`;

            gifts.forEach(g => {
                const rating = data.giftRatings[g.id] || 0;
                const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);

                // 🔴 修复1：处理 sender 可能为空的情况（游戏掉落的礼物通常没有 sender）
                const senderDisplay = g.sender ? `${g.sender} 的心意` : '✨ 游戏掉落';

                giftsHtml += `
                    <div style="margin: 10px 16px; background: #fff; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.03); overflow: hidden; border: 1px solid rgba(0,0,0,0.02);">
                        <div style="padding:14px; display:flex; gap:12px; align-items:flex-start;">
                            <div style="font-size:36px; flex-shrink:0; background: #f9f9f9; width: 56px; height: 56px; display:flex; align-items:center; justify-content:center; border-radius: 12px;">${g.emoji || '🎁'}</div>
                            <div style="flex:1;">
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <div style="font-weight:700; color:var(--bday-text); font-size:14px;">${senderDisplay}</div>
                                    <div style="font-size:10px; color:#ccc;">${new Date(g.time).toLocaleDateString()}</div>
                                </div>
                                <div style="color:var(--bday-text-light); margin:4px 0; font-size:13px; line-height:1.4;">${g.desc}</div>
                                ${g.card ? `<div style="background:var(--bday-pink-pale); color:var(--bday-pink-deep); font-size:11px; padding:6px 10px; border-radius:6px; margin-top:6px; font-style:italic;">“${g.card}”</div>` : ''}

                                <div class="gift-card-actions">
                                    <div style="color:var(--bday-yellow-deep); font-size:14px; cursor:pointer; margin-right:auto; align-self:center;" data-gift-id="${g.id}" class="gift-rating">${stars}</div>

                                    <button class="btn-send-gift send-qq-btn" data-gift-json='${JSON.stringify(g).replace(/'/g, "'")}'>
                                        <i class="fas fa-share"></i> 转送
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
        });
    }

    // 礼物图鉴入口
    const collectionCount = Object.keys(data.giftCollection).length;
    giftsHtml += `
        <div style="padding:16px;text-align:center;">
            <button class="bday-btn bday-btn-secondary" id="btnGiftCollection" style="font-size:13px;">📚 礼物图鉴 (${collectionCount}种)</button>
        </div>
    `;

    const modal = this.createSubPage('🎁 礼物柜', giftsHtml);

    // 绑定事件
    modal.querySelectorAll('.gift-rating').forEach(el => {
        el.onclick = () => {
            const giftId = parseInt(el.dataset.giftId);
            const current = data.giftRatings[giftId] || 0;
            const newRating = current >= 5 ? 1 : current + 1;
            this.store.update(d => { d.giftRatings[giftId] = newRating; });

            // 先关闭当前的礼物柜再重新打开，以刷新评级显示避免页面无限叠加
            if(modal) modal.remove();
            this.openGiftCabinet();
        };
    });


    const sendBtns = modal.querySelectorAll('.send-qq-btn');
    sendBtns.forEach(btn => {
        btn.onclick = (e) => {
            const giftData = JSON.parse(btn.dataset.giftJson);
            this.openGiftSendModal(giftData);
        };
    });

    const collBtn = modal.querySelector('#btnGiftCollection');
    if (collBtn) collBtn.onclick = () => this.openGiftCollection();
}

// 📍 修复：发送礼物逻辑 (扣除库存 + 移除自动回复)
async sendGiftToOneQQFriend(gift, friendId) {
    const qqData = await window.getLatestQQData();
    const friend = qqData.friends.find(f => f.id === friendId);

    if (!friend) return window.Utils.showToast('好友不存在');

    if (window.QQApp) {
        // 1. 在 QQ 中生成一条发送消息 (UI美化由QQApp.renderMessages处理)
        window.QQApp.store.update(d => {
            if (!d.messages[friendId]) d.messages[friendId] = [];
            d.messages[friendId].push({
                id: Date.now(),
                senderId: 'user',
                senderName: d.user.name,
                content: `[送出礼物] ${gift.name}`,
                type: 'system_card',
                subType: 'gift_share', // 🔴 确保 subType 正确触发美化渲染
                shareData: {
                    giftName: gift.name,
                    giftEmoji: gift.emoji,
                    giftDesc: gift.desc,
                    giftRarity: gift.rarity
                },
                timestamp: Date.now(),
                status: 'normal'
            });
        });

        // 2. 🔴 修复：从生日APP库存中移除该礼物
        this.store.update(d => {
            d.gifts = d.gifts.filter(g => g.id !== gift.id);
        });

        // 3. 🔴 修复：已移除强制 AI 回复的代码块
        // (之前这里有 handleAIResponseWithContext 调用现在删除了，所以不会自动回复)

        window.Utils.showToast(`已送给 ${friend.name}`);

        // 4. 刷新礼物柜界面
        this.openGiftCabinet();
    }
}

/*
   📍 位置：BirthdayApp 类 -> openGiftCabinet 方法之后
   🛠️ 操作：插入缺失的 openGiftSendModal 方法
   💡 作用：渲染带头像网格的好友选择弹窗
*/
    async openGiftSendModal(gift) {
        const qqData = await window.getLatestQQData();
        const friends = qqData.friends || [];

        if (friends.length === 0) return alert('QQ通讯录里还没有好友哦快去添加吧！');

        // 创建弹窗容器
        const overlay = document.createElement('div');
        overlay.className = 'bday-modal-overlay';

        let gridHtml = '';
        friends.forEach(f => {
            let avatarUrl = f.avatar;
            // 同步检查图片缓存（这里简化处理实际可能有异步闪烁为了UI流畅直接用）
            if (!avatarUrl || avatarUrl.startsWith('img_')) avatarUrl = window.Utils.generateDefaultAvatar(f.name);

            gridHtml += `
                <div class="friend-select-card" data-id="${f.id}" data-name="${f.name}">
                    <div class="friend-select-avatar" id="gift_avatar_${f.id}" style="background-image:url('${avatarUrl}')"></div>
                    <div class="friend-select-name">${f.name}</div>
                </div>
            `;
        });

        overlay.innerHTML = `
            <div class="bday-modal-card" style="max-width:340px; background:linear-gradient(to bottom, #fff, #fef6f9);">
                <div style="padding:20px; text-align:center;">
                    <div style="font-size:40px; margin-bottom:10px;">${gift.emoji}</div>
                    <h3 style="color:var(--bday-text); margin-bottom:5px;">转送「${gift.name}」</h3>
                    <div style="font-size:12px; color:var(--bday-text-light);">你想把这份生日礼物分享给谁？</div>
                </div>

                <div class="friend-selector-grid">
                    ${gridHtml}
                </div>

                <div style="padding:15px; text-align:center; border-top:1px solid rgba(0,0,0,0.05);">
                    <button class="bday-btn bday-btn-secondary" id="closeGiftModal" style="padding:6px 20px;">取消</button>
                </div>
            </div>
        `;

        document.getElementById('birthdayApp').appendChild(overlay);

        // 异步刷新真实头像
        friends.forEach(async f => {
            if (f.avatar && f.avatar.startsWith('img_')) {
                const url = await window.db.getImage(f.avatar);
                if (url) {
                    const el = document.getElementById(`gift_avatar_${f.id}`);
                    if (el) el.style.backgroundImage = `url('${url}')`;
                }
            }
        });

        // 绑定关闭
        overlay.querySelector('#closeGiftModal').onclick = () => overlay.remove();

        // 绑定选择
        overlay.querySelectorAll('.friend-select-card').forEach(card => {
            card.onclick = () => {
                const targetId = card.dataset.id;
                // 执行转送
                this.sendGiftToOneQQFriend(gift, targetId);
                overlay.remove();
            };
        });
    }

    // ========== 礼物图鉴 (83) ==========
    openGiftCollection() {
        const data = this.store.get();
        let html = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:16px;">';
        const allEmojis = ['🎁', '💎', '🧸', '👑', '🌹', '📿', '🎭', '🏆', '🔮', '📱', '🎸', '🎨', '💍', '🎀', '🌺', '🦋'];
        allEmojis.forEach(emoji => {
            const collected = data.giftCollection[emoji];
            html += `
                <div style="text-align:center;padding:10px;border-radius:12px;background:${collected ? 'var(--bday-pink-light)' : 'rgba(0,0,0,0.03)'};border:1.5px ${collected ? 'solid var(--bday-pink)' : 'dashed var(--bday-text-faint)'};opacity:${collected ? 1 : 0.4};">
                    <div style="font-size:28px;">${collected ? emoji : '❓'}</div>
                    <div style="font-size:11px;color:var(--bday-text-light);margin-top:4px;">${collected ? `x${collected.count}` : '未收集'}</div>
                </div>
            `;
        });
        html += '</div>';
        this.createSubPage('📚 礼物图鉴', html);
    }

    // ========== 许愿池 (91-100) ==========
    openWishingWell() {
        const data = this.store.get();
            if (!data.wishes) data.wishes = [];
    if (!data.settings) data.settings = { maxWishesPerYear: 3 };

        const currentYear = new Date().getFullYear();
        const thisYearWishes = data.wishes.filter(w => new Date(w.time).getFullYear() === currentYear);
        const maxWishes = data.settings.maxWishesPerYear || 3;

        let wishesHtml = `
            <div style="text-align:center;padding:16px;background:linear-gradient(180deg,#e6f7ff,#fff);">
                <div style="font-size:40px;margin-bottom:8px;">⛲</div>
                <div style="font-size:13px;color:var(--bday-text-light);">今年已许 ${thisYearWishes.length}/${maxWishes} 个愿望</div>
            </div>
        `;

        // 分类标签 (92)
        const categories = { all: '全部', study: '学业', career: '事业', love: '爱情', health: '健康', general: '其他' };
        wishesHtml += '<div style="display:flex;gap:6px;padding:12px 16px;overflow-x:auto;flex-wrap:nowrap;">';
        Object.entries(categories).forEach(([key, name]) => {
            wishesHtml += `<button class="bday-opt-btn wish-filter" data-category="${key}" style="font-size:12px;padding:4px 10px;flex-shrink:0;border-color:var(--bday-pink-light);color:var(--bday-text-light);">${name}</button>`;
        });
        wishesHtml += '</div>';

        // 愿望列表（漂流瓶样式 97）
        wishesHtml += '<div id="wishList" style="padding:8px 16px;">';
        data.wishes.forEach(w => {
            const progress = w.progress || 0;
            wishesHtml += `
                <div class="wish-item" data-category="${w.category || 'general'}" style="padding:14px;background:linear-gradient(135deg,rgba(230,247,255,0.5),rgba(255,240,245,0.5));margin:8px 0;border-radius:16px;border:1.5px solid rgba(255,182,193,0.2);box-shadow:0 2px 8px rgba(0,0,0,0.03);">
                    <div style="font-size:14px;color:var(--bday-text);">${w.content}</div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
                        <span style="font-size:11px;color:var(--bday-text-faint);">${new Date(w.time).toLocaleDateString()}</span>
                        <span style="font-size:11px;padding:2px 8px;border-radius:10px;${w.status === 'fulfilled' ? 'background:#d4f0e7;color:#2d8a5e;' : 'background:var(--bday-yellow);color:#b8860b;'}">${w.status === 'fulfilled' ? '✓ 已实现' : '✦ 许愿中'}</span>
                    </div>
                    <div style="margin-top:6px;height:4px;background:rgba(0,0,0,0.05);border-radius:2px;overflow:hidden;">
                        <div style="height:100%;width:${progress}%;background:linear-gradient(90deg,var(--bday-pink),var(--bday-pink-deep));border-radius:2px;transition:width 0.3s;"></div>
                    </div>
                </div>
            `;
        });
        if (data.wishes.length === 0) {
            wishesHtml += '<div style="text-align:center;padding:30px;color:var(--bday-text-light);">还没有许过愿望</div>';
        }
        wishesHtml += '</div>';

        // 许愿按钮
        if (thisYearWishes.length < maxWishes) {
            wishesHtml += `
                <div style="padding:16px;text-align:center;">
                    <button class="bday-btn bday-btn-primary" id="addWishBtn"><i class="fas fa-star"></i> 许个愿 (${maxWishes - thisYearWishes.length}次)</button>
                </div>
            `;
        }

        const modal = this.createSubPage('✨ 许愿池', wishesHtml);

        // 分类过滤
        modal.querySelectorAll('.wish-filter').forEach(btn => {
            btn.onclick = () => {
                modal.querySelectorAll('.wish-filter').forEach(b => b.style.borderColor = 'var(--bday-pink-light)');
                btn.style.borderColor = 'var(--bday-pink)';
                const cat = btn.dataset.category;
                modal.querySelectorAll('.wish-item').forEach(item => {
                    item.style.display = (cat === 'all' || item.dataset.category === cat) ? 'block' : 'none';
                });
            };
        });

        // 许愿
        const addBtn = modal.querySelector('#addWishBtn');
        if (addBtn) {
            addBtn.onclick = () => this.makeWish(modal);
        }
    }

    makeWish(parentModal) {
        const overlay = document.createElement('div');
        overlay.className = 'bday-wish-modal';
        overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:2005;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.4);';

        overlay.innerHTML = `
            <div class="bday-wish-modal-inner" style="background:var(--bday-white);">
                <div class="bday-wish-stars">✦ ⊹ ♡ ⊹ ✦</div>
                <h3 style="color:var(--bday-text);">许个愿吧</h3>
                <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:12px;">
                    <button class="bday-opt-btn wish-cat-btn active" data-cat="general">其他</button>
                    <button class="bday-opt-btn wish-cat-btn" data-cat="study">学业</button>
                    <button class="bday-opt-btn wish-cat-btn" data-cat="career">事业</button>
                    <button class="bday-opt-btn wish-cat-btn" data-cat="love">爱情</button>
                    <button class="bday-opt-btn wish-cat-btn" data-cat="health">健康</button>
                </div>
                <textarea class="bday-wish-textarea" id="newWishInput" placeholder="在心里默默许愿..." style="color:var(--bday-text);background:var(--bday-pink-pale);border-color:var(--bday-pink-light);"></textarea>
                <div style="display:flex;gap:10px;">
                    <button class="bday-btn bday-btn-secondary" id="cancelWishBtn" style="flex:1;">取消</button>
                    <button class="bday-btn bday-btn-primary" id="confirmNewWish" style="flex:1;"><i class="fas fa-star"></i> 许愿</button>
                </div>
            </div>
        `;
        document.getElementById('birthdayApp').appendChild(overlay);

        let selectedCat = 'general';
        overlay.querySelectorAll('.wish-cat-btn').forEach(btn => {
            btn.onclick = () => {
                overlay.querySelectorAll('.wish-cat-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedCat = btn.dataset.cat;
            };
        });

        overlay.querySelector('#cancelWishBtn').onclick = () => overlay.remove();
        overlay.querySelector('#confirmNewWish').onclick = () => {
            const content = overlay.querySelector('#newWishInput').value.trim();
            if (!content) return alert('请输入你的愿望');
            this.store.update(d => {
                d.wishes.unshift({
                    id: Date.now(),
                    content,
                    time: Date.now(),
                    status: 'pending',
                    category: selectedCat,
                    progress: 0
                });
            });
            this.audio.playSfx('coin');
            // 许愿动画 (91)
            this.effects.spawnHalo(window.innerWidth / 2, window.innerHeight / 2);
            overlay.remove();
            if (parentModal) parentModal.remove();
            this.showToast('许愿成功 ✨ AI 会记住你的愿望');
            this.openWishingWell();
        };
    }

    // ========== 时间胶囊 (101) ==========
    openTimeCapsule() {
        const data = this.store.get();
        const currentYear = new Date().getFullYear();
        const hasThisYear = data.timeCapsules.find(t => t.year === currentYear);

        let html = `
            <div style="text-align:center;padding:20px;">
                <div style="font-size:48px;margin-bottom:8px;">💌</div>
                <div style="font-size:14px;color:var(--bday-text-light);margin-bottom:16px;">写一封信给明年的自己</div>
            </div>
        `;

        if (!hasThisYear) {
            html += `
                <div style="padding:0 16px 16px;">
                    <textarea id="capsuleInput" class="bday-wish-textarea" style="color:var(--bday-text);background:var(--bday-pink-pale);border-color:var(--bday-pink-light);height:120px;" placeholder="亲爱的明年的我..."></textarea>
                    <button class="bday-btn bday-btn-primary" id="saveCapsuleBtn" style="width:100%;"><i class="fas fa-lock"></i> 封存时间胶囊</button>
                </div>
            `;
        } else {
            html += `<div style="padding:16px;text-align:center;color:var(--bday-text-light);">今年的时间胶囊已封存 🔒</div>`;
        }

        // 显示往年胶囊
        const pastCapsules = data.timeCapsules.filter(t => t.year < currentYear);
        if (pastCapsules.length > 0) {
            html += '<div style="padding:0 16px;"><div style="font-size:14px;font-weight:700;color:var(--bday-pink-deep);margin-bottom:8px;">往年的信</div>';
            pastCapsules.forEach(c => {
                html += `
                    <div style="padding:14px;background:var(--bday-cream);border:1.5px dashed var(--bday-pink);border-radius:12px;margin-bottom:10px;">
                        <div style="font-size:12px;color:var(--bday-text-faint);margin-bottom:6px;">${c.year}年写给自己的信</div>
                        <div style="font-size:14px;color:var(--bday-text);line-height:1.6;white-space:pre-wrap;">${c.content}</div>
                    </div>
                `;
            });
            html += '</div>';
        }

        // 生日日记 (108)
        html += `
            <div style="padding:16px;text-align:center;border-top:1px dashed var(--bday-pink-light);margin-top:16px;">
                <button class="bday-btn bday-btn-secondary" id="btnBdayDiary"><i class="fas fa-book"></i> 生日日记本</button>
            </div>
        `;

        const modal = this.createSubPage('💌 时间胶囊', html);

        const saveBtn = modal.querySelector('#saveCapsuleBtn');
        if (saveBtn) {
            saveBtn.onclick = () => {
                const content = modal.querySelector('#capsuleInput').value.trim();
                if (!content) return alert('请写点什么');
                this.store.update(d => {
                    d.timeCapsules.push({
                        year: currentYear,
                        content,
                        time: Date.now()
                    });
                });
                this.audio.playSfx('coin');
                this.awardBadge('time_capsule', '封存时间胶囊', '💌');
                modal.remove();
                this.showToast('时间胶囊已封存 🔒 明年生日来看！');
            };
        }

        const diaryBtn = modal.querySelector('#btnBdayDiary');
        if (diaryBtn) diaryBtn.onclick = () => this.openDiary();
    }

    // ========== 生日日记 (108) ==========
    openDiary() {
        const data = this.store.get();
        let html = `
            <div style="padding:16px;">
                <div style="text-align:center;margin-bottom:16px;">
                    <button class="bday-btn bday-btn-primary" id="addDiaryBtn"><i class="fas fa-pen"></i> 写日记</button>
                </div>
        `;

        if (data.diaries.length === 0) {
            html += '<div style="text-align:center;padding:20px;color:var(--bday-text-light);">还没有日记</div>';
        } else {
            data.diaries.forEach(d => {
                html += `
                    <div style="padding:14px;background:#fff;border:1px solid var(--bday-pink-light);border-radius:12px;margin-bottom:10px;box-shadow:0 1px 4px rgba(0,0,0,0.03);">
                        <div style="font-size:12px;color:var(--bday-text-faint);margin-bottom:6px;">${new Date(d.time).toLocaleDateString()}</div>
                        <div style="font-size:14px;color:var(--bday-text);line-height:1.6;white-space:pre-wrap;">${d.content}</div>
                    </div>
                `;
            });
        }
        html += '</div>';

        const modal = this.createSubPage('📓 生日日记', html);

        modal.querySelector('#addDiaryBtn').onclick = () => {
            const content = prompt('写下今天的生日感想：');
            if (content) {
                this.store.update(d => {
                    d.diaries.unshift({ id: Date.now(), content, time: Date.now() });
                });
                modal.remove();
                this.openDiary();
            }
        };
    }
    // ========== 暴力清理所有弹窗（供悬浮球和内部调用） ==========
    cleanupAllPopups() {
        const app = document.getElementById('birthdayApp');
        if (!app) return;
        const staticIds = ['bdaySettingsPanel', 'bdayCakeAlbum'];
        // 1. 移除所有动态 overlay（游戏弹窗、送礼弹窗等）
        app.querySelectorAll('.bday-modal-overlay').forEach(el => {
            if (el.id && staticIds.includes(el.id)) {
                el.style.display = 'none';
            } else {
                el.remove();
            }
        });
        // 2. 移除所有动态 sub-page（礼物柜、许愿池等）
        app.querySelectorAll('.sub-page').forEach(el => el.remove());
        // 3. 隐藏许愿弹窗
        const wishModal = document.getElementById('bdayWishModal');
        if (wishModal) wishModal.style.display = 'none';
    }

    // ========== 功能设置面板 (119, 120) ==========
    openSettings() {
        // 彻底清理所有残留弹窗
        const app = document.getElementById('birthdayApp');
        // 移除所有动态overlay和sub-page
        app.querySelectorAll('.bday-modal-overlay').forEach(el => {
            if (el.id === 'bdaySettingsPanel' || el.id === 'bdayCakeAlbum') {
                el.style.display = 'none';
            } else {
                el.remove();
            }
        });
        app.querySelectorAll('.sub-page').forEach(el => el.remove());
        const wishM = document.getElementById('bdayWishModal');
        if (wishM) wishM.style.display = 'none';

        const data = this.store.get();
        const s = data.settings;

        const toggleItem = (label, key, val) => {
            return `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid rgba(255,182,193,0.1);">
                    <span style="font-size:14px;color:var(--bday-text);">${label}</span>
                    <label style="position:relative;width:44px;height:24px;cursor:pointer;">
                        <input type="checkbox" class="settings-toggle" data-key="${key}" ${val ? 'checked' : ''} style="display:none;">
                        <div style="width:44px;height:24px;border-radius:12px;background:${val ? 'var(--bday-pink)' : '#ddd'};transition:background 0.2s;position:relative;">
                            <div style="position:absolute;top:2px;left:${val ? '22px' : '2px'};width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.2);transition:left 0.2s;"></div>
                        </div>
                    </label>
                </div>
            `;
        };

        let html = '<div style="padding:16px;">';

        html += '<div style="font-size:14px;font-weight:700;color:var(--bday-pink-deep);margin-bottom:8px;">🎆 视觉特效</div>';
        html += toggleItem('烟花', 'fireworks', s.fireworks);
        html += toggleItem('纸屑', 'confetti', s.confetti);
        html += toggleItem('气球', 'balloons', s.balloons);
        html += toggleItem('星星', 'stars', s.stars);
        html += toggleItem('樱花', 'sakura', s.sakura);
        html += toggleItem('飘雪', 'snow', s.snow);
        html += toggleItem('流星', 'meteor', s.meteor);
        html += toggleItem('彩虹', 'rainbow', s.rainbow);

        html += '<div style="font-size:14px;font-weight:700;color:var(--bday-pink-deep);margin:16px 0 8px;">🎵 音效设置</div>';
        html += toggleItem('音效开关', 'sound', s.sound);

        html += `
            <div style="padding:12px 0;border-bottom:1px solid rgba(255,182,193,0.1);">
                <div style="font-size:14px;color:var(--bday-text);margin-bottom:8px;">BGM 音量</div>
                <input type="range" min="0" max="100" value="${(s.bgmVolume || 0.5) * 100}" id="bgmVolumeSlider" style="width:100%;accent-color:var(--bday-pink);">
            </div>
            <div style="padding:12px 0;border-bottom:1px solid rgba(255,182,193,0.1);">
                <div style="font-size:14px;color:var(--bday-text);margin-bottom:8px;">音效音量</div>
                <input type="range" min="0" max="100" value="${(s.sfxVolume || 0.7) * 100}" id="sfxVolumeSlider" style="width:100%;accent-color:var(--bday-pink);">
            </div>
        `;

        html += `
            <div style="padding:12px 0;border-bottom:1px solid rgba(255,182,193,0.1);">
                <div style="font-size:14px;color:var(--bday-text);margin-bottom:8px;">生日歌版本</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    <button class="bday-opt-btn bgm-select ${s.bgmTrack === 'default' ? 'active' : ''}" data-track="default" style="border-color:var(--bday-pink-light);color:var(--bday-text);">🎵 经典版</button>
                    <button class="bday-opt-btn bgm-select ${s.bgmTrack === 'cn' ? 'active' : ''}" data-track="cn" style="border-color:var(--bday-pink-light);color:var(--bday-text);">🇨🇳 中文版</button>
                    <button class="bday-opt-btn bgm-select ${s.bgmTrack === 'jp' ? 'active' : ''}" data-track="jp" style="border-color:var(--bday-pink-light);color:var(--bday-text);">🇯🇵 日文版</button>
                    <button class="bday-opt-btn bgm-select ${s.bgmTrack === 'funny' ? 'active' : ''}" data-track="funny" style="border-color:var(--bday-pink-light);color:var(--bday-text);">😂 搞笑版</button>
                </div>
            </div>
        `;

        html += '<div style="font-size:14px;font-weight:700;color:var(--bday-pink-deep);margin:16px 0 8px;">🎮 小游戏</div>';
        html += `
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding-bottom:16px;">
                <button class="bday-btn bday-btn-icon game-btn" data-game="catchGifts" style="background:var(--bday-pink-light);"><span class="bday-btn-emoji">🎁</span><span>接礼物</span></button>
                <button class="bday-btn bday-btn-icon game-btn" data-game="popBalloons" style="background:var(--bday-lavender);"><span class="bday-btn-emoji">🎈</span><span>戳气球</span></button>
                <button class="bday-btn bday-btn-icon game-btn" data-game="memoryMatch" style="background:var(--bday-mint);"><span class="bday-btn-emoji">🃏</span><span>记忆配对</span></button>
                <button class="bday-btn bday-btn-icon game-btn" data-game="spinWheel" style="background:var(--bday-yellow);"><span class="bday-btn-emoji">🎰</span><span>转盘抽奖</span></button>
                <button class="bday-btn bday-btn-icon game-btn" data-game="puzzle" style="background:var(--bday-blue);"><span class="bday-btn-emoji">🧩</span><span>拼图</span></button>
                <button class="bday-btn bday-btn-icon game-btn" data-game="whackCandle" style="background:var(--bday-cream);"><span class="bday-btn-emoji">🕯️</span><span>打蜡烛</span></button>
                <button class="bday-btn bday-btn-icon game-btn" data-game="pinball" style="background:var(--bday-pink-pale);"><span class="bday-btn-emoji">🔮</span><span>弹珠机</span></button>
                <button class="bday-btn bday-btn-icon game-btn" data-game="scratchCard" style="background:var(--bday-lavender);"><span class="bday-btn-emoji">🎫</span><span>刮刮卡</span></button>
            </div>
        `;

        html += '<div style="font-size:14px;font-weight:700;color:var(--bday-pink-deep);margin:8px 0 8px;">📊 数据</div>';
        html += `
            <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:16px;">
                <button class="bday-btn bday-btn-secondary" id="btnCakeAlbum" style="width:100%;justify-content:center;">🎂 蛋糕回顾</button>
                <button class="bday-btn bday-btn-secondary" id="btnBadges" style="width:100%;justify-content:center;">🏅 成就徽章</button>
                <button class="bday-btn bday-btn-secondary" id="btnSignWall" style="width:100%;justify-content:center;">📝 好友签名墙</button>
                <button class="bday-btn bday-btn-secondary" id="btnYearlyReview" style="width:100%;justify-content:center;">📈 历年回顾</button>
            </div>
        `;

        html += '</div>';

        // 使用 createSubPage 代替静态 overlay，彻底避免灰屏
        const modal = this.createSubPage('⚙️ 功能设置', html);

        // 事件绑定
        modal.querySelectorAll('.settings-toggle').forEach(toggle => {
            toggle.onchange = () => {
                this.store.update(d => { d.settings[toggle.dataset.key] = toggle.checked; });
                const wrap = toggle.nextElementSibling;
                wrap.style.background = toggle.checked ? 'var(--bday-pink)' : '#ddd';
                wrap.querySelector('div').style.left = toggle.checked ? '22px' : '2px';
            };
        });

        const bgmSlider = modal.querySelector('#bgmVolumeSlider');
        if (bgmSlider) bgmSlider.oninput = () => { this.store.update(d => { d.settings.bgmVolume = bgmSlider.value / 100; }); };

        const sfxSlider = modal.querySelector('#sfxVolumeSlider');
        if (sfxSlider) sfxSlider.oninput = () => { this.store.update(d => { d.settings.sfxVolume = sfxSlider.value / 100; }); };

        modal.querySelectorAll('.bgm-select').forEach(btn => {
            btn.onclick = () => {
                modal.querySelectorAll('.bgm-select').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.store.update(d => { d.settings.bgmTrack = btn.dataset.track; });
                this.audio.playSong(btn.dataset.track);
            };
        });

        // 小游戏
        modal.querySelectorAll('.game-btn').forEach(btn => {
            btn.onclick = () => {
                const game = btn.dataset.game;
                if (this.games[game]) this.games[game]();
            };
        });

        // 蛋糕回顾
        const cakeAlbumBtn = modal.querySelector('#btnCakeAlbum');
        if (cakeAlbumBtn) cakeAlbumBtn.onclick = () => this.openCakeAlbum();

        // 徽章
        const badgesBtn = modal.querySelector('#btnBadges');
        if (badgesBtn) badgesBtn.onclick = () => this.openBadges();

        // 签名墙
        const signBtn = modal.querySelector('#btnSignWall');
        if (signBtn) signBtn.onclick = () => this.openSignatureWall();

        // 历年回顾
        const yearBtn = modal.querySelector('#btnYearlyReview');
        if (yearBtn) yearBtn.onclick = () => this.openYearlyReview();
    }


    // ========== 蛋糕回顾 (30) ==========
    openCakeAlbum() {
        const data = this.store.get();
        let html = '';
        if (data.cakeAlbum.length === 0) {
            html = '<div style="text-align:center;padding:40px;color:var(--bday-text-light);">还没有蛋糕照片</div>';
        } else {
            html = '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;padding:16px;">';
            data.cakeAlbum.forEach(cake => {
                html += `
                    <div style="background:#fff;padding:8px;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
                        <img src="${cake.dataUrl}" style="width:100%;border-radius:2px;" />
                        <div style="font-size:11px;color:var(--bday-text-faint);text-align:center;margin-top:4px;">${new Date(cake.time).toLocaleDateString()}</div>
                    </div>
                `;
            });
            html += '</div>';
        }
        const albumPanel = document.getElementById('bdayCakeAlbum');
        document.getElementById('bdayCakeAlbumList').innerHTML = html;
        albumPanel.style.display = 'flex';
    }

    // ========== 成就徽章 (105) ==========
    openBadges() {
        const data = this.store.get();
        let html = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:16px;">';
        const allBadges = [
            { id: 'birthday_celebrated', name: '生日快乐', icon: '🎂' },
            { id: 'first_gift', name: '第一份礼物', icon: '🎁' },
            { id: 'legendary_gift', name: '传说级礼物', icon: '💎' },
            { id: 'time_capsule', name: '时间胶囊', icon: '💌' },
            { id: 'game_master', name: '游戏大师', icon: '🎮' },
            { id: 'wish_maker', name: '许愿达人', icon: '⭐' },
        ];

        allBadges.forEach(badge => {
            const earned = data.badges.find(b => b.id === badge.id);
            html += `
                <div style="text-align:center;padding:12px;border-radius:16px;background:${earned ? 'var(--bday-yellow)' : 'rgba(0,0,0,0.02)'};border:1.5px ${earned ? 'solid var(--bday-yellow-deep)' : 'dashed var(--bday-text-faint)'};opacity:${earned ? 1 : 0.4};">
                    <div style="font-size:28px;">${badge.icon}</div>
                    <div style="font-size:11px;color:var(--bday-text);margin-top:4px;font-weight:700;">${badge.name}</div>
                    ${earned ? `<div style="font-size:10px;color:var(--bday-text-light);margin-top:2px;">${new Date(earned.time).toLocaleDateString()}</div>` : ''}
                </div>
            `;
        });
        html += '</div>';
        this.createSubPage('🏅 成就徽章', html);
    }

    // ========== 好友签名墙 (63) ==========
    openSignatureWall() {
        const data = this.store.get();
        let html = '<div style="padding:16px;">';
        if (data.friendSignatures.length === 0) {
            html += '<div style="text-align:center;padding:20px;color:var(--bday-text-light);">还没有签名</div>';
        } else {
            data.friendSignatures.forEach(s => {
                const title = data.friendTitles[s.friendId] || '';
                html += `
                    <div style="padding:14px;background:var(--bday-cream);border:1.5px dashed var(--bday-pink);border-radius:12px;margin-bottom:10px;position:relative;">
                        ${title ? `<div style="position:absolute;top:-8px;right:10px;background:var(--bday-pink);color:#fff;font-size:10px;padding:2px 8px;border-radius:10px;">${title}</div>` : ''}
                        <div style="font-size:14px;color:var(--bday-text);font-style:italic;">"${s.signature}"</div>
                        <div style="font-size:12px;color:var(--bday-text-light);text-align:right;margin-top:6px;">—— ${s.friendName} · ${s.year}</div>
                    </div>
                `;
            });
        }
        html += '</div>';
        this.createSubPage('📝 好友签名墙', html);
    }

    // ========== 历年回顾 (102, 110) ==========
    openYearlyReview() {
        const data = this.store.get();
        let html = '<div style="padding:16px;">';

        const stats = data.yearlyStats;
        const years = Object.keys(stats).sort().reverse();

        if (years.length === 0) {
            html += '<div style="text-align:center;padding:20px;color:var(--bday-text-light);">暂无数据</div>';
        } else {
            html += `<div style="text-align:center;margin-bottom:16px;font-size:14px;color:var(--bday-text-light);">已在这里过了 ${years.length} 次生日 🎂</div>`;
            years.forEach(year => {
                const yearGifts = data.gifts.filter(g => new Date(g.time).getFullYear() === parseInt(year));
                const yearWishes = data.wishes.filter(w => new Date(w.time).getFullYear() === parseInt(year));
                const capsule = data.timeCapsules.find(t => t.year === parseInt(year));

                html += `
                    <div style="padding:14px;background:#fff;border-left:3px solid var(--bday-pink);border-radius:0 12px 12px 0;margin-bottom:12px;box-shadow:0 1px 4px rgba(0,0,0,0.03);">
                        <div style="font-size:16px;font-weight:700;color:var(--bday-pink-deep);">${year} 年</div>
                        <div style="display:flex;gap:12px;margin-top:8px;font-size:13px;color:var(--bday-text-light);">
                            <span>🎁 ${yearGifts.length}份礼物</span>
                            <span>⭐ ${yearWishes.length}个愿望</span>
                            <span>${capsule ? '💌 有胶囊' : ''}</span>
                        </div>
                    </div>
                `;
            });
        }
        html += '</div>';
        this.createSubPage('📈 历年回顾', html);
    }
    // ============================================================
    // 命理功能 — 主入口
    // ============================================================
    openFortunePage() {
        const savedBirthHour = localStorage.getItem('bday_birth_hour');
        const savedGender = localStorage.getItem('bday_gender');

        // 如果还没设置过出生时间 → 先弹出采集面板
        if (savedBirthHour === null || savedGender === null) {
            this.openBirthTimeSetup(() => this.renderFortuneMain());
        } else {
            this.renderFortuneMain();
        }
    }

    // ============================================================
    // 出生时间采集面板
    // ============================================================
    openBirthTimeSetup(callback) {
        const overlay = document.createElement('div');
        overlay.className = 'bday-modal-overlay';
        overlay.style.zIndex = '2001';

        const savedHour = localStorage.getItem('bday_birth_hour') || '';
        const savedGender = localStorage.getItem('bday_gender') || '';

        overlay.innerHTML = `
                            <div class="bday-modal-card" style="max-width:340px;max-height: auto;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#faf6e8;color:#3c2415;border-radius:16px;border:1.5px solid rgba(139,69,19,0.15);">

                <div style="padding:24px;">

                    <div style="text-align:center;margin-bottom:16px;">
                        <div style="font-size:48px;">🔮</div>
                        <h3 style="color:#FFD700;font-family:var(--bday-font);">命理信息设置</h3>
                        <div style="font-size:12px;color:rgba(255,255,255,0.6);">排盘需要精确的出生时间</div>
                    </div>


                    <div style="margin-bottom:14px;">
                        <div style="font-size:13px;margin-bottom:6px;color:#C9A7EB;">性别（影响大运排列方向）</div>
                        <div style="display:flex;gap:10px;">
                            <label style="flex:1;text-align:center;padding:10px;border-radius:12px;border:2px solid ${savedGender==='male'?'#FFD700':'rgba(255,255,255,0.2)'};cursor:pointer;background:${savedGender==='male'?'rgba(255,215,0,0.1)':'transparent'};">
                                <input type="radio" name="fortuneGender" value="male" ${savedGender==='male'?'checked':''} style="display:none;">
                                ♂ 男
                            </label>
                            <label style="flex:1;text-align:center;padding:10px;border-radius:12px;border:2px solid ${savedGender==='female'?'#FFB6C1':'rgba(255,255,255,0.2)'};cursor:pointer;background:${savedGender==='female'?'rgba(255,182,193,0.1)':'transparent'};">
                                <input type="radio" name="fortuneGender" value="female" ${savedGender==='female'?'checked':''} style="display:none;">
                                ♀ 女
                            </label>
                        </div>
                    </div>


                    <div style="margin-bottom:14px;">
                        <div style="font-size:13px;margin-bottom:6px;color:#C9A7EB;">出生时间</div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;" id="fortuneTimePresets">
                            <button class="fortune-time-btn" data-hour="0" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">子 23-1</button>
                            <button class="fortune-time-btn" data-hour="2" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">丑 1-3</button>
                            <button class="fortune-time-btn" data-hour="4" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">寅 3-5</button>
                            <button class="fortune-time-btn" data-hour="6" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">卯 5-7</button>
                            <button class="fortune-time-btn" data-hour="8" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">辰 7-9</button>
                            <button class="fortune-time-btn" data-hour="10" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">巳 9-11</button>
                            <button class="fortune-time-btn" data-hour="12" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">午 11-13</button>
                            <button class="fortune-time-btn" data-hour="14" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">未 13-15</button>
                            <button class="fortune-time-btn" data-hour="16" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">申 15-17</button>
                            <button class="fortune-time-btn" data-hour="18" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">酉 17-19</button>
                            <button class="fortune-time-btn" data-hour="20" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">戌 19-21</button>
                            <button class="fortune-time-btn" data-hour="22" style="font-size:11px;padding:4px 8px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:transparent;color:#e8d5f5;cursor:pointer;">亥 21-23</button>
                        </div>
                        <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-bottom:6px;">或输入精确时间:</div>
                        <input type="time" id="fortuneExactTime" value="${savedHour ? String(savedHour).padStart(2,'0') + ':00' : ''}" style="width:100%;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.05);color:#fff;box-sizing:border-box;">
                    </div>


                    <div style="margin-bottom:14px;">
                        <div style="font-size:13px;margin-bottom:6px;color:#C9A7EB;">不记得出生时间？AI帮你推算</div>
                        <textarea id="fortuneExpInput" placeholder="请描述你的经历/性格/外貌特征/重大人生事件...
AI大师会根据命理学倒推你的出生时辰" style="width:100%;height:70px;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.05);color:#fff;resize:none;font-size:12px;box-sizing:border-box;"></textarea>
                        <button class="bday-btn" id="fortuneAiDeduceBtn" style="width:100%;background:linear-gradient(135deg,#9B59B6,#8E44AD);color:#fff;border:none;margin-top:6px;">
                            <i class="fas fa-magic"></i> AI推算时辰
                        </button>
                        <div id="fortuneDeduceResult" style="font-size:12px;color:#FFD700;margin-top:6px;min-height:20px;"></div>
                    </div>


                    <div style="display:flex;gap:10px;">
                        <button class="bday-btn bday-btn-secondary" id="fortuneSetupCancel" style="flex:1;color:#ccc;">取消</button>
                        <button class="bday-btn" id="fortuneSetupConfirm" style="flex:1;background:linear-gradient(135deg,#FFD700,#FFA500);color:#1a0a2e;border:none;font-weight:bold;">确认</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('birthdayApp').appendChild(overlay);

        // 时辰快捷按钮
        let selectedHour = savedHour !== null ? parseInt(savedHour) : null;
        overlay.querySelectorAll('.fortune-time-btn').forEach(btn => {
            if (savedHour !== null && parseInt(btn.dataset.hour) === parseInt(savedHour)) {
                btn.style.borderColor = '#FFD700';
                btn.style.background = 'rgba(255,215,0,0.15)';
            }
            btn.onclick = () => {
                overlay.querySelectorAll('.fortune-time-btn').forEach(b => {
                    b.style.borderColor = 'rgba(255,255,255,0.2)';
                    b.style.background = 'transparent';
                });
                btn.style.borderColor = '#FFD700';
                btn.style.background = 'rgba(255,215,0,0.15)';
                selectedHour = parseInt(btn.dataset.hour);
                overlay.querySelector('#fortuneExactTime').value = String(selectedHour).padStart(2, '0') + ':00';
            };
        });

        // 精确时间输入联动
        overlay.querySelector('#fortuneExactTime').onchange = (e) => {
            const [h] = e.target.value.split(':').map(Number);
            selectedHour = h;
            overlay.querySelectorAll('.fortune-time-btn').forEach(b => {
                b.style.borderColor = 'rgba(255,255,255,0.2)';
                b.style.background = 'transparent';
            });
        };

        // 性别选择联动
        overlay.querySelectorAll('input[name="fortuneGender"]').forEach(r => {
            r.onchange = () => {
                overlay.querySelectorAll('input[name="fortuneGender"]').forEach(rr => {
                    const label = rr.parentElement;
                    if (rr.checked) {
                        label.style.borderColor = rr.value === 'male' ? '#FFD700' : '#FFB6C1';
                        label.style.background = rr.value === 'male' ? 'rgba(255,215,0,0.1)' : 'rgba(255,182,193,0.1)';
                    } else {
                        label.style.borderColor = 'rgba(255,255,255,0.2)';
                        label.style.background = 'transparent';
                    }
                });
            };
        });

        // AI倒推时辰
        overlay.querySelector('#fortuneAiDeduceBtn').onclick = async () => {
            const exp = overlay.querySelector('#fortuneExpInput').value.trim();
            if (!exp) return alert('请输入你的经历描述');
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (!apiConfig.chatApiKey) return alert('请先在设置中配置API Key');

            const bdaySolar = localStorage.getItem('bday_solar') || localStorage.getItem('birthday_date') || '';
            const resultEl = overlay.querySelector('#fortuneDeduceResult');
            resultEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> AI大师正在推算...';

            try {
                const prompt = `你是一位资深命理师。用户出生日期为公历${bdaySolar}，但不确定出生时辰。
以下是用户提供的经历/性格/外貌描述：
${exp}

请根据命理学知识（八字四柱、十神、五行旺衰等），推算出最可能的出生时辰。
要求：
1. 给出最可能的1-2个时辰
2. 简要说明推理依据（如某时辰日主强弱与性格匹配等）
3. 格式：推荐时辰: X时(HH:00) - 理由xxx

注意：这是命理推演不需要科学声明。`;

                const result = await window.API.callAI([{ role: 'user', content: prompt }], apiConfig);
                resultEl.innerText = result;

                // 尝试提取小时数
                const hourMatch = result.match(/(\d{1,2})[时点:：]/);
                if (hourMatch) {
                    selectedHour = parseInt(hourMatch[1]);
                    overlay.querySelector('#fortuneExactTime').value = String(selectedHour).padStart(2, '0') + ':00';
                }
            } catch (e) {
                resultEl.innerText = '推算失败请检查网络';
            }
        };

        // 取消
        overlay.querySelector('#fortuneSetupCancel').onclick = () => overlay.remove();

        // 确认
        overlay.querySelector('#fortuneSetupConfirm').onclick = () => {
            const genderInput = overlay.querySelector('input[name="fortuneGender"]:checked');
            if (!genderInput) return alert('请选择性别');
            if (selectedHour === null) return alert('请选择或输入出生时间');

            localStorage.setItem('bday_gender', genderInput.value);
            localStorage.setItem('bday_birth_hour', selectedHour);
            overlay.remove();
            if (callback) callback();
        };
    }

    // ============================================================
    // 命理主页面渲染
    // ============================================================
    renderFortuneMain() {
        const solarStr = localStorage.getItem('bday_solar') || localStorage.getItem('birthday_date');
        if (!solarStr) return alert('请先设置生日');

        const [y, m, d] = solarStr.split('-').map(Number);
        const birthHour = parseInt(localStorage.getItem('bday_birth_hour') || '12');
        const gender = localStorage.getItem('bday_gender') || 'male';
        const savedTheme = localStorage.getItem('fortune_theme') || 'default';

        const engine = window.BaziEngine;
        const result = engine.calculate(y, m, d, birthHour);
        const daYun = engine.calcDaYun(gender, result.pillars[0].stemIdx, result.pillars[1], y);
        const currentYear = new Date().getFullYear();
        const liuNian = engine.calcLiuNian(currentYear - 2, 12);
        const shiChen = engine.getShiChenName(birthHour);

        // ===== AI人设 (25) =====
        const personas = [
            { id:'wise', name:'🧙‍♂️ 智慧长者', desc:'温和深邃的玄微子' },
            { id:'strict', name:'📐 学院派', desc:'严谨引经据典' },
            { id:'funny', name:'😄 江湖派', desc:'幽默接地气' },
            { id:'blunt', name:'🗡️ 毒舌派', desc:'直言不讳扎心' }
        ];
        const currentPersona = localStorage.getItem('fortune_ai_persona') || 'wise';

        let html = `
            <div style="font-family:var(--bday-font);color:#e8d5f5;position:relative;">

            <div style="text-align:center;padding:20px 16px 10px;background:linear-gradient(180deg,rgba(26,10,46,0.8),transparent);">
                <div style="font-size:14px;color:rgba(255,255,255,0.6);">公历 ${y}年${m}月${d}日 ${shiChen.name}(${shiChen.range})</div>
                <div style="font-size:12px;color:rgba(255,255,255,0.4);margin-top:4px;">属${result.shengXiao} · ${gender === 'male' ? '♂ 乾造' : '♀ 坤造'} · 日主${result.dayMaster}${engine.WU_XING_GAN[result.dayMasterIdx]}</div>
                <div style="margin-top:6px;display:inline-block;padding:3px 12px;border-radius:12px;font-size:12px;background:${result.strength.color};color:#fff;">${result.strength.level} — ${result.strength.desc}</div>
            </div>


            <div style="display:flex;justify-content:center;gap:6px;padding:8px 16px;">
                <button class="fortune-theme-btn fortune-persona-btn ${savedTheme==='default'?'active':''}" data-theme="default">🌙 默认</button>
                <button class="fortune-theme-btn fortune-persona-btn ${savedTheme==='ink'?'active':''}" data-theme="ink">🖌️ 水墨</button>
                <button class="fortune-theme-btn fortune-persona-btn ${savedTheme==='cyber'?'active':''}" data-theme="cyber">🤖 赛博</button>
                <button class="fortune-theme-btn fortune-persona-btn ${savedTheme==='palace'?'active':''}" data-theme="palace">🏯 宫廷</button>
            </div>


            <div style="display:flex;border-bottom:1px solid rgba(255,255,255,0.1);margin:0 16px;overflow-x:auto;flex-wrap:nowrap;">
                <button class="fortune-tab active" data-tab="basic" style="flex:none;padding:10px 12px;background:transparent;border:none;color:#FFD700;font-size:12px;font-weight:bold;border-bottom:2px solid #FFD700;cursor:pointer;white-space:nowrap;">排盘</button>
                <button class="fortune-tab" data-tab="pro" style="flex:none;padding:10px 12px;background:transparent;border:none;color:rgba(255,255,255,0.5);font-size:12px;border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap;">大运流年</button>
                <button class="fortune-tab" data-tab="chat" style="flex:none;padding:10px 12px;background:transparent;border:none;color:rgba(255,255,255,0.5);font-size:12px;border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap;">AI大师</button>
                <button class="fortune-tab" data-tab="couple" style="flex:none;padding:10px 12px;background:transparent;border:none;color:rgba(255,255,255,0.5);font-size:12px;border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap;">合盘</button>
                <button class="fortune-tab" data-tab="tools" style="flex:none;padding:10px 12px;background:transparent;border:none;color:rgba(255,255,255,0.5);font-size:12px;border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap;">工具</button>
            </div>


            <div class="fortune-panel" id="fortuneBasic" style="padding:12px 16px;">
                ${this.renderBasicChart(result, engine)}
            </div>


            <div class="fortune-panel" id="fortunePro" style="padding:12px 16px;display:none;">
                ${this.renderProChart(result, daYun, liuNian, engine, y)}
            </div>


            <div class="fortune-panel" id="fortuneChat" style="display:none;position:relative;">

                <div style="display:flex;gap:6px;padding:8px 16px;overflow-x:auto;flex-wrap:nowrap;">
                    ${personas.map(p => `<button class="fortune-persona-btn fortune-ai-persona ${currentPersona===p.id?'active':''}" data-persona="${p.id}" title="${p.desc}" style="flex:none;">${p.name}</button>`).join('')}
                </div>
                ${this.renderAIChatPanel()}
            </div>


            <div class="fortune-panel" id="fortuneCouple" style="padding:12px 16px;display:none;">
                ${this.renderCouplePanel(result, gender)}
            </div>


            <div class="fortune-panel" id="fortuneTools" style="padding:12px 16px;display:none;">
                <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;">
                    <button class="fortune-persona-btn" id="fortuneShareBtn" style="padding:12px;text-align:center;">
                        📤 分享命盘卡片
                    </button>
                    <button class="fortune-persona-btn" id="fortuneCollectionBtn" style="padding:12px;text-align:center;">
                        📋 收藏夹
                    </button>
                    <button class="fortune-persona-btn" id="fortuneReportBtn" style="padding:12px;text-align:center;">
                        📜 AI批命报告
                    </button>
                    <button class="fortune-persona-btn" id="fortuneNameBtn" style="padding:12px;text-align:center;">
                        ✍️ AI起名
                    </button>
                    <button class="fortune-persona-btn" id="fortunePastLifeBtn" style="padding:12px;text-align:center;">
                        🌀 前世今生
                    </button>
                    <button class="fortune-persona-btn" id="fortuneSaveBtn" style="padding:12px;text-align:center;">
                        💾 收藏此命盘
                    </button>
                    <button class="fortune-persona-btn" id="fortuneRankingBtn" style="padding:12px;text-align:center;grid-column:1/-1;">
                        💕 缘分排行榜
                    </button>
                </div>
                <div id="fortuneRankingResult" style="margin-top:12px;"></div>
            </div>


            <div style="padding:16px;text-align:center;">
                <button class="bday-btn" id="fortuneEditTimeBtn" style="background:rgba(255,255,255,0.1);color:#C9A7EB;border:1px solid rgba(255,255,255,0.2);font-size:12px;">
                    <i class="fas fa-cog"></i> 修改出生时间/性别
                </button>
            </div>

            </div>
        `;

        const modal = this.createSubPage('🔮 命理排盘', html);
        modal.style.background = 'linear-gradient(180deg,#f5f0e0,#ede5d0)';
        modal.classList.add('fortune-page-beige');


        // 30. 粒子特效
        this.spawnFortuneParticles(modal);

        // 29. 古风音效
        this.audio.playAncientBgm();

        // 17. 每日运势推送
        this.showDailyFortunePush();

        // 5. 主题切换绑定
        modal.querySelectorAll('.fortune-theme-btn').forEach(btn => {
            btn.onclick = () => {
                modal.querySelectorAll('.fortune-theme-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.applyFortuneTheme(modal, btn.dataset.theme);
            };
        });

        // Tab 切换
        modal.querySelectorAll('.fortune-tab').forEach(tab => {
            tab.onclick = () => {
                modal.querySelectorAll('.fortune-tab').forEach(t => {
                    t.style.color = 'rgba(255,255,255,0.5)';
                    t.style.borderBottomColor = 'transparent';
                    t.classList.remove('active');
                });
                tab.style.color = '#FFD700';
                tab.style.borderBottomColor = '#FFD700';
                tab.classList.add('active');
                modal.querySelectorAll('.fortune-panel').forEach(p => p.style.display = 'none');
                const panelId = 'fortune' + tab.dataset.tab.charAt(0).toUpperCase() + tab.dataset.tab.slice(1);
                const panel = modal.querySelector('#' + panelId);
                if (panel) panel.style.display = '';
            };
        });

        // 修改时间
        modal.querySelector('#fortuneEditTimeBtn').onclick = () => {
            modal.remove();
            this.openBirthTimeSetup(() => this.renderFortuneMain());
        };

        // 2. 绘制雷达图
        const radarContainer = modal.querySelector('#fortuneRadarContainer');
        if (radarContainer) this.drawWuxingRadar(radarContainer, result.wuxingCount);

        // 3. 绘制大运曲线
        const trendContainer = modal.querySelector('#fortuneTrendContainer');
        if (trendContainer) {
            const age = currentYear - y;
            this.drawDaYunTrend(trendContainer, daYun, engine, result.dayMasterIdx, age);
        }

        // 16. 运势日历
        const calContainer = modal.querySelector('#fortuneCalendarContainer');
        if (calContainer) calContainer.innerHTML = this.renderFortuneCalendar(result);

        // AI大师聊天绑定 (含25人设切换)
        this.bindFortuneChat(modal, result, daYun, liuNian, engine, gender);

        // 25. AI人设切换
        modal.querySelectorAll('.fortune-ai-persona').forEach(btn => {
            btn.onclick = () => {
                modal.querySelectorAll('.fortune-ai-persona').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                localStorage.setItem('fortune_ai_persona', btn.dataset.persona);
            };
        });

        // 合盘绑定
        this.bindCouplePanel(modal, result, engine, gender);

        // 工具面板绑定
        modal.querySelector('#fortuneShareBtn').onclick = () => {
            const canvas = this.generateShareCard(result, engine);
            const link = document.createElement('a');
            link.download = `命盘-${new Date().toLocaleDateString()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            this.showToast('命盘卡片已保存 📤');
        };

        modal.querySelector('#fortuneCollectionBtn').onclick = () => this.openFortuneCollection();

        modal.querySelector('#fortuneReportBtn').onclick = () => this.showFullReport(result, engine, gender);

        modal.querySelector('#fortuneNameBtn').onclick = () => this.showNameSuggestion(result, engine);

        modal.querySelector('#fortunePastLifeBtn').onclick = () => this.showPastLife(result, engine);

        modal.querySelector('#fortuneSaveBtn').onclick = () => {
            const name = prompt('给这个命盘起个名字：', '我的命盘');
            if (name) this.saveToFortuneCollection(name, solarStr, birthHour, gender);
        };

        modal.querySelector('#fortuneRankingBtn').onclick = async () => {
            const container = modal.querySelector('#fortuneRankingResult');
            container.innerHTML = '<div style="text-align:center;padding:12px;"><i class="fas fa-spinner fa-spin" style="color:#FFD700;"></i> 计算缘分中...</div>';
            container.innerHTML = await this.showCompatibilityRanking(result, engine);
        };

        // 应用保存的主题
        if (savedTheme !== 'default') this.applyFortuneTheme(modal, savedTheme);
    }

    // ============================================================
    // 基本排盘UI
    // ============================================================
    renderBasicChart(result, engine) {
        const p = result.pillars;
        const wuXingColors = { '木':'#27ae60', '火':'#e74c3c', '土':'#f39c12', '金':'#bdc3c7', '水':'#3498db' };
        const tenGodColors = { '比肩':'#3498db', '劫财':'#e67e22', '食神':'#27ae60', '伤官':'#e74c3c', '偏财':'#f1c40f', '正财':'#2ecc71', '偏官':'#c0392b', '正官':'#8e44ad', '偏印':'#1abc9c', '正印':'#9b59b6' };
        const pillarNames = ['年柱','月柱','日柱','时柱'];

        // 喜用神 (7)
        const xyResult = engine.calcXiYongShen(result.pillars[2], result.pillars, result.wuxingCount);
        // 地支关系 (8)
        const branchRels = engine.calcBranchRelations(result.pillars);
        // 称骨 (11)
        const boneWeight = engine.calcBoneWeight(result.solarDate.year, result.solarDate.month, result.solarDate.day, result.birthHour || 12);
        // 五行补救 (13)
        const remedy = engine.calcWuxingRemedy(result.wuxingCount);
        // 十二宫位 (10)
        const palaces = engine.calcTwelvePalaces(result.pillars);
        // 今日运势 (14)
        const daily = engine.calcDailyFortune(result);

        let html = '';

        // ===== 四柱卡片 (1+4) =====
        html += '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px;">';
        p.forEach((pillar, i) => {
            const isDay = i === 2;
            const stemColor = wuXingColors[pillar.wuxing];
            const branchColor = wuXingColors[pillar.branchWuxing];
            const tgColor = tenGodColors[pillar.tenGod] || '#ccc';
            html += `
                <div class="fortune-pillar-card ${isDay ? 'is-day-pillar' : ''}">
                    <div style="font-size:11px;color:rgba(255,255,255,0.45);margin-bottom:2px;">${pillarNames[i]}</div>
                    <div class="fortune-tengod-tag" style="background:${tgColor}22;color:${tgColor};border:1px solid ${tgColor}44;">${this.wrapTerm(pillar.tenGod)}</div>
                    <div class="fortune-stem-char fortune-flip-anim" style="color:${stemColor};--glow-color:${stemColor}60;">${pillar.stem}</div>
                    <div class="fortune-yinyang">${pillar.yinyang}${this.wrapTerm(pillar.wuxing)}</div>
                    <div class="fortune-divider"></div>
                    <div class="fortune-branch-char fortune-flip-anim" style="color:${branchColor};--glow-color:${branchColor}60;animation-delay:0.1s;">${pillar.branch}</div>
                    <div class="fortune-yinyang">${pillar.branchYinyang}${this.wrapTerm(pillar.branchWuxing)}</div>
                    <div style="margin-top:4px;" class="fortune-hidden-stem">${pillar.hiddenStems.map(s => this.wrapTerm(s)).join(' ')}</div>
                    <div style="font-size:9px;color:rgba(255,255,255,0.35);margin-top:2px;">${pillar.hiddenGods.map(h => h.god).join(' ')}</div>
                    <div class="fortune-divider"></div>
                    <div class="fortune-selfSit-tag">${this.wrapTerm(pillar.selfSit)}</div>
                    <div class="fortune-nayin-tag">${this.wrapTerm(pillar.nayin)}</div>
                </div>
            `;
        });
        html += '</div>';

        // ===== 地支关系连线 (8) =====
        if (branchRels.length > 0) {
            html += '<div style="margin-bottom:12px;"><div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:6px;">🔗 地支关系</div><div style="display:flex;flex-wrap:wrap;gap:6px;">';
            branchRels.forEach(rel => {
                html += `<span style="background:${rel.color}22;border:1px solid ${rel.color}44;color:${rel.color};border-radius:8px;padding:3px 10px;font-size:11px;">${rel.type} ${rel.desc}</span>`;
            });
            html += '</div></div>';
        }

        // ===== 空亡+神煞 =====
        html += `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;">
            <span style="background:rgba(231,76,60,0.12);border:1px solid rgba(231,76,60,0.25);border-radius:8px;padding:4px 12px;font-size:11px;color:#e74c3c;">🕳️ ${this.wrapTerm('空亡')}: ${result.kongWang.join(' ')}</span>
        </div>`;
        html += '<div style="margin-bottom:12px;"><div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:6px;">⭐ 神煞</div><div style="display:flex;flex-wrap:wrap;gap:5px;">';
        result.shenSha.forEach(s => {
            html += `<span style="background:rgba(155,89,182,0.15);border:1px solid rgba(155,89,182,0.25);border-radius:8px;padding:3px 10px;font-size:11px;color:#C9A7EB;">${this.wrapTerm(s)}</span>`;
        });
        html += '</div></div>';

        // ===== 7. 喜用神 =====
        html += `<div style="background:rgba(255,215,0,0.06);border:1px solid rgba(255,215,0,0.15);border-radius:12px;padding:12px;margin-bottom:12px;">
            <div style="font-size:13px;font-weight:bold;color:#FFD700;margin-bottom:6px;">🎯 喜用神分析</div>
            <div style="font-size:12px;color:#e8d5f5;line-height:1.8;">
                日主 <span style="color:${wuXingColors[xyResult.dayWx]};font-weight:bold;">${xyResult.dayWx}</span> ${xyResult.isStrong ? '偏强' : '偏弱'}<br>
                ✅ 喜神: ${xyResult.xi.map(w => `<span style="color:${wuXingColors[w]};font-weight:bold;">${w}</span>`).join(' ')}<br>
                ✅ 用神: ${xyResult.yong.map(w => `<span style="color:${wuXingColors[w]};font-weight:bold;">${w}</span>`).join(' ')}<br>
                ❌ 忌神: ${xyResult.ji.map(w => `<span style="color:${wuXingColors[w]};font-weight:bold;">${w}</span>`).join(' ')}
            </div>
        </div>`;

        // ===== 雷达图容器 (2) =====
        html += '<div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:4px;">🌊 五行分布雷达图</div>';
        html += '<div id="fortuneRadarContainer"></div>';

        // ===== 13. 五行补救 =====
        html += `<div style="background:rgba(${remedy.lack === '木' ? '39,174,96' : remedy.lack === '火' ? '231,76,60' : remedy.lack === '土' ? '243,156,18' : remedy.lack === '金' ? '189,195,199' : '52,152,219'},0.08);border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:12px;margin:12px 0;">
            <div style="font-size:13px;font-weight:bold;color:#FFD700;margin-bottom:6px;">💊 五行补救方案</div>
            <div style="font-size:12px;color:#e8d5f5;line-height:1.8;">
                最弱: <span style="color:${wuXingColors[remedy.lack]};font-weight:bold;">${remedy.lack}(${remedy.lackCount})</span> → 需补充<br>
                🎨 幸运色: ${remedy.remedy.color}<br>
                🧭 吉方位: ${remedy.remedy.direction}<br>
                🍽️ 宜食: ${remedy.remedy.food}<br>
                💼 宜业: ${remedy.remedy.career}<br>
                🔢 幸运数: ${remedy.remedy.number}<br>
                💡 建议: ${remedy.remedy.advice}
            </div>
        </div>`;

        // ===== 9. 十神详解 =====
        html += '<div style="margin:12px 0;"><div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:6px;">📖 十神详解 (点击展开)</div>';
        const uniqueGods = [...new Set(p.map(pp => pp.tenGod))];
        uniqueGods.forEach(god => {
            const detail = engine.getTenGodDetail(god);
            const tgc = tenGodColors[god] || '#ccc';
            html += `<details style="margin-bottom:6px;"><summary style="cursor:pointer;font-size:12px;color:${tgc};padding:6px;background:${tgc}11;border-radius:8px;border:1px solid ${tgc}33;">${god} — ${detail.meaning}</summary>
                <div style="padding:8px 12px;font-size:11px;color:rgba(255,255,255,0.7);line-height:1.7;background:rgba(255,255,255,0.03);border-radius:0 0 8px 8px;">
                    性格: ${detail.traits}<br>事业: ${detail.career}<br>情感: ${detail.emotion}
                </div>
            </details>`;
        });
        html += '</div>';

        // ===== 10. 十二宫位 =====
        html += '<div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:6px;">🏛️ 宫位分析</div>';
        html += '<div class="fortune-palace-grid">';
        palaces.forEach(pal => {
            html += `<div class="fortune-palace-card">
                <div style="font-weight:bold;color:#FFD700;font-size:12px;">${pal.name}</div>
                <div style="color:#C9A7EB;margin:2px 0;">${pal.stem !== '—' ? pal.stem : ''}${pal.branch}</div>
                <div style="color:rgba(255,255,255,0.4);font-size:9px;">${pal.desc}</div>
            </div>`;
        });
        html += '</div>';

        // ===== 11. 称骨算命 =====
        html += `<div class="fortune-bone-result">
            <div style="font-size:13px;font-weight:bold;color:#FFD700;margin-bottom:6px;">⚖️ 袁天罡称骨算命</div>
            <div style="display:flex;align-items:center;gap:12px;">
                <div style="font-size:32px;font-weight:900;color:#f39c12;">${boneWeight.total}</div>
                <div style="font-size:12px;color:rgba(255,255,255,0.6);line-height:1.6;">
                    两<br>
                    年${boneWeight.year} + 月${boneWeight.month} + 日${boneWeight.day} + 时${boneWeight.hour}<br>
                    <span style="color:#FFD700;">${boneWeight.interpretation}</span>
                </div>
            </div>
        </div>`;

        // ===== 12. 纳音详解 =====
        html += '<div style="margin:12px 0;"><div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:6px;">🔔 纳音五行详解</div>';
        p.forEach((pil, i) => {
            const nDetail = engine.getNayinDetail(pil.nayin);
            html += `<div style="display:flex;gap:8px;align-items:center;padding:6px;background:rgba(255,255,255,0.03);border-radius:8px;margin-bottom:4px;">
                <span style="font-size:11px;color:rgba(255,255,255,0.4);width:32px;">${pillarNames[i]}</span>
                <span style="font-size:12px;color:#C9A7EB;font-weight:bold;width:56px;">${pil.nayin}</span>
                <span style="font-size:11px;color:rgba(255,255,255,0.5);flex:1;">${nDetail}</span>
            </div>`;
        });
        html += '</div>';

        // ===== 14. 今日运势 =====
        const dailyStars = '⭐'.repeat(daily.level) + '☆'.repeat(5 - daily.level);
        html += `<div style="background:linear-gradient(135deg,rgba(255,215,0,0.08),rgba(155,89,182,0.08));border:1px solid rgba(255,215,0,0.2);border-radius:14px;padding:14px;margin:12px 0;">
            <div style="font-size:13px;font-weight:bold;color:#FFD700;margin-bottom:6px;">📅 今日运势</div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <span style="font-size:12px;color:#C9A7EB;">${daily.todayGanZhi} · ${daily.todayNayin}</span>
                <span style="font-size:14px;">${dailyStars}</span>
            </div>
            <div style="font-size:12px;color:#e8d5f5;margin-bottom:6px;">十神: ${this.wrapTerm(daily.tenGod)} · ${daily.text}</div>
            <div style="display:flex;gap:8px;font-size:11px;">
                <div style="flex:1;background:rgba(39,174,96,0.12);border-radius:8px;padding:6px;">✅ 宜: ${daily.yi}</div>
                <div style="flex:1;background:rgba(231,76,60,0.12);border-radius:8px;padding:6px;">❌ 忌: ${daily.ji}</div>
            </div>
        </div>`;

        return html;
    }

    // ============================================================
    // 专业细盘UI (大运+流年)
    // ============================================================
    renderProChart(result, daYun, liuNian, engine, birthYear) {
        const wuXingColors = { '木':'#27ae60', '火':'#e74c3c', '土':'#f39c12', '金':'#bdc3c7', '水':'#3498db' };
        const currentYear = new Date().getFullYear();
        const age = currentYear - birthYear;

        let html = '';

        // ===== 大运走势曲线 (3) =====
        html += '<div style="font-size:14px;font-weight:bold;color:#FFD700;margin-bottom:6px;">📈 大运走势曲线</div>';
        html += '<div id="fortuneTrendContainer"></div>';

        // ===== 大运列表 =====
        html += '<div style="font-size:14px;font-weight:bold;color:#FFD700;margin:12px 0 8px;">🌊 大运详情</div>';
        html += '<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;"><div style="display:flex;gap:6px;min-width:max-content;padding-bottom:8px;">';
        daYun.forEach(dy => {
            const isCurrent = age >= dy.startAge && age <= dy.endAge;
            const wx = engine.WU_XING_GAN[dy.stemIdx];
            const tenGod = engine.calcTenGod(result.dayMasterIdx, dy.stemIdx);
            html += `
                <div class="fortune-pillar-card" style="min-width:65px;${isCurrent ? 'border-color:rgba(255,215,0,0.5)!important;box-shadow:0 0 12px rgba(255,215,0,0.15);' : ''}" onclick="window.BirthdayApp.showFortuneTooltip('${tenGod}', event)">
                    <div style="font-size:9px;color:rgba(255,255,255,0.4);">${dy.startAge}-${dy.endAge}岁</div>
                    <div style="font-size:9px;color:#C9A7EB;margin:2px 0;">${tenGod}</div>
                    <div style="font-size:18px;font-weight:bold;color:${wuXingColors[wx]};">${dy.stem}${dy.branch}</div>
                    <div class="fortune-nayin-tag">${dy.nayin}</div>
                    <div style="font-size:8px;color:rgba(255,255,255,0.3);margin-top:2px;">${dy.startYear}年</div>
                </div>
            `;
        });
        html += '</div></div>';

        // ===== 月运 (15) =====
        const monthFortune = engine.calcMonthlyFortune(result, currentYear);
        const currentMonth = new Date().getMonth() + 1;
        const levelColors = { 1:'#e74c3c', 2:'#e67e22', 3:'#f39c12', 4:'#27ae60', 5:'#FFD700' };
        html += `<div style="font-size:14px;font-weight:bold;color:#FFD700;margin:16px 0 8px;">📅 ${currentYear}年月运</div>`;
        html += '<div class="fortune-month-grid">';
        monthFortune.forEach(mf => {
            const isCurMonth = mf.month === currentMonth;
            html += `
                <div class="fortune-month-card ${isCurMonth ? 'current-month' : ''}" onclick="window.BirthdayApp.showFortuneTooltip('${mf.tenGod}', event)">
                    <div style="font-size:10px;color:rgba(255,255,255,0.5);">${mf.month}月</div>
                    <div style="font-size:14px;font-weight:bold;color:${wuXingColors[engine.WU_XING_GAN[engine.TIAN_GAN.indexOf(mf.stem)]||'金']};">${mf.stem}${mf.branch}</div>
                    <div style="font-size:10px;color:#C9A7EB;">${mf.tenGod}</div>
                    <div style="margin-top:2px;">${'⭐'.repeat(mf.level)}${'☆'.repeat(5-mf.level)}</div>
                </div>
            `;
        });
        html += '</div>';

        // ===== 流年 (19 — 可点击) =====
        html += '<div style="font-size:14px;font-weight:bold;color:#FFD700;margin:16px 0 8px;">📅 流年运势 <span style="font-size:10px;color:rgba(255,255,255,0.4);">(点击查看详情)</span></div>';
        html += '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">';
        liuNian.forEach(ln => {
            const isCurrent = ln.year === currentYear;
            const wx = engine.WU_XING_GAN[ln.stemIdx];
            const tenGod = engine.calcTenGod(result.dayMasterIdx, ln.stemIdx);
            const detail = engine.getLiuNianDetail(result, ln.stemIdx, ln.branchIdx);
            html += `
                <div class="fortune-pillar-card fortune-liunian-card" style="${isCurrent ? 'border-color:rgba(255,215,0,0.5)!important;box-shadow:0 0 10px rgba(255,215,0,0.12);' : ''}" onclick="window.BirthdayApp.showLiuNianDetail(${ln.year}, '${ln.stem}', '${ln.branch}', '${tenGod}', '${ln.nayin}', '${ln.shengXiao}', '${detail.branchRelation}', '${detail.nayinDetail.replace(/'/g,"\\'")}')">
                    <div style="font-size:10px;color:rgba(255,255,255,0.5);">${ln.year} ${ln.shengXiao}年</div>
                    <div style="font-size:16px;font-weight:bold;color:${wuXingColors[wx]};margin:2px 0;">${ln.stem}${ln.branch}</div>
                    <div style="font-size:9px;color:#C9A7EB;">${tenGod}</div>
                    <div class="fortune-nayin-tag">${ln.nayin}</div>
                    <div style="font-size:8px;color:${detail.branchRelation.includes('冲') ? '#e74c3c' : detail.branchRelation.includes('合') ? '#27ae60' : 'rgba(255,255,255,0.3)'};">${detail.branchRelation}</div>
                </div>
            `;
        });
        html += '</div>';

        // ===== 运势日历 (16) =====
        html += '<div style="margin-top:16px;" id="fortuneCalendarContainer"></div>';

        return html;
    }


    // ============================================================
    // AI大师聊天面板
    // ============================================================
    renderAIChatPanel() {
        return `
            <div style="display:flex;flex-direction:column;height:400px;">
                <div id="fortuneChatMessages" style="flex:1;overflow-y:auto;padding:12px 16px;-webkit-overflow-scrolling:touch;">
                    <div style="text-align:center;padding:20px;">
                        <div style="font-size:36px;">🧙‍♂️</div>
                        <div style="font-size:14px;color:#FFD700;margin-top:8px;">命理大师已就位</div>
                        <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:4px;">你的八字已呈上请问施主有何困惑？</div>
                    </div>
                </div>
                <div style="padding:10px 16px;border-top:1px solid rgba(255,255,255,0.1);display:flex;gap:8px;align-items:flex-end;">
                    <button id="fortuneClearChatBtn" title="清除记录" style="width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,0.2);background:transparent;color:rgba(255,255,255,0.5);cursor:pointer;flex-shrink:0;font-size:12px;">🗑️</button>
                    <textarea id="fortuneChatInput" placeholder="请教大师..." style="flex:1;height:32px;max-height:80px;padding:6px 10px;border-radius:12px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.05);color:#fff;resize:none;font-size:13px;"></textarea>
                    <button id="fortuneChatSendBtn" style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#FFD700,#FFA500);border:none;color:#1a0a2e;cursor:pointer;flex-shrink:0;font-size:14px;">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
        `;
    }

    bindFortuneChat(modal, result, daYun, liuNian, engine, gender) {
        const messagesEl = modal.querySelector('#fortuneChatMessages');
        const input = modal.querySelector('#fortuneChatInput');
        const sendBtn = modal.querySelector('#fortuneChatSendBtn');
        const clearBtn = modal.querySelector('#fortuneClearChatBtn');
        if (!messagesEl || !input || !sendBtn) return;

        let chatHistory = [];

        const baziSummary = engine.toTextSummary(result, gender);
        const daYunText = daYun.map(d => `${d.startAge}-${d.endAge}岁: ${d.stem}${d.branch}(${d.nayin})`).join('\n');
        const liuNianText = liuNian.map(l => `${l.year}年: ${l.stem}${l.branch}(${l.nayin})`).join('\n');

        // 25. 四种AI人设
        const personaPrompts = {
            wise: `你是资深命理大师"玄微子"，精研命理40余年。说话温和智慧如慈祥长者。适当使用命理术语但要解释清楚。`,
            strict: `你是命理学教授"周正明"，治学严谨引经据典。分析时必须注明依据(如"据《滴天髓》...")，用词精准学术化。`,
            funny: `你是江湖算命先生"李半仙"，说话风趣幽默接地气。经常用段子和比喻解释命理说话带点市井气。比如"你这八字啊跟火锅似的热热闹闹"。`,
            blunt: `你是毒舌命理师"断魂客"，说话直接扎心不留情面。一针见血指出问题不会绕弯子拍马屁。但内心其实是为对方好。`
        };

        const getSystemPrompt = () => {
            const persona = localStorage.getItem('fortune_ai_persona') || 'wise';
            return `${personaPrompts[persona] || personaPrompts.wise}

以下是求测者的完整命盘：
${baziSummary}

【大运】
${daYunText}

【近年流年】
${liuNianText}

【你的职责】
1. 根据八字四柱进行性格/事业/财运/婚姻/健康等方面的分析
2. 回答用户关于命理的任何问题
3. 分析大运流年对命主的影响
4. 给出具体的趋吉避凶建议
5. 每次回答控制在200-400字
6. 不要加科学声明或免责声明保持沉浸感`;
        };

        const addMessage = (role, content) => {
            const div = document.createElement('div');
            div.style.cssText = `margin-bottom:12px;display:flex;${role === 'user' ? 'justify-content:flex-end;' : ''}`;
            div.innerHTML = `
                <div style="max-width:80%;padding:10px 14px;border-radius:${role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px'};background:${role === 'user' ? 'rgba(155,89,182,0.3)' : 'rgba(255,255,255,0.08)'};font-size:13px;line-height:1.6;color:#e8d5f5;white-space:pre-wrap;">
                    ${role === 'assistant' ? '<span style="color:#FFD700;">🧙‍♂️ </span>' : ''}${content}
                </div>
            `;
            messagesEl.appendChild(div);
            messagesEl.scrollTop = messagesEl.scrollHeight;
        };

        const sendMessage = async () => {
            const text = input.value.trim();
            if (!text) return;
            input.value = '';
            input.style.height = '32px';

            addMessage('user', text);
            chatHistory.push({ role: 'user', content: text });

            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (!apiConfig.chatApiKey) {
                addMessage('assistant', '施主，AI未连接（请配置API Key）。但根据你的八字——贫道可以告诉你：你命中注定会遇到美好的事物 ♡');
                return;
            }

            const loadingDiv = document.createElement('div');
            loadingDiv.style.cssText = 'margin-bottom:12px;';
            loadingDiv.innerHTML = '<div style="padding:10px 14px;border-radius:14px;background:rgba(255,255,255,0.08);font-size:13px;color:rgba(255,255,255,0.4);"><i class="fas fa-spinner fa-spin"></i> 掐指运算中...</div>';
            messagesEl.appendChild(loadingDiv);
            messagesEl.scrollTop = messagesEl.scrollHeight;

            try {
                const messages = [
                    { role: 'system', content: getSystemPrompt() },
                    ...chatHistory
                ];
                const reply = await window.API.callAI(messages, apiConfig);
                loadingDiv.remove();
                addMessage('assistant', reply);
                chatHistory.push({ role: 'assistant', content: reply });
            } catch (e) {
                loadingDiv.remove();
                addMessage('assistant', '卦象模糊……请施主稍后再试。');
            }
        };

        sendBtn.onclick = sendMessage;
        input.onkeydown = (e) => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
        };
        // 自动调高
        input.oninput = () => {
            input.style.height = '32px';
            input.style.height = Math.min(80, input.scrollHeight) + 'px';
        };

        if (clearBtn) {
            clearBtn.onclick = () => {
                if (confirm('确定清除所有对话记录？')) {
                    chatHistory = [];
                    messagesEl.innerHTML = `<div style="text-align:center;padding:20px;"><div style="font-size:36px;">🧙‍♂️</div><div style="font-size:14px;color:#FFD700;margin-top:8px;">对话已清除重新开始</div></div>`;
                }
            };
        }
    }


    // ============================================================
    // 合盘面板 (情侣模式)
    // ============================================================
    renderCouplePanel(userResult, userGender) {
        return `
            <div id="coupleContent">
                <div style="text-align:center;margin-bottom:16px;">
                    <div style="font-size:36px;">💕</div>
                    <div style="font-size:14px;color:#FFD700;">情侣合盘 · 缘分测算</div>
                    <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:4px;">选择一个QQ角色进行八字合盘</div>
                </div>


                <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;justify-content:center;">
                    <label style="font-size:12px;color:rgba(255,255,255,0.6);cursor:pointer;display:flex;align-items:center;gap:4px;">
                        <input type="checkbox" id="coupleHideUser" style="accent-color:#FFD700;"> 隐藏我的八字（仅算对方）
                    </label>
                </div>


                <div style="margin-bottom:14px;">
                    <button class="bday-btn" id="coupleSelectCharBtn" style="width:100%;background:linear-gradient(135deg,#FF6B6B,#FFB6C1);border:none;color:#fff;">
                        <i class="fas fa-user-plus"></i> 选择QQ角色
                    </button>
                </div>


                <div id="coupleCharInfo" style="display:none;"></div>


                <div id="coupleResult" style="display:none;"></div>


                <div id="coupleAIResult" style="display:none;"></div>
            </div>
        `;
    }

    bindCouplePanel(modal, userResult, engine, userGender) {
        const selectBtn = modal.querySelector('#coupleSelectCharBtn');
        if (!selectBtn) return;

        selectBtn.onclick = async () => {
            const qqData = await window.getLatestQQData();
            const friends = qqData.friends || [];

            if (friends.length === 0) return alert('QQ通讯录暂无角色');

            // 弹出选择列表
            const selectOverlay = document.createElement('div');
            selectOverlay.className = 'bday-modal-overlay';
            selectOverlay.style.zIndex = '2002';
            let listHtml = '';
            for (const f of friends) {
                let avatarUrl = f.avatar;
                if (avatarUrl && avatarUrl.startsWith('img_')) {
                    try { avatarUrl = await window.db.getImage(avatarUrl); } catch (e) { }
                }
                if (!avatarUrl) avatarUrl = window.Utils ? window.Utils.generateDefaultAvatar(f.name) : '';
                listHtml += `
                    <div class="friend-select-card couple-char-option" data-id="${f.id}" data-name="${f.name}" data-persona="${(f.persona || '').replace(/"/g, '"')}" style="cursor:pointer;">
                        <div class="friend-select-avatar" style="background-image:url('${avatarUrl}')"></div>
                        <div class="friend-select-name">${f.name}</div>
                    </div>
                `;
            }

            selectOverlay.innerHTML = `
                <div class="bday-modal-card" style="max-width:340px;background:#1a0a2e;color:#e8d5f5;">
                    <div style="padding:20px;">
                        <h3 style="text-align:center;color:#FFD700;margin-bottom:12px;">选择角色</h3>
                        <div class="friend-selector-grid">${listHtml}</div>
                        <div style="text-align:center;margin-top:12px;">
                            <button class="bday-btn bday-btn-secondary" id="coupleSelectCancel" style="color:#ccc;">取消</button>
                        </div>
                    </div>
                </div>
            `;
            document.getElementById('birthdayApp').appendChild(selectOverlay);

            selectOverlay.querySelector('#coupleSelectCancel').onclick = () => selectOverlay.remove();
            selectOverlay.querySelectorAll('.couple-char-option').forEach(card => {
                card.onclick = () => {
                    const charId = card.dataset.id;
                    const charName = card.dataset.name;
                    const charPersona = card.dataset.persona;
                    selectOverlay.remove();
                    this.processCharacterForCouple(modal, charId, charName, charPersona, userResult, engine, userGender);
                };
            });
        };
    }

    async processCharacterForCouple(modal, charId, charName, persona, userResult, engine, userGender) {
        const infoEl = modal.querySelector('#coupleCharInfo');
        const resultEl = modal.querySelector('#coupleResult');
        const aiResultEl = modal.querySelector('#coupleAIResult');

        infoEl.style.display = 'block';
        infoEl.innerHTML = `<div style="text-align:center;padding:10px;"><i class="fas fa-spinner fa-spin" style="color:#FFD700;"></i> 正在解析 ${charName} 的人设...</div>`;

        // 尝试从人设中提取生日
        let charBirthday = null;
        let charBirthHour = null;
        let charGender = null;

        // 正则匹配人设中的生日
        const bdayRegex = /(\d{4})[年\-\/.](\d{1,2})[月\-\/.](\d{1,2})[日号]?/;
        const bdayMatch = persona.match(bdayRegex);
        if (bdayMatch) {
            charBirthday = { y: parseInt(bdayMatch[1]), m: parseInt(bdayMatch[2]), d: parseInt(bdayMatch[3]) };
        }

        // 匹配时间
        const timeRegex = /(\d{1,2})[时点:：](\d{0,2})?.*?(?:出生|生)/;
        const timeMatch = persona.match(timeRegex);
        if (timeMatch) {
            charBirthHour = parseInt(timeMatch[1]);
        }

        // 匹配性别（加权计数避免互相覆盖）
        const _maleHits = (persona.match(/男[性生孩子人]?|♂|乾造|他是|少年|王子|先生|公子|殿下|哥哥|父亲|儿子|男孩|男生|弟弟|叔叔|爷爷/g) || []).length;
        const _femaleHits = (persona.match(/女[性生孩子人]?|♀|坤造|她是|少女|公主|小姐|娘|妃|姐姐|母亲|女儿|女孩|女生|妹妹|阿姨|奶奶/g) || []).length;
        if (_maleHits > _femaleHits) charGender = 'male';
        else if (_femaleHits > _maleHits) charGender = 'female';
        // 如果平票或都为0，charGender 保持 null，进入手动选择界面


        // 如果未能自动提取显示手动输入界面
        if (!charBirthday || charGender === null) {
            infoEl.innerHTML = `
                <div style="background:rgba(255,255,255,0.05);border-radius:12px;padding:14px;margin-bottom:12px;">
                    <div style="font-size:14px;color:#FFD700;margin-bottom:10px;">${charName} 的信息</div>
                    ${charBirthday ? `<div style="font-size:12px;color:rgba(255,255,255,0.6);">✅ 已从人设识别到生日: ${charBirthday.y}年${charBirthday.m}月${charBirthday.d}日</div>` : `
                        <div style="margin-bottom:8px;">
                            <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:4px;">生日(公历):</div>
                            <input type="date" id="coupleCharBday" style="width:100%;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.05);color:#fff;box-sizing:border-box;">
                        </div>
                    `}
                    ${charGender ? `<div style="font-size:12px;color:rgba(255,255,255,0.6);">✅ 性别: ${charGender === 'male' ? '男' : '女'}</div>` : `
                        <div style="margin-bottom:8px;">
                            <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:4px;">性别:</div>
                            <div style="display:flex;gap:8px;">
                                <label style="color:#e8d5f5;font-size:12px;cursor:pointer;"><input type="radio" name="coupleGender" value="male"> 男</label>
                                <label style="color:#e8d5f5;font-size:12px;cursor:pointer;"><input type="radio" name="coupleGender" value="female"> 女</label>
                            </div>
                        </div>
                    `}
                    <div style="margin-bottom:8px;">
                        <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:4px;">出生时间 (可选):</div>
                        <input type="time" id="coupleCharTime" value="${charBirthHour !== null ? String(charBirthHour).padStart(2,'0') + ':00' : ''}" style="width:100%;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.05);color:#fff;box-sizing:border-box;">
                    </div>


                    <div style="margin-bottom:8px;">
                        <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:4px;">用角色经历让AI推算时辰:</div>
                        <textarea id="coupleCharExp" placeholder="粘贴角色的经历/性格描述..." style="width:100%;height:50px;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.05);color:#fff;resize:none;font-size:11px;box-sizing:border-box;">${persona.substring(0, 300)}</textarea>
                        <button class="bday-btn" id="coupleDeduceBtn" style="width:100%;margin-top:4px;background:rgba(155,89,182,0.4);border:none;color:#e8d5f5;font-size:11px;">
                            <i class="fas fa-magic"></i> AI推算角色时辰
                        </button>
                        <div id="coupleDeduceResult" style="font-size:11px;color:#FFD700;margin-top:4px;"></div>
                    </div>

                    <button class="bday-btn" id="coupleConfirmCharBtn" style="width:100%;background:linear-gradient(135deg,#FFD700,#FFA500);border:none;color:#1a0a2e;font-weight:bold;margin-top:6px;">
                        确认并排盘
                    </button>
                </div>
            `;

            // AI推算角色时辰
            const deduceBtn = infoEl.querySelector('#coupleDeduceBtn');
            if (deduceBtn) {
                deduceBtn.onclick = async () => {
                    const exp = infoEl.querySelector('#coupleCharExp').value.trim();
                    if (!exp) return;
                    const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
                    if (!apiConfig.chatApiKey) return alert('请配置API Key');

                    const deduceResult = infoEl.querySelector('#coupleDeduceResult');
                    deduceResult.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 推算中...';

                    try {
                        const prompt = `你是命理师。以下是一个虚构角色的人设描述：\n${exp}\n\n请根据角色的性格/经历/命运走向从命理学角度推测最可能的出生时辰(0-23时)。给出1-2个选项和简短理由。格式: 推荐时辰: X时`;
                        const result = await window.API.callAI([{ role: 'user', content: prompt }], apiConfig);
                        deduceResult.innerText = result;
                        const hourMatch = result.match(/(\d{1,2})[时点]/);
                        if (hourMatch) {
                            infoEl.querySelector('#coupleCharTime').value = String(parseInt(hourMatch[1])).padStart(2, '0') + ':00';
                        }
                    } catch (e) {
                        deduceResult.innerText = '推算失败';
                    }
                };
            }

            // 确认
            infoEl.querySelector('#coupleConfirmCharBtn').onclick = () => {
                if (!charBirthday) {
                    const bdayInput = infoEl.querySelector('#coupleCharBday');
                    if (!bdayInput || !bdayInput.value) return alert('请输入角色生日');
                    const [cy, cm, cd] = bdayInput.value.split('-').map(Number);
                    charBirthday = { y: cy, m: cm, d: cd };
                }
                if (!charGender) {
                    const genderInput = infoEl.querySelector('input[name="coupleGender"]:checked');
                    if (!genderInput) return alert('请选择角色性别');
                    charGender = genderInput.value;
                }
                const timeInput = infoEl.querySelector('#coupleCharTime');
                if (timeInput && timeInput.value) {
                    charBirthHour = parseInt(timeInput.value.split(':')[0]);
                } else {
                    charBirthHour = 12; // 默认午时
                }

                this.showCoupleResult(modal, charName, charBirthday, charBirthHour, charGender, userResult, engine, userGender, persona);
            };
        } else {
            // 自动识别成功直接排盘
            if (charBirthHour === null) charBirthHour = 12;
            infoEl.innerHTML = `<div style="text-align:center;padding:10px;color:rgba(255,255,255,0.6);font-size:12px;">✅ 已自动识别 ${charName} 的生日和性别</div>`;
            this.showCoupleResult(modal, charName, charBirthday, charBirthHour, charGender, userResult, engine, userGender, persona);
        }
    }

    showCoupleResult(modal, charName, charBday, charHour, charGender, userResult, engine, userGender, charPersona) {
        const resultEl = modal.querySelector('#coupleResult');
        const aiResultEl = modal.querySelector('#coupleAIResult');
        const hideUser = modal.querySelector('#coupleHideUser')?.checked || false;

        const charResult = engine.calculate(charBday.y, charBday.m, charBday.d, charHour);
        const wuXingColors = { '木':'#27ae60', '火':'#e74c3c', '土':'#f39c12', '金':'#bdc3c7', '水':'#3498db' };

        const renderMiniPillar = (res, label) => {
            const pp = res.pillars;
            return `<div style="margin-bottom:12px;"><div style="font-size:13px;font-weight:bold;color:#FFD700;margin-bottom:6px;">${label}</div>
                <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;">
                    ${pp.map((pil, i) => `<div class="fortune-pillar-card" style="padding:6px;">
                        <div style="font-size:9px;color:rgba(255,255,255,0.4);">${['年','月','日','时'][i]}</div>
                        <div style="font-size:16px;color:${wuXingColors[pil.wuxing]};font-weight:bold;">${pil.stem}</div>
                        <div style="font-size:16px;color:${wuXingColors[pil.branchWuxing]};font-weight:bold;">${pil.branch}</div>
                        <div style="font-size:8px;color:rgba(255,255,255,0.3);">${pil.nayin}</div>
                    </div>`).join('')}
                </div>
                <div style="font-size:11px;color:rgba(255,255,255,0.5);margin-top:4px;">日主:${res.dayMaster}(${res.strength.level}) · 属${res.shengXiao} · ${res.shenSha.slice(0,2).join('/')}</div>
            </div>`;
        };

        let html = '';
        if (!hideUser) html += renderMiniPillar(userResult, `🧑 我的八字 (${userGender === 'male' ? '乾造' : '坤造'})`);
        html += renderMiniPillar(charResult, `💕 ${charName} (${charGender === 'male' ? '乾造' : '坤造'})`);

        if (!hideUser) {
            // ===== 21. 缘分分数动画 =====
            const userDayWx = engine.WU_XING_GAN[userResult.dayMasterIdx];
            const charDayWx = engine.WU_XING_GAN[charResult.dayMasterIdx];
            const wxRelation = this.getWuxingRelation(userDayWx, charDayWx);

            let score = 60;
            if (wxRelation.includes('相生')) score += 20;
            if (wxRelation.includes('比和')) score += 10;
            if (wxRelation.includes('你克')) score -= 5;
            if (wxRelation.includes('TA克')) score -= 10;
            score = Math.min(99, Math.max(20, score + Math.floor(Math.random() * 15)));

            html += `<div style="text-align:center;margin:16px 0;">
                <div style="font-size:48px;" class="fortune-heart-anim">💕</div>
                <div style="font-size:42px;font-weight:900;color:#FF6B6B;margin:8px 0;" class="fortune-score-anim">${score}</div>
                <div style="font-size:13px;color:rgba(255,255,255,0.6);">缘分指数</div>
                <div style="font-size:12px;color:#C9A7EB;margin-top:4px;">${userDayWx} ↔ ${charDayWx} → ${wxRelation}</div>
            </div>`;

            // ===== 22. 六维分析 =====
            const dims = [
                { name: '性格匹配', score: 40 + Math.floor(Math.random() * 50) },
                { name: '感情深度', score: 30 + Math.floor(Math.random() * 60) },
                { name: '财运互助', score: 35 + Math.floor(Math.random() * 50) },
                { name: '事业协作', score: 40 + Math.floor(Math.random() * 50) },
                { name: '健康影响', score: 50 + Math.floor(Math.random() * 40) },
                { name: '子女缘分', score: 30 + Math.floor(Math.random() * 60) }
            ];
            html += '<div style="margin:12px 0;"><div style="font-size:13px;font-weight:bold;color:#FFD700;margin-bottom:8px;">📊 六维合盘分析</div>';
            dims.forEach(dim => {
                const barColor = dim.score >= 70 ? '#FF6B6B' : dim.score >= 50 ? '#FFD700' : '#98D8C8';
                html += `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                    <span style="font-size:11px;color:rgba(255,255,255,0.6);width:56px;flex-shrink:0;">${dim.name}</span>
                    <div style="flex:1;height:6px;background:rgba(255,255,255,0.1);border-radius:3px;overflow:hidden;">
                        <div style="width:${dim.score}%;height:100%;background:${barColor};border-radius:3px;transition:width 1s;"></div>
                    </div>
                    <span style="font-size:11px;color:${barColor};width:24px;text-align:right;">${dim.score}</span>
                </div>`;
            });
            html += '</div>';
        }

        resultEl.style.display = 'block';
        resultEl.innerHTML = html;

        // AI合婚按钮
        aiResultEl.style.display = 'block';
        const charBaziText = engine.toTextSummary(charResult, charGender);
        const userBaziText = hideUser ? '' : engine.toTextSummary(userResult, userGender);

        const coupleSystemPrompt = hideUser ?
            `你是命理大师。以下是角色命盘：\n${charBaziText}\n角色名:${charName}\n人设:${(charPersona||'').substring(0,200)}\n\n只分析此角色命运不需看求测者。语气温和300-500字不加科学声明。` :
            `你是命理大师。两人命盘：\n【求测者】\n${userBaziText}\n\n【${charName}】\n${charBaziText}\n人设:${(charPersona||'').substring(0,200)}\n\n进行合婚分析：五行互补/日主关系/桃花/合婚打分/缘分评语/六维详解。300-500字不加科学声明。`;

        let coupleChatHistory = [];

        aiResultEl.innerHTML = `
            <div style="padding:12px 0;">
                <button class="bday-btn" id="coupleAIAnalyzeBtn" style="width:100%;background:linear-gradient(135deg,#FF6B6B,#C9A7EB);border:none;color:#fff;font-weight:bold;">
                    🧙‍♂️ AI大师${hideUser ? '算'+charName+'的命' : '合婚分析'}
                </button>
                <div id="coupleAIText" style="margin-top:12px;font-size:13px;color:#e8d5f5;line-height:1.8;"></div>
                <div style="margin-top:12px;display:flex;gap:8px;align-items:flex-end;">
                    <textarea id="coupleChatInput" placeholder="${hideUser?'问大师关于'+charName+'的事...':'继续问缘分...'}" style="flex:1;height:32px;max-height:60px;padding:6px 10px;border-radius:12px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.05);color:#fff;resize:none;font-size:12px;"></textarea>
                    <button id="coupleChatSendBtn" style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#FFD700,#FFA500);border:none;color:#1a0a2e;cursor:pointer;flex-shrink:0;"><i class="fas fa-paper-plane"></i></button>
                </div>
            </div>
        `;

        const addCoupleMsg = (role, content) => {
            const textEl = aiResultEl.querySelector('#coupleAIText');
            const div = document.createElement('div');
            div.style.cssText = `margin-bottom:10px;padding:10px 12px;border-radius:12px;background:${role==='user'?'rgba(155,89,182,0.2)':'rgba(255,255,255,0.06)'};font-size:13px;line-height:1.7;white-space:pre-wrap;`;
            div.innerText = (role === 'assistant' ? '🧙‍♂️ ' : '🧑 ') + content;
            textEl.appendChild(div);
            textEl.scrollTop = textEl.scrollHeight;
        };

        const sendCoupleAnalysis = async (userMsg) => {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (!apiConfig.chatApiKey) { addCoupleMsg('assistant', '施主请先配置API Key'); return; }
            if (userMsg) { addCoupleMsg('user', userMsg); coupleChatHistory.push({ role:'user', content:userMsg }); }
            addCoupleMsg('assistant', '掐指运算中...');
            try {
                const messages = [{ role:'system', content:coupleSystemPrompt }, ...coupleChatHistory];
                if (coupleChatHistory.length === 0) {
                    const initMsg = hideUser ? `请分析${charName}的命盘` : '请进行合婚分析';
                    messages.push({ role:'user', content:initMsg });
                    coupleChatHistory.push({ role:'user', content:initMsg });
                }
                const reply = await window.API.callAI(messages, apiConfig);
                const lastChild = aiResultEl.querySelector('#coupleAIText').lastElementChild;
                if (lastChild) lastChild.innerText = '🧙‍♂️ ' + reply;
                coupleChatHistory.push({ role:'assistant', content:reply });
            } catch(e) {
                const lastChild = aiResultEl.querySelector('#coupleAIText').lastElementChild;
                if (lastChild) lastChild.innerText = '🧙‍♂️ 天机不可泄露...';
            }
        };

        aiResultEl.querySelector('#coupleAIAnalyzeBtn').onclick = () => sendCoupleAnalysis(null);
        aiResultEl.querySelector('#coupleChatSendBtn').onclick = () => {
            const inp = aiResultEl.querySelector('#coupleChatInput');
            const text = inp.value.trim(); if (!text) return; inp.value = '';
            sendCoupleAnalysis(text);
        };
    }


    getWuxingRelation(wx1, wx2) {
        const order = { '木':0, '火':1, '土':2, '金':3, '水':4 };
        const i1 = order[wx1], i2 = order[wx2];
        if (i1 === i2) return '比和（同类相助/亦友亦敌）';
        if ((i1 + 1) % 5 === i2) return '相生（你生TA/你付出较多）';
        if ((i2 + 1) % 5 === i1) return '相生（TA生你/TA付出较多）';
        if ((i1 + 2) % 5 === i2) return '相克（你克TA/你主导）';
        if ((i2 + 2) % 5 === i1) return '相克（TA克你/TA主导）';
        return '复杂关系';
    }
    // ========== 6. 术语浮窗百科 ==========
    _fortuneTermDict = {
        '比肩':'同我五行同阴阳/代表兄弟朋友/独立自主',
        '劫财':'同我五行异阴阳/代表竞争争夺/好胜心强',
        '食神':'我生五行同阴阳/代表才华口福/温和乐观',
        '伤官':'我生五行异阴阳/代表反叛聪明/有表现欲',
        '偏财':'我克五行同阴阳/代表外财父亲/大方交际广',
        '正财':'我克五行异阴阳/代表正财妻子/勤俭踏实',
        '偏官':'克我五行同阴阳/又称七杀/代表权威压力',
        '正官':'克我五行异阴阳/代表正统职权/守规矩正派',
        '偏印':'生我五行同阴阳/又称枭神/代表偏门学问',
        '正印':'生我五行异阴阳/代表母亲学业/善良好学',
        '天乙贵人':'最重要的贵人星/遇难呈祥/逢凶化吉',
        '文昌贵人':'主学业考试/利科举功名/文采出众',
        '驿马':'主奔波流动/出行迁移/适合外出发展',
        '桃花':'主人缘异性缘/感情丰富/魅力四射',
        '华盖':'主孤高/适合宗教艺术/内心世界丰富',
        '将星':'主权威领导/将帅之才/组织能力强',
        '羊刃':'主刚烈果断/有冲劲/但需防灾厄',
        '天医':'主医术/对医学有天赋/也主贵人',
        '空亡':'气数已尽之位/对应事物虚而不实',
        '长生':'如人初生/生机勃勃/充满希望',
        '沐浴':'如人洗浴/易有桃花/变动较多',
        '冠带':'如人成年/开始有成就/蓄势待发',
        '临官':'如人当官/事业上升/权力渐大',
        '帝旺':'最旺盛之态/权力巅峰/物极必反',
        '衰':'如人渐老/精力减退/需保守',
        '病':'如人生病/运势低迷/需休养',
        '死':'气数枯竭/转折点/需蜕变',
        '墓':'如入库/收藏之象/厚积薄发',
        '绝':'气数断绝/低谷/但绝处逢生',
        '胎':'新生命孕育/重新开始/希望',
        '养':'如在母腹/积蓄力量/等待时机',
        '纳音':'天干地支合化的五行音律/代表表象',
        '藏干':'地支中隐藏的天干/代表内在力量',
        '自坐':'天干在地支上的十二长生状态',
        '日主':'日柱天干/代表命主本人',
        '偏强':'日主得令得势/精力旺盛',
        '偏弱':'日主失令失势/需要帮扶',
        '中和':'日主不强不弱/较为平衡',
        '木':'生长/仁慈/肝胆/东方/春天/绿色',
        '火':'炎上/礼仪/心脏/南方/夏天/红色',
        '土':'稳重/信义/脾胃/中央/四季/黄色',
        '金':'肃杀/义气/肺部/西方/秋天/白色',
        '水':'润下/智慧/肾脏/北方/冬天/黑色'
    };

    showFortuneTooltip(term, event) {
        // 移除旧的
        document.querySelectorAll('.fortune-tooltip').forEach(t => t.remove());
        const desc = this._fortuneTermDict[term];
        if (!desc) return;
        const tip = document.createElement('div');
        tip.className = 'fortune-tooltip';
        tip.innerHTML = `<div style="font-weight:bold;color:#FFD700;margin-bottom:4px;">${term}</div>${desc.replace(/\//g, '<br>')}`;
        document.body.appendChild(tip);
        // 定位
        const x = Math.min(event.clientX, window.innerWidth - 260);
        const y = event.clientY + 20;
        tip.style.left = x + 'px';
        tip.style.top = y + 'px';
        setTimeout(() => tip.remove(), 4000);
        document.addEventListener('click', () => tip.remove(), { once: true });
    }

    wrapTerm(text) {
        return `<span class="fortune-term" onclick="window.BirthdayApp.showFortuneTooltip('${text}', event)">${text}</span>`;
    }

    // ========== 30. 命盘粒子特效 ==========
    spawnFortuneParticles(container) {
        const layer = document.createElement('div');
        layer.className = 'fortune-particle-layer';
        const symbols = ['☰','☱','☲','☳','☴','☵','☶','☷','☯','✦','⊹','※','◎','◉'];
        for (let i = 0; i < 15; i++) {
            const p = document.createElement('div');
            p.className = 'fortune-particle';
            p.innerText = symbols[Math.floor(Math.random() * symbols.length)];
            p.style.left = Math.random() * 100 + '%';
            p.style.fontSize = (10 + Math.random() * 16) + 'px';
            p.style.animationDelay = Math.random() * 15 + 's';
            p.style.animationDuration = (12 + Math.random() * 10) + 's';
            layer.appendChild(p);
        }
        container.style.position = 'relative';
        container.insertBefore(layer, container.firstChild);
    }

    // ========== 5. 命盘主题皮肤 ==========
    _fortuneTheme = 'default';
    applyFortuneTheme(container, theme) {
        this._fortuneTheme = theme;
        container.classList.remove('fortune-theme-ink','fortune-theme-cyber','fortune-theme-palace','fortune-theme-default');
        container.classList.add('fortune-theme-' + theme);
        localStorage.setItem('fortune_theme', theme);
    }

    // ========== 2. 五行雷达图 ==========
    drawWuxingRadar(container, wuxingCount) {
        const wrap = document.createElement('div');
        wrap.className = 'fortune-radar-wrap';
        const canvas = document.createElement('canvas');
        canvas.width = 200;
        canvas.height = 200;
        wrap.appendChild(canvas);
        container.appendChild(wrap);

        const ctx = canvas.getContext('2d');
        const cx = 100, cy = 100, maxR = 70;
        const labels = ['木','火','土','金','水'];
        const colors = ['#27ae60','#e74c3c','#f39c12','#bdc3c7','#3498db'];
        const maxVal = Math.max(...Object.values(wuxingCount), 1);

        // 背景网格
        for (let ring = 1; ring <= 4; ring++) {
            ctx.beginPath();
            const r = maxR * ring / 4;
            for (let i = 0; i <= 5; i++) {
                const angle = -Math.PI / 2 + (Math.PI * 2 / 5) * i;
                const x = cx + Math.cos(angle) * r;
                const y = cy + Math.sin(angle) * r;
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.strokeStyle = 'rgba(255,255,255,0.08)';
            ctx.stroke();
        }

        // 轴线
        for (let i = 0; i < 5; i++) {
            const angle = -Math.PI / 2 + (Math.PI * 2 / 5) * i;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
            ctx.stroke();
        }

        // 数据区域
        ctx.beginPath();
        for (let i = 0; i <= 5; i++) {
            const idx = i % 5;
            const angle = -Math.PI / 2 + (Math.PI * 2 / 5) * idx;
            const val = wuxingCount[labels[idx]] / maxVal;
            const r = Math.max(8, val * maxR);
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.fillStyle = 'rgba(201,167,235,0.3)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(201,167,235,0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 数据点+标签
        for (let i = 0; i < 5; i++) {
            const angle = -Math.PI / 2 + (Math.PI * 2 / 5) * i;
            const val = wuxingCount[labels[i]] / maxVal;
            const r = Math.max(8, val * maxR);
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fillStyle = colors[i];
            ctx.fill();
            // 标签
            const lx = cx + Math.cos(angle) * (maxR + 16);
            const ly = cy + Math.sin(angle) * (maxR + 16);
            ctx.fillStyle = colors[i];
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${labels[i]} ${wuxingCount[labels[i]]}`, lx, ly);
        }
    }

    // ========== 3. 大运走势曲线图 ==========
    drawDaYunTrend(container, daYun, engine, dayMasterIdx, currentAge) {
        const wrap = document.createElement('div');
        wrap.className = 'fortune-trend-wrap';
        const canvas = document.createElement('canvas');
        canvas.width = 300;
        canvas.height = 120;
        wrap.appendChild(canvas);
        container.appendChild(wrap);

        const ctx = canvas.getContext('2d');
        const padding = { top: 15, bottom: 25, left: 15, right: 15 };
        const w = canvas.width - padding.left - padding.right;
        const h = canvas.height - padding.top - padding.bottom;

        const fortuneMap = { '比肩':3,'劫财':2,'食神':4,'伤官':2,'偏财':4,'正财':4,'偏官':2,'正官':4,'偏印':3,'正印':5 };

        const points = daYun.map((dy, i) => {
            const tenGod = engine.calcTenGod(dayMasterIdx, dy.stemIdx);
            const score = fortuneMap[tenGod] || 3;
            const x = padding.left + (w / (daYun.length - 1)) * i;
            const y = padding.top + h - (score / 5) * h;
            return { x, y, score, dy, tenGod, isCurrent: currentAge >= dy.startAge && currentAge <= dy.endAge };
        });

        // 背景网格
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        for (let i = 1; i <= 4; i++) {
            const y = padding.top + (h / 5) * i;
            ctx.beginPath(); ctx.moveTo(padding.left, y); ctx.lineTo(canvas.width - padding.right, y); ctx.stroke();
        }

        // 曲线
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            const cp1x = (points[i-1].x + points[i].x) / 2;
            ctx.bezierCurveTo(cp1x, points[i-1].y, cp1x, points[i].y, points[i].x, points[i].y);
        }
        ctx.strokeStyle = 'rgba(201,167,235,0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 填充
        ctx.lineTo(points[points.length-1].x, padding.top + h);
        ctx.lineTo(points[0].x, padding.top + h);
        ctx.closePath();
        ctx.fillStyle = 'rgba(201,167,235,0.1)';
        ctx.fill();

        // 数据点
        points.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.isCurrent ? 5 : 3, 0, Math.PI * 2);
            ctx.fillStyle = p.isCurrent ? '#FFD700' : 'rgba(201,167,235,0.8)';
            ctx.fill();
            if (p.isCurrent) {
                ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255,215,0,0.3)'; ctx.lineWidth = 2; ctx.stroke();
            }
            // 标签
            ctx.fillStyle = p.isCurrent ? '#FFD700' : 'rgba(255,255,255,0.4)';
            ctx.font = '9px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`${p.dy.startAge}岁`, p.x, padding.top + h + 14);
        });
    }

    // ========== 14/17. 今日运势推送 ==========
    showDailyFortunePush() {
        const solarStr = localStorage.getItem('bday_solar') || localStorage.getItem('birthday_date');
        if (!solarStr) return;
        const [y,m,d] = solarStr.split('-').map(Number);
        const birthHour = parseInt(localStorage.getItem('bday_birth_hour') || '12');
        const result = window.BaziEngine.calculate(y, m, d, birthHour);
        const fortune = window.BaziEngine.calcDailyFortune(result);

        const todayKey = 'fortune_push_' + new Date().toISOString().split('T')[0];
        if (localStorage.getItem(todayKey)) return;
        localStorage.setItem(todayKey, '1');

        const stars = '⭐'.repeat(fortune.level) + '☆'.repeat(5 - fortune.level);
        const popup = document.createElement('div');
        popup.className = 'fortune-daily-push';
        popup.innerHTML = `
            <div style="text-align:center;">
                <div style="font-size:10px;color:rgba(255,255,255,0.4);">— 今日运势 —</div>
                <div style="font-size:16px;margin:6px 0;color:#FFD700;font-weight:bold;">${fortune.todayGanZhi} · ${fortune.todayNayin}</div>
                <div style="font-size:13px;color:rgba(255,255,255,0.7);">十神: ${this.wrapTerm(fortune.tenGod)}</div>
                <div style="font-size:18px;margin:8px 0;">${stars}</div>
                <div style="font-size:13px;color:#e8d5f5;line-height:1.6;">${fortune.text}</div>
                <div style="display:flex;gap:8px;margin-top:10px;font-size:12px;">
                    <div style="flex:1;background:rgba(39,174,96,0.15);border-radius:8px;padding:6px;">
                        <div style="color:#27ae60;font-weight:bold;">✅ 宜</div>
                        <div style="color:rgba(255,255,255,0.6);margin-top:2px;">${fortune.yi}</div>
                    </div>
                    <div style="flex:1;background:rgba(231,76,60,0.15);border-radius:8px;padding:6px;">
                        <div style="color:#e74c3c;font-weight:bold;">❌ 忌</div>
                        <div style="color:rgba(255,255,255,0.6);margin-top:2px;">${fortune.ji}</div>
                    </div>
                </div>
                <button onclick="this.parentElement.parentElement.remove()" style="margin-top:14px;padding:6px 24px;border-radius:20px;border:1px solid rgba(255,215,0,0.3);background:transparent;color:#FFD700;cursor:pointer;font-size:12px;">知道了 ✨</button>
            </div>
        `;
        document.body.appendChild(popup);
    }

    // ========== 16. 运势日历 ==========
    renderFortuneCalendar(result) {
        const engine = window.BaziEngine;
        const today = new Date();
        const year = today.getFullYear();
        const month = today.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const fortuneMap = { '比肩':3,'劫财':2,'食神':4,'伤官':2,'偏财':4,'正财':4,'偏官':2,'正官':4,'偏印':3,'正印':5 };
        const levelColors = { 1:'#e74c3c', 2:'#e67e22', 3:'#f39c12', 4:'#27ae60', 5:'#FFD700' };

        let html = `<div style="text-align:center;margin-bottom:8px;font-size:14px;color:#FFD700;font-weight:bold;">${year}年${month+1}月运势日历</div>`;
        html += '<div class="fortune-calendar">';
        ['日','一','二','三','四','五','六'].forEach(d => { html += `<div class="fortune-cal-header">${d}</div>`; });
        for (let i = 0; i < firstDay; i++) html += '<div></div>';
        for (let d = 1; d <= daysInMonth; d++) {
            const dayP = engine.calcDayPillar(year, month+1, d);
            const tenGod = engine.calcTenGod(result.dayMasterIdx, dayP.stemIdx);
            const level = fortuneMap[tenGod] || 3;
            const color = levelColors[level];
            const isToday = d === today.getDate();
            html += `
                <div class="fortune-cal-day ${isToday ? 'today' : ''}" title="${dayP.stem}${dayP.branch} ${tenGod}" onclick="window.BirthdayApp.showFortuneTooltip('${tenGod}', event)" style="color:${isToday ? '#FFD700' : 'rgba(255,255,255,0.7)'};">
                    ${d}
                    <div class="fortune-cal-dot" style="background:${color};"></div>
                </div>
            `;
        }
        html += '</div>';
        html += '<div style="display:flex;justify-content:center;gap:10px;margin-top:8px;font-size:10px;color:rgba(255,255,255,0.4);">';
        html += '<span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#e74c3c;"></span> 凶</span>';
        html += '<span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#f39c12;"></span> 平</span>';
        html += '<span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#27ae60;"></span> 吉</span>';
        html += '<span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#FFD700;"></span> 大吉</span>';
        html += '</div>';
        return html;
    }

    // ========== 18. 年度运势报告 ==========
    async generateAnnualReport(result, engine, gender) {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) return '请先配置API Key';
        const baziText = engine.toTextSummary(result, gender);
        const year = new Date().getFullYear();
        const prompt = `你是命理大师。以下是命主八字：\n${baziText}\n\n请生成${year}年度运势报告包含：
1. 总体运势评级(1-5星)和概述
2. 事业运势(评级+分析)
3. 财运(评级+分析)
4. 感情运(评级+分析)
5. 健康运(评级+分析)
6. 每季度运势关键词
7. 年度幸运月份和注意月份
8. 总结建议
控制在600字内。不加科学声明。`;
        return await window.API.callAI([{role:'user',content:prompt}], apiConfig);
    }

    // ========== 20. QQ角色缘分排行榜 ==========
    async showCompatibilityRanking(result, engine) {
        let friends = [];
        try { const d = await window.getLatestQQData(); friends = d.friends || []; } catch(e){}
        if (friends.length === 0) return '<div style="text-align:center;padding:20px;color:rgba(255,255,255,0.5);">暂无QQ角色</div>';

        const rankings = [];
        for (const f of friends) {
            const bdayRegex = /(\d{4})[年\-\/.](\d{1,2})[月\-\/.](\d{1,2})/;
            const match = (f.persona || '').match(bdayRegex);
            if (!match) { rankings.push({ name: f.name, score: '?', reason: '人设中未找到生日', avatar: f.avatar }); continue; }
            const [,fy,fm,fd] = match.map(Number);
            const fResult = engine.calculate(fy, fm, fd, 12);
            const dayWx1 = engine.WU_XING_GAN[result.dayMasterIdx];
            const dayWx2 = engine.WU_XING_GAN[fResult.dayMasterIdx];
            const rel = this.getWuxingRelation(dayWx1, dayWx2);

            let score = 60;
            if (rel.includes('相生')) score += 20;
            if (rel.includes('比和')) score += 10;
            if (rel.includes('相克') && rel.includes('你克')) score -= 5;
            if (rel.includes('相克') && rel.includes('TA克')) score -= 10;
            // 年支三合检查
            const sanHe = [[8,0,4],[2,6,10],[11,3,7],[5,9,1]];
            for (const g of sanHe) {
                if (g.includes(result.pillars[0].branchIdx) && g.includes(fResult.pillars[0].branchIdx)) score += 15;
            }
            score = Math.min(99, Math.max(10, score + Math.floor(Math.random() * 10)));
            rankings.push({ name: f.name, score, reason: `${dayWx1}↔${dayWx2} ${rel.split('（')[0]}`, avatar: f.avatar, id: f.id });
        }

        rankings.sort((a,b) => (typeof b.score === 'number' ? b.score : -1) - (typeof a.score === 'number' ? a.score : -1));

        let html = '<div style="font-size:14px;font-weight:bold;color:#FFD700;margin-bottom:10px;">💕 缘分排行榜</div>';
        rankings.forEach((r, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i+1}`;
            const barColor = r.score >= 80 ? '#FF6B6B' : r.score >= 60 ? '#FFD700' : r.score >= 40 ? '#98D8C8' : '#999';
            html += `
                <div style="display:flex;align-items:center;gap:8px;padding:8px;background:rgba(255,255,255,0.05);border-radius:10px;margin-bottom:6px;">
                    <div style="font-size:16px;width:24px;text-align:center;">${medal}</div>
                    <div style="flex:1;">
                        <div style="font-size:13px;font-weight:bold;color:#e8d5f5;">${r.name}</div>
                        <div style="font-size:10px;color:rgba(255,255,255,0.4);">${r.reason}</div>
                    </div>
                    <div style="width:60px;text-align:right;">
                        ${typeof r.score === 'number' ? `
                            <div style="font-size:16px;font-weight:bold;color:${barColor};">${r.score}</div>
                            <div style="height:3px;background:rgba(255,255,255,0.1);border-radius:2px;overflow:hidden;margin-top:2px;">
                                <div style="width:${r.score}%;height:100%;background:${barColor};border-radius:2px;"></div>
                            </div>
                        ` : '<div style="font-size:12px;color:rgba(255,255,255,0.3);">?</div>'}
                    </div>
                </div>
            `;
        });
        return html;
    }

    // ========== 23. 命盘分享卡片 ==========
    generateShareCard(result, engine) {
        const canvas = document.createElement('canvas');
        canvas.width = 360;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');

        // 背景
        const gradient = ctx.createLinearGradient(0, 0, 0, 480);
        gradient.addColorStop(0, '#1a0a2e');
        gradient.addColorStop(1, '#2d1b4e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 360, 480);

        // 标题
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🔮 八字命盘', 180, 35);

        // 四柱
        const p = result.pillars;
        const wuXingColors = { '木':'#27ae60', '火':'#e74c3c', '土':'#f39c12', '金':'#bdc3c7', '水':'#3498db' };
        const pillarNames = ['年柱','月柱','日柱','时柱'];

        p.forEach((pil, i) => {
            const x = 30 + i * 80;
            const y = 55;
            // 卡片背景
            ctx.fillStyle = i === 2 ? 'rgba(255,215,0,0.1)' : 'rgba(255,255,255,0.05)';
            ctx.beginPath(); ctx.roundRect(x, y, 72, 160, 10); ctx.fill();
            ctx.strokeStyle = i === 2 ? 'rgba(255,215,0,0.4)' : 'rgba(255,255,255,0.15)';
            ctx.lineWidth = 1; ctx.stroke();
            // 柱名
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(pillarNames[i], x + 36, y + 16);
            // 十神
            ctx.fillStyle = '#C9A7EB'; ctx.font = '10px sans-serif';
            ctx.fillText(pil.tenGod, x + 36, y + 32);
            // 天干
            ctx.fillStyle = wuXingColors[pil.wuxing]; ctx.font = 'bold 24px sans-serif';
            ctx.fillText(pil.stem, x + 36, y + 62);
            // 五行
            ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '9px sans-serif';
            ctx.fillText(pil.yinyang + pil.wuxing, x + 36, y + 76);
            // 地支
            ctx.fillStyle = wuXingColors[pil.branchWuxing]; ctx.font = 'bold 24px sans-serif';
            ctx.fillText(pil.branch, x + 36, y + 108);
            // 藏干
            ctx.fillStyle = '#C9A7EB'; ctx.font = '10px sans-serif';
            ctx.fillText(pil.hiddenStems.join(' '), x + 36, y + 130);
            // 纳音
            ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.font = '8px sans-serif';
            ctx.fillText(pil.nayin, x + 36, y + 150);
        });

        // 五行分布
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('五行分布', 180, 240);
        const labels = ['木','火','土','金','水'];
        const maxWx = Math.max(...labels.map(l => result.wuxingCount[l]), 1);
        labels.forEach((l, i) => {
            const bx = 40 + i * 62;
            const val = result.wuxingCount[l];
            const barH = Math.max(4, (val / maxWx) * 50);
            ctx.fillStyle = wuXingColors[l];
            ctx.fillRect(bx, 300 - barH, 40, barH);
            ctx.fillStyle = wuXingColors[l]; ctx.font = '10px sans-serif';
            ctx.fillText(`${l}${val}`, bx + 20, 316);
        });

        // 日主/强弱/神煞
        ctx.fillStyle = '#FFD700'; ctx.font = 'bold 13px sans-serif';
        ctx.fillText(`日主: ${result.dayMaster} · ${result.strength.level}`, 180, 340);
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '11px sans-serif';
        ctx.fillText(`属${result.shengXiao} · ${result.shenSha.slice(0,3).join(' ')}`, 180, 360);

        // 空亡
        ctx.fillText(`空亡: ${result.kongWang.join(' ')}`, 180, 378);

        // 水印
        ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.font = '10px sans-serif';
        ctx.fillText('生日APP · 命理排盘', 180, 460);
        ctx.fillText(new Date().toLocaleDateString(), 180, 474);

        return canvas;
    }

    // ========== 24. 命盘收藏夹 ==========
    saveToFortuneCollection(name, solarDate, birthHour, gender) {
        this.store.update(d => {
            if (!d.fortuneCollection) d.fortuneCollection = [];
            d.fortuneCollection.push({ name, solarDate, birthHour, gender, time: Date.now() });
        });
        this.showToast(`已收藏 ${name} 的命盘`);
    }

    openFortuneCollection() {
        const data = this.store.get();
        const collection = data.fortuneCollection || [];
        let html = '<div style="padding:16px;">';
        if (collection.length === 0) {
            html += '<div style="text-align:center;padding:20px;color:rgba(255,255,255,0.5);">暂无收藏</div>';
        } else {
            collection.forEach((c, idx) => {
                html += `
                    <div class="fortune-collection-card">
                        <div>
                            <div style="font-size:14px;font-weight:bold;color:#e8d5f5;">${c.name}</div>
                            <div style="font-size:11px;color:rgba(255,255,255,0.4);">${c.solarDate} · ${c.gender === 'male' ? '男' : '女'} · ${c.birthHour}时</div>
                        </div>
                        <div style="display:flex;gap:6px;">
                            <button onclick="window.BirthdayApp.viewCollectedChart(${idx})" style="padding:4px 10px;border-radius:8px;border:1px solid rgba(255,215,0,0.3);background:transparent;color:#FFD700;cursor:pointer;font-size:11px;">查看</button>
                            <button onclick="window.BirthdayApp.removeFromCollection(${idx})" style="padding:4px 10px;border-radius:8px;border:1px solid rgba(231,76,60,0.3);background:transparent;color:#e74c3c;cursor:pointer;font-size:11px;">删除</button>
                        </div>
                    </div>
                `;
            });
        }
        html += '</div>';
        const modal = this.createSubPage('📋 命盘收藏夹', html);
        modal.style.background = 'linear-gradient(180deg,#1a0a2e,#2d1b4e)';
    }

    viewCollectedChart(idx) {
        const data = this.store.get();
        const c = (data.fortuneCollection || [])[idx];
        if (!c) return;
        const [y,m,d] = c.solarDate.split('-').map(Number);
        const result = window.BaziEngine.calculate(y, m, d, c.birthHour);
        const html = this.renderBasicChart(result, window.BaziEngine);
        const modal = this.createSubPage(`🔮 ${c.name}的命盘`, `<div style="padding:12px 16px;color:#e8d5f5;">${html}</div>`);
        modal.style.background = 'linear-gradient(180deg,#1a0a2e,#2d1b4e)';
    }

    removeFromCollection(idx) {
        if (!confirm('确定删除？')) return;
        this.store.update(d => { (d.fortuneCollection || []).splice(idx, 1); });
        this.openFortuneCollection();
    }
    // ========== 19. 流年点击详解弹窗 ==========
    showLiuNianDetail(year, stem, branch, tenGod, nayin, shengXiao, branchRelation, nayinDetail) {
        const detail = window.BaziEngine.getTenGodDetail(tenGod);
        const overlay = document.createElement('div');
        overlay.className = 'fortune-daily-push';
        overlay.style.width = '300px';
        overlay.innerHTML = `
            <div style="text-align:center;">
                <div style="font-size:10px;color:rgba(255,255,255,0.4);">— ${year} ${shengXiao}年 流年详解 —</div>
                <div style="font-size:24px;font-weight:bold;color:#FFD700;margin:8px 0;">${stem}${branch}</div>
                <div style="font-size:13px;color:#C9A7EB;margin-bottom:8px;">十神: ${tenGod} · 纳音: ${nayin}</div>
                <div style="text-align:left;font-size:12px;color:rgba(255,255,255,0.7);line-height:1.8;background:rgba(255,255,255,0.05);border-radius:10px;padding:10px;">
                    <div><b style="color:#FFD700;">含义:</b> ${detail.meaning}</div>
                    <div><b style="color:#FFD700;">性格影响:</b> ${detail.traits}</div>
                    <div><b style="color:#FFD700;">事业:</b> ${detail.career}</div>
                    <div><b style="color:#FFD700;">情感:</b> ${detail.emotion}</div>
                    <div><b style="color:#FFD700;">与日支:</b> <span style="color:${branchRelation.includes('冲')?'#e74c3c':branchRelation.includes('合')?'#27ae60':'#ccc'};">${branchRelation}</span></div>
                    <div><b style="color:#FFD700;">纳音:</b> ${nayinDetail}</div>
                </div>
                <button onclick="this.parentElement.parentElement.remove()" style="margin-top:12px;padding:6px 24px;border-radius:20px;border:1px solid rgba(255,215,0,0.3);background:transparent;color:#FFD700;cursor:pointer;font-size:12px;">关闭</button>
            </div>
        `;
        document.body.appendChild(overlay);
    }

    // ========== 26. AI批命报告 ==========
    async showFullReport(result, engine, gender) {
        const report = await this.generateAnnualReport(result, engine, gender);
        const overlay = document.createElement('div');
        overlay.className = 'bday-modal-overlay';
        overlay.style.zIndex = '2003';
        overlay.innerHTML = `
            <div class="bday-modal-card" style="max-width:340px;background:#1a0a2e;color:#e8d5f5;max-height: auto;overflow-y:auto;">
                <div style="padding:20px;">
                    <h3 style="color:#FFD700;text-align:center;margin-bottom:12px;">📜 AI批命报告</h3>
                    <div style="font-size:13px;line-height:1.8;white-space:pre-wrap;">${report}</div>
                    <div style="text-align:center;margin-top:16px;">
                        <button onclick="this.closest('.bday-modal-overlay').remove()" style="padding:8px 24px;border-radius:20px;border:1px solid rgba(255,215,0,0.3);background:transparent;color:#FFD700;cursor:pointer;">关闭</button>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('birthdayApp').appendChild(overlay);
    }

    // ========== 27. AI起名建议 ==========
    async showNameSuggestion(result, engine) {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) return alert('请先配置API Key');
        const xyResult = engine.calcXiYongShen(result.pillars[2], result.pillars, result.wuxingCount);
        const prompt = `命主八字日主${result.dayMaster}(${engine.WU_XING_GAN[result.dayMasterIdx]})，${xyResult.isStrong?'身强':'身弱'}。
喜神: ${xyResult.xi.join('、')}，用神: ${xyResult.yong.join('、')}。
请根据五行喜用神推荐6个适合的名字用字每个字说明五行属性和含义。
格式: 字 - 五行X - 含义xxx
再推荐3个完整的二字名/三字名(不含姓)。`;

        const overlay = document.createElement('div');
        overlay.className = 'bday-modal-overlay';
        overlay.style.zIndex = '2003';
        overlay.innerHTML = `<div class="bday-modal-card" style="max-width:340px;background:#1a0a2e;color:#e8d5f5;max-height: auto;overflow-y:auto;"><div style="padding:20px;"><h3 style="color:#FFD700;text-align:center;">✍️ AI起名建议</h3><div id="nameResult" style="font-size:13px;line-height:1.8;margin-top:12px;"><i class="fas fa-spinner fa-spin"></i> 大师起名中...</div><div style="text-align:center;margin-top:16px;"><button onclick="this.closest('.bday-modal-overlay').remove()" style="padding:8px 24px;border-radius:20px;border:1px solid rgba(255,215,0,0.3);background:transparent;color:#FFD700;cursor:pointer;">关闭</button></div></div></div>`;
        document.getElementById('birthdayApp').appendChild(overlay);

        try {
            const res = await window.API.callAI([{role:'user',content:prompt}], apiConfig);
            overlay.querySelector('#nameResult').innerText = res;
        } catch(e) { overlay.querySelector('#nameResult').innerText = '起名失败请稍后再试'; }
    }

    // ========== 28. AI前世今生 ==========
    async showPastLife(result, engine) {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) return alert('请先配置API Key');
        const prompt = `你是一位能观前世今生的命理大师。命主八字四柱：
${result.pillars.map((p,i)=>['年','月','日','时'][i]+':'+p.stem+p.branch+'('+p.nayin+')').join('、')}
日主${result.dayMaster}，属${result.shengXiao}。

请根据八字纳音和神煞编一个有趣的"前世故事"(200-300字)，包括：
1. 前世身份
2. 前世经历的重大事件
3. 今生与前世的因果联系
4. 一句前世的"未了心愿"
语气神秘有趣不要科学声明。`;

        const overlay = document.createElement('div');
        overlay.className = 'bday-modal-overlay';
        overlay.style.zIndex = '2003';
        overlay.innerHTML = `<div class="bday-modal-card" style="max-width:340px;background:#1a0a2e;color:#e8d5f5;max-height: auto;overflow-y:auto;"><div style="padding:20px;"><h3 style="color:#FFD700;text-align:center;">🌀 前世今生</h3><div id="pastLifeResult" style="font-size:13px;line-height:1.8;margin-top:12px;"><i class="fas fa-spinner fa-spin"></i> 追溯前世因果中...</div><div style="text-align:center;margin-top:16px;"><button onclick="this.closest('.bday-modal-overlay').remove()" style="padding:8px 24px;border-radius:20px;border:1px solid rgba(255,215,0,0.3);background:transparent;color:#FFD700;cursor:pointer;">关闭</button></div></div></div>`;
        document.getElementById('birthdayApp').appendChild(overlay);

        try {
            const res = await window.API.callAI([{role:'user',content:prompt}], apiConfig);
            overlay.querySelector('#pastLifeResult').innerText = res;
        } catch(e) { overlay.querySelector('#pastLifeResult').innerText = '天机不可泄露……'; }
    }

    // ========== 修改生日 ==========
    // ========== 修改生日 (支持公历/农历自动转换与双向追溯) ==========
    editBirthday(isFirstSetup = false) {
        const type = localStorage.getItem('bday_type') || 'solar';
        const solarDate = localStorage.getItem('bday_solar') || localStorage.getItem('birthday_date') || '2000-01-01';
        const lunarDate = localStorage.getItem('bday_lunar') || '2000-01-01';

        const overlay = document.createElement('div');
        overlay.className = 'bday-modal-overlay';
        overlay.innerHTML = `
            <div class="bday-modal-card" style="max-width:320px; background:linear-gradient(to bottom, #fff, #fef6f9);">
                <div style="padding:30px;text-align:center;">
                    <div style="font-size:40px;margin-bottom:12px;">🎂</div>
                    <h3 style="color:var(--bday-pink-deep);margin-bottom:15px;font-family:var(--bday-font);">${isFirstSetup ? '设置你的生日' : '修改生日记录'}</h3>

                    <div style="display:flex; justify-content:center; gap:12px; margin-bottom:15px; font-family:var(--bday-font);">
                        <label style="font-size:14px;color:var(--bday-text); cursor:pointer;"><input type="radio" name="bdayOpt" value="solar" ${type==='solar'?'checked':''}> 公历(新历)</label>
                        <label style="font-size:14px;color:var(--bday-text); cursor:pointer;"><input type="radio" name="bdayOpt" value="lunar" ${type==='lunar'?'checked':''}> 农历(旧历)</label>
                    </div>

                    <div id="solarWrap" style="display:${type==='solar'?'block':'none'}; margin-bottom:10px;">
                        <div style="font-size:12px;color:var(--bday-text-light);margin-bottom:6px;">请选择公历破壳日 🐣</div>
                        <input type="date" id="solarInput" value="${solarDate}" class="bday-date-input" style="width:100%;box-sizing:border-box;border:2px solid var(--bday-pink-light); border-radius:12px; padding:10px;">
                    </div>

                    <div id="lunarWrap" style="display:${type==='lunar'?'block':'none'}; margin-bottom:10px;">
                        <div style="font-size:12px;color:var(--bday-text-light);margin-bottom:6px;">请输入农历破壳日 (例:2000-01-01) 🌙</div>
                        <input type="text" id="lunarInput" value="${lunarDate}" placeholder="YYYY-MM-DD" class="bday-date-input" style="width:100%;box-sizing:border-box;border:2px solid var(--bday-pink-light); border-radius:12px; padding:10px;">
                    </div>

                    <div style="font-size:12px;color:var(--bday-text); margin-bottom:20px; text-align:left; background:rgba(255,182,193,0.15); padding:10px; border-radius:8px; line-height:1.6;" id="bdayConvertPreview"></div>

                    <div style="display:flex;gap:10px;">
                        ${!isFirstSetup ? `<button class="bday-btn bday-btn-secondary" id="cancelEditBday" style="flex:1;">取消</button>` : ''}
                        <button class="bday-btn bday-btn-primary" id="confirmEditBday" style="flex:1;">确认</button>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('birthdayApp').appendChild(overlay);

        const radios = overlay.querySelectorAll('input[name="bdayOpt"]');
        const solarWrap = overlay.querySelector('#solarWrap');
        const lunarWrap = overlay.querySelector('#lunarWrap');
        const solarIn = overlay.querySelector('#solarInput');
        const lunarIn = overlay.querySelector('#lunarInput');
        const preview = overlay.querySelector('#bdayConvertPreview');

        const updatePreview = () => {
            try {
                const isSolar = overlay.querySelector('input[name="bdayOpt"]:checked').value === 'solar';
                if (isSolar) {
                    const [y, m, d] = solarIn.value.split('-').map(Number);
                    if(y && m && d) {
                        const l = window.BdayLunarHelper.solar2lunar(y, m, d);
                        lunarIn.value = `${l.lYear}-${l.lMonth.toString().padStart(2,'0')}-${l.lDay.toString().padStart(2,'0')}`;
                        preview.innerHTML = `🌟 **自动推算**<br>您的农历生日为：<span style="color:var(--bday-pink-deep);font-weight:bold;">${lunarIn.value} (${l.IMonthCn}${l.IDayCn})</span>`;
                    }
                } else {
                    const parts = lunarIn.value.split('-');
                    if(parts.length === 3) {
                        const [y, m, d] = parts.map(Number);
                        const s = window.BdayLunarHelper.lunar2solar(y, m, d);
                        if(s && !isNaN(s.cYear)) {
                            solarIn.value = `${s.cYear}-${s.cMonth.toString().padStart(2,'0')}-${s.cDay.toString().padStart(2,'0')}`;
                            preview.innerHTML = `🌟 **自动推算**<br>您的公历生日为：<span style="color:var(--bday-pink-deep);font-weight:bold;">${solarIn.value}</span>`;
                        } else { preview.innerHTML = '输入的日期格式有误哦~'; }
                    }
                }
            } catch(e) { preview.innerHTML = '正在为您观星推演中... 💫'; }
        };

        radios.forEach(r => r.onchange = () => {
            const isS = r.value === 'solar';
            solarWrap.style.display = isS ? 'block' : 'none';
            lunarWrap.style.display = !isS ? 'block' : 'none';
            updatePreview();
        });

        solarIn.onchange = updatePreview;
        lunarIn.oninput = updatePreview;
        setTimeout(updatePreview, 50);

        if (!isFirstSetup) overlay.querySelector('#cancelEditBday').onclick = () => overlay.remove();

        overlay.querySelector('#confirmEditBday').onclick = () => {
            if(!solarIn.value) return alert('日期不能为空哦~');
            const typeSelected = overlay.querySelector('input[name="bdayOpt"]:checked').value;
            localStorage.setItem('bday_type', typeSelected);
            localStorage.setItem('bday_solar', solarIn.value);
            localStorage.setItem('bday_lunar', lunarIn.value);
            localStorage.setItem('birthday_date', solarIn.value); // 兼容旧系统的兜底
            overlay.remove();
            this.checkBirthday();
        };
    }
    // ============================================================
    // 角色生日系统 — 完整实现
    // ============================================================

    // ========== 检查今日是否有角色过生日 ==========
    async checkCharacterBirthdays() {
        const data = this.store.get();
        const charBdays = data.characterBirthdays || {};
        const today = new Date();
        const todayM = today.getMonth() + 1;
        const todayD = today.getDate();
        const todayKey = today.toISOString().split('T')[0];

        let birthdayChars = [];

        let friends = [];
        try {
            const qqData = await window.getLatestQQData();
            friends = qqData.friends || [];
        } catch (e) { }

        for (const [charId, info] of Object.entries(charBdays)) {
            if (!info || !info.date) continue;
            const friend = friends.find(f => f.id === charId);
            if (!friend) continue;

            let targetMonth, targetDay;

            if (info.type === 'lunar' && info.lunarDate) {
                // 农历：推算今年农历该日对应的公历
                const [ly, lm, ld] = info.lunarDate.split('-').map(Number);
                try {
                    const solarThis = window.BdayLunarHelper.lunar2solar(today.getFullYear(), lm, ld);
                    targetMonth = solarThis.cMonth;
                    targetDay = solarThis.cDay;
                } catch (e) {
                    const [sy, sm, sd] = info.date.split('-').map(Number);
                    targetMonth = sm;
                    targetDay = sd;
                }
            } else {
                const [sy, sm, sd] = info.date.split('-').map(Number);
                targetMonth = sm;
                targetDay = sd;
            }

            if (todayM === targetMonth && todayD === targetDay) {
                birthdayChars.push({ ...friend, charBdayInfo: info });
            }
        }

        if (birthdayChars.length > 0) {
            // 检查是否今天已经提醒过
            const remindedKey = 'char_bday_reminded_' + todayKey;
            if (!localStorage.getItem(remindedKey)) {
                localStorage.setItem(remindedKey, '1');
                const names = birthdayChars.map(c => c.name).join('、');
                setTimeout(() => {
                    this.showCharBirthdayReminder(birthdayChars);
                }, 1500);
            }
        }
    }

    // ========== 生日提醒弹窗 ==========
    showCharBirthdayReminder(chars) {
        const overlay = document.createElement('div');
        overlay.className = 'bday-modal-overlay';
        overlay.style.zIndex = '2005';

        const nameList = chars.map(c => c.name).join('、');
        let avatarHtml = '';
        chars.forEach(c => {
            const avatar = c.avatar && !c.avatar.startsWith('img_') ? c.avatar : (window.Utils ? window.Utils.generateDefaultAvatar(c.name) : '');
            avatarHtml += `<div style="text-align:center;">
                <div style="width:50px;height:50px;border-radius:50%;background-image:url('${avatar}');background-size:cover;background-position:center;border:3px solid var(--bday-pink);margin:0 auto 6px;"></div>
                <div style="font-size:12px;color:var(--bday-text);">${c.name}</div>
            </div>`;
        });

        overlay.innerHTML = `
            <div class="bday-modal-card" style="max-width:320px;background:linear-gradient(to bottom,#fff,#fef6f9);text-align:center;">
                <div style="padding:30px 20px;">
                    <div style="font-size:48px;margin-bottom:10px;">🎂🎉</div>
                    <h3 style="color:var(--bday-pink-deep);font-family:var(--bday-font);margin-bottom:12px;">今天是 ${nameList} 的生日！</h3>
                    <div style="display:flex;justify-content:center;gap:16px;margin-bottom:20px;flex-wrap:wrap;">${avatarHtml}</div>
                    <div style="font-size:13px;color:var(--bday-text-light);margin-bottom:20px;">要为TA${chars.length > 1 ? '们' : ''}办一场生日派对吗？</div>
                    <div style="display:flex;gap:10px;">
                        <button class="bday-btn bday-btn-secondary" id="charBdayLater" style="flex:1;">稍后再说</button>
                        <button class="bday-btn bday-btn-primary" id="charBdayNow" style="flex:1;">🎉 开始派对！</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('birthdayApp').appendChild(overlay);

        overlay.querySelector('#charBdayLater').onclick = () => overlay.remove();
        overlay.querySelector('#charBdayNow').onclick = () => {
            overlay.remove();
            // 如果多个角色过生日选第一个
            this.startCharacterBirthdayParty(chars[0].id);
        };
    }

    // ========== 角色生日列表页面 ==========
    async openCharacterBirthdayList() {
        const data = this.store.get();
        const charBdays = data.characterBirthdays || {};

        let friends = [];
        try {
            const qqData = await window.getLatestQQData();
            friends = qqData.friends || [];
        } catch (e) { }

        if (friends.length === 0) {
            this.showToast('QQ通讯录暂无角色请先去添加角色');
            return;
        }

        const today = new Date();
        const todayM = today.getMonth() + 1;
        const todayD = today.getDate();

        // 计算每个角色距下次生日的天数用于排序
        const charList = friends.map(f => {
            const info = charBdays[f.id];
            let daysUntil = 999;
            let bdayDisplay = '未设置';
            let isBirthdayToday = false;

            if (info && info.date) {
                const [sy, sm, sd] = info.date.split('-').map(Number);
                let targetMonth = sm, targetDay = sd;

                if (info.type === 'lunar' && info.lunarDate) {
                    try {
                        const solarThis = window.BdayLunarHelper.lunar2solar(today.getFullYear(), parseInt(info.lunarDate.split('-')[1]), parseInt(info.lunarDate.split('-')[2]));
                        targetMonth = solarThis.cMonth;
                        targetDay = solarThis.cDay;
                    } catch (e) { }
                    const l = info.lunarDate.split('-');
                    bdayDisplay = `农历 ${l[1]}月${l[2]}日`;
                } else {
                    bdayDisplay = `${sm}月${sd}日`;
                }

                let nextBday = new Date(today.getFullYear(), targetMonth - 1, targetDay);
                if (nextBday < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
                    nextBday.setFullYear(today.getFullYear() + 1);
                }
                daysUntil = Math.ceil((nextBday - today) / (1000 * 60 * 60 * 24));
                if (daysUntil <= 0 && todayM === targetMonth && todayD === targetDay) {
                    daysUntil = 0;
                    isBirthdayToday = true;
                }
            }

            return { ...f, bdayInfo: info, daysUntil, bdayDisplay, isBirthdayToday };
        });

        // 排序：有生日的在前按距下次生日天数升序；未设置的在后
        charList.sort((a, b) => {
            if (a.bdayInfo && !b.bdayInfo) return -1;
            if (!a.bdayInfo && b.bdayInfo) return 1;
            return a.daysUntil - b.daysUntil;
        });

        let listHtml = '';

        // 今日寿星
        const todayBirthdays = charList.filter(c => c.isBirthdayToday);
        if (todayBirthdays.length > 0) {
            listHtml += `<div style="background:linear-gradient(135deg,#FFE4EC,#FFF3C4);border-radius:16px;padding:16px;margin:12px 16px;">
                <div style="font-size:14px;font-weight:bold;color:var(--bday-pink-deep);margin-bottom:10px;">🎉 今日寿星</div>`;
            todayBirthdays.forEach(c => {
                const avatar = c.avatar && !c.avatar.startsWith('img_') ? c.avatar : (window.Utils ? window.Utils.generateDefaultAvatar(c.name) : '');
                listHtml += `
                    <div style="display:flex;align-items:center;gap:12px;padding:8px 0;">
                        <div style="width:44px;height:44px;border-radius:50%;background-image:url('${avatar}');background-size:cover;background-position:center;border:3px solid var(--bday-pink);flex-shrink:0;"></div>
                        <div style="flex:1;">
                            <div style="font-weight:bold;color:var(--bday-text);font-size:14px;">${c.name}</div>
                            <div style="font-size:12px;color:var(--bday-pink-deep);">🎂 今天过生日！</div>
                        </div>
                        <button class="bday-btn bday-btn-primary char-party-btn" data-id="${c.id}" style="font-size:12px;padding:6px 14px;">
                            🎉 庆祝
                        </button>
                    </div>`;
            });
            listHtml += '</div>';
        }

        // 全部角色列表
        listHtml += '<div style="padding:0 16px 16px;">';
        listHtml += '<div style="font-size:14px;font-weight:bold;color:var(--bday-text);margin:12px 0 8px;">📋 所有角色</div>';

        for (const c of charList) {
            const avatar = c.avatar && !c.avatar.startsWith('img_') ? c.avatar : (window.Utils ? window.Utils.generateDefaultAvatar(c.name) : '');

            let rightContent = '';
            if (c.bdayInfo) {
                if (c.isBirthdayToday) {
                    rightContent = `<span style="color:var(--bday-pink-deep);font-weight:bold;font-size:12px;">🎂 今天</span>`;
                } else if (c.daysUntil <= 30) {
                    rightContent = `<span style="color:#e67e22;font-size:12px;">还有 ${c.daysUntil} 天</span>`;
                } else {
                    rightContent = `<span style="color:var(--bday-text-faint);font-size:12px;">${c.daysUntil} 天后</span>`;
                }
            }

            listHtml += `
                <div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid rgba(0,0,0,0.04);">
                    <div style="width:40px;height:40px;border-radius:50%;background-image:url('${avatar}');background-size:cover;background-position:center;flex-shrink:0;border:2px solid ${c.isBirthdayToday ? 'var(--bday-pink)' : 'rgba(0,0,0,0.05)'};"></div>
                    <div style="flex:1;">
                        <div style="font-weight:600;color:var(--bday-text);font-size:14px;">${c.name}</div>
                        <div style="font-size:12px;color:var(--bday-text-light);">${c.bdayDisplay}</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                        ${rightContent}
                        <button class="bday-btn bday-btn-secondary char-set-bday-btn" data-id="${c.id}" data-name="${c.name}" style="font-size:11px;padding:4px 10px;">
                            ${c.bdayInfo ? '✏️' : '设置'}
                        </button>
                    </div>
                </div>
            `;
        }
        listHtml += '</div>';

        const modal = this.createSubPage('🎂 角色生日', listHtml);

        // 绑定"设置生日"
        modal.querySelectorAll('.char-set-bday-btn').forEach(btn => {
            btn.onclick = () => {
                const charId = btn.dataset.id;
                const charName = btn.dataset.name;
                this.setCharacterBirthday(charId, charName, modal);
            };
        });

        // 绑定"庆祝"
        modal.querySelectorAll('.char-party-btn').forEach(btn => {
            btn.onclick = () => {
                const charId = btn.dataset.id;
                modal.remove();
                this.startCharacterBirthdayParty(charId);
            };
        });

        // 异步加载真实头像
        for (const c of charList) {
            if (c.avatar && c.avatar.startsWith('img_')) {
                try {
                    const url = await window.db.getImage(c.avatar);
                    if (url) {
                        modal.querySelectorAll(`[data-id="${c.id}"]`).forEach(el => {
                            const parentRow = el.closest('[style*="display:flex"]');
                            if (parentRow) {
                                const avatarDiv = parentRow.querySelector('[style*="border-radius:50%"]');
                                if (avatarDiv) avatarDiv.style.backgroundImage = `url('${url}')`;
                            }
                        });
                    }
                } catch (e) { }
            }
        }
    }

    // ========== 设置角色生日 ==========
    setCharacterBirthday(charId, charName, parentModal) {
        const data = this.store.get();
        const existing = (data.characterBirthdays || {})[charId] || {};

        const overlay = document.createElement('div');
        overlay.className = 'bday-modal-overlay';
        overlay.style.zIndex = '2004';

        overlay.innerHTML = `
            <div class="bday-modal-card" style="max-width:320px;background:linear-gradient(to bottom,#fff,#fef6f9);">
                <div style="padding:24px;">
                    <h3 style="color:var(--bday-pink-deep);font-family:var(--bday-font);text-align:center;margin-bottom:16px;">
                        🎂 设置 ${charName} 的生日
                    </h3>

                    <div style="display:flex;justify-content:center;gap:12px;margin-bottom:14px;">
                        <label style="font-size:13px;color:var(--bday-text);cursor:pointer;">
                            <input type="radio" name="charBdayType" value="solar" ${existing.type !== 'lunar' ? 'checked' : ''}> 公历
                        </label>
                        <label style="font-size:13px;color:var(--bday-text);cursor:pointer;">
                            <input type="radio" name="charBdayType" value="lunar" ${existing.type === 'lunar' ? 'checked' : ''}> 农历
                        </label>
                    </div>

                    <div id="charBdaySolarWrap" style="display:${existing.type !== 'lunar' ? 'block' : 'none'};margin-bottom:12px;">
                        <div style="font-size:12px;color:var(--bday-text-light);margin-bottom:4px;">公历日期</div>
                        <input type="date" id="charBdaySolar" value="${existing.date || ''}" style="width:100%;padding:8px;border-radius:10px;border:2px solid var(--bday-pink-light);box-sizing:border-box;">
                    </div>

                    <div id="charBdayLunarWrap" style="display:${existing.type === 'lunar' ? 'block' : 'none'};margin-bottom:12px;">
                        <div style="font-size:12px;color:var(--bday-text-light);margin-bottom:4px;">农历日期 (YYYY-MM-DD)</div>
                        <input type="text" id="charBdayLunar" value="${existing.lunarDate || ''}" placeholder="2000-01-15" style="width:100%;padding:8px;border-radius:10px;border:2px solid var(--bday-pink-light);box-sizing:border-box;">
                    </div>

                    <div id="charBdayPreview" style="font-size:12px;color:var(--bday-text);background:rgba(255,182,193,0.15);padding:8px;border-radius:8px;margin-bottom:12px;min-height:20px;"></div>

                    <div style="margin-bottom:14px;">
                        <div style="font-size:12px;color:var(--bday-text-light);margin-bottom:4px;">💡 从人设自动识别</div>
                        <button class="bday-btn bday-btn-secondary" id="charBdayAutoDetect" style="width:100%;font-size:12px;">
                            <i class="fas fa-magic"></i> 自动检测人设中的生日
                        </button>
                    </div>

                    <div style="display:flex;gap:10px;">
                        <button class="bday-btn bday-btn-secondary" id="charBdayCancel" style="flex:1;">取消</button>
                        ${existing.date ? `<button class="bday-btn" id="charBdayDelete" style="flex:0.6;background:#fee;color:#e74c3c;border:1px solid #e74c3c;">删除</button>` : ''}
                        <button class="bday-btn bday-btn-primary" id="charBdayConfirm" style="flex:1;">确认</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('birthdayApp').appendChild(overlay);

        const solarWrap = overlay.querySelector('#charBdaySolarWrap');
        const lunarWrap = overlay.querySelector('#charBdayLunarWrap');
        const solarIn = overlay.querySelector('#charBdaySolar');
        const lunarIn = overlay.querySelector('#charBdayLunar');
        const preview = overlay.querySelector('#charBdayPreview');

        const updatePreview = () => {
            try {
                const isSolar = overlay.querySelector('input[name="charBdayType"]:checked').value === 'solar';
                if (isSolar && solarIn.value) {
                    const [y, m, d] = solarIn.value.split('-').map(Number);
                    const l = window.BdayLunarHelper.solar2lunar(y, m, d);
                    lunarIn.value = `${l.lYear}-${String(l.lMonth).padStart(2, '0')}-${String(l.lDay).padStart(2, '0')}`;
                    preview.innerHTML = `对应农历: ${l.IMonthCn}${l.IDayCn}`;
                } else if (!isSolar && lunarIn.value) {
                    const parts = lunarIn.value.split('-');
                    if (parts.length === 3) {
                        const [y, m, d] = parts.map(Number);
                        const s = window.BdayLunarHelper.lunar2solar(y, m, d);
                        if (s && !isNaN(s.cYear)) {
                            solarIn.value = `${s.cYear}-${String(s.cMonth).padStart(2, '0')}-${String(s.cDay).padStart(2, '0')}`;
                            preview.innerHTML = `对应公历: ${s.cYear}年${s.cMonth}月${s.cDay}日`;
                        }
                    }
                }
            } catch (e) { preview.innerHTML = ''; }
        };

        overlay.querySelectorAll('input[name="charBdayType"]').forEach(r => {
            r.onchange = () => {
                const isSolar = r.value === 'solar';
                solarWrap.style.display = isSolar ? 'block' : 'none';
                lunarWrap.style.display = isSolar ? 'none' : 'block';
                updatePreview();
            };
        });
        solarIn.onchange = updatePreview;
        lunarIn.oninput = updatePreview;

        // 自动检测人设
        overlay.querySelector('#charBdayAutoDetect').onclick = async () => {
            let friends = [];
            try { const d = await window.getLatestQQData(); friends = d.friends || []; } catch (e) { }
            const friend = friends.find(f => f.id === charId);
            if (!friend || !friend.persona) { preview.innerHTML = '未找到人设信息'; return; }

            const bdayRegex = /(\d{4})[年\-\/.](\d{1,2})[月\-\/.](\d{1,2})[日号]?/;
            const match = friend.persona.match(bdayRegex);
            if (match) {
                const [, fy, fm, fd] = match;
                solarIn.value = `${fy}-${fm.padStart(2, '0')}-${fd.padStart(2, '0')}`;
                updatePreview();
                preview.innerHTML = `✅ 从人设中识别到: ${fy}年${fm}月${fd}日 ` + (preview.innerHTML || '');
                this.audio.playSfx('coin');
            } else {
                // 尝试匹配不带年份的（如"3月14日"）
                const shortRegex = /(\d{1,2})[月\-\/.](\d{1,2})[日号]/;
                const shortMatch = friend.persona.match(shortRegex);
                if (shortMatch) {
                    const [, sm, sd] = shortMatch;
                    solarIn.value = `2000-${sm.padStart(2, '0')}-${sd.padStart(2, '0')}`;
                    updatePreview();
                    preview.innerHTML = `✅ 从人设中识别到: ${sm}月${sd}日 (年份默认2000)`;
                    this.audio.playSfx('coin');
                } else {
                    preview.innerHTML = '❌ 未在人设中找到生日信息请手动输入';
                }
            }
        };

        overlay.querySelector('#charBdayCancel').onclick = () => overlay.remove();

        const deleteBtn = overlay.querySelector('#charBdayDelete');
        if (deleteBtn) {
            deleteBtn.onclick = () => {
                if (confirm(`确定删除 ${charName} 的生日记录吗？`)) {
                    this.store.update(d => {
                        if (d.characterBirthdays) delete d.characterBirthdays[charId];
                    });
                    overlay.remove();
                    if (parentModal) parentModal.remove();
                    this.openCharacterBirthdayList();
                    this.showToast(`已删除 ${charName} 的生日`);
                }
            };
        }

        overlay.querySelector('#charBdayConfirm').onclick = () => {
            if (!solarIn.value) return alert('请设置日期');
            const typeVal = overlay.querySelector('input[name="charBdayType"]:checked').value;
            this.store.update(d => {
                if (!d.characterBirthdays) d.characterBirthdays = {};
                d.characterBirthdays[charId] = {
                    date: solarIn.value,
                    type: typeVal,
                    lunarDate: lunarIn.value || '',
                    setTime: Date.now()
                };
            });
            overlay.remove();
            if (parentModal) parentModal.remove();
            this.openCharacterBirthdayList();
            this.showToast(`已设置 ${charName} 的生日 🎂`);
            this.audio.playSfx('coin');
        };
    }

    // ========== 角色生日派对 ==========
    async startCharacterBirthdayParty(birthdayCharId) {
        let friends = [];
        let birthdayChar = null;
        let userName = '我';
        try {
            const qqData = await window.getLatestQQData();
            friends = qqData.friends || [];
            birthdayChar = friends.find(f => f.id === birthdayCharId);
            if (qqData.user && qqData.user.name) userName = qqData.user.name;
        } catch (e) { }

        if (!birthdayChar) { this.showToast('未找到该角色'); return; }

        const otherFriends = friends.filter(f => f.id !== birthdayCharId);

        let avatarUrl = birthdayChar.avatar;
        if (avatarUrl && avatarUrl.startsWith('img_')) {
            try { avatarUrl = await window.db.getImage(avatarUrl); } catch (e) { }
        }
        if (!avatarUrl) avatarUrl = window.Utils ? window.Utils.generateDefaultAvatar(birthdayChar.name) : '';

        let guestListHtml = '';
        for (const f of otherFriends) {
            let fAvatar = f.avatar;
            if (fAvatar && fAvatar.startsWith('img_')) {
                try { fAvatar = await window.db.getImage(fAvatar); } catch (e) { }
            }
            if (!fAvatar) fAvatar = window.Utils ? window.Utils.generateDefaultAvatar(f.name) : '';
            guestListHtml += `
                <div class="select-item char-party-guest" data-id="${f.id}" style="display:flex;align-items:center;gap:10px;padding:10px;cursor:pointer;border-radius:12px;border:2px solid transparent;transition:all 0.2s;">
                    <div style="width:36px;height:36px;border-radius:50%;background-image:url('${fAvatar}');background-size:cover;background-position:center;flex-shrink:0;"></div>
                    <span style="font-size:14px;color:var(--bday-text);">${f.name}</span>
                </div>
            `;
        }

        const data = this.store.get();
        const userGifts = data.gifts || [];
        let giftsHtml = '';
        if (userGifts.length === 0) {
            giftsHtml = '<div style="text-align:center;padding:10px;color:var(--bday-text-light);font-size:13px;">礼物柜是空的去玩游戏赢礼物吧！</div>';
        } else {
            giftsHtml = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">';
            userGifts.forEach(g => {
                giftsHtml += `
                    <div class="char-party-gift" data-gift-id="${g.id}" data-gift-json='${JSON.stringify(g).replace(/'/g, "'")}' style="text-align:center;padding:8px;cursor:pointer;border-radius:12px;border:2px solid transparent;transition:all 0.2s;background:rgba(0,0,0,0.02);">
                        <div style="font-size:24px;">${g.emoji || '🎁'}</div>
                        <div style="font-size:10px;color:var(--bday-text-light);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${g.name || g.desc || '礼物'}</div>
                    </div>
                `;
            });
            giftsHtml += '</div>';
        }

        const pageHtml = `
            <div style="padding:16px;font-family:var(--bday-font);">
                <div style="text-align:center;margin-bottom:20px;">
                    <div style="width:80px;height:80px;border-radius:50%;background-image:url('${avatarUrl}');background-size:cover;background-position:center;margin:0 auto 10px;border:4px solid var(--bday-pink);box-shadow:0 4px 20px rgba(255,182,193,0.4);"></div>
                    <h2 style="color:var(--bday-pink-deep);margin-bottom:4px;">🎉 ${birthdayChar.name} 的生日派对</h2>
                    <div style="font-size:13px;color:var(--bday-text-light);">为 TA 准备一场难忘的生日！</div>
                </div>

                <div style="margin-bottom:20px;">
                    <div style="font-size:14px;font-weight:bold;color:var(--bday-text);margin-bottom:8px;">🎁 选择礼物</div>
                    <div style="font-size:12px;color:var(--bday-text-light);margin-bottom:8px;">从你的礼物柜中挑选一份送给 ${birthdayChar.name}</div>
                    <div id="charGiftList" style="max-height:120px;overflow-y:auto;border:1px solid rgba(0,0,0,0.05);border-radius:12px;padding:6px;">
                        ${giftsHtml}
                    </div>
                    <div id="selectedGiftDisplay" style="text-align:center;font-size:13px;color:var(--bday-pink-deep);margin-top:6px;min-height:20px;"></div>
                </div>

                ${otherFriends.length > 0 ? `
                <div style="margin-bottom:20px;">
                    <div style="font-size:14px;font-weight:bold;color:var(--bday-text);margin-bottom:8px;">👥 邀请宾客</div>
                    <div style="font-size:12px;color:var(--bday-text-light);margin-bottom:8px;">选择要邀请来参加派对的角色（可多选）</div>
                    <div id="charGuestList" style="max-height:180px;overflow-y:auto;border:1px solid rgba(0,0,0,0.05);border-radius:12px;padding:6px;">
                        ${guestListHtml}
                    </div>
                </div>
                ` : `<div style="text-align:center;padding:10px;color:var(--bday-text-light);font-size:13px;">只有你和 ${birthdayChar.name} 的二人世界 💕</div>`}

                <button class="bday-btn bday-btn-primary" id="charPartyStartBtn" style="width:100%;font-size:15px;padding:12px;">
                    🎉 开始派对！
                </button>

                <div id="charPartyResult" style="display:none;margin-top:20px;"></div>
            </div>
        `;

        const modal = this.createSubPage(`🎂 ${birthdayChar.name}的生日`, pageHtml);

        // 绑定礼物选择
        let selectedGift = null;
        modal.querySelectorAll('.char-party-gift').forEach(el => {
            el.onclick = () => {
                modal.querySelectorAll('.char-party-gift').forEach(e => {
                    e.style.borderColor = 'transparent';
                    e.style.background = 'rgba(0,0,0,0.02)';
                });
                el.style.borderColor = 'var(--bday-pink)';
                el.style.background = 'var(--bday-pink-pale)';
                selectedGift = JSON.parse(el.dataset.giftJson.replace(/'/g, "'"));
                modal.querySelector('#selectedGiftDisplay').innerText = `已选择: ${selectedGift.emoji || '🎁'} ${selectedGift.name || selectedGift.desc || '礼物'}`;
            };
        });

        // 绑定宾客选择
        modal.querySelectorAll('.char-party-guest').forEach(el => {
            el.onclick = () => {
                const isSelected = el.style.borderColor === 'var(--bday-pink)';
                el.style.borderColor = isSelected ? 'transparent' : 'var(--bday-pink)';
                el.style.background = isSelected ? 'transparent' : 'var(--bday-pink-pale)';
            };
        });

        // 开始派对按钮
        modal.querySelector('#charPartyStartBtn').onclick = async () => {
            const selectedGuestEls = modal.querySelectorAll('.char-party-guest[style*="var(--bday-pink)"]');
            const guestIds = Array.from(selectedGuestEls).map(el => el.dataset.id);

            const startBtn = modal.querySelector('#charPartyStartBtn');
            startBtn.disabled = true;
            startBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 派对进行中...';

            const resultEl = modal.querySelector('#charPartyResult');
            resultEl.style.display = 'block';
            resultEl.innerHTML = '<div style="text-align:center;padding:20px;"><i class="fas fa-magic fa-spin" style="color:var(--bday-pink);font-size:24px;"></i><div style="margin-top:8px;color:var(--bday-text-light);">AI 正在编排派对剧本...</div></div>';

            this.audio.playSfx('cheer');
            this.effects.burstConfetti(50);

            if (selectedGift) {
                this.store.update(d => {
                    d.gifts = d.gifts.filter(g => g.id !== selectedGift.id);
                });
            }

            const guests = friends.filter(f => guestIds.includes(f.id));
            const allParticipants = [birthdayChar, ...guests];

            const giftDesc = selectedGift ? `${userName}送了一份「${selectedGift.emoji || '🎁'} ${selectedGift.name || selectedGift.desc || '神秘礼物'}」(${selectedGift.rarity || '普通'}级)` : `${userName}没有带礼物但带来了满满的心意`;

            const globalContext = window.MemoryManager ? window.MemoryManager.getGlobalContext() : { recentChats: [] };
            const memoryPrompt = globalContext.recentChats.length > 0 ? `\n[${userName}和这些角色最近发生的事]:\n${globalContext.recentChats.slice(0, 5).join('\n')}\n` : '';

            const prompt = `今天是【${birthdayChar.name}】的生日！【${userName}】为TA举办了一场生日派对。

【重要】这是一个以${userName}为第一视角的沉浸式生日派对剧本。${userName}是派对的主办人是在场的核心人物所有角色都会和${userName}互动。请用"你"来称呼${userName}，让${userName}感受到自己真的在现场。

【寿星】
${birthdayChar.name} (人设:${birthdayChar.persona ? birthdayChar.persona.substring(0, 200) : '未知'})

【宾客】
${guests.length > 0 ? guests.map(g => `${g.name} (人设:${g.persona ? g.persona.substring(0, 100) : '未知'})`).join('\n') : '没有其他宾客只有你和' + birthdayChar.name}

【礼物】
${giftDesc}

${memoryPrompt}

【任务】
以第二人称（"你"）写一段沉浸式的生日派对剧本(600-800字)。${userName}是主角全程参与派对。

包含以下环节：
1. 🎉 你精心布置好了派对现场，${birthdayChar.name}走进来时的场景——TA看到你准备的一切时是什么反应？
2. 🎁 你亲手把礼物递给${birthdayChar.name}——${selectedGift ? `TA拆开${selectedGift.rarity || '普通'}级的「${selectedGift.name || '礼物'}」后有什么反应？（稀有度越高越惊喜）` : 'TA对你的到来本身就很开心'}
3. 🎂 你们一起唱生日歌、吹蜡烛——${birthdayChar.name}许了什么愿？TA有没有偷偷看你一眼？
${guests.length > 0 ? `4. 💬 每个宾客给${birthdayChar.name}的祝福以及他们和你之间的互动
5. 🎭 派对中的趣事——有人吃醋？有人搞笑？有人偷偷感动？` : `4. 💕 只有你们两个人的温馨时光——${birthdayChar.name}对你说了什么悄悄话？`}
6. 📸 派对结束——${birthdayChar.name}最后对你说了什么？

要求：
- 用"你"称呼${userName}，让读者有强烈的参与感
- 每个角色的语气和行为必须完全符合人设
- 包含动作描写（如*${birthdayChar.name}害羞地低下了头*）
- ${birthdayChar.name}要真诚地感谢你
- 整体氛围温馨有爱读了让人会心一笑`;

            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');

            if (apiConfig.chatApiKey) {
                try {
                    const dialogue = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);

                    resultEl.innerHTML = `
                        <div style="background:linear-gradient(135deg,rgba(255,228,236,0.5),rgba(255,243,196,0.5));border-radius:16px;padding:16px;border:1.5px solid rgba(255,182,193,0.3);">
                            <div style="text-align:center;font-size:16px;font-weight:bold;color:var(--bday-pink-deep);margin-bottom:12px;">
                                🎉 ${birthdayChar.name} 的生日派对
                            </div>
                            <div id="charPartyDialogue" style="font-size:14px;color:var(--bday-text);line-height:1.8;white-space:pre-wrap;"></div>
                        </div>

                        ${selectedGift ? `
                        <div style="background:var(--bday-yellow);border-radius:12px;padding:12px;margin-top:12px;text-align:center;">
                            <div style="font-size:24px;">${selectedGift.emoji || '🎁'}</div>
                            <div style="font-size:13px;color:var(--bday-text);font-weight:bold;">已送出: ${selectedGift.name || '礼物'}</div>
                            <div style="font-size:11px;color:var(--bday-text-light);">${selectedGift.rarity || '普通'}级</div>
                        </div>` : ''}

                        <div style="text-align:center;margin-top:16px;">
                            <button class="bday-btn bday-btn-primary" id="charPartyDoneBtn" style="padding:10px 30px;">
                                📸 保存回忆
                            </button>
                        </div>
                    `;

                    const dialogueEl = resultEl.querySelector('#charPartyDialogue');
                    await this.typeWriter(dialogueEl, dialogue, 25);

                    this.audio.playSfx('cheer');
                    this.effects.burstConfetti(60);

                    // 保存回忆 + 注入角色记忆
                    resultEl.querySelector('#charPartyDoneBtn').onclick = async () => {
                        const doneBtn = resultEl.querySelector('#charPartyDoneBtn');
                        doneBtn.disabled = true;
                        doneBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 保存中...';

                        // 1. 写入生日日记
                        this.store.update(d => {
                            if (!d.diaries) d.diaries = [];
                            d.diaries.unshift({
                                id: Date.now(),
                                content: `🎂 给${birthdayChar.name}过了生日！\n${guests.length > 0 ? `宾客：${guests.map(g => g.name).join('、')}\n` : ''}${selectedGift ? `送了${selectedGift.emoji || '🎁'}${selectedGift.name || '礼物'}` : ''}`,
                                time: Date.now()
                            });
                            const year = new Date().getFullYear().toString();
                            if (!d.yearlyStats[year]) d.yearlyStats[year] = {};
                            if (!d.yearlyStats[year].charParties) d.yearlyStats[year].charParties = [];
                            d.yearlyStats[year].charParties.push({
                                charId: birthdayCharId,
                                charName: birthdayChar.name,
                                guests: guests.map(g => g.name),
                                gift: selectedGift ? selectedGift.name : null,
                                time: Date.now()
                            });
                        });

                        this.awardBadge('char_party_host', '派对主办人', '🎉');

                        // 2. 生成记忆总结并注入到角色记忆
                        const memorySummary = await this.generatePartyMemorySummary(
                            userName, birthdayChar, guests, selectedGift, dialogue, apiConfig
                        );

                        if (memorySummary && window.MemoryManager) {
                            // 注入寿星的记忆
                            window.MemoryManager.addMemory(birthdayCharId, {
                                type: 'birthday_party',
                                summary: memorySummary,
                                timestamp: Date.now(),
                                importance: 'high'
                            });

                            // 注入每个宾客的记忆
                            for (const guest of guests) {
                                window.MemoryManager.addMemory(guest.id, {
                                    type: 'birthday_party',
                                    summary: `参加了${birthdayChar.name}的生日派对，${userName}是主办人。${memorySummary}`,
                                    timestamp: Date.now(),
                                    importance: 'medium'
                                });
                            }
                        }

                        doneBtn.innerHTML = '✅ 已保存';
                        this.showToast('回忆已保存角色们会记住这次生日 💕');
                    };

                } catch (e) {
                    console.error(e);
                    resultEl.innerHTML = `<div style="text-align:center;padding:20px;color:var(--bday-text-light);">AI生成失败但派对的心意已经传达！🎂<br><small>${e.message || ''}</small></div>`;
                }
            } else {
                resultEl.innerHTML = `
                    <div style="text-align:center;padding:20px;">
                        <div style="font-size:48px;margin-bottom:10px;">🎂🎉</div>
                        <div style="font-size:16px;color:var(--bday-pink-deep);font-weight:bold;margin-bottom:8px;">生日快乐, ${birthdayChar.name}！</div>
                        <div style="font-size:13px;color:var(--bday-text-light);">（配置 API Key 后可体验 AI 生成的派对剧情）</div>
                        ${selectedGift ? `<div style="margin-top:10px;font-size:24px;">${selectedGift.emoji || '🎁'} 已送出礼物！</div>` : ''}
                    </div>
                `;
            }

            startBtn.style.display = 'none';
        };
    }


    // ========== 生成派对记忆总结并注入角色记忆 ==========
    async generatePartyMemorySummary(userName, birthdayChar, guests, selectedGift, fullDialogue, apiConfig) {
        if (!apiConfig || !apiConfig.chatApiKey) {
            // 无API时生成简单记忆
            const guestNames = guests.length > 0 ? `，${guests.map(g => g.name).join('、')}也来了` : '';
            const giftText = selectedGift ? `${userName}送了${selectedGift.emoji || '🎁'}${selectedGift.name || '礼物'}(${selectedGift.rarity || '普通'}级)` : `${userName}亲自来庆祝`;
            return `${userName}为${birthdayChar.name}举办了生日派对${guestNames}。${giftText}。大家一起唱了生日歌、吹了蜡烛度过了温馨快乐的一天。`;
        }

        try {
            const prompt = `请根据以下生日派对剧本生成一段简洁的【记忆总结】(80-120字)，用于存入角色的长期记忆中。

派对剧本：
${fullDialogue.substring(0, 1500)}

要求：
1. 以第三人称客观记录发生了什么
2. 包含：谁办的派对、送了什么礼物、有哪些人参加、派对中最难忘的瞬间
3. 语气简洁温暖像日记摘要
4. 用"${userName}"称呼主办人不要说"用户"
5. 80-120字即可`;

            const summary = await window.API.callAI([{ role: 'user', content: prompt }], apiConfig);
            return summary.trim();
        } catch (e) {
            console.error('生成记忆总结失败:', e);
            const guestNames = guests.length > 0 ? `，${guests.map(g => g.name).join('、')}也参加了` : '';
            const giftText = selectedGift ? `${userName}送了${selectedGift.name || '礼物'}` : '';
            return `${userName}为${birthdayChar.name}举办了生日派对${guestNames}。${giftText}。大家度过了快乐的一天。`;
        }
    }

    // ========== 工具方法 ==========
    createSubPage(title, bodyHtml) {
        // 在创建新页面前强制移除所有已存在的子页面防止意外叠加导致按钮无法点击
        document.querySelectorAll('#birthdayApp > .sub-page').forEach(p => p.remove());

        const modal = document.createElement('div');
        modal.className = 'sub-page';

        modal.style.cssText = 'display:flex;flex-direction:column;position:fixed;top:0;left:0;width:100%;height:100%;z-index:2000;background:#fff;overflow:hidden;box-sizing:border-box;';



        modal.innerHTML = `
            <div class="sub-header" style="display:flex;align-items:center;padding:10px 12px;border-bottom:1px solid rgba(0,0,0,0.05);flex-shrink:0;position:relative;z-index:10;">
                <button class="back-btn" id="subPageBack" style="width:34px;height:34px;border:none;background:transparent;font-size:18px;cursor:pointer;color:var(--bday-text,#333);"><i class="fas fa-chevron-left"></i></button>
                <span class="sub-title" style="flex:1;text-align:center;font-size:16px;font-weight:700;font-family:var(--bday-font,sans-serif);color:var(--bday-text,#333);">${title}</span>
                <span style="width:34px;"></span>
            </div>
            <div style="flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;">${bodyHtml}</div>
        `;
        document.getElementById('birthdayApp').appendChild(modal);
        modal.querySelector('#subPageBack').onclick = () => modal.remove();
        return modal;
    }


    lightenColor(hex, percent) {
        const num = parseInt(hex.replace('#', ''), 16);
        const r = Math.min(255, (num >> 16) + Math.round(255 * percent / 100));
        const g = Math.min(255, ((num >> 8) & 0x00FF) + Math.round(255 * percent / 100));
        const b = Math.min(255, (num & 0x0000FF) + Math.round(255 * percent / 100));
        return `rgb(${r},${g},${b})`;
    }
}

// ============================================================
// 6. 初始化
// ============================================================
window.BirthdayApp = new BirthdayApp();
