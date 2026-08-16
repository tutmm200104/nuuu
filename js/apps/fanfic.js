/* ========== 同人墙完整JS代码 ========== */

// 数据存储类
class FanficStore {
    constructor() {
        this._cache = null;
        this._DB_KEY = 'fanfic_data'; // IndexedDB 中的存储键名
        this.ready = this.init();
    }

    async init() {
        // 等待 IndexedDB 初始化完成
        if (window.db && window.db.ready) {
            await window.db.ready;
        }

        // ========== 第一步：尝试从 IndexedDB 读取 ==========
        let dataFromDB = null;
        try {
            dataFromDB = await window.db.getData(this._DB_KEY);
        } catch (e) {
            console.warn('[FanficStore] IndexedDB 读取失败:', e);
        }

        if (dataFromDB && dataFromDB.boards && Array.isArray(dataFromDB.boards) && dataFromDB.user) {
            // IndexedDB 中有有效数据直接使用
            this._cache = dataFromDB;
            console.log('[FanficStore] ✅ 从 IndexedDB 加载数据成功，共', (dataFromDB.posts || []).length, '篇文章');
        } else {
            // ========== 第二步：IndexedDB 无数据尝试从 localStorage 迁移 ==========
            const migrated = await this._migrateFromLocalStorage();

            if (migrated) {
                console.log('[FanficStore] ✅ 从 localStorage 迁移数据成功，共', (this._cache.posts || []).length, '篇文章');
            } else {
                // ========== 第三步：都没有数据创建全新的默认数据 ==========
                this._cache = this._createDefaultData();
                await this.save();
                console.log('[FanficStore] ✅ 创建全新默认数据');
            }
        }

        // ========== 第四步：兼容旧版本数据结构（补全缺失字段） ==========
        let changed = false;
        if (!this._cache.trending) { this._cache.trending = []; changed = true; }
        if (!this._cache.settings) {
            this._cache.settings = { customRules: '', readQQContext: { reverse: true, fanfic: false, custom: false } };
            changed = true;
        } else if (!this._cache.settings.readQQContext) {
            this._cache.settings.readQQContext = { reverse: true, fanfic: false, custom: false };
            changed = true;
        }
        if (!this._cache.rewardRecords) { this._cache.rewardRecords = { received: [], sent: [] }; changed = true; }
        if (!this._cache.shares) { this._cache.shares = { sent: [], received: [] }; changed = true; }
        if (!this._cache.authors) { this._cache.authors = []; changed = true; }
        if (!this._cache.gifts || this._cache.gifts.length === 0) {
            this._cache.gifts = this._createDefaultData().gifts;
            changed = true;
        }
        if (changed) await this.save();
    }

    // ========== 从 localStorage 迁移旧数据到 IndexedDB ==========
    async _migrateFromLocalStorage() {
        let oldData = null;

        // 尝试方式1：通过 getLatestSharedData（如果该函数存在）
        try {
            if (typeof window.getLatestSharedData === 'function') {
                oldData = await window.getLatestSharedData('fanfic_data');
            }
        } catch (e) {
            console.warn('[FanficStore] getLatestSharedData 读取失败:', e);
        }

        // 尝试方式2：直接从 localStorage 读取各种可能的键名
        if (!oldData) {
            const possibleKeys = [
                'fanfic_data',
                'shared_fanfic_data',
                'app_fanfic_data'
            ];
            for (const key of possibleKeys) {
                try {
                    const raw = localStorage.getItem(key);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (parsed && parsed.posts && parsed.user) {
                            oldData = parsed;
                            console.log('[FanficStore] 从 localStorage key="' + key + '" 找到旧数据');
                            break;
                        }
                    }
                } catch (e) {
                    // 继续尝试下一个 key
                }
            }
        }

        // 尝试方式3：遍历 localStorage 所有 key 查找包含 fanfic 的数据
        if (!oldData) {
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key && key.toLowerCase().includes('fanfic')) {
                        const raw = localStorage.getItem(key);
                        if (raw) {
                            const parsed = JSON.parse(raw);
                            if (parsed && parsed.posts && parsed.user) {
                                oldData = parsed;
                                console.log('[FanficStore] 从 localStorage key="' + key + '" 扫描到旧数据');
                                break;
                            }
                        }
                    }
                }
            } catch (e) {
                // 静默忽略
            }
        }

        // 验证旧数据有效性
        if (oldData && oldData.boards && Array.isArray(oldData.boards) && oldData.user) {
            this._cache = oldData;
            // 写入 IndexedDB
            await this.save();

            // 迁移成功后，在 localStorage 中标记已迁移（不删除旧数据防止意外）
            try {
                localStorage.setItem('fanfic_data_migrated_to_idb', 'true');
            } catch (e) {}

            return true;
        }

        return false;
    }

    // ========== 创建默认数据结构 ==========
    _createDefaultData() {
        return {
            posts: [],
            authors: [],
            boards: [
                { id: 'reverse', name: '反向', icon: '💘', desc: '角色视角的日记/梦女文' },
                { id: 'fanfic', name: '同人', icon: '✨', desc: '磕学家创作的CP文' },
                { id: 'custom', name: '自定', icon: '🎭', desc: '自定义世界观创作' }
            ],
            user: {
                name: '我', avatar: '', bio: '普通读者', following: [], likes: [],
                history: [], collections: [], followers: [], works: [], heat: 0, level: 1, exp: 0
            },
            gifts: [
                { id: 'flower', name: '鲜花', icon: '🌹', price: 1, type: 'good' },
                { id: 'heart', name: '爱心', icon: '❤️', price: 2, type: 'good' },
                { id: 'cake', name: '蛋糕', icon: '🍰', price: 5, type: 'good' },
                { id: 'car', name: '跑车', icon: '🏎️', price: 50, type: 'good' },
                { id: 'plane', name: '飞机', icon: '✈️', price: 100, type: 'good' },
                { id: 'castle', name: '城堡', icon: '🏰', price: 500, type: 'good' },
                { id: 'blade', name: '刀片', icon: '🔪', price: 0.5, type: 'bad' },
                { id: 'bomb', name: '炸弹', icon: '💣', price: 1, type: 'bad' },
                { id: 'hate', name: '讨厌', icon: '👎', price: 0.1, type: 'bad' },
                { id: 'shoe', name: '拖鞋', icon: '🩴', price: 0.2, type: 'bad' }
            ],
            rewardRecords: { received: [], sent: [] },
            shares: { sent: [], received: [] },
            trending: [],
            settings: {
                customRules: '',
                readQQContext: { reverse: true, fanfic: false, custom: false }
            }
        };
    }

    // ========== 读取缓存（同步供所有地方调用） ==========
    get() {
        return this._cache || {};
    }

    // ========== 整体替换数据并保存 ==========
    set(data) {
        this._cache = data;
        this.save();
    }

    // ========== 保存到 IndexedDB ==========
    async save() {
        try {
            if (window.db && window.db.ready) {
                await window.db.ready;
                await window.db.saveData(this._DB_KEY, this._cache);
            } else {
                console.warn('[FanficStore] IndexedDB 不可用回退到 localStorage');
                this._fallbackSaveToLocalStorage();
            }
        } catch (e) {
            console.error('[FanficStore] IndexedDB 保存失败回退到 localStorage:', e);
            this._fallbackSaveToLocalStorage();
        }
    }

    // ========== 回退方案：IndexedDB 不可用时写 localStorage ==========
    _fallbackSaveToLocalStorage() {
        try {
            if (typeof window.saveSharedData === 'function') {
                window.saveSharedData('fanfic_data', this._cache);
            } else {
                localStorage.setItem('fanfic_data', JSON.stringify(this._cache));
            }
        } catch (e) {
            console.error('[FanficStore] localStorage 也保存失败:', e);
        }
    }

    // ========== 更新数据（传入回调函数修改缓存后自动保存） ==========
    update(fn) {
        fn(this._cache);
        this.save();
    }
}

// 主应用类
class FanficApp {
    constructor() {
        this.store = new FanficStore();
        this.currentTab = 'home'; // home, board, search, me
        this.currentBoard = 'reverse';
        this.currentSort = 'hot'; // hot, new
        this.currentSearchTab = 'trending'; // trending, ranking
        this.selectedGift = null;
        this.boardSelected = false; // 是否已选择板块

        this.currentRewardPost = null;
        
        this.store.ready.then(() => {
            this.initUI();
        });
    }

    // ========== 初始化UI ==========
initUI() {
    const app = this;
    setTimeout(function() {
        app.bindNavEvents();
        app.bindBoardEvents();
        app.bindSearchEvents();
        app.bindGeneratorEvents();
        app.bindReaderEvents();
        app.bindSettingsEvents();
        app.bindRewardEvents();
        app.bindPublishEvents();

        // 先隐藏所有页面
        document.querySelectorAll('.ff-page').forEach(function(page) {
            page.classList.remove('active');
            page.style.display = 'none';
        });

        // 激活首页
        const homePage = document.getElementById('ffHomePage');
        if(homePage) {
            homePage.classList.add('active');
            homePage.style.display = 'flex';
        }

        // 激活首页导航
        document.querySelectorAll('.ff-nav-item').forEach(function(el) {
            el.classList.remove('active');
        });
        const homeNav = document.querySelector('.ff-nav-item[data-tab="home"]');
        if(homeNav) homeNav.classList.add('active');

app.renderHome();
app.renderBoardNav();
app.updateBoardSelect();
app.updateSettingsVisibility();






        console.log('[FanficApp] 初始化完成');
    }, 100);
}


// ========== 导航事件绑定 ==========
bindNavEvents() {
    const app = this;
    document.querySelectorAll('.ff-nav-item').forEach(function(btn) {
        btn.onclick = function() {
            document.querySelectorAll('.ff-nav-item').forEach(function(el) {
                el.classList.remove('active');
            });
            btn.classList.add('active');
            app.currentTab = btn.dataset.tab;
            app.switchPage(app.currentTab);
        };
    });
}

switchPage(tab) {
    // 隐藏所有页面
    document.querySelectorAll('.ff-page').forEach(function(page) {
        page.classList.remove('active');
        page.style.display = 'none';
    });

    // 页面映射
    var pageMap = {
        'home': 'ffHomePage',
        'board': 'ffBoardPage',
        'search': 'ffSearchPage',
        'me': 'ffMePage'
    };
// 显示目标页面
var targetPage = document.getElementById(pageMap[tab]);
if(targetPage) {
    targetPage.classList.add('active');
    targetPage.style.display = 'flex';
}


    // 根据页面渲染内容
    switch(tab) {
        case 'home':
            this.renderHome();
            break;
case 'board':
    if(this.boardSelected) {
        this.renderBoardContent();
    } else {
        this.renderBoardSelection();
    }
    break;

        case 'search':
            this.renderSearch();
            break;
        case 'me':
            this.renderMe();
            break;
    }

    // 确保导航栏始终显示
    var nav = document.querySelector('.ff-nav');
    if(nav) {
        nav.style.display = 'flex';
    }
}



    // ========== 首页渲染 ==========
renderHome() {
    const container = document.getElementById('ffHomePage');
    if(!container) return;

    const data = this.store.get();

    // 获取当前选中的标签（保留原有状态）
    const activeTabData = document.querySelector('#ffHomePage .ff-sub-tab.active')?.dataset?.tab || 'hot';

    // 重新渲染整个首页结构（包含退出按钮）
    container.innerHTML = `
        <div class="ff-header">
            <i class="fas fa-times ff-header-icon left" id="ffExitBtn" style="cursor:pointer;"></i>
            <span class="ff-title">📖 同人墙</span>
        </div>
        <div class="ff-sub-tabs">
            <div class="ff-sub-tab ${activeTabData === 'hot' ? 'active' : ''}" data-tab="hot">热门</div>
            <div class="ff-sub-tab ${activeTabData === 'recommend' ? 'active' : ''}" data-tab="recommend">推荐</div>
        </div>
        <div class="ff-content" id="ffHomeList"></div>
    `;

    // 绑定退出按钮
    const exitBtn = container.querySelector('#ffExitBtn');
    if(exitBtn) {
        exitBtn.onclick = () => {
            const app = document.getElementById('fanficApp');
            if(app) app.style.display = 'none';
        };
    }

    // 绑定首页子标签
    container.querySelectorAll('.ff-sub-tab').forEach(btn => {
        btn.onclick = () => {
            container.querySelectorAll('.ff-sub-tab').forEach(el => el.classList.remove('active'));
            btn.classList.add('active');
            this.renderHomeList();
        };
    });

    // 渲染帖子列表
    this.renderHomeList();
}

// 新增方法：单独渲染首页帖子列表
renderHomeList() {
    const list = document.getElementById('ffHomeList');
    if(!list) return;

    list.innerHTML = '';
    const data = this.store.get();

    // 获取当前选中的标签
    const activeTab = document.querySelector('#ffHomePage .ff-sub-tab.active');
    const isHot = activeTab?.dataset.tab === 'hot';

    let posts = [...data.posts];

    if(isHot) {
        // 热门：按热度排序取前6
        posts.sort((a, b) => {
            const scoreA = (a.likes || 0) * 3 + (a.views || 0) + (a.comments?.length || 0) * 5;
            const scoreB = (b.likes || 0) * 3 + (b.views || 0) + (b.comments?.length || 0) * 5;
            return scoreB - scoreA;
        });
    } else {
        // 推荐：随机打乱
        posts.sort(() => Math.random() - 0.5);
    }

    posts = posts.slice(0, 6);

    if(posts.length === 0) {
        list.innerHTML = `
            <div class="ff-empty">
                <i class="fas fa-book-open"></i>
                <p>暂无内容</p>
                <p style="font-size:12px;color:#999;margin-top:5px;">点击板块页右上角 + 生成文章</p>
            </div>
        `;
        return;
    }

    posts.forEach(p => {
        list.appendChild(this.createPostCard(p));
    });
}


// 首页批量生成
async batchGenerateHome() {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) {
        alert('请先在设置中配置 API Key');
        return;
    }

    const list = document.getElementById('ffHomeList');
    list.innerHTML = `
        <div class="ff-empty">
            <i class="fas fa-spinner fa-spin"></i>
            <p>正在生成文章...</p>
            <p style="font-size:12px;margin-top:5px;">3次API调用生成9篇</p>
        </div>
    `;

    try {
        // 每个板块生成3篇，共3次API调用
        await this.batchGeneratePosts('reverse', 3);
        await this.batchGeneratePosts('fanfic', 3);
        await this.batchGeneratePosts('custom', 3);

        this.renderHome();
        alert('生成完成！共9篇文章');

    } catch(e) {
        console.error(e);
        alert('生成失败: ' + e.message);
        this.renderHome();
    }
}

// 📍 位置：FanficApp 类中
// 🛠️ 操作：完全替换 batchGeneratePosts 方法
// 💡 作用：修复反向文作者不一致、大幅增加记忆读取量、修复胡言乱语

async batchGeneratePosts(boardId, count = 3) {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) return [];

    // 1. 获取真实数据
    const qqData = await window.getLatestQQData();
    const user = qqData.user || { name: '用户' };
    const friends = qqData.friends || [];
    const allMessages = qqData.messages || {};

    // 2. 检查权限
const ffSettings = this.store.get().settings || {};
    // 反向板块默认开启读取其他板块看设置
    const allowContext = ffSettings.readQQContext
        ? ffSettings.readQQContext[boardId]
        : (boardId === 'reverse');

    // 3. 随机选角色 (确保有足够的好友)
    const selectedFriends = [];
    if (friends.length > 0) {
        // 打乱数组
        const shuffled = [...friends].sort(() => Math.random() - 0.5);
        for(let i = 0; i < count; i++) {
            // 循环选取确保数量足够
            selectedFriends.push(shuffled[i % shuffled.length]);
        }
    } else {
        selectedFriends.push({ name: '隔壁小王', persona: '热心邻居', id: 'unknown', memory: { summary: '' } });
    }

    // 4. 构建上下文注入函数 (增强版)
    function extractChatSample(friendId) {
        if (!allowContext) return '（隐私模式：仅基于人设发挥）';

        const msgs = allMessages[friendId] || [];
        if(msgs.length === 0) return '（暂无聊天记录请严格遵循人设语气）';

        // 🔴 增强：读取最近 50 条记录只有这样才能捕捉到语癖和最近发生的事
        return msgs.slice(-50).map(m => {
            const who = m.senderId === friendId ? '角色' : '用户';
            return m.type === 'text' ? `${who}：${(m.content || '').replace(/\n/g, ' ')}` : '';
        }).filter(Boolean).join('\n');
    }

    let prompt = '';

    // ================== 分板块构建 Prompt ==================

    if(boardId === 'reverse') {
 const roleInfos = selectedFriends.map((f, i) => {
    const sample = extractChatSample(f.id);
    // 🔴 增强：注入长期记忆
    const memory = (allowContext && f.memory) ? (f.memory.summary || '暂无') : '暂无';

    // 🟢 核心修复：读取用户在该角色面前的人设
    // 优先从面具分区读取其次从角色全局读取最后从当前面具默认人设读取
    let userPersonaForChar = '';
    if (window.QQApp && window.QQApp.store) {
        const accFd = window.QQApp.store.getAccountFriendData(f.id);
        userPersonaForChar = accFd.userPersona || f.userPersona || '';
        if (!userPersonaForChar) {
            const currentAcc = window.QQApp.store.getCurrentAccount();
            userPersonaForChar = currentAcc.userPersona || '';
        }
    } else {
        userPersonaForChar = f.userPersona || '';
    }

    return `
【第 ${i+1} 篇日记的作者信息】
- 姓名：${f.name}
- 人设：${f.persona || '普通人'}
- 用户（${user.name}）在TA面前的身份/人设：${userPersonaForChar || '普通用户（未设定特殊身份）'}
- 长期记忆/关系现状：${memory}
- 必须模仿的对话样本（语癖/语气/口头禅）：
${sample}
----------------`;
}).join('\n');


        prompt = `你是一个擅长模仿人类真实情感的作家。
当前用户身份：${user.name}

【任务】
请基于给定的角色信息创作 ${count} 篇 **第一人称私密日记**。
这必须是角色本人写的日记完全符合他的视角和语气。

【角色素材库】
${roleInfos}

【写作铁律 - 违反会被重罚】
1. **作者绑定**：第 1 篇必须是列表里第 1 个角色写的，第 2 篇是第 2 个，以此类推。不要搞混！
2. **语气克隆**：仔细阅读"对话样本"。如果他平时说话简短日记也要简短；如果他喜欢发颜文字日记里也要有。
3. **记忆连贯**：如果"长期记忆"里提到他们刚吵架日记就不能太开心；如果提到在热恋就必须甜蜜。不要胡编乱造与记忆冲突的剧情。
4. **禁止AI味**：不要写"今天天气真好"这种小学生流水账。要写具体的瞬间（比如盯着聊天框发呆、买东西想到了对方）。

【输出格式】纯 JSON 数组包含 ${count} 个对象：
[
  {
    "title": "日记标题(或日期)",
    "content": "日记正文(600-1000字，第一人称)",
    "tags": ["标签1", "标签2"],
    "authorNote": "写完后的心情碎碎念"
  }
]`;

    } else {
        // 同人或自定义板块
        // 🟢 核心修复：为每个角色附带用户人设信息
        const rolePoolWithUserPersona = selectedFriends.map(f => {
            let userPersonaForChar = '';
            if (window.QQApp && window.QQApp.store) {
                const accFd = window.QQApp.store.getAccountFriendData(f.id);
                userPersonaForChar = accFd.userPersona || f.userPersona || '';
                if (!userPersonaForChar) {
                    const currentAcc = window.QQApp.store.getCurrentAccount();
                    userPersonaForChar = currentAcc.userPersona || '';
                }
            } else {
                userPersonaForChar = f.userPersona || '';
            }
            return `${f.name} (人设:${f.persona})${userPersonaForChar ? ` [用户在TA面前的身份:${userPersonaForChar}]` : ''}`;
        }).join('、');

        prompt = `你是一个同人圈大手子。请创作 ${count} 篇同人小说。

【可用角色池】
${rolePoolWithUserPersona}
以及用户：${user.name}


【写作要求】
1. **CP分配**：可以写 角色x角色也可以写 角色x用户。
2. **文风矫正**：禁止翻译腔禁止AI味。要有具体的动作描写、环境描写。
3. **字数**：每篇 800字以上。

【输出格式】纯 JSON 数组：
[
  {
    "title": "文章标题",
    "author": "写手昵称",
    "content": "正文内容",
    "tags": ["标签"],
    "authorNote": "作者有话说"
  }
]`;
    }

    try {
        const res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
        const articles = this.parseSimpleJSON(res);

        if(!Array.isArray(articles)) {
            return articles ? [articles] : [];
        }

        const articlesWithIds = [];
        articles.forEach((article, index) => {
            // 🔴 核心修复：强制纠正作者名
            let finalAuthor = article.author || '匿名';

            if (boardId === 'reverse') {
                // 如果是反向文作者必须是对应的那个角色！
                // 既然我们在 Prompt 里是按顺序给的素材这里也按顺序取回。
                if (selectedFriends[index]) {
                    finalAuthor = selectedFriends[index].name;
                }
            } else {
                // 同人文如果没有笔名随机生成一个
                if (!article.author || article.author === '匿名') {
                    finalAuthor = this.generateWriterName();
                }
            }

            const postData = {
                id: 'ff_' + Date.now() + '_' + index,
                type: boardId,
                title: article.title || '无题',
                content: article.content || '（内容生成错误）',
                author: finalAuthor, // ✅ 使用修正后的作者名
                authorAvatar: '', // 渲染时会自动获取角色头像
                time: Date.now() - Math.floor(Math.random() * 86400000 * index),
                comments: [], // 暂时留空后续可以异步生成
                likes: Math.floor(Math.random() * 200) + 10,
                views: Math.floor(Math.random() * 1000) + 50,
                tags: article.tags || ['原创'],
                authorNote: article.authorNote || '',
                rewards: []
            };
            articlesWithIds.push(postData);
        });

        // 批量写入 Store
        this.store.update(d => {
            articlesWithIds.forEach(p => d.posts.push(p));
        });

        return articlesWithIds;

    } catch(e) {
        console.error('[batchGeneratePosts] 生成失败:', e);
        return [];
    }
}

// 📍 位置：FanficApp 类中
// 🛠️ 操作：完全替换 generateSinglePost 方法
// 💡 作用：单篇生成逻辑修复同样增强记忆读取和作者锁定

async generateSinglePost(boardId, isHot = false) {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) return;
    const qqData = await window.getLatestQQData();
    const user = qqData.user || { name: '用户' };
    const friends = qqData.friends || [];
    const allMessages = qqData.messages || {};

    const friend = friends.length > 0
        ? friends[Math.floor(Math.random() * friends.length)]
        : { name: 'TA', persona: '神秘的人', id: 'unknown', memory: {summary: ''} };

    // 🔴 增强：读取 50 条记录 + 记忆
    const msgs = allMessages[friend.id] || [];
    const chatSample = msgs.length > 0
        ? msgs.slice(-50).map(m => {
            const who = m.senderId === friend.id ? friend.name : user.name;
            return m.type === 'text' ? `${who}：${m.content}` : '';
          }).filter(Boolean).join('\n')
        : '（暂无聊天记录）';

    const memory = friend.memory ? (friend.memory.summary || '暂无') : '暂无';
    // 🟢 核心修复：读取用户在该角色面前的人设
    let userPersonaForChar = '';
    if (window.QQApp && window.QQApp.store) {
        const accFd = window.QQApp.store.getAccountFriendData(friend.id);
        userPersonaForChar = accFd.userPersona || friend.userPersona || '';
        if (!userPersonaForChar) {
            const currentAcc = window.QQApp.store.getCurrentAccount();
            userPersonaForChar = currentAcc.userPersona || '';
        }
    } else {
        userPersonaForChar = friend.userPersona || '';
    }

    const styles = ['甜', '刀', '日常', '沙雕', '治愈', '暧昧'];
    const randomStyle = styles[Math.floor(Math.random() * styles.length)];

    let prompt = '';
    let expectedAuthorName = '';

    if(boardId === 'reverse') {
        expectedAuthorName = friend.name;

        prompt = `任务：写一篇「${friend.name}」的私人日记。

【角色档案】
姓名：${friend.name}
人设：${friend.persona || '普通人'}
长期记忆/当前关系：${memory}
用户（${user.name}）在TA眼中的身份/人设：${userPersonaForChar || '普通用户'}

【模仿素材 - 必须像这个人说话】
${chatSample}

【写作要求】
1. **文风克隆**：请仔细观察上面的"模仿素材"。他的语气是冷淡还是热情？爱用表情包还是句号？日记必须完全复刻这种语气。
2. **基于记忆**：参考"长期记忆"，写一件符合当前关系阶段的事情。不要OOC（比如刚吵完架就写甜文）。
3. **内容具体**：不要写空洞的抒情。写一个具体的场景（例如：看到某个东西想起了用户或者期待周末的见面）。
4. 第一人称 "我"。
5. 字数 600-1000字。

【输出格式】纯JSON
{"title":"日记标题","content":"正文","tags":["标签1"],"authorNote":"碎碎念"}`;

    } else {
        // 同人或自定
        prompt = `任务：写一篇关于「${friend.name}」和「${user.name}」的同人小说。
风格：${randomStyle}

【角色素材】
${friend.name}的人设：${friend.persona || '未知'}
${user.name}在${friend.name}面前的身份/人设：${userPersonaForChar || '普通用户'}

真实相处模式参考：
${chatSample}
【要求】
1. 尽量贴合角色的真实说话方式不要变成标准化的AI语言。
2. 场景真实具体。
3. 800-1200字。

【输出格式】纯JSON
{"title":"标题","content":"正文","tags":["标签"],"authorNote":"作者碎碎念","author":"给自己起个好听的笔名"}`;
    }

    try {
        const res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
        const result = this.parseSimpleJSON(res); // 使用更鲁棒的解析器

        // 🔴 强制修正作者
        let finalAuthor = '';
        if (boardId === 'reverse') {
            finalAuthor = friend.name; // 日记作者必须是本人
        } else {
            finalAuthor = result?.author || this.generateWriterName();
        }

        const postData = {
            id: 'ff_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            type: boardId,
            title: result?.title || '无题',
            content: result?.content || res,
            author: finalAuthor,
            authorAvatar: '',
            time: Date.now(),
            comments: [],
            likes: isHot ? Math.floor(Math.random() * 500) + 100 : Math.floor(Math.random() * 50),
            views: isHot ? Math.floor(Math.random() * 2000) + 500 : Math.floor(Math.random() * 200),
            tags: result?.tags || ['原创'],
            authorNote: result?.authorNote || '',
            rewards: []
        };

        this.store.update(d => d.posts.push(postData));

    } catch(e) {
        console.error('[generateSinglePost]', e);
    }
}




// 批量生成评论（一次API调用）
async batchGenerateComments(posts) {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey || posts.length === 0) return;

    const summaries = posts.map((p, i) =>
        `[${i}]《${p.title}》by ${p.author}：${p.content.substring(0, 100)}...`
    ).join('\n');

    const prompt = `【批量评论生成】
为以下${posts.length}篇文章各生成5-20条读者评论。

文章列表：
${summaries}

【评论风格】
发疯型/分析型/催更型/吐槽型/共情型/玩梗型 随机混合

【昵称风格】
xx推/磕学家xx/今天xx了吗/小xx/xx厨

【输出格式】纯JSON对象，key为文章序号
{
  "0": [{"user":"昵称","text":"评论"},...],
  "1": [{"user":"昵称","text":"评论"},...],
  ...
}`;

    try {
        const res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
        const commentsMap = this.parseJSONResponse(res);


        if(commentsMap && typeof commentsMap === 'object') {
            Object.keys(commentsMap).forEach(index => {
                const i = parseInt(index);
                if(posts[i] && Array.isArray(commentsMap[index])) {
                    posts[i].comments = commentsMap[index];
                }
            });
        }
    } catch(e) {
        console.error('[batchGenerateComments]', e);
    }
}





generateWriterName() {
    const prefixes = ['小', '阿', '大', '老', ''];
    const middles = ['甜', '刀', '糖', '盐', '酱', '喵', '汪', '兔', '猫', '鱼'];
    const suffixes = ['子', '儿', '酱', '太太', '大大', 'sama', '君', ''];
    const nums = ['', '', '', String(Math.floor(Math.random() * 100)), '_' + Math.floor(Math.random() * 1000)];

    return prefixes[Math.floor(Math.random() * prefixes.length)] +
           middles[Math.floor(Math.random() * middles.length)] +
           suffixes[Math.floor(Math.random() * suffixes.length)] +
           nums[Math.floor(Math.random() * nums.length)];
}

// ========== JSON 解析工具方法 ==========

// 强化版：专门用于解析AI返回的JSON（可能包含多篇文章的数组）
parseSimpleJSON(text) {
    if(!text || typeof text !== 'string') return null;

    // 1. 先尝试直接解析
    try {
        return JSON.parse(text);
    } catch(e) {}

    // 2. 尝试提取 JSON 数组 [...]
    try {
        const arrayMatch = text.match(/\[[\s\S]*\]/);
        if(arrayMatch) {
            const parsed = JSON.parse(arrayMatch[0]);
            if(Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        }
    } catch(e) {}

    // 3. 尝试提取 JSON 对象 {...}
    try {
        const objMatch = text.match(/\{[\s\S]*\}/);
        if(objMatch) {
            return JSON.parse(objMatch[0]);
        }
    } catch(e) {}

    // 4. 尝试从 markdown 代码块中提取
    try {
        const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
        if(codeBlockMatch) {
            return JSON.parse(codeBlockMatch[1].trim());
        }
    } catch(e) {}

    // 5. 暴力方法：找到所有独立的 JSON 对象手动组成数组
    try {
        const objects = [];
        let depth = 0;
        let start = -1;

        for(let i = 0; i < text.length; i++) {
            if(text[i] === '{') {
                if(depth === 0) start = i;
                depth++;
            } else if(text[i] === '}') {
                depth--;
                if(depth === 0 && start !== -1) {
                    try {
                        const obj = JSON.parse(text.substring(start, i + 1));
                        objects.push(obj);
                    } catch(e2) {}
                    start = -1;
                }
            }
        }

        if(objects.length > 1) return objects;
        if(objects.length === 1) return objects[0];
    } catch(e) {}

    // 6. 完全失败返回 null
    console.warn('[parseSimpleJSON] 所有解析方法均失败');
    return null;
}

// 通用 JSON 响应解析（兼容旧调用）
parseJSONResponse(text) {
    return this.parseSimpleJSON(text);
}

// 生成内容解析（兼容旧调用）
parseGeneratedContent(text) {
    const result = this.parseSimpleJSON(text);
    if(result) return result;

    // 如果解析失败把整个文本当作 content 返回
    return {
        title: '无题',
        content: text || '',
        tags: ['原创'],
        authorNote: ''
    };
}
// ========== 生成器弹窗 ==========
openGenerator() {
    var app = this;
    var data = this.store.get();

    // 如果已存在生成器弹窗先移除
    var existingModal = document.getElementById('ffGeneratorModal');
    if(existingModal) existingModal.remove();

    var modal = document.createElement('div');
    modal.id = 'ffGeneratorModal';
    modal.className = 'sub-page';
    modal.style.display = 'flex';
    modal.style.zIndex = '1002';

    // 板块选项
    var boardOptions = data.boards.map(function(b) {
        var selected = b.id === app.currentBoard ? ' selected' : '';
        return '<option value="' + b.id + '"' + selected + '>' + b.icon + ' ' + b.name + '</option>';
    }).join('');

    modal.innerHTML = '' +
        '<div class="sub-header">' +
            '<button class="back-btn"><i class="fas fa-chevron-left"></i></button>' +
            '<span class="sub-title">✏️ 生成文章</span>' +
        '</div>' +
        '<div class="sub-content ff-modal-content">' +
            '<div class="ff-input-group">' +
                '<label>发布板块</label>' +
                '<select id="ffGenBoard">' + boardOptions + '</select>' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>生成数量</label>' +
                '<select id="ffGenCount">' +
                    '<option value="3" selected>3篇（推荐）</option>' +
                    '<option value="5">5篇</option>' +
                    '<option value="1">1篇</option>' +
                '</select>' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>额外要求（可选）</label>' +
                '<textarea id="ffGenExtra" rows="3" placeholder="例如：写甜文、写刀子、特定场景..."></textarea>' +
            '</div>' +
            '<button class="action-btn" id="doFfGenerateDyn" style="width:100%;">开始生成</button>' +
        '</div>';

    document.getElementById('fanficApp').appendChild(modal);

    modal.querySelector('.back-btn').onclick = function() {
        modal.remove();
    };

    modal.querySelector('#doFfGenerateDyn').onclick = async function() {
        var boardId = modal.querySelector('#ffGenBoard').value;
        var count = parseInt(modal.querySelector('#ffGenCount').value) || 3;
        var extra = modal.querySelector('#ffGenExtra').value.trim();

        var apiConfig = window.API?.getConfig();
        if(!apiConfig?.chatApiKey) {
            alert('请先在设置中配置 API Key');
            return;
        }

        var btn = modal.querySelector('#doFfGenerateDyn');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在生成 ' + count + ' 篇...';
        btn.disabled = true;

        try {
            // 一次API调用生成多篇
            var results = await app.batchGeneratePosts(boardId, count);

            modal.remove();

            var actualCount = results ? results.length : 0;
            alert('生成完成！共 ' + actualCount + ' 篇文章');
            app.refreshCurrentPage();

        } catch(e) {
            console.error('[openGenerator] 生成失败:', e);
            alert('生成失败: ' + e.message);
            btn.innerHTML = '开始生成';
            btn.disabled = false;
        }
    };
}

// ========== 快速生成（一键生成） ==========
async quickGenerate() {
    var apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) {
        alert('请先在设置中配置 API Key');
        return;
    }

    var boardId = this.currentBoard;
    var count = 3; // 快速生成默认3篇

    var quickBtn = document.getElementById('ffQuickGenBtn');
    if(quickBtn) {
        quickBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        quickBtn.style.pointerEvents = 'none';
    }

    try {
        // 一次API调用生成多篇
        var results = await this.batchGeneratePosts(boardId, count);

        var actualCount = results ? results.length : 0;
        alert('快速生成完成！共 ' + actualCount + ' 篇文章');
        this.refreshCurrentPage();

    } catch(e) {
        console.error('[quickGenerate] 生成失败:', e);
        alert('生成失败: ' + e.message);
    } finally {
        if(quickBtn) {
            quickBtn.innerHTML = '<i class="fas fa-plus"></i>';
            quickBtn.style.pointerEvents = 'auto';
        }
    }
}


    // ========== 创建帖子卡片 ==========
    createPostCard(post) {
        const div = document.createElement('div');
        div.className = 'ff-card';

        let avatar = post.authorAvatar;
        if(avatar && avatar.startsWith('img_')) {
            window.db?.getImage(avatar).then(url => {
                const el = div.querySelector('.ff-card-avatar');
                if(el) el.style.backgroundImage = `url('${url}')`;
            });
            avatar = '';
        } else if(!avatar) {
            avatar = window.Utils?.generateDefaultAvatar(post.author) || '';
        }

        const tagsHtml = (post.tags || []).slice(0, 4).map(t =>
            `<span class="ff-tag">${t}</span>`
        ).join('');

        const boardInfo = this.getBoardInfo(post.type);

        div.innerHTML = `
            <div class="ff-card-header">
                <div class="ff-card-avatar" style="background-image:url('${avatar}')"></div>
                <div style="flex:1;">
                    <div class="ff-card-author">${post.author}</div>
                    <div style="font-size:11px;color:#999;">${boardInfo.icon} ${boardInfo.name}</div>
                </div>
                            <i class="fas fa-times ff-card-delete" title="删除" style="font-size:14px;color:#ccc;padding:5px;cursor:pointer;margin-left:8px;"></i>
            </div>

            <div class="ff-card-title">${post.title}</div>
            <div class="ff-card-tags">${tagsHtml}</div>
            <div class="ff-card-preview">${post.content}</div>
            <div class="ff-card-meta">
                <span>${this.formatTime(post.time)}</span>
                <span>${this.getTotalWordCount(post)} 字</span>
                <span><i class="fas fa-eye"></i> ${post.views || 0}</span>
                <span><i class="fas fa-heart"></i> ${post.likes || 0}</span>
                <span><i class="fas fa-comment"></i> ${this.getTotalCommentCount(post)}</span>
                ${post.chapters && post.chapters.length > 1 ? '<span><i class="fas fa-list-ol"></i> ' + post.chapters.length + '章</span>' : ''}

            </div>
        `;

        div.onclick = () => this.openReader(post);

        div.querySelector('.ff-card-header').onclick = (e) => {
            e.stopPropagation();
            this.openAuthor(post.author);
        };
        // 删除按钮
        div.querySelector('.ff-card-delete').onclick = (e) => {
            e.stopPropagation();
            this.showPostMenu(post);
        };

        // 长按删除
        let pressTimer;
        div.oncontextmenu = (e) => {
            e.preventDefault();
            this.showPostMenu(post);
        };

        return div;
    }

    getBoardInfo(boardId) {
        const data = this.store.get();
        const board = data.boards.find(b => b.id === boardId);
        return board || { id: boardId, name: boardId, icon: '📝' };
    }

    formatTime(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;

        if(diff < 60000) return '刚刚';
        if(diff < 3600000) return Math.floor(diff / 60000) + '分钟前';
        if(diff < 86400000) return Math.floor(diff / 3600000) + '小时前';
        if(diff < 604800000) return Math.floor(diff / 86400000) + '天前';

        return new Date(timestamp).toLocaleDateString();
    }
    // ========== 章节系统工具方法 ==========
    ensureChapters(post) {
        if(!post.chapters || post.chapters.length === 0) {
            post.chapters = [{
                id: 'ch_' + (post.time || Date.now()),
                title: '第一章',
                content: post.content || '',
                authorNote: post.authorNote || '',
                comments: post.comments || [],
                time: post.time || Date.now()
            }];
        }
        return post;
    }

    getTotalWordCount(post) {
        if(post.chapters && post.chapters.length > 0) {
            return post.chapters.reduce(function(sum, ch) {
                return sum + (ch.content ? ch.content.length : 0);
            }, 0);
        }
        return (post.content || '').length;
    }

    getTotalCommentCount(post) {
        if(post.chapters && post.chapters.length > 0) {
            return post.chapters.reduce(function(sum, ch) {
                return sum + (ch.comments ? ch.comments.length : 0);
            }, 0);
        }
        return (post.comments ? post.comments.length : 0);
    }

    showPostMenu(post) {
        if(confirm(`确认删除《${post.title}》吗？\n作者: ${post.author}\n删除后不可恢复`)) {
            this.store.update(d => {
                d.posts = d.posts.filter(x => x.id !== post.id);
                d.user.likes = d.user.likes.filter(id => id !== post.id);
                d.user.collections = d.user.collections.filter(id => id !== post.id);
                d.user.history = d.user.history.filter(id => id !== post.id);
            });
            this.refreshCurrentPage();
        }
    }


refreshCurrentPage() {
    // 延迟执行确保状态稳定
    requestAnimationFrame(() => {
        if(this.currentTab === 'board' && this.boardSelected) {
            this.renderBoardContent();
        } else {
            this.switchPage(this.currentTab);
        }
    });
}

    // ========== 板块相关 ==========
bindBoardEvents() {
    // 排序切换
    document.querySelectorAll('#ffBoardPage .ff-sub-tab').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('#ffBoardPage .ff-sub-tab').forEach(el => el.classList.remove('active'));
            btn.classList.add('active');
            this.currentSort = btn.dataset.sort || 'hot';
            this.renderBoardList();
        };
    });

    // 设置按钮（齿轮图标）
    const settingsIcon = document.getElementById('ffSettingsIcon');
    if(settingsIcon) {
        settingsIcon.onclick = () => this.openSettings();
    }

    // 生成按钮（铅笔图标 - 弹出输入框）
    const genBtn = document.getElementById('ffGenBtn');
    if(genBtn) {
        genBtn.onclick = () => this.openGenerator();
    }

    // 快速生成按钮（加号图标 - 直接生成）
    const quickGenBtn = document.getElementById('ffQuickGenBtn');
    if(quickGenBtn) {
        quickGenBtn.onclick = () => this.quickGenerate();
    }
}
// ========== 板块内容页 ==========
renderBoardContent() {
    const container = document.getElementById('ffBoardPage');
    if(!container) {
        console.warn('[renderBoardContent] ffBoardPage 不存在');
        return;
    }

    const data = this.store.get();
    if(!data) {
        console.warn('[renderBoardContent] 数据不存在');
        return;
    }

    const boardInfo = this.getBoardInfo(this.currentBoard);

    container.innerHTML = `
        <div class="ff-header">
            <i class="fas fa-chevron-left ff-header-icon left" id="ffBoardBack"></i>
            <span class="ff-title">${boardInfo.icon} ${boardInfo.name}</span>
            <i class="fas fa-cog ff-header-icon" id="ffSettingsIcon" style="display:${this.currentBoard === 'custom' ? 'block' : 'none'};position:absolute;right:50px;"></i>
            <i class="fas fa-plus ff-header-icon" id="ffQuickGenBtn" style="position:absolute;right:15px;"></i>
        </div>
        <div class="ff-sub-tabs">
            <div class="ff-sub-tab ${this.currentSort === 'hot' ? 'active' : ''}" data-sort="hot">热门</div>
            <div class="ff-sub-tab ${this.currentSort === 'new' ? 'active' : ''}" data-sort="new">最新</div>
        </div>
        <div class="ff-content" id="ffBoardList"></div>
    `;

    // 使用 requestAnimationFrame 确保 DOM 已更新
    requestAnimationFrame(() => {
        // 返回按钮
        const backBtn = container.querySelector('#ffBoardBack');
        if(backBtn) {
            backBtn.onclick = () => {
                this.boardSelected = false;
                this.renderBoardSelection();
            };
        }

        // 设置按钮
        const settingsIcon = container.querySelector('#ffSettingsIcon');
        if(settingsIcon) {
            settingsIcon.onclick = () => this.openSettings();
        }

        // 快速生成按钮
        const quickGenBtn = container.querySelector('#ffQuickGenBtn');
        if(quickGenBtn) {
            quickGenBtn.onclick = () => this.quickGenerate();
        }

        // 排序切换
        container.querySelectorAll('.ff-sub-tab').forEach(btn => {
            btn.onclick = () => {
                container.querySelectorAll('.ff-sub-tab').forEach(el => el.classList.remove('active'));
                btn.classList.add('active');
                this.currentSort = btn.dataset.sort || 'hot';
                this.renderBoardListContent();
            };
        });

        // 渲染帖子列表
        this.renderBoardListContent();
    });
}

// 渲染板块帖子内容
renderBoardListContent() {
    const list = document.getElementById('ffBoardList');
    if(!list) {
        console.warn('[renderBoardListContent] ffBoardList 不存在跳过渲染');
        return;
    }

    list.innerHTML = '';
    const data = this.store.get();
    if(!data || !data.posts) {
        list.innerHTML = `
            <div class="ff-empty">
                <i class="fas fa-book-open"></i>
                <p>暂无内容</p>
                <p style="font-size:12px;color:#999;margin-top:5px;">点击右上角 + 生成文章</p>
            </div>
        `;
        return;
    }

    let posts = data.posts.filter(p => p.type === this.currentBoard);

    // 排序
    if(this.currentSort === 'hot') {
        posts.sort((a, b) => {
            const scoreA = (a.likes || 0) * 2 + (a.views || 0) + (a.comments?.length || 0) * 3;
            const scoreB = (b.likes || 0) * 2 + (b.views || 0) + (b.comments?.length || 0) * 3;
            return scoreB - scoreA;
        });
    } else {
        posts.sort((a, b) => b.time - a.time);
    }

    posts = posts.slice(0, 6);

    if(posts.length === 0) {
        list.innerHTML = `
            <div class="ff-empty">
                <i class="fas fa-book-open"></i>
                <p>暂无内容</p>
                <p style="font-size:12px;color:#999;margin-top:5px;">点击右上角 + 生成文章</p>
            </div>
        `;
        return;
    }

    posts.forEach(p => {
        list.appendChild(this.createPostCard(p));
    });
}




// ========== 板块选择页 ==========
renderBoardSelection() {
    const container = document.getElementById('ffBoardPage');
    if(!container) return;

    const data = this.store.get();
    if(!data || !data.boards) return;

    container.innerHTML = `
        <div class="ff-header">
            <span class="ff-title">📚 选择板块</span>
        </div>
        <div class="ff-sub-tabs">
            <div class="ff-sub-tab active" data-sort="hot">热门</div>
            <div class="ff-sub-tab" data-sort="new">最新</div>
        </div>
        <div class="ff-content" id="ffBoardSelectionList"></div>
    `;

    const list = container.querySelector('#ffBoardSelectionList');

    // 渲染板块列表（紧凑型）
    data.boards.forEach(board => {
        const postCount = data.posts.filter(p => p.type === board.id).length;

        const div = document.createElement('div');
        div.className = 'ff-board-select-item';
        div.innerHTML = `
            <div class="ff-board-select-icon">${board.icon}</div>
            <div class="ff-board-select-info">
                <div class="ff-board-select-name">${board.name}</div>
                <div class="ff-board-select-desc">${board.desc || '暂无描述'}</div>
            </div>
            <div class="ff-board-select-meta">
                <span>${postCount} 篇</span>
                <i class="fas fa-chevron-right"></i>
            </div>
        `;

        div.onclick = () => {
            this.currentBoard = board.id;
            this.boardSelected = true;
            this.renderBoardContent();
        };

        list.appendChild(div);
    });

    // 添加新板块按钮
    const addDiv = document.createElement('div');
    addDiv.className = 'ff-board-select-item add';
    addDiv.innerHTML = `
        <div class="ff-board-select-icon"><i class="fas fa-plus"></i></div>
        <div class="ff-board-select-info">
            <div class="ff-board-select-name">添加新板块</div>
            <div class="ff-board-select-desc">创建自定义板块</div>
        </div>
    `;
    addDiv.onclick = () => this.addNewBoard();
    list.appendChild(addDiv);

    // 绑定排序标签（保持显示但在选择页不生效）
    container.querySelectorAll('.ff-sub-tab').forEach(btn => {
        btn.onclick = () => {
            container.querySelectorAll('.ff-sub-tab').forEach(el => el.classList.remove('active'));
            btn.classList.add('active');
            this.currentSort = btn.dataset.sort || 'hot';
        };
    });
}


renderBoardNav() {
    const nav = document.getElementById('ffBoardNav');
    if(!nav) return;

    nav.innerHTML = '';
    const data = this.store.get();

    // 添加空值保护
    if(!data || !data.boards || !Array.isArray(data.boards)) {
        console.warn('[renderBoardNav] boards数据异常重新初始化');
        this.store.init();
        const newData = this.store.get();
        if(!newData || !newData.boards) {
            console.error('[renderBoardNav] 初始化失败');
            return;
        }
        // 使用新数据继续渲染
        this._renderBoardNavWithData(nav, newData);
        return;
    }

    this._renderBoardNavWithData(nav, data);
}

_renderBoardNavWithData(nav, data) {
    data.boards.forEach(board => {
        const div = document.createElement('div');
        div.className = 'ff-board-item' + (this.currentBoard === board.id ? ' active' : '');
        div.innerHTML = `${board.icon} ${board.name}`;
div.onclick = () => {
    this.currentBoard = board.id;
    this.renderBoardNav();

    // 移除占位符状态
    const boardList = document.getElementById('ffBoardList');
    if(boardList) {
        boardList.classList.remove('ff-board-placeholder');
    }

    this.renderBoardList();
    this.updateSettingsVisibility();
};

        nav.appendChild(div);
    });

    // 添加板块按钮
    const addBtn = document.createElement('div');
    addBtn.className = 'ff-board-item add-board';
    addBtn.innerHTML = '<i class="fas fa-plus"></i>';
    addBtn.onclick = () => this.addNewBoard();
    nav.appendChild(addBtn);
}




    updateSettingsVisibility() {
        const settingsIcon = document.getElementById('ffSettingsIcon');
        if(settingsIcon) {
            settingsIcon.style.display = this.currentBoard === 'custom' ? 'block' : 'none';
        }
    }

updateBoardSelect() {
    const select = document.getElementById('ffBoardSelect');
    if(!select) return;

    select.innerHTML = '';
    const data = this.store.get();

    // 空值保护
    if(!data || !data.boards || !Array.isArray(data.boards)) {
        console.warn('[updateBoardSelect] boards数据异常');
        return;
    }

    data.boards.forEach(board => {

            const option = document.createElement('option');
            option.value = board.id;
            option.textContent = `${board.icon} ${board.name}`;
            select.appendChild(option);
        });

        select.value = this.currentBoard;
    }

addNewBoard() {
    const choice = confirm('点击"确定"手动创建点击"取消"让AI自动生成');

    if(choice) {
        // 手动创建
        const name = prompt('输入新板块名称:');
        if(!name) return;

        const icon = prompt('输入板块图标 (emoji):', '📖');
        const desc = prompt('输入板块描述:', '自定义板块');

        const id = 'board_' + Date.now();

        this.store.update(d => {
            d.boards.push({ id, name, icon: icon || '📖', desc: desc || '' });
        });

        this.currentBoard = id;
        this.renderBoardNav();
        this.updateBoardSelect();
    } else {
        // AI生成
        this.autoGenerateBoard();
    }
}

async autoGenerateBoard() {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) {
        alert('请先配置API Key');
        return;
    }

    try {
        const prompt = `请生成一个新的同人文板块要有创意和特色。
返回JSON: {"id": "英文id", "name": "板块名2-4字", "icon": "emoji图标", "desc": "板块描述10字内"}

示例：耽美、百合、无CP向、原神、崩铁、乙女、R18、清水等`;

        const res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
        const board = this.parseSimpleJSON(res);

        if(board && board.name) {
            board.id = board.id || 'board_' + Date.now();
            this.store.update(d => d.boards.push(board));
            this.currentBoard = board.id;
            this.renderBoardNav();
            this.updateBoardSelect();
            alert(`板块"${board.name}"创建成功！`);
        }

    } catch(e) {
        console.error(e);
        alert('生成失败');
    }
}



async batchGenerateBoard() {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) {
        alert('请先在设置中配置 API Key');
        return;
    }

    const list = document.getElementById('ffBoardList');
    list.innerHTML = `
        <div class="ff-empty">
            <i class="fas fa-spinner fa-spin"></i>
            <p>正在生成6篇文章...</p>
        </div>
    `;

    try {
        for(let i = 0; i < 6; i++) {
            await this.generateSinglePost(this.currentBoard, i >= 3);
        }
        this.renderBoardList();
        alert('生成完成！');
    } catch(e) {
        alert('生成失败: ' + e.message);
        this.renderBoardList();
    }
}


    // ========== 搜索相关 ==========
bindSearchEvents() {
    const searchBtn = document.getElementById('ffSearchBtn');
    const searchInput = document.getElementById('ffSearchInput');
    const refreshBtn = document.getElementById('ffRefreshTrending');

    if(searchBtn) {
        searchBtn.onclick = () => {
            console.log('[点击] 搜索按钮');
            this.doSearch();
        };
    }

    if(searchInput) {
        searchInput.onkeypress = (e) => {
            if(e.key === 'Enter') this.doSearch();
        };
    }

    if(refreshBtn) {
        refreshBtn.onclick = () => {
            console.log('[点击] 刷新热搜按钮');
            this.refreshTrending();
        };
    }

    // 搜索页子标签
    document.querySelectorAll('#ffSearchPage .ff-sub-tab').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('#ffSearchPage .ff-sub-tab').forEach(el => el.classList.remove('active'));
            btn.classList.add('active');
            this.currentSearchTab = btn.dataset.tab || 'trending';
            this.renderSearch();
        };
    });
}


    renderSearch() {
        if(this.currentSearchTab === 'trending') {
            this.renderTrending();
        } else {
            this.renderRanking();
        }
    }

    renderTrending() {
        const list = document.getElementById('ffSearchList');
        if(!list) return;

        list.innerHTML = '';
        const data = this.store.get();

        // 从帖子中提取热门标签
        const tagCount = {};
        data.posts.forEach(p => {
            (p.tags || []).forEach(tag => {
                tagCount[tag] = (tagCount[tag] || 0) + 1;
            });
        });

        let trending = Object.entries(tagCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 20)
            .map(([keyword, count], index) => ({
                keyword,
                heat: count * 1000 + Math.floor(Math.random() * 500),
                rank: index + 1
            }));

        if(trending.length === 0) {
            // 默认热搜
            trending = [
                { keyword: '病娇', heat: 9999, rank: 1 },
                { keyword: '黑化', heat: 8888, rank: 2 },
                { keyword: '甜文', heat: 7777, rank: 3 },
                { keyword: 'R18', heat: 6666, rank: 4 },
                { keyword: '日常', heat: 5555, rank: 5 }
            ];
        }

        trending.forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'ff-trending-item';

            let rankClass = '';
            if(index === 0) rankClass = 'top1';
            else if(index === 1) rankClass = 'top2';
            else if(index === 2) rankClass = 'top3';

            div.innerHTML = `
                <div class="ff-trending-rank ${rankClass}">${index + 1}</div>
                <div class="ff-trending-title">${item.keyword}</div>
                <div class="ff-trending-heat">${item.heat} 热度</div>
            `;

            div.onclick = () => {
                document.getElementById('ffSearchInput').value = item.keyword;
                this.doSearch();
            };

            list.appendChild(div);
        });
    }

    renderRanking() {
        const list = document.getElementById('ffSearchList');
        if(!list) return;

        list.innerHTML = '<h3 style="padding:15px;margin:0;">🏆 作者排行榜</h3>';
        const data = this.store.get();

        // 统计作者数据
        const authorStats = {};
        data.posts.forEach(p => {
            if(!authorStats[p.author]) {
                authorStats[p.author] = { name: p.author, posts: 0, likes: 0, views: 0 };
            }
            authorStats[p.author].posts++;
            authorStats[p.author].likes += (p.likes || 0);
            authorStats[p.author].views += (p.views || 0);
        });

        const ranking = Object.values(authorStats)
            .sort((a, b) => b.likes - a.likes)
            .slice(0, 20);

        if(ranking.length === 0) {
            list.innerHTML += '<div class="ff-empty"><p>暂无作者数据</p></div>';
            return;
        }

        ranking.forEach((author, index) => {
            const div = document.createElement('div');
            div.className = 'ff-trending-item';

            let rankClass = '';
            if(index === 0) rankClass = 'top1';
            else if(index === 1) rankClass = 'top2';
            else if(index === 2) rankClass = 'top3';

            div.innerHTML = `
                <div class="ff-trending-rank ${rankClass}">${index + 1}</div>
                <div style="flex:1;">
                    <div style="font-weight:bold;">${author.name}</div>
                    <div style="font-size:12px;color:#999;">${author.posts}篇作品</div>
                </div>
                <div style="text-align:right;">
                    <div style="color:#ff6b81;"><i class="fas fa-heart"></i> ${author.likes}</div>
                    <div style="font-size:12px;color:#999;"><i class="fas fa-eye"></i> ${author.views}</div>
                </div>
            `;

            div.onclick = () => this.openAuthor(author.name);
            list.appendChild(div);
        });
    }

async doSearch() {
    const keyword = document.getElementById('ffSearchInput').value.trim();
    if(!keyword) return;

    const list = document.getElementById('ffSearchList');
    list.innerHTML = `
        <h3 style="padding:15px;margin:0;">搜索: ${keyword}</h3>
        <div class="ff-empty"><i class="fas fa-spinner fa-spin"></i><p>搜索中...</p></div>
    `;

    const data = this.store.get();
    let results = data.posts.filter(p =>
        p.title.includes(keyword) ||
        p.content.includes(keyword) ||
        p.author.includes(keyword) ||
        (p.tags || []).some(t => t.includes(keyword))
    );

    // 如果本地无结果调用API生成
    if(results.length === 0) {
        const apiConfig = window.API?.getConfig();
        if(apiConfig?.chatApiKey) {
            list.innerHTML = `
                <h3 style="padding:15px;margin:0;">搜索: ${keyword}</h3>
                <div class="ff-empty"><i class="fas fa-spinner fa-spin"></i><p>正在生成相关内容...</p></div>
            `;

            try {
                // 生成2-3篇相关文章
                for(let i = 0; i < 2; i++) {
                    await this.generateSearchResult(keyword);
                }

                // 重新获取数据
                const newData = this.store.get();
                results = newData.posts.filter(p =>
                    p.title.includes(keyword) ||
                    p.content.includes(keyword) ||
                    (p.tags || []).some(t => t.includes(keyword))
                );
            } catch(e) {
                console.error('[doSearch] 生成失败:', e);
            }
        }
    }

    // 渲染结果
    list.innerHTML = `<h3 style="padding:15px;margin:0;">搜索: ${keyword} (${results.length}篇)</h3>`;

    if(results.length === 0) {
        list.innerHTML += '<div class="ff-empty"><p>未找到相关内容</p><p style="font-size:12px;color:#999;margin-top:5px;">请尝试其他关键词</p></div>';
        return;
    }

    results.forEach(p => {
        list.appendChild(this.createPostCard(p));
    });
}

async generateSearchResult(keyword) {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) return;

    const qqData = (window.getSharedData('qq_data') || JSON.parse('{}'));
    const user = qqData.user || { name: '用户' };
    const friends = qqData.friends || [];
    const friend = friends.length > 0
        ? friends[Math.floor(Math.random() * friends.length)]
        : { name: 'TA', persona: '神秘的人' };

    // 随机选择板块类型
    const boards = ['reverse', 'fanfic', 'custom'];
    const boardId = boards[Math.floor(Math.random() * boards.length)];

    const prompt = `【搜索关键词生成任务】
用户搜索了: "${keyword}"

请根据这个关键词创作一篇同人文让用户能搜到想要的内容。

角色信息：
- 用户名: ${user.name}
- 相关角色: ${friend.name}（${friend.persona || '神秘角色'}）

【要求】
1. 标题或内容必须包含关键词"${keyword}"或相关主题
2. 标签必须包含"${keyword}"
3. 风格：${boardId === 'reverse' ? '角色日记/随笔' : '同人小说'}
4. 字数800-1500字
5. 要有真实同人文的活人感

【输出格式】纯JSON
{"title":"标题","content":"正文","tags":["${keyword}","标签2"],"authorNote":"作者碎碎念"}`;

    try {
        const res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
        const result = this.parseGeneratedContent(res);

        const authorName = boardId === 'reverse' ? friend.name : this.generateWriterName();

        const postData = {
            id: 'ff_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            type: boardId,
            title: result.title || keyword + '相关',
            content: result.content || res,
            author: authorName,
            authorAvatar: '',
            time: Date.now(),
            comments: [],
            likes: Math.floor(Math.random() * 100),
            views: Math.floor(Math.random() * 500),
            tags: result.tags || [keyword],
            authorNote: result.authorNote || '',
            rewards: []
        };

        this.store.update(d => d.posts.push(postData));

    } catch(e) {
        console.error('[generateSearchResult]', e);
    }
}

    async refreshTrending() {
        const apiConfig = window.API?.getConfig();
        if(!apiConfig?.chatApiKey) {
            this.renderTrending();
            return;
        }

        const refreshBtn = document.getElementById('ffRefreshTrending');
        if(refreshBtn) {
            refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        }

        try {
            const prompt = `生成10个同人文热搜话题风格：二次元/耽美/百合/乙女/原创。
返回JSON数组: [{"keyword": "话题名", "heat": 热度数字}]`;

            const res = await window.API.callAI([{role:'system', content:prompt}], apiConfig);
            const trending = window.Utils?.safeParseJSON(res);

            if(Array.isArray(trending)) {
                this.store.update(d => {
                    d.trending = trending.map((t, i) => ({...t, rank: i + 1}));
                });
            }
        } catch(e) {
            console.error(e);
        }

        if(refreshBtn) {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i>';
        }

        this.renderTrending();
    }
    // ========== 阅读器相关 ==========
    bindReaderEvents() {
        const closeBtn = document.getElementById('closeFfReader');
        if(closeBtn) {
            closeBtn.onclick = () => {
                document.getElementById('ffReaderModal').style.display = 'none';
            };
        }
    }

openReader(post, chapterIndex) {
    // 确保章节结构
    this.store.update(function(d) {
        var p = d.posts.find(function(x) { return x.id === post.id; });
        if(p) {
            if(!p.chapters || p.chapters.length === 0) {
                p.chapters = [{
                    id: 'ch_' + (p.time || Date.now()),
                    title: '第一章',
                    content: p.content || '',
                    authorNote: p.authorNote || '',
                    comments: p.comments || [],
                    time: p.time || Date.now()
                }];
            }
        }
    });

    // 重新获取最新数据
    var freshData = this.store.get();
    post = freshData.posts.find(function(x) { return x.id === post.id; });
    if(!post) return;

    // 确定当前章节索引
    var curChapter = typeof chapterIndex === 'number' ? chapterIndex : 0;
    if(curChapter < 0) curChapter = 0;
    if(curChapter >= post.chapters.length) curChapter = post.chapters.length - 1;
    this._currentChapterIndex = curChapter;

    var chapter = post.chapters[curChapter];

    // 增加浏览量（只在第一次打开时）
    if(typeof chapterIndex === 'undefined') {
        this.store.update(function(d) {
            var p = d.posts.find(function(x) { return x.id === post.id; });
            if(p) p.views = (p.views || 0) + 1;
        });

        // 添加到历史记录
        this.store.update(function(d) {
            d.user.history = d.user.history.filter(function(id) { return id !== post.id; });
            d.user.history.unshift(post.id);
            if(d.user.history.length > 50) d.user.history.pop();
        });
    }

    var modal = document.getElementById('ffReaderModal');
    var contentDiv = document.querySelector('.ff-reader-content');
    contentDiv.innerHTML = '';

    var data = this.store.get();
    var isLiked = data.user.likes.includes(post.id);
    var isCollected = data.user.collections.includes(post.id);

    var avatar = post.authorAvatar || (window.Utils ? window.Utils.generateDefaultAvatar(post.author) : '') || '';
    var app = this;

    // ===== 头部信息 =====
    var header = document.createElement('div');
    header.className = 'ff-reader-header';
    header.innerHTML = '<div class="ff-reader-avatar" style="background-image:url(\'' + avatar + '\')"></div>' +
        '<div class="ff-reader-author-info">' +
            '<div class="ff-reader-author-name">' + post.author + '</div>' +
            '<div class="ff-reader-time">' + new Date(post.time).toLocaleString() + '</div>' +
        '</div>' +
        '<div class="ff-reader-icons">' +
            '<i class="fas fa-trash-alt ff-icon-btn" id="ffDeleteBtn" title="删除" style="color:#ff4757;"></i>' +
             
'<i class="fas fa-download ff-icon-btn" id="ffDownloadTxtBtn" title="导出TXT"></i>'
 +
            '<i class="fas fa-share-alt ff-icon-btn" id="ffShareBtn" title="分享"></i>' +
            '<i class="fas fa-gift ff-icon-btn" id="ffRewardBtn" title="打赏"></i>' +
            '<i class="' + (isCollected ? 'fas' : 'far') + ' fa-bookmark ff-icon-btn ' + (isCollected ? 'active' : '') + '" id="ffCollectBtn" title="收藏"></i>' +
            '<i class="' + (isLiked ? 'fas' : 'far') + ' fa-heart ff-icon-btn ' + (isLiked ? 'active' : '') + '" id="ffLikeBtn" title="点赞"></i>' +
        '</div>';
    contentDiv.appendChild(header);

    // 绑定头部事件
    header.querySelector('.ff-reader-avatar').onclick = function() { app.openAuthor(post.author); };
    header.querySelector('#ffDeleteBtn').onclick = function() {
        if(confirm('确认删除《' + post.title + '》吗？\n作者: ' + post.author + '\n删除后不可恢复')) {
            app.store.update(function(d) {
                d.posts = d.posts.filter(function(x) { return x.id !== post.id; });
                d.user.likes = d.user.likes.filter(function(id) { return id !== post.id; });
                d.user.collections = d.user.collections.filter(function(id) { return id !== post.id; });
                d.user.history = d.user.history.filter(function(id) { return id !== post.id; });
            });
            document.getElementById('ffReaderModal').style.display = 'none';
            app.refreshCurrentPage();
        }
    };
    header.querySelector('#ffShareBtn').onclick = function() { app.shareToFriend(post); };
    
header.querySelector('#ffDownloadTxtBtn').onclick = function() { app.exportPostToTxt(post); };
    header.querySelector('#ffRewardBtn').onclick = function() { app.openReward(post); };
    header.querySelector('#ffCollectBtn').onclick = function() {
        app.store.update(function(d) {
            if(d.user.collections.includes(post.id)) {
                d.user.collections = d.user.collections.filter(function(id) { return id !== post.id; });
            } else {
                d.user.collections.push(post.id);
            }
        });
        app.openReader(app.store.get().posts.find(function(x) { return x.id === post.id; }), curChapter);
    };
    header.querySelector('#ffLikeBtn').onclick = function() {
        app.store.update(function(d) {
            var p = d.posts.find(function(x) { return x.id === post.id; });
            if(d.user.likes.includes(post.id)) {
                d.user.likes = d.user.likes.filter(function(id) { return id !== post.id; });
                if(p) p.likes = Math.max(0, (p.likes || 0) - 1);
            } else {
                d.user.likes.push(post.id);
                if(p) p.likes = (p.likes || 0) + 1;
            }
        });
        app.openReader(app.store.get().posts.find(function(x) { return x.id === post.id; }), curChapter);
    };

    // ===== 文章标题 =====
    var title = document.createElement('div');
    title.className = 'ff-reader-title';
    title.innerText = post.title;
    contentDiv.appendChild(title);

    // ===== 标签 =====
    if(post.tags && post.tags.length > 0) {
        var tagsDiv = document.createElement('div');
        tagsDiv.style.cssText = 'text-align:center;margin-bottom:15px;';
        tagsDiv.innerHTML = post.tags.map(function(t) { return '<span class="ff-tag">' + t + '</span>'; }).join('');
        contentDiv.appendChild(tagsDiv);
    }

    // ===== 目录面板（多章节时显示）=====
    if(post.chapters.length > 1) {
        var tocDiv = document.createElement('div');
        tocDiv.className = 'ff-toc-panel';
        tocDiv.innerHTML = '<div class="ff-toc-header" id="ffTocToggle">' +
                '<i class="fas fa-list-ol"></i> 目录（共' + post.chapters.length + '章）' +
                '<i class="fas fa-chevron-down ff-toc-arrow" id="ffTocArrow"></i>' +
            '</div>' +
            '<div class="ff-toc-list" id="ffTocList" style="display:none;"></div>';
        contentDiv.appendChild(tocDiv);

        var tocList = tocDiv.querySelector('#ffTocList');
        post.chapters.forEach(function(ch, idx) {
            var item = document.createElement('div');
            item.className = 'ff-toc-item' + (idx === curChapter ? ' active' : '');
            item.innerHTML = '<span class="ff-toc-index">' + (idx + 1) + '</span>' +
                '<span class="ff-toc-chapter-title">' + (ch.title || '第' + (idx + 1) + '章') + '</span>' +
                '<span class="ff-toc-word-count">' + (ch.content ? ch.content.length : 0) + '字</span>';
            item.onclick = function() {
                app.openReader(post, idx);
            };
            tocList.appendChild(item);
        });

        tocDiv.querySelector('#ffTocToggle').onclick = function() {
            var list = document.getElementById('ffTocList');
            var arrow = document.getElementById('ffTocArrow');
            if(list.style.display === 'none') {
                list.style.display = 'block';
                arrow.style.transform = 'rotate(180deg)';
            } else {
                list.style.display = 'none';
                arrow.style.transform = 'rotate(0deg)';
            }
        };
    }

    // ===== 章节标题（多章节时显示）=====
    if(post.chapters.length > 1) {
        var chTitle = document.createElement('div');
        chTitle.className = 'ff-chapter-title';
        chTitle.innerText = (chapter.title || '第' + (curChapter + 1) + '章');
        contentDiv.appendChild(chTitle);
    }

    // ===== 正文 =====
    var text = document.createElement('div');
    text.className = 'ff-reader-text';
    text.innerText = chapter.content || '';
    contentDiv.appendChild(text);

    // ===== 当前章节的作者碎碎念 =====
    var chapterNote = chapter.authorNote || '';
    if(chapterNote) {
        var note = document.createElement('div');
        note.className = 'ff-author-note';
        note.innerHTML = '<div class="ff-author-note-header">' +
                '<div class="ff-author-note-avatar" style="background-image:url(\'' + avatar + '\')"></div>' +
                '<div class="ff-author-note-info">' +
                    '<div class="ff-author-note-name">' + post.author + '</div>' +
                    '<div class="ff-author-note-label">作者有话说</div>' +
                '</div>' +
            '</div>' +
            '<div class="ff-author-note-content">' + chapterNote + '</div>';
        contentDiv.appendChild(note);
    }

    // ===== 当前章节的评论区 =====
    this.renderComments(contentDiv, post, curChapter);

    // ===== 章节导航按钮 =====
    var navDiv = document.createElement('div');
    navDiv.className = 'ff-chapter-nav';
    var prevDisabled = curChapter <= 0;
    var nextExists = curChapter < post.chapters.length - 1;
    navDiv.innerHTML = '<button class="action-btn secondary" id="ffPrevChapter" ' + (prevDisabled ? 'disabled style="opacity:0.4;"' : '') + '>' +
            '<i class="fas fa-chevron-left"></i> 上一章' +
        '</button>' +
        '<span class="ff-chapter-indicator">' + (curChapter + 1) + ' / ' + post.chapters.length + '</span>' +
        '<button class="action-btn secondary" id="ffNextChapter" ' + (nextExists ? '' : 'style="display:none;"') + '>' +
            '下一章 <i class="fas fa-chevron-right"></i>' +
        '</button>' +
        '<button class="action-btn" id="ffNextChapterBtn" ' + (!nextExists ? '' : 'style="display:none;"') + '>' +
            '<i class="fas fa-magic"></i> AI生成下一章' +
        '</button>' +
        '<button class="action-btn secondary" id="ffManualChapterBtn" ' + (!nextExists ? '' : 'style="display:none;"') + '>' +
            '<i class="fas fa-pen"></i> 手动写下一章' +
        '</button>';

    contentDiv.appendChild(navDiv);

    if(!prevDisabled) {
        navDiv.querySelector('#ffPrevChapter').onclick = function() {
            app.openReader(post, curChapter - 1);
        };
    }
    if(nextExists) {
        navDiv.querySelector('#ffNextChapter').onclick = function() {
            app.openReader(post, curChapter + 1);
        };
    }
    navDiv.querySelector('#ffNextChapterBtn').onclick = function() {
        app.generateNextChapter(post);
    };
    var manualChBtn = navDiv.querySelector('#ffManualChapterBtn');
    if(manualChBtn) {
        manualChBtn.onclick = function() {
            app.openManualChapterEditor(post);
        };
    }

    // 催更按钮
    var urgeDiv = document.createElement('div');
    urgeDiv.style.cssText = 'text-align:center;padding:10px 0;';
    urgeDiv.innerHTML = '<button class="action-btn secondary" id="ffUrgeBtn" style="width:auto;">催更 🔪</button>';
    contentDiv.appendChild(urgeDiv);
    urgeDiv.querySelector('#ffUrgeBtn').onclick = function() {
        alert('催更成功！作者收到了你的刀片 🔪');
    };

    // 底部安全距离
    var safeArea = document.createElement('div');
    safeArea.style.cssText = 'height:80px;flex-shrink:0;';
    contentDiv.appendChild(safeArea);
    // 关闭可能遮挡阅读器的动态子页面（如"我的作品"列表）
    var dynamicSubPages = document.querySelectorAll('#fanficApp > .sub-page');
    var ffStaticIds = ['ffGeneratorModal', 'ffReaderModal', 'ffSettingsModal', 'ffRewardModal', 'ffPublishModal'];
    dynamicSubPages.forEach(function(page) {
        if(!page.id || ffStaticIds.indexOf(page.id) === -1) {
            page.remove();
        }
    });

    modal.style.display = 'flex';
    modal.style.zIndex = '1001';

}

// [上一行] modal.style.display = 'flex';
// [上一行] modal.style.zIndex = '1001';
// [上一行] }

    exportPostToTxt(post) {
        if (!post) return;

        let txtContent = `《${post.title}》\n作者：${post.author}\n\n`;

        if (post.authorNote) {
            txtContent += `【作者有话说】\n${post.authorNote}\n\n`;
        }

        txtContent += `====================\n\n`;

        if (post.chapters && post.chapters.length > 0) {
            post.chapters.forEach((ch, idx) => {
                txtContent += `【${ch.title || `第${idx + 1}章`}】\n\n`;
                txtContent += `${ch.content || ''}\n\n`;
                if (ch.authorNote) {
                    txtContent += `[作者碎碎念：${ch.authorNote}]\n\n`;
                }
                txtContent += `--------------------\n\n`;
            });
        } else {
            txtContent += `${post.content || ''}\n\n`;
        }

        const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        // 文件名会自动带上书名和作者
        a.download = `《${post.title}》_by_${post.author}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    }

// [下一行] renderComments(container, post, chapterIndex) {


    renderComments(container, post, chapterIndex) {
        var chapter = post.chapters ? post.chapters[chapterIndex] : null;
        var comments = chapter ? (chapter.comments || []) : (post.comments || []);
        var app = this;

        var section = document.createElement('div');
        section.className = 'ff-comment-section';
        section.innerHTML = '<h3>💬 评论 (' + comments.length + ')</h3>';

        if(comments.length > 0) {
            comments.forEach(function(c) {
                var div = document.createElement('div');
                div.className = 'ff-comment-item';
                div.innerHTML = '<div class="ff-comment-user">' + c.user + '</div>' +
                    '<div class="ff-comment-text">' + c.text + '</div>';
                section.appendChild(div);
            });
        } else {
            section.innerHTML += '<div style="color:#999;padding:10px 0;">暂无评论快来抢沙发</div>';
        }

        // 评论输入
        var inputDiv = document.createElement('div');
        inputDiv.className = 'ff-comment-input';
        inputDiv.innerHTML = '<input id="ffCommentInput" placeholder="发表评论...">' +
            '<button class="action-btn" id="ffCommentBtn" style="width:auto;">发送</button>';
        section.appendChild(inputDiv);

        container.appendChild(section);

        // 绑定发送事件
        inputDiv.querySelector('#ffCommentBtn').onclick = function() {
            app.sendComment(post, chapterIndex);
        };
        inputDiv.querySelector('#ffCommentInput').onkeypress = function(e) {
            if(e.key === 'Enter') app.sendComment(post, chapterIndex);
        };
    }


    async sendComment(post, chapterIndex) {
        var input = document.getElementById('ffCommentInput');
        var text = input.value.trim();
        if(!text) return;

        var app = this;

        this.store.update(function(d) {
            var p = d.posts.find(function(x) { return x.id === post.id; });
            if(p && p.chapters && p.chapters[chapterIndex]) {
                if(!p.chapters[chapterIndex].comments) p.chapters[chapterIndex].comments = [];
                p.chapters[chapterIndex].comments.push({ user: d.user.name, text: text });
            }
        });

        input.value = '';

        // AI自动回复
        var apiConfig = window.API ? window.API.getConfig() : null;
        if(apiConfig && apiConfig.chatApiKey) {
            try {
                var chapterTitle = post.chapters[chapterIndex] ? post.chapters[chapterIndex].title : '';
                var prompt = '用户在同人文《' + post.title + '》' + chapterTitle + '下评论: "' + text + '"\n' +
                    '请生成1-2条回复（作者或其他读者）。风格：同人圈氛围/激动/吐槽/分析。\n' +
                    '返回JSON数组: [{"user": "昵称", "text": "回复"}]';

                var res = await window.API.callAI([{role:'system', content:prompt}], apiConfig);
                var replies = window.Utils ? window.Utils.safeParseJSON(res) : null;

                if(Array.isArray(replies)) {
                    app.store.update(function(d) {
                        var p = d.posts.find(function(x) { return x.id === post.id; });
                        if(p && p.chapters && p.chapters[chapterIndex]) {
                            replies.forEach(function(r) {
                                if(!p.chapters[chapterIndex].comments) p.chapters[chapterIndex].comments = [];
                                p.chapters[chapterIndex].comments.push(r);
                            });
                        }
                    });
                }
            } catch(e) {
                console.error(e);
            }
        }

        // 刷新阅读器停留在当前章节
        var freshPost = this.store.get().posts.find(function(x) { return x.id === post.id; });
        if(freshPost) this.openReader(freshPost, chapterIndex);
    }


    async generateNextChapter(post) {
        var apiConfig = window.API ? window.API.getConfig() : null;
        if(!apiConfig || !apiConfig.chatApiKey) {
            alert('请先在设置中配置 API Key');
            return;
        }

        var app = this;

        // 确保章节结构
        this.store.update(function(d) {
            var p = d.posts.find(function(x) { return x.id === post.id; });
            if(p && (!p.chapters || p.chapters.length === 0)) {
                p.chapters = [{
                    id: 'ch_' + (p.time || Date.now()),
                    title: '第一章',
                    content: p.content || '',
                    authorNote: p.authorNote || '',
                    comments: p.comments || [],
                    time: p.time || Date.now()
                }];
            }
        });

        post = this.store.get().posts.find(function(x) { return x.id === post.id; });
        var chapterNum = post.chapters.length + 1;

        var btn = document.getElementById('ffNextChapterBtn');
        if(btn) {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 生成第' + chapterNum + '章中...';
            btn.disabled = true;
        }

        // 收集前文摘要（取最后两章的内容）
        var prevChapters = post.chapters.slice(-2);
        var prevSummary = prevChapters.map(function(ch, i) {
            var idx = post.chapters.length - prevChapters.length + i + 1;
            return '【第' + idx + '章 ' + (ch.title || '') + '】\n' + (ch.content || '').substring(ch.content.length - 300);
        }).join('\n\n');

        try {
            var prompt = '【续写下一章任务】\n' +
                '文章：《' + post.title + '》\n' +
                '作者：' + post.author + '\n' +
                '标签：' + (post.tags || []).join('/') + '\n' +
                '当前章数：' + post.chapters.length + '\n' +
                '需要生成：第' + chapterNum + '章\n\n' +
                '前文内容（最近章节）：\n' + prevSummary + '\n\n' +
                '【要求】\n' +
                '1. 保持风格一致情节连贯推进\n' +
                '2. 字数1000-2000字\n' +
                '3. 必须有环境/心理/动作描写\n' +
                '4. 给新章节取一个小标题\n' +
                '5. 写完后以作者身份写一段"作者有话说"（碎碎念），语气要符合之前的风格\n\n' +
                '前几章作者碎碎念参考：\n' +
                prevChapters.map(function(ch) { return ch.authorNote || ''; }).filter(Boolean).join('\n') + '\n\n' +
                '【输出格式】纯JSON无其他内容\n' +
                '{"title":"章节标题","content":"正文","authorNote":"作者有话说"}';

            var res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
            var result = app.parseGeneratedContent(res);

            // 校验生成内容
            var newContent = result.content || '';
            if(newContent.trim().length < 50) {
                // 内容太短重试一次
                console.warn('[generateNextChapter] 内容太短重试...');
                var res2 = await window.API.callAI([
                    {role:'user', content:prompt},
                    {role:'assistant', content: res},
                    {role:'user', content:'生成的正文太短了请重新生成完整的第' + chapterNum + '章，至少1000字。直接输出JSON。'}
                ], apiConfig);
                result = app.parseGeneratedContent(res2);
                newContent = result.content || '';
            }

            if(newContent.trim().length < 20) {
                alert('生成失败：内容为空请重试');
                return;
            }

            var newChapter = {
                id: 'ch_' + Date.now(),
                title: result.title || '第' + chapterNum + '章',
                content: newContent,
                authorNote: result.authorNote || '',
                comments: [],
                time: Date.now()
            };

            // 保存新章节
            app.store.update(function(d) {
                var p = d.posts.find(function(x) { return x.id === post.id; });
                if(p) {
                    p.chapters.push(newChapter);
                    // 更新 post.content 为所有章节拼接（用于搜索和预览）
                    p.content = p.chapters.map(function(ch) { return ch.content; }).join('\n\n');
                }
            });

            // 异步生成该章评论（不阻塞UI）
            app.generateChapterComments(post.id, post.chapters.length, newChapter, post.title);

            alert('第' + chapterNum + '章生成成功！');

            // 跳转到新章节
            var freshPost = app.store.get().posts.find(function(x) { return x.id === post.id; });
            if(freshPost) app.openReader(freshPost, freshPost.chapters.length - 1);

        } catch(e) {
            console.error('[generateNextChapter] 错误:', e);
            alert('生成失败: ' + e.message);
        } finally {
            if(btn) {
                btn.innerHTML = '<i class="fas fa-magic"></i> 生成下一章';
                btn.disabled = false;
            }
        }
    }

    async generateChapterComments(postId, chapterIndex, chapter, postTitle) {
        var apiConfig = window.API ? window.API.getConfig() : null;
        if(!apiConfig || !apiConfig.chatApiKey) return;

        var app = this;
        var actualIndex = chapterIndex - 1; // 因为新章节已经push进去了

        try {
            var prompt = '【章节更新互动生成 - 增强版】\n' +
                '同人文《' + postTitle + '》刚更新了第' + chapterIndex + '章！请生成热烈的读者互动。\n\n' +
                '章节标题：' + (chapter.title || '') + '\n' +
                '章节摘要：' + (chapter.content || '').substring(0, 300) + '...\n' +
                '作者有话说：' + (chapter.authorNote || '无') + '\n' +
                '字数：约' + (chapter.content || '').length + '字\n\n' +
                '【任务】\n' +
                '1. 生成 10-15 条读者评论（风格多样化）：\n' +
                '   - 发疯尖叫型（3条）\n' +
                '   - 剧情分析型（2条）\n' +
                '   - 催更型（2条）\n' +
                '   - 回应作者碎碎念型（1-2条）\n' +
                '   - 吐槽/共情/玩梗型（2-3条）\n' +
                '   - 评论长短要有明显差异\n\n' +
                '2. 生成 3-8 条打赏记录：\n' +
                '   礼物只能选：🌹鲜花/❤️爱心/🍰蛋糕/🏎️跑车/✈️飞机/🏰城堡\n\n' +
                '【昵称风格】xx推/磕学家xx/今天xx了吗/小xx/xx厨\n\n' +
                '【输出格式】纯JSON\n' +
                '{"comments":[{"user":"昵称","text":"评论"}],"rewards":[{"user":"昵称","gift":"🌹鲜花","message":"好看"}]}';

            var res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
            var result = app.parseSimpleJSON(res);

            // 兼容旧格式（纯评论数组）
            var comments = [];
            var rewards = [];

            if(Array.isArray(result)) {
                // 旧格式：直接返回评论数组
                comments = result;
            } else if(result && typeof result === 'object') {
                comments = result.comments || [];
                rewards = result.rewards || [];
            }

            var commentCount = 0;
            var rewardCount = 0;

            if(comments.length > 0 || rewards.length > 0) {
                app.store.update(function(d) {
                    var p = d.posts.find(function(x) { return x.id === postId; });
                    if(p && p.chapters && p.chapters[actualIndex]) {
                        // 添加评论
                        if(!p.chapters[actualIndex].comments) p.chapters[actualIndex].comments = [];
                        comments.forEach(function(c) {
                            if(c.user && c.text) {
                                p.chapters[actualIndex].comments.push(c);
                                commentCount++;
                            }
                        });

                        // 添加打赏
                        if(!p.rewards) p.rewards = [];
                        rewards.forEach(function(r) {
                            p.rewards.push({
                                user: r.user || '匿名读者',
                                gift: r.gift || '🌹鲜花',
                                message: r.message || '',
                                time: Date.now()
                            });
                            rewardCount++;
                        });

                        // 增加点赞和浏览
                        p.likes = (p.likes || 0) + Math.floor(Math.random() * 30) + 10;
                        p.views = (p.views || 0) + Math.floor(Math.random() * 100) + 50;
                    }

                    // 记录打赏到用户收到记录
                    if(!d.rewardRecords) d.rewardRecords = { received: [], sent: [] };
                    rewards.forEach(function(r) {
                        d.rewardRecords.received.unshift({
                            gift: r.gift || '🌹鲜花',
                            price: 0,
                            user: r.user || '匿名读者',
                            postTitle: postTitle,
                            time: Date.now()
                        });
                    });
                });

                // ===== 涨粉 =====
                var followerGain = Math.floor(Math.random() * 3) + 2; // 2-4个新粉丝
                app.gainFollowers(followerGain);

                // ===== 涨经验 =====
                var expGain = commentCount * 3 + rewardCount * 8 + 30; // 更新章节基础30经验
                app.gainExpAndLevel(expGain);

                // ===== 打赏入账QQ钱包 =====
                var totalIncome = 0;
                if(rewards.length > 0) {
                    totalIncome = await app.rewardToUserWallet(rewards);
                }

                // 通知（不用alert因为这个是异步后台的用console）
                console.log('[generateChapterComments] 第' + chapterIndex + '章互动：' +
                    commentCount + '条评论 ' + rewardCount + '条打赏 ' +
                    followerGain + '新粉 +' + expGain + 'exp' +
                    (totalIncome > 0 ? ' ¥' + totalIncome.toFixed(2) + '入账' : ''));

                // 如果阅读器正在显示刷新评论区
                var readerModal = document.getElementById('ffReaderModal');
                if(readerModal && readerModal.style.display !== 'none') {
                    var freshPost = app.store.get().posts.find(function(x) { return x.id === postId; });
                    if(freshPost) {
                        // 延迟刷新避免冲突
                        setTimeout(function() {
                            app.openReader(freshPost, actualIndex);
                            // 显示更新章节的互动通知
                            var msg = '📢 第' + chapterIndex + '章读者互动已生成！\n\n';
                            msg += '💬 ' + commentCount + ' 条新评论\n';
                            if(rewardCount > 0) msg += '🎁 ' + rewardCount + ' 条打赏\n';
                            if(totalIncome > 0) msg += '💰 收入 ¥' + totalIncome.toFixed(2) + ' 已存入QQ钱包\n';
                            msg += '👥 +' + followerGain + ' 粉丝  ⭐ +' + expGain + ' 经验';
                            alert(msg);
                        }, 500);
                    }
                }
            }
        } catch(e) {
            console.error('[generateChapterComments]', e);
        }
    }


    // ========== 打赏相关 ==========
    bindRewardEvents() {
        const closeBtn = document.getElementById('closeFfReward');
        if(closeBtn) {
            closeBtn.onclick = () => {
                document.getElementById('ffRewardModal').style.display = 'none';
            };
        }

        const confirmBtn = document.getElementById('ffRewardConfirm');
        if(confirmBtn) {
            confirmBtn.onclick = () => this.confirmReward();
        }
    }

// [上一行] openReward(post) {
// [上一行] bindRewardEvents() { ... }
    async openReward(post) {
        this.currentRewardPost = post;
        this.selectedGift = null;

        const modal = document.getElementById('ffRewardModal');
        const content = modal.querySelector('.ff-reward-content');

        // 核心修复：显示加载中防止用户点击空白导致报错
        content.innerHTML = '<div style="padding:50px;text-align:center;"><i class="fas fa-spinner fa-spin"></i> 正在连接钱包...</div>';
        modal.style.display = 'flex';

        // 1. 获取保镖保护下的最新 QQ 数据
        const qqData = await window.getLatestQQData();
        const data = this.store.get();

        const balance = parseFloat(qqData.wallet?.balance || 0);
        const familyCards = qqData.familyCards || [];

        // 2. 生成渲染内容
        let cardOptionsHtml = familyCards.map((card, index) => {
            const remaining = (card.limit - card.used).toFixed(2);
            return `<option value="${index}">${card.fromName}的卡 (剩¥${remaining})</option>`;
        }).join('');

        // 3. 渲染打赏界面
        content.innerHTML = `
            <div class="ff-reward-author">
                <div style="font-size:16px;font-weight:bold;padding:15px;">打赏给 ${post.author}</div>
            </div>
            <div class="ff-gift-section"><h4>🎁 礼物</h4><div class="ff-gift-grid" id="ffGiftGrid"></div></div>
            <div class="ff-gift-section"><h4>🔪 整蛊</h4><div class="ff-gift-grid" id="ffBadGiftGrid"></div></div>

            <div class="ff-pay-section" style="padding:15px; background:#fff; border-radius:12px; margin:10px; border:1px solid #eee;">
                <h4 style="margin-bottom:10px;">💳 支付方式</h4>
                <select id="ffPayMethodSelect" style="width:100%; padding:12px; border:1px solid #eee; border-radius:8px; font-size:14px; background:#f9f9f9;">
                    <option value="balance">💰 我的零钱 (¥${balance.toFixed(2)})</option>
                    ${familyCards.length > 0 ? cardOptionsHtml : '<option disabled>无可用亲属卡</option>'}
                </select>
            </div>

            <div style="text-align:center;padding:20px;">
                <button class="action-btn" id="ffRewardConfirmBtn" style="width:200px;">确认打赏</button>
            </div>
        `;

        // 4. 【报错修复点】在渲染完 HTML 之后再获取这些新生成的 DOM 元素进行绑定
        const goodGrid = document.getElementById('ffGiftGrid');
        const badGrid = document.getElementById('ffBadGiftGrid');
        const confirmBtn = document.getElementById('ffRewardConfirmBtn');

        data.gifts.forEach(gift => {
            const div = document.createElement('div');
            div.className = 'ff-gift-item' + (gift.type === 'bad' ? ' bad' : '');
            div.innerHTML = `<div class="ff-gift-icon">${gift.icon}</div><div class="ff-gift-name">${gift.name}</div><div class="ff-gift-price">¥${gift.price}</div>`;
            div.onclick = () => {
                content.querySelectorAll('.ff-gift-item').forEach(el => el.classList.remove('selected'));
                div.classList.add('selected');
                this.selectedGift = gift;
            };
            if(gift.type === 'bad') badGrid.appendChild(div);
            else goodGrid.appendChild(div);
        });

        // 重新绑定确认打赏按钮避免使用外部 null 的变量
        if(confirmBtn) {
            confirmBtn.onclick = () => this.confirmReward();
        }
    }
// [下一行] async confirmReward() {



// [上一行] confirmReward() {
// [上一行] content.querySelector('#ffRewardConfirm').onclick = () => ... (旧代码已在上面重写)
// [上一行] async openReward(post) { ... }
    async confirmReward() {
        if(!this.selectedGift) return alert('老板先选个礼物吧！');

        const gift = this.selectedGift;
        const post = this.currentRewardPost;
        const payIndexValue = document.getElementById('ffPayMethodSelect').value;

        // 1. 调用保镖：获取最新的 IndexedDB 及同步到各处的 QQ 数据
        const qqData = await window.getLatestQQData();
        let deductionSuccess = false;
        let cardId = null; // 用于记录扣款卡主的ID

        // 2. 判定支付方式并执行扣款
        if(payIndexValue === 'balance') {
            const balance = parseFloat(qqData.wallet?.balance || 0);
            if(balance < gift.price) return alert('老板您的零钱余额不足了！');

            qqData.wallet.balance = (balance - gift.price).toFixed(2);
            qqData.wallet.history.unshift({
                date: new Date().toLocaleString(),
                amount: `-${gift.price}`,
                reason: `同人打赏: ${gift.icon}${gift.name}`
            });
            deductionSuccess = true;
        } else {
            // 亲属卡支付逻辑
            const cardIdx = parseInt(payIndexValue);
            const card = qqData.familyCards[cardIdx];
            const remaining = card.limit - card.used;

            if(remaining < gift.price) return alert('这张亲属卡额度不够了！');

            cardId = card.fromId; // 记录卡主（AI角色）的ID
                        card.used = parseFloat((card.used + gift.price).toFixed(2));
            // 🔴 关键修复：同步扣除 AI 角色的钱包余额防止余额不对账
            const cardOwner = qqData.friends.find(f => f.id === card.fromId);
            if(cardOwner && cardOwner.wallet && cardOwner.wallet.initialized) {
                const currentCharBalance = parseFloat(cardOwner.wallet.balance || 0);
                cardOwner.wallet.balance = (currentCharBalance - gift.price).toFixed(2);

                // 给角色的钱包历史也记一笔防止角色自己“奇怪钱怎么少了”
                if(!cardOwner.wallet.history) cardOwner.wallet.history = [];
                cardOwner.wallet.history.unshift({
                    date: new Date().toLocaleString(),
                    amount: `-${gift.price}`,
                    reason: `亲属卡被支出: 同人打赏 《${post.title}》`
                });
            }
            card.history.unshift({

                date: new Date().toLocaleString(),
                amount: `-${gift.price}`,
                reason: `打赏作品《${post.title}》`
            });



            // 🟢 只在此处插入一张回执卡片不要文字通知
            if(!qqData.messages[cardId]) qqData.messages[cardId] = [];
            qqData.messages[cardId].push({
                id: Date.now(),
                senderId: 'user',
                senderName: qqData.user.name,
                content: `打赏了同人作品《${post.title}》\n礼物: ${gift.icon}${gift.name}`,
                type: 'system_receipt', // QQ 里的黑白小卡片类型
                subType: 'familycard_pay', // 对应卡片图标和样式
                data: gift.price.toFixed(2),
                timestamp: Date.now(),
                status: 'normal'
            });

            deductionSuccess = true;
        }

        if(deductionSuccess) {
            // 3. 【核心同步】保存所有修改到 IndexedDB 和 localStorage 影子
            await window.saveLatestQQData(qqData);

            // 4. 更新同人墙本地记录
            this.store.update(d => {
                if(!d.rewardRecords) d.rewardRecords = { received: [], sent: [] };
                d.rewardRecords.sent.unshift({
                    gift: gift.icon + gift.name,
                    price: gift.price,
                    user: post.author,
                    postTitle: post.title,
                    time: Date.now()
                });
            });

            // 🔴 关键修复点：移除之前的 window.System.showNotification 弹窗调用
            // 提示：老板这里的 alert 是网页里的提示如果不想要可以删掉，
            // 删掉后就不会有任何弹窗直接关掉打赏页。
            alert(`✅ 打赏成功！`);

            this.triggerAuthorReaction(post, gift);
            document.getElementById('ffRewardModal').style.display = 'none';
        }
    }
// [下一行] async triggerAuthorReaction(post, gift) {

// [下一行] async triggerAuthorReaction(post, gift) {


// [下一行] async triggerAuthorReaction(post, gift) {


async triggerAuthorReaction(post, gift) {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) return;

    try {
        // 根据礼物类型和作者文风推断反应
        const isGoodGift = gift.type !== 'bad';
        const giftValue = gift.price >= 50 ? '豪华' : gift.price >= 10 ? '中等' : '普通';

        // 从作者的文章内容推断作者性格
        const authorStyle = this.inferAuthorStyle(post);

        const prompt = `【作者反应生成】
场景：同人作者「${post.author}」收到了读者的打赏

礼物：${gift.icon} ${gift.name}（${isGoodGift ? '好礼物' : '整蛊道具'}，价值${giftValue}）
作者风格：${authorStyle}
作者的碎碎念参考：${post.authorNote || '无'}

【要求】
生成作者收到打赏后会在下一章更新中说的话（作者有话说部分）

反应要符合作者风格：
- 如果是刀子手收到刀片可能会得意/承认
- 如果是甜文太太收到礼物会感谢撒娇
- 如果是高冷作者可能只是简短感谢
- 如果是沙雕作者可能会玩梗

长度：1-3句话
输出：纯文本不要JSON`;

        const reaction = await window.API.callAI([{role:'user', content:prompt}], apiConfig);

        if(reaction && reaction.trim()) {
            this.store.update(d => {
                const p = d.posts.find(x => x.id === post.id);
                if(p) {
                    // 添加到碎碎念而不是替换
                    const timestamp = new Date().toLocaleString();
                    const newNote = `\n\n【${timestamp} 收到 ${gift.icon}${gift.name}】\n${reaction.trim()}`;
                    p.authorNote = (p.authorNote || '') + newNote;
                }
            });
        }

    } catch(e) {
        console.error('[triggerAuthorReaction]', e);
    }
}

// 推断作者风格（辅助函数）
inferAuthorStyle(post) {
    const content = post.content || '';
    const note = post.authorNote || '';
    const tags = (post.tags || []).join(' ');

    let style = [];

    // 根据标签判断
    if(tags.includes('刀') || tags.includes('虐') || tags.includes('BE')) {
        style.push('刀子手');
    }
    if(tags.includes('甜') || tags.includes('HE') || tags.includes('治愈')) {
        style.push('甜饼写手');
    }
    if(tags.includes('日常') || tags.includes('温馨')) {
        style.push('日常流');
    }
    if(tags.includes('R18') || tags.includes('肉')) {
        style.push('开车老司机');
    }

    // 根据碎碎念判断
    if(note.includes('哈哈') || note.includes('笑死') || note.includes('2333')) {
        style.push('沙雕博主');
    }
    if(note.includes('求') || note.includes('呜呜')) {
        style.push('撒娇型');
    }

    // 根据内容长度判断
    if(content.length > 3000) {
        style.push('长文太太');
    }

    return style.length > 0 ? style.join('/') : '普通写手';
}




    // ========== 作者页面 ==========
openAuthor(authorName) {
    const data = this.store.get();

    // 如果点击的是用户自己的头像跳转到"我的"页面
    if(authorName === data.user.name) {
        // 关闭所有动态创建的子页面（如"我的作品"列表）
        var dynamicPages = document.querySelectorAll('#fanficApp > .sub-page');
        var staticIds = ['ffGeneratorModal', 'ffReaderModal', 'ffSettingsModal', 'ffRewardModal', 'ffPublishModal'];
        dynamicPages.forEach(function(page) {
            if(!page.id || staticIds.indexOf(page.id) === -1) {
                page.remove();
            }
        });

        // 切换到"我的"标签页
        document.querySelectorAll('.ff-nav-item').forEach(function(el) {
            el.classList.remove('active');
        });
        var meNav = document.querySelector('.ff-nav-item[data-tab="me"]');
        if(meNav) meNav.classList.add('active');
        this.currentTab = 'me';
        this.switchPage('me');
        return;
    }

    let author = data.authors.find(a => a.name === authorName);


    // 生成作者信息
    if(!author) {
        author = {
            name: authorName,
            avatar: '',
            bio: this.generateAuthorBio(),
            followers: Math.floor(Math.random() * 5000) + 100,
            following: Math.floor(Math.random() * 200) + 10,
            level: Math.floor(Math.random() * 20) + 1,
            followedBoards: this.getRandomBoards()
        };
        this.store.update(d => d.authors.push(author));
    }

    const authorPosts = data.posts.filter(p => p.author === authorName);
    const totalLikes = authorPosts.reduce((sum, p) => sum + (p.likes || 0), 0);
    const totalViews = authorPosts.reduce((sum, p) => sum + (p.views || 0), 0);
    const isFollowing = data.user.following.includes(authorName);

    const modal = document.createElement('div');
    modal.className = 'sub-page';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="sub-header">
            <button class="back-btn"><i class="fas fa-chevron-left"></i></button>
            <span class="sub-title">${authorName}</span>
            <button class="share-btn" style="margin-left:auto;background:none;border:none;font-size:18px;cursor:pointer;">
                <i class="fas fa-share-alt"></i>
            </button>
        </div>
        <div class="sub-content" style="padding:0;">
            <div class="ff-me-header">
                <div class="ff-me-avatar" id="authorAvatar"></div>
                <div class="ff-me-name">${author.name}</div>
                <div class="ff-me-bio">${author.bio}</div>
                <div style="margin-top:10px;">
                    <span style="background:#f0f0f0;padding:3px 10px;border-radius:10px;font-size:12px;">
                        Lv.${author.level || 1}
                    </span>
                </div>
                <div class="ff-me-stats">
                    <div class="ff-stat-item" data-action="followers">
                        <div class="ff-stat-num">${author.followers}</div>
                        <div class="ff-stat-label">粉丝</div>
                    </div>
                    <div class="ff-stat-item" data-action="following">
                        <div class="ff-stat-num">${author.following}</div>
                        <div class="ff-stat-label">关注</div>
                    </div>
                    <div class="ff-stat-item">
                        <div class="ff-stat-num">${authorPosts.length}</div>
                        <div class="ff-stat-label">作品</div>
                    </div>
                    <div class="ff-stat-item">
                        <div class="ff-stat-num">${totalLikes}</div>
                        <div class="ff-stat-label">获赞</div>
                    </div>
                </div>
                <button class="action-btn ${isFollowing ? 'secondary' : ''}" id="followBtn" style="margin-top:15px;width:120px;">
                    ${isFollowing ? '✓ 已关注' : '+ 关注'}
                </button>
            </div>

            <div style="padding:0 15px;">
                <h4 style="margin:15px 0 10px;">📌 关注的板块</h4>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    ${(author.followedBoards || []).map(b => `<span class="ff-tag">${b}</span>`).join('')}
                </div>
            </div>

            <div style="padding:15px;">
                <h3 style="margin-bottom:15px;">📚 TA的作品</h3>
                <div id="authorWorks"></div>
            </div>
        </div>
    `;

    document.getElementById('fanficApp').appendChild(modal);

    modal.querySelector('.back-btn').onclick = () => modal.remove();

    // 分享按钮
    modal.querySelector('.share-btn').onclick = () => {
        if(authorPosts.length > 0) {
            const randomPost = authorPosts[Math.floor(Math.random() * authorPosts.length)];
            this.shareToFriend(randomPost);
        } else {
            alert('该作者暂无作品可分享');
        }
    };

    // 头像
    let avatar = author.avatar || window.Utils?.generateDefaultAvatar(author.name) || '';
    if(avatar.startsWith('img_')) {
        window.db?.getImage(avatar).then(url => {
            modal.querySelector('#authorAvatar').style.backgroundImage = `url('${url}')`;
        });
    } else {
        modal.querySelector('#authorAvatar').style.backgroundImage = `url('${avatar}')`;
    }

    // 作品列表
    const worksDiv = modal.querySelector('#authorWorks');
    if(authorPosts.length === 0) {
        worksDiv.innerHTML = '<div class="ff-empty"><p>暂无作品</p></div>';
    } else {
        authorPosts.forEach(p => worksDiv.appendChild(this.createPostCard(p)));
    }

    // 关注/粉丝列表点击
    modal.querySelectorAll('.ff-stat-item[data-action]').forEach(item => {
        item.style.cursor = 'pointer';
        item.onclick = () => this.openAuthorList(authorName, item.dataset.action, modal);
    });

    // 关注按钮
    modal.querySelector('#followBtn').onclick = () => {
        this.store.update(d => {
            if(d.user.following.includes(authorName)) {
                d.user.following = d.user.following.filter(n => n !== authorName);
            } else {
                d.user.following.push(authorName);
                // 作者也会收获一个粉丝
                const a = d.authors.find(x => x.name === authorName);
                if(a) a.followers = (a.followers || 0) + 1;
            }
        });
        modal.remove();
        this.openAuthor(authorName);
    };
}
// [上一行] shareToFriend(post) {
// [上一行] async shareToFriend(post) {
    async shareToFriend(post) {
        // 核心修复：调用全局保镖函数获取最新 QQ 数据
        const qqData = await window.getLatestQQData();
        const friends = qqData.friends || [];

        if(friends.length === 0) {
            alert('暂无好友可分享');
            return;
        }

        const modal = document.createElement('div');
        modal.className = 'sub-page';
        modal.style.cssText = 'display:flex;z-index:1002;';
        modal.innerHTML = `
            <div class="sub-header">
                <button class="back-btn"><i class="fas fa-chevron-left"></i></button>
                <span class="sub-title">分享给好友</span>
            </div>
            <div class="sub-content" style="padding:15px;">
                <div style="padding:15px;background:#fff;border-radius:10px;margin-bottom:15px;">
                    <div style="font-weight:bold;">${post.title}</div>
                    <div style="font-size:12px;color:#999;margin-top:5px;">作者: ${post.author}</div>
                </div>
                <h4 style="margin-bottom:10px;">选择好友</h4>
                <div id="friendListForShare"></div>
            </div>
        `;

        document.getElementById('fanficApp').appendChild(modal);
        modal.querySelector('.back-btn').onclick = () => modal.remove();

        const listDiv = modal.querySelector('#friendListForShare');

        // 渲染好友列表并处理头像
        for (const f of friends) {
            const div = document.createElement('div');
            div.style.cssText = 'display:flex;align-items:center;padding:12px;background:#fff;margin-bottom:8px;border-radius:10px;cursor:pointer;';

            // 核心修复：异步加载 IndexedDB 中的头像
            let avatarUrl = f.avatar || '';
            if (avatarUrl.startsWith('img_')) {
                const blob = await window.db.getImage(avatarUrl);
                if (blob) avatarUrl = blob;
            } else if (!avatarUrl) {
                avatarUrl = window.Utils.generateDefaultAvatar(f.name);
            }

            div.innerHTML = `
                <div class="share-avatar" style="width:40px;height:40px;border-radius:50%;background:#f0f0f0;margin-right:12px;background-size:cover;background-image:url('${avatarUrl}')"></div>
                <div style="flex:1;font-weight:bold;">${f.name}</div>
                <button class="action-btn" style="width:auto;padding:5px 15px;">分享</button>
            `;
            div.querySelector('button').onclick = async () => {
                await this.doShare(post, f);
                modal.remove();
            };
            listDiv.appendChild(div);
        }
    }
// [下一行] async doShare(post, friend) {


    async doShare(post, friend) {
        // 🟢 接入保镖函数获取最新数据
        const qqData = await window.getLatestQQData();

        if(!qqData.messages) qqData.messages = {};
        if(!qqData.messages[friend.id]) qqData.messages[friend.id] = [];

        qqData.messages[friend.id].push({
            id: Date.now(),
            senderId: 'user',
            senderName: qqData.user?.name || '我',
            content: `[分享同人] ${post.title}\n作者: ${post.author}\n${post.content.substring(0, 100)}...`,
            type: 'share',
            shareData: { postId: post.id, postTitle: post.title },
            timestamp: Date.now()
        });

        // 🟢 保存回保镖函数
        await window.saveLatestQQData(qqData);

        this.store.update(d => {
            if(!d.shares) d.shares = { sent: [], received: [] };
            d.shares.sent.unshift({
                postId: post.id,
                postTitle: post.title,
                friend: friend.name,
                friendId: friend.id,
                time: Date.now()
            });
        });

        alert(`已分享给 ${friend.name}`);
        await this.triggerFriendReply(post, friend);
    }
// [下一行] async triggerFriendReply(post, friend) {




async triggerFriendReply(post, friend) {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) return;

    try {
        const prompt = `${friend.name}（人设: ${friend.persona || '普通人'}）收到了一篇同人分享:
《${post.title}》- ${post.content.substring(0, 200)}...

请生成${friend.name}的回复（1-2句话符合人设，可以是感兴趣/吐槽/害羞/无语等反应）。
返回纯文本。`;

        const reply = await window.API.callAI([{role:'user', content:prompt}], apiConfig);

        const qqData = (window.getSharedData('qq_data') || JSON.parse('{}'));
        if(!qqData.messages[friend.id]) qqData.messages[friend.id] = [];

        qqData.messages[friend.id].push({
            id: Date.now(),
            senderId: friend.id,
            senderName: friend.name,
            content: reply.trim(),
            type: 'text',
            timestamp: Date.now() + 2000
        });

        window.setSharedData('qq_data', qqData);

        if(Notification.permission === 'granted') {
            setTimeout(() => {
                new Notification(friend.name, { body: reply.trim().substring(0, 50) });
            }, 2000);
        }

    } catch(e) {
        console.error(e);
    }
}

// [上一行] async characterShareToUser(friend) { ... } (注：此方法已改为 getTopFanficsForContext)

    getTopFanficsForContext() {
        const data = this.store.get();
        // 筛选出高质量文章
        const hotPosts = data.posts
            .sort((a, b) => (b.likes || 0) - (a.likes || 0))
            .slice(0, 5)
            .map(p => `ID:${p.id} | 《${p.title}》(作者:${p.author}): ${p.content.substring(0, 40)}...`);

        return hotPosts.length > 0 ? hotPosts.join('\n') : "暂无热门文章";
    }





generateAuthorBio() {
    const bios = [
        '佛系更新选手催更无效',
        '刀子手一枚慎入',
        '甜饼爱好者不吃刀',
        '日更选手（不是）',
        '摸鱼冠军偶尔产粮',
        '沙雕博主正经写文',
        '剧情党拒绝OOC',
        '混圈多年啥都磕',
        '社恐写手评论都会回',
        '杂食选手什么都吃'
    ];
    return bios[Math.floor(Math.random() * bios.length)];
}

getRandomBoards() {
    const allBoards = ['反向', '同人', '甜文', '虐文', '日常', '原创', 'R18', '清水'];
    const count = Math.floor(Math.random() * 4) + 1;
    const result = [];
    for(let i = 0; i < count; i++) {
        const board = allBoards[Math.floor(Math.random() * allBoards.length)];
        if(!result.includes(board)) result.push(board);
    }
    return result;
}

async openAuthorList(authorName, type, parentModal) {
    const apiConfig = window.API?.getConfig();

    const listModal = document.createElement('div');
    listModal.className = 'sub-page';
    listModal.style.cssText = 'display:flex;z-index:1001;';
    listModal.innerHTML = `
        <div class="sub-header">
            <button class="back-btn"><i class="fas fa-chevron-left"></i></button>
            <span class="sub-title">${authorName}的${type === 'followers' ? '粉丝' : '关注'}</span>
        </div>
        <div class="sub-content" style="padding:15px;" id="authorListContent">
            <div class="ff-empty"><i class="fas fa-spinner fa-spin"></i><p>加载中...</p></div>
        </div>
    `;

    document.getElementById('fanficApp').appendChild(listModal);
    listModal.querySelector('.back-btn').onclick = () => listModal.remove();

    const content = listModal.querySelector('#authorListContent');

    // 生成5个虚拟用户
    if(apiConfig?.chatApiKey) {
        try {
            const prompt = `生成5个同人圈用户的昵称和简介格式:
[{"name":"昵称","bio":"一句话简介"}]
要求：昵称有同人圈特色简介简短有趣`;

            const res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
            const users = this.parseSimpleJSON(res);

            if(Array.isArray(users) && users.length > 0) {
                content.innerHTML = '';
                users.forEach(u => {
                    const div = document.createElement('div');
                    div.style.cssText = 'display:flex;align-items:center;padding:15px;background:#fff;margin-bottom:10px;border-radius:10px;cursor:pointer;';
                    div.innerHTML = `
                        <div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#ff6b81,#ff9f43);margin-right:12px;"></div>
                        <div style="flex:1;">
                            <div style="font-weight:bold;">${u.name}</div>
                            <div style="font-size:12px;color:#999;">${u.bio}</div>
                        </div>
                        <i class="fas fa-chevron-right" style="color:#ccc;"></i>
                    `;
                    div.onclick = () => {
                        listModal.remove();
                        this.openAuthor(u.name);
                    };
                    content.appendChild(div);
                });
                return;
            }
        } catch(e) {
            console.error(e);
        }
    }

    // 默认生成
    content.innerHTML = '';
    const defaultNames = ['小甜饼', '刀子嘴', '日更怪', '摸鱼王', '杂食党'];
    defaultNames.forEach(name => {
        const div = document.createElement('div');
        div.style.cssText = 'display:flex;align-items:center;padding:15px;background:#fff;margin-bottom:10px;border-radius:10px;cursor:pointer;';
        div.innerHTML = `
            <div style="width:40px;height:40px;border-radius:50%;background:#f0f0f0;margin-right:12px;"></div>
            <div style="flex:1;font-weight:bold;">${name}</div>
            <i class="fas fa-chevron-right" style="color:#ccc;"></i>
        `;
        div.onclick = () => {
            listModal.remove();
            this.openAuthor(name);
        };
        content.appendChild(div);
    });
}


    // ========== 我的页面 ==========
renderMe() {
    const container = document.getElementById('ffMePage');
    if(!container) return;

    const data = this.store.get();
    if(!data || !data.user) return;

    const user = data.user;

    // 确保页面可滚动
    container.style.overflowY = 'auto';
    container.style.WebkitOverflowScrolling = 'touch';
    container.style.paddingBottom = '80px';


    // 计算热度
    const myPosts = data.posts.filter(p => p.author === user.name);
    const totalHeat = myPosts.reduce((sum, p) => sum + (p.likes || 0) * 2 + (p.views || 0), 0);

    container.innerHTML = `
        <div class="ff-me-header">
            <div class="ff-me-avatar" id="myAvatar"></div>
            <div class="ff-me-name">${user.name || '用户'}</div>
            <div class="ff-me-bio">${user.bio || '这个人很懒什么都没写'}</div>
            <div style="margin-top:8px;">
                <span style="background:#f0f0f0;padding:3px 10px;border-radius:10px;font-size:12px;">
                    Lv.${user.level || 1}
                </span>
            </div>
            <button class="action-btn secondary" id="editMeBtn" style="width:auto;padding:5px 15px;font-size:12px;margin-top:12px;">
                <i class="fas fa-edit"></i> 编辑资料
            </button>
            <div class="ff-me-stats">
                <div class="ff-stat-item" data-action="following">
                    <div class="ff-stat-num">${(user.following || []).length}</div>
                    <div class="ff-stat-label">关注</div>
                </div>
                <div class="ff-stat-item" data-action="followers">
                    <div class="ff-stat-num">${(user.followers || []).length}</div>
                    <div class="ff-stat-label">粉丝</div>
                </div>
                <div class="ff-stat-item" data-action="works">
                    <div class="ff-stat-num">${myPosts.length}</div>
                    <div class="ff-stat-label">作品</div>
                </div>
                <div class="ff-stat-item">
                    <div class="ff-stat-num">${totalHeat}</div>
                    <div class="ff-stat-label">热度</div>
                </div>
            </div>
        </div>

        <div class="ff-me-menu">
            <div class="ff-me-menu-item" data-action="likes">
                <i class="fas fa-heart"></i><span>我的点赞</span>
            </div>
            <div class="ff-me-menu-item" data-action="collections">
                <i class="fas fa-bookmark"></i><span>我的收藏</span>
            </div>
            <div class="ff-me-menu-item" data-action="history">
                <i class="fas fa-history"></i><span>浏览历史</span>
            </div>
            <div class="ff-me-menu-item" data-action="rewards">
                <i class="fas fa-gift"></i><span>打赏记录</span>
            </div>
            <div class="ff-me-menu-item" data-action="shares">
                <i class="fas fa-share-alt"></i><span>分享记录</span>
            </div>
            <div class="ff-me-menu-item" data-action="publish">
                <i class="fas fa-pen"></i><span>发布同人</span>
            </div>
        </div>
    `;

    // 头像（支持点击更换）
    const avatarEl = document.getElementById('myAvatar');
    let avatar = user.avatar;

    if(avatar && avatar.startsWith('img_')) {
        window.db?.getImage(avatar).then(url => {
            avatarEl.style.backgroundImage = `url('${url}')`;
        });
    } else if(avatar) {
        avatarEl.style.backgroundImage = `url('${avatar}')`;
    }

    // 添加更换头像提示
    avatarEl.style.cursor = 'pointer';
    avatarEl.title = '点击更换头像';

    // 点击更换头像
    avatarEl.onclick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if(!file) return;

            // 压缩并转base64
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = new Image();
                img.onload = () => {
                    // 压缩到200x200
                    const canvas = document.createElement('canvas');
                    const size = 200;
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');

                    // 居中裁剪
                    const minSide = Math.min(img.width, img.height);
                    const sx = (img.width - minSide) / 2;
                    const sy = (img.height - minSide) / 2;
                    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

                    const base64 = canvas.toDataURL('image/jpeg', 0.8);

                    // 保存头像
                    this.store.update(d => {
                        d.user.avatar = base64;
                    });

                    // 更新显示
                    avatarEl.style.backgroundImage = `url('${base64}')`;
                    alert('头像更换成功！');
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        };
        input.click();
    };


    // 编辑资料
    document.getElementById('editMeBtn').onclick = () => this.editProfile();

    // 统计项点击
    container.querySelectorAll('.ff-stat-item[data-action]').forEach(item => {
        item.style.cursor = 'pointer';
        item.onclick = () => this.openMeSubPage(item.dataset.action);
    });

    // 菜单点击
    container.querySelectorAll('.ff-me-menu-item').forEach(item => {
        item.onclick = () => {
            const action = item.dataset.action;
            if(action === 'publish') {
                this.openPublish();
            } else {
                this.openMeSubPage(action);
            }
        };
    });
}

editProfile() {
    const data = this.store.get();
    const name = prompt('昵称:', data.user.name);
    if(name !== null) {
        const bio = prompt('简介:', data.user.bio);
        this.store.update(d => {
            d.user.name = name || d.user.name;
            d.user.bio = bio !== null ? bio : d.user.bio;
        });
        this.renderMe();
    }
}

openMeSubPage(action) {
    const data = this.store.get();
    let title = '';
    let content = '';

    const modal = document.createElement('div');
    modal.className = 'sub-page';
    modal.style.display = 'flex';

    switch(action) {
        case 'likes':
            title = '我的点赞';
            break;
        case 'collections':
            title = '我的收藏';
            break;
        case 'following':
            title = '我的关注';
            break;
        case 'followers':
            title = '我的粉丝';
            break;
        case 'works':
            title = '我的作品';
            break;
        case 'history':
            title = '浏览历史';
            break;
        case 'rewards':
            title = '打赏记录';
            break;
        case 'shares':
            title = '分享记录';
            break;
    }

    modal.innerHTML = `
        <div class="sub-header">
            <button class="back-btn"><i class="fas fa-chevron-left"></i></button>
            <span class="sub-title">${title}</span>
        </div>
        <div class="sub-content" style="padding:15px;" id="meSubList"></div>
    `;

    document.getElementById('fanficApp').appendChild(modal);
    modal.querySelector('.back-btn').onclick = () => modal.remove();

    const listDiv = modal.querySelector('#meSubList');

    switch(action) {
        case 'likes':
        case 'collections':
        case 'history': {
            const ids = action === 'likes' ? data.user.likes :
                       action === 'collections' ? data.user.collections :
                       data.user.history;
            const items = (ids || []).map(id => data.posts.find(p => p.id === id)).filter(Boolean);

            if(items.length === 0) {
                listDiv.innerHTML = '<div class="ff-empty"><p>暂无内容</p></div>';
            } else {
                items.forEach(p => listDiv.appendChild(this.createPostCard(p)));
            }
            break;
        }

        case 'following':
        case 'followers': {
            const list = action === 'following' ? (data.user.following || []) : (data.user.followers || []);

            if(list.length === 0) {
                listDiv.innerHTML = `<div class="ff-empty"><p>暂无${action === 'following' ? '关注' : '粉丝'}</p></div>`;
            } else {
                list.slice(0, 20).forEach(name => {
                    const div = document.createElement('div');
                    div.className = 'ff-author-item';
                    div.style.cssText = 'display:flex;align-items:center;padding:15px;background:#fff;margin-bottom:10px;border-radius:10px;cursor:pointer;';
                    div.innerHTML = `
                        <div style="width:40px;height:40px;border-radius:50%;background:#f0f0f0;margin-right:12px;"></div>
                        <div style="flex:1;font-weight:bold;">${name}</div>
                        <i class="fas fa-chevron-right" style="color:#ccc;"></i>
                    `;
                    div.onclick = () => {
                        modal.remove();
                        this.openAuthor(name);
                    };
                    listDiv.appendChild(div);
                });
            }
            break;
        }

        case 'works': {
            const myPosts = data.posts.filter(p => p.author === data.user.name);
            if(myPosts.length === 0) {
                listDiv.innerHTML = '<div class="ff-empty"><p>暂无作品</p><p style="font-size:12px;margin-top:5px;">去发布你的第一篇同人吧！</p></div>';
            } else {
                myPosts.forEach(p => listDiv.appendChild(this.createPostCard(p)));
            }
            break;
        }

        case 'rewards': {
            const records = data.rewardRecords || { received: [], sent: [] };
            listDiv.innerHTML = `
                <div style="display:flex;gap:10px;margin-bottom:15px;">
                    <button class="action-btn" id="rewardReceivedBtn">收到的</button>
                    <button class="action-btn secondary" id="rewardSentBtn">送出的</button>
                </div>
                <div id="rewardListContent"></div>
            `;

            const renderRewards = (type) => {
                const content = document.getElementById('rewardListContent');
                const list = type === 'received' ? records.received : records.sent;

                if(list.length === 0) {
                    content.innerHTML = `<div class="ff-empty"><p>暂无${type === 'received' ? '收到的' : '送出的'}打赏</p></div>`;
                } else {
                    content.innerHTML = list.map(r => `
                        <div style="padding:12px;background:#fff;border-radius:10px;margin-bottom:10px;">
                            <div style="display:flex;justify-content:space-between;align-items:center;">
                                <span>${r.gift} ${type === 'received' ? '来自' : '送给'} ${r.user}</span>
                                <span style="color:#999;font-size:12px;">¥${r.price}</span>
                            </div>
                            <div style="font-size:12px;color:#999;margin-top:5px;">${r.postTitle}</div>
                            <div style="font-size:11px;color:#ccc;margin-top:3px;">${new Date(r.time).toLocaleString()}</div>
                        </div>
                    `).join('');
                }
            };

            renderRewards('received');

            listDiv.querySelector('#rewardReceivedBtn').onclick = () => {
                listDiv.querySelector('#rewardReceivedBtn').classList.remove('secondary');
                listDiv.querySelector('#rewardSentBtn').classList.add('secondary');
                renderRewards('received');
            };
            listDiv.querySelector('#rewardSentBtn').onclick = () => {
                listDiv.querySelector('#rewardSentBtn').classList.remove('secondary');
                listDiv.querySelector('#rewardReceivedBtn').classList.add('secondary');
                renderRewards('sent');
            };
            break;
        }

        case 'shares': {
            const shares = data.shares || { sent: [], received: [] };
            listDiv.innerHTML = `
                <div style="display:flex;gap:10px;margin-bottom:15px;">
                    <button class="action-btn" id="shareReceivedBtn">收到的</button>
                    <button class="action-btn secondary" id="shareSentBtn">分享的</button>
                </div>
                <div id="shareListContent"></div>
            `;

            const renderShares = (type) => {
                const content = document.getElementById('shareListContent');
                const list = type === 'received' ? shares.received : shares.sent;

                if(list.length === 0) {
                    content.innerHTML = `<div class="ff-empty"><p>暂无${type === 'received' ? '收到的' : '分享的'}记录</p></div>`;
                } else {
                    content.innerHTML = list.map(s => `
                        <div style="padding:12px;background:#fff;border-radius:10px;margin-bottom:10px;cursor:pointer;"
                             onclick="window.FanficApp.openReaderById('${s.postId}')">
                            <div style="font-weight:bold;">${s.postTitle}</div>
                            <div style="font-size:12px;color:#999;margin-top:5px;">
                                ${type === 'received' ? '来自' : '分享给'} ${s.friend}
                            </div>
                            <div style="font-size:11px;color:#ccc;margin-top:3px;">${new Date(s.time).toLocaleString()}</div>
                        </div>
                    `).join('');
                }
            };

            renderShares('received');

            listDiv.querySelector('#shareReceivedBtn').onclick = () => {
                listDiv.querySelector('#shareReceivedBtn').classList.remove('secondary');
                listDiv.querySelector('#shareSentBtn').classList.add('secondary');
                renderShares('received');
            };
            listDiv.querySelector('#shareSentBtn').onclick = () => {
                listDiv.querySelector('#shareSentBtn').classList.remove('secondary');
                listDiv.querySelector('#shareReceivedBtn').classList.add('secondary');
                renderShares('sent');
            };
            break;
        }
    }
}

openReaderById(postId) {
    const data = this.store.get();
    const post = data.posts.find(p => p.id === postId);
    if(post) this.openReader(post);
}


    // ========== 生成器相关 ==========
    bindGeneratorEvents() {
        const closeBtn = document.getElementById('closeFfGenerator');
        if(closeBtn) {
            closeBtn.onclick = () => {
                document.getElementById('ffGeneratorModal').style.display = 'none';
            };
        }

        const genBtn = document.getElementById('doFfGenerate');
        if(genBtn) {
            genBtn.onclick = () => this.generatePost();
        }
    }

openGenerator() {
    const app = this;
    const data = this.store.get();

    // 移除可能残留的旧生成器动态页面
    const oldModal = document.getElementById('ffGeneratorDynamic');
    if (oldModal) oldModal.remove();

    // 构建板块选项
    let boardOptions = '';
    if (data && data.boards) {
        data.boards.forEach(function(board) {
            boardOptions += '<option value="' + board.id + '"' + (board.id === app.currentBoard ? ' selected' : '') + '>' + board.icon + ' ' + board.name + '</option>';
        });
    }

    // 动态创建生成器子页面
    const modal = document.createElement('div');
    modal.id = 'ffGeneratorDynamic';
    modal.className = 'sub-page';
    modal.style.display = 'flex';
    modal.style.zIndex = '5000';

    modal.innerHTML = '' +
        '<div class="sub-header">' +
            '<button class="back-btn" id="closeFfGeneratorDyn"><i class="fas fa-chevron-left"></i></button>' +
            '<span class="sub-title">生成文章</span>' +
        '</div>' +
        '<div class="sub-content ff-modal-content">' +
            '<div class="ff-input-group">' +
                '<label>生成要求</label>' +
                '<textarea id="ffPromptInputDyn" placeholder="描述你想看的内容..."></textarea>' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>选择板块</label>' +
                '<select id="ffBoardSelectDyn">' + boardOptions + '</select>' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>生成篇数</label>' +
                '<select id="ffBatchCountDyn">' +
                    '<option value="1">1 篇</option>' +
                    '<option value="2">2 篇</option>' +
                    '<option value="3" selected>3 篇</option>' +
                    '<option value="5">5 篇</option>' +
                '</select>' +
            '</div>' +
            '<button class="action-btn" id="doFfGenerateDyn">生成</button>' +
        '</div>';

    document.getElementById('fanficApp').appendChild(modal);

    // 绑定关闭按钮
    modal.querySelector('#closeFfGeneratorDyn').onclick = function() {
        modal.remove();
    };

    // 绑定生成按钮 —— 所有逻辑在这里闭包内完成
    modal.querySelector('#doFfGenerateDyn').onclick = async function() {
        // 直接从当前 modal 内部读取输入
        const promptInput = modal.querySelector('#ffPromptInputDyn');
        const boardSelect = modal.querySelector('#ffBoardSelectDyn');
        const batchSelect = modal.querySelector('#ffBatchCountDyn');
        const genBtn = modal.querySelector('#doFfGenerateDyn');

        const promptText = promptInput ? promptInput.value.trim() : '';
        const targetBoard = boardSelect ? boardSelect.value : app.currentBoard;
        const count = batchSelect ? parseInt(batchSelect.value) : 1;

        if (!promptText) {
            alert('老板请输入生成要求不然我不知道写什么。');
            return;
        }

        const apiConfig = window.API?.getConfig();
        if (!apiConfig?.chatApiKey) {
            alert('请先在设置中配置 API Key');
            return;
        }

        // 锁定按钮
        genBtn.innerText = '正在一次性生成 ' + count + ' 篇长文...';
        genBtn.disabled = true;

        try {
            const qqData = (window.getSharedData('qq_data') || JSON.parse('{}'));
            const user = qqData.user || { name: '用户' };
            const friends = qqData.friends || [];

            const rolesInfo = friends.length > 0
                ? friends.map(function(f) { return f.name + '(' + (f.persona || '性格未知') + ')'; }).join('、')
                : 'AI虚拟角色';

            const systemInstruction = '你是一个专业的同人小说生成器。\n' +
                '【任务】\n' +
                '请一次性创作 ' + count + ' 篇完全不同的文章。\n' +
                '主题/要求：' + promptText + '\n' +
                '可用角色素材：' + rolesInfo + ' 和 用户(' + user.name + ')。\n\n' +
                '【板块规则】\n' +
                (targetBoard === 'reverse' ? '类型：角色日记/反向文。视角：第一人称。情感：真实细腻。' :
                 targetBoard === 'fanfic' ? '类型：同人小说/CP文。视角：第三人称。' :
                 '类型：自由创作。世界观：自定义。') + '\n\n' +
                '【强制要求 - 必须严格遵守】\n' +
                '1. 格式：必须返回一个纯 JSON 数组 (Array)，不要包含 markdown 标记。\n' +
                '2. 数量：数组中必须包含精确的 ' + count + ' 个对象。\n' +
                '3. 字数：极其重要！每篇文章的正文内容(content)必须超过 1000 字！请通过丰富的环境描写、心理描写和对话来填充篇幅绝对禁止生成大纲或短文。\n' +
                '4. 差异性：这 ' + count + ' 篇文章的剧情、风格、结局必须截然不同。\n\n' +
                '【输出JSON格式】\n' +
                '[{"title":"标题","author":"作者昵称","content":"1000字以上正文","tags":["标签"],"authorNote":"碎碎念"}]';

            const res = await window.API.callAI([{role: 'user', content: systemInstruction}], apiConfig);

            let results = [];
            const parsed = app.parseSimpleJSON(res);

            if (Array.isArray(parsed)) {
                results = parsed;
            } else if (parsed && typeof parsed === 'object') {
                results = [parsed];
            } else {
                throw new Error('AI返回格式错误未能解析为JSON数组');
            }

            // 批量保存
            app.store.update(function(d) {
                results.forEach(function(item, index) {
                    let finalAuthor = item.author;
                    if (!finalAuthor) {
                        if (targetBoard === 'reverse') {
                            const friend = friends.length > 0 ? friends[index % friends.length] : { name: '匿名' };
                            finalAuthor = friend.name;
                        } else {
                            finalAuthor = app.generateWriterName ? app.generateWriterName() : '匿名写手';
                        }
                    }

                    d.posts.push({
                        id: 'ff_' + Date.now() + '_' + index,
                        type: targetBoard,
                        title: item.title || '无题',
                        content: item.content || '生成内容丢失',
                        author: finalAuthor,
                        authorAvatar: '',
                        time: Date.now() - (index * 60000),
                        comments: [],
                        likes: Math.floor(Math.random() * 200),
                        views: Math.floor(Math.random() * 1000),
                        tags: item.tags || ['原创'],
                        authorNote: item.authorNote || ''
                    });
                });
            });

            // 关闭弹窗并刷新
            modal.remove();
            app.refreshCurrentPage();
            alert('任务完成！' + results.length + ' 篇千字长文已全部生成。');

        } catch (e) {
            console.error('[generatePost] 错误:', e);
            alert('生成出错了: ' + e.message + '\n可以尝试减少篇数重试。');
        } finally {
            genBtn.innerText = '生成';
            genBtn.disabled = false;
        }
    };

    // 自动聚焦
    setTimeout(function() {
        var input = modal.querySelector('#ffPromptInputDyn');
        if (input) input.focus();
        console.log('[FanficApp] 动态生成器已创建并显示');
    }, 50);
}








/* ========== 优化后的 generatePost 方法 (单次API调用 + 强制长文) ========== */
/* ========== 优化后的 generatePost 方法 (单次API调用 + 强制长文 + 智能互通) ========== */
// [上一行] async generatePost() {
// [替换内容]
async generatePost() {
    // 1. 获取用户输入
    const promptInput = document.getElementById('ffPromptInput');
    const promptText = promptInput ? promptInput.value.trim() : '';
    const boardSelect = document.getElementById('ffBoardSelect');
    const batchSelect = document.getElementById('ffBatchCount');

    // 确定板块和数量
    const targetBoard = boardSelect ? boardSelect.value : this.currentBoard;
    const count = batchSelect ? parseInt(batchSelect.value) : 1;

    // 2. 基础校验
    if(!promptText) {
        alert('老板请输入生成要求不然我不知道写什么。');
        return;
    }

    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) {
        alert('请先在设置中配置 API Key');
        return;
    }

    // 3. 锁定按钮
    const btn = document.getElementById('doFfGenerate');
    if(btn) {
        btn.innerText = `正在分析上下文并生成...`;
        btn.disabled = true;
    }

    try {
        // 4. 🔥 核心升级：获取 QQ 真实数据与隐私判断
        const qqData = await window.getLatestQQData();
        const user = qqData.user || { name: '用户' };
        const friends = qqData.friends || [];
        const allMessages = qqData.messages || {};

        // 获取设置中的开关状态
        const ffSettings = this.store.get().settings || {};
        // 默认回退逻辑：没设置则反向开启其他关闭
        const allowContext = ffSettings.readQQContext
            ? ffSettings.readQQContext[targetBoard]
            : (targetBoard === 'reverse');

        // 5. 🔥 智能上下文注入系统
        let contextInjection = "";

        if (allowContext) {
            console.log('✅ [Fanfic] 手动生成：已启用上下文读取');

            // 扫描 Prompt 里提到的角色名
            const mentionedFriends = friends.filter(f =>
                promptText.includes(f.name) ||
                (f.realName && promptText.includes(f.realName)) ||
                promptText.includes(f.id)
            );

            // 如果没提到具体的人就带上前 5 个最近聊过天的作为备选
            // 如果提到了就重点带上这些人的详细 Log
            const targetFriends = mentionedFriends.length > 0 ? mentionedFriends : friends.slice(0, 5);

            contextInjection = targetFriends.map(f => {
                let info = `【角色：${f.name}】\n- 人设：${f.persona}\n`;

                // 注入记忆和聊天记录（防止 OOC 的核心）
                if (f.memory && f.memory.summary) {
                    info += `- 长期记忆/关系现状：${f.memory.summary}\n`;
                }

                const msgs = allMessages[f.id] || [];
                if (msgs.length > 0) {
                    // 取最近 20 条对话保持语感一致
                    const chatSample = msgs.slice(-20).map(m =>
                        `${m.senderId === 'user' ? user.name : f.name}: ${m.content}`
                    ).join('\n');
                    info += `- 真实对话样本（请务必模仿此做派）：\n${chatSample}\n`;
                } else {
                    info += `- (暂无聊天记录请严格遵守人设)\n`;
                }

                return info;
            }).join('\n----------------\n');
        } else {
            console.log('🛡️ [Fanfic] 手动生成：隐私模式开启仅提供人设');
            // 只提供基础列表不提供私密记录
            const rolesList = friends.map(f => `${f.name} (${f.persona})`).join('、');
            contextInjection = `可用角色列表：${rolesList}。\n(注意：当前板块未开启读取聊天记录权限请仅根据人设自由发挥)`;
        }

        // 6. 构建最终 Prompt
        let systemInstruction = `你是一个专业的同人小说生成器。
【任务】
请一次性创作 ${count} 篇完全不同的文章。
用户指令/要求：${promptText}

【当前世界观/板块】
${targetBoard === 'reverse' ? '类型：角色日记。视角：第一人称。需符合角色真实心理。⚠️ 绝对禁止 OOC！必须基于真实聊天记录的情感逻辑。' : '类型：同人/自由创作。'}

【👥 角色核心数据 - 必须严格遵守】
用户身份：${user.name}
${contextInjection}

【写作铁律】
1. **拒绝 OOC**：如果提供了聊天记录角色的说话语气、口癖、对用户的态度必须与样本完全一致！
2. **拒绝乱配对**：只能在用户提到的或“角色核心数据”里出现的人之间建立关系不要引入无关路人。
3. **逻辑自洽**：如果记忆显示两人正在吵架文章就不能是甜文（除非指令特别要求）。
4. **格式要求**：返回纯 JSON 数组 (Array)。
5. **有头有尾**：必须是一个完整的故事片段不要写成大纲。

【输出 JSON 格式】
[
  {
    "title": "文章标题",
    "author": "作者(角色名或写手名)",
    "content": "正文内容...",
    "tags": ["标签1", "标签2"],
    "authorNote": "碎碎念"
  }
]`;

        // 7. 发起调用
        const res = await window.API.callAI([{role:'user', content: systemInstruction}], apiConfig);
        let results = [];
        const parsed = this.parseSimpleJSON(res);

        if (Array.isArray(parsed)) results = parsed;
        else if (parsed && typeof parsed === 'object') results = [parsed];
        else throw new Error('AI返回格式错误');

        // 8. 保存
        this.store.update(d => {
            results.forEach((item, index) => {
                // 自动补全作者
                let finalAuthor = item.author;
                if (!finalAuthor || finalAuthor === '匿名') {
                    if (targetBoard === 'reverse' && friends.length > 0) {
                        // 反向文尽可能匹配 prompt 里的角色
                        const match = friends.find(f => promptText.includes(f.name));
                        finalAuthor = match ? match.name : friends[0].name;
                    } else {
                        finalAuthor = this.generateWriterName ? this.generateWriterName() : '匿名写手';
}
                }

                d.posts.push({
                    id: 'ff_' + Date.now() + '_' + index,
                    type: targetBoard,
                    title: item.title || '无题',
                    content: item.content || '生成内容丢失',
                    author: finalAuthor,
                    authorAvatar: '',
                    time: Date.now() - (index * 60000),
                    comments: [],
                    likes: Math.floor(Math.random() * 200),
                    views: Math.floor(Math.random() * 1000),
                    tags: item.tags || ['原创'],
                    authorNote: item.authorNote || ''
                });
            });
        });

        // 9. 完成
        const modal = document.getElementById('ffGeneratorModal');
        if(modal) modal.style.display = 'none';
        this.refreshCurrentPage();
        alert(`✅ 智能生成完成！已参考 QQ 真实数据。`);

    } catch(e) {
        console.error('[generatePost] Error:', e);
        alert('生成出错: ' + e.message);
    } finally {
        if(btn) {
            btn.innerText = '生成';
            btn.disabled = false;
        }
    }
}





async quickGenerate() {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) {
        alert('请先在设置中配置 API Key');
        return;
    }

    const list = document.getElementById('ffBoardList');
    if(list) {
        list.innerHTML = `
            <div class="ff-empty">
                <i class="fas fa-spinner fa-spin"></i>
                <p>正在生成3篇文章...</p>
                <p style="font-size:12px;color:#999;">一次API调用更省token</p>
            </div>
        `;
    }

    try {
        await this.batchGeneratePosts(this.currentBoard, 3);
        this.refreshCurrentPage();
    } catch(e) {
        console.error('[quickGenerate]', e);
        alert('生成失败: ' + e.message);
        this.refreshCurrentPage();
    }
}



// 简化的JSON解析方法
parseSimpleJSON(text) {
    // 1. 直接解析
    try {
        return JSON.parse(text);
    } catch(e) {}

    // 2. 清理markdown代码块
    let cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

    // 3. 清理后直接解析
    try {
        return JSON.parse(cleaned);
    } catch(e) {}

    // 4. 提取数组并尝试解析
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    if(arrayMatch) {
        try {
            return JSON.parse(arrayMatch[0]);
        } catch(e) {
            console.warn('[parseSimpleJSON] 数组直接解析失败尝试逐块提取...');

            // 核心方案：按 {"title" 或 {"author" 分割提取每个对象
            const blocks = [];
            const raw = arrayMatch[0];

            // 找到所有顶层对象的起始位置
            const starts = [];
            const pattern = /\{\s*"(?:title|author)/g;
            let m;
            while((m = pattern.exec(raw)) !== null) {
                starts.push(m.index);
            }

            for(let i = 0; i < starts.length; i++) {
                // 每个对象的范围：从当前起始到下一个起始（或数组末尾）
                const blockStart = starts[i];
                const blockEnd = i < starts.length - 1 ? starts[i + 1] : raw.length;
                let block = raw.substring(blockStart, blockEnd).trim();

                // 清理尾部多余的逗号和方括号
                block = block.replace(/[\],\s]+$/, '');

                // 确保以 } 结尾
                if(!block.endsWith('}')) {
                    const lastBrace = block.lastIndexOf('}');
                    if(lastBrace > 0) {
                        block = block.substring(0, lastBrace + 1);
                    }
                }

                // 尝试直接解析
                try {
                    const obj = JSON.parse(block);
                    if(obj && (obj.title || obj.content)) {
                        blocks.push(obj);
                        continue;
                    }
                } catch(e2) {}

                // 修复常见问题后重试
                try {
                    let fixed = block;
                    // 处理字段值内的裸换行
                    fixed = fixed.replace(/:\s*"([\s\S]*?)"\s*([,}])/g, function(match, val, end) {
                        const escapedVal = val
                            .replace(/\\/g, '\\\\')
                            .replace(/\n/g, '\\n')
                            .replace(/\r/g, '\\r')
                            .replace(/\t/g, '\\t');
                        return ':"' + escapedVal + '"' + end;
                    });
                    const obj = JSON.parse(fixed);
                    if(obj && (obj.title || obj.content)) {
                        blocks.push(obj);
                        continue;
                    }
                } catch(e3) {}

                // 最后手段：手动提取关键字段
                try {
                    const titleM = block.match(/"title"\s*:\s*"([^"]*?)"/);
                    const tagsM = block.match(/"tags"\s*:\s*\[(.*?)\]/);
                    const noteM = block.match(/"authorNote"\s*:\s*"([^"]*?)"/);
                    const authorM = block.match(/"author"\s*:\s*"([^"]*?)"/);

                    // content是最长的字段用贪婪但安全的方式提取
                    let contentVal = '';
                    const contentStart = block.indexOf('"content"');
                    if(contentStart !== -1) {
                        // 找到 "content": " 之后的内容
                        const valStart = block.indexOf('"', block.indexOf(':', contentStart) + 1) + 1;
                        if(valStart > 0) {
                            // 从后往前找 "tags" 或 "authorNote" 或 "author" 的位置作为content的结束边界
                            let valEnd = block.length;
                            ['tags', 'authorNote', 'author'].forEach(function(key) {
                                const keyPos = block.indexOf('"' + key + '"', valStart);
                                if(keyPos !== -1 && keyPos < valEnd) {
                                    valEnd = keyPos;
                                }
                            });
                            // 回退到最近的引号
                            let quoteEnd = block.lastIndexOf('"', valEnd - 1);
                            if(quoteEnd > valStart) {
                                contentVal = block.substring(valStart, quoteEnd);
                            }
                        }
                    }

                    if(titleM || contentVal) {
                        blocks.push({
                            title: titleM ? titleM[1] : '无题',
                            author: authorM ? authorM[1] : '',
                            content: contentVal.replace(/\\n/g, '\n').replace(/\\"/g, '"'),
                            tags: tagsM ? (tagsM[1].match(/"([^"]+)"/g) || []).map(function(t) { return t.replace(/"/g, ''); }) : [],
                            authorNote: noteM ? noteM[1] : ''
                        });
                    }
                } catch(e4) {}
            }

            if(blocks.length > 0) {
                console.log('[parseSimpleJSON] 逐块提取成功提取到 ' + blocks.length + ' 篇文章');
                return blocks;
            }
        }
    }

    // 5. 提取单个JSON对象
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if(objMatch) {
        try {
            return JSON.parse(objMatch[0]);
        } catch(e) {
            try {
                const fixed = objMatch[0].replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
                return JSON.parse(fixed);
            } catch(e2) {}
        }
    }

    console.warn('[parseSimpleJSON] 所有解析方案均失败');
    return null;
}




// 更健壮的内容解析（专门处理生成的文章）
parseGeneratedContent(text) {
    // 1. 先尝试直接解析
    try {
        const direct = JSON.parse(text);
        if(direct.title && direct.content) return direct;
    } catch(e) {}

    // 2. 提取JSON块
    const jsonPatterns = [
        /```json\s*([\s\S]*?)\s*```/,
        /```\s*([\s\S]*?)\s*```/,
        /\{[\s\S]*"title"[\s\S]*"content"[\s\S]*\}/
    ];

    for(const pattern of jsonPatterns) {
        const match = text.match(pattern);
        if(match) {
            try {
                const cleaned = (match[1] || match[0])
                    .replace(/[\r\n]+/g, '\\n')
                    .replace(/\t/g, '\\t');
                const parsed = JSON.parse(cleaned);
                if(parsed.title || parsed.content) return parsed;
            } catch(e) {}
        }
    }

    // 3. 手动提取字段
    const result = { title: '', content: '', tags: [], authorNote: '' };

    // 提取标题
    const titleMatch = text.match(/"title"\s*:\s*"([^"]+)"/);
    if(titleMatch) result.title = titleMatch[1];

    // 提取标签
    const tagsMatch = text.match(/"tags"\s*:\s*\[(.*?)\]/);
    if(tagsMatch) {
        result.tags = tagsMatch[1].match(/"([^"]+)"/g)?.map(t => t.replace(/"/g, '')) || [];
    }

    // 提取作者碎碎念
    const noteMatch = text.match(/"authorNote"\s*:\s*"([^"]+)"/);
    if(noteMatch) result.authorNote = noteMatch[1];

    // 提取正文（最长的部分）
    const contentMatch = text.match(/"content"\s*:\s*"([\s\S]*?)(?:"\s*[,}])/);
    if(contentMatch) {
        result.content = contentMatch[1]
            .replace(/\\n/g, '\n')
            .replace(/\\"/g, '"')
            .replace(/\\\\/g, '\\');
    }

    // 如果都没提取到把整段当正文
    if(!result.content && !result.title) {
        result.title = '无题';
        result.content = text.replace(/```[\s\S]*?```/g, '').trim();
    }
    // 4. 如果是数组直接返回
    const arrayMatch = text.match(/\[[\s\S]*\]/);
    if(arrayMatch) {
        try {
            const arr = JSON.parse(arrayMatch[0]);
            if(Array.isArray(arr)) return arr;
        } catch(e) {}
    }

    return result;
}
// 通用JSON解析（用于评论/打赏等非文章格式的响应）
parseJSONResponse(text) {
    // 1. 直接解析
    try {
        return JSON.parse(text);
    } catch(e) {}

    // 2. 从markdown代码块中提取
    var codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if(codeBlockMatch) {
        try {
            return JSON.parse(codeBlockMatch[1]);
        } catch(e) {}
    }

    // 3. 提取JSON对象
    var objMatch = text.match(/\{[\s\S]*\}/);
    if(objMatch) {
        try {
            return JSON.parse(objMatch[0]);
        } catch(e) {}
    }

    // 4. 提取JSON数组
    var arrMatch = text.match(/\[[\s\S]*\]/);
    if(arrMatch) {
        try {
            return JSON.parse(arrMatch[0]);
        } catch(e) {}
    }

    return null;
}

async generateComments(postId, context) {
    const apiConfig = window.API?.getConfig();
    if(!apiConfig?.chatApiKey) return;

    try {
        const commentCount = Math.floor(Math.random() * 3) + 2; // 2-4条

        const prompt = `【评论生成任务】
请为这篇同人文生成${commentCount}条读者评论。

文章摘要：${context}

【评论风格参考】真实的同人圈评论氛围：
1. 发疯型："啊啊啊啊啊我死了""救命这也太好磕了""哭到键盘进水"
2. 分析型："感觉作者这里暗示了xxx""我注意到一个细节..."
3. 催更型："坐等下章""太太什么时候更新啊呜呜"
4. 吐槽型："笑死我了这个对话""作者你是魔鬼吗给我刀这个"
5. 共情型："看哭了...""这段写到我心里了"
6. 玩梗型：使用网络流行语/表情包描述

【昵称风格】
要像真实用户名：xx推/磕学家xx/今天xx了吗/小xx/xx厨/躺平的xx

【输出格式】纯JSON数组
[{"user":"昵称","text":"评论内容"}]

【禁止】
- 不要所有评论都是"好看好看"
- 不要用书面语
- 评论长短要有差异有的一两个字有的一段话`;

        const res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
        const comments = this.parseJSONResponse(res);


        if(Array.isArray(comments)) {
            this.store.update(d => {
                const p = d.posts.find(x => x.id === postId);
                if(p) {
                    if(!p.comments) p.comments = [];
                    comments.forEach(c => {
                        if(c.user && c.text) p.comments.push(c);
                    });
                }
            });
        } else if(comments && comments.user) {
            // 单条评论情况
            this.store.update(d => {
                const p = d.posts.find(x => x.id === postId);
                if(p) {
                    if(!p.comments) p.comments = [];
                    p.comments.push(comments);
                }
            });
        }
    } catch(e) {
        console.error('[generateComments]', e);
    }
}



    sharePost(post) {
        const qqData = (window.getSharedData('qq_data') || JSON.parse('{"friends":[]}'));
        if(!qqData.friends || qqData.friends.length === 0) return;

        const friend = qqData.friends[Math.floor(Math.random() * qqData.friends.length)];

        if(!qqData.messages) qqData.messages = {};
        if(!qqData.messages[friend.id]) qqData.messages[friend.id] = [];

        qqData.messages[friend.id].push({
            id: Date.now(),
            senderId: friend.id,
            senderName: friend.name,
            content: `[分享同人] 我看到一篇超棒的文！\n《${post.title}》\n${post.content.substring(0, 50)}...`,
            type: 'text',
            timestamp: Date.now(),
            status: 'normal'
        });

        window.setSharedData('qq_data', qqData);

        if(Notification.permission === 'granted') {
            new Notification(friend.name, { body: '分享了一篇同人文给你' });
        }
    }

    // ========== 设置相关 ==========
    bindSettingsEvents() {
        const closeBtn = document.getElementById('closeFfSettings');
        if(closeBtn) {
            closeBtn.onclick = () => {
                document.getElementById('ffSettingsModal').style.display = 'none';
            };
        }

        const saveBtn = document.getElementById('saveFfSettings');
        if(saveBtn) {
            saveBtn.onclick = () => this.saveSettings();
        }

        const exportBtn = document.getElementById('exportFfSettings');
        if(exportBtn) {
            exportBtn.onclick = () => this.exportSettings();
        }

        const importBtn = document.getElementById('importFfSettings');
        if(importBtn) {
            importBtn.onclick = () => document.getElementById('importFfInput').click();
        }

        const importInput = document.getElementById('importFfInput');
        if(importInput) {
            importInput.onchange = (e) => this.importSettings(e.target.files[0]);
        }
    }

    openSettings() {
        const settings = this.store.get().settings;
        const boards = this.store.get().boards; // 获取所有板块（含用户自建）

        // 确保 readQQContext 对象存在
        if (!settings.readQQContext) settings.readQQContext = {};

        // 动态生成开关列表
        let togglesHtml = '';
        boards.forEach(b => {
            // 如果是反向板块默认为 true，其他默认为 false，读取现有设置
            const isOn = settings.readQQContext[b.id] !== undefined
                ? settings.readQQContext[b.id]
                : (b.id === 'reverse');

            togglesHtml += `
                <div class="form-group" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <div style="display:flex;align-items:center;gap:5px;">
                        <span>${b.icon} ${b.name}</span>
                        <span style="font-size:11px;color:#999;">(${b.id === 'reverse' ? '推荐开启' : '读取记忆'})</span>
                    </div>
                    <label class="switch" style="transform:scale(0.8);margin:0;">
                        <input type="checkbox" class="ctx-switch" data-id="${b.id}" ${isOn ? 'checked' : ''}>
                        <span class="slider"></span>
                    </label>
                </div>
            `;
        });

        // 注入 HTML
        document.getElementById('ffSettingsModal').style.display = 'flex';
        const content = document.querySelector('#ffSettingsModal .sub-content');
if (content) content.style.display = 'block'; // 🔴 修复如果悬浮球将此内容区意外设为none时造成的界面白屏
        content.innerHTML = `
            <div class="sub-section" style="background:#fff;padding:15px;border-radius:10px;margin-bottom:15px;">
                <div style="font-weight:bold;margin-bottom:10px;font-size:14px;">🧠 记忆与聊天记录读取权限</div>
                <div style="font-size:12px;color:#666;margin-bottom:15px;line-height:1.5;">
                    开启后，AI 将读取您与角色的真实聊天记录和长期记忆来生成文章确保人设不崩（OOC）。<br>
                    关闭后，AI 仅根据人设卡自由发挥。
                </div>
                ${togglesHtml}
            </div>

            <div class="sub-section" style="background:#fff;padding:15px;border-radius:10px;margin-bottom:15px;">
                <div style="font-weight:bold;margin-bottom:10px;font-size:14px;">🌏 世界观设（Global Rules）</div>
                <textarea id="ffCustomRules" placeholder="例如：这是个ABO世界..." style="width:100%;height:100px;padding:8px;border:1px solid #eee;border-radius:6px;resize:vertical;">${settings.customRules || ''}</textarea>
            </div>

            <button class="action-btn" id="saveFfSettings">保存设置</button>

            <div style="margin-top:20px;display:flex;gap:10px;">
                <button class="action-btn secondary" id="exportFfSettings"><i class="fas fa-file-export"></i> 导出数据</button>
                <button class="action-btn secondary" id="importFfSettings"><i class="fas fa-file-import"></i> 导入数据</button>
                <input type="file" id="importFfInput" hidden accept=".json">
            </div>
        `;

        // 重新绑定保存按钮
        document.getElementById('saveFfSettings').onclick = () => this.saveSettings();

        // 重新绑定导入导出
        document.getElementById('exportFfSettings').onclick = () => this.exportSettings();
        document.getElementById('importFfSettings').onclick = () => document.getElementById('importFfInput').click();
document.getElementById('importFfInput').onchange = (e) => this.importSettings(e.target.files[0]);
    }


    saveSettings() {
        const rules = document.getElementById('ffCustomRules').value;

        // 获取所有开关状态
        const contextSettings = {};
        document.querySelectorAll('.ctx-switch').forEach(el => {
            contextSettings[el.dataset.id] = el.checked;
        });

        this.store.update(d => {
            d.settings.customRules = rules;
            d.settings.readQQContext = contextSettings;
        });

        document.getElementById('ffSettingsModal').style.display = 'none';
        alert('设置已保存');
    }


    exportSettings() {
        const data = this.store.get();
        const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'fanfic_data_' + new Date().toISOString().slice(0, 10) + '.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    importSettings(file) {
        if(!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if(data.posts && data.user) {
                    this.store.set(data);
                    alert('导入成功');
                    this.refreshCurrentPage();
                } else {
                    alert('文件格式错误');
                }
            } catch(err) {
                alert('文件解析失败');
            }
        };
        reader.readAsText(file);
    }

    // ========== 发布功能 ==========
    bindPublishEvents() {
        const publishBtn = document.getElementById('ffPublishBtn');
        if(publishBtn) {
            publishBtn.onclick = () => this.openPublish();
        }

        const closeBtn = document.getElementById('closeFfPublish');
        if(closeBtn) {
            closeBtn.onclick = () => {
                document.getElementById('ffPublishModal').style.display = 'none';
            };
        }

    const submitBtn = document.getElementById('doFfPublish');

        if(submitBtn) {
            submitBtn.onclick = () => this.submitPublish();
        }
    }

openPublish() {
    const data = this.store.get();
    const app = this;

    // 动态创建子页面不依赖静态HTML
    const modal = document.createElement('div');
    modal.className = 'sub-page';
    modal.style.display = 'flex';
    modal.style.zIndex = '1002';

    let boardOptions = '';
    if(data && data.boards) {
        data.boards.forEach(function(board) {
            boardOptions += '<option value="' + board.id + '"' + (board.id === app.currentBoard ? ' selected' : '') + '>' + board.icon + ' ' + board.name + '</option>';
        });
    }

    modal.innerHTML = '' +
        '<div class="sub-header">' +
            '<button class="back-btn"><i class="fas fa-chevron-left"></i></button>' +
            '<span class="sub-title">发布同人</span>' +
        '</div>' +
        '<div class="sub-content ff-modal-content">' +
            '<div class="ff-input-group">' +
                '<label>标题</label>' +
                '<input type="text" id="ffPubTitle" placeholder="输入标题">' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>正文</label>' +
                '<textarea id="ffPubContent" rows="10" placeholder="写下你的故事..."></textarea>' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>标签（逗号分隔）</label>' +
                '<input type="text" id="ffPubTags" placeholder="日常,清水,短文">' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>作者碎碎念</label>' +
                '<textarea id="ffPubNote" rows="3" placeholder="想对读者说的话..."></textarea>' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>发布到板块</label>' +
                '<select id="ffPubBoard">' + boardOptions + '</select>' +
            '</div>' +
            '<button class="action-btn" id="ffPubSubmit">发布</button>' +
        '</div>';

    document.getElementById('fanficApp').appendChild(modal);

    // 返回按钮
    modal.querySelector('.back-btn').onclick = function() {
        modal.remove();
    };

    // 发布按钮
    modal.querySelector('#ffPubSubmit').onclick = function() {
        var title = modal.querySelector('#ffPubTitle').value.trim();
        var content = modal.querySelector('#ffPubContent').value.trim();
        var tagsStr = modal.querySelector('#ffPubTags').value.trim();
        var board = modal.querySelector('#ffPubBoard').value;
        var authorNote = modal.querySelector('#ffPubNote').value.trim();

        if(!title || !content) {
            alert('请填写标题和内容');
            return;
        }

        if(!board) {
            alert('请选择发布板块');
            return;
        }

        var tags = tagsStr ? tagsStr.split(/[,，\s]+/).filter(Boolean) : [];
        var postId = (window.Utils && window.Utils.generateId) ? window.Utils.generateId('ff') : 'ff_' + Date.now();

        app.store.update(function(d) {
            d.posts.push({
                id: postId,
                type: board,
                title: title,
                content: content,
                author: d.user.name,
                authorAvatar: d.user.avatar || '',
                time: Date.now(),
                comments: [],
                likes: Math.floor(Math.random() * 80) + 20,
                views: Math.floor(Math.random() * 400) + 100,
                tags: tags,
                authorNote: authorNote,
                rewards: [],
                chapters: [{
                    id: 'ch_' + Date.now(),
                    title: '第一章',
                    content: content,
                    authorNote: authorNote,
                    comments: [],
                    time: Date.now()
                }]
            });
        });

        modal.remove();
        app.refreshCurrentPage();
        alert('发布成功！正在为你生成读者互动...');
        app.autoEngageUserPost(postId);
    };
}




    submitPublish() {
        const title = document.getElementById('ffPublishTitle').value.trim();
        const content = document.getElementById('ffPublishContent').value.trim();
        const tagsStr = document.getElementById('ffPublishTags').value.trim();
        const board = document.getElementById('ffPublishBoard').value;
        const authorNote = document.getElementById('ffPublishNote')?.value?.trim() || '';

        if(!title || !content) {
            alert('请填写标题和内容');
            return;
        }

        if(!board) {
            alert('请选择发布板块');
            return;
        }

        const tags = tagsStr ? tagsStr.split(/[,，\s]+/).filter(Boolean) : [];
        const postId = window.Utils?.generateId('ff') || 'ff_' + Date.now();

        this.store.update(d => {
            d.posts.push({
                id: postId,
                type: board,
                title: title,
                content: content,
                author: d.user.name,
                authorAvatar: d.user.avatar || '',
                time: Date.now(),
                comments: [],
                likes: Math.floor(Math.random() * 80) + 20,
                views: Math.floor(Math.random() * 400) + 100,
                tags: tags,
                authorNote: authorNote,
                rewards: [],
                chapters: [{
                    id: 'ch_' + Date.now(),
                    title: '第一章',
                    content: content,
                    authorNote: authorNote,
                    comments: [],
                    time: Date.now()
                }]
            });
        });

        document.getElementById('ffPublishModal').style.display = 'none';
        this.refreshCurrentPage();
        alert('发布成功！正在为你生成读者互动...');

        // 自动生成读者互动（异步不阻塞）
        this.autoEngageUserPost(postId);
    }
openManualChapterEditor(post) {
    var app = this;

    // 确保章节结构
    this.store.update(function(d) {
        var p = d.posts.find(function(x) { return x.id === post.id; });
        if(p && (!p.chapters || p.chapters.length === 0)) {
            p.chapters = [{
                id: 'ch_' + (p.time || Date.now()),
                title: '第一章',
                content: p.content || '',
                authorNote: p.authorNote || '',
                comments: p.comments || [],
                time: p.time || Date.now()
            }];
        }
    });

    post = this.store.get().posts.find(function(x) { return x.id === post.id; });
    if(!post) return;

    var chapterNum = post.chapters.length + 1;

    var modal = document.createElement('div');
    modal.className = 'sub-page';
    modal.style.display = 'flex';
    modal.style.zIndex = '1003';

    modal.innerHTML = '' +
        '<div class="sub-header">' +
            '<button class="back-btn"><i class="fas fa-chevron-left"></i></button>' +
            '<span class="sub-title">写第' + chapterNum + '章</span>' +
        '</div>' +
        '<div class="sub-content ff-modal-content">' +
            '<div class="ff-input-group">' +
                '<label>章节标题</label>' +
                '<input type="text" id="ffManualChTitle" placeholder="第' + chapterNum + '章" value="第' + chapterNum + '章">' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>正文</label>' +
                '<textarea id="ffManualChContent" rows="12" placeholder="写下这一章的内容..."></textarea>' +
            '</div>' +
            '<div class="ff-input-group">' +
                '<label>作者有话说</label>' +
                '<textarea id="ffManualChNote" rows="3" placeholder="碎碎念..."></textarea>' +
            '</div>' +
            '<button class="action-btn" id="doManualChSubmit">发布第' + chapterNum + '章</button>' +
        '</div>';

    document.getElementById('fanficApp').appendChild(modal);

    modal.querySelector('.back-btn').onclick = function() {
        modal.remove();
    };

    modal.querySelector('#doManualChSubmit').onclick = function() {
        var chTitle = modal.querySelector('#ffManualChTitle').value.trim();
        var chContent = modal.querySelector('#ffManualChContent').value.trim();
        var chNote = modal.querySelector('#ffManualChNote').value.trim();

        if(!chContent) {
            alert('请填写正文内容');
            return;
        }

        var newChapter = {
            id: 'ch_' + Date.now(),
            title: chTitle || '第' + chapterNum + '章',
            content: chContent,
            authorNote: chNote,
            comments: [],
            time: Date.now()
        };

        var savedChapterCount = 0;

        app.store.update(function(d) {
            var p = d.posts.find(function(x) { return x.id === post.id; });
            if(p) {
                p.chapters.push(newChapter);
                p.content = p.chapters.map(function(ch) { return ch.content; }).join('\n\n');
                savedChapterCount = p.chapters.length;
            }
        });

        modal.remove();

        alert('第' + chapterNum + '章发布成功！');

        // 异步生成读者评论
        app.generateChapterComments(post.id, savedChapterCount, newChapter, post.title);

        // 跳转到新章节
        var freshPost = app.store.get().posts.find(function(x) { return x.id === post.id; });
        if(freshPost) app.openReader(freshPost, freshPost.chapters.length - 1);
    };
}
    // ========== 用户成长系统 ==========

    // 增加经验和等级
    gainExpAndLevel(expGain) {
        this.store.update(d => {
            d.user.exp = (d.user.exp || 0) + expGain;
            // 等级公式：每100经验升一级越高级越难升
            const oldLevel = d.user.level || 1;
            let newLevel = 1;
            let totalNeeded = 0;
            while(totalNeeded + newLevel * 100 <= d.user.exp) {
                totalNeeded += newLevel * 100;
                newLevel++;
            }
            d.user.level = newLevel;
            if(newLevel > oldLevel) {
                console.log('[FanficApp] 升级！Lv.' + oldLevel + ' → Lv.' + newLevel);
            }
        });
    }

    // 增加粉丝（生成随机粉丝名）
    gainFollowers(count) {
        const nickPrefixes = ['小', '阿', '大', '今天也在追', '磕学家', '头号', '资深', ''];
        const nickMids = ['甜饼', '刀片', '催更', '安利', '摸鱼', '熬夜', '产粮', '吃糖', '追文', '蹲更'];
        const nickSuffixes = ['er', '人', '选手', '战士', '达人', '专家', 'bot', ''];

        const newFollowers = [];
        for(let i = 0; i < count; i++) {
            const name = nickPrefixes[Math.floor(Math.random() * nickPrefixes.length)] +
                         nickMids[Math.floor(Math.random() * nickMids.length)] +
                         nickSuffixes[Math.floor(Math.random() * nickSuffixes.length)] +
                         (Math.random() > 0.5 ? Math.floor(Math.random() * 999) : '');
            newFollowers.push(name);
        }

        this.store.update(d => {
            if(!d.user.followers) d.user.followers = [];
            newFollowers.forEach(name => {
                if(!d.user.followers.includes(name)) {
                    d.user.followers.push(name);
                }
            });
        });

        return newFollowers;
    }

    // 打赏金额存入用户QQ钱包
    async rewardToUserWallet(rewards) {
        if(!Array.isArray(rewards) || rewards.length === 0) return 0;

        // 计算总打赏金额
        const giftPriceMap = {
            '🌹鲜花': 1, '❤️爱心': 2, '🍰蛋糕': 5, '🏎️跑车': 50,
            '✈️飞机': 100, '🏰城堡': 500, '🌹': 1, '❤️': 2, '🍰': 5,
            '🏎️': 50, '✈️': 100, '🏰': 500, '💎钻石': 20, '🎁礼物': 3,
            '⭐星星': 1, '🌙月亮': 10, '☀️太阳': 30
        };

        let totalIncome = 0;
        rewards.forEach(r => {
            const giftStr = r.gift || '';
            // 尝试匹配已知礼物价格
            let price = 0;
            for(const [key, val] of Object.entries(giftPriceMap)) {
                if(giftStr.includes(key)) {
                    price = val;
                    break;
                }
            }
            // 如果匹配不到给一个随机小额
            if(price === 0) price = Math.random() > 0.5 ? 2 : 1;
            totalIncome += price;
        });

        if(totalIncome <= 0) return 0;

        try {
            // 读取QQ数据
            const qqData = await window.getLatestQQData();
            if(!qqData.wallet) {
                qqData.wallet = { balance: '0', history: [] };
            }

            const oldBalance = parseFloat(qqData.wallet.balance || 0);
            qqData.wallet.balance = (oldBalance + totalIncome).toFixed(2);

            if(!qqData.wallet.history) qqData.wallet.history = [];
            qqData.wallet.history.unshift({
                date: new Date().toLocaleString(),
                amount: '+' + totalIncome.toFixed(2),
                reason: '同人墙读者打赏收入（' + rewards.length + '笔）'
            });

            // 保存回QQ数据
            await window.saveLatestQQData(qqData);

            console.log('[FanficApp] 打赏收入 ¥' + totalIncome.toFixed(2) + ' 已存入QQ钱包');
        } catch(e) {
            console.error('[rewardToUserWallet] 存入钱包失败:', e);
        }

        return totalIncome;
    }

    // 用户发布后自动生成读者互动（增强版：评论+粉丝+等级+打赏入账）
    async autoEngageUserPost(postId) {
        const apiConfig = window.API?.getConfig();
        if(!apiConfig?.chatApiKey) return;

        const data = this.store.get();
        const post = data.posts.find(p => p.id === postId);
        if(!post) return;

        try {
            const prompt = `【读者互动生成任务 - 增强版】
用户刚发布了一篇同人文请生成真实且热烈的读者互动。

文章信息：
- 标题：《${post.title}》
- 作者：${post.author}
- 标签：${(post.tags || []).join('/')}
- 内容摘要：${post.content.substring(0, 500)}...
- 作者有话说：${post.authorNote || '无'}
- 字数：约${post.content.length}字

请生成以下内容：

1. **15条读者评论**（风格必须多样化随机混合以下类型）：
   - 发疯尖叫型（3-4条）："啊啊啊啊啊我死了！！！""救命这也太好磕了呜呜呜"
   - 深度分析型（2-3条）："我注意到一个细节...这里暗示了...""作者的伏笔太绝了"
   - 催更型（2条）："太太求更新！跪求！""坐等下一章我搬好小板凳了"
   - 共情感动型（2-3条）："看哭了...""这段写到我心里去了真的好懂"
   - 吐槽玩梗型（2-3条）："笑死我了哈哈哈""作者你是魔鬼吗"
   - 回应碎碎念型（1-2条）：如果作者写了"作者有话说"要有针对性回复
   - 评论长短差异要大：有的就一两个字"绝了"有的写一大段分析

2. **5-10条打赏记录**（必须包含礼物类型）：
   礼物只能从这些里选：🌹鲜花/❤️爱心/🍰蛋糕/🏎️跑车/✈️飞机/🏰城堡
   大部分是鲜花和爱心偶尔出现高价礼物

【昵称风格】同人圈真实用户名：
xx推/磕学家xx/今天xx了吗/小xx/xx厨/躺平的xx/暴风哭泣的xx/吃粮不说话的xx

【输出格式】纯JSON
{
  "comments": [{"user":"昵称","text":"评论内容"}],
  "rewards": [{"user":"昵称","gift":"🌹鲜花","message":"太好看了！"}]
}`;

            const res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
            const result = this.parseSimpleJSON(res);

            if(result) {
                let commentCount = 0;
                let rewardCount = 0;
                let rewardsForWallet = [];

                this.store.update(d => {
                    const p = d.posts.find(x => x.id === postId);
                    if(!p) return;

                    // 添加评论到第一章
                    if(Array.isArray(result.comments)) {
                        if(p.chapters && p.chapters[0]) {
                            if(!p.chapters[0].comments) p.chapters[0].comments = [];
                            result.comments.forEach(c => {
                                if(c.user && c.text) {
                                    p.chapters[0].comments.push(c);
                                    commentCount++;
                                }
                            });
                        }
                        // 兼容旧comments字段
                        if(!p.comments) p.comments = [];
                        result.comments.forEach(c => {
                            if(c.user && c.text) p.comments.push(c);
                        });
                    }

                    // 添加打赏记录
                    if(Array.isArray(result.rewards)) {
                        if(!p.rewards) p.rewards = [];
                        result.rewards.forEach(r => {
                            p.rewards.push({
                                user: r.user || '匿名读者',
                                gift: r.gift || '🌹鲜花',
                                message: r.message || '',
                                time: Date.now()
                            });
                            rewardCount++;
                        });
                        rewardsForWallet = result.rewards;
                    }

                    // 增加点赞和浏览
                    p.likes = (p.likes || 0) + Math.floor(Math.random() * 50) + 20;
                    p.views = (p.views || 0) + Math.floor(Math.random() * 200) + 100;

                    // 添加打赏到用户的收到记录
                    if(!d.rewardRecords) d.rewardRecords = { received: [], sent: [] };
                    if(Array.isArray(result.rewards)) {
                        result.rewards.forEach(r => {
                            d.rewardRecords.received.unshift({
                                gift: r.gift || '🌹鲜花',
                                price: 0, // 价格由rewardToUserWallet计算
                                user: r.user || '匿名读者',
                                postTitle: p.title,
                                time: Date.now()
                            });
                        });
                    }
                });

                // ===== 涨粉 =====
                const followerGain = Math.floor(Math.random() * 5) + 3; // 3-7个新粉丝
                const newFollowers = this.gainFollowers(followerGain);

                // ===== 涨经验和等级 =====
                const expGain = commentCount * 5 + rewardCount * 10 + 50; // 基础50 + 评论*5 + 打赏*10
                this.gainExpAndLevel(expGain);

                // ===== 打赏入账QQ钱包 =====
                let totalIncome = 0;
                if(rewardsForWallet.length > 0) {
                    totalIncome = await this.rewardToUserWallet(rewardsForWallet);
                }

                this.refreshCurrentPage();
                console.log('[autoEngageUserPost] 互动生成完成');

                // 汇总通知
                const levelInfo = this.store.get().user;
                let msg = '📢 读者互动已生成！\n\n';
                msg += '💬 ' + commentCount + ' 条评论\n';
                msg += '🎁 ' + rewardCount + ' 条打赏\n';
                if(totalIncome > 0) {
                    msg += '💰 打赏收入 ¥' + totalIncome.toFixed(2) + ' 已存入QQ钱包\n';
                }
                msg += '👥 新增 ' + followerGain + ' 个粉丝\n';
                msg += '⭐ 经验 +' + expGain + '  当前 Lv.' + (levelInfo.level || 1);
                alert(msg);
            }
        } catch(e) {
            console.error('[autoEngageUserPost] 生成失败:', e);
        }
    }



        // 兼容外部调用的方法
    renderList() {
        this.refreshCurrentPage();
    }

}

// 初始化应用
window.FanficApp = new FanficApp();
// 监听同人墙App显示/隐藏重新打开时恢复页面状态
(function() {
    var fanficEl = document.getElementById('fanficApp');
    if(!fanficEl) return;

    var wasHidden = true;

    var observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(m) {
            if(m.attributeName === 'style' || m.attributeName === 'class') {
                var isVisible = fanficEl.style.display !== 'none' && fanficEl.offsetHeight > 0;

if(isVisible && wasHidden) {
    // 从隐藏变为显示 → 恢复状态
    console.log('[FanficApp] 重新打开恢复页面状态');

    var app = window.FanficApp;
    if(app) {
        // 检查退出前生成器是否正在使用
        var genWasOpen = fanficEl.dataset.genWasOpen === 'true';
        delete fanficEl.dataset.genWasOpen;

        if (genWasOpen) {
            // 生成器之前是打开的恢复页面后重新打开生成器
            // 先确保导航栏状态正确
            document.querySelectorAll('.ff-nav-item').forEach(function(el) {
                el.classList.remove('active');
            });
            var activeNav = document.querySelector('.ff-nav-item[data-tab="' + app.currentTab + '"]');
            if(activeNav) activeNav.classList.add('active');

            app.switchPage(app.currentTab);

            // 延迟打开生成器确保页面渲染完成
            setTimeout(function() {
                app.openGenerator();
            }, 50);
        } else {
            // 正常恢复逻辑：检查是否有任何模态框/子页面打开
            var isAnyModalOpen = false;
            
            // 1. 检查静态ID模态框
            var staticIds = ['ffGeneratorModal', 'ffReaderModal', 'ffSettingsModal', 'ffRewardModal', 'ffPublishModal', 'ffGeneratorDynamic'];
            staticIds.forEach(function(id) {
                var el = document.getElementById(id);
                if (el && window.getComputedStyle(el).display !== 'none') isAnyModalOpen = true;
            });

            // 2. 检查通用子页面类名 (覆盖动态生成的页面如作者详情)
            if (!isAnyModalOpen) {
                var subPages = fanficEl.querySelectorAll('.sub-page');
                for (var i = 0; i < subPages.length; i++) {
                    if (window.getComputedStyle(subPages[i]).display !== 'none') {
                        isAnyModalOpen = true;
                        break;
                    }
                }
            }

            // 只有当没有任何模态框打开时才重置到底层页面
            if (!isAnyModalOpen) {
                document.querySelectorAll('.ff-nav-item').forEach(function(el) {
                    el.classList.remove('active');
                });
                var activeNav = document.querySelector('.ff-nav-item[data-tab="' + app.currentTab + '"]');
                if(activeNav) activeNav.classList.add('active');

                app.switchPage(app.currentTab);
            }
        }

        // 重新绑定导航事件（防止丢失）
        document.querySelectorAll('.ff-nav-item').forEach(function(btn) {
            btn.onclick = function() {
                document.querySelectorAll('.ff-nav-item').forEach(function(el) {
                    el.classList.remove('active');
                });
                btn.classList.add('active');
                app.currentTab = btn.dataset.tab;
                app.switchPage(app.currentTab);
            };
        });
    }

}


                wasHidden = !isVisible;
            }
        });
    });

    observer.observe(fanficEl, { attributes: true, attributeFilter: ['style', 'class'] });
    console.log('[FanficApp] 可见性监听器已启动');
})();
