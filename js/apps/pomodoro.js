window.PomodoroApp = {
    // 状态管理
    timer: null,
    timeLeft: 0,
    totalDuration: 0,
    isFocusing: false,
    isPaused: false,
    
    currentView: 'planList', // planList, focusSetup, focusRunning, stats, data, success
    currentPlan: null, // {id, name, duration}
    
    // 专注设置状态
    setupState: {
        duration: 25,
        charIds: [],
        musicId: null
    },

    // 运行时数据
    runtimeScript: [], 
    pokeReactions: {}, // {charId: ["...", "..."]}
    completionPraise: "太棒了，你完成了专注！", 
    currentDisplayCharId: null, // 当前显示的角色ID
    currentMusic: null,
    
    // 数据存储 (LocalStorage + IndexedDB)
    store: {
        plans: [], // {id, name, defaultDuration}
        records: [], // {id, planId, planName, startTime, duration, charIds, log: []}
        medias: [], // {id, name, type, url/blobId}
        settings: {
            apiInterval: 30 // 分钟
        }
    },

    init: async function() {
        this.loadData();
        await this.renderApp();
        this.setupAudio();
        
        // 默认初始化一些计划（如果是首次使用）
        if (this.store.plans.length === 0) {
            this.store.plans = [
                { id: 'p1', name: '高效工作', defaultDuration: 25 },
                { id: 'p2', name: '深度阅读', defaultDuration: 45 },
                { id: 'p3', name: '轻松学习', defaultDuration: 15 }
            ];
            this.saveData();
        }
    },

    loadData: function() {
        const saved = localStorage.getItem('pomodoro_data_v2');
        if (saved) {
            const data = JSON.parse(saved);
            this.store = { ...this.store, ...data };
        }
    },

    saveData: function() {
        localStorage.setItem('pomodoro_data_v2', JSON.stringify(this.store));
    },

    // ================== Navigation & View Router ==================
    renderApp: async function() {
        const container = document.getElementById('pomodoroApp');
        if (!container) return;

        // 基础框架
        container.innerHTML = `
            <div class="pomo-header" id="pomoHeader">
                <span id="pomoTitle">专注计划</span>
                <div class="pomo-btn-icon" id="pomoHeaderRightBtn" style="display:none;"><i class="fas fa-plus"></i></div>
            </div>

            <div id="pomo-content" style="flex:1;overflow:hidden;position:relative;display:flex;flex-direction:column;">
                <!-- Views will be injected here -->
            </div>

            <div class="pomo-nav">
                <div class="pomo-nav-item active" data-view="planList" onclick="window.PomodoroApp.switchView('planList')">
                    <i class="far fa-clock"></i><span>时钟</span>
                </div>
                <div class="pomo-nav-item" data-view="stats" onclick="window.PomodoroApp.switchView('stats')">
                    <i class="fas fa-chart-bar"></i><span>统计</span>
                </div>
                <div class="pomo-nav-item" data-view="data" onclick="window.PomodoroApp.switchView('data')">
                    <i class="fas fa-database"></i><span>数据</span>
                </div>
            </div>

            <!-- Drawers & Overlays -->
            <div class="pomo-overlay" id="pomoOverlay" onclick="window.PomodoroApp.closeDrawer()"></div>
            <div class="pomo-drawer" id="pomoDrawer">
                <div class="pomo-drawer-header">
                    <span class="pomo-drawer-title" id="drawerTitle">设置</span>
                    <i class="fas fa-times" onclick="window.PomodoroApp.closeDrawer()" style="cursor:pointer;padding:10px;"></i>
                </div>
                <div class="pomo-drawer-content" id="drawerContent"></div>
            </div>

            <!-- Mini Player -->
            <div class="pomo-mini-player" id="pomoMiniPlayer">
                <i class="fas fa-music" style="color:#ff6b6b;"></i>
                <span style="flex:1;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" id="miniPlayerTitle">未播放</span>
                <i class="fas fa-play" id="miniPlayerBtn" onclick="window.PomodoroApp.toggleMusic()" style="cursor:pointer;padding:5px;"></i>
            </div>
            
            <input type="file" id="pomoMusicInput" hidden accept="audio/*,video/*">
        `;

        this.switchView(this.currentView);
    },

    switchView: function(viewName, params = {}) {
        this.currentView = viewName;
        const content = document.getElementById('pomo-content');
        const headerTitle = document.getElementById('pomoTitle');
        const nav = document.querySelector('.pomo-nav');
        const rightBtn = document.getElementById('pomoHeaderRightBtn');
        
        // Reset header
        rightBtn.style.display = 'none';
        rightBtn.onclick = null;

        // Reset nav state
        document.querySelectorAll('.pomo-nav-item').forEach(el => {
            el.classList.toggle('active', el.dataset.view === viewName);
        });

        // 视图路由
        switch (viewName) {
            case 'planList':
                headerTitle.innerText = '专注计划';
                nav.style.display = 'flex';
                this.renderPlanList(content);
                break;
 // [上一行] this.currentPlan = params.plan;
            case 'focusSetup':
                headerTitle.innerText = '准备专注';
                nav.style.display = 'none';
                this.currentPlan = params.plan;
                this.setupState.duration = this.currentPlan.defaultDuration;

                // 🔴 核心修复：异步获取最新 QQ 数据防止旧数据覆盖
                (async () => {
                    const latestData = await window.getLatestQQData();
                    const friends = latestData.friends || [];
                    if (friends.length > 0 && this.setupState.charIds.length === 0) {
                        this.setupState.charIds = [friends[0].id];
                    }
                    this.renderFocusSetup(content);
                })();
                return; // 因为变成异步了这里直接 return，防止同步渲染
// [下一行] case 'focusRunning':

            case 'focusRunning':
                headerTitle.innerText = '专注中...';
                nav.style.display = 'none';
                this.renderFocusRunning(content);
                break;
            case 'success':
                headerTitle.innerText = '🎉 任务完成';
                nav.style.display = 'none';
                this.renderSuccess(content);
                break;
            case 'stats':
                headerTitle.innerText = '数据统计';
                nav.style.display = 'flex';
                this.renderStats(content);
                break;
            case 'data':
                headerTitle.innerText = '数据管理';
                nav.style.display = 'flex';
                this.renderData(content);
                break;
        }
    },

    // ================== View: Plan List ==================
    renderPlanList: function(container) {
        let html = '<div class="pomo-plan-list">';
        
        if (this.store.plans.length === 0) {
            html += '<div style="text-align:center;padding:50px;color:#999;">暂无计划，点击右下角添加</div>';
        } else {
            this.store.plans.forEach(plan => {
                html += `
                    <div class="pomo-card pomo-plan-item" onclick="window.PomodoroApp.switchView('focusSetup', {plan: window.PomodoroApp.getPlan('${plan.id}')})">
                        <div class="pomo-plan-info">
                            <h3>${plan.name}</h3>
                            <p>默认时长: ${plan.defaultDuration} 分钟</p>
                        </div>
                        <i class="fas fa-chevron-right" style="color:#eee;"></i>
                    </div>
                `;
            });
        }
        
        html += '</div>';
        
        // Add Button
        html += `<div class="pomo-add-btn" onclick="window.PomodoroApp.addPlan()"><i class="fas fa-plus"></i></div>`;
        
        container.innerHTML = html;
    },

    getPlan: function(id) {
        return this.store.plans.find(p => p.id === id);
    },

    addPlan: function() {
        window.Utils.showCustomDialog({
            title: '新建计划',
            inputs: [
                { id: 'name', placeholder: '计划名称 (如: 阅读)' },
                { id: 'duration', type: 'number', placeholder: '默认时长 (分钟)', value: 25 }
            ],
            buttons: [
                { text: '取消', class: 'cancel', value: false },
                { text: '创建', class: 'confirm', value: true }
            ]
        }).then(res => {
            if (res.action && res.inputs.name) {
                this.store.plans.push({
                    id: 'p_' + Date.now(),
                    name: res.inputs.name,
                    defaultDuration: parseInt(res.inputs.duration) || 25
                });
                this.saveData();
                this.renderPlanList(document.getElementById('pomo-content'));
            }
        });
    },

    // ================== View: Focus Setup ==================
    renderFocusSetup: function(container) {
        // 构建 UI
        container.innerHTML = `
            <div class="pomo-setup-container">
                <div>
                    <div class="pomo-section-title">专注时长 (分钟)</div>
                    <div class="pomo-duration-picker">
                        <button class="pomo-duration-btn" onclick="window.PomodoroApp.adjustDuration(-5)"><i class="fas fa-minus"></i></button>
                        <div class="pomo-duration-display" id="setupDuration">${this.setupState.duration}</div>
                        <button class="pomo-duration-btn" onclick="window.PomodoroApp.adjustDuration(5)"><i class="fas fa-plus"></i></button>
                    </div>
                </div>

                <div>
                    <div class="pomo-section-title">陪伴角色 (可多选)</div>
                    <div class="pomo-card" style="margin:0;padding:15px;max-height:200px;overflow-y:auto;" id="charSelectorGrid">
                        <!-- Characters injected via JS -->
                    </div>
                </div>

                <div>
                    <div class="pomo-section-title">背景音乐</div>
                    <div class="pomo-card" style="margin:0;padding:15px;display:flex;justify-content:space-between;align-items:center;" onclick="window.PomodoroApp.openMusicDrawer()">
                        <span id="setupMusicName">${this.getMusicName(this.setupState.musicId) || '无背景音乐'}</span>
                        <i class="fas fa-chevron-right" style="color:#eee;"></i>
                    </div>
                </div>

                <div style="text-align:center;margin-top:20px;">
                    <button class="pomo-start-btn" style="width:80%;" onclick="window.PomodoroApp.startFocus()">开始专注</button>
                    <div style="margin-top:15px;font-size:13px;color:#999;cursor:pointer;" onclick="window.PomodoroApp.switchView('planList')">返回列表</div>
                </div>
            </div>
        `;

        this.renderCharSelector();
    },

    adjustDuration: function(delta) {
        let newDur = this.setupState.duration + delta;
        if (newDur < 5) newDur = 5;
        if (newDur > 180) newDur = 180;
        this.setupState.duration = newDur;
        document.getElementById('setupDuration').innerText = newDur;
    },

    renderCharSelector: function() {
        const grid = document.getElementById('charSelectorGrid');
        if (!grid || !window.QQApp) return;

        const friends = window.QQApp.store.get().friends || [];
        
        let html = '<div class="pomo-grid-selector">';
        friends.forEach(f => {
            const isSelected = this.setupState.charIds.includes(f.id);
            // 头像处理
            let avatar = f.avatar;
            // 异步加载暂不处理，直接用 generateDefaultAvatar 或等待 img 标签自动加载
            const showAvatar = (!avatar || avatar.startsWith('img_')) ? window.Utils.generateDefaultAvatar(f.name) : avatar;

            html += `
                <div class="pomo-char-item ${isSelected ? 'selected' : ''}" onclick="window.PomodoroApp.toggleChar('${f.id}')">
                    <div class="pomo-char-avatar" style="background-image:url('${showAvatar}')" data-id="${f.avatar}"></div>
                    <div class="pomo-char-check"><i class="fas fa-check"></i></div>
                    <div class="pomo-char-name">${f.name}</div>
                </div>
            `;
        });
        html += '</div>';
        grid.innerHTML = html;

        // 异步加载真实头像
        grid.querySelectorAll('.pomo-char-avatar').forEach(async el => {
            const id = el.dataset.id;
            if (id && id.startsWith('img_')) {
                const url = await window.db.getImage(id);
                if (url) el.style.backgroundImage = `url('${url}')`;
            }
        });
    },

    toggleChar: function(id) {
        if (this.setupState.charIds.includes(id)) {
            this.setupState.charIds = this.setupState.charIds.filter(i => i !== id);
        } else {
            this.setupState.charIds.push(id);
        }
        this.renderCharSelector();
    },

    getMusicName: function(id) {
        if (!id) return null;
        const m = this.store.medias.find(x => x.id === id);
        return m ? m.name : null;
    },

    // ================== Logic: Start Focus ==================
    startFocus: async function() {
        if (this.setupState.charIds.length === 0) return window.Utils.showToast('请至少选择一个陪伴角色');

        this.timeLeft = this.setupState.duration * 60;
        this.totalDuration = this.timeLeft;
        this.isFocusing = true;
        this.isPaused = false;
        this.runtimeScript = [];
        this.currentSessionLog = [];
        this.currentDisplayCharId = this.setupState.charIds[0]; // 默认显示第一个

        // 处理音乐
        if (this.setupState.musicId) {
            const music = this.store.medias.find(m => m.id === this.setupState.musicId);
            if (music) this.playMusic(music);
        }

        this.switchView('focusRunning');
        this.runTimer();
        
        // 异步生成脚本
        this.generateScript();
    },

    // ================== View: Focus Running ==================
    renderFocusRunning: function(container) {
        container.innerHTML = `
            <div class="pomo-running-container">
                <div class="pomo-bubble" id="pomoBubble">开始专注啦，加油！</div>

                <div class="pomo-timer-circle">
                    <svg class="pomo-progress-svg">
                        <circle stroke="#eee" stroke-width="8" fill="transparent" r="130" cx="140" cy="140"></circle>
                        <circle id="pomoProgress" class="pomo-progress-circle" stroke-dasharray="816" stroke-dashoffset="0" r="130" cx="140" cy="140"></circle>
                    </svg>
                    <div class="pomo-focus-avatar" id="pomoFocusAvatar" onclick="window.PomodoroApp.handlePoke()">
                        <img id="pomoAvatarImg" src="">
                    </div>
                </div>

                <div class="pomo-running-time" id="pomoTimeDisplay">
                    ${this.formatTime(this.timeLeft)}
                </div>

                <div class="pomo-controls-row">
                    <button class="pomo-ctrl-btn secondary" onclick="window.PomodoroApp.stopFocus(true)"><i class="fas fa-times"></i></button>
                    <button class="pomo-ctrl-btn primary" id="pomoPauseBtn" onclick="window.PomodoroApp.togglePause()">
                        <i class="fas fa-pause"></i>
                    </button>
                </div>
            </div>
        `;
        this.updateFocusAvatar();
    },

    updateFocusAvatar: async function() {
        const img = document.getElementById('pomoAvatarImg');
        if (!img || !this.currentDisplayCharId) return;

        if (window.QQApp) {
            const char = window.QQApp.store.get().friends.find(f => f.id === this.currentDisplayCharId);
            if (char) {
                if (char.avatar.startsWith('img_')) {
                    const url = await window.db.getImage(char.avatar);
                    img.src = url;
                } else {
                    img.src = char.avatar || window.Utils.generateDefaultAvatar(char.name);
                }
            }
        }
    },

    formatTime: function(seconds) {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    },

    // ================== Core: Timer & Script ==================
    runTimer: function() {
        if (this.timer) clearInterval(this.timer);
        this.timer = setInterval(() => {
            if (this.isPaused) return;

            this.timeLeft--;
            const display = document.getElementById('pomoTimeDisplay');
            if (display) display.innerText = this.formatTime(this.timeLeft);

            // Update Progress
            const circle = document.getElementById('pomoProgress');
            if (circle) {
                const offset = 816 - (816 * this.timeLeft) / this.totalDuration;
                circle.style.strokeDashoffset = offset;
            }

            // Trigger Events
            this.checkScriptEvents();

            // Finish
            if (this.timeLeft <= 0) {
                this.finishFocus();
            }
        }, 1000);
    },

    togglePause: function() {
        this.isPaused = !this.isPaused;
        const btn = document.getElementById('pomoPauseBtn');
        if (btn) btn.innerHTML = `<i class="fas fa-${this.isPaused ? 'play' : 'pause'}"></i>`;
    },

    stopFocus: function(confirmAbort) {
        if (confirmAbort && !confirm('确定要放弃本次专注吗？')) return;
        
        clearInterval(this.timer);
        this.isFocusing = false;
        this.pauseMusic();
        this.switchView('planList');
    },

    finishFocus: function() {
        clearInterval(this.timer);
        this.isFocusing = false;
        this.pauseMusic();
        
        // Save Record
        const record = {
            id: Date.now(),
            planId: this.currentPlan.id,
            planName: this.currentPlan.name,
            startTime: Date.now() - this.totalDuration * 1000,
            duration: Math.floor(this.totalDuration / 60),
            charIds: [...this.setupState.charIds],
            log: this.currentSessionLog
        };
        this.store.records.unshift(record);
        this.saveData();

        // 尝试写入 QQ 聊天记录
        this.syncToQQ(record);

        this.switchView('success');
    },

// [上一行] syncToQQ: function(record) {
    syncToQQ: async function(record) {
        // 🔴 核心修复：使用全局同步接口替代局部更新
        const data = await window.getLatestQQData();

        record.charIds.forEach(charId => {
            if (!data.messages[charId]) data.messages[charId] = [];
            data.messages[charId].push({
                id: Date.now(),
                senderId: 'system',
                senderName: '系统',
                content: `[专注结束] 陪你一起完成了 ${record.duration} 分钟的"${record.planName}"计划。`,
                type: 'system',
                timestamp: Date.now(),
                status: 'normal'
            });
        });

        // 统一保存到所有仓库
        await window.saveLatestQQData(data);

        // 如果 QQ 窗口在刷一下界面
        if (window.QQApp && window.QQApp.renderMessages) {
            window.QQApp.renderMessages();
        }
    },
// [下一行] // ================== API Logic ==================


    // ================== API Logic ==================
    generateScript: async function() {
// [上一行] generateScript: async function() {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) return;

        // 🔴 核心修复：使用保镖函数获取最新数据发给 AI
        const latestQQData = await window.getLatestQQData();
        const friends = latestQQData.friends || [];
        const chars = this.setupState.charIds.map(id => friends.find(f => f.id === id)).filter(Boolean);
// [下一行] if (chars.length === 0) return;

        
        if (chars.length === 0) return;

        // 构建详细 Prompt
        const charDescs = chars.map(c => `
角色名：${c.name}
人设：${c.persona}
长期记忆：${c.memory?.summary || '无'}
`).join('\n---\n');

        const duration = Math.floor(this.timeLeft / 60);
        const prompt = `你正在为一个番茄钟专注软件生成陪伴脚本。
用户正在进行"${this.currentPlan.name}"计划，预计专注 ${duration} 分钟。

【参与角色】
${charDescs}

【任务要求】
请生成一个 JSON 对象，包含以下内容：
1. "schedule": 一个数组，包含专注期间的对话事件。
   - "triggerAt": 触发时间（第几分钟，从 0 到 ${duration}）。
   - "charId": 发言角色的名字（必须是上述角色之一）。
   - "text": 鼓励、督促或角色间互动的台词。
   - 频率：大约每 5-8 分钟一句。
   - 如果是多人，请安排角色轮流发言或简短互动（如互相吃醋、比拼谁更关心用户）。
2. "poke_reactions": 一个对象，key 是角色名，value 是一个字符串数组（包含3句该角色被戳一戳时的反应台词）。
3. "completion_praise": 专注完成时的夸夸文案（如果是多人，可以是某一个角色的发言，或联合祝贺）。

只返回 JSON，不要 Markdown 格式。`;

        try {
            const res = await window.API.callAI([{role: 'system', content: prompt}], apiConfig);
            const json = window.Utils.safeParseJSON(res);
            
            if (json) {
                // 处理 schedule
                if (Array.isArray(json.schedule)) {
                    this.runtimeScript = json.schedule.map(item => ({
                        triggerTime: this.totalDuration - (item.triggerAt * 60), // 转换为倒计时秒数
                        charName: item.charId || item.charName, // 兼容
                        text: item.text
                    }));
                }
                
                // 处理戳一戳
                this.pokeReactions = json.poke_reactions || {};
                
                // 处理结束语
                if (json.completion_praise) {
                    this.completionPraise = json.completion_praise;
                }
                
                console.log('Script loaded:', this.runtimeScript);
            }
        } catch (e) {
            console.error('Pomo API Error', e);
        }
    },

    checkScriptEvents: function() {
        // 查找当前秒数触发的事件
        const events = this.runtimeScript.filter(e => Math.abs(e.triggerTime - this.timeLeft) < 1);
        
        events.forEach(e => {
            this.showBubble(e.text);
            
            // 切换到发言角色
            if (this.setupState.charIds.length > 1 && window.QQApp) {
                const char = window.QQApp.store.get().friends.find(f => f.name === e.charName);
                if (char) {
                    this.currentDisplayCharId = char.id;
                    this.updateFocusAvatar();
                }
            }
            
            // 记录日志
            this.currentSessionLog.push({
                time: new Date().toLocaleTimeString(),
                char: e.charName,
                text: e.text
            });
        });
    },

    handlePoke: function() {
        const el = document.querySelector('.pomo-focus-avatar');
        if (el) {
            el.style.transform = 'scale(0.95)';
            setTimeout(() => el.style.transform = 'scale(1)', 150);
        }

        if (!window.QQApp) return;
        const char = window.QQApp.store.get().friends.find(f => f.id === this.currentDisplayCharId);
        if (!char) return;

        let reactions = this.pokeReactions[char.name] || ['专心点！', '我在看着你呢。', '加油加油！'];
        const text = reactions[Math.floor(Math.random() * reactions.length)];
        this.showBubble(text);
    },

    showBubble: function(text) {
        const b = document.getElementById('pomoBubble');
        if (b) {
            b.innerText = text;
            b.classList.add('show');
            // Reset animation
            b.style.animation = 'none';
            b.offsetHeight; /* trigger reflow */
            b.style.animation = 'popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
            
            // Auto hide after 5s? No, keep it until next message or manual hide maybe better
            // But design asks for bubble style. Let's keep it visible for a while
            if (this.bubbleTimer) clearTimeout(this.bubbleTimer);
            this.bubbleTimer = setTimeout(() => {
                b.classList.remove('show');
            }, 8000);
        }
    },

    // ================== View: Success ==================
    renderSuccess: function(container) {
        container.innerHTML = `
            <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;">
                <div style="font-size:60px;margin-bottom:20px;">🎉</div>
                <h2 style="margin-bottom:10px;">专注完成！</h2>
                <p style="color:#666;margin-bottom:30px;">本次专注时长：${Math.floor(this.totalDuration / 60)} 分钟</p>
                
                <div class="pomo-card" style="width:80%;background:#fff3e0;">
                    <div style="font-size:14px;color:#d35400;line-height:1.6;">
                        "${this.completionPraise}"
                    </div>
                </div>

                <button class="pomo-start-btn" style="margin-top:40px;width:60%;" onclick="window.PomodoroApp.switchView('planList')">
                    返回首页
                </button>
            </div>
        `;
    },

    // ================== Audio System ==================
    audio: new Audio(),
    
    setupAudio: function() {
        this.audio.loop = true;
        const input = document.getElementById('pomoMusicInput');
        if (input) {
            input.onchange = async (e) => {
                const file = e.target.files[0];
                if (file) {
                    // Save to DB
                    const id = await window.db.saveImage(file); // Reuse saveImage for blobs
                    this.store.medias.push({
                        id: id,
                        name: file.name,
                        type: 'local',
                        url: id // store ID
                    });
                    this.saveData();
                    
                    // If in drawer, refresh list
                    if (document.getElementById('pomoDrawer').classList.contains('active')) {
                        this.openMusicDrawer();
                    } else {
                        // If in data view, refresh list
                        if (this.currentView === 'data') this.renderData(document.getElementById('pomo-content'));
                    }
                }
            };
        }
    },

    openMusicDrawer: function() {
        const drawer = document.getElementById('pomoDrawer');
        document.getElementById('drawerTitle').innerText = '选择背景音乐';
        const content = document.getElementById('drawerContent');
        document.getElementById('pomoOverlay').classList.add('active');
        drawer.classList.add('active');

        let html = `
            <div class="pomo-music-item" onclick="document.getElementById('pomoMusicInput').click()" style="cursor:pointer;justify-content:center;color:var(--pomo-primary);">
                <i class="fas fa-plus"></i> &nbsp; 导入本地音频
            </div>
            <div class="pomo-music-item" onclick="window.PomodoroApp.addUrlMusic()" style="cursor:pointer;justify-content:center;color:var(--pomo-primary);">
                <i class="fas fa-link"></i> &nbsp; 添加网络链接
            </div>
            <div class="pomo-section-title" style="margin-top:15px;">我的音乐库</div>
        `;

        this.store.medias.forEach(m => {
            const isSelected = this.setupState.musicId === m.id;
            html += `
                <div class="pomo-music-item" onclick="window.PomodoroApp.selectMusic('${m.id}')">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <i class="fas fa-music" style="color:#eee;"></i>
                        <span class="pomo-item-title">${m.name}</span>
                    </div>
                    ${isSelected ? '<i class="fas fa-check" style="color:var(--pomo-primary);"></i>' : ''}
                </div>
            `;
        });

        content.innerHTML = html;
    },

    addUrlMusic: function() {
        const url = prompt('请输入音频 URL:');
        if (url) {
            const name = prompt('请输入名称:') || '网络音频';
            this.store.medias.push({
                id: 'url_' + Date.now(),
                name: name,
                type: 'url',
                url: url
            });
            this.saveData();
            this.openMusicDrawer();
        }
    },

    selectMusic: function(id) {
        this.setupState.musicId = id;
        document.getElementById('setupMusicName').innerText = this.getMusicName(id);
        this.closeDrawer();
    },

    playMusic: async function(music) {
        let src = music.url;
        if (music.type === 'local' && !src.startsWith('http')) {
            // Load from DB
            const blobBase64 = await window.db.getImage(music.url);
            if (blobBase64) src = blobBase64;
        }
        
        this.currentMusic = music;
        this.audio.src = src;
        
        const miniTitle = document.getElementById('miniPlayerTitle');
        if(miniTitle) miniTitle.innerText = music.name;
        
        document.getElementById('pomoMiniPlayer').classList.add('active');
        this.audio.play();
        document.getElementById('miniPlayerBtn').className = 'fas fa-pause';
    },

    pauseMusic: function() {
        this.audio.pause();
        document.getElementById('miniPlayerBtn').className = 'fas fa-play';
    },

    toggleMusic: function() {
        if (this.audio.paused) {
            this.audio.play();
            document.getElementById('miniPlayerBtn').className = 'fas fa-pause';
        } else {
            this.audio.pause();
            document.getElementById('miniPlayerBtn').className = 'fas fa-play';
        }
    },

    closeDrawer: function() {
        document.getElementById('pomoDrawer').classList.remove('active');
        document.getElementById('pomoOverlay').classList.remove('active');
    },

    // ================== View: Stats & Data ==================
    renderStats: function(container) {
        const totalMins = this.store.records.reduce((acc, r) => acc + r.duration, 0);
        const today = new Date().toLocaleDateString();
        const todayMins = this.store.records
            .filter(r => new Date(r.startTime).toLocaleDateString() === today)
            .reduce((acc, r) => acc + r.duration, 0);

        container.innerHTML = `
            <div class="pomo-stats-summary">
                <div class="pomo-stat-card">
                    <div class="pomo-stat-num">${(totalMins / 60).toFixed(1)}</div>
                    <div class="pomo-stat-label">总专注 (小时)</div>
                </div>
                <div class="pomo-stat-card">
                    <div class="pomo-stat-num">${todayMins}</div>
                    <div class="pomo-stat-label">今日专注 (分钟)</div>
                </div>
            </div>
            
            <div class="pomo-card" style="margin:0 20px;padding:0;overflow:hidden;">
                <table class="pomo-table">
                    <thead><tr><th>时间</th><th>计划</th><th>时长</th></tr></thead>
                    <tbody>
                        ${this.store.records.slice(0, 20).map(r => `
                            <tr>
                                <td>${new Date(r.startTime).toLocaleDateString()}</td>
                                <td>${r.planName}</td>
                                <td>${r.duration}m</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    renderData: function(container) {
        container.innerHTML = `
            <div class="pomo-tab-header">
                <div class="pomo-tab-btn active" onclick="window.PomodoroApp.switchDataTab(this, 'music')">音乐库</div>
                <div class="pomo-tab-btn" onclick="window.PomodoroApp.switchDataTab(this, 'history')">过往回忆</div>
            </div>
            <div class="pomo-data-list" id="dataListContent"></div>
        `;
        this.renderMusicList();
    },

    switchDataTab: function(btn, tab) {
        document.querySelectorAll('.pomo-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (tab === 'music') this.renderMusicList();
        else this.renderHistoryLog();
    },

    renderMusicList: function() {
        const list = document.getElementById('dataListContent');
        list.innerHTML = this.store.medias.map((m, i) => `
            <div class="pomo-music-item">
                <div style="display:flex;align-items:center;gap:10px;">
                    <i class="fas fa-music" style="color:#eee;"></i>
                    <div>
                        <div class="pomo-item-title">${m.name}</div>
                        <div class="pomo-item-sub">${m.type}</div>
                    </div>
                </div>
                <i class="fas fa-trash" style="color:#ccc;cursor:pointer;" onclick="window.PomodoroApp.deleteMusic(${i})"></i>
            </div>
        `).join('') || '<div style="text-align:center;color:#999;margin-top:20px;">暂无音乐</div>';
        
        list.innerHTML += `<div class="pomo-add-btn" onclick="document.getElementById('pomoMusicInput').click()"><i class="fas fa-plus"></i></div>`;
    },

    deleteMusic: function(index) {
        if(confirm('确定删除此音乐吗？')) {
            this.store.medias.splice(index, 1);
            this.saveData();
            this.renderMusicList();
        }
    },

    renderHistoryLog: function() {
        const list = document.getElementById('dataListContent');
        // Filter records with logs
        const logs = this.store.records.filter(r => r.log && r.log.length > 0);
        
        list.innerHTML = logs.map(r => `
            <div class="pomo-log-item" style="display:block;">
                <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
                    <span style="font-weight:600;">${new Date(r.startTime).toLocaleString()} - ${r.planName}</span>
                    <i class="fas fa-trash" style="color:#ccc;cursor:pointer;" onclick="window.PomodoroApp.deleteRecord(${r.id})"></i>
                </div>
                <div style="background:#f9f9f9;padding:10px;border-radius:8px;font-size:12px;color:#666;max-height:100px;overflow-y:auto;">
                    ${r.log.map(l => `<div><span style="color:#ff6b6b;">${l.char}:</span> ${l.text}</div>`).join('')}
                </div>
            </div>
        `).join('') || '<div style="text-align:center;color:#999;margin-top:20px;">暂无对话记录</div>';
    },

    deleteRecord: function(id) {
        if(confirm('删除这条记录？')) {
            this.store.records = this.store.records.filter(r => r.id !== id);
            this.saveData();
            this.renderHistoryLog();
        }
    }
};
