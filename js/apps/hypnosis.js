/*
 * Hypnosis App - 完整重构版
 * 控制互动小说 · 数值系统 · 心电图控制台 · 上帝模式
 */

window.HypnosisApp = {

    // ==================== 状态管理 ====================
    state: {
        active: false,
        role: 'hypnotist',       // 'hypnotist' | 'subject'
        target: null,            // { name, avatar, persona, memory }
        turn: 0,
        memoryBuffer: [],        // 每10轮总结
        hiddenHistory: [],       // 被总结后隐藏的历史（不发给AI）
        visibleHistory: [],      // 当前可见历史（发给AI）
        mode: 'selection',       // 'selection' | 'identity' | 'customize' | 'story' | 'ecg'
        godMode: false,          // 金手指
        godRules: '',            // 用户自定义隐藏规则
        godWorldview: '',        // 用户自定义世界观
        highDimension: false,    // 高维视角（控制者专属）
        unaware: false,          // 让对方意识不到被控制
        customIdentityUser: '',  // 用户自定义扮演身份
        customIdentityChar: '',  // 角色自定义扮演身份
        commandLog: [],          // 控制指令记录（被控制者上帝视角可看）
        isAIResponding: false,
        lastUserAction: '',
        lastUserText: '',
        lastAIReplyRaw: '',
        userPronoun: 'second',       // 'first'|'second'|'third'
        charPronoun: 'third',        // 'first'|'second'|'third'
        writingStyle: '',            // 文风
         storyBackground: '',          // 故事背景
        replyLength: 'medium',        // 'short'|'medium'|'long'|'custom'
        replyLengthCustomMin: 1000,   // 自定义最小字数
        replyLengthCustomMax: 2000,    // 自定义最大字数
currentOptions: []            // 新增：记录当前显示的选项以便读档

    },

    // ==================== 数值系统 ====================
    stats: {
        purity: 100,
        corruption: 0,
        submission: 0,
        sadism: 0,
        pleasure: 0,
        pain: 0,
        sensitivity: {
            brain: 10,
            chest: 20,
            bottom: 20,
            skin: 10
        }
    },

    // 自定义数值（金手指添加）
    customStats: {},

    // ==================== 功能开关 ====================
    features: {
        hypnosis: true,
        cognitive: true,
        sensitivity: true,
        bodyMod: true,
        memory: true,
        emotion: true,
        keyword: true,
        desire: true,
        statsView: true
    },

    // 功能描述
    featureInfo: {
        hypnosis: {
            name: '控制',
            icon: '🌀',
            desc: '可以让对方在不涉及生命危险的情况下完全听命于控制者。身体会做出服从的动作心理也对施法者全方面认同。控制者可以自主停止让对方恢复神智。精力越弱时控制越有效也可能延时生效。'
        },
        cognitive: {
            name: '认知改变',
            icon: '🧠',
            desc: '改变对方的认知让对方觉得某些事物是十分正常的。这种改变不可逆且每次只能根据对方的智力轻微改变智力越低可改变的认知越多。'
        },
        sensitivity: {
            name: '调敏感度',
            icon: '✦',
            desc: '让对方身体某个部位敏感度提升或降低（0~100%）。超过80%时触碰将直接高潮且调节不可逆。敏感度过高的部位有概率二次发育同时痛觉也会调高。'
        },
        bodyMod: {
            name: '部位调节',
            icon: '⚙',
            desc: '可以调节对方的各个部位大小比如把胸变大、把臀部变大等。'
        },
        memory: {
            name: '记忆覆写',
            icon: '💾',
            desc: '编织一段虚假的、包含完整五感的记忆植入对方大脑深处覆盖真实记忆。对方会将其当成真实发生过的事。植入越复杂消耗精力越大有极低概率出现记忆乱码。不可逆。'
        },
        emotion: {
            name: '情感标定',
            icon: '♡',
            desc: '将一种特定情绪与特定对象/动作/场景强制绑定。对方的大脑会自动为反常的情感反应寻找合理解释。永久性绑定。'
        },
        keyword: {
            name: '关键词指令',
            icon: '⌘',
            desc: '在对方潜意识中埋入"关键词=行为"的公式。清醒状态下听到关键词时身体会不受控制地立刻执行绑定行为。意识清醒但无法反抗。'
        },
        desire: {
            name: '欲望具现',
            icon: '◈',
            desc: '扫描并提取对方内心最深处、连自己都未曾察觉的欲望将其放大、具现化。从内部攻破对方防线的最佳方式。'
        },
        statsView: {
            name: '数值具体化',
            icon: '📊',
            desc: '显示被控制者的所有数值。金手指模式下可自行添加更多数值显示。'
        }
    },

    // ==================== 初始化 ====================
    init: function() {
        if (this.checkAutoSave()) return; // 优先检查存档
        this.state.mode = 'selection';
        this.renderSelectionPage();
        document.getElementById('hypnosisApp').style.display = 'flex';
    },

    hide: function() {
        document.getElementById('hypnosisApp').style.display = 'none';
    },


    // ==================== 页面：选角 ====================
/* ============================================================
   修复：HypnosisApp 头像解析与渲染逻辑
   位置：替换原有的 renderSelectionPage 及相关辅助函数
   ============================================================ */

    // ── 新增：头像解析辅助函数 (参考 PhoneCheck) ──
    _resolveAvatar: async function(avatarId) {
        if (!avatarId) return '';
        // 如果已经是 URL 或 Base64，直接返回
        if (avatarId.startsWith('http') || avatarId.startsWith('data:')) return avatarId;
        // 如果是 img_ 开头的 ID，尝试从数据库获取
        if (avatarId.startsWith('img_') && window.db && typeof window.db.getImage === 'function') {
            try {
                return await window.db.getImage(avatarId);
            } catch (e) {
                console.warn('Avatar resolve failed:', e);
            }
        }
        return ''; // 解析失败返回空字符串后续会显示首字
    },

    // ── 重写：选角页面 (支持异步加载图片) ──
// [上一行] _resolveAvatar: async function(avatarId) { ... },
// [在这里完全替换下面的内容]
    renderSelectionPage: async function() {
        const container = document.getElementById('hypnosisApp');
        if (!container) return;

        // 🟢 核心修复：调用保镖函数获取最新的 QQ 数据
        let contacts = [];
        const storeState = await window.getLatestQQData();

        if (storeState && storeState.friends) {
            contacts = storeState.friends.map(f => ({
                id: f.id,
                name: f.name,
                avatar: f.avatar || '',
                persona: f.persona || '',
                memory: f.memory ? f.memory.summary : ''
            }));
        }
// [下一行] // 2. 预加载所有头像

        // 兜底逻辑
        if (contacts.length === 0) {
            contacts = [
                { id: 1, name: '高冷学姐', avatar: '', persona: '', memory: '' },
                { id: 2, name: '邻家妹妹', avatar: '', persona: '', memory: '' }
            ];
        }

        // 2. 预加载所有头像
        // 这一步是关键：把 ID 转成 blob URL 或 Base64
        const resolvedAvatars = await Promise.all(
            contacts.map(c => this._resolveAvatar(c.avatar))
        );

        // 3. 构建基础框架 HTML
        container.innerHTML = `
            <div class="hyp-container">
                <div class="hyp-nav">
                    <div class="hyp-icon" id="hypExitBtn">✕</div>
                    <div class="hyp-nav-title">Target Select</div>
                    <div style="width:36px;"></div>
                </div>
                <div class="hyp-page-header">
                    <h2>选择目标</h2>
                    <p>CHOOSE YOUR TARGET</p>
                </div>
                <div class="hyp-grid" id="hypCharGrid">

                </div>
            </div>`;

        // 绑定退出按钮
        document.getElementById('hypExitBtn').addEventListener('click', () => {
            this.hide();
            if (window.showPage) window.showPage('homeScreen');
        });

        // 4. 生成列表项并绑定事件
        const grid = document.getElementById('hypCharGrid');
        contacts.forEach((c, index) => {
            const imgSrc = resolvedAvatars[index];
            const hasImg = !!imgSrc;

            // 生成头像 HTML：有图显示 img 标签没图显示首字
            const avatarHtml = hasImg
                ? `<img src="${imgSrc}" class="hyp-avatar-img">`
                : (c.name.charAt(0) || '👤');

            const item = document.createElement('div');
            item.className = 'hyp-char-item';
            item.innerHTML = `
                <div class="hyp-avatar">${avatarHtml}</div>
                <div class="hyp-char-name">${c.name}</div>
            `;

            // 直接绑定数据避免 HTML 字符串转义问题
            item.addEventListener('click', () => {
                // 将解析好的图片传给 selectTarget
                this.selectTarget(c.name, hasImg ? imgSrc : (c.avatar || '👤'), c);
            });

            grid.appendChild(item);
        });

        // 5. 注入样式补丁 (确保图片填满圆形)
        if (!document.getElementById('hypAvatarFixStyle')) {
            const style = document.createElement('style');
            style.id = 'hypAvatarFixStyle';
            style.innerHTML = `
                .hyp-avatar { overflow: hidden; display: flex; align-items: center; justify-content: center; }
                .hyp-avatar img.hyp-avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; display: block; }
                .hyp-identity-page .hyp-avatar img, .hyp-profile-card .hyp-avatar img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
            `;
            document.head.appendChild(style);
        }
    },

    // ── 修改：选择目标 (接收解析后的头像) ──
    selectTarget: function(name, resolvedAvatar, fullData) {
        // 保存完整数据
        this.state.target = {
            name: name,
            avatar: resolvedAvatar, // 这里存的是图片 URL 或 Base64
            persona: fullData ? fullData.persona : '',
            memory: fullData ? fullData.memory : ''
        };

        const container = document.getElementById('hypnosisApp');

        // 判断是否是图片生成对应 HTML
        const isImg = resolvedAvatar.startsWith('http') || resolvedAvatar.startsWith('data:') || resolvedAvatar.startsWith('blob:');
        const avatarDisplay = isImg
            ? `<img src="${resolvedAvatar}">`
            : resolvedAvatar;

        container.innerHTML = `
            <div class="hyp-container">
                <div class="hyp-nav">
                    <div class="hyp-icon" onclick="HypnosisApp.renderSelectionPage()">←</div>
                    <div class="hyp-nav-title">Identity</div>
                    <div style="width:36px;"></div>
                </div>
                <div class="hyp-identity-page">
                    <div class="hyp-avatar" style="width:88px;height:88px;font-size:36px;">
                        ${avatarDisplay}
                    </div>
                    <h2>${name}</h2>
                    <div class="hyp-identity-label">CHOOSE IDENTITY</div>
                    <div class="hyp-identity-cards">
                        <div class="hyp-identity-card" onclick="HypnosisApp.goCustomize('hypnotist')">
                            <span class="card-icon">🌀</span>
                            <div class="card-title">我是控制者</div>
                            <div class="card-sub">MASTER · DOMINANT</div>
                        </div>
                        <div class="hyp-identity-card" onclick="HypnosisApp.goCustomize('subject')">
                            <span class="card-icon">◎</span>
                            <div class="card-title">我是被控制者</div>
                            <div class="card-sub">SLAVE · SUBMISSIVE</div>
                        </div>
                    </div>
                </div>
            </div>`;
    },




    // ==================== 页面：自定义设置 ====================
    goCustomize: function(role) {
        this.state.role = role;
        const isMaster = role === 'hypnotist';
        const container = document.getElementById('hypnosisApp');

        container.innerHTML = `
            <div class="hyp-container">
                <div class="hyp-nav">
                    <div class="hyp-icon" onclick="HypnosisApp.selectTarget('${this.state.target.name.replace(/'/g, "\\'")}', '${this.state.target.avatar.replace(/'/g, "\\'")}')">←</div>
                    <div class="hyp-nav-title">Customize</div>
                    <div style="width:36px;"></div>
                </div>
                <div class="hyp-customize-page">
                    <div class="hyp-form-group">
                        <label class="hyp-form-label">你的扮演身份</label>
                        <input class="hyp-form-input" id="hypUserIdentity" placeholder="例如：心理医生、学长、陌生人..." value="">
                    </div>
                    <div class="hyp-form-group">
                        <label class="hyp-form-label">${this.state.target.name} 的扮演身份</label>
                        <input class="hyp-form-input" id="hypCharIdentity" placeholder="例如：学妹、邻居、同事..." value="">
                    </div>

                    <div class="hyp-form-group">
                        <label class="hyp-form-label">用户人称（叙述中如何称呼你）</label>
                        <select class="hyp-form-input" id="hypUserPronoun">
                            <option value="first">第一人称（我）</option>
                            <option value="second" selected>第二人称（你）</option>
                            <option value="third">第三人称（他/她）</option>
                        </select>
                    </div>
                    <div class="hyp-form-group">
                        <label class="hyp-form-label">${this.state.target.name} 人称（叙述中如何称呼角色）</label>
                        <select class="hyp-form-input" id="hypCharPronoun">
                            <option value="first">第一人称（我）</option>
                            <option value="second">第二人称（你）</option>
                            <option value="third" selected>第三人称（她/他）</option>
                        </select>
                    </div>

                    ${isMaster ? `
                    <div class="hyp-form-group">
                        <div class="hyp-checkbox-row" onclick="if(event.target.type!=='checkbox'&&!event.target.closest('.hyp-toggle'))document.getElementById('hypHighDim').click()">


                            <label class="hyp-toggle">
                                <input type="checkbox" id="hypHighDim">
                                <span class="hyp-toggle-track"></span>
                            </label>
                            <span class="label-text">高维视角</span>
                            <span class="label-hint">可看到角色内心独白</span>
                        </div>
                    </div>
                    <div class="hyp-form-group">
                        <div class="hyp-checkbox-row" onclick="if(event.target.type!=='checkbox'&&!event.target.closest('.hyp-toggle'))document.getElementById('hypUnaware').click()">


                            <label class="hyp-toggle">
                                <input type="checkbox" id="hypUnaware">
                                <span class="hyp-toggle-track"></span>
                            </label>
                            <span class="label-text">对方无意识</span>
                            <span class="label-hint">对方不知道自己在被控制</span>
                        </div>
                    </div>
                    ` : ''}

                    <div class="hyp-form-group">
                        <label class="hyp-form-label">文风</label>
                        <textarea class="hyp-form-input" id="hypWritingStyle" rows="2" placeholder="例如：细腻唯美、暗黑压抑、轻松日常、官能小说风..."></textarea>
                    </div>

                    <div class="hyp-form-group">
                        <label class="hyp-form-label">故事背景</label>
                        <textarea class="hyp-form-input" id="hypStoryBackground" rows="3" placeholder="例如：现代都市大学校园、魔法世界、末日废土..."></textarea>
                    </div>
                    <div class="hyp-form-group">
                        <label class="hyp-form-label">回复长度</label>
                        <div class="hyp-length-presets" style="display:flex;gap:6px;margin-bottom:8px;">
                            <button type="button" class="hyp-length-btn" data-len="short" onclick="HypnosisApp._selectLength('short')" style="flex:1;padding:8px 4px;border:1px solid var(--hyp-border);border-radius:8px;background:var(--hyp-card);color:var(--hyp-text-s);font-size:11px;cursor:pointer;transition:all .2s;">短篇<br><span style="font-size:10px;color:var(--hyp-text-m);">500~800字</span></button>
                            <button type="button" class="hyp-length-btn active" data-len="medium" onclick="HypnosisApp._selectLength('medium')" style="flex:1;padding:8px 4px;border:1px solid var(--hyp-purple);border-radius:8px;background:rgba(168,85,247,0.12);color:var(--hyp-purple);font-size:11px;cursor:pointer;transition:all .2s;">中篇<br><span style="font-size:10px;opacity:.7;">1000~2000字</span></button>
                            <button type="button" class="hyp-length-btn" data-len="long" onclick="HypnosisApp._selectLength('long')" style="flex:1;padding:8px 4px;border:1px solid var(--hyp-border);border-radius:8px;background:var(--hyp-card);color:var(--hyp-text-s);font-size:11px;cursor:pointer;transition:all .2s;">长篇<br><span style="font-size:10px;color:var(--hyp-text-m);">2000~3500字</span></button>
                            <button type="button" class="hyp-length-btn" data-len="custom" onclick="HypnosisApp._selectLength('custom')" style="flex:1;padding:8px 4px;border:1px solid var(--hyp-border);border-radius:8px;background:var(--hyp-card);color:var(--hyp-text-s);font-size:11px;cursor:pointer;transition:all .2s;">自定义</button>
                        </div>
                        <div id="hypLengthCustomRow" style="display:none;gap:8px;align-items:center;">
                            <input class="hyp-form-input" id="hypLenMin" type="number" min="100" max="5000" placeholder="最少字数" value="1000" style="flex:1;">
                            <span style="color:var(--hyp-text-m);font-size:12px;">~</span>
                            <input class="hyp-form-input" id="hypLenMax" type="number" min="100" max="5000" placeholder="最多字数" value="2000" style="flex:1;">
                            <span style="color:var(--hyp-text-m);font-size:11px;">字</span>
                        </div>
                    </div>

                    <div class="hyp-form-group">
                        <label class="hyp-form-label">补充设定（可选）</label>
                        <textarea class="hyp-form-input" id="hypExtraSetting" rows="3" placeholder="额外的场景、关系、背景设定..."></textarea>
                    </div>

                    <button class="hyp-start-btn" onclick="HypnosisApp.startGame()">
                        开始控制
                    </button>
                </div>
            </div>`;
    },
    // 长度预设选择
    _selectLength: function(type) {
        // 更新按钮样式
        document.querySelectorAll('.hyp-length-btn').forEach(btn => {
            if (btn.dataset.len === type) {
                btn.style.border = '1px solid var(--hyp-purple)';
                btn.style.background = 'rgba(168,85,247,0.12)';
                btn.style.color = 'var(--hyp-purple)';
            } else {
                btn.style.border = '1px solid var(--hyp-border)';
                btn.style.background = 'var(--hyp-card)';
                btn.style.color = 'var(--hyp-text-s)';
            }
        });
        // 显示/隐藏自定义输入
        const customRow = document.getElementById('hypLengthCustomRow');
        if (customRow) {
            customRow.style.display = type === 'custom' ? 'flex' : 'none';
        }
        this.state.replyLength = type;
    },

    // ==================== 开始游戏 ====================
    startGame: function() {
        const role = this.state.role;
        const isMaster = role === 'hypnotist';

        // 读取自定义设置
        this.state.customIdentityUser = (document.getElementById('hypUserIdentity') || {}).value || '';
        this.state.customIdentityChar = (document.getElementById('hypCharIdentity') || {}).value || '';
        this.state.highDimension = isMaster && document.getElementById('hypHighDim') && document.getElementById('hypHighDim').checked;
        this.state.unaware = isMaster && document.getElementById('hypUnaware') && document.getElementById('hypUnaware').checked;
        this.state.extraSetting = (document.getElementById('hypExtraSetting') || {}).value || '';
        this.state.userPronoun = (document.getElementById('hypUserPronoun') || {}).value || 'second';
        this.state.charPronoun = (document.getElementById('hypCharPronoun') || {}).value || 'third';
        this.state.writingStyle = (document.getElementById('hypWritingStyle') || {}).value || '';
        this.state.storyBackground = (document.getElementById('hypStoryBackground') || {}).value || '';
        // 读取长度设置
        const lenPresets = { short: [500, 800], medium: [1000, 2000], long: [2000, 3500] };
        if (this.state.replyLength === 'custom') {
            this.state.replyLengthCustomMin = parseInt((document.getElementById('hypLenMin') || {}).value) || 1000;
            this.state.replyLengthCustomMax = parseInt((document.getElementById('hypLenMax') || {}).value) || 2000;
        } else if (lenPresets[this.state.replyLength]) {
            this.state.replyLengthCustomMin = lenPresets[this.state.replyLength][0];
            this.state.replyLengthCustomMax = lenPresets[this.state.replyLength][1];
        }

        // 重置
        this.state.turn = 1;
        this.state.visibleHistory = [];
        this.state.hiddenHistory = [];
        this.state.memoryBuffer = [];
        this.state.commandLog = [];
        this.state.godMode = false;
        this.state.godRules = '';
        this.state.godWorldview = '';
        this.state.isAIResponding = false;
        this.state.mode = 'story';
        this.resetStats();
        this.customStats = {};

        // 构建主界面
        const container = document.getElementById('hypnosisApp');
        container.innerHTML = `
            <div class="hyp-container">
                <div class="hyp-nav">
                    <div class="hyp-icon" onclick="HypnosisApp.confirmEnd()">✕</div>
                    
                                        <div class="hyp-nav-title" style="font-size:12px;">${this.state.target.name} <span style="margin-left:8px;font-size:14px;cursor:pointer;" onclick="HypnosisApp.exportTXT()" title="导出剧情">📥</span></div>
                    <div class="hyp-icon" onclick="HypnosisApp.openECG()">⚡︎</div>
                </div>
                <div id="hypStoryBox" class="hyp-story-box"></div>
                <div id="hypOptionsPanel" class="hyp-options-panel"></div>
            </div>`;
// [上一行]             </div>`;
// [在这里完全替换下面的内容]
        // 滚动监听：只在用户主动大幅上滚时隐藏面板否则始终显示
        const storyBox = document.getElementById('hypStoryBox');
        const optPanel = document.getElementById('hypOptionsPanel');
        if (storyBox && optPanel) {
            let _lastScrollTop = 0;
            const checkScroll = () => {
                const scrollTop = storyBox.scrollTop;
                const distFromBottom = storyBox.scrollHeight - scrollTop - storyBox.clientHeight;
                // 只在距离底部超过 500px 且是向上滚动时才隐藏
                if (distFromBottom > 500 && scrollTop < _lastScrollTop) {
                    optPanel.classList.add('hidden-panel');
                } else if (distFromBottom < 300) {
                    optPanel.classList.remove('hidden-panel');
                }
                _lastScrollTop = scrollTop;
            };
            storyBox.addEventListener('scroll', checkScroll);
            // 初始状态：直接显示
            optPanel.classList.remove('hidden-panel');
        }




// [下一行]         // 开场旁白


        // 开场旁白
        const roleLabel = isMaster ? '控制师' : '受体';
        const dimLabel = this.state.highDimension ? ' · 高维视角已开启' : '';
        this.addLog('System', `连接已建立...\n控制协议 v4.0 loaded.\n当前身份: ${roleLabel}${dimLabel}`, 'narration');

        // 调用 AI 生成开场剧情
        this.generateOpening();
    },

    // ==================== AI 调用：生成开场 ====================
    generateOpening: async function() {
        const systemPrompt = this.buildSystemPrompt();
        const isMaster = this.state.role === 'hypnotist';

        let openingPrompt;
        if (isMaster) {
            openingPrompt = `[开场] 用户（控制者）打开了手机上的控制软件，${this.state.target.name}对此一无所知。请生成开场剧情描写场景氛围和${this.state.target.name}当前的状态。用户拥有绝对掌控权。然后在末尾生成三个选项供用户选择（格式：【选项1】xxx【选项2】xxx【选项3】xxx）。`;
        } else {
            openingPrompt = `[开场] 用户（被控制者）下载了一个奇怪的软件屏幕上突然闪烁起诡异的光芒。${this.state.target.name}（控制者）开始对用户施展控制。请生成开场剧情。然后在末尾生成三个选项供用户选择（格式：【选项1】xxx【选项2】xxx【选项3】xxx）。`;
        }

        this.showTyping();
        try {
            const reply = await this.callAI(systemPrompt, openingPrompt);
            this.hideTyping();

            if (reply) {
                this.processAIReply(reply);
            } else {
                this.fallbackOpening();
            }
        } catch (e) {
            // ★ 防止开场就卡死
            console.error('generateOpening error:', e);
            this.hideTyping();
            this.state.isAIResponding = false;
            this.fallbackOpening();
        }
    },


    // 本地回退开场
    fallbackOpening: function() {
        const isMaster = this.state.role === 'hypnotist';
        let text, opts;

        if (isMaster) {
            text = `你看着手机上的控制软件，${this.state.target.name}正坐在你对面对即将发生的一切毫无察觉。软件界面上显示着各种功能模块你的手指悬在屏幕上方...`;
            opts = [
                { text: '启动控制功能', action: '悄悄启动控制功能让对方逐渐放松' },
                { text: '先观察对方', action: '先不急着动手仔细观察对方的状态' },
                { text: '搭话试探', action: '先和对方聊几句试探对方的警惕程度' }
            ];
        } else {
            text = `你下载了一个奇怪的软件屏幕上突然闪烁起诡异的光芒。你感觉眼皮越来越重耳边似乎传来${this.state.target.name}的声音...`;
            opts = [
                { text: '试图抵抗睡意', action: '摇晃脑袋试图保持清醒' },
                { text: '注视屏幕', action: '眼神无法离开旋转的螺旋图案' },
                { text: '顺从感觉', action: '放弃思考任由意识下沉' }
            ];
        }

        this.addLog(this.state.target.name, text, 'char');
        this.renderOptions(opts);
    },

    // ==================== 构建系统提示词 ====================
    buildSystemPrompt: function() {
        const role = this.state.role;
        const isMaster = role === 'hypnotist';
        const target = this.state.target;

        // 人称映射
        const pronounMap = {
            first:  { label: '第一人称', word: '我', example: '我感觉到一阵眩晕 / 我的手指微微颤抖' },
            second: { label: '第二人称', word: '你', example: '你感觉到一阵眩晕 / 你的手指微微颤抖' },
            third:  { label: '第三人称', word: '他/她', example: '她感觉到一阵眩晕 / 他的手指微微颤抖' }
        };
        const userP = pronounMap[this.state.userPronoun] || pronounMap.second;
        const charP = pronounMap[this.state.charPronoun] || pronounMap.third;

        let prompt = `你是一个互动小说AI，正在进行一个控制主题的互动剧情。\n\n`;

        // ★ 人称规则（最高优先级）
        prompt += `【人称规则 ——— 最高优先级 ——— 每一句话都必须严格遵守 ——— 绝对不可混用】\n`;
        prompt += `▸ 叙述/描写「用户」时，必须使用${userP.label}，即用「${userP.word}」来指代用户。\n`;
        prompt += `  正确示例：${userP.example}\n`;
        prompt += `▸ 叙述/描写「${target.name}」时，必须使用${charP.label}，即用「${charP.word}」来指代${target.name}。\n`;
        prompt += `  正确示例：${charP.example}\n`;
        prompt += `▸ 角色在对话中的自称（如角色说"我怎么了"）不受此限制。\n`;
        prompt += `▸ 但所有叙述文字、旁白、心理描写、动作描写、环境描写中的人称代词必须严格按照上述规则写每一句前先检查人称。\n`;
        prompt += `▸ 错误示例（严禁出现）：用户人称设为"${userP.word}"时却写成了其他人称代词；${target.name}人称设为"${charP.word}"时却写成了其他人称代词。\n\n`;

        // 角色人设
        if (target.persona) {
            prompt += `【角色人设 - ${target.name}】\n${target.persona}\n剧情必须严格遵循角色人设严禁OOC。人设优先级 = 控制主题 > 一切。\n\n`;
        }

        // 角色记忆
        if (target.memory) {
            prompt += `【角色记忆】\n${target.memory}\n\n`;
        }

        // 身份设定
        prompt += `【身份设定】\n`;
        if (isMaster) {
            prompt += `用户是控制者（强势方），${target.name}是被控制者（弱势方）。\n`;
            if (this.state.customIdentityUser) prompt += `用户扮演身份：${this.state.customIdentityUser}\n`;
            if (this.state.customIdentityChar) prompt += `${target.name}扮演身份：${this.state.customIdentityChar}\n`;
            if (this.state.highDimension) prompt += `【高维视角已开启】在每段剧情后，用（内心：...）的格式展示${target.name}的内心真实想法和身体反应。\n`;
            if (this.state.unaware) prompt += `【无意识模式】${target.name}意识不到自己在被控制大脑会自动合理化所有遭遇且不会有任何怀疑。\n`;
        } else {
            prompt += `${target.name}是控制者（强势方），用户是被控制者（弱势方）。\n`;
            if (this.state.customIdentityUser) prompt += `用户扮演身份：${this.state.customIdentityUser}\n`;
            if (this.state.customIdentityChar) prompt += `${target.name}扮演身份：${this.state.customIdentityChar}\n`;
        }

        // 文风
        if (this.state.writingStyle) {
            prompt += `\n【文风要求 — 必须严格遵守】\n请严格按照以下文风进行写作：${this.state.writingStyle}\n所有叙述、描写、对话的语言风格都必须贴合此文风。\n`;
        }

        // 故事背景
        if (this.state.storyBackground) {
            prompt += `\n【故事背景】\n${this.state.storyBackground}\n所有场景描写和剧情发展必须符合此背景设定。\n`;
        }

        // 额外设定
        if (this.state.extraSetting) {
            prompt += `\n【补充设定】\n${this.state.extraSetting}\n`;
        }

        // 金手指规则
        if (this.state.godMode) {
            if (this.state.godRules) prompt += `\n【隐藏规则（最高优先级）】\n${this.state.godRules}\n`;
            if (this.state.godWorldview) prompt += `\n【世界观设定】\n${this.state.godWorldview}\n`;
        }

        // 当前数值
        prompt += `\n【当前数值】\n`;
        prompt += `纯洁值:${this.stats.purity} 堕落值:${this.stats.corruption} 顺从度:${this.stats.submission} `;
        prompt += `施虐值:${this.stats.sadism} 快感值:${this.stats.pleasure} 痛苦值:${this.stats.pain}\n`;
        prompt += `敏感度 - 大脑:${this.stats.sensitivity.brain}% 胸部:${this.stats.sensitivity.chest}% 臀部:${this.stats.sensitivity.bottom}% 皮肤:${this.stats.sensitivity.skin}%\n`;

        // 自定义数值
        for (let k in this.customStats) {
            prompt += `${k}:${this.customStats[k]} `;
        }

        // 记忆总结
        if (this.state.memoryBuffer.length > 0) {
            prompt += `\n\n【历史记忆总结】\n`;
            this.state.memoryBuffer.forEach(s => { prompt += s + '\n'; });
        }

        // 输出规则
        prompt += `\n\n【输出规则】\n`;
        prompt += `1. 剧情必须围绕控制进行每轮有任何与控制软件有关的改变对应数值就要发生改变。\n`;
        prompt += `2. 严格遵循角色人设严禁OOC。\n`;
        prompt += `3. 被控制者是弱势的控制者是强势的。\n`;
        prompt += `4. 每轮末尾必须生成三个选项供用户选择格式为：【选项1】xxx【选项2】xxx【选项3】xxx\n`;
        prompt += `5. 如果有数值变化请在回复开头用隐藏标记：[数值变化:纯洁值-5,顺从度+8,...]\n`;
        prompt += `6. 回复要有沉浸感描写细腻包含环境、动作、心理描写。\n`;
                prompt += `7. 【字数要求 — 必须严格遵守】每次回复的正文长度必须在 ${this.state.replyLengthCustomMin} 到 ${this.state.replyLengthCustomMax} 字之间（不含选项）。不够字数就继续展开描写不要草草收尾。\n`;

        prompt += `8. 【再次强调人称】叙述用户时必须用「${userP.word}」，叙述${target.name}时必须用「${charP.word}」，绝对不可搞混不可遗忘。\n`;

        if (this.state.writingStyle) {
            prompt += `9. 【再次强调文风】全文必须贴合文风要求：${this.state.writingStyle}\n`;
        }

        if (this.state.highDimension) {
            prompt += `${this.state.writingStyle ? '10' : '9'}. 每段剧情后用（内心：...）展示${target.name}的内心独白。\n`;
        }

        return prompt;
    },


    // ==================== AI 调用封装 ====================
    callAI: async function(systemPrompt, userContent) {
        // 构建消息列表
        const messages = [{ role: 'system', content: systemPrompt }];

        // 加入可见历史
        this.state.visibleHistory.forEach(h => {
            messages.push({ role: h.role, content: h.content });
        });

        // 加入当前用户消息
        messages.push({ role: 'user', content: userContent });

        // 尝试使用 CrossApp
        if (window.CrossApp && window.CrossApp.callAI) {
            try {
                const reply = await window.CrossApp.callAI(systemPrompt, userContent);
                return reply;
            } catch (e) {
                console.error('CrossApp.callAI failed:', e);
            }
        }

        // 尝试使用 API 模块
        if (window.API && window.API.callAI) {
            try {
                const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
                const reply = await window.API.callAI(messages, apiConfig);
                return reply;
            } catch (e) {
                console.error('API.callAI failed:', e);
            }
        }

        // 都失败返回 null
        console.warn('No AI backend available, using fallback.');
        return null;
    },

    // ==================== 解析 AI 回复 ====================
    processAIReply: function(reply) {
                // 保存原始回复（用于重新生成对比）
        this.state.lastAIReplyRaw = reply;

        // 1. 提取数值变化标记
        const statsMatch = reply.match(/\[数值变化[:：]([^\]]+)\]/);
        if (statsMatch) {
            this.applyStatsChange(statsMatch[1]);
            reply = reply.replace(statsMatch[0], '').trim();
        }

        // 2. 提取选项
        const optionRegex = /【选项[1-3]】([^【]+)/g;
        let opts = [];
        let match;
        while ((match = optionRegex.exec(reply)) !== null) {
            opts.push({ text: match[1].trim(), action: match[1].trim() });
        }

        // 去掉选项部分的文本
        let storyText = reply.replace(/【选项[1-3]】[^【]*/g, '').trim();

        // 3. 提取内心独白（高维视角）
        let innerThought = '';
        if (this.state.highDimension) {
            const thoughtMatch = storyText.match(/[（(]内心[：:]([^）)]+)[）)]/);
            if (thoughtMatch) {
                innerThought = thoughtMatch[1].trim();
                storyText = storyText.replace(thoughtMatch[0], '').trim();
            }
        }

        // 4. 显示剧情
        if (storyText) {
            this.addLog(this.state.target.name, storyText, 'char');
        }

        // 5. 显示内心独白
        if (innerThought) {
            this.addInnerThought(innerThought);
        }

        // 6. 渲染选项（如果AI没给出选项则用回退）
        if (opts.length === 0) {
            opts = this.generateFallbackOptions();
        }
        this.renderOptions(opts);

        // 7. 记录到历史
        this.state.visibleHistory.push({ role: 'assistant', content: reply });

        // 8. 检查阈值
        this.checkThresholds();

        // 9. 10轮总结
        if (this.state.turn > 0 && this.state.turn % 10 === 0) {
            this.summarizeMemory();
        }
    },

    // 解析并应用数值变化
    applyStatsChange: function(changeStr) {
        // 格式: "纯洁值-5,顺从度+8,敏感度.chest+10"
        const parts = changeStr.split(',');
        const nameMap = {
            '纯洁值': 'purity', '堕落值': 'corruption', '顺从度': 'submission',
            '施虐值': 'sadism', '快感值': 'pleasure', '痛苦值': 'pain',
            '受虐值': 'submission'
        };

        parts.forEach(p => {
            p = p.trim();
            // 敏感度特殊处理
            const sensMatch = p.match(/敏感度[.·]?(\w+)([+-]\d+)/);
            if (sensMatch) {
                const part = sensMatch[1].toLowerCase();
                const delta = parseInt(sensMatch[2]);
                if (this.stats.sensitivity[part] !== undefined) {
                    this.stats.sensitivity[part] = Math.max(0, Math.min(100, this.stats.sensitivity[part] + delta));
                }
                return;
            }

            // 普通数值
            const normalMatch = p.match(/(.+?)([+-]\d+)/);
            if (normalMatch) {
                const label = normalMatch[1].trim();
                const delta = parseInt(normalMatch[2]);
                const key = nameMap[label];
                if (key && this.stats[key] !== undefined) {
                    this.stats[key] = Math.max(0, Math.min(100, this.stats[key] + delta));
                } else if (this.customStats[label] !== undefined) {
                    this.customStats[label] = Math.max(0, Math.min(100, this.customStats[label] + delta));
                }
            }
        });
    },

    // 回退选项生成
    generateFallbackOptions: function() {
        const isMaster = this.state.role === 'hypnotist';
        if (isMaster) {
            return [
                { text: '加深控制', action: '进一步加深控制让对方更加顺从' },
                { text: '测试服从度', action: '给出一个指令测试对方的服从程度' },
                { text: '观察反应', action: '仔细观察对方当前的身体和精神状态' }
            ];
        } else {
            return [
                { text: '试图抵抗', action: '集中精神试图抵抗控制的影响' },
                { text: '顺从指令', action: '放弃抵抗顺从地执行指令' },
                { text: '寻找破绽', action: '在服从的同时暗中寻找控制的破绽' }
            ];
        }
    },

    // ==================== 处理回合 ====================
    processTurn: function(choiceText, actionDesc) {
        if (this.state.isAIResponding) return;

        // 记录最后操作（用于重新生成/编辑）
        this.state.lastUserText = choiceText;
        this.state.lastUserAction = actionDesc || choiceText;

        // 显示用户选择
        this.addLog('Me', choiceText, 'user');
        this.state.turn++;

        // 记录到历史
        this.state.visibleHistory.push({ role: 'user', content: actionDesc || choiceText });

        // 调用 AI
        this.callAIForTurn(actionDesc || choiceText);
    },


    // 自定义输入
    processCustomInput: function() {
        const input = document.getElementById('hypCustomInput');
        if (!input || !input.value.trim()) return;
        const text = input.value.trim();
        input.value = '';
        this.processTurn(text, text);
    },
    // 重新生成上一条AI回复
    regenerateLastReply: async function() {
        if (this.state.isAIResponding) return;
        if (!this.state.lastUserAction) return;

        // 从DOM中移除最后一条AI消息
        const box = document.getElementById('hypStoryBox');
        if (!box) return;

        // 移除最后的角色消息
        const charMsgs = box.querySelectorAll('.hyp-msg-row.char');
        if (charMsgs.length > 0) {
            charMsgs[charMsgs.length - 1].remove();
        }

        // 移除最后的内心独白（如果有）
        const thoughts = box.querySelectorAll('.hyp-inner-thought');
        if (thoughts.length > 0) {
            thoughts[thoughts.length - 1].remove();
        }

        // 移除最后的系统提示（数值变化等）
        const toasts = box.querySelectorAll('.hyp-system-toast');
        if (toasts.length > 0) {
            const lastToast = toasts[toasts.length - 1];
            if (lastToast.closest('.hyp-msg-row')) {
                lastToast.closest('.hyp-msg-row').remove();
            }
        }

        // 从历史中移除最后一条assistant消息
        if (this.state.visibleHistory.length > 0 &&
            this.state.visibleHistory[this.state.visibleHistory.length - 1].role === 'assistant') {
            this.state.visibleHistory.pop();
        }

        // 重新调用AI
        this.callAIForTurn(this.state.lastUserAction);
    },

    // 编辑上一条用户消息
    editLastMessage: function() {
        if (this.state.isAIResponding) return;
        if (!this.state.lastUserAction) return;

        const box = document.getElementById('hypStoryBox');
        if (!box) return;

        // 移除最后的AI消息
        const charMsgs = box.querySelectorAll('.hyp-msg-row.char');
        if (charMsgs.length > 0) {
            charMsgs[charMsgs.length - 1].remove();
        }

        // 移除最后的内心独白
        const thoughts = box.querySelectorAll('.hyp-inner-thought');
        if (thoughts.length > 0) {
            thoughts[thoughts.length - 1].remove();
        }

        // 移除最后的用户消息
        const userMsgs = box.querySelectorAll('.hyp-msg-row.user');
        if (userMsgs.length > 0) {
            userMsgs[userMsgs.length - 1].remove();
        }

        // 移除最后的系统提示
        const toasts = box.querySelectorAll('.hyp-system-toast');
        if (toasts.length > 0) {
            const lastToast = toasts[toasts.length - 1];
            if (lastToast.closest('.hyp-msg-row')) {
                lastToast.closest('.hyp-msg-row').remove();
            }
        }

        // 从历史中移除最后的assistant和user消息
        while (this.state.visibleHistory.length > 0) {
            const last = this.state.visibleHistory[this.state.visibleHistory.length - 1];
            this.state.visibleHistory.pop();
            if (last.role === 'user') break;
        }

        this.state.turn = Math.max(1, this.state.turn - 1);

        // 显示编辑输入框
        const panel = document.getElementById('hypOptionsPanel');
        if (!panel) return;

        const escapedVal = this.state.lastUserText.replace(/"/g, '"');
        panel.innerHTML = `
            <div class="hyp-edit-hint">✎ 编辑消息</div>
            <div class="hyp-custom-row">
                <input class="hyp-custom-input" id="hypEditInput" value="${escapedVal}" onkeydown="if(event.key==='Enter')HypnosisApp.submitEdit()">
                <button class="hyp-send-btn" onclick="HypnosisApp.submitEdit()">→</button>
            </div>
            <div class="hyp-edit-cancel">
                <button onclick="HypnosisApp.cancelEdit()">取消</button>
            </div>`;

        setTimeout(() => {
            const editInput = document.getElementById('hypEditInput');
            if (editInput) {
                editInput.focus();
                editInput.setSelectionRange(editInput.value.length, editInput.value.length);
            }
        }, 50);
    },

    // 提交编辑后的消息
    submitEdit: function() {
        const input = document.getElementById('hypEditInput');
        if (!input || !input.value.trim()) return;
        const text = input.value.trim();
        this.processTurn(text, text);
    },

    // 取消编辑
    cancelEdit: function() {
        // 恢复：重新发送原来的消息
        if (this.state.lastUserAction) {
            this.processTurn(this.state.lastUserText, this.state.lastUserAction);
        }
    },

    // AI 回合调用
    callAIForTurn: async function(userAction) {
        this.state.isAIResponding = true;
        this.showTyping();
        this.clearOptions();

        try {
            const systemPrompt = this.buildSystemPrompt();
            const turnPrompt = `[第${this.state.turn}轮] 用户选择/行动：${userAction}\n\n请继续剧情发展并在末尾给出三个选项。`;

            const reply = await this.callAI(systemPrompt, turnPrompt);
            this.hideTyping();
            this.state.isAIResponding = false; // ★ 正常路径重置

            if (reply) {
                this.processAIReply(reply);
            } else {
                this.fallbackTurn(userAction);
            }
        } catch (e) {
            // ★ 核心修复：异常时也必须重置标志位否则所有按钮永久失效
            console.error('callAIForTurn error:', e);
            this.hideTyping();
            this.state.isAIResponding = false;
            this.fallbackTurn(userAction);
        }
    },


    // 本地回退回合
    fallbackTurn: function(userAction) {
        const isMaster = this.state.role === 'hypnotist';
        this.state.turn++;

        // 简单数值变化
        if (isMaster) {
            this.stats.submission = Math.min(100, this.stats.submission + 5);
            this.stats.corruption = Math.min(100, this.stats.corruption + 2);
            this.stats.purity = Math.max(0, this.stats.purity - 3);
        } else {
            this.stats.submission = Math.min(100, this.stats.submission + 8);
            this.stats.purity = Math.max(0, this.stats.purity - 5);
            this.stats.pleasure = Math.min(100, this.stats.pleasure + 3);
        }

        let reply;
        if (isMaster) {
            reply = `（第${this.state.turn}轮）\n\n${this.state.target.name}的眼神逐渐变得涣散身体不自觉地放松下来。控制的效果正在慢慢渗透进她的意识深处...她的嘴唇微微张开似乎想说什么却又说不出口。`;
        } else {
            reply = `（第${this.state.turn}轮）\n\n你的大脑越来越模糊，${this.state.target.name}的声音仿佛从很远的地方传来却又清晰地回荡在脑海中。你的身体变得越来越沉重意识在清醒和沉睡的边缘反复游走...`;
        }

        this.addLog(this.state.target.name, reply, 'char');

        if (this.state.highDimension && isMaster) {
            this.addInnerThought('为什么...身体好奇怪...明明什么都没发生可是好想听从...');
        }

        this.checkThresholds();

        if (this.state.turn % 10 === 0) {
            this.summarizeMemory();
        }

        this.renderOptions(this.generateFallbackOptions());
    },

    // ==================== UI 方法 ====================
    // 动态调整故事区底部间距确保内容不被选项面板遮挡
// [上一行]     // 动态调整故事区底部间距确保内容不被选项面板遮挡
// [在这里完全替换下面的内容]
    updateStoryPadding: function() {
        const box = document.getElementById('hypStoryBox');
        const panel = document.getElementById('hypOptionsPanel');
        if (!box || !panel) return;

        // 临时移除隐藏类以获取面板真实准确高度防止 panel 本身由于 transform 等隐藏属性导致高度测量失准
        const wasHidden = panel.classList.contains('hidden-panel');
        if (wasHidden) panel.classList.remove('hidden-panel');

        // 使用 getBoundingClientRect 获取包含 margin/padding 的精确高度
        const panelRect = panel.getBoundingClientRect();
        const safeAreaBottom = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-bottom') || 0);

        // 动态计算底部间距额外增加 120px 的呼吸感空间确保内容永远不会被面板遮挡遗漏
        const totalPadding = panelRect.height + safeAreaBottom + 120;
        box.style.paddingBottom = totalPadding + 'px';

        // 获取完高度后如果原先在隐藏状态将其恢复潜伏避免视觉闪烁
        if (wasHidden) panel.classList.add('hidden-panel');

        // 强制滚动到底部以显示最新选项紧接着再次强制移除隐藏身份
        setTimeout(() => {
            box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
            panel.classList.remove('hidden-panel');
        }, 50);
    },
// [下一行]     // 添加消息



    // 添加消息
    addLog: function(name, text, type) {
        const box = document.getElementById('hypStoryBox');
        if (!box) return;

        const row = document.createElement('div');
        row.className = `hyp-msg-row ${type}`;

        if (type === 'narration') {
            row.innerHTML = `<div class="hyp-narration-text">${text.replace(/\n/g, '<br>')}</div>`;
        } else if (type === 'system-toast') {
            row.innerHTML = `<div class="hyp-system-toast">${text}</div>`;
            row.className = 'hyp-msg-row narration';
        } else {
            row.innerHTML = `
                <div class="hyp-bubble">
                    <span class="bubble-name">${name}</span>
                    ${text.replace(/\n/g, '<br>')}
                </div>`;
        }

        box.appendChild(row);
        box.scrollTop = box.scrollHeight;
        // 新消息后显示选项面板
        const optPanel = document.getElementById('hypOptionsPanel');
        if (optPanel) optPanel.classList.remove('hidden-panel');
        this.updateStoryPadding();

    },

    // 添加内心独白（高维视角）
    addInnerThought: function(text) {
        const box = document.getElementById('hypStoryBox');
        if (!box) return;

        const div = document.createElement('div');
        div.className = 'hyp-inner-thought';
        div.innerHTML = `<span style="font-size:10px;color:var(--hyp-purple);letter-spacing:1px;">INNER THOUGHT</span><br>${text}`;
        box.appendChild(div);
        box.scrollTop = box.scrollHeight;
    },

    // 显示打字指示器
    showTyping: function() {
        const box = document.getElementById('hypStoryBox');
        if (!box) return;

        const existing = document.getElementById('hypTypingIndicator');
        if (existing) return;

        const row = document.createElement('div');
        row.className = 'hyp-msg-row char';
        row.id = 'hypTypingIndicator';
        row.innerHTML = `
            <div class="hyp-bubble">
                <div class="hyp-typing"><span></span><span></span><span></span></div>
            </div>`;
        box.appendChild(row);
        box.scrollTop = box.scrollHeight;
    },

    // 隐藏打字指示器
    hideTyping: function() {
        const el = document.getElementById('hypTypingIndicator');
        if (el) el.remove();
    },

    // 渲染选项
    renderOptions: function(opts) {
        this.state.currentOptions = opts;
        this.saveProgress();
        const panel = document.getElementById('hypOptionsPanel');
        if (!panel) return;

        // 清空面板
        panel.innerHTML = '';

        // 重新生成 / 编辑按钮（只在有历史时显示）
        if (this.state.lastUserAction && this.state.turn > 1) {
            const regenRow = document.createElement('div');
            regenRow.className = 'hyp-regen-row';

            const regenBtn = document.createElement('button');
            regenBtn.className = 'hyp-regen-btn';
            regenBtn.innerHTML = '<span class="regen-icon">↻</span> 重新生成';
            regenBtn.addEventListener('click', () => this.regenerateLastReply());

            const editBtn = document.createElement('button');
            editBtn.className = 'hyp-regen-btn';
            editBtn.innerHTML = '<span class="regen-icon">✎</span> 编辑上条';
            editBtn.addEventListener('click', () => this.editLastMessage());

            regenRow.appendChild(regenBtn);
            regenRow.appendChild(editBtn);
            panel.appendChild(regenRow);
        }

        // ★ 核心修复：用 addEventListener 代替 onclick 字符串拼接
        // 避免 AI 生成的选项文本含引号/换行等特殊字符时导致按钮失效
        opts.forEach(opt => {
            const btn = document.createElement('div');
            btn.className = 'hyp-opt-btn';
            btn.textContent = opt.text;
            // 闭包安全引用不经过任何字符串转义
            const optText = opt.text;
            const optAction = opt.action || opt.text;
            btn.addEventListener('click', () => {
                this.processTurn(optText, optAction);
            });
            panel.appendChild(btn);
        });

        // 自定义输入
        const customRow = document.createElement('div');
        customRow.className = 'hyp-custom-row';

        const customInput = document.createElement('input');
        customInput.className = 'hyp-custom-input';
        customInput.id = 'hypCustomInput';
        customInput.placeholder = '自定义行动...';
        customInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.processCustomInput();
        });

        const sendBtn = document.createElement('button');
        sendBtn.className = 'hyp-send-btn';
        sendBtn.textContent = '→';
        sendBtn.addEventListener('click', () => this.processCustomInput());

        customRow.appendChild(customInput);
        customRow.appendChild(sendBtn);
        panel.appendChild(customRow);

        // ★ 强制显示面板移除隐藏类
        panel.classList.remove('hidden-panel');
        setTimeout(() => this.updateStoryPadding(), 50);
    },



    // 清空选项
    clearOptions: function() {
        const panel = document.getElementById('hypOptionsPanel');
        if (panel) panel.innerHTML = '';
        setTimeout(() => this.updateStoryPadding(), 50);
    },

    // ==================== ECG 心电图控制台 ====================

    // 打开 ECG（带开场动画）
    openECG: function() {
        const container = document.querySelector('#hypnosisApp .hyp-container');
        if (!container) return;
        // 隐藏选项面板
        const optPanel = document.getElementById('hypOptionsPanel');
        if (optPanel) optPanel.classList.add('hidden-panel');

        // 创建开场动画
        const boot = document.createElement('div');
        boot.className = 'hyp-ecg-boot';
        boot.id = 'hypEcgBoot';
        boot.innerHTML = `
            <svg viewBox="0 0 600 80">
                <path class="ecg-path" d="M0,40 L80,40 L100,40 L120,10 L140,70 L160,20 L180,60 L200,40 L280,40 L300,40 L320,5 L340,75 L360,15 L380,65 L400,40 L480,40 L500,40 L520,10 L540,70 L560,40 L600,40"/>
            </svg>
            <div class="boot-text">BIO-MONITOR</div>
            <div class="boot-status">INITIALIZING...</div>`;
        container.appendChild(boot);

        // 动画结束后切换到控制台
        setTimeout(() => {
            boot.classList.add('fade-out');
            setTimeout(() => {
                boot.remove();
                this.renderECGOverlay();
            }, 500);
        }, 2800);
    },

    // 渲染 ECG 控制台
    renderECGOverlay: function() {
        const container = document.querySelector('#hypnosisApp .hyp-container');
        if (!container) return;

        // 移除已有的
        const existing = document.getElementById('hypEcgOverlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.className = 'hyp-overlay';
        overlay.id = 'hypEcgOverlay';

        const isMaster = this.state.role === 'hypnotist';
        const target = this.state.target;

        let html = `
            <div class="hyp-overlay-nav">
                <div class="hyp-icon" onclick="HypnosisApp.toggleGodMode()">✎</div>
                <div class="hyp-nav-title">Bio-Monitor</div>
                <div class="hyp-icon" onclick="HypnosisApp.closeECG()">✕</div>
            </div>
            <div class="hyp-overlay-body">`;

         // ---- 信息卡（根据身份显示不同对象） ----
         const isUserSubject = !isMaster;
        const monitorLabel = isUserSubject ? '我的状态' : target.name;
        const monitorSub = isUserSubject ? 'SUBJECT · 被控制者（你自己）' : 'TARGET · 被控制者';

        // 处理头像显示
        let monitorAvatarHtml;
        if (isUserSubject) {
            monitorAvatarHtml = '◎';
        } else {
            const av = target.avatar || '';
            const isImg = av.startsWith('http') || av.startsWith('data:') || av.startsWith('blob:');
            monitorAvatarHtml = isImg ? `<img src="${av}">` : (av || target.name.charAt(0) || '👤');
        }

        html += `
            <div class="hyp-profile-card">
                <div class="hyp-avatar" style="width:88px;height:88px;font-size:36px;">${monitorAvatarHtml}</div>

                <h3>${monitorLabel}</h3>
                <div class="hyp-phase-badge">PHASE ${Math.floor(this.state.turn / 5)} · TURN ${this.state.turn}</div>
                <div style="font-size:10px;color:var(--hyp-text-m);letter-spacing:1px;margin-top:4px;">${monitorSub}</div>
                <div class="hyp-profile-info">
                    <span class="hyp-profile-tag" id="hypProfileName">姓名: ${monitorLabel}</span>
                    <span class="hyp-profile-tag" id="hypProfileAge">年龄: --</span>
                    <span class="hyp-profile-tag" id="hypProfileGender">性别: --</span>
                </div>
            </div>`;


        // ---- 核心数值 ----
        html += `<div class="hyp-section-title">Vitals</div>`;
        html += this._renderStatBar('纯洁值 Purity', this.stats.purity, 'purple');
        html += this._renderStatBar('堕落值 Corruption', this.stats.corruption, 'purple');
        html += this._renderStatBar('顺从度 Obedience', this.stats.submission, 'pink');
        html += this._renderStatBar('施虐值 Sadism', this.stats.sadism, 'pink');
        html += this._renderStatBar('快感值 Pleasure', this.stats.pleasure, 'danger');
        html += this._renderStatBar('痛苦值 Pain', this.stats.pain, 'danger');

        // 自定义数值
        for (let k in this.customStats) {
            html += this._renderStatBar(k, this.customStats[k], 'gold');
        }

        // ---- 敏感度 ----
        html += `<div class="hyp-section-title">Sensitivity</div>`;
        for (let part in this.stats.sensitivity) {
            const val = this.stats.sensitivity[part];
            const isCrit = val >= 80;
            const partLabels = { brain: '大脑 Brain', chest: '胸部 Chest', bottom: '臀部 Bottom', skin: '皮肤 Skin' };

            html += `
                <div class="hyp-sens-item">
                    <div class="hyp-sens-header">
                        <span>${partLabels[part] || part}</span>
                        <span>
                            ${val}%
                            ${isCrit ? '<span class="orgasm-tag">ORGASM</span>' : ''}
                        </span>
                    </div>
                    <div class="hyp-range-wrap">
                        <input type="range" min="0" max="100" value="${val}"
                            ${!isMaster && !this.state.godMode ? 'disabled' : ''}
                            oninput="HypnosisApp.setSensitivity('${part}', parseInt(this.value))">
                    </div>
                </div>`;
        }

        // ---- 功能区 ----
        const canControl = isMaster || this.state.godMode;
        html += `<div class="hyp-section-title">${canControl ? 'Command Center' : 'Active Modules · 当前生效模块'}</div>`;
        html += `<div class="hyp-func-grid">`;

        for (let key in this.featureInfo) {
            const f = this.featureInfo[key];
            const isOn = this.features[key];
            if (canControl) {
                html += `
                    <div class="hyp-func-card ${isOn ? '' : 'disabled'}" onclick="HypnosisApp.openFuncDetail('${key}')">
                        <span class="func-icon">${f.icon}</span>
                        ${f.name}
                    </div>`;
            } else {
                // 被控制者：只读模式点击只显示描述
                html += `
                    <div class="hyp-func-card ${isOn ? 'readonly' : 'disabled'}" onclick="HypnosisApp.openFuncDetailReadonly('${key}')">
                        <span class="func-icon">${f.icon}</span>
                        ${f.name}
                    </div>`;
            }
        }

        html += `</div>`;
        html += `<div id="hypFuncDetailArea"></div>`;

        // ---- 被控制者的上帝视角 ----
        if (!isMaster) {
            html += `<div class="hyp-section-title">God View · 上帝视角</div>`;
            html += `<div class="hyp-god-view">`;
            html += `<div class="gv-title">控制者的指令记录</div>`;

            if (this.state.commandLog.length === 0) {
                html += `<div class="gv-item" style="color:var(--hyp-text-m);">暂无指令记录</div>`;
            } else {
                this.state.commandLog.forEach((cmd, i) => {
                    html += `<div class="gv-item">${i + 1}. ${cmd}</div>`;
                });
            }

            html += `</div>`;
        }

        // ---- 金手指面板 ----
        html += `<div id="hypGodPanel"></div>`;

        html += `</div>`; // overlay-body end
        overlay.innerHTML = html;
        container.appendChild(overlay);
    },

    // 渲染单个数值条
    _renderStatBar: function(label, val, colorClass) {
        return `
            <div class="hyp-stat-item">
                <div class="hyp-stat-header">
                    <span>${label}</span>
                    <span class="stat-val">${val}</span>
                </div>
                <div class="hyp-progress-bg">
                    <div class="hyp-progress-fill ${colorClass || ''}" style="width:${val}%"></div>
                </div>
            </div>`;
    },

    // 关闭 ECG
    closeECG: function() {
        const overlay = document.getElementById('hypEcgOverlay');
        if (overlay) {
            overlay.style.animation = 'none';
            overlay.style.opacity = '0';
            overlay.style.transform = 'translateY(100%)';
            overlay.style.transition = 'all 0.35s cubic-bezier(0.4,0,0.2,1)';
            setTimeout(() => {
                overlay.remove();
                // 恢复选项面板
                const optPanel = document.getElementById('hypOptionsPanel');
                if (optPanel) optPanel.classList.remove('hidden-panel');
            }, 350);
        }
    },


    // 设置敏感度
    setSensitivity: function(part, val) {
        const oldVal = this.stats.sensitivity[part];
        this.stats.sensitivity[part] = val;

        // 超过80%警告
        if (val >= 80 && oldVal < 80) {
            this.addLog('System', `部位 ${part} 敏感度已超过80%。触碰将导致强制高潮。此操作不可逆。`, 'system-toast');
            this.state.commandLog.push(`调敏感度: ${part} → ${val}% (高潮阈值)`);
        }

        // 不可逆：不允许降低到曾经超过80%的值以下（如果已经超过80%）
        // 简化处理：只要超过80就锁定最低80
        if (oldVal >= 80 && val < 80) {
            this.stats.sensitivity[part] = oldVal; // 不可逆
        }
    },

    // ==================== 功能详情面板 ====================
    openFuncDetail: function(type) {
        const area = document.getElementById('hypFuncDetailArea');
        if (!area) return;

        const info = this.featureInfo[type];
        if (!info) return;

        let inputHtml = '';

        switch (type) {
            case 'hypnosis':
                inputHtml = `
                    <input class="hyp-form-input" id="hypFuncInput1" placeholder="控制指令（如：放松、服从...）">
                    <button class="exec-btn" onclick="HypnosisApp.execFunc('hypnosis')">发送控制指令</button>`;
                break;
            case 'cognitive':
                inputHtml = `
                    <input class="hyp-form-input" id="hypFuncInput1" placeholder="要修改的认知（如：在公共场合脱衣是正常的）">
                    <button class="exec-btn" onclick="HypnosisApp.execFunc('cognitive')">执行认知修改</button>`;
                break;
            case 'sensitivity':
                inputHtml = `
                    <select class="hyp-form-input" id="hypFuncSelect1">
                        <option value="brain">大脑</option>
                        <option value="chest">胸部</option>
                        <option value="bottom">臀部</option>
                        <option value="skin">皮肤</option>
                    </select>
                    <input class="hyp-form-input" id="hypFuncInput1" type="number" min="0" max="100" placeholder="目标敏感度 (0-100)">
                    <button class="exec-btn" onclick="HypnosisApp.execFunc('sensitivity')">调节敏感度</button>`;
                break;
            case 'bodyMod':
                inputHtml = `
                    <input class="hyp-form-input" id="hypFuncInput1" placeholder="部位（如：胸部、臀部、腰部...）">
                    <input class="hyp-form-input" id="hypFuncInput2" placeholder="调节方向和程度（如：增大、缩小...）">
                    <button class="exec-btn" onclick="HypnosisApp.execFunc('bodyMod')">执行部位调节</button>`;
                break;
            case 'memory':
                inputHtml = `
                    <textarea class="hyp-form-input" id="hypFuncInput1" rows="3" placeholder="编织虚假记忆片段..."></textarea>
                    <input class="hyp-form-input" id="hypFuncInput2" placeholder="覆盖的时间段（如：昨天下午）">
                    <button class="exec-btn" onclick="HypnosisApp.execFunc('memory')">植入记忆</button>`;
                break;
            case 'emotion':
                inputHtml = `
                    <input class="hyp-form-input" id="hypFuncInput1" placeholder="情绪（如：恐惧、幸福、屈辱、爱意）">

                    <input class="hyp-form-input" id="hypFuncInput2" placeholder="绑定对象/动作/场景（如：被公开夸奖）">
                    <button class="exec-btn" onclick="HypnosisApp.execFunc('emotion')">执行情感标定</button>`;
                break;
            case 'keyword':
                inputHtml = `
                    <input class="hyp-form-input" id="hypFuncInput1" placeholder="触发关键词（如：请坐）">
                    <input class="hyp-form-input" id="hypFuncInput2" placeholder="强制行为（如：立刻跪下并张开嘴）">
                    <button class="exec-btn" onclick="HypnosisApp.execFunc('keyword')">埋入关键词指令</button>`;
                break;
            case 'desire':
                inputHtml = `
                    <button class="exec-btn" onclick="HypnosisApp.execFunc('desire')">扫描并提取深层欲望</button>`;
                break;
            case 'statsView':
                inputHtml = `
                    <div style="font-size:11px;color:var(--hyp-text-m);line-height:1.8;margin-bottom:8px;">
                        当前所有数值已在上方显示。金手指模式下可添加自定义数值。
                    </div>`;
                if (this.state.godMode) {
                    inputHtml += `
                        <input class="hyp-form-input" id="hypFuncInput1" placeholder="新数值名称（如：依赖值）">
                        <input class="hyp-form-input" id="hypFuncInput2" type="number" min="0" max="100" placeholder="初始值 (0-100)">
                        <button class="exec-btn" onclick="HypnosisApp.addCustomStat()">添加数值</button>`;
                }
                break;
        }

        area.innerHTML = `
            <div class="hyp-func-detail">
                <div class="detail-title">${info.icon} ${info.name}</div>
                <div class="detail-desc">${info.desc}</div>
                ${inputHtml}
            </div>`;
    },
    // 被控制者只读查看功能描述
    openFuncDetailReadonly: function(type) {
        const area = document.getElementById('hypFuncDetailArea');
        if (!area) return;

        const info = this.featureInfo[type];
        if (!info) return;

        // 检查是否有相关的指令记录
        const relatedCmds = this.state.commandLog.filter(cmd => {
            const typeLabels = {
                hypnosis: '控制指令',
                cognitive: '认知修改',
                sensitivity: '调敏感度',
                bodyMod: '部位调节',
                memory: '记忆覆写',
                emotion: '情感标定',
                keyword: '关键词指令',
                desire: '欲望具现'
            };
            return cmd.includes(typeLabels[type] || '');
        });

        let cmdHtml = '';
        if (relatedCmds.length > 0) {
            cmdHtml = `
                <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--hyp-border);">
                    <div style="font-size:10px;color:var(--hyp-purple);letter-spacing:1px;margin-bottom:6px;">已执行的指令</div>
                    ${relatedCmds.map((cmd, i) => `<div style="font-size:11px;color:var(--hyp-text-s);padding:3px 0;line-height:1.5;">${i + 1}. ${cmd}</div>`).join('')}
                </div>`;
        }

        area.innerHTML = `
            <div class="hyp-func-detail">
                <div class="detail-title">${info.icon} ${info.name}</div>
                <div class="detail-desc">${info.desc}</div>
                <div style="font-size:10px;color:var(--hyp-text-m);padding:8px 0;border-top:1px solid var(--hyp-border);letter-spacing:1px;">
                    此模块由控制者控制 · READ ONLY
                </div>
                ${cmdHtml}
            </div>`;
    },

    // ==================== 执行功能指令 ====================
    execFunc: function(type) {
        const input1 = document.getElementById('hypFuncInput1');
        const input2 = document.getElementById('hypFuncInput2');
        const select1 = document.getElementById('hypFuncSelect1');
        const val1 = input1 ? input1.value.trim() : '';
        const val2 = input2 ? input2.value.trim() : '';
        const sel1 = select1 ? select1.value : '';

        let cmdText = '';
        let aiInstruction = '';

        switch (type) {
            case 'hypnosis':
                if (!val1) return;
                cmdText = `控制指令: ${val1}`;
                aiInstruction = `[控制软件操作] 控制者对${this.state.target.name}发出控制指令："${val1}"。请描写${this.state.target.name}在控制影响下的反应。`;
                this.stats.submission = Math.min(100, this.stats.submission + 5);
                break;

            case 'cognitive':
                if (!val1) return;
                cmdText = `认知修改: ${val1}`;
                aiInstruction = `[控制软件操作-认知改变] 控制者修改了${this.state.target.name}的认知让她认为"${val1}"是完全正常的。这个改变不可逆。请描写认知被修改后${this.state.target.name}的反应和行为变化。`;
                this.stats.corruption = Math.min(100, this.stats.corruption + 5);
                this.stats.purity = Math.max(0, this.stats.purity - 5);
                break;

            case 'sensitivity':
                if (!sel1 || !val1) return;
                const targetVal = Math.max(0, Math.min(100, parseInt(val1) || 0));
                this.setSensitivity(sel1, targetVal);
                cmdText = `调敏感度: ${sel1} → ${targetVal}%`;
                aiInstruction = `[控制软件操作-调敏感度] 控制者将${this.state.target.name}的${sel1}敏感度调节至${targetVal}%。${targetVal >= 80 ? '已超过高潮阈值触碰将直接高潮。' : ''}请描写敏感度变化后的身体反应。`;
                break;

            case 'bodyMod':
                if (!val1) return;
                cmdText = `部位调节: ${val1} ${val2}`;
                aiInstruction = `[控制软件操作-部位调节] 控制者调节了${this.state.target.name}的${val1}，使其${val2}。请描写身体变化的过程和${this.state.target.name}的反应。`;
                break;

            case 'memory':
                if (!val1) return;
                cmdText = `记忆覆写: ${val2 || '未指定时间段'} → "${val1.substring(0, 30)}..."`;
                aiInstruction = `[控制软件操作-记忆覆写] 控制者编织了一段虚假记忆并植入${this.state.target.name}的大脑：\n记忆内容："${val1}"\n覆盖时间段：${val2 || '最近'}\n这段记忆会与真实记忆无缝衔接，${this.state.target.name}会将其当成真实发生过的事。请描写记忆植入的过程和效果。`;
                this.stats.corruption = Math.min(100, this.stats.corruption + 3);
                break;

            case 'emotion':
                if (!val1 || !val2) return;
                cmdText = `情感标定: "${val2}" → ${val1}`;
                aiInstruction = `[控制软件操作-情感标定] 控制者将"${val1}"这种情绪与"${val2}"进行了永久性强制绑定。从此${this.state.target.name}在遇到"${val2}"时会不可控地感受到强烈的${val1}，且大脑会自动为这种反常反应寻找合理解释。请描写绑定生效后的反应。`;
                break;

            case 'keyword':
                if (!val1 || !val2) return;
                cmdText = `关键词指令: "${val1}" = "${val2}"`;
                aiInstruction = `[控制软件操作-关键词指令] 控制者在${this.state.target.name}的潜意识中埋入了关键词公式："${val1}" = "${val2}"。当${this.state.target.name}在清醒状态下听到"${val1}"时，身体会不受控制地立刻执行"${val2}"。意识清醒但无法反抗。请描写指令埋入的过程。`;
                break;

            case 'desire':
                cmdText = `欲望具现: 扫描深层欲望`;
                aiInstruction = `[控制软件操作-欲望具现化] 控制者启动了欲望具现功能扫描并提取${this.state.target.name}内心最深处、连自己都未曾察觉的欲望。请创造性地描写扫描结果和被激发后的反应。`;
                this.stats.corruption = Math.min(100, this.stats.corruption + 8);
                this.stats.pleasure = Math.min(100, this.stats.pleasure + 5);
                break;
        }

        // 记录指令（被控制者上帝视角可看）
        if (cmdText) {
            this.state.commandLog.push(cmdText);
        }

        // 关闭 ECG 回到剧情
        this.closeECG();

        // 添加系统提示
        this.addLog('System', `>>> ${cmdText}`, 'system-toast');

        // 调用 AI 处理指令效果
        if (aiInstruction) {
            this.state.turn++;
            this.state.visibleHistory.push({ role: 'user', content: aiInstruction });
            this.callAIForFuncExec(aiInstruction);
        }
    },

    // AI 处理功能指令
    callAIForFuncExec: async function(instruction) {
        this.state.isAIResponding = true;
        this.showTyping();
        this.clearOptions();

        try {
            const systemPrompt = this.buildSystemPrompt();
            const reply = await this.callAI(systemPrompt, instruction + '\n\n请描写效果并在末尾给出三个选项。');

            this.hideTyping();
            this.state.isAIResponding = false;

            if (reply) {
                this.processAIReply(reply);
            } else {
                this.addLog(this.state.target.name, `控制软件的指令生效了...${this.state.target.name}的身体和意识正在发生变化...`, 'char');
                if (this.state.highDimension) {
                    this.addInnerThought('怎么回事...身体好奇怪...但是...好像也没什么不对的...');
                }
                this.renderOptions(this.generateFallbackOptions());
            }
        } catch (e) {
            // ★ 核心修复：异常时也必须重置
            console.error('callAIForFuncExec error:', e);
            this.hideTyping();
            this.state.isAIResponding = false;
            this.addLog(this.state.target.name, `控制软件的指令生效了...${this.state.target.name}的身体和意识正在发生变化...`, 'char');
            this.renderOptions(this.generateFallbackOptions());
        }
    },


    // 添加自定义数值（金手指）
    addCustomStat: function() {
        const input1 = document.getElementById('hypFuncInput1');
        const input2 = document.getElementById('hypFuncInput2');
        if (!input1 || !input1.value.trim()) return;

        const name = input1.value.trim();
        const val = Math.max(0, Math.min(100, parseInt(input2 ? input2.value : '50') || 50));
        this.customStats[name] = val;

        // 刷新 ECG
        this.renderECGOverlay();
    },

    // ==================== 金手指 / 上帝模式 ====================
    toggleGodMode: function() {
        const panel = document.getElementById('hypGodPanel');
        if (!panel) return;

        // 如果已经打开就关闭
        if (panel.innerHTML.trim() !== '') {
            panel.innerHTML = '';
            return;
        }

        this.state.godMode = true;

        panel.innerHTML = `
            <div class="hyp-god-panel">
                <div class="god-title">✎ GOD MODE · 金手指</div>

                <label class="hyp-form-label" style="margin-top:8px;">隐藏规则（最高优先级）</label>
                <textarea class="hyp-form-input" id="hypGodRules" rows="3" placeholder="添加隐藏规则防止剧情走向不可控...">${this.state.godRules}</textarea>

                <label class="hyp-form-label" style="margin-top:12px;">世界观设定</label>
                <textarea class="hyp-form-input" id="hypGodWorldview" rows="3" placeholder="自定义世界观设定...">${this.state.godWorldview}</textarea>

                <label class="hyp-form-label" style="margin-top:12px;">修改核心数值</label>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
                    <div style="font-size:11px;color:var(--hyp-text-s);">
                        纯洁值: <input type="number" class="hyp-form-input" style="width:60px;display:inline;padding:4px 6px;" value="${this.stats.purity}" onchange="HypnosisApp.stats.purity=Math.max(0,Math.min(100,parseInt(this.value)||0))">
                    </div>
                    <div style="font-size:11px;color:var(--hyp-text-s);">
                        堕落值: <input type="number" class="hyp-form-input" style="width:60px;display:inline;padding:4px 6px;" value="${this.stats.corruption}" onchange="HypnosisApp.stats.corruption=Math.max(0,Math.min(100,parseInt(this.value)||0))">
                    </div>
                    <div style="font-size:11px;color:var(--hyp-text-s);">
                        顺从度: <input type="number" class="hyp-form-input" style="width:60px;display:inline;padding:4px 6px;" value="${this.stats.submission}" onchange="HypnosisApp.stats.submission=Math.max(0,Math.min(100,parseInt(this.value)||0))">
                    </div>
                    <div style="font-size:11px;color:var(--hyp-text-s);">
                        快感值: <input type="number" class="hyp-form-input" style="width:60px;display:inline;padding:4px 6px;" value="${this.stats.pleasure}" onchange="HypnosisApp.stats.pleasure=Math.max(0,Math.min(100,parseInt(this.value)||0))">
                    </div>
                    <div style="font-size:11px;color:var(--hyp-text-s);">
                        痛苦值: <input type="number" class="hyp-form-input" style="width:60px;display:inline;padding:4px 6px;" value="${this.stats.pain}" onchange="HypnosisApp.stats.pain=Math.max(0,Math.min(100,parseInt(this.value)||0))">
                    </div>
                    <div style="font-size:11px;color:var(--hyp-text-s);">
                        施虐值: <input type="number" class="hyp-form-input" style="width:60px;display:inline;padding:4px 6px;" value="${this.stats.sadism}" onchange="HypnosisApp.stats.sadism=Math.max(0,Math.min(100,parseInt(this.value)||0))">
                    </div>
                </div>

                <label class="hyp-form-label" style="margin-top:12px;">添加自定义数值</label>
                <div style="display:flex;gap:6px;">
                    <input class="hyp-form-input" id="hypGodNewStatName" placeholder="数值名称" style="flex:1;">
                    <input class="hyp-form-input" id="hypGodNewStatVal" type="number" placeholder="值" style="width:60px;">
                    <button class="exec-btn" style="width:auto;padding:8px 12px;font-size:11px;" onclick="HypnosisApp.godAddStat()">+</button>
                </div>

                <label class="hyp-form-label" style="margin-top:12px;">功能开关</label>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
                    ${Object.keys(this.features).map(k => `
                        <div class="hyp-checkbox-row" style="padding:4px 0;" onclick="document.getElementById('hypFeatToggle_${k}').click()">
                            <label class="hyp-toggle" style="transform:scale(0.8);">
                                <input type="checkbox" id="hypFeatToggle_${k}" ${this.features[k] ? 'checked' : ''} onchange="HypnosisApp.features['${k}']=this.checked">
                                <span class="hyp-toggle-track"></span>
                            </label>
                            <span style="font-size:11px;color:var(--hyp-text-s);">${this.featureInfo[k] ? this.featureInfo[k].name : k}</span>
                        </div>
                    `).join('')}
                </div>

                <button class="exec-btn" style="margin-top:14px;" onclick="HypnosisApp.saveGodSettings()">保存设定</button>
            </div>`;
    },

    // 金手指添加数值
    godAddStat: function() {
        const nameEl = document.getElementById('hypGodNewStatName');
        const valEl = document.getElementById('hypGodNewStatVal');
        if (!nameEl || !nameEl.value.trim()) return;
        const name = nameEl.value.trim();
        const val = Math.max(0, Math.min(100, parseInt(valEl ? valEl.value : '50') || 50));
        this.customStats[name] = val;
        nameEl.value = '';
        if (valEl) valEl.value = '';
        // 刷新
        this.renderECGOverlay();
        // 重新打开金手指面板
        setTimeout(() => this.toggleGodMode(), 50);
    },

    // 保存金手指设定
    saveGodSettings: function() {
        const rulesEl = document.getElementById('hypGodRules');
        const worldEl = document.getElementById('hypGodWorldview');
        if (rulesEl) this.state.godRules = rulesEl.value.trim();
        if (worldEl) this.state.godWorldview = worldEl.value.trim();

        // 关闭面板
        const panel = document.getElementById('hypGodPanel');
        if (panel) panel.innerHTML = '';

        this.addLog('System', '金手指设定已保存', 'system-toast');

        // 刷新 ECG 数值显示
        this.renderECGOverlay();
    },

    // ==================== 记忆管理 ====================

    // 10轮自动总结
    summarizeMemory: async function() {
        this.addLog('System', `正在总结第 ${this.state.turn - 10} ~ ${this.state.turn} 轮记忆...`, 'system-toast');

        // 取最近10轮的历史
        const recentHistory = this.state.visibleHistory.slice(-20); // 大约10轮对话

        // 尝试用 AI 总结
        const summaryPrompt = `请用简洁的中文总结以下控制剧情的关键事件、数值变化和角色状态变化（100字以内）：\n\n` +
            recentHistory.map(h => `${h.role}: ${h.content}`).join('\n');

        let summary;
        const reply = await this.callAI('你是一个剧情总结助手。请简洁总结关键信息。', summaryPrompt);

        if (reply) {
            summary = `[记忆总结: 第${this.state.turn - 10}-${this.state.turn}轮] ${reply}`;
        } else {
            // 本地回退总结
            summary = `[记忆总结: 第${this.state.turn - 10}-${this.state.turn}轮] 顺从度:${this.stats.submission} 堕落值:${this.stats.corruption} 纯洁值:${this.stats.purity}。控制持续深入中。`;
        }

        // 保存总结
        this.state.memoryBuffer.push(summary);

        // 将被总结的历史移到隐藏区（不再发给AI）
        const hidden = this.state.visibleHistory.splice(0, this.state.visibleHistory.length - 4); // 保留最近2轮
        this.state.hiddenHistory.push(...hidden);

        this.addLog('System', '记忆已总结并压缩', 'system-toast');
    },

    // ==================== 阈值检查 ====================
    checkThresholds: function() {
        for (let p in this.stats.sensitivity) {
            if (this.stats.sensitivity[p] >= 80) {
                // 有概率二次发育
                if (Math.random() > 0.85) {
                    const partLabels = { brain: '大脑', chest: '胸部', bottom: '臀部', skin: '皮肤' };
                    this.addLog('System', `检测到 ${partLabels[p] || p} 持续高敏感状态开始二次发育...`, 'system-toast');
                    this.state.commandLog.push(`系统: ${partLabels[p] || p} 二次发育触发`);
                }
            }
        }

        // 顺从度满值
        if (this.stats.submission >= 100) {
            this.addLog('System', '顺从度已达到极限。完全服从状态。', 'system-toast');
        }

        // 纯洁值归零
        if (this.stats.purity <= 0) {
            this.addLog('System', '纯洁值已归零。不可逆的堕落。', 'system-toast');
        }
    },

    // ==================== 结束游戏 ====================
    confirmEnd: function() {
        const container = document.querySelector('#hypnosisApp .hyp-container');
        if (!container) return;

        // 创建弹窗
        const mask = document.createElement('div');
        mask.className = 'hyp-modal-mask';
        mask.id = 'hypEndModal';
        mask.innerHTML = `
            <div class="hyp-modal">
                <h3>结束控制剧情</h3>
                <p>是否保留本次控制的记忆？<br>保留的记忆会写入角色的记忆栏中。</p>
                <div class="hyp-modal-btns">
                    <button onclick="HypnosisApp.endGame(false)">丢弃记忆</button>
                    <button class="primary" onclick="HypnosisApp.endGame(true)">保留记忆</button>
                </div>
                <div style="margin-top:12px;">
                    <button style="width:100%;border:none;background:none;color:var(--hyp-text-m);font-size:12px;cursor:pointer;padding:8px;" onclick="document.getElementById('hypEndModal').remove()">继续控制</button>
                </div>
            </div>`;
        container.appendChild(mask);
    },

// [上一行] mask.innerHTML = ` ... `; container.appendChild(mask); },
// [在这里完全替换下面的内容]
    endGame: async function(keepMemory) {
        if (keepMemory && this.state.memoryBuffer.length > 0) {
            const memorySummary = this.state.memoryBuffer.join('\n');

            try {
                // 🟢 核心修复：通过保镖函数安全保存防止数据覆盖
                const storeData = await window.getLatestQQData();
                if (storeData && storeData.friends) {
                    const friend = storeData.friends.find(f => f.name === this.state.target.name);
                    if (friend) {
                        if (!friend.memory) friend.memory = { summary: '' };
                        friend.memory.summary += '\n[控制记忆] ' + memorySummary;

                        await window.saveLatestQQData(storeData);
                        console.log('✅ 控制记忆已稳定跨模块保存');
                    }
                }
            } catch (e) {
                console.error('❌ 交叉存取失败:', e);
            }
        }
this.clearProgress(); // --- 游戏结束清除自动存档 ---


        // 重置状态
        this.state.active = false;
        this.state.mode = 'selection';
        this.state.visibleHistory = [];
        this.state.hiddenHistory = [];
        this.state.memoryBuffer = [];
        this.state.commandLog = [];
        this.state.godMode = false;
        this.state.godRules = '';
        this.state.godWorldview = '';
        this.customStats = {};
        this.resetStats();

        // 回到选角页面
        this.renderSelectionPage();
    },
// [下一行] // ==================== 工具方法 ====================
// [上一行] // [上一行] mask.innerHTML = ` ... `; container.appendChild(mask); },

    // ==================== 存档管理系统 ====================

    // 1. 检查是否存在自动存档
    checkAutoSave: function() {
        try {
            const raw = localStorage.getItem('hyp_autosave_v4');
            if (!raw) return false;

            const save = JSON.parse(raw);
            // 如果存档是空的或者轮数过小忽略
            if (!save.state || save.state.turn < 1) return false;

            // 显示读档弹窗
            document.getElementById('hypnosisApp').style.display = 'flex';
            const container = document.getElementById('hypnosisApp');
            container.innerHTML = `
                <div class="hyp-container" style="justify-content:center;align-items:center;">
                    <div class="hyp-modal">
                        <h3>检测到未完成的控制</h3>
                        <p>
                            对象：<span style="color:var(--hyp-purple);">${save.state.target ? save.state.target.name : '未知'}</span><br>
                            进度：第 ${save.state.turn} 轮<br>
                            时间：${new Date(save.timestamp).toLocaleString()}
                        </p>
                        <div class="hyp-modal-btns">
                            <button onclick="HypnosisApp.clearProgress(); HypnosisApp.init();">新的开始</button>
                            <button class="primary" onclick="HypnosisApp.loadProgress()">继续控制</button>
                        </div>
                    </div>
                </div>`;
            return true;
        } catch (e) {
            console.error('Save check failed:', e);
            return false;
        }
    },

    // 2. 执行存档
// [上一行]     // 2. 执行存档
// [在这里完全替换下面的内容]
    saveProgress: function() {
        // 还没开始或者不在故事模式不存
        if (this.state.turn < 1 || this.state.mode !== 'story') return;

        try {
            // 复制 state 防止修改原对象
            const stateToSave = Object.assign({}, this.state);

            // 过滤掉可能庞大导致内存溢出的头像数据确保 LocalStorage(5MB限制) 能够安全写入
            if (stateToSave.target && stateToSave.target.avatar && stateToSave.target.avatar.length > 500) {
                stateToSave.target = Object.assign({}, stateToSave.target, { avatar: '' });
            }

            const data = {
                timestamp: Date.now(),
                state: stateToSave,
                stats: this.stats,
                customStats: this.customStats,
                features: this.features
            };
            localStorage.setItem('hyp_autosave_v4', JSON.stringify(data));
        } catch (error) {
            console.warn('❌ 自动存档失败(可能容量不足)，已跳过以保障游戏运行:', error);
        }
    },
// [下一行]     // 3. 读取存档并恢复界面


    // 3. 读取存档并恢复界面
    loadProgress: function() {
        try {
            const raw = localStorage.getItem('hyp_autosave_v4');
            if (!raw) return this.init(); // 读档失败则重置

            const save = JSON.parse(raw);

            // 恢复数据
            this.state = save.state;
            this.stats = save.stats;
            this.customStats = save.customStats || {};
            this.features = save.features || this.features;

            // 恢复主界面框架
            const container = document.getElementById('hypnosisApp');
            container.innerHTML = `
                <div class="hyp-container">
                    <div class="hyp-nav">
                        <div class="hyp-icon" onclick="HypnosisApp.confirmEnd()">✕</div>
                        
                        <div class="hyp-nav-title" style="font-size:12px;">${this.state.target.name} <span style="margin-left:8px;font-size:14px;cursor:pointer;" onclick="HypnosisApp.exportTXT()" title="导出剧情">📥</span></div>
                        <div class="hyp-icon" onclick="HypnosisApp.openECG()">⚡︎</div>
                    </div>
                    <div id="hypStoryBox" class="hyp-story-box"></div>
                    <div id="hypOptionsPanel" class="hyp-options-panel"></div>
                </div>`;

            // 监听滚动
// [上一行]             // 监听滚动
// [在这里完全替换下面的内容]
            const storyBox = document.getElementById('hypStoryBox');
            const optPanel = document.getElementById('hypOptionsPanel');
            if (storyBox && optPanel) {
                let _lastScrollTop = 0;
                const checkScroll = () => {
                    const scrollTop = storyBox.scrollTop;
                    const distFromBottom = storyBox.scrollHeight - scrollTop - storyBox.clientHeight;
                    if (distFromBottom > 500 && scrollTop < _lastScrollTop) {
                        optPanel.classList.add('hidden-panel');
                    } else if (distFromBottom < 300) {
                        optPanel.classList.remove('hidden-panel');
                    }
                    _lastScrollTop = scrollTop;
                };
                storyBox.addEventListener('scroll', checkScroll);
                optPanel.classList.remove('hidden-panel');
            }



// [下一行]             // 恢复历史记录气泡


            // 恢复历史记录气泡
            // 清空当前box以防万一
            if(storyBox) storyBox.innerHTML = '';

            // 重新渲染每一条历史
            // 注意：visibleHistory 包含了 system instructions，我们需要过滤掉它们只显示 user 和 char/assistant
            if (this.state.visibleHistory && this.state.visibleHistory.length > 0) {
                this.state.visibleHistory.forEach(msg => {
                    // 跳过系统指令（通常很长且包含 prompt）
                    if (msg.role === 'system') return;

                    if (msg.role === 'user') {
                        // 区分是指令操作还是普通对话（根据内容判断这里简化处理全显示为Me）
                        // 如果内容包含 [控制软件操作] 这种前缀可能不想显示给用户看？
                        // 暂且全部恢复保持上下文完整
                        if (!msg.content.includes('[控制软件操作]')) {
                            this.addLog('Me', msg.content, 'user');
                        }
                    } else if (msg.role === 'assistant') {
                        // AI回复需要解析去除数值标签和选项
                        let content = msg.content;
                        // 去除数值
                        content = content.replace(/\[数值变化[:：][^\]]+\]/g, '');
                        // 去除选项
                        content = content.replace(/【选项[1-3]】[^【]*/g, '');
                        // 去除内心独白（单独渲染太复杂直接显示文本部分）
                        // 如果有高维视角之前是拆分渲染的。为了简化读档我们只恢复主要文本。
                        // 如果老板您需要完美恢复内心独白气泡需要更复杂的解析目前这样能保证剧情连贯。
                        const thoughtMatch = content.match(/[（(]内心[：:]([^）)]+)[）)]/);
                        let thought = '';
                        if (thoughtMatch) {
                            thought = thoughtMatch[1];
                            content = content.replace(thoughtMatch[0], '');
                        }

                        if (content.trim()) this.addLog(this.state.target.name, content.trim(), 'char');
                        if (thought && this.state.highDimension) this.addInnerThought(thought);
                    }
                });
            }

            // 恢复选项 ★ 使用 addEventListener 代替 innerHTML 拼接
            if (this.state.currentOptions && this.state.currentOptions.length > 0) {
                const panel = document.getElementById('hypOptionsPanel');
                if (panel) {
                    panel.innerHTML = '';

                    // 重新生成 / 编辑按钮
                    if (this.state.lastUserAction && this.state.turn > 1) {
                        const regenRow = document.createElement('div');
                        regenRow.className = 'hyp-regen-row';

                        const regenBtn = document.createElement('button');
                        regenBtn.className = 'hyp-regen-btn';
                        regenBtn.innerHTML = '<span class="regen-icon">↻</span> 重新生成';
                        regenBtn.addEventListener('click', () => this.regenerateLastReply());

                        const editBtn = document.createElement('button');
                        editBtn.className = 'hyp-regen-btn';
                        editBtn.innerHTML = '<span class="regen-icon">✎</span> 编辑上条';
                        editBtn.addEventListener('click', () => this.editLastMessage());

                        regenRow.appendChild(regenBtn);
                        regenRow.appendChild(editBtn);
                        panel.appendChild(regenRow);
                    }

                    this.state.currentOptions.forEach(opt => {
                        const btn = document.createElement('div');
                        btn.className = 'hyp-opt-btn';
                        btn.textContent = opt.text;
                        const optText = opt.text;
                        const optAction = opt.action || opt.text;
                        btn.addEventListener('click', () => {
                            this.processTurn(optText, optAction);
                        });
                        panel.appendChild(btn);
                    });

                    // 自定义输入
                    const customRow = document.createElement('div');
                    customRow.className = 'hyp-custom-row';

                    const customInput = document.createElement('input');
                    customInput.className = 'hyp-custom-input';
                    customInput.id = 'hypCustomInput';
                    customInput.placeholder = '自定义行动...';
                    customInput.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') this.processCustomInput();
                    });

                    const sendBtn = document.createElement('button');
                    sendBtn.className = 'hyp-send-btn';
                    sendBtn.textContent = '→';
                    sendBtn.addEventListener('click', () => this.processCustomInput());

                    customRow.appendChild(customInput);
                    customRow.appendChild(sendBtn);
                    panel.appendChild(customRow);

                    panel.classList.remove('hidden-panel');
                }
            }


            // 提示
            this.addLog('System', '存档已读取。剧情继续...', 'system-toast');
            setTimeout(() => this.updateStoryPadding(), 100);

        } catch (e) {
            console.error('Load failed:', e);
            this.clearProgress();
            this.init();
        }
    },

    // 4. 清除存档
    clearProgress: function() {
        localStorage.removeItem('hyp_autosave_v4');
    },

// [下一行] // ==================== 工具方法 ====================
// [上一行]     // 4. 清除存档
// [上一行]     clearProgress: function() {
// [上一行]         localStorage.removeItem('hyp_autosave_v4');
// [上一行]     },
// [在这里完全替换下面的内容]

    // 5. 导出TXT功能
    exportTXT: function() {
        let txtContent = `=== 控制档案：${this.state.target.name} ===\r\n导出时间：${new Date().toLocaleString()}\r\n\r\n`;

        const box = document.getElementById('hypStoryBox');
        if (!box) {
            alert('当前没有可导出的剧情。');
            return;
        }

        const nodes = box.childNodes;
        nodes.forEach(node => {
            if (node.classList && node.classList.contains('hyp-msg-row')) {
                // 判断是系统提示、旁白还是对话
                if (node.classList.contains('narration') && node.querySelector('.hyp-system-toast')) {
                    txtContent += `【系统提示】 ${node.innerText.trim()}\r\n\r\n`;
                } else if (node.classList.contains('narration')) {
                    txtContent += `【旁白】 ${node.innerText.trim()}\r\n\r\n`;
                } else {
                    const nameEl = node.querySelector('.bubble-name');
                    const name = nameEl ? nameEl.innerText.trim() : (node.classList.contains('user') ? '我' : this.state.target.name);

                    // 复制节点以此剔除名字只获取纯正文
                    let clone = node.cloneNode(true);
                    let bName = clone.querySelector('.bubble-name');
                    if (bName) bName.remove();
                    let text = clone.innerText.trim();

                    txtContent += `${name}：\r\n${text}\r\n\r\n`;
                }
            } else if (node.classList && node.classList.contains('hyp-inner-thought')) {
                let text = node.innerText.replace('INNER THOUGHT', '').trim();
                txtContent += `（内心独白）：${text}\r\n\r\n`;
            }
        });

        // 生成 TXT 文件并触发下载
        const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `控制档案_${this.state.target.name}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // 界面反馈
        this.addLog('System', '剧情已成功导出为TXT文件', 'system-toast');
    },

// [下一行]     // ==================== 工具方法 ====================
// [下一行]     resetStats: function() {


    // ==================== 工具方法 ====================
    resetStats: function() {
        this.stats = {
            purity: 100,
            corruption: 0,
            submission: 0,
            sadism: 0,
            pleasure: 0,
            pain: 0,
            sensitivity: {
                brain: 10,
                chest: 20,
                bottom: 20,
                skin: 10
            }
        };
    }
};

// ==================== 全局事件监听 ====================
document.addEventListener('DOMContentLoaded', function() {
    document.body.addEventListener('click', function(e) {
        var target = e.target.closest('[data-app="hypnosis"]');
        if (target) {
            window.HypnosisApp.init();
        }
    });

    // 阻止手势导航退出（左滑/右滑/上滑）
    var hypApp = document.getElementById('hypnosisApp');
    if (hypApp) {
        hypApp.addEventListener('touchmove', function(e) {
            // 允许可滚动容器内部滚动
            var scrollable = e.target.closest('.hyp-story-box, .hyp-overlay-body, .hyp-customize-page, .hyp-grid');
            if (scrollable) {
                // 检查是否在滚动边界
                var atTop = scrollable.scrollTop <= 0;
                var atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight;
                // 获取触摸方向
                if (!hypApp._touchStartY) return;
                var deltaY = e.touches[0].clientY - hypApp._touchStartY;
                // 在边界且试图继续拉时阻止
                if ((atTop && deltaY > 0) || (atBottom && deltaY < 0)) {
                    e.preventDefault();
                }
                return;
            }
            // 非可滚动区域全部阻止
            e.preventDefault();
        }, { passive: false });

        hypApp.addEventListener('touchstart', function(e) {
            hypApp._touchStartY = e.touches[0].clientY;
            hypApp._touchStartX = e.touches[0].clientX;
        }, { passive: true });

        // 阻止水平滑动（左滑返回）
        hypApp.addEventListener('touchmove', function(e) {
            if (!hypApp._touchStartX) return;
            var deltaX = Math.abs(e.touches[0].clientX - hypApp._touchStartX);
            var deltaY = Math.abs(e.touches[0].clientY - hypApp._touchStartY);
            // 水平滑动幅度大于垂直时阻止
            if (deltaX > deltaY && deltaX > 10) {
                e.preventDefault();
            }
        }, { passive: false });
    }
});
