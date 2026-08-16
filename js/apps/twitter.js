
// ============ Twitter专用工具函数 ============
function Twitter_safeParseJSON(text, type = 'array') {

    try {
        return JSON.parse(text);
    } catch(e) {}

    const pattern = type === 'array' ? /\[[\s\S]*/ : /\{[\s\S]*/;
    const match = text.match(pattern);
    if(!match) return null;

    let cleanJson = match[0]
        .replace(/[\x00-\x1F\x7F]/g, ' ')
        .replace(/,\s*]/g, ']')
        .replace(/,\s*}/g, '}');

    try {
        return JSON.parse(cleanJson);
    } catch(e) {}

    if(type === 'array') {
        let lastValidIndex = 0;
        let braceCount = 0;
        let inString = false;
        let escaped = false;

        for(let i = 0; i < cleanJson.length; i++) {
            const char = cleanJson[i];
            if(escaped) { escaped = false; continue; }
            if(char === '\\') { escaped = true; continue; }
            if(char === '"') { inString = !inString; continue; }
            if(inString) continue;

            if(char === '{') braceCount++;
            if(char === '}') {
                braceCount--;
                if(braceCount === 0) lastValidIndex = i + 1;
            }
        }

        if(lastValidIndex > 0) {
            let truncated = cleanJson.substring(0, lastValidIndex);
            truncated = truncated.replace(/,\s*$/, '') + ']';
            try {
                return JSON.parse(truncated);
            } catch(e) {}
        // 这是现有的 array 截断修复块的结尾
        }
    }

    // object 类型的截断修复逻辑
    if(type === 'object') {
        let lastValidIndex = 0;
        let braceCount = 0;
        let bracketCount = 0;
        let inString = false;
        let escaped = false;
        let lastCommaIndex = -1;
        let lastColonIndex = -1;

        for(let i = 0; i < cleanJson.length; i++) {
            const char = cleanJson[i];
            if(escaped) { escaped = false; continue; }
            if(char === '\\') { escaped = true; continue; }
            if(char === '"') { inString = !inString; continue; }
            if(inString) continue;

            if(char === '{') braceCount++;
            if(char === '}') {
                braceCount--;
                if(braceCount === 0) lastValidIndex = i + 1;
            }
            if(char === '[') bracketCount++;
            if(char === ']') bracketCount--;
            if(char === ',') lastCommaIndex = i;
            if(char === ':') lastColonIndex = i;
        }

        // 如果有未闭合的括号尝试修复
        if(braceCount > 0 || bracketCount > 0) {
            // 策略1：从最后一个逗号处截断
            if(lastCommaIndex > 0) {
                let truncated = cleanJson.substring(0, lastCommaIndex);
                // 补全所有未闭合的括号
                // 重新扫描截断后的字符串
                let bc = 0, bk = 0, inStr = false, esc = false;
                for(let i = 0; i < truncated.length; i++) {
                    const c = truncated[i];
                    if(esc) { esc = false; continue; }
                    if(c === '\\') { esc = true; continue; }
                    if(c === '"') { inStr = !inStr; continue; }
                    if(inStr) continue;
                    if(c === '{') bc++;
                    if(c === '}') bc--;
                    if(c === '[') bk++;
                    if(c === ']') bk--;
                }
                // 补全未闭合的 ] 和 }
                for(let i = 0; i < bk; i++) truncated += ']';
                for(let i = 0; i < bc; i++) truncated += '}';

                try {
                    return JSON.parse(truncated);
                } catch(e) {}
            }

            // 策略2：找最后一个完整的顶层键值对
            // 扫描找到每个顶层逗号的位置
            let topLevelCommas = [];
            let bc2 = 0, bk2 = 0, inStr2 = false, esc2 = false;
            for(let i = 0; i < cleanJson.length; i++) {
                const c = cleanJson[i];
                if(esc2) { esc2 = false; continue; }
                if(c === '\\') { esc2 = true; continue; }
                if(c === '"') { inStr2 = !inStr2; continue; }
                if(inStr2) continue;
                if(c === '{') bc2++;
                if(c === '}') bc2--;
                if(c === '[') bk2++;
                if(c === ']') bk2--;
                // 顶层逗号：brace深度为1（在最外层对象内）且bracket深度为0
                if(c === ',' && bc2 === 1 && bk2 === 0) {
                    topLevelCommas.push(i);
                }
            }

            // 从最后一个顶层逗号往前尝试
            for(let ci = topLevelCommas.length - 1; ci >= 0; ci--) {
                let truncated = cleanJson.substring(0, topLevelCommas[ci]) + '}';
                try {
                    return JSON.parse(truncated);
                } catch(e) { continue; }
            }
        }

        // 策略3：如果lastValidIndex找到了完整对象
        if(lastValidIndex > 0) {
            let truncated = cleanJson.substring(0, lastValidIndex);
            try {
                return JSON.parse(truncated);
            } catch(e) {}
        }
    }

    console.error('[Twitter_Twitter_Twitter_safeParseJSON] 解析失败');
    return null;

}
function Twitter_formatCount(num) {
    if (num === undefined || num === null) return '0';
    num = parseInt(num) || 0;
    if (num < 1000) return String(num);
    if (num < 10000) return (num / 1000).toFixed(1) + 'k';
    if (num < 1000000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    if (num < 10000000) return (num / 1000000).toFixed(1) + 'M';
    return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
}

function Twitter_showToast(message, type = 'info', duration = 3000) {

    const existingToast = document.getElementById('tTwitterToast');
    if(existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.id = 'tTwitterToast';

    const bgColors = {
        success: '#00ba7c',
        error: '#f4212e',
        info: '#1d9bf0'
    };

    toast.style.cssText = `
        position: fixed;
        bottom: 80px;
        left: 50%;
        transform: translateX(-50%);
        background: ${bgColors[type] || bgColors.info};
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        z-index: 9999;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    toast.innerText = message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

function Twitter_setButtonLoading(btn, loading, originalContent = '') {

    if(!btn) return;
    if(loading) {
        btn.dataset.originalContent = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        btn.disabled = true;
        btn.style.opacity = '0.7';
        btn.style.pointerEvents = 'none';
    } else {
        btn.innerHTML = originalContent || btn.dataset.originalContent || btn.innerHTML;
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.style.pointerEvents = 'auto';
    }
}

// ============ 原有代码开始 ============

/*
   📍 位置：class TwitterStore
   🛠️ 操作：完全替换整个类
   💡 作用：将存储逻辑接入 IndexedDB 防止数据覆盖
*/
class TwitterStore {
    constructor() {
        this._cache = null;
        this.ready = this.init();
    }

    async init() {
        try {
            this._cache = await window.db.getData('twitter_data');
        } catch(e) {
            console.warn('[TwitterStore] db.getData失败:', e);
            this._cache = null;
        }

        if(!this._cache) {
            try {
                const raw = typeof window.getSharedData === 'function' ? window.getSharedData('twitter_data') : null;
                if(raw && typeof raw === 'object' && raw.accounts) {
                    // 只有确认是有效数据才迁移
                    this._cache = typeof raw === 'string' ? JSON.parse(raw) : raw;
                    await this.save();
                } else if(raw && typeof raw === 'string') {
                    const parsed = JSON.parse(raw);
                    if(parsed && parsed.accounts) {
                        this._cache = parsed;
                        await this.save();
                    }
                }
            } catch(e) {
                console.error('[TwitterStore] 迁移失败:', e);
                this._cache = null;
            }
        }

        // 关键：检查 _cache 是否有效（必须有 accounts 数组）
        if(!this._cache || !this._cache.accounts || !Array.isArray(this._cache.accounts) || this._cache.accounts.length === 0) {
            this._cache = {
                currentAccountId: 'main',
                accounts: [
                    { id: 'main', name: '我', handle: '@me', avatar: '', bio: 'Hello World', following: 10, followers: 5, verified: false }
                ],
                tweets: [], dms: [], userReplies: [], userLikes: [], userRetweets: [],
                communities: [], notifications: [], profileReplies: [], profileLiked: [],
                profileInfos: {},
                accountSettings: {
                    'main': { worldSetting: '现代社会', npcs: [], boundRoles: [], enabledRoles: [], followingList: [], postMemory: 0, memorySummary: '', softwareMemorySharing: true }
                },
                globalSettings: { syncedAccounts: [] },
                followerDeltas: {}, cachedTrends: [], drafts: [], searchHistory: [],
                blockedUsers: [], mutedUsers: [], darkMode: false, polls: {}
            };
            await this.save();
        }
    }


    get() {
        return this._cache || { accounts: [], tweets: [], dms: [] };
    }

    set(data) {
        this._cache = data;
        this.save();
    }
    
async save() {
    // ★ 修复：先按时间倒序排列再保留最新的 300 条（而非最旧的）
    if(this._cache.tweets && this._cache.tweets.length > 300) {
        this._cache.tweets.sort((a, b) => (b.time || 0) - (a.time || 0));
        this._cache.tweets = this._cache.tweets.slice(0, 300);
    }
    await window.db.saveData('twitter_data', this._cache);
    console.log('🐦 Twitter 数据已保存 (IndexedDB)');
}


    update(fn) {
        fn(this._cache);
        this.save();
    }
}


class TwitterApp {
    constructor() {
        this.store = new TwitterStore();
        this.currentDmTab = 'friends'; // friends, requests
        
        // ↓↓↓ 新增属性 ↓↓↓
        this.lastTapTime = 0;
        this.touchStartY = 0;
        this.isPulling = false;
        
        this.store.ready.then(() => {
            this.cleanupCorruptedProfileData();
            this.initUI();
        }).catch(err => {
            console.error('[TwitterApp] Store初始化失败使用应急数据启动:', err);
            // 应急：确保 _cache 至少有基本结构
            if(!this.store._cache || !this.store._cache.accounts) {
                this.store._cache = {
                    currentAccountId: 'main',
                    accounts: [
                        { id: 'main', name: '我', handle: '@me', avatar: '', bio: 'Hello World', following: 0, followers: 0, verified: false }
                    ],
                    tweets: [], dms: [], userReplies: [], userLikes: [], userRetweets: [],
                    communities: [], notifications: [], profileReplies: [], profileLiked: [],
                    profileInfos: {},
                    accountSettings: {
                        'main': { worldSetting: '现代社会', npcs: [], boundRoles: [], enabledRoles: [], followingList: [], postMemory: 0, memorySummary: '', softwareMemorySharing: true }
                    },
                    globalSettings: { syncedAccounts: [] },
                    followerDeltas: {}, cachedTrends: [], drafts: [], searchHistory: [],
                    blockedUsers: [], mutedUsers: [], darkMode: false, polls: {}
                };
            }
            try { this.cleanupCorruptedProfileData(); } catch(e2) { console.warn(e2); }
            this.initUI();
        });

    }
// 获取当前账号的设置
// 获取某个handle的动态粉丝数
// ====== 安全获取 QQ 数据（多重降级保护） ======
async safeGetQQData() {
    let qqData = null;

    // 策略1：首选保镖函数
    if(typeof window.getLatestQQData === 'function') {
        try {
            qqData = await window.getLatestQQData();
        } catch(e) {
            console.warn('[Twitter safeGetQQData] getLatestQQData 调用失败:', e);
        }
    }

    // 策略2：降级到 getSharedData
    if(!qqData || !qqData.friends) {
        if(typeof window.getSharedData === 'function') {
            try {
                const raw = window.getSharedData('qq_data');
                if(raw && typeof raw === 'string') {
                    qqData = JSON.parse(raw);
                } else if(raw && typeof raw === 'object') {
                    qqData = raw;
                }
            } catch(e) {
                console.warn('[Twitter safeGetQQData] getSharedData 降级失败:', e);
            }
        }
    }

    // 策略3：降级到 IndexedDB 直读
    if(!qqData || !qqData.friends) {
        if(window.db && typeof window.db.getData === 'function') {
            try {
                qqData = await window.db.getData('qq_data');
            } catch(e) {
                console.warn('[Twitter safeGetQQData] db.getData 降级失败:', e);
            }
        }
    }

    // 策略4：降级到 localStorage
    if(!qqData || !qqData.friends) {
        try {
            const raw = localStorage.getItem('qq_data');
            if(raw) qqData = JSON.parse(raw);
        } catch(e) {
            console.warn('[Twitter safeGetQQData] localStorage 降级失败:', e);
        }
    }

    // 最终兜底：返回空结构防止后续代码崩溃
    if(!qqData) qqData = {};
    if(!qqData.friends) qqData.friends = [];

    console.log(`[Twitter safeGetQQData] 成功获取 ${qqData.friends.length} 个QQ好友`);
    return qqData;
}


// 一次性清理被污染的角色主页数据
cleanupCorruptedProfileData() {
    const data = this.store.get();
    if(data._profileDataCleaned) return; // 只执行一次

    let needsClean = false;

    // 检查是否有accountId为当前用户ID但是isAI=true且aiHandle存在的推文
    // 这些是错误地用用户accountId保存的角色推文
    const accountIds = data.accounts.map(a => a.id);

    const corruptedTweets = data.tweets.filter(t => {
        if(!t.isAI) return false;
        if(!t.aiHandle) return false;
        // 如果accountId是某个真实账号的ID，但这是AI推文说明被污染了
        if(accountIds.includes(t.accountId) && !t.accountId.startsWith('__profile_')) {
            // 检查是不是时间线生成的正常推文（这些应该保留）
            // 角色主页生成的推文ID以'pt'开头
            if(t.id && t.id.startsWith('pt')) return true;
        }
        return false;
    });

    if(corruptedTweets.length > 0) {
        needsClean = true;
        console.log(`[Twitter Cleanup] 发现 ${corruptedTweets.length} 条被污染的角色主页推文正在修复...`);

        this.store.update(d => {
            corruptedTweets.forEach(ct => {
                const tweet = d.tweets.find(t => t.id === ct.id);
                if(tweet) {
                    // 修复accountId
                    tweet.accountId = '__profile_' + tweet.aiHandle;
                }
            });
        });
    }

    // 标记已清理
    this.store.update(d => {
        d._profileDataCleaned = true;
    });

    if(needsClean) {
        console.log('[Twitter Cleanup] 清理完成');
    }
}
// 获取某个handle的动态粉丝数
getFollowerCount(handle) {
    const data = this.store.get();
    // 优先从profileInfos读取
    const savedInfo = (data.profileInfos || {})[handle];
    if(savedInfo && savedInfo.followers !== undefined) return savedInfo.followers;
    // 如果是自己的账号
    const acc = data.accounts.find(a => a.handle === handle);
    if(acc) return acc.followers || 0;
    return 0;
}

// 获取某个handle的关注数
getFollowingCount(handle) {
    const data = this.store.get();
    const savedInfo = (data.profileInfos || {})[handle];
    if(savedInfo && savedInfo.following !== undefined) return savedInfo.following;
    const acc = data.accounts.find(a => a.handle === handle);
    if(acc) return acc.following || 0;
    return 0;
}
// 获取所有保留的handle（用户+角色），NPC禁止使用这些handle
getReservedHandles() {
    const data = this.store.get();
    const reserved = new Set();

    // 所有账号的handle
    data.accounts.forEach(a => {
        if(a.handle) reserved.add(a.handle.toLowerCase());
        // 也把账号名加进去（用于name匹配）
    });
    reserved.add('@me');
    reserved.add('@user');

    // ★ 收集【所有账号】的绑定角色和开启角色handle（不仅是当前账号）
    if(data.accountSettings) {
        for(const accId in data.accountSettings) {
            const accSettings = data.accountSettings[accId];
            (accSettings.boundRoles || []).forEach(b => {
                if(b.twitterHandle) reserved.add(b.twitterHandle.toLowerCase());
            });
            (accSettings.enabledRoles || []).forEach(b => {
                if(b.twitterHandle) reserved.add(b.twitterHandle.toLowerCase());
            });
        }
    }

    return reserved;
}

// 获取所有账号的禁止信息（用于prompt中防止NPC冒充任何用户）
getAllAccountForbiddenInfo() {
    const data = this.store.get();
    const forbidden = {
        names: new Set(),
        handles: new Set()
    };

    data.accounts.forEach(a => {
        if(a.name) forbidden.names.add(a.name);
        if(a.handle) forbidden.handles.add(a.handle);
    });

    forbidden.names.add('我');
    forbidden.names.add('me');
    forbidden.names.add('user');
    forbidden.names.add('用户');
    forbidden.handles.add('@me');
    forbidden.handles.add('@user');

    return {
        nameList: Array.from(forbidden.names).join('、'),
        handleList: Array.from(forbidden.handles).join('、'),
        accountDetails: data.accounts.map(a => `${a.name}(${a.handle})`).join('、')
    };
}

// 获取已知NPC的 name→handle 映射（让AI复用已有handle保持一致）
getKnownNPCContext() {
    const data = this.store.get();
    const reserved = this.getReservedHandles();
    const mapping = {};

    // 从profileInfos收集
    for(const handle in (data.profileInfos || {})) {
        const info = data.profileInfos[handle];
        if(info && info.name && !reserved.has(handle.toLowerCase())) {
            mapping[info.name] = handle;
        }
    }

    // 从推文收集（profileInfos里没有的补充）
    (data.tweets || []).forEach(t => {
        if(t.isAI && t.aiName && t.aiHandle && !reserved.has(t.aiHandle.toLowerCase())) {
            if(!mapping[t.aiName]) {
                mapping[t.aiName] = t.aiHandle;
            }
        }
    });

    return mapping;
}

// 检查handle是否与保留handle冲突
isHandleReserved(handle) {
    if(!handle) return true;
    const reserved = this.getReservedHandles();
    return reserved.has(handle.toLowerCase());
}

// 更新某个handle的粉丝数增减
updateFollowerDelta(handle, delta) {
    this.store.update(d => {
        if(!d.profileInfos) d.profileInfos = {};
        if(d.profileInfos[handle]) {
            d.profileInfos[handle].followers = Math.max(0, (d.profileInfos[handle].followers || 0) + delta);
        }
        // 也更新accounts中的
        const acc = d.accounts.find(a => a.handle === handle);
        if(acc) {
            acc.followers = Math.max(0, (acc.followers || 0) + delta);
        }
    });
}

getCurrentSettings() {
    const data = this.store.get();
    const accountId = data.currentAccountId;

    // 兼容旧数据：如果没有accountSettings，从旧的settings迁移
    if(!data.accountSettings) {
        data.accountSettings = {};
    }

    if(!data.accountSettings[accountId]) {
        // 如果当前账号没有设置创建默认设置或从旧settings迁移
data.accountSettings[accountId] = data.settings ? {...data.settings} : {
    worldSetting: '现代社会',
    npcs: [],
    boundRoles: [],
    enabledRoles: [],
    followingList: [],
    postMemory: 0,
    memorySummary: '',
    softwareMemorySharing: true
};

        this.store.set(data);
    }

    return data.accountSettings[accountId];
}

// 更新当前账号的设置
updateCurrentSettings(updateFn) {
    this.store.update(d => {
        const accountId = d.currentAccountId;
        if(!d.accountSettings) d.accountSettings = {};
        if(!d.accountSettings[accountId]) {
d.accountSettings[accountId] = {
    worldSetting: '现代社会',
    npcs: [],
    boundRoles: [],
    enabledRoles: [],
    followingList: [],
    postMemory: 0,
    memorySummary: '',
    softwareMemorySharing: true
};

        }
        updateFn(d.accountSettings[accountId]);
    });
}

    initUI() {
        // 防止FAB重复创建
        const existingFab = document.getElementById('tFab');
        if(existingFab) {
            existingFab.onclick = () => this.openPostModal();
        }

        // Check Phone Check Mode
        if (window.System && window.System.isPhoneCheckMode) {
            if(!document.getElementById('tGenActivityBtn')) {
                const btn = document.createElement('div');
                btn.id = 'tGenActivityBtn';
                btn.className = 'ff-fab';
                btn.style.bottom = '80px';
                btn.style.background = '#1d9bf0';
                btn.innerHTML = '<i class="fas fa-magic"></i>';
                btn.onclick = () => this.generateActivity();
                document.getElementById('twitterApp').appendChild(btn);
            }
        }

        if(!document.querySelector('.t-drawer')) {
            const drawer = document.createElement('div');
            drawer.className = 't-drawer';
            drawer.id = 'tDrawer';
            drawer.innerHTML = `
                <div class="t-drawer-header">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div class="t-drawer-avatar" id="drawerAvatar"></div>
                        <div class="t-account-switcher-icon" id="btnSwitchAccount"><i class="fas fa-ellipsis-v"></i></div>
                    </div>
                    <div class="t-drawer-name" id="drawerName">Name</div>
                    <div class="t-drawer-handle" id="drawerHandle">@handle</div>
                    <div class="t-drawer-stats">
                        <span><b id="drawerFollowing">0</b> Following</span>
                        <span><b id="drawerFollowers">0</b> Followers</span>
                    </div>
                </div>
                <div class="t-drawer-menu">
                    <div class="t-drawer-item" id="btnProfile"><i class="far fa-user"></i> Profile</div>
                    <div class="t-drawer-item"><i class="fas fa-list"></i> Lists</div>
                    <div class="t-drawer-item"><i class="far fa-bookmark"></i> Bookmarks</div>
                    <div class="t-drawer-item" id="btnSettings"><i class="fas fa-cog"></i> Settings</div>
                </div>
                <div class="t-drawer-footer">
                    <i class="fas fa-lightbulb"></i>
                    <i class="fas fa-qrcode"></i>
                </div>
                
                <div id="tAccountSwitcher" style="display:none; position:absolute; top:60px; right:10px; background:white; border:1px solid #eee; border-radius:10px; box-shadow:0 2px 10px rgba(0,0,0,0.1); width:200px; z-index:10;">
                    <div id="tAccountList" style="max-height:200px; overflow-y:auto;"></div>
                    <div class="t-drawer-item" id="btnAddAccount" style="border-top:1px solid #eee;"><i class="fas fa-plus"></i> Add existing account</div>
                </div>
            `;
const overlay = document.createElement('div');
overlay.className = 't-drawer-overlay';
overlay.id = 'tDrawerOverlay';
overlay.style.display = 'none';          // ← 新增：初始必须隐藏
overlay.style.pointerEvents = 'none';    // ← 新增：双保险阻止穿透
overlay.onclick = () => this.closeDrawer();

            
            document.getElementById('twitterApp').appendChild(overlay);
            document.getElementById('twitterApp').appendChild(drawer);
        }

        if(!document.getElementById('tDmWindow')) {
            const dmWin = document.createElement('div');
            dmWin.id = 'tDmWindow';
                dmWin.style.display = 'none';    // ← 新增：初始必须隐藏

            dmWin.className = 't-dm-window';
            dmWin.innerHTML = `
                <div class="t-dm-header">
                    <div class="t-dm-back" id="closeDmWin"><i class="fas fa-arrow-left"></i></div>
                    <div class="t-dm-header-info">
                        <div class="t-dm-header-name" id="dmHeaderName">Name</div>
                        <div class="t-dm-header-handle" id="dmHeaderHandle">@handle</div>
                    </div>
                    <div class="t-header-icon" id="btnGenDmReply"><i class="fas fa-magic"></i></div>
                </div>
                <div class="t-dm-messages" id="dmMessages"></div>
<div class="t-dm-input">
    <i class="far fa-image" id="dmImageBtn" style="color:#1d9bf0;font-size:20px;cursor:pointer;"></i>
    <i class="fas fa-dollar-sign" id="dmTransferBtn" style="color:#00ba7c;font-size:20px;cursor:pointer;margin-left:10px;"></i>
    <input type="text" id="dmInput" placeholder="Start a message" style="flex:1;">
    <div class="t-dm-send" id="dmSendBtn"><i class="fas fa-paper-plane"></i></div>
</div>

            `;
            document.getElementById('twitterApp').appendChild(dmWin);
            
            document.getElementById('closeDmWin').onclick = () => dmWin.style.display = 'none';
            document.getElementById('btnGenDmReply').onclick = () => this.generateDMReply();
            document.getElementById('dmSendBtn').onclick = () => this.sendDM();
            document.getElementById('dmTransferBtn').onclick = () => this.openDMTransfer();
document.getElementById('dmImageBtn').onclick = () => this.sendDMImage();

            document.getElementById('dmInput').onkeydown = (e) => { if(e.key === 'Enter') this.sendDM(); };
        }

        // Tweet Detail Modal
        if(!document.getElementById('tTweetDetail')) {
            const detail = document.createElement('div');
            detail.id = 'tTweetDetail';
            detail.className = 'sub-page';
            detail.style.display = 'none';
            detail.style.zIndex = '100';


            detail.innerHTML = `
                <div class="sub-header">
                    <button class="back-btn" id="closeTweetDetail"><i class="fas fa-arrow-left"></i></button>
                    <span class="sub-title">Tweet</span>
                </div>
                <div id="tDetailContent" style="overflow-y:auto; height:calc(100% - 50px);"></div>
<div style="padding:12px 15px; background:var(--tw-bg); border-top:1px solid var(--tw-border); display:flex; gap:10px; align-items:center;">
    <input id="tweetReplyInput" style="flex:1; padding:12px 16px; border:2px solid var(--tw-border); border-radius:24px; font-size:15px; outline:none; background:var(--tw-bg); color:var(--tw-text); transition:border-color 0.2s;" placeholder="发表你的回复" onfocus="this.style.borderColor='#1d9bf0'" onblur="this.style.borderColor=''">
    <button id="tweetReplyBtn" class="send-btn" style="background:#1d9bf0;border-radius:24px;padding:10px 20px;font-size:15px;">Reply</button>
</div>

            `;
            document.getElementById('twitterApp').appendChild(detail);
            document.getElementById('closeTweetDetail').onclick = () => detail.style.display = 'none';
        }

        // Ensure Post Modal exists and has correct structure (Fix missing button issue)
        const existingPostModal = document.getElementById('tPostModal');
        if(existingPostModal) existingPostModal.remove();
        
        const postModal = document.createElement('div');
        postModal.id = 'tPostModal';
        postModal.className = 'sub-page';
        postModal.style.display = 'none';
        postModal.style.zIndex = '70'; // Higher z-index
postModal.innerHTML = `
    <div class="sub-header" style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
        <button class="back-btn" id="closeTPost"><i class="fas fa-arrow-left"></i></button>

                <button class="send-btn" id="doTPost" style="background:#1d9bf0; color:white; border:none; border-radius:20px; padding:5px 15px; font-weight:bold;">发布</button>
            </div>
            <div style="padding:15px;">
                <textarea id="tPostInput" placeholder="有什么新鲜事？" style="width:100%; height:120px; border:none; outline:none; font-size:18px; resize:none; font-family:inherit;"></textarea>
                <div id="tMentionSuggestions" style="display:none; border:1px solid #cfd9de; border-radius:12px; max-height:150px; overflow-y:auto; margin-top:10px;"></div>
                                <div style="display:flex; gap:12px; margin-top:15px; padding-top:15px; border-top:1px solid var(--tw-border); align-items:center; position:relative;">
                    <i class="far fa-image" style="color:var(--tw-accent); font-size:20px; cursor:pointer;" id="tPostImageBtn" title="添加图片"></i>
                    <i class="fas fa-at" style="color:var(--tw-accent); font-size:20px; cursor:pointer;" id="tPostMentionBtn" title="@用户"></i>
                    <i class="fas fa-hashtag" style="color:var(--tw-accent); font-size:20px; cursor:pointer;" id="tPostHashtagBtn" title="添加话题"></i>
                    <i class="far fa-smile" style="color:var(--tw-accent); font-size:20px; cursor:pointer;" id="tPostEmojiBtn" title="表情"></i>
                    <i class="fas fa-poll" style="color:var(--tw-accent); font-size:20px; cursor:pointer;" id="tPostPollBtn" title="投票"></i>
                    <i class="far fa-clock" style="color:var(--tw-accent); font-size:20px; cursor:pointer;" id="tPostDraftBtn" title="草稿"></i>
                    <div style="margin-left:auto;" id="charCountRing">
                        <div class="char-count-ring">
                            <svg><circle class="bg"/><circle class="fg"/></svg>
                        </div>
                    </div>
                </div>

                </div>
            </div>


        `;
        document.getElementById('twitterApp').appendChild(postModal);
        document.getElementById('closeTPost').onclick = () => postModal.style.display = 'none';
        document.getElementById('doTPost').onclick = () => this.createPost();

// Update Header with Gen Button
const header = document.querySelector('.t-header');
if(header) {
    header.innerHTML = `
        <div class="t-avatar-small" id="tAvatarSmall"></div>
        <div class="t-logo">X</div>
        <div style="display:flex;gap:15px;margin-left:auto;">
            <div class="t-header-icon" id="tHeaderDarkMode" title="切换深色模式"><i class="fas fa-moon"></i></div>
            <div class="t-header-icon" id="tHeaderSettings"><i class="fas fa-cog"></i></div>
        </div>
        <div class="account-switcher" id="accountSwitcher"><div id="accountList"></div></div>
    `;
    const headerSettingsBtn = document.getElementById('tHeaderSettings');
    if(headerSettingsBtn) headerSettingsBtn.onclick = () => { this.closeDrawer(); this.openSettings(); };
    const headerDarkModeBtn = document.getElementById('tHeaderDarkMode');
    if(headerDarkModeBtn) headerDarkModeBtn.onclick = () => this.toggleDarkMode();
    const avatarSmall = document.getElementById('tAvatarSmall');
    if(avatarSmall) avatarSmall.onclick = () => this.openDrawer();
} else {
    console.warn('[Twitter] .t-header element not found, header init skipped but continuing bindEvents');
}

// ★ 以下事件绑定不再因 header 缺失而中断

document.querySelectorAll('.t-nav-item').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.t-nav-item').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.t-tab-page').forEach(el => el.classList.remove('active'));
        btn.classList.add('active');
        const tabId = btn.dataset.tab;
        const tabPage = document.getElementById(tabId);
        if(tabPage) {
            tabPage.classList.add('active');
        }
        if(tabId === 't-home') this.renderHome();
        if(tabId === 't-search') this.renderSearch();
        if(tabId === 't-communities') this.renderCommunities();
        if(tabId === 't-notifications') this.renderNotifications();
        if(tabId === 't-messages') this.renderDMs();
    };
});

const btnProfile = document.getElementById('btnProfile');
if(btnProfile) btnProfile.onclick = () => { this.closeDrawer(); this.renderProfile('me'); };

// Lists功能
const listsBtn = document.querySelector('.t-drawer-menu .t-drawer-item:nth-child(2)');
if(listsBtn) {
    listsBtn.onclick = () => { this.closeDrawer(); this.openLists(); };
}
// Bookmarks功能
const bookmarksBtn = document.querySelector('.t-drawer-menu .t-drawer-item:nth-child(3)');
if(bookmarksBtn) {
    bookmarksBtn.onclick = () => { this.closeDrawer(); this.openBookmarks(); };
}

const btnSettings = document.getElementById('btnSettings');
if(btnSettings) btnSettings.onclick = () => { this.closeDrawer(); this.openSettings(); };

const btnSwitchAccount = document.getElementById('btnSwitchAccount');
if(btnSwitchAccount) {
    btnSwitchAccount.onclick = (e) => {
        e.stopPropagation();
        const switcher = document.getElementById('tAccountSwitcher');
        if(switcher) {
            switcher.style.display = switcher.style.display === 'none' ? 'block' : 'none';
            this.renderAccountList();
        }
    };
}

const btnAddAccount = document.getElementById('btnAddAccount');
if(btnAddAccount) btnAddAccount.onclick = () => this.addAccount();

const fab = document.getElementById('tFab');
if(fab) fab.onclick = () => this.openPostModal();

// Communities Tab Events - ★ 加了空值保护防止崩溃
const communityGenBtn = document.getElementById('tCommunityGenBtn');
if(communityGenBtn) communityGenBtn.onclick = () => this.generateCommunity();

const communitySearchBtn = document.getElementById('tCommunitySearchBtn');
if(communitySearchBtn) communitySearchBtn.onclick = () => this.searchCommunity();


        this.renderHome();
           this.updateHeaderAvatar();
        // ↓↓↓ 新增初始化 ↓↓↓
        this.initPullToRefresh();
        this.initDarkMode();
        this.updateNavBadges();

    }

    openDrawer() {
        const data = this.store.get();
        const acc = data.accounts.find(a => a.id === data.currentAccountId);
        
        document.getElementById('drawerName').innerText = acc.name;
        document.getElementById('drawerHandle').innerText = acc.handle;
        document.getElementById('drawerFollowing').innerText = acc.following;
        document.getElementById('drawerFollowers').innerText = this.getFollowerCount(acc.handle);

        
        window.db.getImage(acc.avatar).then(url => {
            document.getElementById('drawerAvatar').style.backgroundImage = `url('${url || 'https://picsum.photos/100/100'}')`;
        });

document.getElementById('tDrawer').classList.add('open');
const overlayEl = document.getElementById('tDrawerOverlay');
overlayEl.classList.add('open');
overlayEl.style.display = 'block';         // ← 新增
overlayEl.style.pointerEvents = 'auto';    // ← 新增

    }

closeDrawer() {
    document.getElementById('tDrawer').classList.remove('open');
    const overlayEl = document.getElementById('tDrawerOverlay');
    overlayEl.classList.remove('open');
    overlayEl.style.display = 'none';          // ← 新增
    overlayEl.style.pointerEvents = 'none';    // ← 新增
}


    async updateHeaderAvatar() {
        const data = this.store.get();
        const acc = data.accounts.find(a => a.id === data.currentAccountId);
        let avatar = acc.avatar;
        if(avatar && avatar.startsWith('img_')) avatar = await window.db.getImage(avatar);
        document.getElementById('tAvatarSmall').style.backgroundImage = `url('${avatar || 'https://picsum.photos/50/50'}')`;
    }
// ===== 骨架屏 =====
showSkeleton(container, count = 5) {
    container.innerHTML = '';
    for(let i = 0; i < count; i++) {
        const s = document.createElement('div');
        s.className = 'skeleton-tweet';
        s.innerHTML = `
            <div class="skeleton skeleton-avatar"></div>
            <div class="skeleton-content">
                <div class="skeleton skeleton-line short"></div>
                <div class="skeleton skeleton-line long"></div>
                <div class="skeleton skeleton-line medium"></div>
                ${i % 3 === 0 ? '<div class="skeleton skeleton-line img"></div>' : ''}
            </div>
        `;
        container.appendChild(s);
    }
}

// ===== 图片灯箱 =====
openImageLightbox(images, startIndex = 0) {
    const existing = document.querySelector('.tw-lightbox');
    if(existing) existing.remove();

    let currentIndex = startIndex;

    const lightbox = document.createElement('div');
    lightbox.className = 'tw-lightbox';

    const updateImage = async () => {
        let url = images[currentIndex];
        if(url && url.startsWith('img_')) url = await window.db.getImage(url);
        lightbox.querySelector('.lb-img').src = url;
        const counter = lightbox.querySelector('.tw-lightbox-counter');
        if(counter) counter.textContent = `${currentIndex + 1} / ${images.length}`;
    };

    lightbox.innerHTML = `
        <div class="tw-lightbox-close"><i class="fas fa-times"></i></div>
        ${images.length > 1 ? '<div class="tw-lightbox-nav prev"><i class="fas fa-chevron-left"></i></div>' : ''}
        <img class="lb-img" src="">
        ${images.length > 1 ? '<div class="tw-lightbox-nav next"><i class="fas fa-chevron-right"></i></div>' : ''}
        ${images.length > 1 ? '<div class="tw-lightbox-counter"></div>' : ''}
    `;

    document.body.appendChild(lightbox);
    requestAnimationFrame(() => lightbox.classList.add('active'));
    updateImage();

    lightbox.querySelector('.tw-lightbox-close').onclick = (e) => {
        e.stopPropagation();
        lightbox.classList.remove('active');
        setTimeout(() => lightbox.remove(), 250);
    };

    lightbox.onclick = (e) => {
        if(e.target === lightbox) {
            lightbox.classList.remove('active');
            setTimeout(() => lightbox.remove(), 250);
        }
    };

    const prevBtn = lightbox.querySelector('.prev');
    const nextBtn = lightbox.querySelector('.next');
    if(prevBtn) prevBtn.onclick = (e) => { e.stopPropagation(); currentIndex = (currentIndex - 1 + images.length) % images.length; updateImage(); };
    if(nextBtn) nextBtn.onclick = (e) => { e.stopPropagation(); currentIndex = (currentIndex + 1) % images.length; updateImage(); };

    // 触摸滑动切换
    let touchX = 0;
    lightbox.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; });
    lightbox.addEventListener('touchend', (e) => {
        const diff = e.changedTouches[0].clientX - touchX;
        if(Math.abs(diff) > 60 && images.length > 1) {
            currentIndex = diff > 0 ? (currentIndex - 1 + images.length) % images.length : (currentIndex + 1) % images.length;
            updateImage();
        }
    });
}

// ===== 暗色模式 =====
initDarkMode() {
    const data = this.store.get();
    if(data.darkMode) {
        document.getElementById('twitterApp').classList.add('dark-mode');
    }
}

toggleDarkMode() {
    const app = document.getElementById('twitterApp');
    const isDark = app.classList.toggle('dark-mode');
    this.store.update(d => { d.darkMode = isDark; });
    Twitter_showToast(isDark ? '已切换到深色模式' : '已切换到浅色模式', 'info');
}

// ===== 下拉刷新 =====
initPullToRefresh() {
    const content = document.querySelector('.t-content');
    if(!content) return;

    let startY = 0;
    let pulling = false;

    content.addEventListener('touchstart', (e) => {
        if(content.scrollTop <= 0) {
            startY = e.touches[0].clientY;
            pulling = true;
        }
    }, { passive: true });

    content.addEventListener('touchmove', (e) => {
        if(!pulling) return;
        const diff = e.touches[0].clientY - startY;
        const ptr = document.querySelector('.pull-to-refresh');
        if(ptr && diff > 0 && diff < 120) {
            ptr.classList.add('pulling');
            ptr.innerHTML = diff > 60
                ? '<i class="fas fa-arrow-up"></i> 释放刷新'
                : '<i class="fas fa-arrow-down"></i> 下拉刷新';
        }
    }, { passive: true });

    content.addEventListener('touchend', (e) => {
        if(!pulling) return;
        pulling = false;
        const diff = e.changedTouches[0].clientY - startY;
        const ptr = document.querySelector('.pull-to-refresh');
        if(ptr && diff > 60) {
            ptr.innerHTML = '<i class="fas fa-spinner fa-spin ptr-spinner"></i> 刷新中...';
            ptr.classList.add('refreshing');
            setTimeout(() => {
                this.generateTimeline(this.currentHomeTab === 'following' ? 'following' : 'recommend');
                ptr.classList.remove('pulling', 'refreshing');
            }, 800);
        } else if(ptr) {
            ptr.classList.remove('pulling');
        }
    });
}

// ===== 导航角标 =====
updateNavBadges() {
    const data = this.store.get();
    const unreadNotifs = (data.notifications || []).filter(n => !n.read && (!n.accountId || n.accountId === data.currentAccountId)).length;
    const unreadDMs = (data.dms || []).filter(dm =>
        (!dm.accountId || dm.accountId === data.currentAccountId) &&
        dm.messages.some(m => m.sender === 'them' && !m.read)
    ).length;

    // 通知角标
    const notifNav = document.querySelector('[data-tab="t-notifications"]');
    if(notifNav) {
        let badge = notifNav.querySelector('.nav-badge');
        if(!badge) {
            badge = document.createElement('span');
            badge.className = 'nav-badge';
            notifNav.appendChild(badge);
        }
        if(unreadNotifs > 0) {
            badge.textContent = unreadNotifs > 99 ? '99+' : unreadNotifs;
            badge.classList.add('show');
        } else {
            badge.classList.remove('show');
        }
    }

    // 私信角标
    const dmNav = document.querySelector('[data-tab="t-messages"]');
    if(dmNav) {
        let badge = dmNav.querySelector('.nav-badge');
        if(!badge) {
            badge = document.createElement('span');
            badge.className = 'nav-badge';
            dmNav.appendChild(badge);
        }
        if(unreadDMs > 0) {
            badge.textContent = unreadDMs > 99 ? '99+' : unreadDMs;
            badge.classList.add('show');
        } else {
            badge.classList.remove('show');
        }
    }
}

// ===== 双击点赞 =====
handleDoubleTap(t, div) {
    const now = Date.now();
    if(now - this.lastTapTime < 300) {
        // 双击
        const likeBtn = div.querySelector('.like-btn');
        if(likeBtn && !likeBtn.classList.contains('liked')) {
            likeBtn.click();
        }
        // 爱心动画
        const heart = document.createElement('div');
        heart.className = 'double-tap-heart';
        heart.innerHTML = '<i class="fas fa-heart"></i>';
        div.style.position = 'relative';
        div.appendChild(heart);
        setTimeout(() => heart.remove(), 900);
        // 粒子效果
        this.showLikeParticles(div);
    }
    this.lastTapTime = now;
}

// ===== 点赞粒子 =====
showLikeParticles(element) {
    const rect = element.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#f91880', '#ff6b6b', '#ffa07a', '#ff69b4', '#ff1493'];

    for(let i = 0; i < 12; i++) {
        const particle = document.createElement('div');
        particle.className = 'like-particle';
        particle.style.left = cx + 'px';
        particle.style.top = cy + 'px';
        particle.style.background = colors[Math.floor(Math.random() * colors.length)];
        particle.style.position = 'fixed';
        particle.style.zIndex = '9999';

        const angle = (Math.PI * 2 / 12) * i;
        const dist = 40 + Math.random() * 50;
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist - 30;

        particle.style.setProperty('--tx', tx + 'px');
        particle.style.setProperty('--ty', ty + 'px');
        particle.style.animation = `none`;

        document.body.appendChild(particle);

        requestAnimationFrame(() => {
            particle.style.transition = 'transform 0.6s ease-out, opacity 0.6s ease-out';
            particle.style.transform = `translate(${tx}px, ${ty}px) scale(0)`;
            particle.style.opacity = '0';
        });

        setTimeout(() => particle.remove(), 700);
    }
}

// ===== Emoji 选择器 =====
openEmojiPicker(targetInputId) {
    const existing = document.querySelector('.tw-emoji-picker');
    if(existing) { existing.remove(); return; }

    const emojis = {
        '😀': ['😀','😂','🤣','😊','😍','🥰','😘','😜','🤔','😏','😢','😭','😤','🤯','🥺','😱','🤮','🤡','👻','💀','🔥','❤️','💯','✨'],
        '👋': ['👋','👍','👎','👏','🙌','🤝','✌️','🤞','💪','🙏','👀','🧠','💅','🫶','🫡','🫠','🤌','🖕'],
        '🐶': ['🐶','🐱','🐰','🦊','🐻','🐼','🐨','🦁','🐮','🐷','🐸','🐵','🦄','🐝','🦋','🐙'],
        '🍎': ['🍎','🍕','🍔','🍟','🌮','🍜','🍣','🍩','☕','🍺','🍷','🧋','🍰'],
        '⚽': ['⚽','🏀','🎮','🎯','🎵','🎬','📸','💻','📱','🎨'],
        '🚗': ['🚗','✈️','🚀','🌍','🏠','⭐','☀️','🌙','⛈️','🌈','💎','🎁','🏆','⏰']
    };

    const picker = document.createElement('div');
    picker.className = 'tw-emoji-picker show';

    const categories = Object.keys(emojis);
    let currentCat = categories[0];

    const renderGrid = (cat) => {
        const grid = picker.querySelector('.tw-emoji-grid');
        grid.innerHTML = emojis[cat].map(e =>
            `<div class="tw-emoji-item" data-emoji="${e}">${e}</div>`
        ).join('');
    };

    picker.innerHTML = `
        <div class="tw-emoji-categories">
            ${categories.map((c, i) => `<button class="tw-emoji-cat-btn ${i===0?'active':''}" data-cat="${c}">${c}</button>`).join('')}
        </div>
        <div class="tw-emoji-grid"></div>
    `;

    const postModal = document.getElementById('tPostModal');
    if(postModal) postModal.querySelector('[style*="border-top"]').appendChild(picker);

    renderGrid(currentCat);

    picker.querySelectorAll('.tw-emoji-cat-btn').forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            picker.querySelectorAll('.tw-emoji-cat-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderGrid(btn.dataset.cat);
        };
    });

    picker.addEventListener('click', (e) => {
        e.stopPropagation();
        const emoji = e.target.dataset.emoji;
        if(emoji) {
            const input = document.getElementById(targetInputId);
            if(input) {
                const pos = input.selectionStart || input.value.length;
                input.value = input.value.substring(0, pos) + emoji + input.value.substring(pos);
                input.focus();
            }
            picker.remove();
        }
    });

    document.addEventListener('click', function handler(ev) {
        if(!picker.contains(ev.target)) {
            picker.remove();
            document.removeEventListener('click', handler);
        }
    });
}

// ===== 搜索历史 =====
addSearchHistory(query) {
    this.store.update(d => {
        if(!d.searchHistory) d.searchHistory = [];
        d.searchHistory = d.searchHistory.filter(q => q !== query);
        d.searchHistory.unshift(query);
        if(d.searchHistory.length > 10) d.searchHistory = d.searchHistory.slice(0, 10);
    });
}

renderSearchHistory(container) {
    const data = this.store.get();
    const history = data.searchHistory || [];
    if(history.length === 0) return;

    const section = document.createElement('div');
    section.style.cssText = 'border-bottom:1px solid var(--tw-border);';
    section.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 16px;">
            <span style="font-weight:700; font-size:20px;">最近搜索</span>
            <span style="color:var(--tw-accent); cursor:pointer; font-size:14px;" id="clearSearchHistory">清除全部</span>
        </div>
    `;

    history.forEach(q => {
        const item = document.createElement('div');
        item.className = 'search-history-item';
        item.innerHTML = `
            <i class="fas fa-clock"></i>
            <span style="flex:1;">${q}</span>
            <span class="search-history-delete" data-query="${q}">×</span>
        `;
        item.onclick = (e) => {
            if(e.target.classList.contains('search-history-delete')) {
                e.stopPropagation();
                this.store.update(d => {
                    d.searchHistory = (d.searchHistory || []).filter(x => x !== q);
                });
                item.remove();
                return;
            }
            this.performSearch(q);
        };
        section.appendChild(item);
    });

    container.appendChild(section);

    document.getElementById('clearSearchHistory').onclick = () => {
        this.store.update(d => { d.searchHistory = []; });
        section.remove();
    };
}

// ===== 草稿 =====
saveDraft(text, images = []) {
    if(!text && images.length === 0) return;
    this.store.update(d => {
        if(!d.drafts) d.drafts = [];
        d.drafts.unshift({
            id: window.Utils.generateId('draft'),
            text: text,
            images: images,
            time: Date.now()
        });
    });
    Twitter_showToast('已保存到草稿', 'success');
}

openDrafts() {
    const data = this.store.get();
    const drafts = data.drafts || [];

    const existing = document.getElementById('tDraftsModal');
    if(existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'tDraftsModal';
    modal.className = 'sub-page';
    modal.style.cssText = 'display:flex; z-index:620;';
    modal.innerHTML = `
        <div class="sub-header">
            <button class="back-btn" onclick="document.getElementById('tDraftsModal').remove()"><i class="fas fa-arrow-left"></i></button>
            <span class="sub-title">草稿</span>
        </div>
        <div style="flex:1; overflow-y:auto;" id="draftsList"></div>
    `;

    document.getElementById('twitterApp').appendChild(modal);

    const list = document.getElementById('draftsList');

    if(drafts.length === 0) {
        list.innerHTML = '<div style="text-align:center; padding:40px; color:var(--tw-text-secondary);"><i class="far fa-file-alt" style="font-size:48px; display:block; margin-bottom:15px;"></i>暂无草稿</div>';
        return;
    }

    drafts.forEach(draft => {
        const item = document.createElement('div');
        item.className = 'draft-item';
        item.innerHTML = `
            <div style="flex:1;">
                <div class="draft-text">${draft.text || '[图片]'}</div>
                <div class="draft-meta">${this.timeSince(draft.time)}</div>
            </div>
            <span class="draft-delete" data-id="${draft.id}"><i class="fas fa-trash"></i></span>
        `;
        item.onclick = (e) => {
            if(e.target.closest('.draft-delete')) {
                e.stopPropagation();
                this.store.update(d => { d.drafts = (d.drafts || []).filter(x => x.id !== draft.id); });
                item.remove();
                Twitter_showToast('草稿已删除', 'info');
                return;
            }
            modal.remove();
            this.openPostModal();
            setTimeout(() => {
                document.getElementById('tPostInput').value = draft.text;
                this.pendingPostImages = draft.images || [];
                if(this.pendingPostImages.length > 0) this.updatePostImagePreview();
                // 删除使用过的草稿
                this.store.update(d => { d.drafts = (d.drafts || []).filter(x => x.id !== draft.id); });
            }, 100);
        };
        list.appendChild(item);
    });
}

// ===== 屏蔽/静音 =====
blockUser(handle) {
    this.store.update(d => {
        if(!d.blockedUsers) d.blockedUsers = [];
        if(!d.blockedUsers.includes(handle)) d.blockedUsers.push(handle);
    });
    Twitter_showToast(`已屏蔽 ${handle}`, 'success');
    this.renderHome();
}

muteUser(handle) {
    this.store.update(d => {
        if(!d.mutedUsers) d.mutedUsers = [];
        if(!d.mutedUsers.includes(handle)) d.mutedUsers.push(handle);
    });
    Twitter_showToast(`已静音 ${handle}`, 'info');
    this.renderHome();
}

unblockUser(handle) {
    this.store.update(d => {
        d.blockedUsers = (d.blockedUsers || []).filter(h => h !== handle);
    });
    Twitter_showToast(`已取消屏蔽 ${handle}`, 'info');
}

// ===== 推文数据分析 =====
async showTweetAnalytics(tweet) {
    const existing = document.getElementById('tAnalyticsModal');
    if(existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'tAnalyticsModal';
    modal.style.cssText = 'position:fixed; top:0; left:0; right:0; bottom:0; background:var(--tw-modal-bg); z-index:700; display:flex; justify-content:center; align-items:center;';

    const card = document.createElement('div');
    card.style.cssText = 'background:var(--tw-bg); width:90%; max-width:400px; border-radius:16px; padding:20px; max-height: auto; overflow-y:auto;';
    card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
            <h3 style="margin:0; font-size:20px;">推文分析</h3>
            <i class="fas fa-times" style="cursor:pointer; font-size:18px;" onclick="document.getElementById('tAnalyticsModal').remove()"></i>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:20px;">
            <div style="text-align:center; padding:16px; background:var(--tw-bg-secondary); border-radius:12px;">
                <div style="font-size:24px; font-weight:800;">${(tweet.views || 0).toLocaleString()}</div>
                <div style="color:var(--tw-text-secondary); font-size:13px; margin-top:4px;">浏览量</div>
            </div>
            <div style="text-align:center; padding:16px; background:var(--tw-bg-secondary); border-radius:12px;">
                <div style="font-size:24px; font-weight:800; color:var(--tw-like);">${(tweet.likes || 0).toLocaleString()}</div>
                <div style="color:var(--tw-text-secondary); font-size:13px; margin-top:4px;">点赞</div>
            </div>
            <div style="text-align:center; padding:16px; background:var(--tw-bg-secondary); border-radius:12px;">
                <div style="font-size:24px; font-weight:800; color:var(--tw-retweet);">${(tweet.retweets || 0).toLocaleString()}</div>
                <div style="color:var(--tw-text-secondary); font-size:13px; margin-top:4px;">转发</div>
            </div>
            <div style="text-align:center; padding:16px; background:var(--tw-bg-secondary); border-radius:12px;">
                <div style="font-size:24px; font-weight:800; color:var(--tw-accent);">${(tweet.replies || 0).toLocaleString()}</div>
                <div style="color:var(--tw-text-secondary); font-size:13px; margin-top:4px;">回复</div>
            </div>
        </div>
        <div style="margin-bottom:16px;">
            <div style="font-weight:700; margin-bottom:10px;">互动率</div>
            <div style="background:var(--tw-bg-secondary); border-radius:8px; height:8px; overflow:hidden;">
                <div style="background:var(--tw-accent); height:100%; width:${Math.min(100, ((tweet.likes + tweet.retweets + tweet.replies) / Math.max(1, tweet.views) * 100)).toFixed(1)}%; border-radius:8px;"></div>
            </div>
            <div style="color:var(--tw-text-secondary); font-size:13px; margin-top:5px;">${((tweet.likes + tweet.retweets + tweet.replies) / Math.max(1, tweet.views) * 100).toFixed(2)}%</div>
        </div>
        ${tweet.comments && tweet.comments.length > 0 ? `
            <div>
                <div style="font-weight:700; margin-bottom:10px;">热门评论者</div>
                ${tweet.comments.slice(0, 5).map(c => `
                    <div style="display:flex; align-items:center; gap:10px; padding:8px 0;">
                        <div style="width:32px; height:32px; border-radius:50%; background:url('${c.avatar || window.Utils.generateDefaultAvatar(c.name)}') center/cover;"></div>
                        <div style="flex:1;">
                            <div style="font-weight:600; font-size:14px;">${c.name}</div>
                            <div style="color:var(--tw-text-secondary); font-size:13px;">${c.handle}</div>
                        </div>
                        <div style="font-size:13px; color:var(--tw-text-secondary);"><i class="far fa-heart"></i> ${c.likes || 0}</div>
                    </div>
                `).join('')}
            </div>
        ` : ''}
    `;

    modal.appendChild(card);
    modal.onclick = (e) => { if(e.target === modal) modal.remove(); };
    document.body.appendChild(modal);
}

// ===== 推荐关注 =====
async renderSuggestedFollows(container) {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) return;

    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'padding:16px; border-bottom:8px solid var(--tw-bg-secondary);';
    wrapper.innerHTML = `
        <div style="font-weight:800; font-size:20px; margin-bottom:12px;">推荐关注</div>
        <div id="suggestedFollowsCards" style="display:flex; gap:12px; overflow-x:auto; padding-bottom:8px;"></div>
    `;
    container.appendChild(wrapper);

    const cardsDiv = wrapper.querySelector('#suggestedFollowsCards');
    cardsDiv.innerHTML = '<div style="padding:20px; color:var(--tw-text-secondary);"><i class="fas fa-spinner fa-spin"></i></div>';

    const prompt = `【世界观】"${worldSetting}"
生成4个推荐关注的推特用户。返回JSON：
[{"name":"用户名","handle":"@handle","bio":"简介","followers":1000}]
只返回JSON。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const users = Twitter_safeParseJSON(res, 'array');
        if(!users) { wrapper.remove(); return; }

        cardsDiv.innerHTML = '';
        users.forEach(u => {
            const card = document.createElement('div');
            card.className = 'suggested-follow-card';
            card.innerHTML = `
                <div style="width:50px; height:50px; border-radius:50%; background:url('${window.Utils.generateDefaultAvatar(u.name)}') center/cover;"></div>
                <div style="font-weight:700; font-size:15px; text-align:center;">${u.name}</div>
                <div style="color:var(--tw-text-secondary); font-size:13px;">${u.handle}</div>
                <button style="background:var(--tw-text); color:var(--tw-bg); border:none; border-radius:20px; padding:8px 20px; font-weight:700; font-size:14px; cursor:pointer; width:100%;">关注</button>
            `;
            card.querySelector('button').onclick = (e) => {
                e.stopPropagation();
                const btn = e.target;
                btn.textContent = '已关注';
                btn.style.background = 'var(--tw-bg)';
                btn.style.color = 'var(--tw-text)';
                btn.style.border = '1px solid var(--tw-border)';
                this.updateFollowerDelta(u.handle, 1);
                this.store.update(d => {
                    const acc = d.accounts.find(a => a.id === d.currentAccountId);
                    if(acc) acc.following = (acc.following || 0) + 1;
                });
            };
            card.onclick = () => {
                this.renderProfile({name: u.name, handle: u.handle, avatar: window.Utils.generateDefaultAvatar(u.name), bio: u.bio || ''});
            };
            cardsDiv.appendChild(card);
        });
    } catch(e) { wrapper.remove(); }
}

// ===== 投票 =====
createPollUI() {
    const existing = document.getElementById('tPollInputs');
    if(existing) { existing.remove(); return; }

    const pollDiv = document.createElement('div');
    pollDiv.id = 'tPollInputs';
    pollDiv.style.cssText = 'border:1px solid var(--tw-border); border-radius:12px; padding:12px; margin-top:10px;';
    pollDiv.innerHTML = `
        <div style="font-weight:700; margin-bottom:8px;">创建投票</div>
        <input class="poll-option-input" placeholder="选项 1" style="width:100%; padding:10px; border:1px solid var(--tw-border); border-radius:8px; margin-bottom:6px; outline:none; background:var(--tw-bg); color:var(--tw-text);">
        <input class="poll-option-input" placeholder="选项 2" style="width:100%; padding:10px; border:1px solid var(--tw-border); border-radius:8px; margin-bottom:6px; outline:none; background:var(--tw-bg); color:var(--tw-text);">
        <div style="display:flex; gap:8px;">
            <button id="addPollOption" style="padding:6px 12px; border:1px solid var(--tw-border); border-radius:8px; background:none; cursor:pointer; font-size:13px; color:var(--tw-accent);">+ 添加选项</button>
            <button id="removePoll" style="padding:6px 12px; border:1px solid #f4212e; border-radius:8px; background:none; cursor:pointer; font-size:13px; color:#f4212e;">移除投票</button>
        </div>
    `;

    const postInput = document.getElementById('tPostInput');
    postInput.parentNode.insertBefore(pollDiv, postInput.nextSibling);

    document.getElementById('addPollOption').onclick = () => {
        const inputs = pollDiv.querySelectorAll('.poll-option-input');
        if(inputs.length >= 4) { Twitter_showToast('最多4个选项', 'info'); return; }
        const newInput = document.createElement('input');
        newInput.className = 'poll-option-input';
        newInput.placeholder = `选项 ${inputs.length + 1}`;
        newInput.style.cssText = 'width:100%; padding:10px; border:1px solid var(--tw-border); border-radius:8px; margin-bottom:6px; outline:none; background:var(--tw-bg); color:var(--tw-text);';
        pollDiv.querySelector('[style*="display:flex"]').before(newInput);
    };

    document.getElementById('removePoll').onclick = () => pollDiv.remove();
}

async renderHome() {
    const container = document.getElementById('t-home');

    // 检查是否已有标签页避免重复创建
    if(!document.getElementById('tHomeTabsWrapper')) {
        // ↓↓↓ 新增：下拉刷新指示器 ↓↓↓
        if(!document.querySelector('.pull-to-refresh')) {
            const ptr = document.createElement('div');
            ptr.className = 'pull-to-refresh';
            ptr.innerHTML = '<i class="fas fa-arrow-down"></i> 下拉刷新';
            const tweetList = document.getElementById('tweetList');
            container.insertBefore(ptr, tweetList);
        }
        // ↑↑↑ 新增结束 ↑↑↑
        const tabsWrapper = document.createElement('div');

        tabsWrapper.id = 'tHomeTabsWrapper';
        tabsWrapper.style.cssText = 'display:flex; border-bottom:1px solid #eff3f4; background:white; position:sticky; top:0; z-index:10;';
        tabsWrapper.innerHTML = `
            <div class="t-home-tab active" data-htab="recommend" style="flex:1; text-align:center; padding:15px; cursor:pointer; font-weight:bold; border-bottom:3px solid #1d9bf0;">推荐</div>
            <div class="t-home-tab" data-htab="following" style="flex:1; text-align:center; padding:15px; cursor:pointer; color:#536471;">关注</div>
            <div id="tHomeGenBtn" style="padding:15px; cursor:pointer; color:#1d9bf0; display:flex; align-items:center;" title="生成推文"><i class="fas fa-magic"></i></div>
        `;

        const tweetList = document.getElementById('tweetList');
        container.insertBefore(tabsWrapper, tweetList);

// 生成按钮事件绑定
document.getElementById('tHomeGenBtn').onclick = () => {
    this.generateTimeline(this.currentHomeTab === 'following' ? 'following' : 'recommend');
};


        // 标签页切换事件
        tabsWrapper.querySelectorAll('.t-home-tab').forEach(tab => {
            tab.onclick = () => {
                tabsWrapper.querySelectorAll('.t-home-tab').forEach(t => {
                    t.classList.remove('active');
                    t.style.borderBottom = 'none';
                    t.style.color = '#536471';
                    t.style.fontWeight = 'normal';
                });
                tab.classList.add('active');
                tab.style.borderBottom = '3px solid #1d9bf0';
                tab.style.color = '#000';
                tab.style.fontWeight = 'bold';
                this.currentHomeTab = tab.dataset.htab;
                this.renderHomeContent();
            };
        });
    }

    if(!this.currentHomeTab) this.currentHomeTab = 'recommend';
    await this.renderHomeContent();
}


async renderHomeContent() {
    const list = document.getElementById('tweetList');
    list.innerHTML = '';

    const data = this.store.get();
    const settings = this.getCurrentSettings();
    const globalSettings = data.globalSettings || {};
        let tweets = [...data.tweets].sort((a, b) => b.time - a.time);
    // ↓↓↓ 新增：过滤屏蔽和静音用户 ↓↓↓
    const blockedUsers = data.blockedUsers || [];
    const mutedUsers = data.mutedUsers || [];
    tweets = tweets.filter(t => {
        const handle = t.aiHandle || '';
        return !blockedUsers.includes(handle) && !mutedUsers.includes(handle);
    });
    // ↑↑↑ 新增结束 ↑↑↑


    // 账号互通逻辑：从全局设置读取
    const syncedAccounts = globalSettings.syncedAccounts || [];
    const isSynced = syncedAccounts.includes(data.currentAccountId) && syncedAccounts.length > 1;

    if(isSynced) {
        tweets = tweets.filter(t => {
            // 排除角色主页专用推文（以__profile_开头的accountId）
            if(t.accountId && t.accountId.startsWith('__profile_')) return false;
            if(syncedAccounts.includes(t.accountId)) return true;
            if(t.isAI && syncedAccounts.includes(t.accountId)) return true;
            if(t.isAI && (!t.accountId || t.accountId === 'ai_generated')) return true;
            return false;
        });
    } else {
        tweets = tweets.filter(t => {
            // 排除角色主页专用推文
            if(t.accountId && t.accountId.startsWith('__profile_')) return false;
            if(t.accountId === data.currentAccountId) return true;
            if(t.isAI && t.accountId === data.currentAccountId) return true;
            if(t.isAI && (!t.accountId || t.accountId === 'ai_generated')) return true;
            return false;
        });
    }


    // 根据当前标签页过滤推文
    if(this.currentHomeTab === 'following') {
        // 使用当前账号的设置
        const boundRoles = settings.boundRoles || [];
        const enabledRoles = settings.enabledRoles || [];
        const manualFollowing = settings.followingList || [];

        const followingHandles = [
            ...boundRoles.map(b => b.twitterHandle),
            ...enabledRoles.map(b => b.twitterHandle),
            ...manualFollowing
        ];

        // 过滤只显示已关注用户的推文
        tweets = tweets.filter(t => {
            // 自己的推文始终显示
            if(t.accountId === data.currentAccountId && !t.isAI) return true;
            // AI推文：检查是否在关注列表
            if(t.isAI && followingHandles.includes(t.aiHandle)) return true;
            return false;
        });

        if(tweets.length === 0) {
            list.innerHTML = `
                <div style="text-align:center; padding:40px; color:#536471;">
                    <i class="fas fa-user-plus" style="font-size:48px; margin-bottom:15px; display:block;"></i>
                    <div style="font-weight:bold; margin-bottom:10px;">暂无关注的人</div>
                    <div style="font-size:14px;">在设置中绑定或开启QQ角色</div>
                    <div style="font-size:14px;">或在搜索/主页中关注其他用户</div>
                </div>
            `;
            return;
        }
    }

    // 如果没有推文显示提示
    if(tweets.length === 0) {
        list.innerHTML = `
            <div style="text-align:center; padding:40px; color:#536471;">
                <i class="far fa-newspaper" style="font-size:48px; margin-bottom:15px; display:block;"></i>
                <div style="font-weight:bold; margin-bottom:10px;">暂无推文</div>
                <div style="font-size:14px;">点击右上角魔法棒生成推文</div>
            </div>
        `;
        return;
    }
    // ↓↓↓ 新增：推荐关注卡片（推荐模式下随机出现） ↓↓↓
    if(this.currentHomeTab === 'recommend' && tweets.length > 3 && Math.random() > 0.6) {
        const insertAt = Math.min(3, tweets.length);
        const suggestedDiv = document.createElement('div');
        suggestedDiv.id = 'homeSuggested';
        // 异步插入
        this.renderSuggestedFollows(suggestedDiv);
        // 在第3条后插入
        setTimeout(() => {
            const items = list.querySelectorAll('.tweet-item');
            if(items[insertAt]) {
                list.insertBefore(suggestedDiv, items[insertAt]);
            } else {
                list.appendChild(suggestedDiv);
            }
        }, 500);
    }
    // ↑↑↑ 新增结束 ↑↑↑

    for(const t of tweets) {
        const div = await this.createTweetElement(t);
        if(div && div.innerHTML) list.appendChild(div);
    }
}


    async createTweetElement(t) {
        const data = this.store.get();
        let account;
        let avatar;

if (t.isAI && t.aiName) {
    account = { name: t.aiName, handle: t.aiHandle, avatar: t.aiAvatar, verified: false };
} else {
    account = data.accounts.find(a => a.id === t.accountId);
}

        if(!account) return document.createElement('div');

        // 处理转发推文
        if(t.isRetweet) {
            return await this.createRetweetElement(t, data);
        }

        // 处理引用推文
        if(t.isQuote && t.quotedTweet) {
            return await this.createQuoteTweetElement(t, data, account);
        }

        
        avatar = account.avatar;
        if(avatar && avatar.startsWith('img_')) avatar = await window.db.getImage(avatar);
        else if (!avatar) avatar = window.Utils.generateDefaultAvatar(account.name);

        const div = document.createElement('div');
        div.className = 'tweet-item';
        if (!t.text) t.text = '';

        const processedText = t.text.replace(/([#@]\w+)/g, '<span style="color:#1d9bf0;">$1</span>');

        // ============ 修改开始：图片/文字卡片渲染逻辑 ============
        let mediaHtml = '';
        if(t.images && t.images.length > 0) {
            let gridClass = `grid-${Math.min(t.images.length, 4)}`;
            let imgs = '';
            for(let i=0; i<Math.min(t.images.length, 4); i++) {
                let url = t.images[i];

                // 检测是否为"文字描述"占位符
                if (typeof url === 'string' && url.startsWith('txt_img_')) {
                    const desc = url.substring(8);
                    // 简单的转义处理防止 alert 报错
                    const safeDesc = desc.replace(/"/g, '"').replace(/'/g, "\\'").replace(/\n/g, '\\n');

                    // 渲染为黑底样式的卡片
                    imgs += `
                    <div class="fake-img-card"
                        onclick="event.stopPropagation(); alert('【图片内容描述】\\n' + '${safeDesc}')"
                        style="width:100%; height:100%; min-height:140px; background:#000; display:flex; flex-direction:column; justify-content:center; align-items:center; color:#b0b3b8; position:relative; cursor:pointer; border:1px solid #333; box-sizing:border-box;">
                        <i class="far fa-image" style="font-size:28px; margin-bottom:8px; opacity:0.7;"></i>
                        <div style="font-size:11px; padding:0 8px; text-align:center; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; line-height:1.4;">${desc}</div>
                        <div style="position:absolute; bottom:6px; left:6px; background:rgba(0,0,0,0.6); color:white; padding:2px 6px; border-radius:4px; font-size:10px; font-weight:bold;">ALT</div>
                    </div>`;
                } else {
                    // 真实图片逻辑
                    if(url.startsWith('img_')) url = await window.db.getImage(url);
                    imgs += `<img src="${url}" onclick="event.stopPropagation(); window.TwitterApp.openImageLightbox(${JSON.stringify(t.images).replace(/"/g, '"')}, ${i})">`;
                }
            }
            mediaHtml = `<div class="tweet-media ${gridClass}">${imgs}</div>`;
        }
        // ============ 修改结束 ============

        // ↓↓↓ 新增：投票渲染 ↓↓↓
        let pollHtml = '';
        if(t.poll && t.poll.options) {
            const hasVoted = (this.store.get().pollVotes || {})[t.id];
            const total = t.poll.totalVotes || t.poll.options.reduce((s, o) => s + (o.votes || 0), 0) || 1;

            pollHtml = `<div class="tw-poll">`;
            t.poll.options.forEach((opt, idx) => {
                const pct = total > 0 ? Math.round((opt.votes || 0) / total * 100) : 0;
                const isWinner = hasVoted && pct === Math.max(...t.poll.options.map(o => Math.round((o.votes||0)/total*100)));
                pollHtml += `
                    <div class="tw-poll-option ${hasVoted ? 'voted' : ''} ${isWinner ? 'winner' : ''}" data-poll-idx="${idx}" data-tweet-id="${t.id}">
                        <div class="tw-poll-bar" style="width:${hasVoted ? pct : 0}%;"></div>
                        <span class="tw-poll-text">${opt.text}</span>
                        ${hasVoted ? `<span class="tw-poll-pct">${pct}%</span>` : ''}
                    </div>
                `;
            });
            pollHtml += `<div class="tw-poll-footer">${total} 票 · ${hasVoted ? '已投票' : '点击投票'}</div></div>`;
        }


        let quoteHtml = '';
        if(t.quoteId) {
            const q = data.tweets.find(x => x.id === t.quoteId);
            if(q) {
                quoteHtml = `
                    <div class="tweet-quote">
                        <div class="quote-header">
                            <div class="quote-avatar" style="background-image:url('${q.aiAvatar || ''}')"></div>
                            <span class="quote-name">${q.aiName || 'User'}</span>
                            <span class="quote-handle">${q.aiHandle || '@user'}</span>
                        </div>
                        <div class="tweet-text" style="font-size:14px;margin-bottom:0;">${q.text}</div>
                    </div>
                `;
            }
        }

        div.innerHTML = `
            <div class="tweet-avatar" style="background-image:url('${avatar}')"></div>
            <div class="tweet-content">
                <div class="tweet-header">
                    <span class="tweet-name">${account.name}</span>
                    ${account.verified ? '<i class="fas fa-certificate" style="color:#1d9bf0; font-size:12px; margin-right:5px;"></i>' : ''}
                    <span class="tweet-handle">${account.handle}</span>
                    <span class="tweet-time">${this.timeSince(t.time)}</span>
                </div>
                <div class="tweet-text">${processedText}</div>
                ${mediaHtml}
                ${pollHtml}
                ${quoteHtml}

                <div class="tweet-actions">
                    <div class="t-action-btn"><i class="far fa-comment"></i> <span>${Twitter_formatCount(t.replies)}</span></div>
                    <div class="t-action-btn retweet-btn"><i class="fas fa-retweet"></i> <span>${Twitter_formatCount(t.retweets)}</span></div>
                    <div class="t-action-btn like-btn"><i class="far fa-heart"></i> <span>${Twitter_formatCount(t.likes)}</span></div>
                    <div class="t-action-btn"><i class="far fa-eye"></i> <span>${Twitter_formatCount(t.views)}</span></div>
                    <div class="t-action-btn bookmark-btn"><i class="far fa-bookmark"></i></div>
                    <div class="t-action-btn share-btn"><i class="fas fa-share"></i></div>
                    <div class="t-action-btn more-btn"><i class="fas fa-ellipsis-h"></i></div>

                </div>




            </div>
        `;
        
div.onclick = (e) => {
    if(e.target.closest('.t-action-btn') || e.target.closest('.tweet-media')) return;
    const now = Date.now();
    const isDoubleTap = (now - this.lastTapTime < 300);
    this.handleDoubleTap(t, div);
    clearTimeout(this._tapTimer);
    if(!isDoubleTap) {
        this._tapTimer = setTimeout(() => {
            if(Date.now() - this.lastTapTime > 300) {
                this.openTweetDetail(t);
            }
        }, 310);
    }
};


        
        div.querySelector('.tweet-avatar').onclick = (e) => {
            e.stopPropagation();
            if(t.isAI) {
                // 读取已保存的profile信息
                const savedInfo = (this.store.get().profileInfos || {})[t.aiHandle];
                this.renderProfile({
                    name: savedInfo ? savedInfo.name : t.aiName,
                    handle: t.aiHandle,
                    avatar: savedInfo ? savedInfo.avatar : t.aiAvatar,
                    bio: savedInfo ? savedInfo.bio : '',
                    followers: savedInfo ? savedInfo.followers : 0,
                    following: savedInfo ? savedInfo.following : 0
                });
            } else {
                this.renderProfile('me');
            }
        };

div.querySelector('.retweet-btn').onclick = (e) => {
    e.stopPropagation();

    // 移除已存在的菜单
    const existingMenu = document.querySelector('.retweet-menu');
    if(existingMenu) existingMenu.remove();

    const retweetBtn = div.querySelector('.retweet-btn');
    const isRetweeted = retweetBtn.classList.contains('retweeted');

    // 创建下拉菜单
    const menu = document.createElement('div');
    menu.className = 'retweet-menu';
    menu.style.cssText = `
        position: fixed;
        background: white;
        border-radius: 12px;
        box-shadow: 0 0 15px rgba(0,0,0,0.2);
        z-index: 1000;
        min-width: 200px;
        overflow: hidden;
    `;

    const rect = retweetBtn.getBoundingClientRect();
    menu.style.top = `${rect.bottom + 5}px`;
    menu.style.left = `${rect.left}px`;

    if(isRetweeted) {
        menu.innerHTML = `
            <div class="retweet-menu-item undo-retweet" style="padding:15px; cursor:pointer; display:flex; align-items:center; gap:10px; color:#00ba7c;">
                <i class="fas fa-retweet"></i> 取消转发
            </div>
        `;
    } else {
        menu.innerHTML = `
            <div class="retweet-menu-item do-retweet" style="padding:15px; cursor:pointer; display:flex; align-items:center; gap:10px;">
                <i class="fas fa-retweet"></i> 转发
            </div>
            <div class="retweet-menu-item do-quote" style="padding:15px; cursor:pointer; display:flex; align-items:center; gap:10px; border-top:1px solid #eff3f4;">
                <i class="fas fa-pen"></i> 引用推文
            </div>
        `;
    }

    document.body.appendChild(menu);

    // 转发
    const doRetweetBtn = menu.querySelector('.do-retweet');
    if(doRetweetBtn) {
        doRetweetBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.doRetweet(t, retweetBtn, data);
            menu.remove();
        };
    }

    // 引用
    const doQuoteBtn = menu.querySelector('.do-quote');
    if(doQuoteBtn) {
        doQuoteBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.openQuoteModal(t);
            menu.remove();
        };
    }

    // 取消转发
    const undoRetweetBtn = menu.querySelector('.undo-retweet');
    if(undoRetweetBtn) {
        undoRetweetBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.undoRetweet(t, retweetBtn, data);
            menu.remove();
        };
    }

    // 点击其他地方关闭菜单
    setTimeout(() => {
        const closeMenu = (ev) => {
            if(!menu.contains(ev.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        };
        document.addEventListener('click', closeMenu);
    }, 100);
};


div.querySelector('.like-btn').onclick = (e) => {
    e.stopPropagation();
    const likeBtn = div.querySelector('.like-btn');
    const isLiked = likeBtn.classList.contains('liked');

    if(isLiked) {
        // 取消点赞
        t.likes = Math.max(0, (t.likes || 0) - 1);
        likeBtn.classList.remove('liked');
        likeBtn.querySelector('i').className = 'far fa-heart';
        likeBtn.querySelector('i').style.color = '';
        // 从点赞记录中移除
        this.store.update(d => {
            d.userLikes = (d.userLikes || []).filter(l => l.tweetId !== t.id);
        });
    } else {
        // 点赞
        t.likes = (t.likes || 0) + 1;
        likeBtn.classList.add('liked');
        likeBtn.querySelector('i').className = 'fas fa-heart';
        likeBtn.querySelector('i').style.color = '#f91880';
        // 添加到点赞记录
        this.store.update(d => {
            if(!d.userLikes) d.userLikes = [];
            // 避免重复记录（同一账号不重复）
            if(!d.userLikes.find(l => l.tweetId === t.id && l.accountId === d.currentAccountId)) {
                d.userLikes.push({
                    tweetId: t.id,
                    time: Date.now(),
                    accountId: d.currentAccountId
                });
            }

        });
    }
this.store.update(d => {
    const tweet = d.tweets.find(x => x.id === t.id);
    if(tweet) tweet.likes = t.likes;
});
likeBtn.querySelector('span').innerText = Twitter_formatCount(t.likes);


};

        // Bookmark 按钮
        div.querySelector('.bookmark-btn').onclick = (e) => {
            e.stopPropagation();
            this.toggleBookmark(t, div.querySelector('.bookmark-btn'));
        };
// 分享按钮
div.querySelector('.share-btn').onclick = (e) => {
    e.stopPropagation();
    if(navigator.clipboard) {
        navigator.clipboard.writeText(t.text || '');
        Twitter_showToast('推文内容已复制到剪贴板', 'success');
    } else {
        Twitter_showToast('分享功能不可用', 'error');
    }
};

        // 检查是否已收藏
        const currentData = this.store.get();
        const isBookmarked = (currentData.bookmarks || []).some(b => b.tweetId === t.id);
        if(isBookmarked) {
            const bookmarkBtn = div.querySelector('.bookmark-btn');
            if(bookmarkBtn) {
                bookmarkBtn.querySelector('i').className = 'fas fa-bookmark';
                bookmarkBtn.querySelector('i').style.color = '#1d9bf0';
            }
        }

        




        // 更多按钮 - 显示删除选项
div.querySelector('.more-btn').onclick = (e) => {
    e.stopPropagation();

    // 移除已有的菜单
    const existingMenu = document.querySelector('.tweet-more-menu');
    if(existingMenu) existingMenu.remove();

    const data = this.store.get();
    const isMyTweet = t.accountId === data.currentAccountId && !t.isAI;

    const menu = document.createElement('div');
    menu.className = 'tweet-more-menu';
    menu.style.cssText = `
        position: fixed;
        background: white;
        border-radius: 12px;
        box-shadow: 0 0 15px rgba(0,0,0,0.2);
        z-index: 1000;
        min-width: 200px;
        overflow: hidden;
    `;

    // 计算菜单位置
    const rect = e.target.getBoundingClientRect();
    menu.style.top = `${rect.bottom + 5}px`;
    menu.style.right = `${window.innerWidth - rect.right}px`;

    let menuHTML = '';

    if(isMyTweet) {
        // 自己的推文：可以删除
        menuHTML += `<div class="tweet-menu-item delete-tweet" style="padding:15px; cursor:pointer; color:#f4212e; display:flex; align-items:center; gap:10px;">
            <i class="fas fa-trash"></i> 删除推文
        </div>`;
    } else {
        // AI推文：可以删除（从时间线移除）
        menuHTML += `<div class="tweet-menu-item delete-tweet" style="padding:15px; cursor:pointer; color:#f4212e; display:flex; align-items:center; gap:10px;">
            <i class="fas fa-trash"></i> 从时间线移除
        </div>`;
    }
    // 在 menuHTML += `<div class="tweet-menu-item" style=... 屏蔽 那行之前加入：
    menuHTML += `<div class="tweet-menu-item analytics-tweet" style="padding:15px; cursor:pointer; display:flex; align-items:center; gap:10px; border-top:1px solid var(--tw-border);">
        <i class="fas fa-chart-bar"></i> 查看分析
    </div>`;

// ...（上面是 “查看分析” 的代码）

    menuHTML += `<div class="tweet-menu-item block-tweet-author" style="padding:15px; cursor:pointer; display:flex; align-items:center; gap:10px; border-top:1px solid #eff3f4;">
        <i class="fas fa-user-slash"></i> 屏蔽 ${t.aiName || '此用户'}
    </div>`;

// ...（下面是 “取消” 的代码）


    menuHTML += `<div class="tweet-menu-item cancel-menu" style="padding:15px; cursor:pointer; display:flex; align-items:center; gap:10px; border-top:1px solid #eff3f4; color:#536471;">
        <i class="fas fa-times"></i> 取消
    </div>`;

    menu.innerHTML = menuHTML;
    document.body.appendChild(menu);

    // 删除推文
    menu.querySelector('.delete-tweet').onclick = (ev) => {
        ev.stopPropagation();
        if(confirm('确定要删除这条推文吗？')) {
            this.deleteTweet(t.id);
        }
        menu.remove();
    };
        // 分析按钮事件
    const analyticsBtn = menu.querySelector('.analytics-tweet');
    if(analyticsBtn) {
        analyticsBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.showTweetAnalytics(t);
            menu.remove();
        };
    }

    // 屏蔽按钮
    const blockBtn = menu.querySelector('.block-tweet-author'); // 使用新的class进行查找
    if(blockBtn && (t.aiHandle || (t.isAI && t.handle) )) { // 确保有handle可以屏蔽
        blockBtn.onclick = (ev) => {
            ev.stopPropagation();
            const handleToBlock = t.aiHandle || (t.isAI ? t.handle : null);
            const nameToBlock = t.aiName || (t.isAI ? t.name : null) || handleToBlock;
            if(confirm(`确定屏蔽 ${nameToBlock}？`)) {
                this.blockUser(handleToBlock);
            }
            menu.remove();
        };
    }

    // 取消
    menu.querySelector('.cancel-menu').onclick = (ev) => {
        ev.stopPropagation();
        menu.remove();
    };


    // 点击其他地方关闭菜单
    setTimeout(() => {
        const closeMenu = (ev) => {
            if(!menu.contains(ev.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        };
        document.addEventListener('click', closeMenu);
    }, 100);
};

// 检查是否已点赞/转发设置初始状态

const currentAccountId = currentData.currentAccountId;
const isLiked = (currentData.userLikes || []).some(l => l.tweetId === t.id && (!l.accountId || l.accountId === currentAccountId));
const isRetweeted = (currentData.userRetweets || []).some(r => r.tweetId === t.id && (!r.accountId || r.accountId === currentAccountId));


if(isLiked) {
    const likeBtn = div.querySelector('.like-btn');
    if(likeBtn) {
        likeBtn.classList.add('liked');
        likeBtn.querySelector('i').className = 'fas fa-heart';
        likeBtn.querySelector('i').style.color = '#f91880';
    }
}

if(isRetweeted) {
    const retweetBtn = div.querySelector('.retweet-btn');
    if(retweetBtn) {
        retweetBtn.classList.add('retweeted');
        retweetBtn.querySelector('i').style.color = '#00ba7c';
    }
}
        // 投票点击
        div.querySelectorAll('.tw-poll-option:not(.voted)').forEach(opt => {
            opt.onclick = (e) => {
                e.stopPropagation();
                const idx = parseInt(opt.dataset.pollIdx);
                const tweetId = opt.dataset.tweetId;
                this.store.update(d => {
                    const tweet = d.tweets.find(x => x.id === tweetId);
                    if(tweet && tweet.poll) {
                        tweet.poll.options[idx].votes = (tweet.poll.options[idx].votes || 0) + 1 + Math.floor(Math.random() * 20);
                        // 给其他选项也加随机票数
                        tweet.poll.options.forEach((o, i) => {
                            if(i !== idx) o.votes = (o.votes || 0) + Math.floor(Math.random() * 15);
                        });
                        tweet.poll.totalVotes = tweet.poll.options.reduce((s, o) => s + (o.votes || 0), 0);
                    }
                    if(!d.pollVotes) d.pollVotes = {};
                    d.pollVotes[tweetId] = idx;
                });
                t.poll = this.store.get().tweets.find(x => x.id === tweetId)?.poll;
                // 重新渲染推文
                this.renderHome();
                Twitter_showToast('投票成功！', 'success');
            };
        });

        return div;
    }
    async createRetweetElement(t, data) {
    const acc = data.accounts.find(a => a.id === t.accountId);
    if(!acc) return document.createElement('div');

    let accAvatar = acc.avatar;
    if(accAvatar && accAvatar.startsWith('img_')) accAvatar = await window.db.getImage(accAvatar);
    if(!accAvatar) accAvatar = window.Utils.generateDefaultAvatar(acc.name);

    let originalAvatar = t.originalAuthor.avatar;
    if(originalAvatar && originalAvatar.startsWith('img_')) originalAvatar = await window.db.getImage(originalAvatar);
    if(!originalAvatar) originalAvatar = window.Utils.generateDefaultAvatar(t.originalAuthor.name);

    const div = document.createElement('div');
    div.className = 'tweet-item';

    // 处理图片
    let mediaHtml = '';
    if(t.originalImages && t.originalImages.length > 0) {
        let gridClass = `grid-${Math.min(t.originalImages.length, 4)}`;
        let imgs = '';
        for(let i = 0; i < Math.min(t.originalImages.length, 4); i++) {
            let url = t.originalImages[i];
            if(url.startsWith('img_')) url = await window.db.getImage(url);
            imgs += `<img src="${url}">`;
        }
        mediaHtml = `<div class="tweet-media ${gridClass}">${imgs}</div>`;
    }

    div.innerHTML = `
        <div style="padding-left:58px; color:#536471; font-size:13px; margin-bottom:5px;">
            <i class="fas fa-retweet" style="margin-right:5px;"></i>${acc.name} 转发了
        </div>
        <div style="display:flex; padding:0 15px 15px;">
            <div class="tweet-avatar" style="background-image:url('${originalAvatar}')"></div>
            <div class="tweet-content">
                <div class="tweet-header">
                    <span class="tweet-name">${t.originalAuthor.name}</span>
                    <span class="tweet-handle">${t.originalAuthor.handle}</span>
                    <span class="tweet-time">${this.timeSince(t.time)}</span>
                </div>
                <div class="tweet-text">${t.originalText}</div>
                ${mediaHtml}
                <div class="tweet-actions">
                    <div class="t-action-btn"><i class="far fa-comment"></i> <span>${Twitter_formatCount(t.replies)}</span></div>
                    <div class="t-action-btn retweet-btn retweeted"><i class="fas fa-retweet" style="color:#00ba7c;"></i> <span>${Twitter_formatCount(t.retweets)}</span></div>
                    <div class="t-action-btn like-btn"><i class="far fa-heart"></i> <span>${Twitter_formatCount(t.likes)}</span></div>
                    <div class="t-action-btn"><i class="far fa-eye"></i> <span>${Twitter_formatCount(t.views)}</span></div>
                </div>

            </div>
        </div>
    `;

    div.onclick = () => {
        // 点击转发推文时打开原推文
        const original = data.tweets.find(x => x.id === t.originalTweetId);
        if(original) this.openTweetDetail(original);
    };

    return div;
}

async createQuoteTweetElement(t, data, account) {
/*
   📍 位置：class TwitterApp -> createTweetElement(t)
   🛠️ 操作：在 [const account = ...] 之后替换 avatar 处理逻辑
   💡 作用：修复老板提到的“头像加载不出来”问题增加默认占位符和 IndexedDB 强制验证
*/

// ========== 头像加载修复开始 ==========
let avatar = account.avatar;
if(avatar && typeof avatar === 'string' && avatar.startsWith('img_')) {
    try {
        // 增加手机端异步等待保护
        const cachedImg = await Promise.race([
            window.db.getImage(avatar),
            new Promise(res => setTimeout(() => res(null), 2000)) // 2秒读不出来就用默认图防止卡死
        ]);
        avatar = cachedImg || window.Utils.generateDefaultAvatar(account.name);
    } catch(e) {
        avatar = window.Utils.generateDefaultAvatar(account.name);
    }
} else if (!avatar || avatar === '') {
    avatar = window.Utils.generateDefaultAvatar(account.name);
}
// ========== 头像加载修复结束 ==========
        // ★ 修复：计算 quotedAvatar（原代码漏掉了这个变量）
        let quotedAvatar = '';
        if(t.quotedTweet) {
            quotedAvatar = t.quotedTweet.authorAvatar || '';
            if(quotedAvatar && quotedAvatar.startsWith('img_')) {
                try { quotedAvatar = await window.db.getImage(quotedAvatar); } catch(e) {}
            }
            if(!quotedAvatar) quotedAvatar = window.Utils.generateDefaultAvatar(t.quotedTweet.authorName || 'User');
        }

// [下一行原代码应该是] const div = document.createElement('div');

    const div = document.createElement('div');
    div.className = 'tweet-item';

    const processedText = (t.text || '').replace(/([#@]\w+)/g, '<span style="color:#1d9bf0;">$1</span>');

    div.innerHTML = `
        <div class="tweet-avatar" style="background-image:url('${avatar}')"></div>
        <div class="tweet-content">
            <div class="tweet-header">
                <span class="tweet-name">${account.name}</span>
                ${account.verified ? '<i class="fas fa-certificate" style="color:#1d9bf0; font-size:12px; margin-right:5px;"></i>' : ''}
                <span class="tweet-handle">${account.handle}</span>
                <span class="tweet-time">${this.timeSince(t.time)}</span>
            </div>
            <div class="tweet-text">${processedText}</div>
            <div style="border:1px solid #cfd9de; border-radius:16px; padding:12px; margin-top:10px; cursor:pointer;" onclick="event.stopPropagation(); window.TwitterApp.openTweetById('${t.quotedTweet.id}')">
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
                    <div style="width:20px; height:20px; border-radius:50%; background:url('${quotedAvatar}') center/cover;"></div>
                    <span style="font-weight:bold; font-size:13px;">${t.quotedTweet.authorName}</span>
                    <span style="color:#536471; font-size:13px;">${t.quotedTweet.authorHandle}</span>
                </div>
                <div style="font-size:14px;">${t.quotedTweet.text}</div>
            </div>
                <div class="tweet-actions">
                    <div class="t-action-btn"><i class="far fa-comment"></i> <span>${Twitter_formatCount(t.replies)}</span></div>
                    <div class="t-action-btn retweet-btn"><i class="fas fa-retweet"></i> <span>${Twitter_formatCount(t.retweets)}</span></div>
                    <div class="t-action-btn like-btn"><i class="far fa-heart"></i> <span>${Twitter_formatCount(t.likes)}</span></div>
                    <div class="t-action-btn"><i class="far fa-eye"></i> <span>${Twitter_formatCount(t.views)}</span></div>
                </div>

        </div>
    `;

    div.onclick = () => this.openTweetDetail(t);

    return div;
}

// 执行转发
doRetweet(t, retweetBtn, data) {
    t.retweets = (t.retweets || 0) + 1;
    retweetBtn.classList.add('retweeted');
    retweetBtn.querySelector('i').style.color = '#00ba7c';

    const currentData = this.store.get();
    const acc = currentData.accounts.find(a => a.id === currentData.currentAccountId);

    // 创建转发推文到自己的时间线
    const retweetPost = {
        id: window.Utils.generateId('rt'),
        accountId: currentData.currentAccountId,
        isRetweet: true,
        originalTweetId: t.id,
        originalAuthor: {
            name: t.aiName || acc.name,
            handle: t.aiHandle || acc.handle,
            avatar: t.aiAvatar || acc.avatar
        },
        originalText: t.text,
        originalImages: t.images || [],
        text: '', // 纯转发没有附加文字
        time: Date.now(),
        likes: 0,
        retweets: 0,
        replies: 0,
        views: 0,
        comments: []
    };

    this.store.update(d => {
        // 添加转发推文
        d.tweets.unshift(retweetPost);

        // 记录转发行为
        if(!d.userRetweets) d.userRetweets = [];
        if(!d.userRetweets.find(r => r.tweetId === t.id && r.accountId === d.currentAccountId)) {
            d.userRetweets.push({
                tweetId: t.id,
                retweetPostId: retweetPost.id,
                time: Date.now(),
                accountId: d.currentAccountId
            });
        }


        // 更新原推文转发数
        const originalTweet = d.tweets.find(x => x.id === t.id);
        if(originalTweet) {
            originalTweet.retweets = (originalTweet.retweets || 0) + 1;
        }
    });

    retweetBtn.querySelector('span').innerText = Twitter_formatCount(t.retweets);


    Twitter_showToast('已转发到你的主页', 'success');
    this.renderHome();
}

// 取消转发
undoRetweet(t, retweetBtn, data) {
    t.retweets = Math.max(0, (t.retweets || 0) - 1);
    retweetBtn.classList.remove('retweeted');
    retweetBtn.querySelector('i').style.color = '';

    this.store.update(d => {
        // 找到并删除转发推文
        const retweetRecord = (d.userRetweets || []).find(r => r.tweetId === t.id);
        if(retweetRecord && retweetRecord.retweetPostId) {
            d.tweets = d.tweets.filter(x => x.id !== retweetRecord.retweetPostId);
        }

        // 删除转发记录
        d.userRetweets = (d.userRetweets || []).filter(r => r.tweetId !== t.id);

        // 更新原推文转发数
        const originalTweet = d.tweets.find(x => x.id === t.id);
        if(originalTweet) {
            originalTweet.retweets = Math.max(0, (originalTweet.retweets || 0) - 1);
        }
    });

    retweetBtn.querySelector('span').innerText = t.retweets;
    Twitter_showToast('已取消转发', 'info');
}

// 打开引用推文模态框
openQuoteModal(originalTweet) {
    // 移除已存在的模态框
    const existing = document.getElementById('tQuoteModal');
    if(existing) existing.remove();

    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);

    let originalAvatar = originalTweet.aiAvatar || acc.avatar;
    if(originalAvatar && originalAvatar.startsWith('img_')) {
        window.db.getImage(originalAvatar).then(url => {
            const avatarDiv = document.getElementById('quoteOriginalAvatar');
            if(avatarDiv) avatarDiv.style.backgroundImage = `url('${url}')`;
        });
    }

    const modal = document.createElement('div');
    modal.id = 'tQuoteModal';
    modal.className = 'sub-page';
    modal.style.cssText = 'display:flex; z-index:80;';
    modal.innerHTML = `
        <div class="sub-header" style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
            <button class="back-btn" id="closeQuoteModal"><i class="fas fa-arrow-left"></i></button>
            <span class="sub-title">引用推文</span>
            <button id="doQuotePost" style="background:#1d9bf0; color:white; border:none; border-radius:20px; padding:8px 16px; font-weight:bold; cursor:pointer;">发布</button>
        </div>
        <div style="padding:15px; flex:1; overflow-y:auto;">
            <div style="display:flex; gap:12px; margin-bottom:15px;">
                <div style="width:48px; height:48px; border-radius:50%; background:url('${acc.avatar ? (acc.avatar.startsWith('img_') ? '' : acc.avatar) : window.Utils.generateDefaultAvatar(acc.name)}') center/cover;"></div>
                <textarea id="quoteText" placeholder="添加评论..." style="flex:1; border:none; outline:none; font-size:16px; resize:none; min-height:80px; font-family:inherit;"></textarea>
            </div>
            <div style="border:1px solid #cfd9de; border-radius:16px; padding:12px; margin-top:10px;">
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
                    <div id="quoteOriginalAvatar" style="width:24px; height:24px; border-radius:50%; background:url('${originalAvatar && !originalAvatar.startsWith('img_') ? originalAvatar : window.Utils.generateDefaultAvatar(originalTweet.aiName || 'User')}') center/cover;"></div>
                    <span style="font-weight:bold; font-size:14px;">${originalTweet.aiName || acc.name}</span>
                    <span style="color:#536471; font-size:14px;">${originalTweet.aiHandle || acc.handle}</span>
                </div>
                <div style="font-size:14px; color:#0f1419;">${originalTweet.text}</div>
            </div>
        </div>
    `;

    document.getElementById('twitterApp').appendChild(modal);

    document.getElementById('closeQuoteModal').onclick = () => modal.remove();
    document.getElementById('doQuotePost').onclick = () => this.publishQuote(originalTweet, modal);
    document.getElementById('quoteText').focus();
}

// 发布引用推文
publishQuote(originalTweet, modal) {
    const text = document.getElementById('quoteText').value.trim();

    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);

    const quoteTweet = {
        id: window.Utils.generateId('quote'),
        accountId: data.currentAccountId,
        isQuote: true,
        quoteId: originalTweet.id,
        quotedTweet: {
            id: originalTweet.id,
            text: originalTweet.text,
            authorName: originalTweet.aiName || acc.name,
            authorHandle: originalTweet.aiHandle || acc.handle,
            authorAvatar: originalTweet.aiAvatar || acc.avatar
        },
        text: text,
        time: Date.now(),
        likes: 0,
        retweets: 0,
        replies: 0,
        views: 0,
        images: [],
        comments: []
    };

    this.store.update(d => {
        d.tweets.unshift(quoteTweet);

        // 更新原推文的引用数（算作转发）
        const original = d.tweets.find(x => x.id === originalTweet.id);
        if(original) {
            original.retweets = (original.retweets || 0) + 1;
        }
    });

    modal.remove();
    Twitter_showToast('引用发布成功', 'success');
    this.renderHome();

    // 触发引用通知
    if(originalTweet.isAI) {
        this.addNotification('quote', acc.name, acc.handle, acc.avatar, originalTweet.text.substring(0, 50));
    }

    // 生成AI回应
    this.generateQuoteInteractions(quoteTweet.id, text, originalTweet);
}

// 生成引用推文的互动
async generateQuoteInteractions(quoteId, quoteText, originalTweet) {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) return;

    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    const prompt = `【世界观】"${worldSetting}"

用户引用了一条推文并评论：
原推文: "${originalTweet.text}"
原作者: ${originalTweet.aiName} (${originalTweet.aiHandle})
用户评论: "${quoteText}"

生成5-10条针对这条引用推文的评论。
包含：赞同用户观点的、反驳的、吐槽原推文的、玩梗的等。

返回JSON数组：
[{"name": "用户名", "handle": "@handle", "text": "评论内容"}]

只返回JSON。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const comments = Twitter_safeParseJSON(res, 'array');

        if(comments && Array.isArray(comments)) {
            this.store.update(d => {
                const tweet = d.tweets.find(x => x.id === quoteId);
                if(tweet) {
                    tweet.views = Math.floor(Math.random() * 5000) + 500;
                    tweet.likes = Math.floor(Math.random() * 200) + 20;
                    tweet.comments = comments.map(c => ({
                        name: c.name,
                        handle: c.handle,
                        text: c.text,
                        time: Date.now() - Math.floor(Math.random() * 3600000),
                        avatar: window.Utils.generateDefaultAvatar(c.name),
                        likes: 0,
                        replies: []
                    }));
                    tweet.replies = tweet.comments.length;
                }
            });
        }
    } catch(e) {
        console.error('[QuoteInteractions]', e);
    }
}

    async openTweetDetail(t) {
        this.currentViewingTweetId = t.id; // 新增：保存当前正在看的帖子ID
        const detail = document.getElementById('tTweetDetail');
        const content = document.getElementById('tDetailContent');
        content.innerHTML = '';

        const mainTweet = await this.createTweetElement(t);
        mainTweet.style.borderBottom = '1px solid #eff3f4';
        content.appendChild(mainTweet);

        // 【新增代码开始】：重试抓取互动按钮。如果当前推文是本人的允许用户主动召唤网友互动
        const dataForMe = this.store.get();
        if (t.accountId === dataForMe.currentAccountId && !t.isAI) {
            const fetchMoreDiv = document.createElement('div');
            fetchMoreDiv.style.cssText = 'padding:10px 15px; border-bottom:1px solid #eff3f4; text-align:center; color:#1d9bf0; cursor:pointer; font-weight:bold; font-size:14px;';
            fetchMoreDiv.innerHTML = '<i class="fas fa-magic"></i> 召唤更多网友来评论/重试获取评论';
            fetchMoreDiv.onclick = (e) => {
                 fetchMoreDiv.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 召唤中...';
                 fetchMoreDiv.style.pointerEvents = 'none';
                                  this.generateInteractions(t.id, t.text, t.images || []).then(() => {

                      fetchMoreDiv.innerHTML = '<i class="fas fa-magic"></i> 召唤更多网友来评论/重试获取评论';
                      fetchMoreDiv.style.pointerEvents = 'auto';
                 });
            };
            content.appendChild(fetchMoreDiv);
        }
        // 【新增代码结束】

        const commentsDiv = document.createElement('div');
        commentsDiv.id = 'tweetComments';
        commentsDiv.style.padding = '0 15px';

const renderComments = async (comments, parentElement, depth = 0) => {
    for(const c of comments) {
        const div = document.createElement('div');
        div.className = 'tweet-item';
        const indent = Math.min(depth * 40, 120); // 最大缩进120px
        div.style.cssText = `border-bottom:1px solid #eff3f4; padding:12px 0; margin-left:${indent}px;`;

        let avatar = window.Utils.generateDefaultAvatar(c.name);
        if(c.avatar) avatar = c.avatar;
        if(avatar.startsWith && avatar.startsWith('img_')) avatar = await window.db.getImage(avatar);

        const replyLabel = depth > 0 ? `<div style="color:#536471; font-size:13px; margin-bottom:4px;">回复楼上</div>` : '';

        div.innerHTML = `
            <div class="tweet-avatar comment-avatar-clickable" data-comment-name="${c.name}" data-comment-handle="${c.handle}" data-comment-avatar="${avatar}" style="background-image:url('${avatar}'); width:${depth > 0 ? 32 : 40}px; height:${depth > 0 ? 32 : 40}px; border-radius:50%; flex-shrink:0; cursor:pointer;"></div>
            <div class="tweet-content" style="flex:1; margin-left:12px;">

                ${replyLabel}
                <div class="tweet-header">
                    <span class="tweet-name comment-name-clickable" style="font-weight:bold; cursor:pointer;" data-cn="${c.name}" data-ch="${c.handle}" data-ca="${avatar}">${c.name}</span>
                    <span class="tweet-handle comment-name-clickable" style="color:#536471; margin-left:4px; cursor:pointer;" data-cn="${c.name}" data-ch="${c.handle}" data-ca="${avatar}">${c.handle}</span>
                    <span class="tweet-time" style="color:#536471; margin-left:4px;">${this.timeSince(c.time)}</span>
                </div>

                <div class="tweet-text" style="margin-top:4px;">${c.text}</div>
               <div class="comment-actions" style="display:flex; gap:20px; margin-top:10px; font-size:13px; color:#536471;">
    <span class="reply-to-comment" style="cursor:pointer; display:flex; align-items:center; gap:4px;"><i class="far fa-comment"></i> 回复</span>
    <span class="like-comment" style="cursor:pointer; display:flex; align-items:center; gap:4px;"><i class="far fa-heart"></i> <span class="like-count">${c.likes || 0}</span></span>
    <span class="delete-comment" style="cursor:pointer; display:flex; align-items:center; gap:4px; margin-left:auto; color:#f4212e;"><i class="fas fa-trash"></i></span>
</div>

                <div class="nested-reply-input" style="display:none; margin-top:10px; align-items:center; gap:8px;">
                    <input type="text" placeholder="回复 ${c.name}..." style="flex:1; padding:10px 15px; border:1px solid #cfd9de; border-radius:20px; outline:none;">
                    <button class="send-nested-reply" style="background:#1d9bf0; color:white; border:none; border-radius:20px; padding:8px 16px; font-weight:bold; cursor:pointer;">回复</button>
                </div>
            </div>
        `;

        // 点赞评论
        div.querySelector('.like-comment').onclick = (e) => {
            e.stopPropagation();
            const countSpan = div.querySelector('.like-count');
            const currentLikes = parseInt(countSpan.innerText) || 0;
            countSpan.innerText = currentLikes + 1;
            div.querySelector('.like-comment i').className = 'fas fa-heart';
            div.querySelector('.like-comment i').style.color = '#f91880';
        };

        // 回复按钮
        div.querySelector('.reply-to-comment').onclick = (e) => {
            e.stopPropagation();
            const inputBox = div.querySelector('.nested-reply-input');
            const isHidden = inputBox.style.display === 'none' || inputBox.style.display === '';
            inputBox.style.display = isHidden ? 'flex' : 'none';
            if(isHidden) div.querySelector('.nested-reply-input input').focus();
        };
// 删除评论按钮
div.querySelector('.delete-comment').onclick = (e) => {
    e.stopPropagation();
    if(confirm('确定要删除这条评论吗？')) {
        this.deleteComment(t.id, c.time, c.name);
        // 重新渲染评论
        commentsDiv.innerHTML = '';
        renderAllComments();
    }
};

        // 发送嵌套回复
        div.querySelector('.send-nested-reply').onclick = async (e) => {
            e.stopPropagation();
            const input = div.querySelector('.nested-reply-input input');
            const text = input.value.trim();
            if(!text) return;

            const data = this.store.get();
            const acc = data.accounts.find(a => a.id === data.currentAccountId);

            // 【新增：给嵌套回复也加上 loading 和禁用防止重复发】
            const nestedBtn = div.querySelector('.send-nested-reply');
            nestedBtn.disabled = true;
            nestedBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

            const newReply = {
                name: acc.name,
                handle: acc.handle,
                text: text,
                time: Date.now(),
                avatar: acc.avatar,
                likes: 0,
                replies: []
            };

            if(!c.replies) c.replies = [];
            c.replies.push(newReply);

            this.store.update(d => {
                const tweet = d.tweets.find(x => x.id === t.id);
                if(tweet) {
                    const findAndAddReply = (comments) => {
                        for(let cm of comments) {
                            if(cm.name === c.name && cm.time === c.time) {
                                if(!cm.replies) cm.replies = [];
                                cm.replies.push(newReply);
                                return true;
                            }
                            if(cm.replies && findAndAddReply(cm.replies)) return true;
                        }
                        return false;
                    };
                    findAndAddReply(tweet.comments);
                    tweet.replies++;
                }
            });

            input.value = '';
            div.querySelector('.nested-reply-input').style.display = 'none';

            // 【新增】：不论什么时候发嵌套回复都触发 AI 独立的二级反馈
            await this.triggerReplyInteraction(t, text, newReply.id);

            commentsDiv.innerHTML = '';
            await renderAllComments();
        };

        // 评论者头像点击 → 打开主页
        const avatarEl = div.querySelector('.comment-avatar-clickable');
        if(avatarEl) {
            avatarEl.onclick = (e) => {
                e.stopPropagation();
                const cName = avatarEl.dataset.commentName;
                const cHandle = avatarEl.dataset.commentHandle;
                const cAvatar = avatarEl.dataset.commentAvatar;
                // 读取已保存的profile信息
                const savedInfo = (this.store.get().profileInfos || {})[cHandle];
                this.renderProfile({
                    name: savedInfo ? savedInfo.name : cName,
                    handle: cHandle || ('@' + cName),
                    avatar: savedInfo ? savedInfo.avatar : cAvatar,
                    bio: savedInfo ? savedInfo.bio : '',
                    followers: savedInfo ? savedInfo.followers : 0,
                    following: savedInfo ? savedInfo.following : 0
                });
            };
        }
        // 评论者名字/handle点击 → 打开主页
        div.querySelectorAll('.comment-name-clickable').forEach(el => {
            el.onclick = (e) => {
                e.stopPropagation();
                const cName = el.dataset.cn;
                const cHandle = el.dataset.ch;
                const cAvatar = el.dataset.ca;
                const savedInfo = (this.store.get().profileInfos || {})[cHandle];
                this.renderProfile({
                    name: savedInfo ? savedInfo.name : cName,
                    handle: cHandle || ('@' + cName),
                    avatar: savedInfo ? savedInfo.avatar : cAvatar,
                    bio: savedInfo ? savedInfo.bio : '',
                    followers: savedInfo ? savedInfo.followers : 0,
                    following: savedInfo ? savedInfo.following : 0
                });
            };
        });

        parentElement.appendChild(div);

        // 递归渲染子回复，depth+1实现缩进

        if(c.replies && c.replies.length > 0) {
            await renderComments(c.replies, parentElement, depth + 1);
        }
    }
};

const renderAllComments = async () => {
    commentsDiv.innerHTML = '';
    // 【修改点：从store里面实时拉取推文防止老数据残留】
    const latestStoreData = this.store.get();
    const updatedTweet = latestStoreData.tweets.find(x => x.id === t.id) || t;
    if(updatedTweet.comments && updatedTweet.comments.length > 0) {
        await renderComments(updatedTweet.comments, commentsDiv, 0);
    } else {
        commentsDiv.innerHTML = '<div style="padding:20px;text-align:center;color:#999;">暂无评论</div>';
    }
};

await renderAllComments();

        content.appendChild(commentsDiv);
        // 确保关闭按钮可用
const closeDetailBtn = document.getElementById('closeTweetDetail');
const newCloseDetailBtn = closeDetailBtn.cloneNode(true);
closeDetailBtn.parentNode.replaceChild(newCloseDetailBtn, closeDetailBtn);
newCloseDetailBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    detail.style.display = 'none';
});

        detail.style.display = 'flex';

        // Reply Logic
        const replyBtn = document.getElementById('tweetReplyBtn');
        const replyInput = document.getElementById('tweetReplyInput');

replyBtn.onclick = async () => {
    const text = replyInput.value.trim();
    if(!text) return;

    // 防重复点击 - 加 loading
    replyBtn.disabled = true;
    replyBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);

    const replyId = window.Utils.generateId('reply');
    const newComment = {
        id: replyId,
        name: acc.name,
        handle: acc.handle,
        text: text,
        time: Date.now(),
        avatar: acc.avatar,
        likes: 0,
        replies: []
    };

    // ★ 确保推文存在于 store 中（修复搜索结果/角色主页点赞页打开的推文）
    this.store.update(d => {
        let tweet = d.tweets.find(x => x.id === t.id);
        if(!tweet) {
            // 推文不在store中，先插入
            tweet = {
                id: t.id,
                accountId: t.accountId || '__external',
                isAI: t.isAI || false,
                aiName: t.aiName || '',
                aiHandle: t.aiHandle || '',
                aiAvatar: t.aiAvatar || '',
                text: t.text || '',
                time: t.time || Date.now(),
                likes: t.likes || 0,
                retweets: t.retweets || 0,
                replies: t.replies || 0,
                views: t.views || 0,
                images: t.images || [],
                poll: t.poll || null,
                quoteId: t.quoteId || null,
                comments: t.comments ? JSON.parse(JSON.stringify(t.comments)) : []
            };
            d.tweets.push(tweet);
        }
        if(!tweet.comments) tweet.comments = [];
        tweet.comments.push(newComment);
        tweet.replies = (tweet.replies || 0) + 1;
        // 记录用户回复行为
        if(!d.userReplies) d.userReplies = [];
        d.userReplies.push({
            replyId: replyId,
            tweetId: t.id,
            text: text,
            time: Date.now(),
            accountId: d.currentAccountId,
            originalTweet: {
                id: t.id,
                text: t.text,
                authorName: t.aiName || acc.name,
                authorHandle: t.aiHandle || acc.handle,
                authorAvatar: t.aiAvatar || acc.avatar
            }
        });

    });

    // ★ 从 store 刷新 t 对象保持同步
    const refreshT = () => {
        const freshData = this.store.get();
        const freshTweet = freshData.tweets.find(x => x.id === t.id);
        if(freshTweet) {
            t.comments = freshTweet.comments;
            t.replies = freshTweet.replies;
            t.likes = freshTweet.likes;
            t.retweets = freshTweet.retweets;
            t.views = freshTweet.views;
        }
    };

    refreshT();

    replyInput.value = '';

    // 【修改点：不仅清空界面直接触发AI对于用户此次评论的附和回复机制】
    await this.triggerReplyInteraction(t, text, replyId);

    commentsDiv.innerHTML = '';
    await renderAllComments();

    // 恢复按钮状态
    replyBtn.disabled = false;
    replyBtn.innerHTML = 'Reply';

    // AI Auto Reply
    const apiConfig = window.API.getConfig();
    if(apiConfig.chatApiKey) {
        const currentData = this.store.get();
        const currentAccount = currentData.accounts.find(a => a.id === currentData.currentAccountId);
        const userHandle = currentAccount ? currentAccount.handle : '@me';
        const userName = currentAccount ? currentAccount.name : '用户';
        const settings = this.getCurrentSettings();
        const worldSetting = settings.worldSetting || '现代社会';

const forbiddenInfo = this.getAllAccountForbiddenInfo();
const reservedHandlesForPrompt = this.getReservedHandles();
const reservedListForPrompt = Array.from(reservedHandlesForPrompt).join(', ');
const knownNPCsForReply = this.getKnownNPCContext();
const knownNPCListForReply = Object.entries(knownNPCsForReply).slice(0, 20).map(([n, h]) => `${n} → ${h}`).join('\n');
const npcConsistencyForReply = knownNPCListForReply ? `\n【已有NPC - 可复用他们的handle】\n${knownNPCListForReply}\n` : '';
const isSoftwareSharedForReply = settings.softwareMemorySharing !== false;

const prompt = `【世界观 - 必须遵守】
"${worldSetting}"
${isSoftwareSharedForReply ? '' : '\n注意：当前为软件记忆隔离模式不要提及QQ等其他软件上的任何信息。\n'}

【绝对禁止事项 - 违反将导致生成完全失败】
1. 绝对禁止生成以下任何用户的评论：${forbiddenInfo.accountDetails}
2. 绝对禁止使用以下任何保留handle作为评论者：${reservedListForPrompt}
3. 绝对禁止使用以下任何名字作为评论者名：${forbiddenInfo.nameList}
4. 所有评论者必须是虚构的其他用户或原推主
5. 如果使用已有NPC角色必须复用其已有的handle
${npcConsistencyForReply}

推文内容: "${t.text}"
原推主: ${t.aiName || '未知'} (${t.aiHandle || '@unknown'})
用户刚才回复说: "${text}"

请生成2-10条针对用户这条回复的回复（嵌套回复）。
要求：
1. 必须是直接回复用户刚才说的话不是回复原推文
2. 可以包含原推主的回复、其他围观群众的回复
3. 态度可以是赞同、反驳、吐槽、玩梗等
4. 极度拟人化像真实推特评论区
5. 所有内容必须符合世界观"${worldSetting}"

返回JSON数组:
[{"name": "用户名", "handle": "@handle", "text": "针对用户回复的内容", "isAuthor": false}]

isAuthor=true表示是原推主回复，false表示是其他人回复。
只返回JSON数组。`;


        try {
            const res = await window.API.callAI(prompt, apiConfig);
            const replies = Twitter_safeParseJSON(res, 'array');

if(Array.isArray(replies)) {
    const filteredReplies = replies.filter(r => {
        const handle = (r.handle || '').toLowerCase();
        const name = (r.name || '').toLowerCase();

        // 检查保留handle
        if(reservedHandlesForPrompt.has(handle)) return false;

        // 检查是否冒充任何用户账号
        const isImpersonating = data.accounts.some(a =>
            a.handle.toLowerCase() === handle ||
            a.name.toLowerCase() === name
        );
        if(isImpersonating) return false;

        return handle !== '@me' &&
               handle !== '@user' &&
               name !== '我' &&
               name !== 'me' &&
               name !== 'user' &&
               name !== '用户';
    });




                if(filteredReplies.length > 0) {
                    this.store.update(d => {
                        const tweet = d.tweets.find(x => x.id === t.id);
                        if(tweet) {
                            const userComment = tweet.comments.find(c => c.id === replyId);
                            if(userComment) {
                                if(!userComment.replies) userComment.replies = [];
                                filteredReplies.forEach(r => {
                                    let avatar = window.Utils.generateDefaultAvatar(r.name);
                                    if(r.isAuthor && t.aiAvatar) {
                                        avatar = t.aiAvatar;
                                        r.name = t.aiName || r.name;
                                        r.handle = t.aiHandle || r.handle;
                                    }
                                    userComment.replies.push({
                                        name: r.name,
                                        handle: r.handle,
                                        text: r.text,
                                        time: Date.now() + Math.floor(Math.random() * 60000),
                                        avatar: avatar,
                                        likes: 0,
                                        replies: []
                                    });
                                });
                                tweet.replies += filteredReplies.length;
                            }
                        }
                    });

                    // ★ 从 store 刷新 t，确保本地对象与 store 一致
                    refreshT();

                    await renderAllComments();
                }
            }
        } catch(e) {
            console.error('AI reply generation failed:', e);
        }
    }
};


    }


/**
 * 统一的时间线生成方法
 * @param {string} mode - 'recommend' | 'following'
 */

async generateTimeline(mode = 'recommend') {
    /*
   📍 位置：class TwitterApp -> generateTimeline(mode = 'recommend') 函数体内第一行
   🛠️ 操作：在函数开始处插入这段网络自检与超时控制逻辑
   💡 作用：修复老板提到的“无法生成内容”和“经常卡住”的问题强制执行 30 秒超时断开防止网页假死
*/

// ============ 程序员修复：网络保护与性能优化重写开始 ============
const apiConfig = window.API.getConfig();
if(!apiConfig.chatApiKey) {
    Twitter_showToast('老板请先在系统设置里配置 API Key 才能生成哦！', 'error');
    return;
}

// 强制清空可能导致卡顿的旧临时数据
this.pendingPostImages = this.pendingPostImages || [];

// 手机端性能优化：如果列表过长先进行虚拟清理防止内存溢出导致卡死
const tweetListEl = document.getElementById('tweetList');
if (tweetListEl && tweetListEl.children.length > 50) {
    for (let i = 0; i < 20; i++) tweetListEl.removeChild(tweetListEl.lastChild);
}

const btn = document.getElementById('tHomeGenBtn');
Twitter_setButtonLoading(btn, true);

// 增加 30 秒强制超时控制防止 API 响应过慢导致手机端界面完全卡死
const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('TIMEOUT')), 30000)
);
// ============ 程序员修复：网络保护与性能优化重写结束 ============

// [下一行原代码应该是] const data = this.store.get();

    const data = this.store.get();
    const settings = this.getCurrentSettings();
    const globalSettings = data.globalSettings || {};
    const worldSetting = settings.worldSetting || '现代社会';
    const isSoftwareShared = settings.softwareMemorySharing !== false;

// [上一行] const isSoftwareShared = settings.softwareMemorySharing !== false;
// ========== 替换开始 ==========
    // ★ 核心修复：不再直接读 localStorage，改用保镖函数获取最新 QQ 数据
    const qqDataRaw = isSoftwareShared
        ? await window.getLatestQQData()
        : { friends: [] };
    const qqData = qqDataRaw || { friends: [] };
// ========== 替换结束 ==========
// [下一行] // ★ 获取所有账号的禁止信息


    // ★ 获取所有账号的禁止信息（防止NPC冒充任何用户账号）
    const forbiddenInfo = this.getAllAccountForbiddenInfo();
    const currentAccount = data.accounts.find(a => a.id === data.currentAccountId);
    const userHandle = currentAccount ? currentAccount.handle : '@me';
    const userName = currentAccount ? currentAccount.name : '用户';

    // 获取角色信息
    const boundRoles = settings.boundRoles || [];
    const enabledRoles = settings.enabledRoles || [];
    const manualFollowing = settings.followingList || [];

    // 构建角色上下文
    const followingInfo = [];

    for(const b of boundRoles) {
        const f = qqData.friends.find(fr => fr.id === b.qqId);
        if(f) {
            followingInfo.push({
                name: f.name,
                handle: b.twitterHandle,
                persona: isSoftwareShared ? (f.persona || '') : '', // ★ 隔离时不传人设
                avatar: f.avatar,
                memoryShared: isSoftwareShared // ★ 隔离时强制为false
            });
        }
    }

    for(const b of enabledRoles) {
        const f = qqData.friends.find(fr => fr.id === b.qqId);
        if(f) {
            followingInfo.push({
                name: f.name,
                handle: b.twitterHandle,
                persona: isSoftwareShared ? (f.persona || '') : '',
                avatar: f.avatar,
                memoryShared: false
            });
        }
    }

    for(const handle of manualFollowing) {
        const existingTweet = data.tweets.find(t => t.isAI && t.aiHandle === handle);
        if(existingTweet) {
            followingInfo.push({
                name: existingTweet.aiName,
                handle: handle,
                persona: '',
                avatar: existingTweet.aiAvatar,
                memoryShared: false
            });
        }
    }

    if(mode === 'following' && followingInfo.length === 0) {
        Twitter_showToast('暂无关注的用户请先绑定角色或关注其他用户', 'info');
        Twitter_setButtonLoading(btn, false);
        return;
    }

    // 构建角色上下文字符串
    let roleContext = '';
    if(mode === 'following') {
        roleContext = followingInfo.map(f =>
            `${f.name} (${f.handle})${f.persona ? ` - 人设:${f.persona}` : ''}${f.memoryShared ? ' [记忆互通]' : ' [记忆隔离]'}`
        ).join('\n');
    } else {
        const boundContext = boundRoles.map(b => {
            const f = qqData.friends.find(fr => fr.id === b.qqId);
            if(!f) return '';
            const persona = isSoftwareShared ? (f.persona || '无') : '无';
            const knowsUser = isSoftwareShared ? '知道用户' : '不认识用户';
            return `${f.name} (${b.twitterHandle}, 人设: ${persona}, ${knowsUser})`;
        }).filter(Boolean).join('; ');

        const enabledContext = enabledRoles.map(b => {
            const f = qqData.friends.find(fr => fr.id === b.qqId);
            if(!f) return '';
            const persona = isSoftwareShared ? (f.persona || '无') : '无';
            return `${f.name} (${b.twitterHandle}, 人设: ${persona}, 不认识用户)`;
        }).filter(Boolean).join('; ');

        roleContext = `绑定角色: ${boundContext || '无'}\n开启角色: ${enabledContext || '无'}`;
    }

    // ★ 全局记忆 - 仅在软件记忆互通时使用
    let memoryPrompt = '';
    if(isSoftwareShared && window.MemoryManager) {
        const globalContext = window.MemoryManager.getGlobalContext();
        if(globalContext.recentChats && globalContext.recentChats.length > 0) {
            memoryPrompt = `\n[最近发生的事]:\n${globalContext.recentChats.join('\n')}\n`;
        }
    }

    // 记忆总结（推特内部记忆不受隔离影响）
    const memoryItemsForPrompt = this.getMemoryItems();
    let memorySummaryContext = memoryItemsForPrompt.length > 0 ? `\n[记忆总结]:\n${memoryItemsForPrompt.map(m => '· ' + m.text).join('\n')}\n` : '';

    // ★ 保留handle列表（已包含所有账号的所有角色）
    const reservedHandles = this.getReservedHandles();
    const reservedList = Array.from(reservedHandles).join(', ');

    // 已知NPC映射
    const knownNPCs = this.getKnownNPCContext();
    const knownNPCList = Object.entries(knownNPCs).slice(0, 30).map(([name, handle]) => `${name} → ${handle}`).join('\n');
    const npcConsistencyContext = knownNPCList ? `\n【已有NPC handle映射 - 如果生成同名NPC请复用相同handle】\n${knownNPCList}\n` : '';

    // ★ 构建prompt - 使用全账号禁止列表
    const prompt = `【世界观设定 - 必须严格遵守】
"${worldSetting}"
所有生成的推文内容、用户身份、话题都必须符合这个世界观。

【绝对禁止事项 - 违反将导致生成完全失败】
1. 绝对禁止生成以下任何用户的推文：${forbiddenInfo.accountDetails}
2. 绝对禁止使用以下任何handle作为推文作者：${reservedList}
3. 绝对禁止使用以下任何名字作为推文作者名：${forbiddenInfo.nameList}
4. 只能生成其他虚构NPC角色的推文
5. 如果使用已有NPC角色必须复用其已有的handle
${isSoftwareShared ? '' : '6. 当前为软件记忆隔离模式角色不知道QQ等其他软件上的任何信息'}

【角色信息】
${roleContext}
${memoryPrompt}
${memorySummaryContext}
${npcConsistencyContext}

【生成要求】
1. 生成10-15条推特推文
2. 极度拟人化：口语、缩写、网络梗、Emoji、情绪发泄、日常琐事
3. ${mode === 'following' ? '只生成关注列表中角色的推文' : '包含绑定角色、开启角色、路人/大V/网红的推文'}
4. ${mode === 'following' && followingInfo.some(f => f.memoryShared) ? '记忆互通角色可以提到与用户的聊天内容' : ''}
5. 每条推文包含互动数据
6. 所有内容必须符合世界观"${worldSetting}"

返回JSON数组：
[{"n":"用户名","h":"@handle","t":"推文内容","v":浏览量,"l":点赞数,"r":转发数}]

字段说明：n=名字, h=handle, t=推文内容, v=浏览量(1000-50000), l=点赞(10-2000), r=转发(5-500)

只返回JSON数组不要解释。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const tweets = Twitter_safeParseJSON(res, 'array');

        if(!tweets || !Array.isArray(tweets)) {
            Twitter_showToast('AI返回格式错误请重试', 'error');
            Twitter_setButtonLoading(btn, false);
            return;
        }

        const newTweets = [];
        for(const t of tweets) {
            let name = t.n || t.name || 'Unknown';
            let handle = t.h || t.handle || '@unknown';
            const text = t.t || t.text || '';
            const views = t.v || t.views || Math.floor(Math.random() * 5000);
            const likes = t.l || t.likes || Math.floor(Math.random() * 500);
            const retweets = t.r || t.retweets || Math.floor(Math.random() * 100);

            // ★ 加强过滤：检查所有账号的name和handle
            const handleLower = handle.toLowerCase();
            const nameLower = name.toLowerCase();

            // 检查是否冒充任何用户账号
            const isImpersonatingAccount = data.accounts.some(a =>
                a.handle.toLowerCase() === handleLower ||
                a.name.toLowerCase() === nameLower
            );

            if(isImpersonatingAccount || reservedHandles.has(handleLower) ||
               nameLower === '我' || nameLower === 'me' || nameLower === 'user' || nameLower === '用户') {
                // 但如果是following模式下的角色推文应该保留
                const isExpectedRole = followingInfo.some(f => f.handle.toLowerCase() === handleLower);
                if(!isExpectedRole) {
                    console.warn(`[Twitter] 过滤掉冲突的推文: ${name} (${handle})`);
                    continue;
                }
            }

            // ★★★ 核心修复：模糊匹配绑定角色强制修正 name 和 avatar ★★★
            // 问题根因：AI返回的name/handle可能与绑定角色不完全一致
            // 导致推文看起来像陌生人发的
            let avatar = '';
            let matchedRole = null;

            // 策略1：精确handle匹配（不区分大小写）
            matchedRole = followingInfo.find(f => f.handle.toLowerCase() === handleLower);

            // 策略2：handle去掉@后匹配（防止AI返回时漏掉@或多加@）
            if(!matchedRole) {
                const bareHandle = handleLower.replace(/^@+/, '');
                matchedRole = followingInfo.find(f => f.handle.toLowerCase().replace(/^@+/, '') === bareHandle);
            }

            // 策略3：用name模糊匹配绑定角色（AI可能改了handle但name对得上）
            if(!matchedRole) {
                matchedRole = followingInfo.find(f => {
                    if(!f.name) return false;
                    const fNameLower = f.name.toLowerCase();
                    // 完全匹配名字
                    if(fNameLower === nameLower) return true;
                    // 名字包含关系（比如AI返回"小花酱"但绑定的是"小花"）
                    if(nameLower.includes(fNameLower) || fNameLower.includes(nameLower)) return true;
                    return false;
                });
            }

            // 策略4：从boundRoles/enabledRoles直接用qqId查找（兜底）
            if(!matchedRole) {
                for(const b of boundRoles) {
                    const f = qqData.friends.find(fr => fr.id === b.qqId);
                    if(f) {
                        const bHandleLower = b.twitterHandle.toLowerCase();
                        const bNameLower = f.name.toLowerCase();
                        const bareHandle = handleLower.replace(/^@+/, '');
                        const bBareHandle = bHandleLower.replace(/^@+/, '');
                        if(bBareHandle === bareHandle || bNameLower === nameLower ||
                           nameLower.includes(bNameLower) || bNameLower.includes(nameLower)) {
                            matchedRole = { name: f.name, handle: b.twitterHandle, avatar: f.avatar, persona: f.persona || '' };
                            break;
                        }
                    }
                }
            }
            if(!matchedRole) {
                for(const b of enabledRoles) {
                    const f = qqData.friends.find(fr => fr.id === b.qqId);
                    if(f) {
                        const bHandleLower = b.twitterHandle.toLowerCase();
                        const bNameLower = f.name.toLowerCase();
                        const bareHandle = handleLower.replace(/^@+/, '');
                        const bBareHandle = bHandleLower.replace(/^@+/, '');
                        if(bBareHandle === bareHandle || bNameLower === nameLower ||
                           nameLower.includes(bNameLower) || bNameLower.includes(nameLower)) {
                            matchedRole = { name: f.name, handle: b.twitterHandle, avatar: f.avatar, persona: f.persona || '' };
                            break;
                        }
                    }
                }
            }

            // ★ 如果匹配到了绑定角色强制用角色的真实信息覆盖AI返回的值
            if(matchedRole) {
                console.log(`[Twitter] 角色匹配成功: AI返回"${name}(${handle})" → 修正为"${matchedRole.name}(${matchedRole.handle})"`);
                name = matchedRole.name;       // 强制用绑定角色的真实名字
                handle = matchedRole.handle;   // 强制用绑定角色的真实handle
                avatar = matchedRole.avatar || '';  // 强制用绑定角色的真实头像
            }

            // 如果没匹配到角色走原来的头像查找逻辑（NPC等）
            if(!avatar) {
                const roleInfo = followingInfo.find(f => f.handle === handle);
                const bound = boundRoles.find(b => b.twitterHandle === handle);
                const enabled = enabledRoles.find(b => b.twitterHandle === handle);

                if(roleInfo && roleInfo.avatar) {
                    avatar = roleInfo.avatar;
                } else if(bound) {
                    const f = qqData.friends.find(fr => fr.id === bound.qqId);
                    if(f) avatar = f.avatar;
                } else if(enabled) {
                    const f = qqData.friends.find(fr => fr.id === enabled.qqId);
                    if(f) avatar = f.avatar;
                }
            }

            // 最终兜底：使用默认头像
            if(!avatar) {
                avatar = window.Utils.generateDefaultAvatar(name);
            }

            newTweets.push({
                id: window.Utils.generateId('tweet'),
                accountId: data.currentAccountId,
                isAI: true,
                aiName: name,
                aiHandle: handle,
                aiAvatar: avatar,
                text: text,
                time: Date.now() - Math.floor(Math.random() * 3600000),
                likes: likes,
                retweets: retweets,
                replies: Math.floor(Math.random() * 50),
                views: views,
                images: [],
                quoteId: null,
                comments: []
            });
        }


        if(newTweets.length === 0) {
            Twitter_showToast('生成失败请重试', 'error');
            Twitter_setButtonLoading(btn, false);
            return;
        }

        this.store.update(d => d.tweets.push(...newTweets));

        if(mode === 'following') {
            this.renderHomeContent();
        } else {
            this.renderHome();
        }

        Twitter_showToast(`成功生成 ${newTweets.length} 条推文`, 'success');

        if(Math.random() > 0.5 && newTweets.length > 0) {
            const randomTweet = newTweets[Math.floor(Math.random() * newTweets.length)];
            this.addNotification('follow', randomTweet.aiName, randomTweet.aiHandle, randomTweet.aiAvatar, '');
        }

        if(Math.random() < 0.3) {
            this.generateFanDM();
        }

        const currentAcc = data.accounts.find(a => a.id === data.currentAccountId);
        if(currentAcc) {
            const followerGain = Math.floor(Math.random() * 5) + 1;
            this.updateFollowerDelta(currentAcc.handle, followerGain);
        }

    } catch(e) {
        console.error(e);
        Twitter_showToast('生成失败请重试', 'error');
    } finally {
        Twitter_setButtonLoading(btn, false);
    }
}



async renderSearch() {
    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';
    const data = this.store.get();

    const container = document.getElementById('t-search');
    container.innerHTML = `
        <div class="t-search-header" style="display:flex; align-items:center; gap:10px; padding:10px 16px;">
            <input type="text" class="t-search-input" id="tSearchInput" placeholder="搜索" style="flex:1;">
            <div id="tSearchBtn" style="width:40px; height:40px; border-radius:50%; background:var(--tw-accent); display:flex; justify-content:center; align-items:center; cursor:pointer; color:white;">
                <i class="fas fa-search"></i>
            </div>
        </div>
        <div id="searchHistoryContainer"></div>
        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 16px; border-bottom:1px solid var(--tw-border);">
            <span style="font-weight:800; font-size:20px;">热门趋势</span>
            <div id="tTrendsGenBtn" style="padding:8px 16px; border-radius:20px; background:var(--tw-accent); color:white; cursor:pointer; font-size:14px; font-weight:700;">
                <i class="fas fa-magic" style="margin-right:5px;"></i>生成
            </div>
        </div>
        <div class="t-trends-list" id="tTrendsList"></div>
    `;

    // 渲染搜索历史
    this.renderSearchHistory(document.getElementById('searchHistoryContainer'));

    const input = document.getElementById('tSearchInput');
    input.onkeydown = (e) => {
        if(e.key === 'Enter' && e.target.value.trim()) {
            this.addSearchHistory(e.target.value.trim());
            this.performSearch(e.target.value.trim());
        }
    };

    document.getElementById('tSearchBtn').onclick = () => {
        const query = document.getElementById('tSearchInput').value.trim();
        if(query) {
            this.addSearchHistory(query);
            this.performSearch(query);
        } else {
            Twitter_showToast('请输入搜索内容', 'info');
        }
    };

    document.getElementById('tTrendsGenBtn').onclick = () => this.generateTrends();

    // ★ 关键改动：优先使用缓存的热搜
    const cachedTrends = data.cachedTrends || [];
    if(cachedTrends.length > 0) {
        this.renderTrendsList(cachedTrends);
    } else {
        document.getElementById('tTrendsList').innerHTML = '<div style="text-align:center;padding:30px;color:var(--tw-text-secondary);"><i class="far fa-compass" style="font-size:36px; display:block; margin-bottom:10px;"></i>点击上方"生成"按钮获取热搜</div>';
    }
}

// ★ 新增：渲染热搜列表（抽取为独立方法复用）
renderTrendsList(trends) {
    const list = document.getElementById('tTrendsList');
    if(!list) return;
    list.innerHTML = '';

    trends.forEach((t, index) => {
        const div = document.createElement('div');
        div.style.cssText = 'padding:14px 16px; border-bottom:1px solid var(--tw-border); cursor:pointer; transition:background 0.15s;';
        div.onmouseover = () => div.style.background = 'var(--tw-bg-hover)';
        div.onmouseout = () => div.style.background = '';

        div.innerHTML = `
            <div style="font-size:13px; color:var(--tw-text-secondary);">${t.rank || index + 1} · ${t.category || 'Trending'}</div>
            <div style="font-weight:700; margin:3px 0; font-size:15px;">#${t.topic || '话题'}</div>
            <div style="font-size:13px; color:var(--tw-text-secondary);">${t.posts || '1K'} posts</div>
        `;
        div.onclick = () => {
            this.addSearchHistory(t.topic);
            this.performSearch(t.topic);
        };
        list.appendChild(div);
    });
}


async generateTrends() {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) {
        Twitter_showToast('请先配置 API Key', 'error');
        return;
    }

    const btn = document.getElementById('tTrendsGenBtn');
    Twitter_setButtonLoading(btn, true);

    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    const prompt = `【世界观】"${worldSetting}"

基于这个世界观生成8-12个推特热搜话题。
要求：
1. 符合世界观设定
2. 包含不同类型：新闻事件、娱乐八卦、网络热梗、社会话题等
3. 热度数据要合理

返回JSON数组：
[{"rank": 1, "topic": "话题名称", "posts": "1.2M", "category": "类别"}]

只返回JSON数组。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const trends = Twitter_safeParseJSON(res, 'array');

        if(!trends || !Array.isArray(trends)) {
            Twitter_showToast('生成失败请重试', 'error');
            Twitter_setButtonLoading(btn, false, '<i class="fas fa-magic" style="margin-right:5px;"></i>生成');
            return;
        }

        const list = document.getElementById('tTrendsList');
        list.innerHTML = '';

        trends.forEach((t, index) => {
            const div = document.createElement('div');
            div.className = 't-trend-item';
            div.style.cssText = 'padding:15px; border-bottom:1px solid #eff3f4; cursor:pointer; transition:background 0.2s;';
            div.onmouseover = () => div.style.background = '#f7f9f9';
            div.onmouseout = () => div.style.background = '';

            const categoryColors = {
                '娱乐': '#f91880',
                '新闻': '#1d9bf0',
                '体育': '#00ba7c',
                '游戏': '#7856ff',
                '科技': '#ff7a00'
            };
            const categoryColor = categoryColors[t.category] || '#536471';

            div.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <div>
                        <div style="font-size:13px; color:#536471;">${t.rank || index + 1} · ${t.category || 'Trending'}</div>
                        <div style="font-weight:bold; margin:4px 0; font-size:15px;">#${t.topic || '话题'}</div>
                        <div style="font-size:13px; color:#536471;">${t.posts || '1K'} posts</div>
                    </div>
                    <div style="width:8px; height:8px; border-radius:50%; background:${categoryColor};"></div>
                </div>
            `;
            div.onclick = () => this.performSearch(t.topic);
            list.appendChild(div);
        });
        // ↓↓↓ 新增：缓存热搜到store ↓↓↓
        this.store.update(d => {
            d.cachedTrends = trends.map((t, i) => ({
                rank: t.rank || i + 1,
                topic: t.topic,
                posts: t.posts,
                category: t.category
            }));
        });
        this.renderTrendsList(trends);
        // ↑↑↑ 新增结束 ↑↑↑

        Twitter_showToast(`成功生成 ${trends.length} 个热搜`, 'success');

    } catch(e) {
        console.error('[Trends] Error:', e);
        Twitter_showToast('生成失败', 'error');
    } finally {
        Twitter_setButtonLoading(btn, false, '<i class="fas fa-magic" style="margin-right:5px;"></i>生成');
    }
}

async performSearch(query) {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) {
        Twitter_showToast('请先配置 API Key', 'error');
        return;
    }

    // 获取当前账号信息和世界观
    const data = this.store.get();
    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';
    const currentAccount = data.accounts.find(a => a.id === data.currentAccountId);
    const userHandle = currentAccount ? currentAccount.handle : '@me';
    const userName = currentAccount ? currentAccount.name : '用户';

    const container = document.getElementById('t-search');
    container.innerHTML = `
        <div class="t-search-header">
            <div style="display:flex; align-items:center; gap:10px;">
                <i class="fas fa-arrow-left" style="cursor:pointer;" onclick="window.TwitterApp.renderSearch()"></i>
                <input type="text" class="t-search-input" value="${query}" style="flex:1;">
            </div>
        </div>
        <div style="display:flex; border-bottom:1px solid #eff3f4;">
            <div class="t-search-tab active" data-stab="recommend" style="flex:1; text-align:center; padding:15px; cursor:pointer; font-weight:bold; border-bottom:3px solid #1d9bf0;">推荐</div>
            <div class="t-search-tab" data-stab="replies" style="flex:1; text-align:center; padding:15px; cursor:pointer; color:#536471;">回复</div>
            <div class="t-search-tab" data-stab="users" style="flex:1; text-align:center; padding:15px; cursor:pointer; color:#536471;">用户</div>
        </div>
        <div id="searchResults" style="overflow-y:auto;"></div>
    `;

    this.currentSearchQuery = query;
    this.searchData = { tweets: [], replies: [], users: [] };

    // Tab switching
    container.querySelectorAll('.t-search-tab').forEach(tab => {
        tab.onclick = () => {
            container.querySelectorAll('.t-search-tab').forEach(t => {
                t.classList.remove('active');
                t.style.borderBottom = 'none';
                t.style.color = '#536471';
            });
            tab.classList.add('active');
            tab.style.borderBottom = '3px solid #1d9bf0';
            tab.style.color = '#000';
            this.renderSearchTab(tab.dataset.stab);
        };
    });

    // Generate search results
    const resultsDiv = document.getElementById('searchResults');
    resultsDiv.innerHTML = '<div style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> 搜索中...</div>';

    const prompt = `【世界观 - 必须遵守】
"${worldSetting}"

【禁止事项】
1. 禁止生成用户本人的内容（用户名:${userName}，handle:${userHandle}）
2. 禁止使用 @me 或 @user 作为handle

搜索关键词："${query}"

生成推特搜索结果：
1. 5-7条相关推文（每条带2-3条评论）
2. 5条回复其他推文的评论
3. 5个相关用户资料

所有内容必须符合世界观"${worldSetting}"。

返回JSON格式：
{
    "tweets": [
        {
            "name": "用户名",
            "handle": "@handle",
            "text": "推文内容",
            "likes": 100,
            "retweets": 20,
            "comments": [
                {"name": "评论者", "handle": "@commenter", "text": "评论内容"}
            ]
        }
    ],
    "replies": [
        {
            "name": "回复者",
            "handle": "@handle",
            "text": "回复内容",
            "originalText": "原推文内容",
            "originalAuthor": "原作者"
        }
    ],
    "users": [
        {
            "name": "用户名",
            "handle": "@handle",
            "bio": "简介",
            "followers": 1000,
            "verified": false
        }
    ]
}

只返回JSON不要解释。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);

        // 使用安全解析
        let parsed = Twitter_safeParseJSON(res, 'object');

        if(!parsed) {
            // 尝试提取JSON对象
            const match = res.match(/\{[\s\S]*\}/);
            if(match) {
                try {
                    parsed = JSON.parse(match[0]);
                } catch(e) {
                    console.error('[Search] JSON parse failed:', e);
                }
            }
        }

        if(!parsed) {
            resultsDiv.innerHTML = '<div style="text-align:center; padding:20px; color:#e0245e;">搜索结果解析失败请重试</div>';
            return;
        }

        // 过滤掉扮演用户的内容
        const filterUser = (item) => {
            if(!item) return false;
            const handle = (item.handle || '').toLowerCase();
            const name = item.name || '';
            return handle !== userHandle.toLowerCase() &&
                   handle !== '@me' &&
                   handle !== '@user' &&
                   name !== userName;
        };

        this.searchData = {
            tweets: (parsed.tweets || []).filter(filterUser).map(t => ({
                ...t,
                id: window.Utils.generateId('st'),
                time: Date.now() - Math.floor(Math.random() * 86400000),
                avatar: window.Utils.generateDefaultAvatar(t.name || 'User'),
                comments: (t.comments || []).filter(filterUser).map(c => ({
                    ...c,
                    time: Date.now(),
                    avatar: window.Utils.generateDefaultAvatar(c.name || 'User')
                }))
            })),
            replies: (parsed.replies || []).filter(filterUser),
            users: (parsed.users || []).filter(filterUser)
        };

        this.renderSearchTab('recommend');

    } catch(e) {
        console.error('[Search] Error:', e);
        resultsDiv.innerHTML = '<div style="text-align:center; padding:20px; color:#e0245e;">搜索失败请检查网络后重试</div>';
    }
}


async renderSearchTab(tab) {
    const resultsDiv = document.getElementById('searchResults');
    resultsDiv.innerHTML = '';

    if(tab === 'recommend') {
        if(this.searchData.tweets.length === 0) {
            resultsDiv.innerHTML = '<div style="text-align:center; padding:20px; color:#536471;">暂无结果</div>';
            return;
        }
        for(const t of this.searchData.tweets) {
            const div = document.createElement('div');
            div.className = 'tweet-item';
            div.style.borderBottom = '1px solid #eff3f4';
            div.innerHTML = `
                <div class="tweet-avatar" style="background-image:url('${t.avatar}')"></div>
                <div class="tweet-content">
                    <div class="tweet-header">
                        <span class="tweet-name">${t.name}</span>
                        <span class="tweet-handle">${t.handle}</span>
                    </div>
                    <div class="tweet-text">${t.text}</div>
                    <div class="tweet-actions">
                        <div class="t-action-btn"><i class="far fa-comment"></i> ${Twitter_formatCount(t.comments?.length)}</div>
                        <div class="t-action-btn"><i class="fas fa-retweet"></i> ${Twitter_formatCount(t.retweets)}</div>
                        <div class="t-action-btn"><i class="far fa-heart"></i> ${Twitter_formatCount(t.likes)}</div>
                    </div>

                </div>
            `;
            div.onclick = () => {
                // 转换为标准推文格式并打开详情
                const tweet = {
                    id: t.id,
                    isAI: true,
                    aiName: t.name,
                    aiHandle: t.handle,
                    aiAvatar: t.avatar,
                    text: t.text,
                    time: t.time,
                    likes: t.likes || 0,
                    retweets: t.retweets || 0,
                    replies: t.comments?.length || 0,
                    views: Math.floor(Math.random() * 5000),
                    comments: t.comments || []
                };
                this.openTweetDetail(tweet);
            };
            resultsDiv.appendChild(div);
        }
    } else if(tab === 'replies') {
        if(this.searchData.replies.length === 0) {
            resultsDiv.innerHTML = '<div style="text-align:center; padding:20px; color:#536471;">暂无回复</div>';
            return;
        }
        for(const r of this.searchData.replies) {
            const div = document.createElement('div');
            div.style.cssText = 'padding:15px; border-bottom:1px solid #eff3f4;';
            div.innerHTML = `
                <div style="color:#536471; font-size:13px; margin-bottom:8px;">
                    回复 <span style="color:#1d9bf0;">${r.originalAuthor}</span>
                </div>
                <div style="display:flex; gap:10px;">
                    <div style="width:40px; height:40px; border-radius:50%; background:url('${window.Utils.generateDefaultAvatar(r.name)}') center/cover;"></div>
                    <div>
                        <div><span style="font-weight:bold;">${r.name}</span> <span style="color:#536471;">${r.handle}</span></div>
                        <div style="margin-top:5px;">${r.text}</div>
                    </div>
                </div>
                <div style="margin-left:50px; margin-top:10px; padding:10px; border:1px solid #eff3f4; border-radius:12px; color:#536471; font-size:14px;">
                    原推文: ${r.originalText}
                </div>
            `;
            resultsDiv.appendChild(div);
        }
    } else if(tab === 'users') {
        if(this.searchData.users.length === 0) {
            resultsDiv.innerHTML = '<div style="text-align:center; padding:20px; color:#536471;">暂无用户</div>';
            return;
        }
        for(const u of this.searchData.users) {
            const div = document.createElement('div');
            div.style.cssText = 'padding:15px; border-bottom:1px solid #eff3f4; display:flex; gap:12px; cursor:pointer;';
            div.innerHTML = `
                <div style="width:50px; height:50px; border-radius:50%; background:url('${window.Utils.generateDefaultAvatar(u.name)}') center/cover;"></div>
                <div style="flex:1;">
                    <div style="display:flex; align-items:center; gap:5px;">
                        <span style="font-weight:bold;">${u.name}</span>
                        ${u.verified ? '<i class="fas fa-certificate" style="color:#1d9bf0; font-size:14px;"></i>' : ''}
                    </div>
                    <div style="color:#536471;">${u.handle}</div>
                    <div style="margin-top:5px; font-size:14px;">${u.bio}</div>
                    <div style="color:#536471; font-size:13px; margin-top:5px;">${u.followers} 关注者</div>
                </div>
                <button style="height:32px; padding:0 16px; border-radius:20px; background:#0f1419; color:white; border:none; font-weight:bold; cursor:pointer;">关注</button>
            `;
            div.onclick = (e) => {
                if(e.target.tagName === 'BUTTON') {
                                      const btn = e.target;
                    const isNowFollowing = btn.innerText === '已关注';
                    if(isNowFollowing) {
                        btn.innerText = '关注';
                        btn.style.background = '#0f1419';
                        btn.style.color = 'white';
                        btn.style.border = 'none';
                        this.updateFollowerDelta(u.handle, -1);
                        this.store.update(d => {
                            const acc = d.accounts.find(a => a.id === d.currentAccountId);
                            if(acc) acc.following = Math.max(0, (acc.following || 0) - 1);
                            const accountId = d.currentAccountId;
                            if(d.accountSettings && d.accountSettings[accountId]) {
                                d.accountSettings[accountId].followingList = (d.accountSettings[accountId].followingList || []).filter(h => h !== u.handle);
                            }
                        });
                        Twitter_showToast(`已取消关注 ${u.name}`, 'info');
                    } else {
                        btn.innerText = '已关注';
                        btn.style.background = 'white';
                        btn.style.color = '#0f1419';
                        btn.style.border = '1px solid #cfd9de';
                        this.updateFollowerDelta(u.handle, 1);
                        this.store.update(d => {
                            const acc = d.accounts.find(a => a.id === d.currentAccountId);
                            if(acc) acc.following = (acc.following || 0) + 1;
                            const accountId = d.currentAccountId;
                            if(!d.accountSettings) d.accountSettings = {};
                            if(!d.accountSettings[accountId]) {
                                d.accountSettings[accountId] = { worldSetting: '现代社会', npcs: [], boundRoles: [], enabledRoles: [], followingList: [], postMemory: 0, memorySummary: '', softwareMemorySharing: true };

                            }
                            if(!d.accountSettings[accountId].followingList) d.accountSettings[accountId].followingList = [];
                            if(!d.accountSettings[accountId].followingList.includes(u.handle)) {
                                d.accountSettings[accountId].followingList.push(u.handle);
                            }
                        });
                        Twitter_showToast(`已关注 ${u.name}`, 'success');
                    }
                    return;

                }
                // 打开用户主页 - 先检查是否已有保存的profile信息
                const savedProfile = (this.store.get().profileInfos || {})[u.handle];
                const profileObj = {
                    name: savedProfile ? savedProfile.name : u.name,
                    handle: u.handle,
                    bio: savedProfile ? savedProfile.bio : (u.bio || ''),
                    followers: savedProfile ? savedProfile.followers : (u.followers || 0),
                    following: savedProfile ? savedProfile.following : Math.floor((u.followers || 0) * 0.3),
                    verified: u.verified || false,
                    avatar: savedProfile ? savedProfile.avatar : window.Utils.generateDefaultAvatar(u.name)
                };
                this.renderProfile(profileObj);

            };
            resultsDiv.appendChild(div);
        }
    }
}


async renderDMs() {
    const list = document.getElementById('dmList');
    list.innerHTML = '';
    const data = this.store.get();
    const globalSettings = data.globalSettings || {};
    const syncedAccounts = globalSettings.syncedAccounts || [];
    const isSynced = syncedAccounts.includes(data.currentAccountId) && syncedAccounts.length > 1;

    // Tab切换：朋友消息 vs 敏感消息（粉丝请求）
    const tabs = document.createElement('div');
    tabs.style.cssText = 'display:flex; border-bottom:1px solid #eff3f4;';
    tabs.innerHTML = `
        <div class="t-dm-tab ${this.currentDmTab==='friends'?'active':''}" style="flex:1; text-align:center; padding:15px; cursor:pointer; font-weight:bold; border-bottom:${this.currentDmTab==='friends'?'3px solid #1d9bf0':'none'}; color:${this.currentDmTab==='friends'?'#000':'#536471'};" onclick="window.TwitterApp.switchDmTab('friends')">
            <i class="far fa-envelope" style="margin-right:5px;"></i>消息
        </div>
        <div class="t-dm-tab ${this.currentDmTab==='requests'?'active':''}" style="flex:1; text-align:center; padding:15px; cursor:pointer; font-weight:bold; border-bottom:${this.currentDmTab==='requests'?'3px solid #1d9bf0':'none'}; color:${this.currentDmTab==='requests'?'#000':'#536471'};" onclick="window.TwitterApp.switchDmTab('requests')">
            <i class="fas fa-user-clock" style="margin-right:5px;"></i>请求
            <span id="dmRequestBadge" style="background:#f91880; color:white; border-radius:10px; padding:2px 6px; font-size:11px; margin-left:5px; display:none;">0</span>
        </div>
    `;
    list.appendChild(tabs);

    // 生成新私信按钮
    const genBtn = document.createElement('div');
    genBtn.style.cssText = 'padding:15px; text-align:center; color:#1d9bf0; cursor:pointer; font-weight:bold; border-bottom:1px solid #eff3f4;';
    if(this.currentDmTab === 'friends') {
        genBtn.innerHTML = '<i class="fas fa-magic"></i> 生成新私信 (朋友)';
        genBtn.onclick = () => this.generateNewDM();
    } else {
        genBtn.innerHTML = '<i class="fas fa-magic"></i> 生成粉丝私信请求';
        genBtn.onclick = () => this.generateFanDM();
    }
    list.appendChild(genBtn);

    // 过滤私信：根据账号和互通设置
    let allDms = data.dms || [];

    if(isSynced) {
        // 互通模式：显示所有互通账号的私信
        allDms = allDms.filter(d => {
            if(!d.accountId) return true; // 旧数据兼容
            return syncedAccounts.includes(d.accountId);
        });
    } else {
        // 独立模式：只显示当前账号的私信
        allDms = allDms.filter(d => {
            if(!d.accountId) return true; // 旧数据兼容
            return d.accountId === data.currentAccountId;
        });
    }

    // 根据当前Tab过滤私信
    const dms = allDms.filter(d => {
        if(this.currentDmTab === 'friends') {
            return d.isFriend === true;
        } else {
            return d.isFriend === false;
        }
    });

    // 更新请求数量badge
    const requestCount = allDms.filter(d => d.isFriend === false && !d.read).length;
    setTimeout(() => {
        const badge = document.getElementById('dmRequestBadge');
        if(badge) {
            if(requestCount > 0) {
                badge.style.display = 'inline';
                badge.innerText = requestCount;
            } else {
                badge.style.display = 'none';
            }
        }
    }, 0);

    if(dms.length === 0) {
        const emptyMsg = document.createElement('div');
        emptyMsg.style.cssText = 'padding:40px; text-align:center; color:#536471;';
        if(this.currentDmTab === 'friends') {
            emptyMsg.innerHTML = `
                <i class="far fa-envelope" style="font-size:48px; margin-bottom:15px; display:block;"></i>
                <div style="font-weight:bold; margin-bottom:5px;">暂无消息</div>
                <div style="font-size:14px;">朋友的私信会显示在这里</div>
            `;
        } else {
            emptyMsg.innerHTML = `
                <i class="fas fa-user-clock" style="font-size:48px; margin-bottom:15px; display:block;"></i>
                <div style="font-weight:bold; margin-bottom:5px;">暂无请求</div>
                <div style="font-size:14px;">陌生粉丝的私信会显示在这里</div>
                <div style="font-size:12px; color:#999; margin-top:10px;">⚠️ 敏感内容请谨慎查看</div>
            `;
        }
        list.appendChild(emptyMsg);
        return;
    }

    // 按最后消息时间排序
    dms.sort((a, b) => {
        const aTime = a.messages.length > 0 ? a.messages[a.messages.length - 1].time : 0;
        const bTime = b.messages.length > 0 ? b.messages[b.messages.length - 1].time : 0;
        return bTime - aTime;
    });

    for(const dm of dms) {
        const div = document.createElement('div');
        div.className = 't-dm-item';
        div.style.cssText = 'display:flex; padding:15px; border-bottom:1px solid #eff3f4; cursor:pointer; gap:12px;';

        // 未读标记
        if(!dm.read && this.currentDmTab === 'requests') {
            div.style.background = '#fff8f8';
        }

        let avatar = dm.participant.avatar;
        if(avatar && avatar.startsWith('img_')) avatar = await window.db.getImage(avatar);
        else if(!avatar) avatar = window.Utils.generateDefaultAvatar(dm.participant.name);

        const lastMsg = dm.messages[dm.messages.length-1];
        const unreadCount = dm.messages.filter(m => m.sender === 'them' && !m.read).length;

        // 互通模式下显示所属账号标记
        let accountLabel = '';
        if(isSynced && dm.accountId && dm.accountId !== data.currentAccountId) {
            const ownerAccount = data.accounts.find(a => a.id === dm.accountId);
            if(ownerAccount) {
                accountLabel = `<span style="font-size:11px; color:#1d9bf0; background:#e8f5fd; padding:2px 6px; border-radius:10px; margin-left:5px;">${ownerAccount.name}</span>`;
            }
        }

        div.innerHTML = `
            <div class="t-dm-avatar" style="width:50px; height:50px; border-radius:50%; background:url('${avatar}') center/cover; flex-shrink:0;"></div>
            <div class="t-dm-content" style="flex:1; min-width:0;">
                <div class="t-dm-top" style="display:flex; justify-content:space-between; align-items:center;">
                    <span class="t-dm-name" style="font-weight:bold; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${dm.participant.name}${accountLabel}</span>
                    <span class="t-dm-date" style="color:#536471; font-size:13px; flex-shrink:0;">${lastMsg ? this.timeSince(lastMsg.time) : ''}</span>
                </div>
                <div class="t-dm-msg" style="color:#536471; font-size:14px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; display:flex; align-items:center; gap:5px;">
                    ${lastMsg ? (lastMsg.type === 'image' ? '🖼️ [图片]' : lastMsg.type === 'transfer' ? '💰 [转账]' : lastMsg.text) : '开始对话'}
                    ${unreadCount > 0 ? `<span style="background:#1d9bf0; color:white; border-radius:10px; padding:1px 6px; font-size:11px;">${unreadCount}</span>` : ''}
                </div>
            </div>
            ${this.currentDmTab === 'requests' ? `
                <div style="display:flex; flex-direction:column; gap:5px; flex-shrink:0;">
                    <button class="dm-accept-btn" style="padding:5px 10px; border-radius:15px; background:#1d9bf0; color:white; border:none; font-size:12px; cursor:pointer;">接受</button>
                    <button class="dm-reject-btn" style="padding:5px 10px; border-radius:15px; background:white; color:#f91880; border:1px solid #f91880; font-size:12px; cursor:pointer;">删除</button>
                </div>
            ` : ''}
        `;

        // 点击打开私信窗口
        div.onclick = (e) => {
            if(e.target.classList.contains('dm-accept-btn') || e.target.classList.contains('dm-reject-btn')) return;
            this.openDMWindow(dm.id);
        };

        // 接受按钮
        const acceptBtn = div.querySelector('.dm-accept-btn');
        if(acceptBtn) {
            acceptBtn.onclick = (e) => {
                e.stopPropagation();
                this.store.update(d => {
                    const target = d.dms.find(x => x.id === dm.id);
                    if(target) {
                        target.isFriend = true;
                        target.read = true;
                    }
                });
                this.renderDMs();
            };
        }

        // 删除按钮
        const rejectBtn = div.querySelector('.dm-reject-btn');
        if(rejectBtn) {
            rejectBtn.onclick = (e) => {
                e.stopPropagation();
                if(confirm(`确定删除与 ${dm.participant.name} 的对话？`)) {
                    this.store.update(d => {
                        d.dms = d.dms.filter(x => x.id !== dm.id);
                    });
                    this.renderDMs();
                }
            };
        }

        list.appendChild(div);
    }
this.updateNavBadges();  // ← 加这一行
}


    
    switchDmTab(tab) {
        this.currentDmTab = tab;
        this.renderDMs();
    }

async generateNewDM() {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) {
        Twitter_showToast('请先配置 API Key', 'error');
        return;
    }

    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);
    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    const prompt = `【世界观 - 必须遵守】
"${worldSetting}"

你扮演一个推特用户看到了用户 ${acc.name} (${acc.handle}) 的推文。
用户简介: ${acc.bio || '普通用户'}

请生成一个私信对话的开头。
所有内容必须符合世界观"${worldSetting}"。

返回JSON：
{"name": "用户名", "handle": "@handle", "message": "第一条消息"}

只返回JSON。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const json = Twitter_safeParseJSON(res, 'object');

        if(!json || !json.name) {
            Twitter_showToast('生成失败', 'error');
            return;
        }

        // 过滤掉扮演用户的
        const handle = (json.handle || '').toLowerCase();
        if(handle === acc.handle.toLowerCase() ||
           handle === '@me' ||
           handle === '@user') {
            Twitter_showToast('生成失败请重试', 'error');
            return;
        }

        const id = window.Utils.generateId('dm');
        this.store.update(d => {
            d.dms.push({
                id: id,
                participant: {
                    name: json.name,
                    handle: json.handle,
                    avatar: window.Utils.generateDefaultAvatar(json.name)
                },
                messages: [{sender: 'them', text: json.message, time: Date.now()}],
                isFriend: true,
                accountId: data.currentAccountId // 关联当前账号
            });
        });

        this.renderDMs();
        this.updateNavBadges();  // ← 加这一行
        this.openDMWindow(id);

    } catch(e) {
        console.error(e);
        Twitter_showToast('生成失败', 'error');
    }
}

async generateFanDM() {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) {
        Twitter_showToast('请先配置 API Key', 'error');
        return;
    }

    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);
    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    const prompt = `【世界观 - 必须遵守】
"${worldSetting}"

用户信息: ${acc.name} (${acc.handle})，简介: ${acc.bio || '普通用户'}

你是陌生粉丝/路人第一次给这个用户发私信。
生成1-3条不同类型的粉丝私信请求。

类型可以包括但不限于：
- 普通粉丝打招呼/求关注
- 表白/搭讪/约会邀请
- 骚扰/挑衅/仇恨言论
- 求助/借钱/推销
- 色情挑逗/裸照索要
- 威胁/勒索/跟踪狂言论
- 奇怪的请求/变态发言

要求：
1. 极度拟人化像真实的推特私信
2. 每个粉丝性格不同有的礼貌有的粗鲁有的变态
3. 可以发多条连续消息
4. 所有内容必须符合世界观"${worldSetting}"

返回JSON数组：
[
    {
        "name": "粉丝名",
        "handle": "@handle",
        "messages": ["第一条消息", "第二条消息"],
        "type": "类型描述"
    }
]

只返回JSON数组。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const fans = Twitter_safeParseJSON(res, 'array');

        if(!fans || !Array.isArray(fans)) {
            Twitter_showToast('生成失败', 'error');
            return;
        }

        let count = 0;
        for(const fan of fans) {
            // 过滤掉扮演用户的
            const handle = (fan.handle || '').toLowerCase();
            const name = (fan.name || '').toLowerCase();
            if(handle === acc.handle.toLowerCase() ||
               handle === '@me' ||
               handle === '@user' ||
               name === acc.name.toLowerCase()) {
                continue;
            }

            const dmId = window.Utils.generateId('dm');
            const avatar = window.Utils.generateDefaultAvatar(fan.name);

            this.store.update(d => {
                d.dms.push({
                    id: dmId,
                    participant: {
                        name: fan.name,
                        handle: fan.handle,
                        avatar: avatar
                    },
                    messages: (fan.messages || ['你好']).map((msg, i) => ({
                        sender: 'them',
                        text: msg,
                        time: Date.now() - (fan.messages.length - i) * 60000,
                        type: 'text'
                    })),
                    isFriend: false,
                    read: false,
                    accountId: data.currentAccountId // 关联当前账号
                });
            });
            count++;
        }

        if(count > 0) {
            this.renderDMs();
            this.updateNavBadges();  // ← 加这一行
            Twitter_showToast(`收到 ${count} 条新的粉丝私信请求`, 'success');
        }

    } catch(e) {
        console.error(e);
        Twitter_showToast('生成失败', 'error');
    }
}


    async openDMWindow(dmId) {
        const data = this.store.get();
        const dm = data.dms.find(d => d.id === dmId);
        if(!dm) return;

        this.currentDmId = dmId;
        const win = document.getElementById('tDmWindow');
        document.getElementById('dmHeaderName').innerText = dm.participant.name;
        document.getElementById('dmHeaderHandle').innerText = dm.participant.handle;
        
        this.renderDMMessages();
        // 标记所有消息为已读
this.store.update(d => {
    const dm = d.dms.find(x => x.id === dmId);
    if(dm) {
        dm.read = true;
        dm.messages.forEach(m => {
            if(m.sender === 'them') m.read = true;
        });
    }
});
this.updateNavBadges();  // ← 加这一行
// 更新私信列表中的未读标记
const dmItems = document.querySelectorAll('.t-dm-item');
dmItems.forEach(item => {
    item.style.background = '';
});

        win.style.display = 'flex';
    }

async renderDMMessages() {
    const data = this.store.get();
    const dm = data.dms.find(d => d.id === this.currentDmId);
    if(!dm) return; // 安全检查
    const list = document.getElementById('dmMessages');
    list.innerHTML = '';

    dm.messages.forEach((m, index) => {
        const div = document.createElement('div');
        div.className = `t-msg-bubble ${m.sender === 'me' ? 'sent' : 'received'}`;
        div.style.position = 'relative'; // 为重生成按钮定位

        if(m.type === 'transfer') {
            div.style.background = '#dcf8c6';
            div.style.color = '#075e54';
            div.innerHTML = `<i class="fas fa-dollar-sign"></i> 转账 ¥${m.amount?.toFixed(2) || '0.00'}`;
        } else if(m.type === 'image' && m.imageId) {
            window.db.getImage(m.imageId).then(imgUrl => {
                div.innerHTML = `<img src="${imgUrl}" style="max-width:200px; border-radius:10px;">`;
            });
        } else {
            div.innerText = m.text;
        }
            // 👇👇👇 新增片段：双击删除消息逻辑 (兼容手机与PC) 👇👇👇
            let lastMsgTap = 0;
            div.addEventListener('click', (e) => {
                const now = Date.now();
                if (now - lastMsgTap < 300) {
                    e.stopPropagation();
                    if(confirm('确定要删除这条消息吗？')) {
                        this.store.update(d => {
                            const target = d.dms.find(x => x.id === this.currentDmId);
                            if(target && target.messages) {
                                target.messages.splice(index, 1);
                            }
                        });
                        this.renderDMMessages();
                    }
                }
                lastMsgTap = now;
            });
            // 👆👆👆 新增片段结束 👆👆👆
        //如果是最后一条且是对方发的显示重生成按钮
        if(index === dm.messages.length - 1 && m.sender === 'them') {
            const regenBtn = document.createElement('div');
            regenBtn.innerHTML = '<i class="fas fa-sync-alt"></i>';
            regenBtn.style.cssText = 'position:absolute; right:-30px; top:50%; transform:translateY(-50%); width:24px; height:24px; background:#eff3f4; border-radius:50%; display:flex; justify-content:center; align-items:center; cursor:pointer; font-size:12px; color:#536471; box-shadow:0 1px 3px rgba(0,0,0,0.1);';
            regenBtn.title = "重新生成回复";
            regenBtn.onclick = (e) => {
                e.stopPropagation();
                this.regenerateLastDM();
            };
            div.appendChild(regenBtn);
        }

        list.appendChild(div);
    });
    // 滚动到底部
    setTimeout(() => list.scrollTop = list.scrollHeight, 0);
}



    sendDM() {
        const input = document.getElementById('dmInput');
        const text = input.value.trim();
        if(!text) return;
        
        this.store.update(d => {
            const dm = d.dms.find(x => x.id === this.currentDmId);
            dm.messages.push({ sender: 'me', text, time: Date.now() });
        });
        input.value = '';
        this.renderDMMessages();
        this.updateNavBadges();  // ← 加这一行
    }
async openDMTransfer() {
    // 🔴 核心修复：通过保镖函数获取最新QQ数据
    const qqData = await window.getLatestQQData();
    const balance = parseFloat(qqData.wallet?.balance) || 0;

    const amount = prompt(`当前QQ余额: ¥${balance.toFixed(2)}\n请输入转账金额:`);
    if(!amount) return;

    const num = parseFloat(amount);
    if(isNaN(num) || num <= 0) { Twitter_showToast('请输入有效金额', 'error'); return; }
    if(num > balance) { Twitter_showToast('余额不足', 'error'); return; }

    const data = this.store.get();
    const dm = data.dms.find(d => d.id === this.currentDmId);

    // 🔴 核心修复：正确扣款并写入交易流水
    qqData.wallet.balance = (balance - num).toFixed(2);
    if(!qqData.wallet.history) qqData.wallet.history = [];
    qqData.wallet.history.unshift({
        date: new Date().toLocaleString(),
        amount: `-${num.toFixed(2)}`,
        reason: `推特私信转账给${dm ? dm.participant.name : '好友'}`
    });

    // 🔴 核心修复：通过保镖函数安全写回
    await window.saveLatestQQData(qqData);

    // 添加转账消息
    this.store.update(d => {
        const target = d.dms.find(x => x.id === this.currentDmId);
        target.messages.push({
            sender: 'me',
            text: `[转账] ¥${num.toFixed(2)}`,
            time: Date.now(),
            type: 'transfer',
            amount: num
        });
    });

    this.renderDMMessages();
    alert(`已向 ${dm.participant.name} 转账 ¥${num.toFixed(2)}`);
}



sendDMImage() {
    const choice = confirm('发送真实图片(确定) 还是 文字描述图片(取消)?');

    if(choice) {
        // 真实图片
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        // ★ 核心修复：必须挂载到DOM，否则手机浏览器无法触发文件选择
        input.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
        document.body.appendChild(input);

        input.onchange = async (e) => {
            const file = e.target.files[0];
            input.remove(); // 用完立即移除
            if(!file) return;

            const reader = new FileReader();
            reader.onload = async (ev) => {
                const base64 = ev.target.result;
                const imgId = await window.db.saveImage(base64);

                this.store.update(d => {
                    const target = d.dms.find(x => x.id === this.currentDmId);
                    target.messages.push({
                        sender: 'me',
                        text: '[图片]',
                        imageId: imgId,
                        time: Date.now(),
                        type: 'image'
                    });
                });
                this.renderDMMessages();
            };
            reader.readAsDataURL(file);
        };

        // 防止用户取消选择时input残留在DOM中
        input.addEventListener('cancel', () => input.remove());
        setTimeout(() => { if(input.parentNode) input.remove(); }, 5000);

        input.click();
    } else {
        // 文字描述图片（不变）
        const desc = prompt('请输入图片描述:');
        if(!desc) return;

        this.store.update(d => {
            const target = d.dms.find(x => x.id === this.currentDmId);
            target.messages.push({
                sender: 'me',
                text: `[图片: ${desc}]`,
                time: Date.now(),
                type: 'text_image'
            });
        });
        this.renderDMMessages();
    }
}

   async generateDMReply() {
        const apiConfig = window.API.getConfig();
        if(!apiConfig.chatApiKey) return alert('请先配置 API Key');

        const btn = document.getElementById('btnGenDmReply');
        Twitter_setButtonLoading(btn, true);

        const data = this.store.get();
        const dm = data.dms.find(d => d.id === this.currentDmId);
        if(!dm) { Twitter_setButtonLoading(btn, false); return; }

        const settings = this.getCurrentSettings();
        const worldSetting = settings.worldSetting || '现代社会';
        const currentAccount = data.accounts.find(a => a.id === data.currentAccountId);
        const userName = currentAccount ? currentAccount.name : '用户';
        const userHandle = currentAccount ? currentAccount.handle : '@me';

        // 🔴 核心修复：调用刚刚大升级的护城河函数一键拉取角色真名、人设与合规记忆！
        const qqInfo = await this.getQQPersonaByHandle(dm.participant.handle);

        let realName = dm.participant.name;
        let personaContext = "";
        let crossAppMemory = "";

        if (qqInfo) {
            realName = qqInfo.name; // 替换推特马甲使用底层真名认知
            personaContext = `\n人设: ${qqInfo.persona}`;

            // 🟢 核心修复：注入用户在该角色面前的身份人设
            if (qqInfo.userPersona) {
                personaContext += `\n\n【⚠️ 对方（${userName}）在你面前的身份人设 - 必须严格遵守】\n${qqInfo.userPersona}\n\n⚠️ 关键规则：\n1. 你必须把 ${userName} 当作上述人设描述的角色来对待\n2. 你对 ${userName} 的称呼、态度、亲密度必须符合上述人设中描述的关系\n3. 如果人设中说 ${userName} 是你的"姐姐"，你就要用弟弟的语气和TA说话\n4. 如果人设中说 ${userName} 是你的"老板"，你就要用下属的态度\n5. 绝对不要搞反关系！绝对不要把自己当成对方的身份！`;
            }

            if (qqInfo.shouldShareMemory && qqInfo.memory) {
                crossAppMemory = `\n【跨应用记忆(绝密)】\n你是用户在另一个软件上的好友。你们之间发生过这些重要经历：\n${qqInfo.memory}\n请你带着这些记忆在此刻的推特私信中自然地和用户寒暄！\n`;
            } else if (!qqInfo.shouldShareMemory) {
                crossAppMemory = `\n【绝对记忆隔离】\n即使你和用户在其他地方可能认识但现在是互不相干的隔离模式。在这个推特账号上请你当做不认识用户或只把TA当作推特上的普通网友绝对不要提及过去的事情！\n`;
            }
        }



        // 构建完整对话历史（最近30条）
        const recentMessages = dm.messages.slice(-30);
        const chatHistory = recentMessages.map(m => {
            const sender = m.sender === 'me' ? userName : realName; // 送给 AI 的对话流统一使用真名
            if(m.type === 'transfer') return `[${sender}]: [转账 ¥${m.amount}]`;
            if(m.type === 'image' || m.type === 'text_image') return `[${sender}]: [图片: ${m.text || ''}]`;
            return `[${sender}]: ${m.text}`;
        }).join('\n');

        // 获取推特自身的局部日常记忆
        const memoryItems = this.getMemoryItems();
        let twitterMemoryContext = '';
        if(memoryItems.length > 0) {
            twitterMemoryContext = `\n【推特近期动态参考】\n${memoryItems.slice(0, 10).map(m => '· ' + m.text).join('\n')}\n`;
        }

        const prompt = `【世界观 - 必须遵守】
"${worldSetting}"

【你的角色定位】
你扮演 ${realName} (${dm.participant.handle})。${personaContext}
${crossAppMemory}

【对话对象】
用户: ${userName} (${userHandle})
${currentAccount && currentAccount.bio ? `用户简介: ${currentAccount.bio}` : ''}
${twitterMemoryContext}

【推特私信完整记录】
${chatHistory}

【特殊交互：交换联系方式】
如果用户询问你的微信号或者其他联系方式：
1. 请输出你的 Handle 作为微信号（去掉@符号）。
2. 在回复中告知用户“搜这个号就能找到我”。
3. 语气要符合当前关系阶段（如果是陌生人可以拒绝如果是熟人则给）。

【终极要求】
1. 你是 ${realName}，根据上面的完整对话历史生成下一条私信回复。
2. 必须承接上文语境保持连贯。
3. 口语化、高拟真就像真人网聊。
4. 如果有人设必须严格遵循人设去表达。
5. 只回复一条消息不要加任何引号和前缀（如"名字："）。
6. 所有内容必须符合世界观"${worldSetting}"。`;

        try {
            const reply = await window.API.callAI([{role:'system', content:prompt}], apiConfig);

            // 清洗多余残骸保持直接输出的干净
            let cleanReply = reply.trim();
            const prefixes = [
                `${realName}:`, `${realName}：`, `[${realName}]:`, `[${realName}]：`,
                `${dm.participant.name}:`, `${dm.participant.name}：`
            ];
            for(const prefix of prefixes) {
                if(cleanReply.startsWith(prefix)) {
                    cleanReply = cleanReply.substring(prefix.length).trim();
                    break;
                }
            }
            if((cleanReply.startsWith('"') && cleanReply.endsWith('"')) ||
               (cleanReply.startsWith('「') && cleanReply.endsWith('」'))) {
                cleanReply = cleanReply.slice(1, -1);
            }

            this.store.update(d => {
                const target = d.dms.find(x => x.id === this.currentDmId);
                target.messages.push({ sender: 'them', text: cleanReply, time: Date.now() });
            });
            this.renderDMMessages();
        } catch(e) {
            console.error(e);
            Twitter_showToast('生成回复失败', 'error');
        } finally {
            Twitter_setButtonLoading(btn, false, '<i class="fas fa-magic"></i>');
        }
    }


    timeSince(date) {
        // 返回带 tooltip 的 HTML 字符串
        const d = new Date(date);
        const fullDate = d.toLocaleString();

        const seconds = Math.floor((new Date() - date) / 1000);
        let timeStr = "";

        let interval = seconds / 31536000;
        if (interval > 1) timeStr = Math.floor(interval) + "y";
        else {
            interval = seconds / 2592000;
            if (interval > 1) timeStr = Math.floor(interval) + "mo";
            else {
                interval = seconds / 86400;
if (interval > 1) timeStr = Math.floor(interval) + "d";
                else {
                    interval = seconds / 3600;
                    if (interval > 1) timeStr = Math.floor(interval) + "h";
                    else {
interval = seconds / 60;
                        if (interval > 1) timeStr = Math.floor(interval) + "m";
                        else timeStr = Math.floor(seconds) + "s";
                    }
                }
            }
        }

        return `<span title="${fullDate}" style="cursor:pointer;">${timeStr}</span>`;
    }

    
openPostModal() {
    if(confirm('发布推文 (确定) 还是 开启直播 (取消)?')) {
        const modal = document.getElementById('tPostModal');
        modal.style.display = 'flex';
        document.getElementById('tPostInput').value = '';
        document.getElementById('tPostInput').focus();

        // 使用事件委托确保按钮可点击
        const closeBtn = document.getElementById('closeTPost');
        const postBtn = document.getElementById('doTPost');

        // 移除旧事件监听器
        const newCloseBtn = closeBtn.cloneNode(true);
        const newPostBtn = postBtn.cloneNode(true);
        closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn);
        postBtn.parentNode.replaceChild(newPostBtn, postBtn);

        newCloseBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const text = document.getElementById('tPostInput').value.trim();
            if(text) {
                if(confirm('保存为草稿？')) {
                    this.saveDraft(text, this.pendingPostImages || []);
                }
            }
            modal.style.display = 'none';
        });


        newPostBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.createPost();
        });
                // @用户按钮
        const mentionBtn = document.getElementById('tPostMentionBtn');
        if(mentionBtn) {
            mentionBtn.onclick = () => this.showMentionPicker();
        }

        // 话题按钮
        const hashtagBtn = document.getElementById('tPostHashtagBtn');
        if(hashtagBtn) {
            hashtagBtn.onclick = () => {
                const input = document.getElementById('tPostInput');
                input.value += ' #';
                input.focus();
            };
        }

        // 图片按钮
        const imageBtn = document.getElementById('tPostImageBtn');
        if(imageBtn) {
            imageBtn.onclick = () => this.addPostImage();
        }


        // Emoji按钮
        const emojiBtn = document.getElementById('tPostEmojiBtn');
        if(emojiBtn) emojiBtn.onclick = () => this.openEmojiPicker('tPostInput');

        // 投票按钮
        const pollBtn = document.getElementById('tPostPollBtn');
        if(pollBtn) pollBtn.onclick = () => this.createPollUI();

        // 草稿按钮
        const draftBtn = document.getElementById('tPostDraftBtn');
        if(draftBtn) draftBtn.onclick = () => this.openDrafts();

        // 字数统计环（复用已有的 postInput 变量）
        const postInputForRing = document.getElementById('tPostInput');
        if(postInputForRing) {
            postInputForRing.oninput = (e) => {
                this.handleMentionInput(e);
                this.updateCharCountRing(postInputForRing.value.length);
            };
        }


    } else {
        this.startLive();
    }
}
updateCharCountRing(count) {
    const maxChars = 280;
    const ring = document.querySelector('.char-count-ring .fg');
    const textEl = document.querySelector('.char-count-ring .count-text');
    if(!ring) return;

    const circumference = 2 * Math.PI * 12; // r=12
    const progress = Math.min(count / maxChars, 1);
    ring.style.strokeDashoffset = circumference * (1 - progress);

    ring.classList.remove('warning', 'danger');
    if(count > 260) ring.classList.add('danger');
    else if(count > 240) ring.classList.add('warning');

    if(textEl) {
        if(count > 260) {
            textEl.textContent = maxChars - count;
            textEl.style.display = 'block';
        } else {
            textEl.style.display = 'none';
        }
    }
}

    async showMentionPicker() {
        const data = this.store.get();
        const settings = this.getCurrentSettings();
        // 🔴 修复：通过保镖函数获取最新好友
        const qqData = await window.getLatestQQData() || {};

        // 收集可@的用户
        const mentionableUsers = [];

        // 绑定角色
        (settings.boundRoles || []).forEach(b => {
            const friend = (qqData.friends || []).find(f => f.id === b.qqId);
            if(friend) {
                mentionableUsers.push({ name: friend.name, handle: b.twitterHandle });
            }
        });

        // 开启角色
        (settings.enabledRoles || []).forEach(b => {
            const friend = (qqData.friends || []).find(f => f.id === b.qqId);
            if(friend && !mentionableUsers.find(u => u.handle === b.twitterHandle)) {
                mentionableUsers.push({ name: friend.name, handle: b.twitterHandle });
            }
        });

        // 最近互动的AI用户
        const recentAIUsers = data.tweets
            .filter(t => t.isAI)
            .slice(0, 20)
            .reduce((acc, t) => {
                if(!acc.find(u => u.handle === t.aiHandle)) {
                    acc.push({ name: t.aiName, handle: t.aiHandle });
                }
                return acc;
            }, []);

        mentionableUsers.push(...recentAIUsers.filter(u => !mentionableUsers.find(m => m.handle === u.handle)));

        const suggestions = document.getElementById('tMentionSuggestions');
        if(mentionableUsers.length === 0) {
            suggestions.innerHTML = '<div style="padding:15px; text-align:center; color:#536471;">暂无可@的用户</div>';
        } else {
            suggestions.innerHTML = mentionableUsers.slice(0, 10).map(u => `
                <div class="mention-item" style="padding:12px; cursor:pointer; display:flex; align-items:center; gap:10px; border-bottom:1px solid #eff3f4;"
                     onclick="window.TwitterApp.insertMention('${u.handle}')"
                     onmouseover="this.style.background='#f7f9f9'" onmouseout="this.style.background=''">
                    <div style="width:36px; height:36px; border-radius:50%; background:url('${window.Utils.generateDefaultAvatar(u.name)}') center/cover;"></div>
                    <div>
                        <div style="font-weight:bold;">${u.name}</div>
                        <div style="color:#536471; font-size:13px;">${u.handle}</div>
                    </div>
                </div>
            `).join('');
        }

        suggestions.style.display = 'block';
    }


insertMention(handle) {
    const input = document.getElementById('tPostInput');
    const cursorPos = input.selectionStart;
    const textBefore = input.value.substring(0, cursorPos);
    const textAfter = input.value.substring(cursorPos);

    input.value = textBefore + handle + ' ' + textAfter;
    input.focus();

    document.getElementById('tMentionSuggestions').style.display = 'none';
}

handleMentionInput(e) {
    const input = e.target;
    const cursorPos = input.selectionStart;
    const textBeforeCursor = input.value.substring(0, cursorPos);

    // 检测是否正在输入@
    const atMatch = textBeforeCursor.match(/@(\w*)$/);

    if(atMatch) {
        const query = atMatch[1].toLowerCase();
        this.filterMentionSuggestions(query);
    } else {
        document.getElementById('tMentionSuggestions').style.display = 'none';
    }
}

    async filterMentionSuggestions(query) {
        const data = this.store.get();
        const settings = this.getCurrentSettings();
        // 🔴 修复
        const qqData = await window.getLatestQQData() || {};

        const allUsers = [];

        // 收集所有用户
        (settings.boundRoles || []).forEach(b => {
            const friend = (qqData.friends || []).find(f => f.id === b.qqId);
            if(friend) allUsers.push({ name: friend.name, handle: b.twitterHandle });
        });

        (settings.enabledRoles || []).forEach(b => {
            const friend = (qqData.friends || []).find(f => f.id === b.qqId);
            if(friend && !allUsers.find(u => u.handle === b.twitterHandle)) {
                allUsers.push({ name: friend.name, handle: b.twitterHandle });
            }
        });

        data.tweets.filter(t => t.isAI).forEach(t => {
            if(!allUsers.find(u => u.handle === t.aiHandle)) {
                allUsers.push({ name: t.aiName, handle: t.aiHandle });
            }
        });

        // 过滤匹配的用户
        const filtered = allUsers.filter(u =>
            u.name.toLowerCase().includes(query) ||
            u.handle.toLowerCase().includes(query)
        ).slice(0, 5);

        const suggestions = document.getElementById('tMentionSuggestions');

        if(filtered.length > 0) {
            suggestions.innerHTML = filtered.map(u => `
                <div class="mention-item" style="padding:10px; cursor:pointer; display:flex; align-items:center; gap:10px;"
                     onclick="window.TwitterApp.completeMention('${u.handle}')"
                     onmouseover="this.style.background='#f7f9f9'" onmouseout="this.style.background=''">
                    <div style="width:32px; height:32px; border-radius:50%; background:url('${window.Utils.generateDefaultAvatar(u.name)}') center/cover;"></div>
                    <div>
                        <div style="font-weight:bold; font-size:14px;">${u.name}</div>
                        <div style="color:#536471; font-size:12px;">${u.handle}</div>
                    </div>
                </div>
            `).join('');
            suggestions.style.display = 'block';
        } else {
            suggestions.style.display = 'none';
        }
    }


completeMention(handle) {
    const input = document.getElementById('tPostInput');
    const cursorPos = input.selectionStart;
    const text = input.value;

    // 找到@符号的位置
    const textBeforeCursor = text.substring(0, cursorPos);
    const atIndex = textBeforeCursor.lastIndexOf('@');

    if(atIndex !== -1) {
        const textBefore = text.substring(0, atIndex);
        const textAfter = text.substring(cursorPos);
        input.value = textBefore + handle + ' ' + textAfter;
    }

    input.focus();
    document.getElementById('tMentionSuggestions').style.display = 'none';
}

async addPostImage() {
    if (confirm('点击 [确定] 上传真实图片\n点击 [取消] 输入文字描述生成图片卡片')) {
        // ===修复：上传真实图片===
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.multiple = true;
        // ★ 核心修复：必须挂载到DOM，否则手机浏览器无法触发文件选择
        input.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
        document.body.appendChild(input);

        input.onchange = async (e) => {
            const files = Array.from(e.target.files).slice(0, 4);
            input.remove(); // 用完立即移除
            if (files.length === 0) return;

            if (!this.pendingPostImages) this.pendingPostImages = [];

            for (const file of files) {
                if (this.pendingPostImages.length >= 4) break;

                const reader = new FileReader();
                reader.onload = async (ev) => {
                    const base64 = ev.target.result;
                    const imgId = await window.db.saveImage(base64);
                    this.pendingPostImages.push(imgId);
                    this.updatePostImagePreview();
                };
                reader.readAsDataURL(file);
            }
        };

        // 防止用户取消选择时input残留在DOM中
        input.addEventListener('cancel', () => input.remove());
        // 兜底：5秒后如果还在DOM里就强制移除
        setTimeout(() => { if(input.parentNode) input.remove(); }, 5000);

        input.click();
    } else {
        // ===文字描述图片逻辑（不变）===
        const desc = prompt("请输入这张图片的文字描述：");
        if (desc && desc.trim()) {
            if (!this.pendingPostImages) this.pendingPostImages = [];
            if (this.pendingPostImages.length >= 4) {
                Twitter_showToast('最多只能添加4张图片', 'error');
                return;
            }
            this.pendingPostImages.push('txt_img_' + desc.trim());
            this.updatePostImagePreview();
        }
    }
}



updatePostImagePreview() {
    let preview = document.getElementById('tPostImagePreview');
    if(!preview) {
        preview = document.createElement('div');
        preview.id = 'tPostImagePreview';
        preview.style.cssText = 'display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;';
        document.getElementById('tPostInput').after(preview);
    }

    preview.innerHTML = '';
    this.pendingPostImages.forEach(async (imgId, index) => {
        const imgDiv = document.createElement('div');
        imgDiv.style.cssText = 'position:relative; width:80px; height:80px; border-radius:8px; overflow:hidden;';

        // 判断是真实图片ID还是文字描述
        if (imgId.startsWith('txt_img_')) {
            // 渲染文字卡片预览
            const desc = imgId.substring(8);
            imgDiv.style.background = '#333';
            imgDiv.innerHTML = `
                <div style="width:100%; height:100%; display:flex; justify-content:center; align-items:center; color:#ccc; flex-direction:column; padding:5px; box-sizing:border-box;">
                    <i class="far fa-file-alt"></i>
                    <div style="font-size:10px; margin-top:2px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; width:100%; text-align:center;">${desc}</div>
                </div>
                <div onclick="window.TwitterApp.removePostImage(${index})" style="position:absolute; top:2px; right:2px; width:20px; height:20px; background:rgba(0,0,0,0.7); color:white; border-radius:50%; display:flex; justify-content:center; align-items:center; cursor:pointer; font-size:12px; z-index:10;">×</div>
            `;
            preview.appendChild(imgDiv);
        } else {
            // 渲染真实图片预览
            const url = await window.db.getImage(imgId);
            imgDiv.innerHTML = `
                <img src="${url}" style="width:100%; height:100%; object-fit:cover;">
                <div onclick="window.TwitterApp.removePostImage(${index})" style="position:absolute; top:2px; right:2px; width:20px; height:20px; background:rgba(0,0,0,0.7); color:white; border-radius:50%; display:flex; justify-content:center; align-items:center; cursor:pointer; font-size:12px;">×</div>
            `;
            preview.appendChild(imgDiv);
        }
    });
}


removePostImage(index) {
    this.pendingPostImages.splice(index, 1);
    this.updatePostImagePreview();
}

    async createPost() {
        const text = document.getElementById('tPostInput').value;
        if(!text && (!this.pendingPostImages || this.pendingPostImages.length === 0)) return;

        const data = this.store.get();
        // ↓↓↓ 新增：收集投票数据 ↓↓↓
        let pollData = null;
        const pollInputs = document.querySelectorAll('.poll-option-input');
        if(pollInputs.length >= 2) {
            const options = Array.from(pollInputs).map(input => input.value.trim()).filter(Boolean);
            if(options.length >= 2) {
                pollData = {
                    options: options.map(o => ({ text: o, votes: 0 })),
                    totalVotes: 0,
                    expiresAt: Date.now() + 86400000 // 24小时
                };
            }
        }
        // ↑↑↑ 新增结束 ↑↑↑

        const newTweet = {
            id: window.Utils.generateId('tweet'),
            accountId: data.currentAccountId,
            text: text,
            time: Date.now(),
            likes: 0, retweets: 0, replies: 0, views: 0,
            images: this.pendingPostImages || [],
            poll: pollData,  // ← 新增
            quoteId: null,
            comments: []
        };

        // 清空待发图片
        this.pendingPostImages = [];
        const pollInputsDiv = document.getElementById('tPollInputs');
        if(pollInputsDiv) pollInputsDiv.remove();

        const preview = document.getElementById('tPostImagePreview');
        if(preview) preview.remove();

        // 检测@用户并发送通知
        const mentions = text.match(/@\w+/g) || [];
        mentions.forEach(mention => {
            const handle = mention;
            // 查找被@的用户
            const mentionedTweet = data.tweets.find(t => t.isAI && t.aiHandle === handle);
            if(mentionedTweet) {
                this.addNotification('mention', mentionedTweet.aiName, handle, mentionedTweet.aiAvatar, text.substring(0, 50));
            }
        });


        this.store.update(d => d.tweets.unshift(newTweet));
        document.getElementById('tPostModal').style.display = 'none';
        document.getElementById('tPostInput').value = '';
        this.renderHome();

        Twitter_showToast('发布成功！正在等待网友互动...', 'info', 5000);
        // Trigger AI Interactions
        this.generateInteractions(newTweet.id, text, newTweet.images || []);

    }


/*
   📍 位置：class TwitterApp -> generateInteractions 方法
   🛠️ 操作：完全重写该方法增加身份识别
   💡 作用：修复发帖时AI不认识你是博主的问题以及防止多账号人设混淆
*/
async generateInteractions(tweetId, text, images = []) {

    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) return;

    const data = this.store.get();
    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';
    const isSoftwareShared = settings.softwareMemorySharing !== false;

    // ★ 获取全账号禁止信息 (防止 AI 扮演你的任何小号)
    const forbiddenInfo = this.getAllAccountForbiddenInfo();
    const currentAccount = data.accounts.find(a => a.id === data.currentAccountId);

    // 明确当前发帖人的身份
    const authorName = currentAccount ? currentAccount.name : '用户';
    const authorHandle = currentAccount ? currentAccount.handle : '@me';

    const reservedHandles = this.getReservedHandles();
    const reservedList = Array.from(reservedHandles).join(', ');

    // 已知NPC映射
    const knownNPCs = this.getKnownNPCContext();
    const knownNPCList = Object.entries(knownNPCs).slice(0, 20).map(([name, handle]) => `${name} → ${handle}`).join('\n');
    const npcConsistencyContext = knownNPCList ? `\n【已有NPC - 可复用他们的handle】\n${knownNPCList}\n` : '';

    // 帖子记忆上下文
    let postMemoryContext = '';
    if(settings.postMemory > 0) {
        const myTweets = data.tweets
            .filter(t => t.accountId === data.currentAccountId && !t.isAI)
            .sort((a, b) => b.time - a.time)
            .slice(1, settings.postMemory + 1);

        if(myTweets.length > 0) {
            postMemoryContext = `\n【博主(${authorName}) 之前的推文风格参考】\n${myTweets.map(t => t.text).join('\n')}\n`;
        }
    }

    // ★ 关键修复：明确告诉 AI 这条推文是谁发的
    // ★ 构建图片描述上下文 + 提取真实图片base64用于视觉识别
    let imageContext = '';
    let realImageBase64s = []; // 存放真实图片的base64 URL，用于多模态API
    if(images && images.length > 0) {
        const imageDescriptions = [];
        for(let i = 0; i < Math.min(images.length, 4); i++) {
            const img = images[i];
            if(typeof img === 'string' && img.startsWith('txt_img_')) {
                // 文字描述图片 → 直接用描述文本
                imageDescriptions.push(`图片${i + 1}：${img.substring(8)}`);
            } else if(typeof img === 'string' && img.startsWith('img_')) {
                // 真实图片 → 从IndexedDB拉取base64
                try {
                    const base64Url = await window.db.getImage(img);
                    if(base64Url) {
                        realImageBase64s.push(base64Url);
                        imageDescriptions.push(`图片${i + 1}：[见下方附带的真实图片请仔细观察后评论]`);
                    } else {
                        imageDescriptions.push(`图片${i + 1}：[图片加载失败]`);
                    }
                } catch(e) {
                    console.warn('[generateInteractions] 图片读取失败:', e);
                    imageDescriptions.push(`图片${i + 1}：[图片加载失败]`);
                }
            } else if(typeof img === 'string' && (img.startsWith('http') || img.startsWith('data:'))) {
                // 直接URL或data URI
                realImageBase64s.push(img);
                imageDescriptions.push(`图片${i + 1}：[见下方附带的真实图片请仔细观察后评论]`);
            }
        }
        imageContext = `\n【推文附带的图片（共${images.length}张）】\n${imageDescriptions.join('\n')}\n⚠️ 你必须仔细观察每张图片的具体内容（人物、场景、物品、文字、表情等），评论者必须针对图片中的具体细节做出真实反应（吐槽细节、夸赞构图、评价图中人物表情等），严禁泛泛而谈地说"好看"或无视图片！`;
    }

    const identityPrompt = `
【当前情境】
用户本尊（博主）发布了一条推文。
博主名字：${authorName}
博主Handle：${authorHandle}
推文内容：${text}
${imageContext}

所生成的评论必须均来自**其他网友/NPC**，是针对博主这句话${images && images.length > 0 ? '和图片' : ''}的反应。
严禁生成博主自己的评论。
`;


    const prompt = `【世界观 - 必须遵守】
"${worldSetting}"

【绝对禁止事项 - 违反将导致生成完全失败】
1. 绝对禁止生成以下任何用户的评论（这些是用户的小号）：${forbiddenInfo.accountDetails}
2. 绝对禁止使用以下任何handle作为评论者：${reservedList}
3. 绝对禁止使用以下任何名字作为评论者名：${forbiddenInfo.nameList}
4. 所有评论者必须是虚构的其他NPC用户
${isSoftwareShared ? '' : '5. 当前为软件记忆隔离模式评论者不知道QQ等其他软件上的任何信息'}
${npcConsistencyContext}

${identityPrompt}
${postMemoryContext}

${await (async () => {
    // 收集当前账号绑定的所有角色信息
    const boundChars = [];
    const _settings = this.getCurrentSettings();
    const _qqData = await this.safeGetQQData();

    for(const b of (_settings.boundRoles || [])) {
        const f = (_qqData.friends || []).find(fr => fr.id === b.qqId);
        if(f) {
            const _isSoftwareShared = _settings.softwareMemorySharing !== false;
            boundChars.push({
                name: f.name,
                handle: b.twitterHandle,
                persona: f.persona || '',
                memory: _isSoftwareShared ? (f.memory?.summary || '').substring(0, 200) : '',
                type: 'bound'
            });
        }
    }

    for(const b of (_settings.enabledRoles || [])) {
        if(boundChars.find(c => c.handle === b.twitterHandle)) continue;
        const f = (_qqData.friends || []).find(fr => fr.id === b.qqId);
        if(f) {
            boundChars.push({
                name: f.name,
                handle: b.twitterHandle,
                persona: f.persona || '',
                memory: '',
                type: 'enabled'
            });
        }
    }

    if(boundChars.length === 0) return '';

    let charContext = `\n【🔴 重要：以下角色可以参与评论】\n`;
    boundChars.forEach(c => {
        charContext += `- ${c.name} (${c.handle})：人设="${c.persona.substring(0, 100)}"`;
        if(c.type === 'bound') charContext += ` [认识博主可以用亲密语气]`;
        else charContext += ` [不认识博主当普通网友/粉丝]`;
        if(c.memory) charContext += `\n  记忆参考：${c.memory}`;
        charContext += '\n';
    });
    charContext += `\n⚠️ 这些角色的评论必须严格符合各自的人设风格！傲娇的要傲娇、高冷的要高冷、温柔的要温柔。\n`;
    charContext += `⚠️ 这些角色评论时必须使用上面列出的 name 和 handle不能改名不能换handle！\n`;
    charContext += `⚠️ 除了这些角色之外剩余的评论由随机NPC/路人填充。\n`;
    return charContext;
})()}

【生成要求】
1. 生成互动数据：浏览量(1000-50000)、点赞(50-2000)、转发(10-500)
2. 生成 15-20 条评论（必须达到这个数量）
3. 拟人化像真实推特评论区
4. 包含不同态度：支持/反对/吐槽/玩梗/表情包/路人围观/杠精/脑残粉/理性讨论
5. 使用网络用语、缩写、Emoji
6. 评论长度参差不齐有一个字的也有长篇大论的
7. 评论者身份多样：绑定角色/普通网友/大V/小透明/专业人士
8. 所有内容必须符合世界观"${worldSetting}"
9. 绑定角色（如果有）可以参与评论且风格严格符合各自人设


返回JSON格式:
{
    "views": 12345,
    "likes": 567,
    "retweets": 89,
    "comments": [
        {"name": "用户名", "handle": "@handle", "text": "评论内容"},
        ... (15-20条)
    ]
}

必须返回15-20条comments，只返回JSON不要解释。`;

    try {
                let res;
        if(realImageBase64s.length > 0) {
            // ★ 多模态调用：把真实图片以vision格式发送给AI，让AI真正"看到"图片
            const contentParts = [{ type: 'text', text: prompt }];
            for(const imgUrl of realImageBase64s) {
                contentParts.push({
                    type: 'image_url',
                    image_url: { url: imgUrl }
                });
            }
            console.log(`[generateInteractions] 使用多模态视觉模式附带 ${realImageBase64s.length} 张真实图片`);
            res = await window.API.callAI([{ role: 'user', content: contentParts }], apiConfig);
        } else {
            // 无真实图片普通文本调用
            res = await window.API.callAI(prompt, apiConfig);
        }

        const result = Twitter_safeParseJSON(res, 'object');

        if(!result) {
            console.error('[generateInteractions] 解析失败');
            Twitter_showToast('由于网络原因未能获取到评论请在推文详情页重试', 'error');
            return;
        }

        // ★ 加强过滤：检查所有账号 防止 AI 乱用你的名字
        const filterUserComment = (c) => {
            if(!c) return false;
            const handle = (c.handle || '').toLowerCase();
            const name = (c.name || '').toLowerCase();

            // 检查保留handle
            if(reservedHandles.has(handle)) return false;

            // 检查是否冒充任何用户账号（包括博主本人）
            const isImpersonating = data.accounts.some(a =>
                a.handle.toLowerCase() === handle ||
                a.name.toLowerCase() === name
            );
            if(isImpersonating) return false;

            return handle !== '@me' &&
                   handle !== '@user' &&
                   name !== '我' &&
                   name !== 'me' &&
                   name !== 'user' &&
                   name !== '用户';
        };

        // 收集角色handle→头像的映射表用于评论头像匹配
        const charAvatarMap = {};
        const charNameMap = {};
        const _settingsForAvatar = this.getCurrentSettings();
        const _qqDataForAvatar = await this.safeGetQQData();

        for(const b of (_settingsForAvatar.boundRoles || [])) {
            const f = (_qqDataForAvatar.friends || []).find(fr => fr.id === b.qqId);
            if(f) {
                charAvatarMap[b.twitterHandle.toLowerCase()] = f.avatar || '';
                charNameMap[b.twitterHandle.toLowerCase()] = f.name;
                // 也用名字做映射（防止AI返回的handle大小写不一致）
                charAvatarMap[f.name.toLowerCase()] = f.avatar || '';
            }
        }
        for(const b of (_settingsForAvatar.enabledRoles || [])) {
            const f = (_qqDataForAvatar.friends || []).find(fr => fr.id === b.qqId);
            if(f && !charAvatarMap[b.twitterHandle.toLowerCase()]) {
                charAvatarMap[b.twitterHandle.toLowerCase()] = f.avatar || '';
                charNameMap[b.twitterHandle.toLowerCase()] = f.name;
                charAvatarMap[f.name.toLowerCase()] = f.avatar || '';
            }
        }

        const comments = (result.comments || [])
            .filter(filterUserComment)
            .map(c => {
                // 尝试匹配绑定角色的头像
                const handleLower = (c.handle || '').toLowerCase();
                const nameLower = (c.name || '').toLowerCase();
                let matchedAvatar = charAvatarMap[handleLower] || charAvatarMap[nameLower] || '';
                let matchedName = charNameMap[handleLower] || c.name;

                // 如果匹配到角色但AI返回了错误的名字强制修正
                if(charNameMap[handleLower] && c.name !== charNameMap[handleLower]) {
                    matchedName = charNameMap[handleLower];
                }

                return {
                    ...c,
                    name: matchedName,
                    id: window.Utils.generateId('comment'),
                    time: Date.now() - Math.floor(Math.random() * 3600000),
                    avatar: matchedAvatar || window.Utils.generateDefaultAvatar(c.name || 'User'),
                    likes: Math.floor(Math.random() * 100),
                    replies: []
                };
            });


        console.log(`[Twitter] 生成 ${comments.length} 条评论（过滤后）`);

        this.store.update(d => {
            const t = d.tweets.find(x => x.id === tweetId);
            if(t) {
                t.views = result.views || Math.floor(Math.random() * 30000) + 5000;
                t.likes = result.likes || Math.floor(Math.random() * 1000) + 100;
                t.retweets = result.retweets || Math.floor(Math.random() * 200) + 20;
                t.replies = comments.length;
                t.comments = comments;
            }
        });

        this.renderHome();

        comments.slice(0, 3).forEach(c => {
            this.addNotification('comment', c.name, c.handle, c.avatar, text.substring(0, 50));
        });

        if(result.likes > 10 && comments[0]) {
            this.addNotification('like', comments[0].name, comments[0].handle, '', text.substring(0, 50));
        }

        Twitter_showToast(`你的推文收到了 ${comments.length} 条评论和大量互动！`, 'success');

        const currentAcc2 = data.accounts.find(a => a.id === data.currentAccountId);
        if(currentAcc2) {
            const gain = Math.floor(Math.random() * 10) + 1;
            this.updateFollowerDelta(currentAcc2.handle, gain);
        }

        // 如果用户正好停留在该推文的详情页则刷新详情
        const detailEle = document.getElementById('tTweetDetail');
        if (detailEle && detailEle.style.display !== 'none') {
            if(this.currentViewingTweetId === tweetId) {
                 const updatedTweet = this.store.get().tweets.find(x => x.id === tweetId);
                 if (updatedTweet) this.openTweetDetail(updatedTweet);
            }
        }

    } catch(e) {
        console.error('Generate interactions failed:', e);
        Twitter_showToast('AI生成互动超时或报错请在推文详情页点击刷新重试', 'error');
    }
}







    
startLive() {
    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);
    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    // 1. 获取动态粉丝数计算基础与峰值人数
    const followerCount = this.getFollowerCount(acc.handle) || 0;
    const initialViewers = Math.floor(followerCount * 0.01) + Math.floor(Math.random() * 5) + 1;
    const maxViewers = Math.floor(followerCount * (0.05 + Math.random() * 0.2)) + 20;

    // 2. 自动在主页发布直播推送帖子
    const livePostId = window.Utils.generateId('tweet');
    this.store.update(d => {
        d.tweets.unshift({
            id: livePostId,
            accountId: d.currentAccountId,
            text: "🔴 我正在直播！大家快来围观聊天！",
            time: Date.now(),
            likes: 0, retweets: 0, replies: 0, views: 0,
            images: [], quoteId: null, comments: []
        });
    });
    this.renderHome();
    Twitter_showToast('直播已开启已自动发布开播推文', 'success');

    // 3. 收集可进入直播间的角色
    const liveRoles = this.collectLiveRoles();

    // 4. 直播数据状态
    this.liveData = {
        viewers: initialViewers,
        maxViewers: maxViewers,
        peakViewers: initialViewers,
        followerCount: followerCount,
        likes: 0,
        gifts: [],
        giftTotal: 0,
        startTime: Date.now(),
        chatHistory: [],
        activeRoles: [],        // 当前在直播间的角色
        availableRoles: liveRoles, // 可进场的角色池
        collabRole: null,       // 当前连麦的角色
        collabHistory: [],      // 连麦对话历史
        collabRequests: [],     // 连麦请求队列
        newFollowers: 0,
        totalMessages: 0,
        livePostId: livePostId
    };

    // 5. 构建直播间 UI
    const modal = document.createElement('div');
    modal.id = 'tLiveModal';
    modal.className = 'modal';
    modal.style.cssText = 'position:fixed; top:0; left:0; right:0; bottom:0; background:#000; z-index:100; display:flex;';
    modal.innerHTML = `
        <div style="width:100%;height:100%;display:flex;flex-direction:column;color:white;">

            <div style="padding:12px 15px;display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.05);">
                <div style="display:flex;align-items:center;gap:10px;">
                    <span id="liveStatus" style="background:#f4212e;padding:4px 10px;border-radius:4px;font-size:12px;font-weight:bold;display:flex;align-items:center;gap:5px;">
                        <span style="width:8px;height:8px;background:white;border-radius:50%;animation:pulse 1.5s infinite;"></span>
                        LIVE
                    </span>
                    <span id="liveViewers" style="font-size:14px;"><i class="fas fa-eye"></i> ${initialViewers}</span>
                    <span id="liveDuration" style="font-size:14px;font-family:monospace;color:#aaa;">00:00</span>
                </div>
                <div style="display:flex;align-items:center;gap:12px;">
                    <div id="liveViewerListBtn" style="cursor:pointer;padding:6px 10px;background:rgba(255,255,255,0.1);border-radius:20px;font-size:12px;" title="观众列表">
                        <i class="fas fa-users"></i> <span id="liveViewerCount">${initialViewers}</span>
                    </div>
                    <i class="fas fa-times" style="cursor:pointer;font-size:20px;padding:5px;" id="closeLiveBtn"></i>
                </div>
            </div>


            <div id="liveCollabArea" style="display:none;padding:10px 15px;background:linear-gradient(135deg,rgba(29,155,240,0.15),rgba(120,86,255,0.15));border-bottom:1px solid rgba(255,255,255,0.1);">
                <div style="display:flex;align-items:center;justify-content:space-between;">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <div style="position:relative;">
                            <div id="collabAvatar" style="width:40px;height:40px;border-radius:50%;background:#333 center/cover;border:2px solid #1d9bf0;"></div>
                            <div style="position:absolute;bottom:-2px;right:-2px;width:14px;height:14px;background:#00ba7c;border-radius:50%;border:2px solid #000;"></div>
                        </div>
                        <div>
                            <div id="collabName" style="font-weight:bold;font-size:14px;">连麦中</div>
                            <div id="collabHandle" style="font-size:12px;color:#aaa;">@handle</div>
                        </div>
                    </div>
                    <div style="display:flex;gap:8px;">
                        <button id="collabSpeakBtn" style="padding:6px 14px;border-radius:20px;background:#1d9bf0;color:white;border:none;font-size:12px;font-weight:bold;cursor:pointer;">
                            <i class="fas fa-microphone"></i> 让TA说话
                        </button>
                        <button id="endCollabBtn" style="padding:6px 14px;border-radius:20px;background:#f4212e;color:white;border:none;font-size:12px;font-weight:bold;cursor:pointer;">
                            <i class="fas fa-phone-slash"></i> 挂断
                        </button>
                    </div>
                </div>
            </div>


            <div id="liveCollabRequests" style="display:none;padding:8px 15px;background:rgba(255,165,0,0.15);"></div>


            <div style="flex:1;display:flex;justify-content:center;align-items:center;flex-direction:column;position:relative;min-height:0;background:radial-gradient(ellipse at center, rgba(30,30,50,0.9) 0%, rgba(0,0,0,0.95) 100%);">

                <div style="width:120px;height:120px;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);border-radius:50%;margin-bottom:15px;display:flex;justify-content:center;align-items:center;box-shadow:0 10px 30px rgba(102,126,234,0.5);">
                    <div id="liveHostAvatar" style="width:110px;height:110px;border-radius:50%;background:url('${acc.avatar && !acc.avatar.startsWith('img_') ? acc.avatar : window.Utils.generateDefaultAvatar(acc.name)}') center/cover;"></div>
                </div>
                <h3 style="margin:8px 0 2px;">${acc.name}</h3>
                <p style="color:#999;margin:0;">${acc.handle}</p>


                <div style="position:absolute;top:15px;right:15px;background:rgba(255,255,255,0.08);padding:12px;border-radius:12px;backdrop-filter:blur(10px);min-width:120px;">
                    <div style="font-size:11px;color:#999;margin-bottom:8px;font-weight:bold;">互动数据</div>
                    <div style="display:flex;flex-direction:column;gap:6px;font-size:13px;">
                        <span><i class="fas fa-heart" style="color:#f91880;width:16px;"></i> <span id="liveLikes">0</span></span>
                        <span><i class="fas fa-gift" style="color:#ffd700;width:16px;"></i> <span id="liveGiftCount">0</span></span>
                        <span><i class="fas fa-user-plus" style="color:#00ba7c;width:16px;"></i> +<span id="liveNewFollowers">0</span></span>
                    </div>
                </div>


                <div id="liveGiftAnimation" style="position:absolute;top:0;left:0;right:0;bottom:0;pointer-events:none;overflow:hidden;"></div>
            </div>


            <div id="liveRoleEntryBar" style="min-height:0;max-height:40px;overflow:hidden;"></div>


            <div style="padding:10px 15px;background:rgba(0,0,0,0.75);flex-shrink:0;border-top:1px solid rgba(255,255,255,0.1);">

                <div id="liveChat" style="max-height:200px;height:200px;overflow-y:auto;margin-bottom:10px;display:flex;flex-direction:column;scrollbar-width:none;background:rgba(0,0,0,0.4);border-radius:12px;padding:8px;"></div>

                <div style="display:flex;gap:8px;align-items:center;">
                    <div id="liveGiftBtn" style="width:36px;height:36px;border-radius:50%;background:rgba(255,215,0,0.2);display:flex;justify-content:center;align-items:center;cursor:pointer;flex-shrink:0;" title="送礼物">
                        <i class="fas fa-gift" style="color:#ffd700;"></i>
                    </div>
                    <div id="liveCollabBtn" style="width:36px;height:36px;border-radius:50%;background:rgba(29,155,240,0.2);display:flex;justify-content:center;align-items:center;cursor:pointer;flex-shrink:0;" title="邀请连麦">
                        <i class="fas fa-phone" style="color:#1d9bf0;"></i>
                    </div>
                    <input id="liveInput" placeholder="和观众说点什么..." style="flex:1;padding:10px 15px;border-radius:25px;border:none;background:rgba(255,255,255,0.1);color:white;outline:none;font-size:14px;">
                    <button id="sendLiveMsgBtn" style="padding:10px 18px;border-radius:25px;border:none;background:#1d9bf0;color:white;font-weight:bold;cursor:pointer;flex-shrink:0;">发送</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // 加载主播头像（如果是IndexedDB图片）
    if(acc.avatar && acc.avatar.startsWith('img_')) {
        window.db.getImage(acc.avatar).then(url => {
            const hostAvatar = document.getElementById('liveHostAvatar');
            if(hostAvatar) hostAvatar.style.backgroundImage = `url('${url}')`;
        });
    }

    // 脉冲动画样式
    if(!document.getElementById('liveStyles')) {
        const style = document.createElement('style');
        style.id = 'liveStyles';
        style.innerHTML = `
            @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
            @keyframes giftFloat {
                0% { transform: translateY(0) scale(1); opacity: 1; }
                100% { transform: translateY(-120px) scale(1.5); opacity: 0; }
            }
            @keyframes slideInRight {
                0% { transform: translateX(100%); opacity: 0; }
                100% { transform: translateX(0); opacity: 1; }
            }
            @keyframes entrySlide {
                0% { transform: translateX(-100%); opacity: 0; }
                20% { transform: translateX(0); opacity: 1; }
                80% { transform: translateX(0); opacity: 1; }
                100% { transform: translateX(100%); opacity: 0; }
            }
            .live-entry-notification {
                animation: entrySlide 3s ease forwards;
                padding: 6px 12px;
                background: linear-gradient(90deg, rgba(29,155,240,0.3), transparent);
                border-radius: 20px;
                font-size: 12px;
                white-space: nowrap;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                margin-bottom: 2px;
            }
            .live-gift-float {
                position: absolute;
                animation: giftFloat 2s ease-out forwards;
                font-size: 32px;
                pointer-events: none;
            }
            .collab-request-card {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 8px 0;
                animation: slideInRight 0.3s ease;
            }
        `;
        document.head.appendChild(style);
    }

    // 6. 事件绑定
    document.getElementById('closeLiveBtn').onclick = () => this.endLiveStream();
    document.getElementById('sendLiveMsgBtn').onclick = () => this.sendLiveMessage();
    document.getElementById('liveInput').onkeydown = (e) => { if(e.key === 'Enter') this.sendLiveMessage(); };
    document.getElementById('liveGiftBtn').onclick = () => this.openLiveGiftPanel();
    document.getElementById('liveCollabBtn').onclick = () => this.openLiveCollabInvite();
    document.getElementById('liveViewerListBtn').onclick = () => this.openLiveViewerList();

    // 连麦控制按钮
    document.getElementById('collabSpeakBtn').onclick = () => this.makeCollabSpeak();
    document.getElementById('endCollabBtn').onclick = () => this.endCollab();

    // 7. 定时器：更新面板
    this.liveInterval = setInterval(() => {
        if(!this.liveData) return;

        // 人数浮动
        if(this.liveData.viewers < this.liveData.maxViewers) {
            this.liveData.viewers += Math.floor(Math.random() * (this.liveData.maxViewers / 15 || 3));
        } else {
            this.liveData.viewers += (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 5);
        }
        if(this.liveData.viewers < 1) this.liveData.viewers = 1;
        if(this.liveData.viewers > this.liveData.peakViewers) this.liveData.peakViewers = this.liveData.viewers;

        const viewerEl = document.getElementById('liveViewers');
        if(viewerEl) viewerEl.innerHTML = `<i class="fas fa-eye"></i> ${this.liveData.viewers}`;
        const viewerCountEl = document.getElementById('liveViewerCount');
        if(viewerCountEl) viewerCountEl.innerText = this.liveData.viewers;

        // 更新直播时长
        const elapsed = Date.now() - this.liveData.startTime;
        const minutes = Math.floor(elapsed / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        const durationEl = document.getElementById('liveDuration');
        if(durationEl) durationEl.innerText = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

        // 随机点赞
        if(Math.random() > 0.5) {
            this.liveData.likes += Math.floor(Math.random() * 5) + 1;
            const likesEl = document.getElementById('liveLikes');
            if(likesEl) likesEl.innerText = this.liveData.likes;
        }

        // 随机涨粉
        if(Math.random() > 0.85) {
            this.liveData.newFollowers += 1;
            const nfEl = document.getElementById('liveNewFollowers');
            if(nfEl) nfEl.innerText = this.liveData.newFollowers;
        }
    }, 3000);

    // 8. 定时器：自动生成随机弹幕
    this.liveChatAIInterval = setInterval(() => {
        if(Math.random() > 0.3) {
            this.generateLiveInteractions(null);
        }
    }, 18000);

    // 9. 定时器：角色定期进入直播间
    this.liveRoleEntryInterval = setInterval(() => {
        if(this.liveData.availableRoles.length > 0 && Math.random() > 0.4) {
            this.triggerRoleEntry();
        }
    }, 15000);

    // 10. 定时器：角色随机发起连麦请求
    this.liveCollabRequestInterval = setInterval(() => {
        if(this.liveData.activeRoles.length > 0 && !this.liveData.collabRole && Math.random() > 0.6) {
            this.triggerCollabRequest();
        }
    }, 25000);

    // 11. 定时器：连麦中角色自动说话
    this.liveCollabSpeakInterval = setInterval(() => {
        if(this.liveData.collabRole && Math.random() > 0.4) {
            this.makeCollabSpeak();
        }
    }, 12000);

    // 12. 初始入场：开播后短暂延迟后角色开始进入
    setTimeout(() => this.generateLiveInteractions("『主播刚刚开播』"), 2500);
    setTimeout(() => {
        if(this.liveData.availableRoles.length > 0) this.triggerRoleEntry();
    }, 5000);
    setTimeout(() => {
        if(this.liveData.availableRoles.length > 1) this.triggerRoleEntry();
    }, 10000);
}

// 收集可进入直播间的角色
collectLiveRoles() {
    const settings = this.getCurrentSettings();
    const roles = [];

    // 同步获取角色列表（不等待QQ数据用已有信息）
    const data = this.store.get();

    // 绑定角色
    (settings.boundRoles || []).forEach(b => {
        const profileInfo = (data.profileInfos || {})[b.twitterHandle];
        const existingTweet = data.tweets.find(t => t.isAI && t.aiHandle === b.twitterHandle);
        roles.push({
            qqId: b.qqId,
            handle: b.twitterHandle,
            name: profileInfo?.name || existingTweet?.aiName || b.twitterHandle.replace('@', ''),
            avatar: profileInfo?.avatar || existingTweet?.aiAvatar || '',
            isBound: true,
            entered: false
        });
    });

    // 开启角色
    (settings.enabledRoles || []).forEach(b => {
        if(roles.find(r => r.handle === b.twitterHandle)) return;
        const profileInfo = (data.profileInfos || {})[b.twitterHandle];
        const existingTweet = data.tweets.find(t => t.isAI && t.aiHandle === b.twitterHandle);
        roles.push({
            qqId: b.qqId,
            handle: b.twitterHandle,
            name: profileInfo?.name || existingTweet?.aiName || b.twitterHandle.replace('@', ''),
            avatar: profileInfo?.avatar || existingTweet?.aiAvatar || '',
            isBound: false,
            entered: false
        });
    });

    return roles;
}

// 角色进入直播间
async triggerRoleEntry() {
    if(!this.liveData) return;
    const notEntered = this.liveData.availableRoles.filter(r => !r.entered);
    if(notEntered.length === 0) return;

    const role = notEntered[Math.floor(Math.random() * notEntered.length)];
    role.entered = true;
    this.liveData.activeRoles.push(role);

    // 获取角色的QQ人设信息
    const qqInfo = await this.getQQPersonaByHandle(role.handle);
    if(qqInfo) {
        role.name = qqInfo.name;
        if(qqInfo.avatar) role.avatar = qqInfo.avatar;
        role.persona = qqInfo.persona;
    }

    // 解析头像URL
    let avatarUrl = role.avatar;
    if(avatarUrl && avatarUrl.startsWith('img_')) {
        avatarUrl = await window.db.getImage(avatarUrl) || window.Utils.generateDefaultAvatar(role.name);
    }
    if(!avatarUrl) avatarUrl = window.Utils.generateDefaultAvatar(role.name);
    role.resolvedAvatar = avatarUrl;

    // 显示进场通知
    const entryBar = document.getElementById('liveRoleEntryBar');
    if(entryBar) {
        const notification = document.createElement('div');
        notification.className = 'live-entry-notification';
        notification.innerHTML = `
            <div style="width:20px;height:20px;border-radius:50%;background:url('${avatarUrl}') center/cover;flex-shrink:0;"></div>
            <span><b>${role.name}</b> 进入了直播间</span>
            ${role.isBound ? '<span style="background:#ffd700;color:#000;padding:1px 5px;border-radius:4px;font-size:10px;font-weight:bold;">好友</span>' : ''}
        `;
        entryBar.appendChild(notification);
        setTimeout(() => notification.remove(), 3500);
    }

    // 角色进场后自动发一条弹幕
    const apiConfig = window.API.getConfig();
    if(apiConfig.chatApiKey) {
        const data = this.store.get();
        const acc = data.accounts.find(a => a.id === data.currentAccountId);
        const settings = this.getCurrentSettings();
        const worldSetting = settings.worldSetting || '现代社会';

        const prompt = `【世界观】"${worldSetting}"

你扮演 ${role.name} (${role.handle})。
${role.persona ? `人设：${role.persona}` : ''}
${qqInfo && qqInfo.memory && qqInfo.shouldShareMemory ? `你和主播的记忆：${qqInfo.memory}` : ''}

你刚刚进入了主播 ${acc.name} 的推特直播间。
${role.isBound ? `你认识主播（${acc.name}），是好友/熟人关系。` : `你不认识主播只是路过点进来看看。`}

请生成你进入直播间后的第一句话（打招呼/吐槽/感叹等）。
要求：
1. 完全符合你的人设性格
2. 简短自然像真人进直播间的第一反应
3. 只返回纯文本一句话即可`;

        try {
            const reply = await window.API.callAI(prompt, apiConfig);
            const cleanReply = reply.trim().replace(/^["'「]|["'」]$/g, '');
            setTimeout(() => {
                this.appendLiveChat(`
                    <span style="color:#ffd700;font-weight:bold;">${role.name}</span>
                    ${role.isBound ? '<span style="background:#ffd700;color:#000;padding:0 4px;border-radius:3px;font-size:10px;margin:0 4px;">好友</span>' : ''}
                    <span style="margin-left:6px;color:#e7e9ea;">${cleanReply}</span>
                `);
                this.liveData.chatHistory.push(`[角色 ${role.name} 进场]: ${cleanReply}`);
                if(this.liveData.chatHistory.length > 8) this.liveData.chatHistory.shift();
                this.liveData.totalMessages++;
            }, 1000 + Math.random() * 2000);
        } catch(e) {
            console.warn('[LiveRoleEntry] AI生成失败:', e);
        }
    }
}

// 角色发起连麦请求
triggerCollabRequest() {
    if(!this.liveData || this.liveData.collabRole) return;
    const eligible = this.liveData.activeRoles.filter(r => r.isBound); // 只有好友角色可以发起连麦
    if(eligible.length === 0) return;

    const role = eligible[Math.floor(Math.random() * eligible.length)];

    // 检查是否已经在请求队列中
    if(this.liveData.collabRequests.find(r => r.handle === role.handle)) return;

    this.liveData.collabRequests.push(role);
    this.renderCollabRequests();

    // 弹幕提示
    this.appendLiveChat(`
        <span style="color:#ff9800;font-size:13px;">
            <i class="fas fa-phone" style="margin-right:4px;"></i>
            <b>${role.name}</b> 申请与你连麦
        </span>
    `);
}

// 渲染连麦请求通知
renderCollabRequests() {
    const container = document.getElementById('liveCollabRequests');
    if(!container || !this.liveData) return;

    if(this.liveData.collabRequests.length === 0) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'block';
    container.innerHTML = '';

    this.liveData.collabRequests.forEach(role => {
        const card = document.createElement('div');
        card.className = 'collab-request-card';
        card.innerHTML = `
            <div style="width:32px;height:32px;border-radius:50%;background:url('${role.resolvedAvatar || window.Utils.generateDefaultAvatar(role.name)}') center/cover;flex-shrink:0;"></div>
            <div style="flex:1;">
                <span style="font-weight:bold;color:white;font-size:13px;">${role.name}</span>
                <span style="color:#ff9800;font-size:12px;margin-left:5px;">申请连麦</span>
            </div>
            <button class="accept-collab-btn" data-handle="${role.handle}" style="padding:5px 12px;border-radius:15px;background:#00ba7c;color:white;border:none;font-size:12px;font-weight:bold;cursor:pointer;margin-right:5px;">接受</button>
            <button class="reject-collab-btn" data-handle="${role.handle}" style="padding:5px 12px;border-radius:15px;background:#f4212e;color:white;border:none;font-size:12px;font-weight:bold;cursor:pointer;">拒绝</button>
        `;

        card.querySelector('.accept-collab-btn').onclick = (e) => {
            e.stopPropagation();
            this.acceptCollab(role);
        };
        card.querySelector('.reject-collab-btn').onclick = (e) => {
            e.stopPropagation();
            this.rejectCollab(role);
        };

        container.appendChild(card);
    });
}

// 主播主动邀请连麦
async openLiveCollabInvite() {
    if(!this.liveData) return;

    if(this.liveData.collabRole) {
        Twitter_showToast('当前已有连麦请先挂断', 'info');
        return;
    }

    const activeRoles = this.liveData.activeRoles;
    if(activeRoles.length === 0) {
        Twitter_showToast('直播间内暂无角色等一会儿再试', 'info');
        return;
    }

    const names = activeRoles.map((r, i) => `${i + 1}. ${r.name} (${r.handle}) ${r.isBound ? '👫好友' : ''}`).join('\n');
    const choice = prompt(`邀请谁连麦？\n${names}`);
    const idx = parseInt(choice) - 1;

    if(idx >= 0 && idx < activeRoles.length) {
        const role = activeRoles[idx];
        this.acceptCollab(role);
    }
}

// 接受连麦
async acceptCollab(role) {
    if(!this.liveData) return;

    // 从请求队列中移除
    this.liveData.collabRequests = this.liveData.collabRequests.filter(r => r.handle !== role.handle);
    this.renderCollabRequests();

    // 设置当前连麦角色
    this.liveData.collabRole = role;
    this.liveData.collabHistory = [];

    // 显示连麦UI
    const collabArea = document.getElementById('liveCollabArea');
    if(collabArea) {
        collabArea.style.display = 'block';
        const avatarEl = document.getElementById('collabAvatar');
        if(avatarEl) avatarEl.style.backgroundImage = `url('${role.resolvedAvatar || window.Utils.generateDefaultAvatar(role.name)}')`;
        const nameEl = document.getElementById('collabName');
        if(nameEl) nameEl.innerText = role.name;
        const handleEl = document.getElementById('collabHandle');
        if(handleEl) handleEl.innerText = role.handle;
    }

    // 弹幕通知
    this.appendLiveChat(`
        <span style="color:#00ba7c;font-weight:bold;font-size:13px;">
            <i class="fas fa-phone" style="margin-right:4px;"></i>
            ${role.name} 已连麦！
        </span>
    `);

    // 角色连麦后的第一句话
    await this.makeCollabSpeak('你刚刚接通了连麦兴奋/紧张/淡定地和主播打个招呼');

    Twitter_showToast(`${role.name} 已连麦`, 'success');
}

// 拒绝连麦
rejectCollab(role) {
    if(!this.liveData) return;
    this.liveData.collabRequests = this.liveData.collabRequests.filter(r => r.handle !== role.handle);
    this.renderCollabRequests();

    this.appendLiveChat(`
        <span style="color:#f4212e;font-size:12px;">
            <i class="fas fa-phone-slash" style="margin-right:4px;"></i>
            主播拒绝了 ${role.name} 的连麦请求
        </span>
    `);
}

// 挂断连麦
endCollab() {
    if(!this.liveData || !this.liveData.collabRole) return;

    const roleName = this.liveData.collabRole.name;
    this.liveData.collabRole = null;
    this.liveData.collabHistory = [];

    const collabArea = document.getElementById('liveCollabArea');
    if(collabArea) collabArea.style.display = 'none';

    this.appendLiveChat(`
        <span style="color:#999;font-size:12px;">
            <i class="fas fa-phone-slash" style="margin-right:4px;"></i>
            与 ${roleName} 的连麦已结束
        </span>
    `);

    Twitter_showToast('连麦已结束', 'info');
}

// 让连麦角色说话
async makeCollabSpeak(situation = null) {
    if(!this.liveData || !this.liveData.collabRole) return;

    const role = this.liveData.collabRole;
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) return;

    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);
    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    const qqInfo = await this.getQQPersonaByHandle(role.handle);

    const recentChat = this.liveData.chatHistory.slice(-6).join('\n');
    const collabChat = this.liveData.collabHistory.slice(-6).join('\n');

    const prompt = `【世界观】"${worldSetting}"

你扮演 ${role.name} (${role.handle})，正在和主播 ${acc.name} 连麦直播。
${qqInfo ? `人设：${qqInfo.persona}` : ''}
${qqInfo && qqInfo.memory && qqInfo.shouldShareMemory ? `你和主播的共同记忆：${qqInfo.memory}` : ''}
${role.isBound ? `你和主播是好友/熟人关系。` : `你不太熟悉主播。`}

【连麦对话历史】
${collabChat || '(刚接通)'}

【直播间最近弹幕】
${recentChat || '(暂无)'}

${situation ? `【当前情境】${situation}` : '【任务】请你在连麦中自然地说一句话。可以聊天、提问、吐槽、分享趣事等符合你的人设。'}

要求：
1. 严格符合你的人设性格说话
2. 简短自然像真人连麦聊天
3. 只返回纯文本一句话即可`;

    try {
        const btn = document.getElementById('collabSpeakBtn');
        if(btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; }

        const reply = await window.API.callAI(prompt, apiConfig);
        let cleanReply = reply.trim().replace(/^["'「]|["'」]$/g, '');

        // 清洗前缀
        const prefixes = [`${role.name}:`, `${role.name}：`, `[${role.name}]:`, `[${role.name}]：`];
        for(const p of prefixes) {
            if(cleanReply.startsWith(p)) { cleanReply = cleanReply.substring(p.length).trim(); break; }
        }

        this.appendLiveChat(`
            <div style="background:rgba(29,155,240,0.1);border-left:3px solid #1d9bf0;padding:6px 10px;border-radius:0 8px 8px 0;margin:2px 0;">
                <span style="font-size:10px;color:#1d9bf0;display:block;margin-bottom:2px;">🎙️ 连麦中</span>
                <span style="color:#1d9bf0;font-weight:bold;">${role.name}:</span>
                <span style="color:#e7e9ea;margin-left:6px;">${cleanReply}</span>
            </div>
        `);

        this.liveData.collabHistory.push(`[${role.name}]: ${cleanReply}`);
        this.liveData.chatHistory.push(`[连麦·${role.name}]: ${cleanReply}`);
        if(this.liveData.chatHistory.length > 8) this.liveData.chatHistory.shift();
        if(this.liveData.collabHistory.length > 10) this.liveData.collabHistory.shift();
        this.liveData.totalMessages++;

        if(btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-microphone"></i> 让TA说话'; }
    } catch(e) {
        console.error('[CollabSpeak]', e);
        const btn = document.getElementById('collabSpeakBtn');
        if(btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-microphone"></i> 让TA说话'; }
    }
}

// 礼物面板
openLiveGiftPanel() {
    const existing = document.querySelector('.live-gift-panel');
    if(existing) { existing.remove(); return; }

    const gifts = [
        { emoji: '🌹', name: '玫瑰', price: 1 },
        { emoji: '🎉', name: '彩带', price: 5 },
        { emoji: '🚀', name: '火箭', price: 10 },
        { emoji: '👑', name: '皇冠', price: 50 },
        { emoji: '💎', name: '钻石', price: 100 },
        { emoji: '🏎️', name: '跑车', price: 500 },
        { emoji: '🏰', name: '城堡', price: 1000 },
        { emoji: '🌍', name: '星球', price: 5000 },
    ];

    const panel = document.createElement('div');
    panel.className = 'live-gift-panel';
    panel.style.cssText = 'position:fixed;bottom:80px;left:10px;right:10px;background:rgba(30,30,30,0.95);border-radius:20px 20px 0 0;padding:15px;z-index:110;backdrop-filter:blur(10px);max-height:200px;overflow-y:auto;';
    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span style="color:white;font-weight:bold;font-size:15px;">🎁 送礼物</span>
            <i class="fas fa-times" style="color:#999;cursor:pointer;font-size:16px;" onclick="this.closest('.live-gift-panel').remove()"></i>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">
            ${gifts.map(g => `
                <div class="live-gift-item" style="text-align:center;padding:10px 5px;background:rgba(255,255,255,0.05);border-radius:12px;cursor:pointer;transition:background 0.2s;"
                     onclick="window.TwitterApp.sendLiveGift('${g.emoji}','${g.name}',${g.price})"
                     onmouseover="this.style.background='rgba(255,255,255,0.15)'" onmouseout="this.style.background='rgba(255,255,255,0.05)'">
                    <div style="font-size:28px;">${g.emoji}</div>
                    <div style="color:white;font-size:11px;margin-top:4px;">${g.name}</div>
                    <div style="color:#ffd700;font-size:10px;">¥${g.price}</div>
                </div>
            `).join('')}
        </div>
    `;

    document.body.appendChild(panel);

    // 点击外部关闭
    setTimeout(() => {
        const closeHandler = (e) => {
            if(!panel.contains(e.target) && !e.target.closest('#liveGiftBtn')) {
                panel.remove();
                document.removeEventListener('click', closeHandler);
            }
        };
        document.addEventListener('click', closeHandler);
    }, 100);
}

// 发送礼物
async sendLiveGift(emoji, name, price) {
    if(!this.liveData) return;

    // 关闭礼物面板
    const panel = document.querySelector('.live-gift-panel');
    if(panel) panel.remove();

    // 🔴 核心修复：通过保镖函数获取最新QQ数据
    const qqData = await window.getLatestQQData();
    const balance = parseFloat(qqData.wallet?.balance) || 0;
    if(price > balance) {
        Twitter_showToast(`余额不足！当前余额 ¥${balance.toFixed(2)}`, 'error');
        return;
    }

    // 🔴 核心修复：正确扣款并写入交易流水
    qqData.wallet.balance = (balance - price).toFixed(2);
    if(!qqData.wallet.history) qqData.wallet.history = [];
    qqData.wallet.history.unshift({
        date: new Date().toLocaleString(),
        amount: `-${price.toFixed(2)}`,
        reason: `推特直播送礼：${name}`
    });

    // 🔴 核心修复：通过保镖函数安全写回
    await window.saveLatestQQData(qqData);

    // 记录礼物
    this.liveData.gifts.push({ emoji, name, price, time: Date.now() });
    this.liveData.giftTotal += price;

    const giftCountEl = document.getElementById('liveGiftCount');
    if(giftCountEl) giftCountEl.innerText = this.liveData.gifts.length;

    // 礼物飘屏动画
    const animContainer = document.getElementById('liveGiftAnimation');
    if(animContainer) {
        const float = document.createElement('div');
        float.className = 'live-gift-float';
        float.style.left = (Math.random() * 60 + 20) + '%';
        float.style.bottom = '10%';
        float.innerText = emoji;
        animContainer.appendChild(float);
        setTimeout(() => float.remove(), 2200);
    }

    // 弹幕
    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);
    this.appendLiveChat(`
        <span style="background:linear-gradient(90deg,rgba(255,215,0,0.2),transparent);padding:4px 10px;border-radius:20px;display:inline-flex;align-items:center;gap:5px;">
            <span style="font-size:18px;">${emoji}</span>
            <span style="color:#ffd700;font-weight:bold;">${acc.name}</span>
            <span style="color:#ddd;">送出了</span>
            <span style="color:#ffd700;font-weight:bold;">${name}</span>
            <span style="color:#999;font-size:11px;">¥${price}</span>
        </span>
    `);

    this.liveData.chatHistory.push(`[主播送了礼物: ${name}(¥${price})]`);
    if(this.liveData.chatHistory.length > 8) this.liveData.chatHistory.shift();

    Twitter_showToast(`送出 ${name} ${emoji} (¥${price})`, 'success');

    // AI角色对礼物的反应
    if(this.liveData.collabRole) {
        setTimeout(() => {
            this.makeCollabSpeak(`主播刚刚送出了一个${name}(${emoji})礼物你看到了这个礼物动画`);
        }, 2000);
    }
}

// 观众列表
async openLiveViewerList() {
    if(!this.liveData) return;

    const existing = document.querySelector('.live-viewer-panel');
    if(existing) { existing.remove(); return; }

    const panel = document.createElement('div');
    panel.className = 'live-viewer-panel';
    panel.style.cssText = 'position:fixed;top:60px;right:10px;width:260px;max-height:60%;background:rgba(30,30,30,0.95);border-radius:16px;padding:15px;z-index:110;backdrop-filter:blur(10px);overflow-y:auto;';

    let rolesHtml = '';
    for(const role of this.liveData.activeRoles) {
        let avatar = role.resolvedAvatar || window.Utils.generateDefaultAvatar(role.name);
        rolesHtml += `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                <div style="width:32px;height:32px;border-radius:50%;background:url('${avatar}') center/cover;flex-shrink:0;"></div>
                <div style="flex:1;min-width:0;">
                    <div style="color:white;font-weight:bold;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${role.name}</div>
                    <div style="color:#999;font-size:11px;">${role.handle}</div>
                </div>
                ${role.isBound ? '<span style="background:#ffd700;color:#000;padding:1px 5px;border-radius:4px;font-size:9px;font-weight:bold;">好友</span>' : ''}
                ${this.liveData.collabRole && this.liveData.collabRole.handle === role.handle ? '<span style="background:#1d9bf0;color:white;padding:1px 5px;border-radius:4px;font-size:9px;">🎙️连麦</span>' : ''}
            </div>
        `;
    }

    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span style="color:white;font-weight:bold;">观众列表</span>
            <i class="fas fa-times" style="color:#999;cursor:pointer;" onclick="this.closest('.live-viewer-panel').remove()"></i>
        </div>
        <div style="color:#999;font-size:12px;margin-bottom:10px;">${this.liveData.viewers} 人正在观看</div>
        ${this.liveData.activeRoles.length > 0 ? `
            <div style="color:#1d9bf0;font-size:12px;font-weight:bold;margin-bottom:8px;">角色观众 (${this.liveData.activeRoles.length})</div>
            ${rolesHtml}
        ` : ''}
        <div style="color:#999;font-size:11px;text-align:center;margin-top:15px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.05);">
            还有 ${Math.max(0, this.liveData.viewers - this.liveData.activeRoles.length)} 位匿名观众
        </div>
    `;

    document.body.appendChild(panel);

    setTimeout(() => {
        const closeHandler = (e) => {
            if(!panel.contains(e.target) && !e.target.closest('#liveViewerListBtn')) {
                panel.remove();
                document.removeEventListener('click', closeHandler);
            }
        };
        document.addEventListener('click', closeHandler);
    }, 100);
}

// 结束直播
// 结束直播
endLiveStream() {
    if(!this.liveData) return;

    if(!confirm('确定要结束直播吗？')) return;

    // 清除所有定时器
    if(this.liveInterval) clearInterval(this.liveInterval);
    if(this.liveChatAIInterval) clearInterval(this.liveChatAIInterval);
    if(this.liveRoleEntryInterval) clearInterval(this.liveRoleEntryInterval);
    if(this.liveCollabRequestInterval) clearInterval(this.liveCollabRequestInterval);
    if(this.liveCollabSpeakInterval) clearInterval(this.liveCollabSpeakInterval);

    // 计算直播数据
    const duration = Date.now() - this.liveData.startTime;
    const minutes = Math.floor(duration / 60000);
    const hours = Math.floor(minutes / 60);
    const durationStr = hours > 0 ? `${hours}小时${minutes % 60}分钟` : `${minutes}分钟`;

    // 🔴 核心新增：计算直播总收入并写入QQ钱包
    const giftIncome = this.liveData.giftTotal || 0;

    if(giftIncome > 0) {
        // 异步写入但不阻塞UI
        (async () => {
            try {
                const qqData = await window.getLatestQQData();
                const currentBalance = parseFloat(qqData.wallet?.balance) || 0;
                qqData.wallet.balance = (currentBalance + giftIncome).toFixed(2);
                if(!qqData.wallet.history) qqData.wallet.history = [];
                qqData.wallet.history.unshift({
                    date: new Date().toLocaleString(),
                    amount: `+${giftIncome.toFixed(2)}`,
                    reason: `推特直播收入（${this.liveData.gifts.length}个礼物）`
                });
                await window.saveLatestQQData(qqData);
                console.log(`💰 直播收入 ¥${giftIncome.toFixed(2)} 已存入QQ钱包`);
            } catch(e) {
                console.error('直播收入写入QQ钱包失败:', e);
            }
        })();
    }

    // 显示直播总结
    const modal = document.getElementById('tLiveModal');
    if(modal) {
        modal.innerHTML = `
            <div style="width:100%;height:100%;display:flex;flex-direction:column;color:white;justify-content:center;align-items:center;padding:30px;">
                <div style="font-size:48px;margin-bottom:20px;">📊</div>
                <h2 style="margin-bottom:30px;">直播总结</h2>
                <div style="background:rgba(255,255,255,0.05);border-radius:20px;padding:25px;width:100%;max-width:320px;">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;text-align:center;">
                        <div>
                            <div style="font-size:28px;font-weight:bold;">${durationStr}</div>
                            <div style="color:#999;font-size:13px;margin-top:4px;">直播时长</div>
                        </div>
                        <div>
                            <div style="font-size:28px;font-weight:bold;">${this.liveData.peakViewers}</div>
                            <div style="color:#999;font-size:13px;margin-top:4px;">最高观看</div>
                        </div>
                        <div>
                            <div style="font-size:28px;font-weight:bold;color:#f91880;">${this.liveData.likes}</div>
                            <div style="color:#999;font-size:13px;margin-top:4px;">获赞</div>
                        </div>
                        <div>
                            <div style="font-size:28px;font-weight:bold;color:#00ba7c;">+${this.liveData.newFollowers}</div>
                            <div style="color:#999;font-size:13px;margin-top:4px;">新增粉丝</div>
                        </div>
                        <div>
                            <div style="font-size:28px;font-weight:bold;color:#ffd700;">${this.liveData.gifts.length}</div>
                            <div style="color:#999;font-size:13px;margin-top:4px;">收到礼物</div>
                        </div>
                        <div>
                            <div style="font-size:28px;font-weight:bold;color:#ffd700;">¥${this.liveData.giftTotal}</div>
                            <div style="color:#999;font-size:13px;margin-top:4px;">礼物价值</div>
                        </div>
                        <div>
                            <div style="font-size:28px;font-weight:bold;color:#1d9bf0;">${this.liveData.totalMessages}</div>
                            <div style="color:#999;font-size:13px;margin-top:4px;">弹幕数</div>
                        </div>
                        <div>
                            <div style="font-size:28px;font-weight:bold;">${this.liveData.activeRoles.length}</div>
                            <div style="color:#999;font-size:13px;margin-top:4px;">角色互动</div>
                        </div>
                    </div>
                    ${this.liveData.activeRoles.length > 0 ? `
                        <div style="margin-top:20px;padding-top:15px;border-top:1px solid rgba(255,255,255,0.1);">
                            <div style="color:#999;font-size:12px;margin-bottom:8px;">来过的角色</div>
                            <div style="display:flex;flex-wrap:wrap;gap:6px;">
                                ${this.liveData.activeRoles.map(r => `
                                    <span style="background:rgba(29,155,240,0.2);color:#1d9bf0;padding:3px 8px;border-radius:12px;font-size:12px;">${r.name}</span>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    ${giftIncome > 0 ? `
                        <div style="margin-top:20px;padding-top:15px;border-top:1px solid rgba(255,255,255,0.1);text-align:center;">
                            <div style="color:#52c41a;font-size:14px;font-weight:bold;">
                                💰 ¥${giftIncome.toFixed(2)} 已存入QQ钱包
                            </div>
                        </div>
                    ` : ''}
                </div>
                <button onclick="document.getElementById('tLiveModal').remove()" style="margin-top:30px;padding:12px 40px;border-radius:25px;background:#1d9bf0;color:white;border:none;font-weight:bold;font-size:16px;cursor:pointer;">
                    关闭
                </button>
            </div>
        `;
    }

    // 更新粉丝数
    const data = this.store.get();
    const currentAcc = data.accounts.find(a => a.id === data.currentAccountId);
    if(currentAcc) {
        this.updateFollowerDelta(currentAcc.handle, this.liveData.newFollowers);
    }

    // 更新直播推文的互动数据
    this.store.update(d => {
        const livePost = d.tweets.find(t => t.id === this.liveData.livePostId);
        if(livePost) {
            livePost.views = this.liveData.peakViewers * 3;
            livePost.likes = this.liveData.likes;
            livePost.text = `🔴 直播回放 | 直播了${durationStr}，最高${this.liveData.peakViewers}人观看收到${this.liveData.gifts.length}个礼物 🎁`;
        }
    });

    Twitter_showToast('直播已结束', 'info');
}


sendLiveMessage() {
    const input = document.getElementById('liveInput');
    const text = input.value.trim();
    if(!text) return;

    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);

    // 渲染主播弹幕
    this.appendLiveChat(`
        <span style="background:linear-gradient(90deg, #ffd700, #ff8c00);color:#000;padding:2px 6px;border-radius:4px;font-size:11px;font-weight:bold;margin-right:5px;">主播</span>
        <span style="color:#ffd700;font-weight:bold;">${acc.name}</span>
        <span style="margin-left:8px;color:white;">${text}</span>
    `);

    this.liveData.chatHistory.push(`[主播 ${acc.name}]: ${text}`);
    if(this.liveData.chatHistory.length > 8) this.liveData.chatHistory.shift();

    // 如果是连麦中记录到连麦历史
    if(this.liveData.collabRole) {
        this.liveData.collabHistory.push(`[主播 ${acc.name}]: ${text}`);
        if(this.liveData.collabHistory.length > 10) this.liveData.collabHistory.shift();
    }

    this.liveData.totalMessages++;
    input.value = '';

    // 触发AI回应
    this.generateLiveInteractions(text, true);

    // 如果连麦中角色也要对主播的话做反应
    if(this.liveData.collabRole) {
        setTimeout(() => {
            this.makeCollabSpeak(`主播刚才对你说："${text}"，请针对这句话回复`);
        }, 2000 + Math.random() * 3000);
    }
}

appendLiveChat(innerHtml) {
    const chat = document.getElementById('liveChat');
    if(!chat) return;
    const msg = document.createElement('div');
    msg.style.cssText = 'padding:6px 12px;background:rgba(0,0,0,0.55);border-radius:12px;margin-bottom:5px;font-size:14px;word-break:break-all;animation:fadeIn 0.3s;line-height:1.5;color:#e7e9ea;';
    msg.innerHTML = innerHtml;
    chat.appendChild(msg);
    chat.scrollTop = chat.scrollHeight;
}


async generateLiveInteractions(triggerText = null, isDirectResponse = false) {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) return;
    if(!this.liveData) return;

    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);
    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    const historyContext = this.liveData.chatHistory.length > 0
        ? `最近的交流记录：\n${this.liveData.chatHistory.join('\n')}\n`
        : '';

    // 构建活跃角色上下文
    let roleContext = '';
    if(this.liveData.activeRoles.length > 0) {
        roleContext = `\n【直播间内的角色观众（他们可以发弹幕请让他们偶尔以角色身份参与）】\n`;
        for(const role of this.liveData.activeRoles) {
            const qqInfo = await this.getQQPersonaByHandle(role.handle);
            roleContext += `- ${role.name} (${role.handle})${role.isBound ? ' [好友]' : ''}${qqInfo ? ` 人设:${qqInfo.persona?.substring(0, 50)}` : ''}\n`;
        }
    }

    let situation = '';
    if(triggerText && isDirectResponse) {
        situation = `主播刚才在公屏上说："${triggerText}"。请立刻给出针对这句话的反应！`;
    } else if(triggerText) {
        situation = `当前状态：${triggerText}。大家开始热闹起来。`;
    } else {
        situation = `主播正在安静直播或者在做自己的事情。生成一些随机的路人围观、提问或吐槽弹幕。`;
    }

    const prompt = `【世界观 - 必须遵守】
"${worldSetting}"

直播间背景：
主播：${acc.name} (${acc.handle})
粉丝数：${this.liveData.followerCount}
观看人数：${this.liveData.viewers}
${historyContext}
${roleContext}

【当前情境】
${situation}

任务：生成 3 到 8 条直播间即时弹幕。
要求：
1. **绝对真实、有活人感！** 不要全是夸奖。
2. 可以有路人、黑粉、铁粉、提问、玩梗、Emoji等。
3. 如果直播间有角色观众（见上方列表），可以让其中1-2个角色以自己的人设风格发弹幕（用他们的真名不用另外取名）。
4. 每条弹幕简短符合真实弹幕节奏。
5. 绝对不要包含主播（${acc.name}）自己发弹幕的内容。
6. 标注哪些是角色发的（isRole=true并提供handle）。

返回JSON数组：
[{"name": "网名", "text": "弹幕内容", "isRole": false, "handle": ""}]

必须且只返回JSON数组。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const chats = Twitter_safeParseJSON(res, 'array');

        if(Array.isArray(chats)) {
            chats.forEach((chat, index) => {
                if(chat.name.toLowerCase() === acc.name.toLowerCase()) return;

                setTimeout(() => {
                    // 判断是否是角色发的弹幕
                    const isRole = chat.isRole && chat.handle;
                    let roleMatch = null;
                    if(isRole) {
                        roleMatch = this.liveData.activeRoles.find(r =>
                            r.handle.toLowerCase() === chat.handle.toLowerCase() ||
                            r.name.toLowerCase() === chat.name.toLowerCase()
                        );
                    }

                    if(roleMatch) {
                        this.appendLiveChat(`
                            <span style="color:#ffd700;font-weight:bold;">${roleMatch.name}</span>
                            ${roleMatch.isBound ? '<span style="background:#ffd700;color:#000;padding:0 4px;border-radius:3px;font-size:10px;margin:0 4px;">好友</span>' : ''}
                            <span style="margin-left:6px;color:#e7e9ea;">${chat.text}</span>
                        `);
                    } else {
                        this.appendLiveChat(`
                            <span style="color:#1d9bf0;font-weight:bold;">${chat.name}:</span>
                            <span style="margin-left:8px;color:#e7e9ea;">${chat.text}</span>
                        `);
                    }

                    this.liveData.chatHistory.push(`[${roleMatch ? '角色 ' : '观众 '}${chat.name}]: ${chat.text}`);
                    if(this.liveData.chatHistory.length > 8) this.liveData.chatHistory.shift();
                    this.liveData.totalMessages++;
                }, index * (600 + Math.random() * 1200));
            });
        }
    } catch(e) {
        console.error('Live Interaction Gen Error:', e);
    }
}



    
    openSettings() {
        if(!document.getElementById('tSettingsPage')) {
            const page = document.createElement('div');
            page.id = 'tSettingsPage';
            page.className = 'sub-page';
            page.style.display = 'none';
            page.innerHTML = `
                <div class="sub-header">
                    <button class="back-btn" onclick="document.getElementById('tSettingsPage').style.display='none'"><i class="fas fa-arrow-left"></i></button>
                    <span class="sub-title">设置</span>
                </div>
                <div class="sub-content form-content">
                    <div class="form-group">
                        <label>🎨 外观</label>
                        <div style="display:flex; align-items:center; justify-content:space-between; padding:12px; background:var(--tw-bg-secondary); border-radius:12px;">
                            <span>深色模式</span>
                            <label style="position:relative; display:inline-block; width:50px; height:28px; cursor:pointer;">
                                <input type="checkbox" id="tDarkModeToggle" style="opacity:0; width:0; height:0;">
                                <span style="position:absolute; top:0; left:0; right:0; bottom:0; background:var(--tw-border); border-radius:14px; transition:0.3s;"></span>
                                <span id="darkModeSlider" style="position:absolute; top:2px; left:2px; width:24px; height:24px; background:white; border-radius:50%; transition:0.3s; box-shadow:0 2px 4px rgba(0,0,0,0.2);"></span>
                            </label>
                        </div>
                    </div>
<div class="form-group">
    <label>📱 软件记忆互通</label>
    <div style="display:flex; align-items:center; justify-content:space-between; padding:12px; background:var(--tw-bg-secondary); border-radius:12px;">
        <div style="flex:1;">
            <span style="font-weight:600;">跨软件记忆共享</span>
            <div style="font-size:12px; color:var(--tw-text-secondary); margin-top:4px;">
                开启：角色可读取QQ聊天记忆知道跨软件发生的事<br>
                关闭：推特完全独立角色只知道推特上的事
            </div>
        </div>
        <label style="position:relative; display:inline-block; width:50px; height:28px; cursor:pointer; flex-shrink:0; margin-left:12px;">
            <input type="checkbox" id="tSoftwareMemorySharing" style="opacity:0; width:0; height:0;">
            <span style="position:absolute; top:0; left:0; right:0; bottom:0; background:var(--tw-border); border-radius:14px; transition:0.3s;"></span>
            <span id="softwareMemorySlider" style="position:absolute; top:2px; left:2px; width:24px; height:24px; background:white; border-radius:50%; transition:0.3s; box-shadow:0 2px 4px rgba(0,0,0,0.2);"></span>
        </label>
    </div>
</div>

                    <div class="form-group">
                        <label>🌍 世界观设定</label>
                        <textarea id="tWorldSetting" placeholder="例如：现代社会每个人都有超能力..." rows="3"></textarea>
                    </div>

                    <div class="form-group">
                        <label>🧠 帖子记忆 (条数)</label>
                        <input type="number" id="tPostMemory" value="0" min="0" max="50">
                        <div style="font-size:12px; color:var(--tw-text-secondary); margin-top:5px;">大于0时，粉丝评论会参考你之前的帖子内容</div>
                    </div>

                    <div class="form-group">
                        <label>🔗 账号互通</label>
                        <div style="font-size:13px; color:var(--tw-text-secondary); margin-bottom:10px;">勾选的账号将共享推文和通知</div>
                        <div id="tAccountSyncList" style="border:1px solid var(--tw-border); border-radius:12px; padding:8px; max-height:150px; overflow-y:auto;"></div>
                    </div>

                    <div class="form-group">
                        <label>📝 记忆总结</label>
                        <button class="action-btn secondary" id="tMemorySummaryBtn" style="width:100%;">🔮 AI生成记忆总结</button>
                        <button class="action-btn secondary" id="tMemoryManagerBtn" style="width:100%; margin-top:8px;">📋 管理记忆条目 (<span id="tMemoryCount">0</span>条)</button>
                        <div id="tMemorySummaryPreview" style="margin-top:10px; font-size:13px; color:var(--tw-text-secondary);"></div>
                    </div>


                    <div class="sub-section">
                        <label>👥 NPC 管理</label>
                        <div id="tNpcList"></div>
                        <button class="action-btn secondary" id="tAddNpcBtn" style="width:100%; margin-top:8px;">+ 创建 NPC</button>
                    </div>

                    <div class="sub-section">
                        <label>🔗 记忆互通（角色认识你）</label>
                        <div style="font-size:12px; color:var(--tw-text-secondary); margin-bottom:8px; padding:8px; background:var(--tw-bg-secondary); border-radius:8px;">
                            💡 角色知道你是谁记得QQ聊天内容<br>
                            从QQ好友列表中选择自动绑定！
                        </div>
                        <div id="tBindList"></div>
                        <button class="action-btn secondary" id="tAddBindBtn" style="width:100%; margin-top:8px;">+ 绑定QQ角色</button>
                    </div>

                    <div class="sub-section">
                        <label>🔒 记忆隔离（角色不认识你）</label>
                        <div style="font-size:12px; color:var(--tw-text-secondary); margin-bottom:8px; padding:8px; background:var(--tw-bg-secondary); border-radius:8px;">
                            💡 角色不认识你只当你是路人/粉丝
                        </div>
                        <div id="tEnableList"></div>
                        <button class="action-btn secondary" id="tAddEnableBtn" style="width:100%; margin-top:8px;">+ 开启QQ角色</button>
                    </div>

                    <div class="sub-section">
                        <label>🚫 屏蔽管理</label>
                        <div id="tBlockedList"></div>
                    </div>
                    <div class="form-group" style="margin-top:20px; border-top:2px solid #f4212e; padding-top:20px;">
                        <label>⚠️ 危险操作</label>
                        <button class="action-btn" id="tClearAllDataBtn" style="width:100%; padding:14px; font-size:16px; background:#f4212e; color:white; border:none; border-radius:12px; cursor:pointer;">🗑️ 清除所有推特数据</button>
                        <div style="font-size:12px; color:var(--tw-text-secondary); margin-top:5px;">将清除所有推文、私信、通知、社群、书签、草稿、记忆等数据（保留账号信息和设置）</div>
                    </div>

                    <button class="action-btn" id="tSaveSettings" style="width:100%; padding:14px; font-size:16px;">💾 保存设置</button>
                </div>
            `;

            document.getElementById('twitterApp').appendChild(page);
            
            document.getElementById('tAddNpcBtn').onclick = () => this.createNPC();
            document.getElementById('tAddBindBtn').onclick = () => this.bindRole('bound');
            document.getElementById('tAddEnableBtn').onclick = () => this.bindRole('enabled');
document.getElementById('tSaveSettings').onclick = () => {
    // 账号互通是全局设置
    const syncedAccounts = [];
    document.querySelectorAll('.t-account-sync-checkbox:checked').forEach(cb => {
        syncedAccounts.push(cb.dataset.accountId);
    });

    // 保存当前账号的独立设置
this.updateCurrentSettings(s => {
    s.worldSetting = document.getElementById('tWorldSetting').value;
    s.postMemory = parseInt(document.getElementById('tPostMemory').value) || 0;
    const memToggle = document.getElementById('tSoftwareMemorySharing');
    s.softwareMemorySharing = memToggle ? memToggle.checked : true;
});


    // 保存全局设置（账号互通）
    this.store.update(d => {
        if(!d.globalSettings) d.globalSettings = {};
        d.globalSettings.syncedAccounts = syncedAccounts;
    });

    Twitter_showToast('设置已保存', 'success');
    document.getElementById('tSettingsPage').style.display = 'none';
};
        // 暗色模式开关
        const darkToggle = document.getElementById('tDarkModeToggle');
        const darkSlider = document.getElementById('darkModeSlider');
        if(darkToggle) {
            darkToggle.checked = this.store.get().darkMode || false;

            if(darkToggle.checked) {
                darkSlider.style.transform = 'translateX(22px)';
                darkSlider.parentElement.previousElementSibling.style.background = 'var(--tw-accent)';
            }
            darkToggle.onchange = () => {
                this.toggleDarkMode();
                if(darkToggle.checked) {
                    darkSlider.style.transform = 'translateX(22px)';
                    darkSlider.parentElement.previousElementSibling.style.background = 'var(--tw-accent)';
                } else {
                    darkSlider.style.transform = 'translateX(0)';
                    darkSlider.parentElement.previousElementSibling.style.background = 'var(--tw-border)';
                }
            };
        }
// 软件记忆互通开关
const softwareMemToggle = document.getElementById('tSoftwareMemorySharing');
const softwareMemSlider = document.getElementById('softwareMemorySlider');
if(softwareMemToggle) {
    const currentSettings = this.getCurrentSettings();
    softwareMemToggle.checked = currentSettings.softwareMemorySharing !== false;

    if(softwareMemToggle.checked) {
        softwareMemSlider.style.transform = 'translateX(22px)';
        softwareMemSlider.parentElement.previousElementSibling.style.background = 'var(--tw-accent)';
    }
    softwareMemToggle.onchange = () => {
        if(softwareMemToggle.checked) {
            softwareMemSlider.style.transform = 'translateX(22px)';
            softwareMemSlider.parentElement.previousElementSibling.style.background = 'var(--tw-accent)';
        } else {
            softwareMemSlider.style.transform = 'translateX(0)';
            softwareMemSlider.parentElement.previousElementSibling.style.background = 'var(--tw-border)';
        }
    };
}

        // 渲染屏蔽列表
        this.renderBlockedList();
        // 清除数据按钮事件
        document.getElementById('tClearAllDataBtn').onclick = () => this.clearAllData();



        }
        
// 使用当前账号的独立设置
const settings = this.getCurrentSettings();
const globalSettings = this.store.get().globalSettings || {};

document.getElementById('tWorldSetting').value = settings.worldSetting || '现代社会';
document.getElementById('tPostMemory').value = settings.postMemory || 0;

this.renderAccountSyncList();
this.renderNpcList();
this.renderBindList();

// 显示记忆条目预览
const memoryItems = this.getMemoryItems();
const memoryCountEl = document.getElementById('tMemoryCount');
if(memoryCountEl) memoryCountEl.textContent = memoryItems.length;
const previewDiv = document.getElementById('tMemorySummaryPreview');
if(previewDiv) {
    if(memoryItems.length > 0) {
        previewDiv.innerHTML = `<div style="padding:10px; background:var(--tw-bg-secondary); border-radius:10px; margin-top:5px;">
            最近${Math.min(3, memoryItems.length)}条：<br>
            ${memoryItems.slice(0, 3).map(m => '· ' + m.text.substring(0, 50) + (m.text.length > 50 ? '...' : '')).join('<br>')}
            ${memoryItems.length > 3 ? '<br><span style="color:var(--tw-accent);">...还有' + (memoryItems.length - 3) + '条</span>' : ''}
        </div>`;
    } else {
        previewDiv.innerHTML = '';
    }
}

// 记忆总结按钮事件
document.getElementById('tMemorySummaryBtn').onclick = () => this.generateMemorySummary();
document.getElementById('tMemoryManagerBtn').onclick = () => this.openMemoryManager();

        
        document.getElementById('tSettingsPage').style.display = 'flex';
    }
openLists() {
    // 创建Lists页面
    if(!document.getElementById('tListsPage')) {
        const page = document.createElement('div');
        page.id = 'tListsPage';
        page.className = 'sub-page';
        page.style.display = 'none';
        page.innerHTML = `
            <div class="sub-header" style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
                <button class="back-btn" id="closeListsPage"><i class="fas fa-arrow-left"></i></button>
                <span class="sub-title">列表</span>
                <button id="createListBtn" style="background:#1d9bf0; color:white; border:none; border-radius:50%; width:36px; height:36px; cursor:pointer; display:flex; justify-content:center; align-items:center;">
                    <i class="fas fa-plus"></i>
                </button>
            </div>
            <div style="padding:15px;" id="listsContainer"></div>
        `;
        document.getElementById('twitterApp').appendChild(page);

        document.getElementById('closeListsPage').onclick = () => page.style.display = 'none';
        document.getElementById('createListBtn').onclick = () => this.createList();
    }

    this.renderLists();
    document.getElementById('tListsPage').style.display = 'flex';
}

renderLists() {
    const data = this.store.get();
    if(!data.lists) data.lists = [];

    const container = document.getElementById('listsContainer');
    container.innerHTML = '';

    if(data.lists.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:40px; color:#536471;">
                <i class="fas fa-list" style="font-size:48px; margin-bottom:15px; display:block;"></i>
                <div style="font-weight:bold; margin-bottom:10px;">暂无列表</div>
                <div style="font-size:14px;">创建列表来整理你关注的账号</div>
            </div>
        `;
        return;
    }

    data.lists.forEach(list => {
        const div = document.createElement('div');
        div.style.cssText = 'padding:15px; border:1px solid #eff3f4; border-radius:16px; margin-bottom:12px; cursor:pointer; transition:background 0.2s;';
        div.onmouseover = () => div.style.background = '#f7f9f9';
        div.onmouseout = () => div.style.background = '';

        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                <div style="flex:1;">
                    <div style="font-weight:bold; font-size:16px; margin-bottom:5px;">${list.name}</div>
                    <div style="color:#536471; font-size:14px; margin-bottom:8px;">${list.description || '无描述'}</div>
                    <div style="color:#536471; font-size:13px;">
                        <i class="fas fa-lock${list.isPrivate ? '' : '-open'}" style="margin-right:5px;"></i>
                        ${list.isPrivate ? '私密' : '公开'} · ${(list.members || []).length} 成员
                    </div>
                </div>
                <div style="display:flex; gap:8px;">
                    <button onclick="event.stopPropagation(); window.TwitterApp.editList('${list.id}')" style="padding:8px 12px; border:1px solid #cfd9de; border-radius:20px; background:white; cursor:pointer; font-size:13px;">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="event.stopPropagation(); window.TwitterApp.deleteList('${list.id}')" style="padding:8px 12px; border:1px solid #f4212e; border-radius:20px; background:white; color:#f4212e; cursor:pointer; font-size:13px;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;

        div.onclick = () => this.openListDetail(list.id);
        container.appendChild(div);
    });
}

createList() {
    const name = prompt('列表名称:');
    if(!name) return;

    const description = prompt('列表描述（可选）:');
    const isPrivate = confirm('是否设为私密列表？\n（确定=私密取消=公开）');

    const data = this.store.get();
    const newList = {
        id: window.Utils.generateId('list'),
        name: name,
        description: description || '',
        isPrivate: isPrivate,
        members: [],
        createdAt: Date.now(),
        accountId: data.currentAccountId
    };

    this.store.update(d => {
        if(!d.lists) d.lists = [];
        d.lists.push(newList);
    });

    this.renderLists();
    Twitter_showToast('列表创建成功', 'success');
}

editList(listId) {
    const data = this.store.get();
    const list = data.lists.find(l => l.id === listId);
    if(!list) return;

    const newName = prompt('列表名称:', list.name);
    if(!newName) return;

    const newDesc = prompt('列表描述:', list.description);
    const newPrivate = confirm('是否设为私密列表？\n（确定=私密取消=公开）');

    this.store.update(d => {
        const target = d.lists.find(l => l.id === listId);
        if(target) {
            target.name = newName;
            target.description = newDesc || '';
            target.isPrivate = newPrivate;
        }
    });

    this.renderLists();
    Twitter_showToast('列表已更新', 'success');
}

deleteList(listId) {
    if(!confirm('确定删除这个列表吗？')) return;

    this.store.update(d => {
        d.lists = (d.lists || []).filter(l => l.id !== listId);
    });

    this.renderLists();
    Twitter_showToast('列表已删除', 'success');
}

openListDetail(listId) {
    const data = this.store.get();
    const list = data.lists.find(l => l.id === listId);
    if(!list) return;

    // 创建列表详情页
    if(!document.getElementById('tListDetail')) {
        const page = document.createElement('div');
        page.id = 'tListDetail';
        page.className = 'sub-page';
        page.style.display = 'none';
        page.style.zIndex = '70';
        page.innerHTML = `
            <div class="sub-header" style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
                <button class="back-btn" id="closeListDetail"><i class="fas fa-arrow-left"></i></button>
                <span class="sub-title" id="listDetailTitle">列表</span>
                <button id="addListMemberBtn" style="background:#1d9bf0; color:white; border:none; border-radius:50%; width:36px; height:36px; cursor:pointer;">
                    <i class="fas fa-user-plus"></i>
                </button>
            </div>
            <div id="listDetailContent" style="overflow-y:auto; flex:1;"></div>
        `;
        document.getElementById('twitterApp').appendChild(page);

        document.getElementById('closeListDetail').onclick = () => page.style.display = 'none';
    }

    document.getElementById('listDetailTitle').innerText = list.name;
    document.getElementById('addListMemberBtn').onclick = () => this.addListMember(listId);

    this.renderListDetail(listId);
    document.getElementById('tListDetail').style.display = 'flex';
}

async renderListDetail(listId) {
    const data = this.store.get();
    const list = data.lists.find(l => l.id === listId);
    if(!list) return;

    const container = document.getElementById('listDetailContent');
    container.innerHTML = `
        <div style="padding:20px; border-bottom:1px solid #eff3f4;">
            <h3 style="margin:0 0 10px;">${list.name}</h3>
            <div style="color:#536471; margin-bottom:10px;">${list.description || '无描述'}</div>
            <div style="color:#536471; font-size:13px;">
                <i class="fas fa-lock${list.isPrivate ? '' : '-open'}"></i>
                ${list.isPrivate ? '私密' : '公开'} · ${(list.members || []).length} 成员
            </div>
        </div>
        <div style="padding:15px;">
            <div style="font-weight:bold; margin-bottom:15px;">成员</div>
            <div id="listMembers"></div>
        </div>
    `;

    const membersDiv = document.getElementById('listMembers');

    if(list.members.length === 0) {
        membersDiv.innerHTML = '<div style="text-align:center; padding:30px; color:#536471;">暂无成员</div>';
        return;
    }

    for(const member of list.members) {
        let avatar = member.avatar;
        if(avatar && avatar.startsWith('img_')) avatar = await window.db.getImage(avatar);
        if(!avatar) avatar = window.Utils.generateDefaultAvatar(member.name);

        const div = document.createElement('div');
        div.style.cssText = 'display:flex; align-items:center; gap:12px; padding:12px; border-radius:12px; margin-bottom:8px;';
        div.onmouseover = () => div.style.background = '#f7f9f9';
        div.onmouseout = () => div.style.background = '';

        div.innerHTML = `
            <div style="width:48px; height:48px; border-radius:50%; background:url('${avatar}') center/cover; cursor:pointer;" onclick="window.TwitterApp.renderProfile({name:'${member.name}', handle:'${member.handle}', avatar:'${avatar}', bio:''})"></div>
            <div style="flex:1;">
                <div style="font-weight:bold;">${member.name}</div>
                <div style="color:#536471; font-size:14px;">${member.handle}</div>
            </div>
            <button onclick="window.TwitterApp.removeListMember('${listId}', '${member.handle}')" style="padding:6px 12px; border:1px solid #f4212e; border-radius:20px; background:white; color:#f4212e; cursor:pointer; font-size:13px;">
                移除
            </button>
        `;

        membersDiv.appendChild(div);
    }
}

    async addListMember(listId) {
        const data = this.store.get();
        const settings = this.getCurrentSettings();
        // 🔴 修复
        const qqDataRaw = await window.getLatestQQData();
        const qqData = qqDataRaw || {};
        const list = data.lists.find(l => l.id === listId);
        if(!list) return;
        // （后面的内容不用动）


    // 收集可添加的用户
    const candidates = [];

    // 绑定和开启的角色
    [...(settings.boundRoles || []), ...(settings.enabledRoles || [])].forEach(b => {
        const friend = (qqData.friends || []).find(f => f.id === b.qqId);
        if(friend && !list.members.find(m => m.handle === b.twitterHandle)) {
            candidates.push({
                name: friend.name,
                handle: b.twitterHandle,
                avatar: friend.avatar
            });
        }
    });

    // 最近互动的AI用户
    data.tweets.filter(t => t.isAI).forEach(t => {
        if(!candidates.find(c => c.handle === t.aiHandle) && !list.members.find(m => m.handle === t.aiHandle)) {
            candidates.push({
                name: t.aiName,
                handle: t.aiHandle,
                avatar: t.aiAvatar
            });
        }
    });

    if(candidates.length === 0) {
        Twitter_showToast('没有可添加的用户', 'info');
        return;
    }

    const names = candidates.map((c, i) => `${i + 1}. ${c.name} (${c.handle})`).join('\n');
    const choice = prompt(`选择要添加的用户:\n${names}`);
    const idx = parseInt(choice) - 1;

    if(idx >= 0 && idx < candidates.length) {
        const selected = candidates[idx];

        this.store.update(d => {
            const target = d.lists.find(l => l.id === listId);
            if(target) {
                if(!target.members) target.members = [];
                target.members.push(selected);
            }
        });

        this.renderListDetail(listId);
        Twitter_showToast(`已添加 ${selected.name}`, 'success');
    }
}

removeListMember(listId, handle) {
    if(!confirm('确定移除这个成员吗？')) return;

    this.store.update(d => {
        const list = d.lists.find(l => l.id === listId);
        if(list) {
            list.members = (list.members || []).filter(m => m.handle !== handle);
        }
    });

    this.renderListDetail(listId);
    Twitter_showToast('已移除', 'success');
}
toggleBookmark(tweet, bookmarkBtn) {
    const data = this.store.get();
    if(!data.bookmarks) data.bookmarks = [];

    const existingIndex = data.bookmarks.findIndex(b => b.tweetId === tweet.id);
    const isBookmarked = existingIndex !== -1;

    if(isBookmarked) {
        // 取消收藏
        this.store.update(d => {
            d.bookmarks = (d.bookmarks || []).filter(b => b.tweetId !== tweet.id);
        });
        bookmarkBtn.querySelector('i').className = 'far fa-bookmark';
        bookmarkBtn.querySelector('i').style.color = '';
        Twitter_showToast('已从书签中移除', 'info');
    } else {
        // 添加收藏
        const acc = data.accounts.find(a => a.id === data.currentAccountId);
        this.store.update(d => {
            if(!d.bookmarks) d.bookmarks = [];
            d.bookmarks.push({
                id: window.Utils.generateId('bm'),
                tweetId: tweet.id,
                time: Date.now(),
                accountId: data.currentAccountId
            });
        });
        bookmarkBtn.querySelector('i').className = 'fas fa-bookmark';
        bookmarkBtn.querySelector('i').style.color = '#1d9bf0';
        Twitter_showToast('已添加到书签', 'success');
    }
}

openBookmarks() {
    // 创建Bookmarks页面
    if(!document.getElementById('tBookmarksPage')) {
        const page = document.createElement('div');
        page.id = 'tBookmarksPage';
        page.className = 'sub-page';
        page.style.display = 'none';
        page.innerHTML = `
            <div class="sub-header" style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
                <button class="back-btn" id="closeBookmarksPage"><i class="fas fa-arrow-left"></i></button>
                <span class="sub-title">书签</span>
                <button id="clearBookmarksBtn" style="padding:8px 12px; border:1px solid #f4212e; border-radius:20px; background:white; color:#f4212e; cursor:pointer; font-size:13px;">
                    清空
                </button>
            </div>
            <div style="overflow-y:auto; flex:1;" id="bookmarksList"></div>
        `;
        document.getElementById('twitterApp').appendChild(page);

        document.getElementById('closeBookmarksPage').onclick = () => page.style.display = 'none';
        document.getElementById('clearBookmarksBtn').onclick = () => this.clearBookmarks();
    }

    this.renderBookmarks();
    document.getElementById('tBookmarksPage').style.display = 'flex';
}

async renderBookmarks() {
    const data = this.store.get();
    const globalSettings = data.globalSettings || {};
    const syncedAccounts = globalSettings.syncedAccounts || [];
    const isSynced = syncedAccounts.includes(data.currentAccountId) && syncedAccounts.length > 1;

    let bookmarks = data.bookmarks || [];

    // 账号互通逻辑
    if(isSynced) {
        bookmarks = bookmarks.filter(b => {
            if(!b.accountId) return true;
            return syncedAccounts.includes(b.accountId);
        });
    } else {
        bookmarks = bookmarks.filter(b => {
            if(!b.accountId) return true;
            return b.accountId === data.currentAccountId;
        });
    }

    const container = document.getElementById('bookmarksList');
    container.innerHTML = '';

    if(bookmarks.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:40px; color:#536471;">
                <i class="far fa-bookmark" style="font-size:48px; margin-bottom:15px; display:block;"></i>
                <div style="font-weight:bold; margin-bottom:10px;">暂无书签</div>
                <div style="font-size:14px;">收藏推文以便稍后查看</div>
            </div>
        `;
        return;
    }

    // 按时间倒序
    bookmarks.sort((a, b) => b.time - a.time);

    for(const bookmark of bookmarks) {
        const tweet = data.tweets.find(t => t.id === bookmark.tweetId);
        if(tweet) {
            const div = await this.createTweetElement(tweet);
            if(div && div.innerHTML) {
                // 添加收藏时间标签
                const timeLabel = document.createElement('div');
                timeLabel.style.cssText = 'padding:8px 15px; background:#f7f9f9; font-size:12px; color:#536471;';
                timeLabel.innerHTML = `<i class="fas fa-bookmark" style="color:#1d9bf0; margin-right:5px;"></i>收藏于 ${this.timeSince(bookmark.time)}`;

                const wrapper = document.createElement('div');
                wrapper.appendChild(timeLabel);
                wrapper.appendChild(div);
                container.appendChild(wrapper);
            }
        }
    }
}

clearBookmarks() {
    if(!confirm('确定清空所有书签吗？')) return;

    this.store.update(d => {
        d.bookmarks = [];
    });

    this.renderBookmarks();
    Twitter_showToast('已清空书签', 'success');
}

    renderAccountList() {
        const list = document.getElementById('tAccountList');
        list.innerHTML = '';
        const data = this.store.get();
        
        data.accounts.forEach(acc => {
            const div = document.createElement('div');
            div.style.cssText = 'padding:10px; display:flex; align-items:center; cursor:pointer; hover:bg-gray-100;';
            if(acc.id === data.currentAccountId) div.style.background = '#f7f9f9';
            
            window.db.getImage(acc.avatar).then(url => {
            div.innerHTML = `
                <div style="width:30px; height:30px; border-radius:50%; background:url('${url || 'https://picsum.photos/30/30'}') center/cover; margin-right:10px;"></div>
                <div style="flex:1;">
                    <div style="font-weight:bold; font-size:14px;">${acc.name}</div>
                    <div style="color:#536471; font-size:12px;">${acc.handle}</div>
                </div>
                ${acc.id === data.currentAccountId ? '<i class="fas fa-check" style="color:#1d9bf0; margin-right:10px;"></i>' : ''}
                ${data.accounts.length > 1 ? `<button onclick="event.stopPropagation(); window.TwitterApp.deleteAccount('${acc.id}')" style="padding:4px 8px; border:1px solid #f4212e; border-radius:12px; background:white; color:#f4212e; cursor:pointer; font-size:11px;"><i class="fas fa-trash"></i></button>` : ''}
            `;

            });
            
            div.onclick = () => {
                this.store.update(d => d.currentAccountId = acc.id);
                this.updateHeaderAvatar();
                this.renderHome();
                this.closeDrawer();
                document.getElementById('tAccountSwitcher').style.display = 'none';
            };
            list.appendChild(div);
        });
    }

addAccount() {
    const name = prompt('Account Name:');
    const handle = prompt('Handle (@...):');
    if(name && handle) {
        const id = window.Utils.generateId('acc');
        this.store.update(d => {
            d.accounts.push({
                id, name, handle, avatar: '', bio: '', following: 0, followers: 0, verified: false
            });
            // 为新账号创建独立设置
            if(!d.accountSettings) d.accountSettings = {};
d.accountSettings[id] = {
    worldSetting: '现代社会',
    npcs: [],
    boundRoles: [],
    enabledRoles: [],
    followingList: [],
    postMemory: 0,
    memorySummary: '',
    softwareMemorySharing: true
};

            d.currentAccountId = id;
        });
        this.updateHeaderAvatar();
        this.renderHome();
        this.closeDrawer();
    }
}

deleteAccount(accountId) {
    const data = this.store.get();
    const account = data.accounts.find(a => a.id === accountId);
    if(!account) return;

    // 不能删除最后一个账号
    if(data.accounts.length <= 1) {
        Twitter_showToast('至少保留一个账号', 'error');
        return;
    }

    // 不能删除当前账号
    if(accountId === data.currentAccountId) {
        Twitter_showToast('不能删除当前使用的账号请先切换', 'error');
        return;
    }

    if(!confirm(`确定删除账号 "${account.name}" 吗？\n\n相关的推文、私信、通知等数据也会被删除。`)) return;

    this.store.update(d => {
        // 删除账号
        d.accounts = d.accounts.filter(a => a.id !== accountId);

        // 删除相关数据
        d.tweets = (d.tweets || []).filter(t => t.accountId !== accountId);
        d.dms = (d.dms || []).filter(dm => dm.accountId !== accountId);
        d.notifications = (d.notifications || []).filter(n => n.accountId !== accountId);
        d.communities = (d.communities || []).filter(c => c.accountId !== accountId);
        d.bookmarks = (d.bookmarks || []).filter(b => b.accountId !== accountId);
        d.lists = (d.lists || []).filter(l => l.accountId !== accountId);

        // 删除账号设置
        if(d.accountSettings && d.accountSettings[accountId]) {
            delete d.accountSettings[accountId];
        }

        // 从互通列表中移除
        if(d.globalSettings && d.globalSettings.syncedAccounts) {
            d.globalSettings.syncedAccounts = d.globalSettings.syncedAccounts.filter(id => id !== accountId);
        }
    });

    this.renderAccountList();
    Twitter_showToast(`账号 "${account.name}" 已删除`, 'success');
}
// 上一行代码：    Twitter_showToast(`账号 "${account.name}" 已删除`, 'success');
// 上一行代码：}

    renderAccountSyncList() {
        const list = document.getElementById('tAccountSyncList');
        if(!list) return;
        list.innerHTML = '';

        const data = this.store.get();
        const globalSettings = data.globalSettings || {};
        const syncedAccounts = globalSettings.syncedAccounts || [];

        data.accounts.forEach(async acc => {
            const div = document.createElement('div');
            div.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #f0f0f0;';

            let avatar = acc.avatar;
            if(avatar && avatar.startsWith('img_')) avatar = await window.db.getImage(avatar);
            if(!avatar) avatar = window.Utils.generateDefaultAvatar(acc.name);

            div.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px;">
                    <div style="width:24px; height:24px; border-radius:50%; background:url('${avatar}') center/cover;"></div>
                    <div style="display:flex; flex-direction:column;">
                        <span style="font-size:14px; font-weight:500;">${acc.name}</span>
                        <span style="font-size:11px; color:#999;">${acc.handle}</span>
                    </div>
                </div>
                <input type="checkbox" class="t-account-sync-checkbox" data-account-id="${acc.id}" ${syncedAccounts.includes(acc.id) ? 'checked' : ''} style="cursor:pointer;">
            `;
            list.appendChild(div);
        });

        if(data.accounts.length === 0) {
            list.innerHTML = '<div style="text-align:center; color:#999; padding:10px; font-size:12px;">暂无可用账号</div>';
        }
    }

// 下一行代码：renderNpcList() {
// 下一行代码：    const list = document.getElementById('tNpcList');

renderNpcList() {
    const list = document.getElementById('tNpcList');
    if(!list) return;
    list.innerHTML = '';

    // 使用当前账号设置
    const settings = this.getCurrentSettings();
    const npcs = settings.npcs || [];

    npcs.forEach(npc => {
        const div = document.createElement('div');
        div.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #f0f0f0;';
        div.innerHTML = `
            <span>${npc.name} (${npc.handle})</span>
            <button onclick="window.TwitterApp.deleteNpc('${npc.id}')" style="background:#f4212e; color:white; border:none; border-radius:4px; padding:4px 8px; cursor:pointer;">删除</button>
        `;
        list.appendChild(div);
    });

    if(npcs.length === 0) {
        list.innerHTML = '<div style="color:#999; font-size:13px;">暂无NPC</div>';
    }
}

deleteNpc(id) {
    this.updateCurrentSettings(s => {
        s.npcs = (s.npcs || []).filter(n => n.id !== id);
    });
    this.renderNpcList();
}

createNPC() {
    // 移除旧页面如果存在
    const existing = document.getElementById('tNpcCreatePage');
    if(existing) existing.remove();

    const page = document.createElement('div');
    page.id = 'tNpcCreatePage';
    page.className = 'sub-page';
    page.style.cssText = 'display:flex; z-index:90;';

    // 默认头像
    this.tempNpcAvatar = '';

    page.innerHTML = `
        <div class="sub-header" style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
            <button class="back-btn" id="closeNpcCreate"><i class="fas fa-arrow-left"></i></button>
            <span class="sub-title">创建 NPC</span>
            <button id="saveNpcBtn" style="background:#0f1419; color:white; border:none; border-radius:20px; padding:6px 16px; font-weight:bold; cursor:pointer;">保存</button>
        </div>
        <div style="padding:20px; flex:1; overflow-y:auto;">
            <div style="display:flex; justify-content:center; margin-bottom:30px;">
                <div id="npcAvatarPreview" style="width:100px; height:100px; border-radius:50%; background:#eff3f4; display:flex; justify-content:center; align-items:center; cursor:pointer; background-size:cover; background-position:center; position:relative;">
                    <i class="fas fa-camera" style="font-size:24px; color:#536471;"></i>
                </div>
            </div>

            <div class="form-group">
                <label style="font-size:13px; font-weight:bold; color:#536471; display:block; margin-bottom:5px;">名字</label>
                <input id="npcNameInput" placeholder="例如：特朗普" style="width:100%; padding:12px; border:1px solid #cfd9de; border-radius:8px; font-size:16px;">
            </div>

            <div class="form-group" style="margin-top:20px;">
                <label style="font-size:13px; font-weight:bold; color:#536471; display:block; margin-bottom:5px;">Handle (ID)</label>
                <div style="position:relative;">
                    <span style="position:absolute; left:12px; top:12px; color:#536471;">@</span>
                    <input id="npcHandleInput" placeholder="realDonaldTrump" style="width:100%; padding:12px 12px 12px 28px; border:1px solid #cfd9de; border-radius:8px; font-size:16px;">
                </div>
            </div>

            <div class="form-group" style="margin-top:20px;">
                <label style="font-size:13px; font-weight:bold; color:#536471; display:block; margin-bottom:5px;">人设 / Bio</label>
                <textarea id="npcPersonaInput" placeholder="描述这个NPC的性格、身份、背景。AI将根据此生成内容。" style="width:100%; padding:12px; border:1px solid #cfd9de; border-radius:8px; font-size:16px; min-height:100px; resize:none;"></textarea>
                <button id="aiGenBioBtn" style="margin-top:8px; display:inline-flex; align-items:center; gap:5px; padding:6px 12px; border:1px solid #1d9bf0; border-radius:16px; background:white; color:#1d9bf0; font-size:13px; cursor:pointer;">
                    <i class="fas fa-magic"></i> AI 润色简介
                </button>
            </div>
        </div>
    `;

    document.getElementById('twitterApp').appendChild(page);

    // 绑定事件
    document.getElementById('closeNpcCreate').onclick = () => page.remove();

    // 头像上传
    document.getElementById('npcAvatarPreview').onclick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = async (e) => {
            if(e.target.files[0]) {
                const reader = new FileReader();
                reader.onload = async (ev) => {
                    const base64 = ev.target.result;
                    this.tempNpcAvatar = await window.db.saveImage(base64);
                    const preview = document.getElementById('npcAvatarPreview');
                    preview.style.backgroundImage = `url('${base64}')`;
                    preview.innerHTML = '';
                };
                reader.readAsDataURL(e.target.files[0]);
            }
        };
        input.click();
    };

    // AI 生成简介
    document.getElementById('aiGenBioBtn').onclick = async () => {
        const persona = document.getElementById('npcPersonaInput').value;
        const name = document.getElementById('npcNameInput').value;
        if(!persona && !name) return Twitter_showToast('请先填写名字或人设关键词', 'info');

        const btn = document.getElementById('aiGenBioBtn');
        Twitter_setButtonLoading(btn, true);

        const apiConfig = window.API.getConfig();
        if(apiConfig.chatApiKey) {
            try {
                const prompt = `根据名字"${name}"和人设关键字"${persona}"，生成一段简短、有趣的Twitter个人简介(Bio)，100字以内。直接返回内容。`;
                const bio = await window.API.callAI(prompt, apiConfig);
                document.getElementById('npcPersonaInput').value = bio.replace(/^["']|["']$/g, '');
            } catch(e) {
                Twitter_showToast('生成失败', 'error');
            }
        } else {
             Twitter_showToast('未配置API Key', 'error');
        }
        Twitter_setButtonLoading(btn, false, '<i class="fas fa-magic"></i> AI 润色简介');
    };

    // 保存按钮
    document.getElementById('saveNpcBtn').onclick = () => {
        const name = document.getElementById('npcNameInput').value.trim();
        let handle = document.getElementById('npcHandleInput').value.trim();
        const persona = document.getElementById('npcPersonaInput').value.trim();

        if(!name || !handle) {
            return Twitter_showToast('名字和Handle必填', 'error');
        }

        if(!handle.startsWith('@')) handle = '@' + handle;

        // 检查Handle是否冲突
        const reserved = this.getReservedHandles();
        if(reserved.has(handle.toLowerCase())) {
             return Twitter_showToast('该Handle已被占用', 'error');
        }

        const npc = {
            id: window.Utils.generateId('npc'),
            name: name,
            handle: handle,
            persona: persona,
            bio: persona, // 初始bio设为persona
            avatar: this.tempNpcAvatar || window.Utils.generateDefaultAvatar(name),
            followers: Math.floor(Math.random() * 5000) + 100,
            following: Math.floor(Math.random() * 200) + 10
        };

        this.updateCurrentSettings(s => {
            if(!s.npcs) s.npcs = [];
            s.npcs.push(npc);
        });

        // 保存到 profileInfos 以便立即生效
        this.store.update(d => {
            if(!d.profileInfos) d.profileInfos = {};
            d.profileInfos[handle] = {
                name: npc.name,
                bio: npc.bio,
                avatar: npc.avatar,
                followers: npc.followers,
                following: npc.following,
                generatedAt: Date.now()
            };
        });

        this.renderNpcList();
        page.remove();
        Twitter_showToast(`NPC ${name} 创建成功`, 'success');
    };
}


/*
   📍 位置：在 class TwitterApp 的 renderBindList 和 bindRole 方法
   🛠️ 操作：完全替换原有的这两个方法
   💡 作用：修复推特的绑定与开启角色列表中以及弹出点选面板时角色头像无法加载和不显示的问题。添加了完整的头像框和数据库图片拉取逻辑。
*/

    async renderBindList() {
        const bindList = document.getElementById('tBindList');
        const enableList = document.getElementById('tEnableList');
        if(!bindList || !enableList) return;

        bindList.innerHTML = '<div style="color:#999; font-size:13px;"><i class="fas fa-spinner fa-spin"></i> 加载中...</div>';
        enableList.innerHTML = '<div style="color:#999; font-size:13px;"><i class="fas fa-spinner fa-spin"></i> 加载中...</div>';

        // 使用当前账号设置并安全获取QQ数据
        const settings = this.getCurrentSettings();
        const qqData = await this.safeGetQQData();

        bindList.innerHTML = '';
        enableList.innerHTML = '';

        // 渲染绑定的角色列表
        for(const b of (settings.boundRoles || [])) {
            const friend = (qqData.friends || []).find(f => f.id === b.qqId);
            const name = friend ? friend.name : 'Unknown';
            let avatarUrl = friend ? friend.avatar : '';
            if (avatarUrl && avatarUrl.startsWith('img_')) {
                avatarUrl = await window.db.getImage(avatarUrl);
            }
            if(!avatarUrl) avatarUrl = window.Utils.generateDefaultAvatar(name);

            const div = document.createElement('div');
            div.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #f0f0f0;';
            div.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px;">
                    <div style="width:36px; height:36px; border-radius:50%; background:url('${avatarUrl}') center/cover; flex-shrink:0;"></div>
                    <span style="font-weight:bold; color:#333; font-size:14px;">${name}</span>
                    <i class="fas fa-exchange-alt" style="color:#ccc; font-size:12px;"></i>
                    <span style="color:#1d9bf0; font-weight:bold; font-size:14px;">${b.twitterHandle}</span>
                </div>
                <button onclick="window.TwitterApp.deleteRole('bound', '${b.qqId}')" style="background:#f4212e; color:white; border:none; border-radius:12px; padding:5px 12px; cursor:pointer; font-size:12px; font-weight:bold; box-shadow:0 2px 6px rgba(244, 33, 46, 0.2);">移除</button>
            `;
            bindList.appendChild(div);
        }

        // 渲染开启的角色列表
        for(const b of (settings.enabledRoles || [])) {
            const friend = (qqData.friends || []).find(f => f.id === b.qqId);
            const name = friend ? friend.name : 'Unknown';
            let avatarUrl = friend ? friend.avatar : '';
            if (avatarUrl && avatarUrl.startsWith('img_')) {
                avatarUrl = await window.db.getImage(avatarUrl);
            }
            if(!avatarUrl) avatarUrl = window.Utils.generateDefaultAvatar(name);

            const div = document.createElement('div');
            div.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #f0f0f0;';
            div.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px;">
                    <div style="width:36px; height:36px; border-radius:50%; background:url('${avatarUrl}') center/cover; flex-shrink:0;"></div>
                    <span style="font-weight:bold; color:#333; font-size:14px;">${name}</span>
                    <i class="fas fa-exchange-alt" style="color:#ccc; font-size:12px;"></i>
                    <span style="color:#00ba7c; font-weight:bold; font-size:14px;">${b.twitterHandle}</span>
                </div>
                <button onclick="window.TwitterApp.deleteRole('enabled', '${b.qqId}')" style="background:#f4212e; color:white; border:none; border-radius:12px; padding:5px 12px; cursor:pointer; font-size:12px; font-weight:bold; box-shadow:0 2px 6px rgba(244, 33, 46, 0.2);">移除</button>
            `;
            enableList.appendChild(div);
        }

        if((settings.boundRoles || []).length === 0) {
            bindList.innerHTML = '<div style="color:#999; font-size:13px; text-align:center; padding:15px 0;">暂无绑定记忆互通角色</div>';
        }
        if((settings.enabledRoles || []).length === 0) {
            enableList.innerHTML = '<div style="color:#999; font-size:13px; text-align:center; padding:15px 0;">暂无开启记忆隔离角色</div>';
        }
    }

    async bindRole(type) {
        Twitter_showToast('正在拉取QQ通讯录数据...', 'info', 1000);
        const qqData = await this.safeGetQQData();

        if(!qqData.friends || qqData.friends.length === 0) {
            Twitter_showToast('没有 QQ 好友可绑定哦', 'error');
            return;
        }

        const settings = this.getCurrentSettings();

        // 🔴 智能排重：绑过的角色不应该出现在另一个类型的列表里防止逻辑互斥
        const boundIds = (settings.boundRoles || []).map(b => b.qqId);
        const enabledIds = (settings.enabledRoles || []).map(b => b.qqId);
        const allExistingIds = [...boundIds, ...enabledIds];

        const available = qqData.friends.filter(f => !allExistingIds.includes(f.id));

        if(available.length === 0) {
            Twitter_showToast('你的所有 QQ 角色都已绑定过啦', 'info');
            return;
        }

        // 🔴 预防性清除旧虫茧：如果在不同地方被频繁调用先诛灭已存在的面板防死锁
        const oldModal = document.getElementById('tBindRoleMaskModal');
        if(oldModal) oldModal.remove();

        const isBound = type === 'bound';

        // 创造最纯净的私有化局部作用域节点 ID
        const listContainerId = `uid_bindList_${Date.now()}`;
        const closeBtnId = `uid_close_${Date.now()}`;

        // 创建选择弹窗
        const modal = document.createElement('div');
        modal.id = 'tBindRoleMaskModal';
        modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:var(--tw-modal-bg);z-index:9000;display:flex;justify-content:center;align-items:center;animation:fadeIn 0.2s;';

        const card = document.createElement('div');
        card.style.cssText = 'background:var(--tw-bg);width:85%;max-width:380px;border-radius:24px;max-height:80%;overflow:hidden;display:flex;flex-direction:column;box-shadow: 0 10px 40px rgba(0,0,0,0.2);';

        card.innerHTML = `
            <div style="padding:20px;border-bottom:1px solid var(--tw-border);display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:900;font-size:18px;">${isBound ? '🔗 绑定记忆互通角色' : '🔒 开启记忆隔离角色'}</span>
                <div id="${closeBtnId}" style="width:30px;height:30px;background:#f5f5f5;border-radius:50%;display:flex;justify-content:center;align-items:center;cursor:pointer;color:#333;">
                    <i class="fas fa-times"></i>
                </div>
            </div>
            <div style="padding:15px;background:${isBound ? '#e8f5fd' : '#f6ffed'};font-size:12px;color:${isBound ? '#1d9bf0' : '#52c41a'};line-height:1.5;">
                <i class="fas fa-info-circle"></i>
                ${isBound ?
                    '推特会读取该角色的 QQ 性格并生成匹配的推文。这人认识你！还会跟你产生互动。' :
                    '角色将完全不知道你和之前在 QQ 上的关系！对你只当是路过的普通网友。'
                }
                <br>请在下表选定要挂载的角色。
            </div>
            <div style="padding:10px 15px;overflow-y:auto;flex:1;" id="${listContainerId}"></div>
        `;

        modal.appendChild(card);
        document.body.appendChild(modal);

        // 按钮闭环必须用 querySelector 防止其它地方撞了
        modal.querySelector(`#${closeBtnId}`).onclick = () => {
            modal.style.animation = 'fadeOut 0.2s';
            setTimeout(() => modal.remove(), 180);
        };

        const listDiv = modal.querySelector(`#${listContainerId}`);

        for(const friend of available) {
            const item = document.createElement('div');
            item.style.cssText = 'padding:15px;cursor:pointer;border-bottom:1px solid var(--tw-border);display:flex;align-items:center;transition:background 0.2s;border-radius:12px;margin-bottom:5px;';

            // 加入一个鼠标悬停反馈
            item.onmouseover = () => item.style.background = '#f7f9f9';
            item.onmouseout = () => item.style.background = '';

            let avatarUrl = friend.avatar || '';
            if (avatarUrl && avatarUrl.startsWith('img_')) {
                avatarUrl = await window.db.getImage(avatarUrl);
            }
            if(!avatarUrl) avatarUrl = window.Utils.generateDefaultAvatar(friend.name);

            item.innerHTML = `
                <div style="width:40px;height:40px;border-radius:50%;background:url('${avatarUrl}') center/cover;margin-right:12px;flex-shrink:0;box-shadow:0 2px 4px rgba(0,0,0,0.1);"></div>
                <div style="flex:1;min-width:0;">
                    <div style="font-weight:bold;font-size:15px;color:#333;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${friend.name}</div>
                    <div style="font-size:12px;color:var(--tw-text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:160px;">${friend.persona || '普通朋友'}</div>
                </div>
                <div style="padding:6px 12px;background:#0f1419;color:white;font-size:12px;font-weight:bold;border-radius:20px;">选择</div>
            `;

            item.onclick = async () => {
                // 自动给一个预设名防呆
                const pinyinName = friend.name.toLowerCase().replace(/[^a-z0-9]/g, '') || `user_${Math.floor(Math.random() * 9999)}`;

                const handle = prompt(`请输入 "${friend.name}" 的 Twitter @账号名字：\n\n注意：如果角色已经在聊天中告诉了你它的推特号(Handle)请直接填入以对齐身份或者现在随便取一个！`, `@${pinyinName}`);

                if(handle) {
                    let finalHandle = handle.trim();
                    if(!finalHandle.startsWith('@')) finalHandle = '@' + finalHandle;

                    this.updateCurrentSettings(s => {
                        const arr = type === 'bound' ?
                            (s.boundRoles || (s.boundRoles = [])) :
                            (s.enabledRoles || (s.enabledRoles = []));

                        arr.push({ qqId: friend.id, twitterHandle: finalHandle });
                    });

                    // 立即清除该 Handle 的旧推特主页缓存强制它下次渲染时更新出新鲜的 AI 内容
                    this.store.update(d => {
                        if(d.profileInfos && d.profileInfos[finalHandle]) {
                            delete d.profileInfos[finalHandle];
                        }
                    });

                    modal.remove();
                    this.renderBindList(); // 强制刷新设置页列表

                    Twitter_showToast(`✅ 已绑定 ${friend.name} ➡️ ${finalHandle}`, 'success');
                }
            };
            listDiv.appendChild(item);
        }
    }


// [下一行]     deleteRole(type, qqId) {
// ========== 替换结束 ==========







deleteRole(type, qqId) {
    this.updateCurrentSettings(s => {
        if(type === 'bound') {
            s.boundRoles = (s.boundRoles || []).filter(b => b.qqId !== qqId);
        } else {
            s.enabledRoles = (s.enabledRoles || []).filter(b => b.qqId !== qqId);
        }
    });
    this.renderBindList();
}


    async renderProfile(target) {
        const detail = document.getElementById('tTweetDetail');
        const content = document.getElementById('tDetailContent');
        content.innerHTML = '<div style="text-align:center; padding:40px;"><i class="fas fa-spinner fa-spin" style="font-size:24px; color:#1d9bf0;"></i><div style="margin-top:15px; color:#536471;">加载中...</div></div>';
        detail.style.display = 'flex';

        const data = this.store.get();
        let profileData = {};
        let isMe = false;

        if(target === 'me') {
            isMe = true;
            profileData = {...data.accounts.find(a => a.id === data.currentAccountId)};
        } else {
            profileData = {...target};
            // 读取已保存的profile信息
            const savedInfo = (data.profileInfos || {})[profileData.handle];
            if(savedInfo) {
                profileData.bio = profileData.bio || savedInfo.bio;
                profileData.followers = savedInfo.followers;
                profileData.following = savedInfo.following;
            }
        }

        // 如果是AI用户且没有生成过数据先生成
        if(!isMe) {
            const profileInfo = (data.profileInfos || {})[profileData.handle];
            const hasGenerated = profileInfo && profileInfo.generatedAt;

            // 只有从未生成过才自动生成（已生成过的可通过"重新生成主页"按钮手动触发）
            if(!hasGenerated) {


                content.innerHTML = `
                    <div style="text-align:center; padding:40px;">
                        <i class="fas fa-spinner fa-spin" style="font-size:24px; color:#1d9bf0;"></i>
                        <div style="margin-top:15px; color:#536471;">正在生成 ${profileData.name} 的主页...</div>
                        <div style="margin-top:5px; color:#999; font-size:12px;">首次访问需要生成数据请稍候</div>
                    </div>
                `;

                const result = await this.generateProfileTweets(profileData);
                if(result && result.profile) {
                    profileData.bio = result.profile.bio || profileData.bio;
                    profileData.followers = result.profile.followers || profileData.followers;
                    profileData.following = result.profile.following || profileData.following;
                }

                // 重新读取数据
                const updatedData = this.store.get();
                const savedInfo2 = (updatedData.profileInfos || {})[profileData.handle];
                if(savedInfo2) {
                    profileData.bio = savedInfo2.bio || profileData.bio;
                    profileData.followers = savedInfo2.followers || profileData.followers;
                    profileData.following = savedInfo2.following || profileData.following;
                }
            }
        }

        // 开始渲染主页
        content.innerHTML = '';

        let avatar = profileData.avatar;
        if(avatar && avatar.startsWith('img_')) avatar = await window.db.getImage(avatar);
        else if(!avatar) avatar = window.Utils.generateDefaultAvatar(profileData.name);

        let banner = profileData.banner;
        if(banner && banner.startsWith('img_')) banner = await window.db.getImage(banner);

        const followerCount = this.getFollowerCount(profileData.handle);
        const followingCount = isMe ? (profileData.following || 0) : (profileData.following || this.getFollowingCount(profileData.handle));

        const header = document.createElement('div');
        header.innerHTML = `
            <div style="height:150px; background:${banner ? `url('${banner}') center/cover` : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'};"></div>
            <div style="padding:15px; position:relative;">
                <div style="width:80px; height:80px; border-radius:50%; background:url('${avatar}') center/cover; border:4px solid #fff; position:absolute; top:-40px;"></div>
                <div style="margin-top:45px; font-weight:bold; font-size:20px;">${profileData.name}</div>
                <div style="color:#536471;">${profileData.handle}</div>
                <div style="margin-top:10px;">${profileData.bio || ''}</div>
                <div style="margin-top:10px; display:flex; gap:15px; color:#536471; font-size:14px;">
                    <span class="t-profile-following" style="cursor:pointer;" onclick="window.TwitterApp.openFollowingList('${isMe ? 'me' : profileData.handle}')"><b>${followingCount}</b> Following</span>
                    <span class="t-profile-followers" style="cursor:pointer;" onclick="window.TwitterApp.openFollowersList('${isMe ? 'me' : profileData.handle}')"><b id="profileFollowerCount">${followerCount}</b> Followers</span>
                </div>

                ${isMe ? `
                    <div style="margin-top:10px; display:flex; gap:10px;">
                        <button id="editProfileBtn" style="padding:8px 16px; border-radius:20px; border:1px solid #cfd9de; background:white; font-weight:bold; cursor:pointer;">编辑个人资料</button>
                        <button id="shareToQQBtn" style="padding:8px 16px; border-radius:20px; border:1px solid #cfd9de; background:white; color:#12b7f5; font-weight:bold; cursor:pointer;"><i class="fab fa-qq"></i> 分享到QQ</button>
                    </div>` : `
                    <div style="margin-top:10px; display:flex; gap:10px;">
                        <button class="followProfileBtn" style="padding:8px 16px; border-radius:20px; background:#0f1419; color:white; border:none; font-weight:bold; cursor:pointer;">关注</button>
                        <button class="dmProfileBtn" style="padding:8px 16px; border-radius:20px; border:1px solid #cfd9de; background:white; font-weight:bold; cursor:pointer;">私信</button>
                               <button class="editCharBtn" style="padding:8px 16px; border-radius:20px; border:1px solid #cfd9de; background:white; font-weight:bold; cursor:pointer;">编辑</button>
                        <button class="shareProfileBtn" style="padding:8px 16px; border-radius:20px; border:1px solid #cfd9de; background:white; color:#12b7f5; font-weight:bold; cursor:pointer;"><i class="fab fa-qq"></i></button>
                    </div>
                `}
            </div>
            <div style="border-bottom:1px solid #eff3f4; display:flex; font-weight:bold;">
                <div class="t-profile-tab active" data-tab="tweets" style="flex:1; text-align:center; padding:15px; border-bottom:3px solid #1d9bf0; cursor:pointer;">推文</div>
                <div class="t-profile-tab" data-tab="replies" style="flex:1; text-align:center; padding:15px; color:#536471; cursor:pointer;">回复</div>
                <div class="t-profile-tab" data-tab="likes" style="flex:1; text-align:center; padding:15px; color:#536471; cursor:pointer;">点赞</div>
            </div>
            <div id="tProfileContent"></div>
        `;
        content.appendChild(header);

        // ====== Tab渲染函数 ======
        const renderTab = async (tab) => {
            const container = document.getElementById('tProfileContent');
            container.innerHTML = '';
            const latestData = this.store.get();

            if(tab === 'tweets') {
                let tweets = [];
                if(isMe) {
                    // 只显示用户自己发的推文（非AI生成的）和用户的转发/引用
                    tweets = latestData.tweets.filter(t => {
                        if(t.accountId !== latestData.currentAccountId) return false;
                        if(t.isAI) return false;
                        return true;
                    });
                } else {
                    // 只显示该AI角色发的推文（通过aiHandle匹配）
                    tweets = latestData.tweets.filter(t => t.isAI && t.aiHandle === profileData.handle);
                }

                tweets.sort((a, b) => b.time - a.time);

                if(tweets.length === 0) {
                    container.innerHTML = '<div style="text-align:center;padding:40px;color:#536471;"><i class="far fa-file-alt" style="font-size:48px;margin-bottom:15px;display:block;"></i>暂无推文</div>';
                } else {
                    for(const t of tweets) {
                        const div = await this.createTweetElement(t);
                        if(div && div.innerHTML) container.appendChild(div);
                    }
                }

            } else if(tab === 'replies') {
                if(isMe) {
                    // 用户自己的回复 - 按账号过滤
                    const globalSettings = latestData.globalSettings || {};
                    const syncedAccounts = globalSettings.syncedAccounts || [];
                    const isSyncedReplies = syncedAccounts.includes(latestData.currentAccountId) && syncedAccounts.length > 1;

                    let userReplies = latestData.userReplies || [];
                    if(isSyncedReplies) {
                        userReplies = userReplies.filter(r => !r.accountId || syncedAccounts.includes(r.accountId));
                    } else {
                        userReplies = userReplies.filter(r => !r.accountId || r.accountId === latestData.currentAccountId);
                    }

                    if(userReplies.length === 0) {

                        container.innerHTML = '<div style="text-align:center;padding:40px;color:#536471;"><i class="far fa-comment" style="font-size:48px;margin-bottom:15px;display:block;"></i>暂无回复</div>';
                        return;
                    }
                    const sortedReplies = [...userReplies].sort((a, b) => b.time - a.time);
                    for(const reply of sortedReplies) {
                        const replyDiv = document.createElement('div');
                        replyDiv.style.cssText = 'border-bottom:1px solid #eff3f4; padding:15px;';
                        const acc = latestData.accounts.find(a => a.id === latestData.currentAccountId);
                        let userAvatar = acc.avatar;
                        if(userAvatar && userAvatar.startsWith('img_')) userAvatar = await window.db.getImage(userAvatar);
                        else if(!userAvatar) userAvatar = window.Utils.generateDefaultAvatar(acc.name);
                        let originalAvatar = reply.originalTweet.authorAvatar;
                        if(originalAvatar && originalAvatar.startsWith('img_')) originalAvatar = await window.db.getImage(originalAvatar);
                        else if(!originalAvatar) originalAvatar = window.Utils.generateDefaultAvatar(reply.originalTweet.authorName);

                        replyDiv.innerHTML = `
                            <div style="color:#536471; font-size:13px; margin-bottom:10px;">
                                <i class="fas fa-reply" style="margin-right:5px;"></i>回复了 <span style="color:#1d9bf0;">${reply.originalTweet.authorHandle}</span>
                            </div>
                            <div style="display:flex; gap:12px;">
                                <div style="width:40px; height:40px; border-radius:50%; background:url('${userAvatar}') center/cover; flex-shrink:0;"></div>
                                <div style="flex:1;">
                                    <div style="display:flex; align-items:center; gap:5px;">
                                        <span style="font-weight:bold;">${acc.name}</span>
                                        <span style="color:#536471;">${acc.handle}</span>
                                        <span style="color:#536471;">· ${this.timeSince(reply.time)}</span>
                                    </div>
                                    <div style="margin-top:5px;">${reply.text}</div>
                                </div>
                            </div>
                            <div style="margin-left:52px; margin-top:10px; padding:12px; border:1px solid #eff3f4; border-radius:12px; cursor:pointer;" onclick="window.TwitterApp.openTweetById('${reply.tweetId}')">
                                <div style="display:flex; align-items:center; gap:8px; margin-bottom:5px;">
                                    <div style="width:20px; height:20px; border-radius:50%; background:url('${originalAvatar}') center/cover;"></div>
                                    <span style="font-weight:bold; font-size:13px;">${reply.originalTweet.authorName}</span>
                                    <span style="color:#536471; font-size:13px;">${reply.originalTweet.authorHandle}</span>
                                </div>
                                <div style="font-size:14px; color:#536471;">${(reply.originalTweet.text || '').substring(0, 100)}${reply.originalTweet.text && reply.originalTweet.text.length > 100 ? '...' : ''}</div>
                            </div>
                        `;
                        container.appendChild(replyDiv);
                    }
                } else {
                    // AI角色的回复 - 从store读取已保存的数据
                    const profileReplies = (latestData.profileReplies || []).filter(r => r.profileHandle === profileData.handle);
                    profileReplies.sort((a, b) => b.time - a.time);

                    if(profileReplies.length === 0) {
                        container.innerHTML = '<div style="text-align:center;padding:40px;color:#536471;"><i class="far fa-comment" style="font-size:48px;margin-bottom:15px;display:block;"></i>暂无回复</div>';
                        return;
                    }

                    for(const reply of profileReplies) {
                        const replyDiv = document.createElement('div');
                        replyDiv.style.cssText = 'border-bottom:1px solid #eff3f4; padding:15px; cursor:pointer;';

                        replyDiv.innerHTML = `
                            <div style="color:#536471; font-size:13px; margin-bottom:10px;">
                                <i class="fas fa-reply" style="margin-right:5px;"></i>回复了 <span style="color:#1d9bf0;">${reply.originalTweet.authorHandle}</span>
                            </div>
                            <div style="display:flex; gap:12px;">
                                <div style="width:40px; height:40px; border-radius:50%; background:url('${avatar}') center/cover; flex-shrink:0;"></div>
                                <div style="flex:1;">
                                    <div style="display:flex; align-items:center; gap:5px;">
                                        <span style="font-weight:bold;">${profileData.name}</span>
                                        <span style="color:#536471;">${profileData.handle}</span>
                                        <span style="color:#536471;">· ${this.timeSince(reply.time)}</span>
                                    </div>
                                    <div style="margin-top:5px;">${reply.replyText}</div>
                                    ${reply.replyComments && reply.replyComments.length > 0 ? `
                                        <div style="display:flex; gap:15px; margin-top:8px; font-size:13px; color:#536471;">
                                            <span><i class="far fa-comment"></i> ${reply.replyComments.length}</span>
                                            <span><i class="far fa-heart"></i> ${Math.floor(Math.random() * 100)}</span>
                                        </div>
                                    ` : ''}
                                </div>
                            </div>
                            <div style="margin-left:52px; margin-top:10px; padding:12px; border:1px solid #eff3f4; border-radius:12px;">
                                <div style="display:flex; align-items:center; gap:8px; margin-bottom:5px;">
                                    <div style="width:20px; height:20px; border-radius:50%; background:url('${reply.originalTweet.authorAvatar}') center/cover;"></div>
                                    <span style="font-weight:bold; font-size:13px;">${reply.originalTweet.authorName}</span>
                                    <span style="color:#536471; font-size:13px;">${reply.originalTweet.authorHandle}</span>
                                </div>
                                <div style="font-size:14px; color:#536471;">${(reply.originalTweet.text || '').substring(0, 100)}</div>
                            </div>
                        `;

                        // 点击回复 → 打开详情：显示原推文 + 该角色的回复 + 回复的评论
                        replyDiv.onclick = () => this.openProfileReplyDetail(reply, profileData, avatar);

                        container.appendChild(replyDiv);
                    }
                }

            } else if(tab === 'likes') {
                if(isMe) {
                    // 用户自己的点赞 - 按账号过滤
                    const globalSettingsLikes = latestData.globalSettings || {};
                    const syncedAccountsLikes = globalSettingsLikes.syncedAccounts || [];
                    const isSyncedLikes = syncedAccountsLikes.includes(latestData.currentAccountId) && syncedAccountsLikes.length > 1;

                    let userLikes = latestData.userLikes || [];
                    if(isSyncedLikes) {
                        userLikes = userLikes.filter(l => !l.accountId || syncedAccountsLikes.includes(l.accountId));
                    } else {
                        userLikes = userLikes.filter(l => !l.accountId || l.accountId === latestData.currentAccountId);
                    }

                    if(userLikes.length === 0) {

                        container.innerHTML = '<div style="text-align:center;padding:40px;color:#536471;"><i class="far fa-heart" style="font-size:48px;margin-bottom:15px;display:block;"></i>暂无点赞</div>';
                        return;
                    }
                    const sortedLikes = [...userLikes].sort((a, b) => b.time - a.time);
                    for(const like of sortedLikes) {
                        const tweet = latestData.tweets.find(t => t.id === like.tweetId);
                        if(tweet) {
                            const div = await this.createTweetElement(tweet);
                            if(div && div.innerHTML) {
                                const timeLabel = document.createElement('div');
                                timeLabel.style.cssText = 'padding:5px 15px; font-size:12px; color:#536471; background:#f7f9f9;';
                                timeLabel.innerHTML = `<i class="fas fa-heart" style="color:#f91880; margin-right:5px;"></i>点赞于 ${this.timeSince(like.time)}`;
                                container.appendChild(timeLabel);
                                container.appendChild(div);
                            }
                        }
                    }
                } else {
                    // AI角色的点赞 - 从store读取已保存的数据
                    const profileLiked = (latestData.profileLiked || []).filter(l => l.profileHandle === profileData.handle);
                    profileLiked.sort((a, b) => b.time - a.time);

                    if(profileLiked.length === 0) {
                        container.innerHTML = '<div style="text-align:center;padding:40px;color:#536471;"><i class="far fa-heart" style="font-size:48px;margin-bottom:15px;display:block;"></i>暂无点赞</div>';
                        return;
                    }

                    for(const liked of profileLiked) {
                        const t = liked.tweet;
                        const tAvatar = t.authorAvatar || window.Utils.generateDefaultAvatar(t.authorName);

                        const div = document.createElement('div');
                        div.style.cssText = 'border-bottom:1px solid #eff3f4; cursor:pointer;';

                        div.innerHTML = `
                            <div style="padding:5px 15px; font-size:12px; color:#536471; background:#f7f9f9;">
                                <i class="fas fa-heart" style="color:#f91880; margin-right:5px;"></i>${profileData.name} 点赞了
                            </div>
                            <div style="display:flex; padding:15px; gap:12px;">
                                <div style="width:40px; height:40px; border-radius:50%; background:url('${tAvatar}') center/cover; flex-shrink:0;"></div>
                                <div style="flex:1;">
                                    <div style="display:flex; align-items:center; gap:5px;">
                                        <span style="font-weight:bold;">${t.authorName}</span>
                                        <span style="color:#536471;">${t.authorHandle}</span>
                                        <span style="color:#536471;">· ${this.timeSince(t.time)}</span>
                                    </div>
                                    <div style="margin-top:5px;">${t.text}</div>
                                    <div style="display:flex; gap:20px; margin-top:10px; font-size:13px; color:#536471;">
                                        <span><i class="far fa-comment"></i> ${(t.comments || []).length}</span>
                                        <span><i class="fas fa-retweet"></i> ${t.retweets || 0}</span>
                                        <span><i class="fas fa-heart" style="color:#f91880;"></i> ${t.likes || 0}</span>
                                        <span><i class="far fa-eye"></i> ${t.views || 0}</span>
                                    </div>
                                </div>
                            </div>
                        `;

                        // 点击 → 打开点赞的推文详情
                        div.onclick = () => this.openProfileLikedDetail(liked, profileData);

                        container.appendChild(div);
                    }
                }
            }
        };

        // Tab切换事件
        header.querySelectorAll('.t-profile-tab').forEach(tab => {
            tab.onclick = () => {
                header.querySelectorAll('.t-profile-tab').forEach(t => {
                    t.classList.remove('active');
                    t.style.borderBottom = 'none';
                    t.style.color = '#536471';
                });
                tab.classList.add('active');
                tab.style.borderBottom = '3px solid #1d9bf0';
                tab.style.color = '#000';
                renderTab(tab.dataset.tab);
            };
        });

        // 编辑个人资料按钮 + 分享到QQ按钮
        if(isMe) {
            const editBtn = document.getElementById('editProfileBtn');
            if(editBtn) editBtn.onclick = () => this.openEditProfile();

            const shareToQQBtn = document.getElementById('shareToQQBtn');
            if(shareToQQBtn) {
/*
   📍 位置：renderProfile -> shareToQQBtn.onclick
   🛠️ 操作：替换按钮点击后的逻辑块
*/
shareToQQBtn.onclick = async (e) => {
    e.stopPropagation();
    // 1. 获取最新 QQ 数据（含 IndexedDB 内容）
    const qqData = await window.getLatestQQData();

    if(!qqData.friends || qqData.friends.length === 0) {
        return Twitter_showToast('QQ 中暂无好友', 'error');
    }

    const names = qqData.friends.map((f, i) => `${i + 1}. ${f.name}`).join('\n');
    const choice = prompt(`分享我的主页给谁？\n请输入序号：\n${names}`);
    const idx = parseInt(choice) - 1;

    if(idx >= 0 && idx < qqData.friends.length) {
        const friend = qqData.friends[idx];
        if(!qqData.messages) qqData.messages = {};
        if(!qqData.messages[friend.id]) qqData.messages[friend.id] = [];

        // 2. 插入新消息
        qqData.messages[friend.id].push({
            id: Date.now(),
            senderId: 'user',
            senderName: '我',
            content: `分享名片: ${profileData.name}`,
            type: 'system_card',
            subType: 'twitter',
            data: {
                name: profileData.name,
                handle: profileData.handle,
                avatar: avatar,
                bio: profileData.bio || '暂无简介'
            },
            timestamp: Date.now(),
            status: 'normal'
        });

        // 3. 核心修复：通过保镖函数安全保存触发存储提升
        await window.saveLatestQQData(qqData);
        Twitter_showToast(`已将名片发送给 ${friend.name}`, 'success');
    }
};

            }
        }


        // 关注/私信/分享按钮
        if(!isMe) {
            const followBtn = content.querySelector('.followProfileBtn');
            const dmBtn = content.querySelector('.dmProfileBtn');
            const shareBtn = content.querySelector('.shareProfileBtn');

            if(followBtn) {
                const currentSettings = this.getCurrentSettings();
                const isAlreadyFollowing = (currentSettings.followingList || []).includes(profileData.handle);
                if(isAlreadyFollowing) {
                    followBtn.innerText = '已关注';
                    followBtn.style.background = 'white';
                    followBtn.style.color = '#0f1419';
                    followBtn.style.border = '1px solid #cfd9de';
                }

                followBtn.onclick = (e) => {
                    e.stopPropagation();
                    const nowFollowing = followBtn.innerText === '已关注';

                    this.store.update(d => {
                        const acc = d.accounts.find(a => a.id === d.currentAccountId);
                        const accountId = d.currentAccountId;
                        if(!d.accountSettings) d.accountSettings = {};
                        if(!d.accountSettings[accountId]) {
                            d.accountSettings[accountId] = { worldSetting: '现代社会', npcs: [], boundRoles: [], enabledRoles: [], followingList: [], postMemory: 0, memorySummary: '', softwareMemorySharing: true };

                        }
                        if(acc) {
                            if(nowFollowing) {
                                acc.following = Math.max(0, (acc.following || 0) - 1);
                                d.accountSettings[accountId].followingList = (d.accountSettings[accountId].followingList || []).filter(h => h !== profileData.handle);
                            } else {
                                acc.following = (acc.following || 0) + 1;
                                if(!d.accountSettings[accountId].followingList) d.accountSettings[accountId].followingList = [];
                                if(!d.accountSettings[accountId].followingList.includes(profileData.handle)) {
                                    d.accountSettings[accountId].followingList.push(profileData.handle);
                                }
                            }
                        }
                    });

                    if(nowFollowing) {
                        this.updateFollowerDelta(profileData.handle, -1);
                        followBtn.innerText = '关注';
                        followBtn.style.background = '#0f1419';
                        followBtn.style.color = 'white';
                        followBtn.style.border = 'none';
                        Twitter_showToast(`已取消关注 ${profileData.name}`, 'info');
                    } else {
                        this.updateFollowerDelta(profileData.handle, 1);
                        followBtn.innerText = '已关注';
                        followBtn.style.background = 'white';
                        followBtn.style.color = '#0f1419';
                        followBtn.style.border = '1px solid #cfd9de';
                        Twitter_showToast(`已关注 ${profileData.name}`, 'success');
                    }

                    const fcSpan = document.getElementById('profileFollowerCount');
                    if(fcSpan) fcSpan.innerText = this.getFollowerCount(profileData.handle);
                };
            }

            if(dmBtn) {
                dmBtn.onclick = (e) => {
                    e.stopPropagation();
                    const currentData = this.store.get();
                    const exists = currentData.dms.find(dm => dm.participant.handle === profileData.handle);
                    if(!exists) {
                        const dmId = window.Utils.generateId('dm');
                        this.store.update(d => {
                            d.dms.push({
                                id: dmId,
                                participant: { name: profileData.name, handle: profileData.handle, avatar: profileData.avatar || '' },
                                messages: [],
                                isFriend: true,
                                accountId: d.currentAccountId
                            });
                        });
                    }
                    const updatedData = this.store.get();
                    const dm = updatedData.dms.find(d => d.participant.handle === profileData.handle);
                    if(dm) this.openDMWindow(dm.id);
                };
            }

            if(shareBtn) {
                shareBtn.onclick = async (e) => { // 🔴 改为 async
                    e.stopPropagation();
                    // 🔴 核心修复：通过卫兵提取最新数据
                    const qqDataRaw = await window.getLatestQQData();
                    const qqData = qqDataRaw || { friends: [] };

                    if(!qqData.friends || qqData.friends.length === 0) return Twitter_showToast('QQ 中暂无好友', 'error');

                    const names = qqData.friends.map((f, i) => `${i + 1}. ${f.name}`).join('\n');
                    const choice = prompt(`分享 "${profileData.name}" 的名片给谁？\n${names}`);
                    const idx = parseInt(choice) - 1;

                    if(idx >= 0 && idx < qqData.friends.length) {
                        const friend = qqData.friends[idx];
                        if(!qqData.messages) qqData.messages = {};
                        if(!qqData.messages[friend.id]) qqData.messages[friend.id] = [];
                        qqData.messages[friend.id].push({
                            id: Date.now(), senderId: 'user', senderName: '我',
                            content: `分享名片: ${profileData.name}`,
                            type: 'system_card', subType: 'twitter',
                            data: { name: profileData.name, handle: profileData.handle, avatar: profileData.avatar, bio: profileData.bio || '' },
                            timestamp: Date.now(), status: 'normal'
                        });
                        // 🔴 核心修复：通过卫兵推回主仓库彻底解决掉消息吞没 Bug！
                        await window.saveLatestQQData(qqData);
                        Twitter_showToast(`已将名片发送给 ${friend.name}`, 'success');
                    }
                };
            }

                        // 新增：编辑角色按钮事件
            const editCharBtn = content.querySelector('.editCharBtn');
            if(editCharBtn) {
                editCharBtn.onclick = (e) => {
                    e.stopPropagation();
                    this.openEditProfile(profileData.handle);
                };
            }

        }

        // 关闭按钮
const closeDetailBtn = document.getElementById('closeTweetDetail');
const newCloseDetailBtn = closeDetailBtn.cloneNode(true);
closeDetailBtn.parentNode.replaceChild(newCloseDetailBtn, closeDetailBtn);
newCloseDetailBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    detail.style.display = 'none';

    // ★ 修复：如果是从社群页打开的关闭时恢复社群页
    if(this._returnToCommunity) {
        this._returnToCommunity = false;
        const communityDetailPage = document.getElementById('tCommunityDetail');
        if(communityDetailPage) communityDetailPage.style.display = 'flex';
    }
});


        // 默认显示推文tab
        renderTab('tweets');

        // 如果是AI用户主页添加重新生成按钮
        if(!isMe) {
            const regenDiv = document.createElement('div');
            regenDiv.style.cssText = 'padding:10px 15px; text-align:center; border-bottom:1px solid #eff3f4;';
            regenDiv.innerHTML = `
                <button id="profileRegenBtn" style="padding:8px 20px; border-radius:20px; background:#1d9bf0; color:white; border:none; font-weight:bold; cursor:pointer; font-size:13px;">
                    <i class="fas fa-sync-alt" style="margin-right:5px;"></i>重新生成主页
                </button>
            `;
            const profileContent = document.getElementById('tProfileContent');
            if(profileContent) {
                profileContent.parentNode.insertBefore(regenDiv, profileContent);
            }

            document.getElementById('profileRegenBtn').onclick = async () => {
                if(!confirm('将清除该角色的所有已生成数据并重新生成确定？')) return;
                const btn = document.getElementById('profileRegenBtn');
                Twitter_setButtonLoading(btn, true);

                // 清除该角色的所有旧数据
                this.store.update(d => {
                    // 清除推文
                    d.tweets = (d.tweets || []).filter(t => !(t.isAI && t.aiHandle === profileData.handle));
                    // 清除回复
                    d.profileReplies = (d.profileReplies || []).filter(r => r.profileHandle !== profileData.handle);
                    // 清除点赞
                    d.profileLiked = (d.profileLiked || []).filter(l => l.profileHandle !== profileData.handle);
                    // 清除profile信息
                    if(d.profileInfos && d.profileInfos[profileData.handle]) {
                        delete d.profileInfos[profileData.handle];
                    }
                });

                // 重新生成
                const result = await this.generateProfileTweets(profileData);
                if(result && result.profile) {
                    profileData.bio = result.profile.bio || profileData.bio;
                    profileData.followers = result.profile.followers || profileData.followers;
                    profileData.following = result.profile.following || profileData.following;
                }

                Twitter_setButtonLoading(btn, false, '<i class="fas fa-sync-alt" style="margin-right:5px;"></i>重新生成主页');
                Twitter_showToast('重新生成完成', 'success');

                // 重新渲染整个主页
                this.renderProfile(profileData);
            };
        }

    }

    async openFollowingList(target) {
    const data = this.store.get();
    const settings = this.getCurrentSettings();

    // 创建模态框
    const modal = document.createElement('div');
    modal.id = 'tFollowListModal';
    modal.style.cssText = 'position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.5); z-index:100; display:flex; justify-content:center; align-items:center;';

    const content = document.createElement('div');
    content.style.cssText = 'background:white; width:90%; max-width:400px; max-height:80%; border-radius:16px; overflow:hidden; display:flex; flex-direction:column;';

    content.innerHTML = `
        <div style="padding:15px; border-bottom:1px solid #eff3f4; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-weight:bold; font-size:18px;">关注</span>
            <i class="fas fa-times" style="cursor:pointer; font-size:18px;" onclick="document.getElementById('tFollowListModal').remove()"></i>
        </div>
        <div id="followingListContent" style="flex:1; overflow-y:auto; padding:10px;"></div>
    `;

    modal.appendChild(content);
    modal.onclick = (e) => { if(e.target === modal) modal.remove(); };
    document.body.appendChild(modal);

    const listDiv = document.getElementById('followingListContent');

    if(target === 'me') {
        // 显示当前账号的关注列表
        const followingList = settings.followingList || [];
        const boundRoles = settings.boundRoles || [];
        const enabledRoles = settings.enabledRoles || [];
 // 🔴 核心修复
            const qqDataRaw = await window.getLatestQQData();
            const qqData = qqDataRaw || {};

        // 合并所有关注的人
        const allFollowing = [];

        // 绑定角色
        for(const b of boundRoles) {
            const friend = (qqData.friends || []).find(f => f.id === b.qqId);
            if(friend) {
                allFollowing.push({
                    name: friend.name,
                    handle: b.twitterHandle,
                    avatar: friend.avatar,
                    type: '记忆互通'
                });
            }
        }

        // 开启角色
        for(const b of enabledRoles) {
            const friend = (qqData.friends || []).find(f => f.id === b.qqId);
            if(friend) {
                allFollowing.push({
                    name: friend.name,
                    handle: b.twitterHandle,
                    avatar: friend.avatar,
                    type: '记忆隔离'
                });
            }
        }

        // 手动关注
        for(const handle of followingList) {
            if(!allFollowing.find(f => f.handle === handle)) {
                const tweet = data.tweets.find(t => t.isAI && t.aiHandle === handle);
                allFollowing.push({
                    name: tweet ? tweet.aiName : handle.replace('@', ''),
                    handle: handle,
                    avatar: tweet ? tweet.aiAvatar : null,
                    type: '手动关注'
                });
            }
        }

        if(allFollowing.length === 0) {
            listDiv.innerHTML = '<div style="text-align:center; padding:30px; color:#536471;">暂无关注</div>';
            return;
        }

        for(const f of allFollowing) {
            let avatar = f.avatar;
            if(avatar && avatar.startsWith('img_')) avatar = await window.db.getImage(avatar);
            if(!avatar) avatar = window.Utils.generateDefaultAvatar(f.name);

            const div = document.createElement('div');
            div.style.cssText = 'display:flex; align-items:center; gap:12px; padding:12px; border-radius:12px; cursor:pointer;';
            div.onmouseover = () => div.style.background = '#f7f9f9';
            div.onmouseout = () => div.style.background = '';

            div.innerHTML = `
                <div style="width:48px; height:48px; border-radius:50%; background:url('${avatar}') center/cover;"></div>
                <div style="flex:1;">
                    <div style="font-weight:bold;">${f.name}</div>
                    <div style="color:#536471; font-size:14px;">${f.handle}</div>
                </div>
                <span style="font-size:11px; padding:3px 8px; border-radius:10px; background:#f0f0f0; color:#536471;">${f.type}</span>
            `;

            div.onclick = () => {
                modal.remove();
                this.renderProfile({
                    name: f.name,
                    handle: f.handle,
                    avatar: avatar,
                    bio: ''
                });
            };

            listDiv.appendChild(div);
        }

    } else {
        // AI用户的关注列表：生成模拟数据
        listDiv.innerHTML = '<div style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> 加载中...</div>';
        await this.generateFollowingList(target, listDiv, modal);
    }
}
async openFollowersList(target) {
    const data = this.store.get();

    // 创建模态框
    const modal = document.createElement('div');
    modal.id = 'tFollowListModal';
    modal.style.cssText = 'position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.5); z-index:100; display:flex; justify-content:center; align-items:center;';

    const content = document.createElement('div');
    content.style.cssText = 'background:white; width:90%; max-width:400px; max-height:80%; border-radius:16px; overflow:hidden; display:flex; flex-direction:column;';

    content.innerHTML = `
        <div style="padding:15px; border-bottom:1px solid #eff3f4; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-weight:bold; font-size:18px;">粉丝</span>
            <i class="fas fa-times" style="cursor:pointer; font-size:18px;" onclick="document.getElementById('tFollowListModal').remove()"></i>
        </div>
        <div id="followersListContent" style="flex:1; overflow-y:auto; padding:10px;"></div>
    `;

    modal.appendChild(content);
    modal.onclick = (e) => { if(e.target === modal) modal.remove(); };
    document.body.appendChild(modal);

    const listDiv = document.getElementById('followersListContent');
    listDiv.innerHTML = '<div style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> 加载中...</div>';

    // 生成粉丝列表
    await this.generateFollowersList(target, listDiv, modal);
}

async generateFollowingList(targetHandle, container, modal) {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) {
        container.innerHTML = '<div style="text-align:center; padding:20px; color:#536471;">请配置API Key</div>';
        return;
    }

    const prompt = `生成一个推特用户 ${targetHandle} 关注的5-8个用户。
返回JSON数组：[{"name": "用户名", "handle": "@handle", "bio": "简介"}]
只返回JSON。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const users = Twitter_safeParseJSON(res, 'array');

        container.innerHTML = '';

        if(!users || users.length === 0) {
            container.innerHTML = '<div style="text-align:center; padding:20px; color:#536471;">暂无数据</div>';
            return;
        }

        for(const u of users) {
            const avatar = window.Utils.generateDefaultAvatar(u.name);
            const div = document.createElement('div');
            div.style.cssText = 'display:flex; align-items:center; gap:12px; padding:12px; border-radius:12px; cursor:pointer;';
            div.onmouseover = () => div.style.background = '#f7f9f9';
            div.onmouseout = () => div.style.background = '';

            div.innerHTML = `
                <div style="width:48px; height:48px; border-radius:50%; background:url('${avatar}') center/cover;"></div>
                <div style="flex:1;">
                    <div style="font-weight:bold;">${u.name}</div>
                    <div style="color:#536471; font-size:14px;">${u.handle}</div>
                    <div style="color:#536471; font-size:13px; margin-top:2px;">${u.bio || ''}</div>
                </div>
            `;

            div.onclick = () => {
                modal.remove();
                this.renderProfile({ name: u.name, handle: u.handle, avatar: avatar, bio: u.bio || '' });
            };

            container.appendChild(div);
        }
    } catch(e) {
        container.innerHTML = '<div style="text-align:center; padding:20px; color:#e0245e;">加载失败</div>';
    }
}

async generateFollowersList(target, container, modal) {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) {
        container.innerHTML = '<div style="text-align:center; padding:20px; color:#536471;">请配置API Key</div>';
        return;
    }

    const data = this.store.get();
    const isMe = target === 'me';
    const acc = isMe ? data.accounts.find(a => a.id === data.currentAccountId) : null;
    const targetName = isMe ? acc.name : target;

    const prompt = `生成关注 ${targetName} 的5-8个粉丝用户。
要求：包含不同类型的粉丝（普通粉丝、铁粉、路人等）
返回JSON数组：[{"name": "用户名", "handle": "@handle", "bio": "简介", "type": "粉丝类型"}]
只返回JSON。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const users = Twitter_safeParseJSON(res, 'array');

        container.innerHTML = '';

        if(!users || users.length === 0) {
            container.innerHTML = '<div style="text-align:center; padding:20px; color:#536471;">暂无粉丝</div>';
            return;
        }

        for(const u of users) {
            const avatar = window.Utils.generateDefaultAvatar(u.name);
            const div = document.createElement('div');
            div.style.cssText = 'display:flex; align-items:center; gap:12px; padding:12px; border-radius:12px; cursor:pointer;';
            div.onmouseover = () => div.style.background = '#f7f9f9';
            div.onmouseout = () => div.style.background = '';

            div.innerHTML = `
                <div style="width:48px; height:48px; border-radius:50%; background:url('${avatar}') center/cover;"></div>
                <div style="flex:1;">
                    <div style="font-weight:bold;">${u.name}</div>
                    <div style="color:#536471; font-size:14px;">${u.handle}</div>
                    <div style="color:#536471; font-size:13px; margin-top:2px;">${u.bio || ''}</div>
                </div>
                <span style="font-size:11px; padding:3px 8px; border-radius:10px; background:#e8f5fd; color:#1d9bf0;">${u.type || '粉丝'}</span>
            `;

            div.onclick = () => {
                modal.remove();
                this.renderProfile({ name: u.name, handle: u.handle, avatar: avatar, bio: u.bio || '' });
            };

            container.appendChild(div);
        }
    } catch(e) {
        container.innerHTML = '<div style="text-align:center; padding:20px; color:#e0245e;">加载失败</div>';
    }
}
/*
   📍 位置：class TwitterApp 内部
   🛠️ 操作：插入到 generateProfileTweets 方法的上面
   💡 作用：通过 Twitter 账号反查 QQ 角色的详细人设（解决OOC的核心）
*/
async getQQPersonaByHandle(handle) {
    if (!handle) return null;
    const settings = this.getCurrentSettings();
    // 读取全局开关：是否允许跨软件记忆共享
    const isSoftwareShared = settings.softwareMemorySharing !== false;

    // 高端容错：统一转小写并切除开头多余的 @ 符号防止用户手抖输错导致 AI 认不出人
    const safeHandle = handle.toLowerCase().replace(/^@+/, '');

    const bound = (settings.boundRoles || []).find(b => b.twitterHandle.toLowerCase().replace(/^@+/, '') === safeHandle);
    const enabled = (settings.enabledRoles || []).find(b => b.twitterHandle.toLowerCase().replace(/^@+/, '') === safeHandle);

    // 只要有绑定或开启关系就去底层追溯这具灵魂的原始 QQ 数据
    if (bound || enabled) {
        const qqId = bound ? bound.qqId : enabled.qqId;
        const qqData = await window.getLatestQQData();
        const friend = (qqData.friends || []).find(f => f.id === qqId);

        if (friend) {
            // 🛡️ 最核心的记忆锁：只有在“全局互通开关打开” 且属于 “互通绑定名单(bound)” 时，才下发 QQ 记忆
            const shouldShareMemory = isSoftwareShared && !!bound;

            // 🟢 新增：读取用户在该角色面前的身份人设
            // 优先从面具分区读取其次从好友全局读取
            let userPersonaForRole = '';
            if (window.QQApp && window.QQApp.store) {
                try {
                    const qqStoreData = window.QQApp.store.get(true);
                    const curAccId = qqStoreData.currentAccountId || 'acc_default';
                    const afd = (qqStoreData.accountFriendData || {})[curAccId]?.[qqId];
                    if (afd && afd.userPersona) {
                        userPersonaForRole = afd.userPersona;
                    } else if (friend.userPersona) {
                        userPersonaForRole = friend.userPersona;
                    }
                    // 最后 fallback 到面具的全局默认人设
                    if (!userPersonaForRole) {
                        const accObj = (qqStoreData.accounts || []).find(a => a.id === curAccId);
                        if (accObj && accObj.userPersona) {
                            userPersonaForRole = accObj.userPersona;
                        }
                    }
                } catch(e) {
                    console.warn('[getQQPersonaByHandle] 读取 userPersona 失败:', e);
                }
            }

            return {
                name: friend.name,
                persona: friend.persona,
                memory: shouldShareMemory ? (friend.memory?.summary || '') : null,
                avatar: friend.avatar,
                isBound: !!bound,
                shouldShareMemory: shouldShareMemory,
                userPersona: userPersonaForRole // 🟢 新增字段
            };

        }
    }
    return null;
}

/*
   📍 位置：class TwitterApp -> generateProfileTweets
   🛠️ 操作：完全替换旧方法
*/
async generateProfileTweets(profileData) {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) return;

    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    // 🔴 核心修复：尝试获取 QQ 端的完整人设
    const qqInfo = await this.getQQPersonaByHandle(profileData.handle);

    // 决定使用的人设和名字
    const charName = qqInfo ? qqInfo.name : profileData.name;
    const charPersona = qqInfo ? qqInfo.persona : (profileData.bio || '普通用户');
    const charMemory = qqInfo && qqInfo.memory ? `\n【角色长期记忆】\n${qqInfo.memory}\n` : '';

    // 强制同步头像（如果 QQ 端有）
    const profileAvatar = qqInfo && qqInfo.avatar ? qqInfo.avatar : (profileData.avatar || window.Utils.generateDefaultAvatar(charName));

    const forbiddenInfo = this.getAllAccountForbiddenInfo();
    const reservedHandles = this.getReservedHandles();
    reservedHandles.delete(profileData.handle.toLowerCase());
    const reservedList = Array.from(reservedHandles).join(', ');

    const prompt = `【世界观 - 必须遵守】
"${worldSetting}"

【你的身份】
你扮演 ${charName} (${profileData.handle})。
**核心人设**：
${charPersona}
${charMemory}

【任务】
请基于上述**核心人设**，生成你的推特主页内容。
风格必须与你的人设高度一致！（例如：如果你是傲娇推文也要傲娇；如果你是高冷推文要简短）。

【绝对禁止事项】
1. 绝对禁止生成以下任何用户的内容：${forbiddenInfo.accountDetails}
2. 绝对禁止评论者使用以下保留handle：${reservedList}
3. 绝对禁止评论者使用以下名字：${forbiddenInfo.nameList}

请一次性生成以下所有内容：
A. 发布的5条推文每条附带5-8条其他人的评论（评论者要是符合世界观的路人或你认识的NPC）
B. 回复别人推文的5条记录
C. 点赞过的5条别人的推文
D. 你的个人简介 (Bio)

返回JSON格式：
{
    "tweets": [
        {
            "text": "推文内容（符合人设）",
            "likes": 100, "retweets": 20, "views": 5000,
            "comments": [{"name": "路人A", "handle": "@npc_a", "text": "评论"}]
        }
    ],
    "replies": [
        {
            "replyText": "你的回复内容（符合人设）",
            "originalAuthorName": "原博主", "originalAuthorHandle": "@handle", "originalText": "原贴内容",
            "originalComments": [], "replyComments": []
        }
    ],
    "liked": [
        {
            "authorName": "原博主", "authorHandle": "@handle", "text": "你喜欢的推文内容",
            "comments": []
        }
    ],
    "profile": {
        "bio": "符合人设的推特简介",
        "followers": 5000, "following": 300
    }
}
只返回JSON。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const result = Twitter_safeParseJSON(res, 'object');

        if(!result) {
            console.error('[generateProfileTweets] 解析失败');
            return null;
        }

        const profileHandle = profileData.handle;

        // 生成推文数据
        const newTweets = (result.tweets || []).map((t, i) => ({
            id: window.Utils.generateId('pt'),
            accountId: '__profile_' + profileHandle,
            isAI: true,
            aiName: charName,
            aiHandle: profileHandle,
            aiAvatar: profileAvatar,
            text: t.text || '',
            time: Date.now() - (i * 3600000 * (Math.random() * 12 + 1)),
            likes: t.likes || Math.floor(Math.random() * 500),
            retweets: t.retweets || Math.floor(Math.random() * 100),
            replies: (t.comments || []).length,
            views: t.views || Math.floor(Math.random() * 5000),
            images: [],
            comments: (t.comments || []).map(c => ({
                name: c.name,
                handle: c.handle,
                text: c.text,
                time: Date.now() - Math.floor(Math.random() * 3600000),
                avatar: window.Utils.generateDefaultAvatar(c.name),
                likes: Math.floor(Math.random() * 50),
                replies: []
            }))
        }));

        // 生成回复数据
        const newReplies = (result.replies || []).map((r, i) => ({
            id: window.Utils.generateId('prp'),
            profileHandle: profileHandle,
            replyText: r.replyText || '',
            time: Date.now() - (i * 7200000),
            originalTweet: {
                id: window.Utils.generateId('prot'),
                authorName: r.originalAuthorName || 'Unknown',
                authorHandle: r.originalAuthorHandle || '@unknown',
                authorAvatar: window.Utils.generateDefaultAvatar(r.originalAuthorName),
                text: r.originalText || '',
                likes: 100, retweets: 10, views: 1000,
                time: Date.now() - 100000,
                comments: []
            },
            replyComments: []
        }));

        // 生成点赞数据
        const newLiked = (result.liked || []).map((l, i) => ({
            id: window.Utils.generateId('plk'),
            profileHandle: profileHandle,
            time: Date.now() - (i * 5400000),
            tweet: {
                id: window.Utils.generateId('plkt'),
                authorName: l.authorName || 'Unknown',
                authorHandle: l.authorHandle || '@unknown',
                authorAvatar: window.Utils.generateDefaultAvatar(l.authorName),
                text: l.text || '',
                likes: l.likes || 0, retweets: 0, views: 0, time: Date.now() - 10000, comments: []
            }
        }));

        const profileInfo = result.profile || {};

        // 保存所有数据到store
        this.store.update(d => {
            d.tweets.push(...newTweets);
            if(!d.profileReplies) d.profileReplies = [];
            d.profileReplies = d.profileReplies.filter(r => r.profileHandle !== profileHandle);
            d.profileReplies.push(...newReplies);
            if(!d.profileLiked) d.profileLiked = [];
            d.profileLiked = d.profileLiked.filter(l => l.profileHandle !== profileHandle);
            d.profileLiked.push(...newLiked);

            if(!d.profileInfos) d.profileInfos = {};
            d.profileInfos[profileHandle] = {
                bio: profileInfo.bio || charPersona, // 优先使用新生成的 Bio
                followers: profileInfo.followers || 5000,
                following: profileInfo.following || 100,
                avatar: profileAvatar,
                name: charName,
                handle: profileHandle,
                generatedAt: Date.now()
            };
        });

        return { tweets: newTweets, replies: newReplies, liked: newLiked, profile: profileInfo };

    } catch(e) {
        console.error('[generateProfileTweets]', e);
        return null;
    }
}



async openEditProfile(targetHandle = null) {
    const data = this.store.get();
    let acc, isMe = false;

    if (!targetHandle || targetHandle === 'me') {
        // 编辑自己
        acc = data.accounts.find(a => a.id === data.currentAccountId);
        isMe = true;
    } else {
        // 编辑NPC/已生成角色
        // 尝试从 profileInfos 获取如果没有则构造临时对象
        const savedInfo = (data.profileInfos || {})[targetHandle] || {};
        // 还需要查找 tweets 来获取名字如果 profileInfos 里没有
        let name = savedInfo.name;
        let avatar = savedInfo.avatar;

        if(!name) {
             const tweet = data.tweets.find(t => t.aiHandle === targetHandle);
             name = tweet ? tweet.aiName : 'Unknown';
             if(!avatar && tweet) avatar = tweet.aiAvatar;
        }

        acc = {
            name: name,
            handle: targetHandle,
            bio: savedInfo.bio || '',
            avatar: avatar,
            banner: savedInfo.banner || '',
            persona: '', // AI角色通常不存储独立persona字段或者是bio
            verified: false // 暂定
        };
    }

    // 记录正在编辑谁
    this.editingHandle = acc.handle;

    // 创建编辑模态框 (HTML结构保持不变只是逻辑微调)
    if(!document.getElementById('tEditProfileModal')) {
        const modal = document.createElement('div');
        modal.id = 'tEditProfileModal';
        modal.className = 'sub-page';
        modal.style.cssText = 'display:none; z-index:80;';
        // ... (保持原有的HTML结构您可以直接复制之前的 innerHTML) ...
        modal.innerHTML = `
            <div class="sub-header" style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
                <button class="back-btn" id="closeEditProfile"><i class="fas fa-arrow-left"></i></button>
                <span class="sub-title">编辑资料</span>
                <button id="saveEditProfile" style="background:#0f1419; color:white; border:none; border-radius:20px; padding:8px 16px; font-weight:bold; cursor:pointer;">保存</button>
            </div>
            <div style="padding:20px; overflow-y:auto; flex:1; -webkit-overflow-scrolling:touch;">
                <div style="position:relative; margin-bottom:60px;">
                    <div id="editBannerPreview" style="height:120px; background:#333; border-radius:4px; cursor:pointer; display:flex; justify-content:center; align-items:center; color:white; font-size:13px; position:relative; background-size:cover; background-position:center;">
                        <div id="editBannerHint" style="background:rgba(0,0,0,0.5); padding:8px 12px; border-radius:20px;">
                            <i class="fas fa-camera" style="margin-right:5px;"></i>更换背景
                        </div>
                    </div>
<div id="editAvatarPreview" style="width:80px; height:80px; border-radius:50%; border:4px solid white; position:absolute; bottom:-40px; left:20px; background:#666; cursor:pointer; background-size:cover; background-position:center; display:flex; justify-content:center; align-items:center; z-index:5;">
    <div style="background:rgba(0,0,0,0.5); width:100%; height:100%; border-radius:50%; display:flex; justify-content:center; align-items:center; opacity:0.4; transition:opacity 0.2s; pointer-events:none;" >
        <i class="fas fa-camera" style="color:white;"></i>
    </div>
</div>

                </div>
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:13px; color:#536471; margin-bottom:5px;">名称</label>
                    <input id="editProfileName" style="width:100%; padding:12px; border:1px solid #cfd9de; border-radius:4px; font-size:16px;">
                </div>
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:13px; color:#536471; margin-bottom:5px;">用户名</label>
                    <input id="editProfileHandle" style="width:100%; padding:12px; border:1px solid #cfd9de; border-radius:4px; font-size:16px;" ${!isMe ? 'disabled style="background:#f0f0f0;"' : ''}>
                </div>
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:13px; color:#536471; margin-bottom:5px;">简介</label>
                    <textarea id="editProfileBio" style="width:100%; padding:12px; border:1px solid #cfd9de; border-radius:4px; font-size:16px; min-height:80px; resize:none;"></textarea>
                </div>
                ${isMe ? `
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:13px; color:#536471; margin-bottom:5px;">人设 (AI生成参考)</label>
                    <textarea id="editProfilePersona" style="width:100%; padding:12px; border:1px solid #cfd9de; border-radius:4px; font-size:16px; min-height:60px; resize:none;"></textarea>
                </div>
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:13px; color:#536471; margin-bottom:5px;">认证</label>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <input type="checkbox" id="editProfileVerified" style="width:18px; height:18px;">
                        <span style="font-size:14px;">显示认证标识 <i class="fas fa-certificate" style="color:#1d9bf0;"></i></span>
                    </div>
                </div>` : ''}
            </div>
        `;
        document.getElementById('twitterApp').appendChild(modal);
        // ... 绑定关闭和保存按钮 ...
        document.getElementById('closeEditProfile').onclick = () => modal.style.display = 'none';
        document.getElementById('saveEditProfile').onclick = () => this.saveEditProfile();
    }

    // 填充数据
    document.getElementById('editProfileName').value = acc.name;
    document.getElementById('editProfileHandle').value = acc.handle;
    document.getElementById('editProfileBio').value = acc.bio || '';

    // 如果是自己显示额外字段
    const personaInput = document.getElementById('editProfilePersona');
    if(personaInput) personaInput.value = acc.persona || '';
    const verifyInput = document.getElementById('editProfileVerified');
    if(verifyInput) verifyInput.checked = acc.verified || false;

    // 头像处理
    let avatarUrl = acc.avatar;
    if(avatarUrl && avatarUrl.startsWith('img_')) avatarUrl = await window.db.getImage(avatarUrl);
    document.getElementById('editAvatarPreview').style.backgroundImage = `url('${avatarUrl || window.Utils.generateDefaultAvatar(acc.name)}')`;

    // 背景图处理
    let bannerUrl = acc.banner;
    if(bannerUrl && bannerUrl.startsWith('img_')) bannerUrl = await window.db.getImage(bannerUrl);
    if(bannerUrl) {
        document.getElementById('editBannerPreview').style.backgroundImage = `url('${bannerUrl}')`;
    }

    // ★ 修复：事件绑定移到 if 外部无论有没有背景图都能点击更换
    const bannerPreview = document.getElementById('editBannerPreview');
    if(bannerPreview) {
        bannerPreview.onclick = (e) => {
            e.stopPropagation();
            this.changeBanner();
        };
    }

    const avatarPreview = document.getElementById('editAvatarPreview');
    if(avatarPreview) {
        avatarPreview.onclick = (e) => {
            e.stopPropagation();
            this.changeAvatar();
        };
    }


    // 绑定点击更换事件
    bannerPreview.onclick = () => this.changeBanner();

    document.getElementById('tEditProfileModal').style.display = 'flex';
}


saveEditProfile() {
    const name = document.getElementById('editProfileName').value.trim();
    // const handle = ... handle 一般不允许修改特别是NPC，逻辑会很复杂
    const bio = document.getElementById('editProfileBio').value.trim();
    const handle = this.editingHandle; // 使用打开时记录的 handle

    if(!name) { Twitter_showToast('名称不能为空', 'error'); return; }

    const data = this.store.get();
    const isMe = data.accounts.some(a => a.handle === handle && a.id === data.currentAccountId);

    if (isMe) {
        // 保存自己的账号信息
        const persona = document.getElementById('editProfilePersona').value.trim();
        const verified = document.getElementById('editProfileVerified').checked;
        const inputHandle = document.getElementById('editProfileHandle').value.trim(); // 自己可以改handle

        this.store.update(d => {
            const acc = d.accounts.find(a => a.id === d.currentAccountId);
            if(acc) {
                acc.name = name;
                acc.handle = inputHandle.startsWith('@') ? inputHandle : '@' + inputHandle;
                acc.bio = bio;
                acc.persona = persona;
                acc.verified = verified;
            }
        });
        this.updateHeaderAvatar();
    } else {
        // 保存NPC/AI角色信息到 profileInfos
        this.store.update(d => {
            if (!d.profileInfos) d.profileInfos = {};
            // 确保该 handle 有记录
            if (!d.profileInfos[handle]) {
                 d.profileInfos[handle] = { followers: 0, following: 0 };
            }
            d.profileInfos[handle].name = name;
            d.profileInfos[handle].bio = bio;
            // 头像和banner在 changeAvatar/changeBanner 中已经异步更新到了store，这里可以再次确认
            // 但因为我们没有像accounts那样存对象引用所以需要在 changeAvatar 中做特殊处理
        });

        // 同时也需要更新 tweets 里的 historical name/avatar 吗？
        // 通常不做历史数据的全量刷新但在 renderProfile 时会读取 profileInfos
    }

    // 关闭模态框
    document.getElementById('tEditProfileModal').style.display = 'none';

    // 如果当前正在浏览该用户的主页刷新它
    const detail = document.getElementById('tTweetDetail');
    if(detail && detail.style.display !== 'none') {
        const currentProfileHandle = isMe ? 'me' : handle;
        // 简单的刷新方法：重新调用 renderProfile
        // 我们需要传递完整的对象给 renderProfile
        const newData = this.store.get();
        let targetObj = 'me';
        if (!isMe) {
             const info = newData.profileInfos[handle];
             targetObj = { name: info.name, handle: handle, bio: info.bio, avatar: info.avatar, banner: info.banner };
        }
        this.renderProfile(targetObj);
    }

    // 刷新抽屉（如果是自己）
    if(isMe) {
        const drawerName = document.getElementById('drawerName');
        if(drawerName) drawerName.innerText = name;
    }

    Twitter_showToast('资料已更新', 'success');
}


async changeAvatar() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;pointer-events:none;';
    document.body.appendChild(input);

    let handled = false; // 防止 timeout 和 onchange 互相冲突

    input.onchange = async (e) => {
        handled = true;
        const file = e.target.files[0];
        if(input.parentNode) input.remove();
        if(!file) return;

        const reader = new FileReader();
        reader.onload = async (ev) => {
            const base64 = ev.target.result;
            const imgId = await window.db.saveImage(base64);
            const handle = this.editingHandle;

            const data = this.store.get();
            const isMe = data.accounts.some(a => a.handle === handle && a.id === data.currentAccountId);

            this.store.update(d => {
                if(isMe) {
                    const acc = d.accounts.find(a => a.id === d.currentAccountId);
                    if(acc) acc.avatar = imgId;
                } else {
                    if(!d.profileInfos) d.profileInfos = {};
                    if(!d.profileInfos[handle]) d.profileInfos[handle] = {};
                    d.profileInfos[handle].avatar = imgId;
                }
            });

            const preview = document.getElementById('editAvatarPreview');
            if(preview) preview.style.backgroundImage = `url('${base64}')`;
            if(isMe) this.updateHeaderAvatar();
            Twitter_showToast('头像已更换', 'success');
        };
        reader.readAsDataURL(file);
    };

    input.addEventListener('cancel', () => { handled = true; if(input.parentNode) input.remove(); });
    // ★ 修复：60 秒超时（手机选照片慢），且不与 onchange 冲突
    setTimeout(() => { if(!handled && input.parentNode) input.remove(); }, 60000);

    // ★ 修复：requestAnimationFrame 确保 DOM 挂载完成后再触发
    requestAnimationFrame(() => input.click());
}



async changeBanner() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;pointer-events:none;';
    document.body.appendChild(input);

    let handled = false;

    input.onchange = async (e) => {
        handled = true;
        const file = e.target.files[0];
        if(input.parentNode) input.remove();
        if(!file) return;

        const reader = new FileReader();
        reader.onload = async (ev) => {
            const base64 = ev.target.result;
            const imgId = await window.db.saveImage(base64);
            const handle = this.editingHandle;

            const data = this.store.get();
            const isMe = data.accounts.some(a => a.handle === handle && a.id === data.currentAccountId);

            this.store.update(d => {
                if(isMe) {
                     const acc = d.accounts.find(a => a.id === d.currentAccountId);
                     if(acc) acc.banner = imgId;
                } else {
                    if(!d.profileInfos) d.profileInfos = {};
                    if(!d.profileInfos[handle]) d.profileInfos[handle] = {};
                    d.profileInfos[handle].banner = imgId;
                }
            });

            const preview = document.getElementById('editBannerPreview');
            if(preview) preview.style.backgroundImage = `url('${base64}')`;
            Twitter_showToast('背景已更换', 'success');
        };
        reader.readAsDataURL(file);
    };

    input.addEventListener('cancel', () => { handled = true; if(input.parentNode) input.remove(); });
    setTimeout(() => { if(!handled && input.parentNode) input.remove(); }, 60000);

    requestAnimationFrame(() => input.click());
}





    async generateActivity() {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if(!apiConfig.chatApiKey) return alert('请先配置 API Key');

        const char = window.System.currentCheckedFriend;
        if(!char) return;

        const btn = document.getElementById('tGenActivityBtn');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

        const prompt = `你扮演 ${char.name}。\n人设: ${char.persona}\n请生成一条你在 Twitter (X) 上的推文。\n要求：极度拟人化，符合人设，可以是日常吐槽、分享生活或回复他人。\n返回 JSON: {"text": "推文内容", "imagePrompt": "图片描述(可选)"}`;

        try {
            const res = await window.API.callAI(prompt, apiConfig);
            const tweet = JSON.parse(res);
            
            let images = [];
            if(tweet.imagePrompt && apiConfig.imageApiKey) {
                try {
                    const imgBase64 = await window.API.generateImage(tweet.imagePrompt, apiConfig);
                    const imgId = await window.db.saveImage(imgBase64);
                    images.push(imgId);
                } catch(e) { console.error('Image gen failed', e); }
            }

            this.store.update(d => {
                d.tweets.push({
                    id: window.Utils.generateId('tweet'),
                    accountId: d.currentAccountId, 
                    text: tweet.text,
                    time: Date.now(),
                    likes: 0,
                    retweets: 0,
                    replies: 0,
                    images: images,
                    quoteId: null,
                    comments: []
                });
            });
            
            this.renderHome();
            alert('已发布新推文');
            
            if(Math.random() > 0.5) {
                if(Notification.permission === 'granted') {
                    new Notification(char.name, { body: '发布了一条新推文' });
                }
            }

        } catch(e) {
            console.error(e);
            alert('生成失败');
        } finally {
            Twitter_setButtonLoading(btn, false, '<i class="fas fa-magic"></i>');

        }
    }
    // ============ COMMUNITIES METHODS ============

async renderCommunities() {
    const container = document.getElementById('t-communities');

    // 检查是否已有搜索框避免重复创建
    if(!document.getElementById('tCommunitySearchWrapper')) {
        const searchWrapper = document.createElement('div');
        searchWrapper.id = 'tCommunitySearchWrapper';
        searchWrapper.style.cssText = 'padding:10px 15px; border-bottom:1px solid #eff3f4; display:flex; gap:10px; align-items:center;';
        searchWrapper.innerHTML = `
            <input type="text" id="tCommunitySearchInput" placeholder="搜索社群..." style="flex:1; padding:10px 15px; border:1px solid #cfd9de; border-radius:20px; outline:none; font-size:14px;">
            <div id="tCommunitySearchGoBtn" style="width:36px; height:36px; border-radius:50%; background:#1d9bf0; display:flex; justify-content:center; align-items:center; cursor:pointer; color:white;">
                <i class="fas fa-search"></i>
            </div>
        `;

        const list = document.getElementById('tCommunityList');
        container.insertBefore(searchWrapper, list);

        // 搜索按钮事件
        document.getElementById('tCommunitySearchGoBtn').onclick = () => {
            const query = document.getElementById('tCommunitySearchInput').value.trim();
            if(query) {
                this.searchCommunity(query);
            } else {
                Twitter_showToast('请输入搜索内容', 'info');
            }
        };

        // 回车搜索
        document.getElementById('tCommunitySearchInput').onkeydown = (e) => {
            if(e.key === 'Enter') {
                const query = e.target.value.trim();
                if(query) this.searchCommunity(query);
            }
        };
    }

    const list = document.getElementById('tCommunityList');
    list.innerHTML = '';

    const data = this.store.get();
    const globalSettings = data.globalSettings || {};
    const syncedAccounts = globalSettings.syncedAccounts || [];
    const isSynced = syncedAccounts.includes(data.currentAccountId) && syncedAccounts.length > 1;

    // 过滤社群：根据账号和互通设置
    let communities = data.communities || [];

    if(isSynced) {
        // 互通模式：显示所有互通账号的社群
        communities = communities.filter(c => {
            if(!c.accountId) return true; // 旧数据兼容
            return syncedAccounts.includes(c.accountId);
        });
    } else {
        // 独立模式：只显示当前账号的社群
        communities = communities.filter(c => {
            if(!c.accountId) return true; // 旧数据兼容
            return c.accountId === data.currentAccountId;
        });
    }

    if(communities.length === 0) {
        list.innerHTML = `
            <div style="text-align:center; padding:40px; color:#536471;">
                <i class="fas fa-users" style="font-size:48px; margin-bottom:15px; display:block;"></i>
                <div style="font-weight:bold; margin-bottom:10px;">暂无社群</div>
                <div style="font-size:14px;">点击右上角 + 生成社群</div>
            </div>
        `;
        return;
    }

    for(const c of communities) {
        const div = document.createElement('div');
        div.className = 't-community-item';
        div.style.cssText = 'padding:15px; border-bottom:1px solid #eff3f4; cursor:pointer; display:flex; gap:12px; align-items:center;';

        // 互通模式下显示所属账号标记
        let accountLabel = '';
        if(isSynced && c.accountId && c.accountId !== data.currentAccountId) {
            const ownerAccount = data.accounts.find(a => a.id === c.accountId);
            if(ownerAccount) {
                accountLabel = `<span style="font-size:10px; color:#1d9bf0; background:#e8f5fd; padding:2px 5px; border-radius:8px;">${ownerAccount.name}</span>`;
            }
        }

        div.innerHTML = `
            <div style="width:50px; height:50px; border-radius:12px; background:linear-gradient(135deg, #667eea 0%, #764ba2 100%); display:flex; justify-content:center; align-items:center; color:white; font-weight:bold; font-size:18px;">
                ${c.name.charAt(0)}
            </div>
            <div style="flex:1;">
                <div style="font-weight:bold; display:flex; align-items:center; gap:5px;">${c.name} ${accountLabel}</div>
                <div style="font-size:13px; color:#536471;">${c.memberCount || 0} members · ${(c.posts || []).length} posts</div>
            </div>
            ${c.joined ? '<span style="color:#00ba7c; font-size:12px;">已加入</span>' : ''}
        `;

        div.onclick = () => this.openCommunity(c.id);
        list.appendChild(div);
    }
}


async generateCommunity() {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) {
        Twitter_showToast('请先配置 API Key', 'error');
        return;
    }

    const btn = document.getElementById('tCommunityGenBtn');
    Twitter_setButtonLoading(btn, true);

    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    // 获取当前用户信息
    const data = this.store.get();
    const currentAccount = data.accounts.find(a => a.id === data.currentAccountId);
    const userHandle = currentAccount ? currentAccount.handle : '@me';
    const userName = currentAccount ? currentAccount.name : '用户';

    const prompt = `【世界观 - 必须遵守】
"${worldSetting}"

【禁止事项】
1. 禁止生成用户本人的内容（用户名:${userName}，handle:${userHandle}）
2. 禁止使用 @me 或 @user 作为handle

基于这个世界观生成3-5个推特社群(Communities)。
社群是一群有共同兴趣的人聚集讨论的地方。

返回JSON数组：
[
    {
        "name": "社群名称",
        "description": "社群简介",
        "memberCount": 12345,
        "posts": [
            {
                "authorName": "用户名",
                "authorHandle": "@handle",
                "text": "帖子内容",
                "likes": 100,
                "retweets": 20,
                "replies": 15,
                "comments": [
                    {"name": "评论者", "handle": "@commenter", "text": "评论内容"}
                ]
            }
        ]
    }
]

每个社群生成5-7条帖子每条帖子2-3条评论。
所有内容必须符合世界观"${worldSetting}"。
只返回JSON数组。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const communities = Twitter_safeParseJSON(res, 'array');

        if(!communities || !Array.isArray(communities)) {
            Twitter_showToast('生成失败请重试', 'error');
            Twitter_setButtonLoading(btn, false, '<i class="fas fa-plus"></i>');
            return;
        }

        // 过滤函数
        const filterUser = (item) => {
            if(!item) return true;
            const handle = (item.authorHandle || item.handle || '').toLowerCase();
            const name = (item.authorName || item.name || '').toLowerCase();
            return handle !== userHandle.toLowerCase() &&
                   handle !== '@me' &&
                   handle !== '@user' &&
                   name !== userName.toLowerCase();
        };

        const newCommunities = communities.map(c => ({
            id: window.Utils.generateId('community'),
            name: c.name || '未命名社群',
            description: c.description || '',
            memberCount: c.memberCount || Math.floor(Math.random() * 50000),
            banner: '',
            joined: false,
            accountId: data.currentAccountId, // 关联当前账号
            posts: (c.posts || []).filter(filterUser).map(p => ({
                id: window.Utils.generateId('cpost'),
                authorName: p.authorName,
                authorHandle: p.authorHandle,
                authorAvatar: window.Utils.generateDefaultAvatar(p.authorName),
                text: p.text,
                time: Date.now() - Math.floor(Math.random() * 86400000),
                likes: p.likes || Math.floor(Math.random() * 500),
                retweets: p.retweets || Math.floor(Math.random() * 100),
                replies: (p.comments || []).length,
                comments: (p.comments || []).filter(filterUser).map(cm => ({
                    name: cm.name,
                    handle: cm.handle,
                    text: cm.text,
                    time: Date.now() - Math.floor(Math.random() * 3600000),
                    avatar: window.Utils.generateDefaultAvatar(cm.name)
                }))
            }))
        }));

        this.store.update(d => {
            if(!d.communities) d.communities = [];
            d.communities.push(...newCommunities);
        });

        this.renderCommunities();
        Twitter_showToast(`成功生成 ${newCommunities.length} 个社群`, 'success');

    } catch(e) {
        console.error(e);
        Twitter_showToast('生成失败', 'error');
    } finally {
        Twitter_setButtonLoading(btn, false, '<i class="fas fa-plus"></i>');
    }
}


async searchCommunity(query = null) {
    if(!query) {
        query = prompt('搜索社群:');
    }
    if(!query) return;

    const btn = document.getElementById('tCommunitySearchGoBtn');
    if(btn) Twitter_setButtonLoading(btn, true);


    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) return alert('请先配置 API Key');

    const aiPrompt = `搜索关键词"${query}"，生成2-3个相关的推特社群。
    返回JSON数组：[{"name": "社群名", "description": "简介", "memberCount": 1000}]`;

    try {
        const res = await window.API.callAI(aiPrompt, apiConfig);

        const communities = Twitter_safeParseJSON(res, 'array');


        if(Array.isArray(communities)) {
            const newCommunities = communities.map(c => ({
                id: window.Utils.generateId('community'),
                name: c.name,
                description: c.description,
                memberCount: c.memberCount,
                banner: '',
                joined: false,
                posts: []
            }));

            this.store.update(d => {
                if(!d.communities) d.communities = [];
                d.communities.push(...newCommunities);
            });
            this.renderCommunities();
        }        if(btn) Twitter_setButtonLoading(btn, false, '<i class="fas fa-search"></i>');

    } catch(e) {
        if(btn) Twitter_setButtonLoading(btn, false, '<i class="fas fa-search"></i>');
        Twitter_showToast('搜索失败', 'error');
    }

}

async openCommunity(communityId) {
    const data = this.store.get();
    const community = data.communities.find(c => c.id === communityId);
    if(!community) return;

    this.currentCommunityId = communityId;

    // Create community detail page if not exists
    if(!document.getElementById('tCommunityDetail')) {
        const page = document.createElement('div');
        page.id = 'tCommunityDetail';
        page.className = 'sub-page';
        page.style.display = 'none';
        page.style.zIndex = '65';
        page.innerHTML = `
            <div class="sub-header" style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
                <button class="back-btn" id="closeCommunityDetail"><i class="fas fa-arrow-left"></i></button>
                <span class="sub-title" id="communityDetailName">Community</span>
                <div id="tCommunityPostGenBtn" style="cursor:pointer; color:#1d9bf0;"><i class="fas fa-magic"></i></div>
            </div>
            <div id="communityHeader" style="padding:15px; border-bottom:1px solid #eff3f4;"></div>
            <div style="display:flex; border-bottom:1px solid #eff3f4;">
                <div class="t-community-tab active" data-ctab="recommend" style="flex:1; text-align:center; padding:12px; cursor:pointer; font-weight:bold; border-bottom:3px solid #1d9bf0;">推荐</div>
                <div class="t-community-tab" data-ctab="replies" style="flex:1; text-align:center; padding:12px; cursor:pointer; color:#536471;">回复</div>
            </div>
            <div id="communityPosts" style="overflow-y:auto; height:calc(100% - 180px);"></div>
        `;
        document.getElementById('twitterApp').appendChild(page);

const closeCommunityBtn = document.getElementById('closeCommunityDetail');
const newCloseCommunityBtn = closeCommunityBtn.cloneNode(true);
closeCommunityBtn.parentNode.replaceChild(newCloseCommunityBtn, closeCommunityBtn);
newCloseCommunityBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('tCommunityDetail').style.display = 'none';
});

        document.getElementById('tCommunityPostGenBtn').onclick = () => this.generateCommunityPosts();
    }

    // Render community header
    const header = document.getElementById('communityHeader');
    header.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
                <div style="font-weight:bold; font-size:20px;">${community.name}</div>
                <div style="color:#536471; font-size:14px; margin-top:5px;">${community.description || ''}</div>
                <div style="color:#536471; font-size:13px; margin-top:8px;">${community.memberCount} members</div>
            </div>
            <button id="communityJoinBtn" style="padding:8px 16px; border-radius:20px; font-weight:bold; cursor:pointer; ${community.joined ? 'background:white; border:1px solid #cfd9de; color:#0f1419;' : 'background:#0f1419; border:none; color:white;'}">
                ${community.joined ? '已加入' : '加入'}
            </button>
        </div>
    `;

    document.getElementById('communityJoinBtn').onclick = () => {
        this.store.update(d => {
            const c = d.communities.find(x => x.id === communityId);
            if(c) {
                c.joined = !c.joined;
                c.memberCount += c.joined ? 1 : -1;
            }
        });
        this.openCommunity(communityId);
    };

    // Tab switching
    document.querySelectorAll('.t-community-tab').forEach(tab => {
        tab.onclick = () => {
            document.querySelectorAll('.t-community-tab').forEach(t => {
                t.classList.remove('active');
                t.style.borderBottom = 'none';
                t.style.color = '#536471';
            });
            tab.classList.add('active');
            tab.style.borderBottom = '3px solid #1d9bf0';
            tab.style.color = '#000';
            this.renderCommunityPosts(tab.dataset.ctab);
        };
    });

    document.getElementById('communityDetailName').innerText = community.name;
    this.renderCommunityPosts('recommend');
    document.getElementById('tCommunityDetail').style.display = 'flex';
}

async renderCommunityPosts(tab = 'recommend') {
    const container = document.getElementById('communityPosts');
    container.innerHTML = '';

    const data = this.store.get();
    const community = data.communities.find(c => c.id === this.currentCommunityId);
    if(!community) return;

    let posts = community.posts || [];

    if(tab === 'replies') {
        posts = posts.filter(p => p.replies > 0);
    }

    posts.sort((a, b) => b.time - a.time);

    if(posts.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:30px; color:#536471;">暂无内容点击魔法棒生成</div>';
        return;
    }

    for(const p of posts) {
        const div = document.createElement('div');
        div.className = 'tweet-item';
        div.style.borderBottom = '1px solid #eff3f4';

        const processedText = p.text.replace(/([#@]\w+)/g, '<span style="color:#1d9bf0;">$1</span>');

        div.innerHTML = `
            <div class="tweet-avatar" style="background-image:url('${p.authorAvatar || window.Utils.generateDefaultAvatar(p.authorName)}')"></div>
            <div class="tweet-content">
                <div class="tweet-header">
                    <span class="tweet-name">${p.authorName}</span>
                    <span class="tweet-handle">${p.authorHandle}</span>
                    <span class="tweet-time">${this.timeSince(p.time)}</span>
                </div>
                <div class="tweet-text">${processedText}</div>
                <div class="tweet-actions">
                    <div class="t-action-btn"><i class="far fa-comment"></i> <span>${Twitter_formatCount(p.replies)}</span></div>
                    <div class="t-action-btn"><i class="fas fa-retweet"></i> <span>${Twitter_formatCount(p.retweets)}</span></div>
                    <div class="t-action-btn like-btn"><i class="far fa-heart"></i> <span>${Twitter_formatCount(p.likes)}</span></div>
                    <div class="t-action-btn"><i class="far fa-eye"></i> <span>${Twitter_formatCount(p.views || Math.floor(Math.random() * 5000))}</span></div>
                </div>

            </div>
        `;

        div.onclick = () => {
            // 将社群帖子转换为标准推文格式用系统默认详情页打开
            const fakeTweet = {
                id: p.id,
                isAI: true,
                aiName: p.authorName,
                aiHandle: p.authorHandle,
                aiAvatar: p.authorAvatar || window.Utils.generateDefaultAvatar(p.authorName),
                text: p.text,
                time: p.time,
                likes: p.likes || 0,
                retweets: p.retweets || 0,
                replies: (p.comments || []).length,
                views: p.views || Math.floor(Math.random() * 5000),
                images: [],
                comments: (p.comments || []).map(c => ({
                    ...c,
                    likes: c.likes || 0,
                    replies: [],
                    avatar: c.avatar || window.Utils.generateDefaultAvatar(c.name)
                }))
            };
            // 确保推文存在于store中，这样回复才能保存
            this.store.update(d => {
                if(!d.tweets.find(t => t.id === fakeTweet.id)) {
                    d.tweets.push({
                        ...fakeTweet,
                        accountId: '__community_' + (this.currentCommunityId || ''),
                    });
                }
            });

            // ★ 修复：先隐藏社群详情页让推文详情页能正常显示
            const communityDetailPage = document.getElementById('tCommunityDetail');
            if(communityDetailPage) communityDetailPage.style.display = 'none';

            // 保存恢复标记关闭推文详情时恢复社群页
            this._returnToCommunity = true;

            this.openTweetDetail(fakeTweet);
        };


        container.appendChild(div);
    }
}

async openCommunityPostDetail(post) {
    const detail = document.getElementById('tTweetDetail');
    const content = document.getElementById('tDetailContent');
    content.innerHTML = '';

    // ★ 修复：隐藏tTweetDetail自带的底部回复栏用社群自己的
    const defaultReplyBar = detail.querySelector('[style*="padding:10px"]');
    if(defaultReplyBar && defaultReplyBar.querySelector('#tweetReplyInput')) {
        defaultReplyBar.style.display = 'none';
        this._hiddenReplyBar = defaultReplyBar;
    }

    // Main post
    const mainDiv = document.createElement('div');
    mainDiv.className = 'tweet-item';
    mainDiv.style.borderBottom = '1px solid #eff3f4';
    mainDiv.innerHTML = `
        <div class="tweet-avatar" style="background-image:url('${post.authorAvatar}')"></div>
        <div class="tweet-content">
            <div class="tweet-header">
                <span class="tweet-name">${post.authorName}</span>
                <span class="tweet-handle">${post.authorHandle}</span>
            </div>
            <div class="tweet-text" style="font-size:18px; margin:10px 0;">${post.text}</div>
            <div style="color:#536471; font-size:14px; padding:10px 0; border-top:1px solid #eff3f4; border-bottom:1px solid #eff3f4;">
                <span><b>${post.retweets || 0}</b> Retweets</span>
                <span style="margin-left:15px;"><b>${post.likes || 0}</b> Likes</span>
            </div>
        </div>
    `;
    content.appendChild(mainDiv);

    // Comments container
    const commentsDiv = document.createElement('div');
    commentsDiv.id = 'communityCommentsDiv';
    commentsDiv.style.padding = '0 15px';
    content.appendChild(commentsDiv);

    // 渲染评论的函数
    const renderComments = () => {
        commentsDiv.innerHTML = '';
        if(post.comments && post.comments.length > 0) {
            for(const c of post.comments) {
                const div = document.createElement('div');
                div.className = 'tweet-item';
                div.style.borderBottom = '1px solid #eff3f4';
                div.innerHTML = `
                    <div class="tweet-avatar community-comment-avatar"
                         data-cname="${(c.name || '').replace(/"/g, '"')}"
                         data-chandle="${(c.handle || '').replace(/"/g, '"')}"
                         data-cavatar="${(c.avatar || window.Utils.generateDefaultAvatar(c.name)).replace(/"/g, '"')}"
                         style="background-image:url('${c.avatar || window.Utils.generateDefaultAvatar(c.name)}'); cursor:pointer;">
                    </div>
                    <div class="tweet-content">
                        <div class="tweet-header">
                            <span class="tweet-name">${c.name}</span>
                            <span class="tweet-handle">${c.handle}</span>
                            <span class="tweet-time">${this.timeSince(c.time)}</span>
                        </div>
                        <div class="tweet-text">${c.text}</div>
                    </div>
                `;
                commentsDiv.appendChild(div);
            }
            // 绑定头像点击
            commentsDiv.querySelectorAll('.community-comment-avatar').forEach(el => {
                el.onclick = (e) => {
                    e.stopPropagation();
                    this.openCommentProfile(el.dataset.cname, el.dataset.chandle, el.dataset.cavatar);
                };
            });
        } else {
            commentsDiv.innerHTML = '<div style="padding:20px; text-align:center; color:#999;">暂无评论</div>';
        }
    };

    renderComments();

    // 社群专用回复栏（内嵌到content底部）
    const replyBox = document.createElement('div');
    replyBox.style.cssText = 'padding:12px 15px; border-top:1px solid #eff3f4; display:flex; gap:10px; position:sticky; bottom:0; background:var(--tw-bg, white);';
    replyBox.innerHTML = `
        <input id="communityPostReplyInput" style="flex:1; padding:10px 15px; border:1px solid #cfd9de; border-radius:20px; outline:none; font-size:14px;" placeholder="发表评论">
        <button id="communityPostReplyBtn" style="background:#1d9bf0; color:white; border:none; border-radius:20px; padding:8px 16px; font-weight:bold; cursor:pointer;">回复</button>
    `;
    content.appendChild(replyBox);

    // 回复逻辑
    const handleReply = async () => {
        const input = document.getElementById('communityPostReplyInput');
        const text = input.value.trim();
        if(!text) return;

        const replyBtn = document.getElementById('communityPostReplyBtn');
        replyBtn.disabled = true;
        replyBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

        const data = this.store.get();
        const acc = data.accounts.find(a => a.id === data.currentAccountId);

        const newComment = {
            name: acc.name,
            handle: acc.handle,
            text: text,
            time: Date.now(),
            avatar: acc.avatar || window.Utils.generateDefaultAvatar(acc.name)
        };

        // 更新store和本地对象
        this.store.update(d => {
            const community = d.communities.find(c => c.id === this.currentCommunityId);
            if(community) {
                const communityPost = community.posts.find(p => p.id === post.id);
                if(communityPost) {
                    if(!communityPost.comments) communityPost.comments = [];
                    communityPost.comments.push(newComment);
                    communityPost.replies = communityPost.comments.length;
                }
            }
        });

        if(!post.comments) post.comments = [];
        post.comments.push(newComment);
        post.replies = post.comments.length;
        input.value = '';
        renderComments();

        Twitter_showToast('评论发布成功', 'success');

        // AI自动回复
        const community = this.store.get().communities.find(c => c.id === this.currentCommunityId);
        const apiConfig = window.API.getConfig();

        if(apiConfig.chatApiKey) {
            const settings = this.getCurrentSettings();
            const worldSetting = settings.worldSetting || '现代社会';

            const aiPrompt = `【世界观 - 必须遵守】
"${worldSetting}"

【禁止事项】
1. 禁止生成用户本人的回复（用户名:${acc.name}，handle:${acc.handle}）
2. 禁止使用 @me 或 @user 作为handle

社群"${community.name}"中的帖子:
原帖作者: ${post.authorName} (${post.authorHandle})
原帖内容: "${post.text}"

用户 ${acc.name} (${acc.handle}) 评论说: "${text}"

请生成3-6条针对用户这条评论的回复。
包含：原帖作者的回复、社群其他成员的回复、赞同/反驳/吐槽等。
拟人化像真实社群讨论。

返回JSON数组：
[{"name": "用户名", "handle": "@handle", "text": "回复内容", "isAuthor": false}]

isAuthor=true表示是原帖作者回复。只返回JSON。`;

            try {
                const aiRes = await window.API.callAI(aiPrompt, apiConfig);
                const aiReplies = Twitter_safeParseJSON(aiRes, 'array');

                if(Array.isArray(aiReplies) && aiReplies.length > 0) {
                    const filtered = aiReplies.filter(r => {
                        const h = (r.handle || '').toLowerCase();
                        const n = (r.name || '').toLowerCase();
                        return h !== acc.handle.toLowerCase() && h !== '@me' && h !== '@user' && n !== acc.name.toLowerCase();
                    });

                    if(filtered.length > 0) {
                        this.store.update(d => {
                            const c = d.communities.find(x => x.id === this.currentCommunityId);
                            if(c) {
                                const p = c.posts.find(x => x.id === post.id);
                                if(p) {
                                    filtered.forEach(r => {
                                        let rAvatar = window.Utils.generateDefaultAvatar(r.name);
                                        if(r.isAuthor) {
                                            r.name = post.authorName;
                                            r.handle = post.authorHandle;
                                            rAvatar = post.authorAvatar;
                                        }
                                        const newReply = {
                                            name: r.name,
                                            handle: r.handle,
                                            text: r.text,
                                            time: Date.now() + Math.floor(Math.random() * 60000),
                                            avatar: rAvatar
                                        };
                                        p.comments.push(newReply);
                                        post.comments.push(newReply);
                                    });
                                    p.replies = p.comments.length;
                                    post.replies = post.comments.length;
                                }
                            }
                        });

                        renderComments();
                        Twitter_showToast(`收到 ${filtered.length} 条回复`, 'success');
                    }
                }
            } catch(e2) {
                console.error('[CommunityAIReply]', e2);
            }
        }

        replyBtn.disabled = false;
        replyBtn.innerHTML = '回复';
    };

    document.getElementById('communityPostReplyBtn').onclick = handleReply;
    document.getElementById('communityPostReplyInput').onkeydown = (e) => {
        if(e.key === 'Enter') handleReply();
    };

    // 关闭按钮 - ★ 关闭时恢复默认回复栏
    const closeBtn = document.getElementById('closeTweetDetail');
    const newCloseBtn = closeBtn.cloneNode(true);
    closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn);
    newCloseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        // 恢复被隐藏的默认回复栏
        if(this._hiddenReplyBar) {
            this._hiddenReplyBar.style.display = '';
            this._hiddenReplyBar = null;
        }
        detail.style.display = 'none';
    });

    detail.style.display = 'flex';
}



async generateCommunityPosts() {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) {
        Twitter_showToast('请先配置 API Key', 'error');
        return;
    }

    const btn = document.getElementById('tCommunityPostGenBtn');
    Twitter_setButtonLoading(btn, true);

    const data = this.store.get();
    const community = data.communities.find(c => c.id === this.currentCommunityId);
    if(!community) {
        Twitter_setButtonLoading(btn, false, '<i class="fas fa-magic"></i>');
        return;
    }

    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';

    // 获取当前用户信息
    const currentAccount = data.accounts.find(a => a.id === data.currentAccountId);
    const userHandle = currentAccount ? currentAccount.handle : '@me';
    const userName = currentAccount ? currentAccount.name : '用户';

    const prompt = `【世界观 - 必须遵守】
"${worldSetting}"

【禁止事项】
1. 禁止生成用户本人的内容（用户名:${userName}，handle:${userHandle}）
2. 禁止使用 @me 或 @user 作为handle

社群"${community.name}"(${community.description})的成员在讨论。
生成7-10条社群帖子每条帖子3-5条评论。
要求：极度拟人化像真人在社群讨论。
所有内容必须符合世界观"${worldSetting}"。

返回JSON数组：
[
    {
        "authorName": "用户名",
        "authorHandle": "@handle",
        "text": "帖子内容",
        "likes": 100,
        "retweets": 20,
        "comments": [{"name": "评论者", "handle": "@handle", "text": "评论内容"}]
    }
]

只返回JSON数组。`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        const posts = Twitter_safeParseJSON(res, 'array');

        if(!posts || !Array.isArray(posts)) {
            Twitter_showToast('生成失败请重试', 'error');
            Twitter_setButtonLoading(btn, false, '<i class="fas fa-magic"></i>');
            return;
        }

        // 过滤函数
        const filterUser = (item) => {
            if(!item) return true;
            const handle = (item.authorHandle || item.handle || '').toLowerCase();
            const name = (item.authorName || item.name || '').toLowerCase();
            return handle !== userHandle.toLowerCase() &&
                   handle !== '@me' &&
                   handle !== '@user' &&
                   name !== userName.toLowerCase();
        };

        const newPosts = posts.filter(filterUser).map(p => ({
            id: window.Utils.generateId('cpost'),
            authorName: p.authorName,
            authorHandle: p.authorHandle,
            authorAvatar: window.Utils.generateDefaultAvatar(p.authorName),
            text: p.text,
            time: Date.now() - Math.floor(Math.random() * 86400000),
            likes: p.likes || Math.floor(Math.random() * 500),
            retweets: p.retweets || Math.floor(Math.random() * 100),
            replies: (p.comments || []).length,
            views: Math.floor(Math.random() * 5000),
            comments: (p.comments || []).filter(filterUser).map(c => ({
                name: c.name,
                handle: c.handle,
                text: c.text,
                time: Date.now() - Math.floor(Math.random() * 3600000),
                avatar: window.Utils.generateDefaultAvatar(c.name)
            }))
        }));

        this.store.update(d => {
            const c = d.communities.find(x => x.id === this.currentCommunityId);
            if(c) c.posts.push(...newPosts);
        });

        this.renderCommunityPosts('recommend');
        Twitter_showToast(`成功生成 ${newPosts.length} 条帖子`, 'success');

    } catch(e) {
        console.error(e);
        Twitter_showToast('生成失败', 'error');
    } finally {
        Twitter_setButtonLoading(btn, false, '<i class="fas fa-magic"></i>');
    }
}


// ============ NOTIFICATIONS METHODS ============

async renderNotifications() {
    const list = document.getElementById('tNotificationList');
    list.innerHTML = '';

    const data = this.store.get();
    const globalSettings = data.globalSettings || {};
    const syncedAccounts = globalSettings.syncedAccounts || [];
    const isSynced = syncedAccounts.includes(data.currentAccountId) && syncedAccounts.length > 1;

    // 过滤通知：根据账号和互通设置
    let notifications = data.notifications || [];

    if(isSynced) {
        // 互通模式：显示所有互通账号的通知
        notifications = notifications.filter(n => {
            if(!n.accountId) return true; // 旧数据兼容
            return syncedAccounts.includes(n.accountId);
        });
    } else {
        // 独立模式：只显示当前账号的通知
        notifications = notifications.filter(n => {
            if(!n.accountId) return true; // 旧数据兼容
            return n.accountId === data.currentAccountId;
        });
    }

    notifications = notifications.sort((a, b) => b.time - a.time);
    // ↓↓↓ 新增：通知分组 ↓↓↓
    const grouped = [];
    const seen = new Set();
    for(const n of notifications) {
        if(seen.has(n.id)) continue;
        // 尝试找到同类通知进行分组（同类型 + 同目标 + 1小时内）
        const similar = notifications.filter(other =>
            !seen.has(other.id) &&
            other.type === n.type &&
            other.targetText === n.targetText &&
            Math.abs(other.time - n.time) < 3600000 &&
            other.id !== n.id
        );
        if(similar.length > 0) {
            const group = [n, ...similar];
            group.forEach(g => seen.add(g.id));
            grouped.push({
                isGroup: true,
                items: group,
                type: n.type,
                targetText: n.targetText,
                time: n.time,
                read: group.every(g => g.read)
            });
        } else {
            seen.add(n.id);
            grouped.push({ isGroup: false, ...n });
        }
    }
    // ↑↑↑ 新增结束 ↑↑↑

    if(notifications.length === 0) {
        list.innerHTML = `
            <div style="text-align:center; padding:40px; color:#536471;">
                <i class="far fa-bell" style="font-size:48px; margin-bottom:15px; display:block;"></i>
                <div>暂无通知</div>
            </div>
        `;
        return;
    }

    for(const item of grouped) {
        const div = document.createElement('div');
        const isRead = item.isGroup ? item.read : item.read;
        div.style.cssText = `padding:16px; border-bottom:1px solid var(--tw-border); display:flex; gap:12px; cursor:pointer; ${isRead ? '' : 'background:rgba(29,155,240,0.03);'}`;

        if(item.isGroup) {
            // 分组通知
            const names = item.items.map(i => i.fromName);
            const displayNames = names.length > 3
                ? `${names[0]}、${names[1]} 和其他 ${names.length - 2} 人`
                : names.join('、');

            let icon = '', actionText = '';
            switch(item.type) {
                case 'like': icon = '<i class="fas fa-heart" style="color:var(--tw-like);font-size:24px;"></i>'; actionText = '赞了你的推文'; break;
                case 'comment': icon = '<i class="far fa-comment" style="color:var(--tw-accent);font-size:24px;"></i>'; actionText = '评论了你的推文'; break;
                case 'follow': icon = '<i class="fas fa-user" style="color:var(--tw-accent);font-size:24px;"></i>'; actionText = '关注了你'; break;
            }

            div.innerHTML = `
                <div style="width:40px; display:flex; justify-content:center;">${icon}</div>
                <div style="flex:1;">
                    <div class="notif-group-avatars">
                        ${item.items.slice(0, 5).map(i => `<div style="background-image:url('${i.fromAvatar || window.Utils.generateDefaultAvatar(i.fromName)}');"></div>`).join('')}
                    </div>
                    <div><b>${displayNames}</b> ${actionText}</div>
                    ${item.targetText ? `<div style="color:var(--tw-text-secondary); font-size:14px; margin-top:4px;">${item.targetText.substring(0, 80)}</div>` : ''}
                    <div style="color:var(--tw-text-secondary); font-size:12px; margin-top:4px;">${this.timeSince(item.time)}</div>
                </div>
            `;
        } else {
            // 单条通知（保持原逻辑）
            const n = item;
            let icon = '', actionText = '';
            switch(n.type) {
                case 'like': icon = '<i class="fas fa-heart" style="color:var(--tw-like);font-size:24px;"></i>'; actionText = '赞了你的推文'; break;
                case 'comment': icon = '<i class="far fa-comment" style="color:var(--tw-accent);font-size:24px;"></i>'; actionText = '评论了你的推文'; break;
                case 'follow': icon = '<i class="fas fa-user" style="color:var(--tw-accent);font-size:24px;"></i>'; actionText = '关注了你'; break;
                case 'mention': icon = '<i class="fas fa-at" style="color:var(--tw-accent);font-size:24px;"></i>'; actionText = '提到了你'; break;
                case 'quote': icon = '<i class="fas fa-retweet" style="color:var(--tw-retweet);font-size:24px;"></i>'; actionText = '引用了你的推文'; break;
            }

            div.innerHTML = `
                <div style="width:40px; display:flex; justify-content:center;">${icon}</div>
                <div style="flex:1;">
                    <div style="display:flex; align-items:center; gap:8px; margin-bottom:5px;">
                        <div style="width:32px; height:32px; border-radius:50%; background:url('${n.fromAvatar || window.Utils.generateDefaultAvatar(n.fromName)}') center/cover;"></div>
                        <span style="font-weight:bold;">${n.fromName}</span>
                        <span style="color:var(--tw-text-secondary);">${actionText}</span>
                    </div>
                    ${n.targetText ? `<div style="color:var(--tw-text-secondary); font-size:14px;">${n.targetText.substring(0, 80)}</div>` : ''}
                    <div style="color:var(--tw-text-secondary); font-size:12px; margin-top:4px;">${this.timeSince(n.time)}</div>
                </div>
            `;
        }

        div.onclick = () => {
            if(item.isGroup) {
                this.store.update(d => {
                    item.items.forEach(i => {
                        const notif = d.notifications.find(x => x.id === i.id);
                        if(notif) notif.read = true;
                    });
                });
            } else {
                this.store.update(d => {
                    const notif = d.notifications.find(x => x.id === item.id);
                    if(notif) notif.read = true;
                });
            }
            div.style.background = '';
            this.updateNavBadges();
        };

        list.appendChild(div);
    }

}


addNotification(type, fromName, fromHandle, fromAvatar, targetText) {
    const data = this.store.get();
    this.store.update(d => {
        if(!d.notifications) d.notifications = [];
        d.notifications.unshift({
            id: window.Utils.generateId('notif'),
            type: type,
            fromName: fromName,
            fromHandle: fromHandle,
            fromAvatar: fromAvatar || window.Utils.generateDefaultAvatar(fromName),
            targetText: targetText,
            time: Date.now(),
            read: false,
            accountId: data.currentAccountId // 关联当前账号
        });
        // Keep only last 100 notifications
        if(d.notifications.length > 100) d.notifications = d.notifications.slice(0, 100);
    });
    this.updateNavBadges();  // ← 加这一行
}

// 删除推文
deleteTweet(tweetId) {
    this.store.update(d => {
        d.tweets = d.tweets.filter(t => t.id !== tweetId);

        // 同时删除相关的点赞记录
        if(d.userLikes) {
            d.userLikes = d.userLikes.filter(l => l.tweetId !== tweetId);
        }

        // 同时删除相关的转发记录
        if(d.userRetweets) {
            d.userRetweets = d.userRetweets.filter(r => r.tweetId !== tweetId);
        }

        // 同时删除相关的回复记录
        if(d.userReplies) {
            d.userReplies = d.userReplies.filter(r => r.tweetId !== tweetId);
        }
    });

    Twitter_showToast('推文已删除', 'success');
    this.renderHome();

    // 如果在详情页也关闭详情页
    const detail = document.getElementById('tTweetDetail');
    if(detail && detail.style.display !== 'none') {
        detail.style.display = 'none';
    }
}

// 删除评论
deleteComment(tweetId, commentTime, commentName) {
    this.store.update(d => {
        const tweet = d.tweets.find(t => t.id === tweetId);
        if(tweet && tweet.comments) {
            // 递归删除评论（包括嵌套评论）
            const removeComment = (comments) => {
                for(let i = 0; i < comments.length; i++) {
                    if(comments[i].time === commentTime && comments[i].name === commentName) {
                        comments.splice(i, 1);
                        return true;
                    }
                    if(comments[i].replies && comments[i].replies.length > 0) {
                        if(removeComment(comments[i].replies)) return true;
                    }
                }
                return false;
            };

            removeComment(tweet.comments);
            tweet.replies = Math.max(0, (tweet.replies || 0) - 1);
        }
    });

    Twitter_showToast('评论已删除', 'success');
}

async generateMemorySummary() {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) return alert('请先配置 API Key');

    const btn = document.getElementById('tMemorySummaryBtn');
    Twitter_setButtonLoading(btn, true);

    const data = this.store.get();
    const allTweets = data.tweets.slice(0, 50);
    const allDMs = (data.dms || []).map(dm => ({
        participant: dm.participant.name,
        lastMessages: dm.messages.slice(-5).map(m => m.text).join(' | ')
    }));

    // 已有的记忆条目也作为上下文
    const existingMemory = this.getMemoryItems();
    const existingContext = existingMemory.length > 0
        ? `\n【已有记忆】\n${existingMemory.map(m => '· ' + m.text).join('\n')}\n请不要重复已有记忆的内容。`
        : '';

    const prompt = `请总结以下推特活动的重要记忆点：

【最近推文】
${allTweets.map(t => `${t.aiName || '用户'}: ${t.text?.substring(0, 100)}`).join('\n')}

【最近私信】
${allDMs.map(dm => `与${dm.participant}的对话: ${dm.lastMessages}`).join('\n')}
${existingContext}

请用简洁的要点形式总结新的记忆点：
1. 重要事件
2. 关键人物关系变化
3. 值得记住的对话
4. 情感变化

每个要点独占一行每行不超过60字。不要编号。不要重复已有记忆。
返回纯文本。`;

    try {
        const summary = await window.API.callAI(prompt, apiConfig);

        // 按行拆分为记忆条目数组
        const lines = summary.split('\n')
            .map(l => l.replace(/^\d+[\.\、\)\s]+/, '').replace(/^[\-\·\*]\s*/, '').trim())
            .filter(l => l.length > 0);

        const newItems = lines.map(text => ({
            id: window.Utils.generateId('mem'),
            text: text,
            time: Date.now()
        }));

        // 追加到已有记忆（不覆盖）
        this.updateCurrentSettings(s => {
            const existing = Array.isArray(s.memorySummary) ? s.memorySummary : [];
            s.memorySummary = [...existing, ...newItems];
            s.lastSummaryTime = Date.now();
        });

        // 更新预览
        const allItems = this.getMemoryItems();
        const memoryCountEl = document.getElementById('tMemoryCount');
        if(memoryCountEl) memoryCountEl.textContent = allItems.length;
        const previewDiv = document.getElementById('tMemorySummaryPreview');
        if(previewDiv) {
            previewDiv.innerHTML = `<div style="padding:10px; background:var(--tw-bg-secondary); border-radius:10px; margin-top:5px;">
                新增${newItems.length}条记忆，共${allItems.length}条<br>
                ${newItems.slice(0, 3).map(m => '· ' + m.text.substring(0, 50)).join('<br>')}
            </div>`;
        }

        Twitter_showToast(`成功生成 ${newItems.length} 条记忆`, 'success');

    } catch(e) {
        console.error(e);
        Twitter_showToast('生成失败', 'error');
    } finally {
        Twitter_setButtonLoading(btn, false, '🔮 AI生成记忆总结');
    }
}
// 获取记忆条目（兼容旧字符串格式）
getMemoryItems() {
    const settings = this.getCurrentSettings();
    const raw = settings.memorySummary;
    if(!raw) return [];
    if(Array.isArray(raw)) return raw;
    // 兼容旧的字符串格式：按行拆分为数组
    if(typeof raw === 'string') {
        const lines = raw.split('\n').map(l => l.replace(/^\d+[\.\、\)\s]+/, '').replace(/^[\-\·\*]\s*/, '').trim()).filter(l => l.length > 0);
        const items = lines.map(text => ({
            id: window.Utils.generateId('mem'),
            text: text,
            time: Date.now()
        }));
        // 自动迁移：把旧字符串转为数组保存
        this.updateCurrentSettings(s => { s.memorySummary = items; });
        return items;
    }
    return [];
}

// 清除所有推特数据
clearAllData() {
    if(!confirm('⚠️ 确定要清除所有推特数据吗？\n\n将清除：推文、私信、通知、社群、书签、草稿、记忆总结等\n保留：账号信息、世界观设定、角色绑定\n\n此操作不可撤销！')) return;
    if(!confirm('再次确认：真的要清除所有数据吗？')) return;

    const data = this.store.get();
    const currentAccountId = data.currentAccountId;

    this.store.update(d => {
        // 清除推文
        d.tweets = [];
        // 清除私信
        d.dms = [];
        // 清除通知
        d.notifications = [];
        // 清除社群
        d.communities = [];
        // 清除书签
        d.bookmarks = [];
        // 清除草稿
        d.drafts = [];
        // 清除用户行为记录
        d.userReplies = [];
        d.userLikes = [];
        d.userRetweets = [];
        // 清除角色主页数据
        d.profileReplies = [];
        d.profileLiked = [];
        d.profileInfos = {};
        // 清除搜索历史
        d.searchHistory = [];
        // 清除热搜缓存
        d.cachedTrends = [];
        // 清除屏蔽/静音
        d.blockedUsers = [];
        d.mutedUsers = [];
        // 清除粉丝变化
        d.followerDeltas = {};
        // 清除投票记录
        d.polls = {};
        d.pollVotes = {};
        // 清除列表
        d.lists = [];
        // 清除已清理标记（下次可重新清理）
        d._profileDataCleaned = false;

        // 清除所有账号的记忆总结
        if(d.accountSettings) {
            for(const accId in d.accountSettings) {
                if(d.accountSettings[accId]) {
                    d.accountSettings[accId].memorySummary = [];
                    d.accountSettings[accId].lastSummaryTime = null;
                }
            }
        }

        // 重置账号粉丝/关注数为初始值
        d.accounts.forEach(acc => {
            acc.followers = 0;
            acc.following = 0;
        });
    });

    // 关闭设置页面
    const settingsPage = document.getElementById('tSettingsPage');
    if(settingsPage) settingsPage.style.display = 'none';

    // 刷新首页
    this.renderHome();
    this.updateNavBadges();
    this.updateHeaderAvatar();

    Twitter_showToast('所有推特数据已清除', 'success');
}

// 记忆管理器
openMemoryManager() {
    const existing = document.getElementById('tMemoryManagerPage');
    if(existing) existing.remove();

    const page = document.createElement('div');
    page.id = 'tMemoryManagerPage';
    page.className = 'sub-page';
    page.style.cssText = 'display:flex; z-index:620;';
    page.innerHTML = `
        <div class="sub-header" style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
            <button class="back-btn" id="closeMemoryManager"><i class="fas fa-arrow-left"></i></button>
            <span class="sub-title">记忆管理</span>
            <div style="display:flex; gap:8px;">
                <button id="memoryAddBtn" style="background:var(--tw-accent); color:white; border:none; border-radius:50%; width:32px; height:32px; cursor:pointer; display:flex; justify-content:center; align-items:center;" title="添加记忆">
                    <i class="fas fa-plus"></i>
                </button>
            </div>
        </div>
        <div style="padding:10px 15px; border-bottom:1px solid var(--tw-border); display:flex; justify-content:space-between; align-items:center; background:var(--tw-bg-secondary);">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:14px;">
                <input type="checkbox" id="memorySelectAll" style="width:18px; height:18px;">
                <span>全选</span>
            </label>
            <button id="memoryBulkDeleteBtn" style="padding:6px 14px; border:1px solid #f4212e; border-radius:20px; background:none; color:#f4212e; cursor:pointer; font-size:13px; font-weight:600; display:none;">
                <i class="fas fa-trash" style="margin-right:4px;"></i>删除选中
            </button>
        </div>
        <div style="flex:1; overflow-y:auto;" id="memoryItemsList"></div>
        <div style="padding:12px 15px; border-top:1px solid var(--tw-border); text-align:center; color:var(--tw-text-secondary); font-size:13px;" id="memoryFooter">共 0 条记忆</div>
    `;

    document.getElementById('twitterApp').appendChild(page);

    document.getElementById('closeMemoryManager').onclick = () => {
        page.remove();
        // 如果设置页打开着刷新预览
        const previewDiv = document.getElementById('tMemorySummaryPreview');
        if(previewDiv) {
            const items = this.getMemoryItems();
            const countEl = document.getElementById('tMemoryCount');
            if(countEl) countEl.textContent = items.length;
            if(items.length > 0) {
                previewDiv.innerHTML = `<div style="padding:10px; background:var(--tw-bg-secondary); border-radius:10px; margin-top:5px;">
                    最近${Math.min(3, items.length)}条：<br>
                    ${items.slice(0, 3).map(m => '· ' + m.text.substring(0, 50) + (m.text.length > 50 ? '...' : '')).join('<br>')}
                    ${items.length > 3 ? '<br><span style="color:var(--tw-accent);">...还有' + (items.length - 3) + '条</span>' : ''}
                </div>`;
            } else {
                previewDiv.innerHTML = '';
            }
        }
    };

    document.getElementById('memoryAddBtn').onclick = () => {
        const text = prompt('输入新的记忆内容：');
        if(!text || !text.trim()) return;
        this.updateCurrentSettings(s => {
            if(!Array.isArray(s.memorySummary)) s.memorySummary = [];
            s.memorySummary.push({
                id: window.Utils.generateId('mem'),
                text: text.trim(),
                time: Date.now()
            });
        });
        this.renderMemoryItems();
        Twitter_showToast('记忆已添加', 'success');
    };

    // 全选
    document.getElementById('memorySelectAll').onchange = (e) => {
        const checked = e.target.checked;
        document.querySelectorAll('.memory-item-checkbox').forEach(cb => { cb.checked = checked; });
        this.updateBulkDeleteBtn();
    };

    // 批量删除
    document.getElementById('memoryBulkDeleteBtn').onclick = () => {
        const selected = [];
        document.querySelectorAll('.memory-item-checkbox:checked').forEach(cb => {
            selected.push(cb.dataset.memId);
        });
        if(selected.length === 0) return;
        if(!confirm(`确定删除选中的 ${selected.length} 条记忆？`)) return;
        this.updateCurrentSettings(s => {
            if(!Array.isArray(s.memorySummary)) s.memorySummary = [];
            s.memorySummary = s.memorySummary.filter(m => !selected.includes(m.id));
        });
        document.getElementById('memorySelectAll').checked = false;
        this.renderMemoryItems();
        Twitter_showToast(`已删除 ${selected.length} 条记忆`, 'success');
    };

    this.renderMemoryItems();
}

renderMemoryItems() {
    const container = document.getElementById('memoryItemsList');
    if(!container) return;
    container.innerHTML = '';

    const items = this.getMemoryItems();
    const footer = document.getElementById('memoryFooter');
    if(footer) footer.textContent = `共 ${items.length} 条记忆`;

    if(items.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:50px 20px; color:var(--tw-text-secondary);">
                <i class="fas fa-brain" style="font-size:48px; display:block; margin-bottom:15px; opacity:0.4;"></i>
                <div style="font-weight:700; margin-bottom:8px;">暂无记忆</div>
                <div style="font-size:14px;">点击右上角 + 手动添加或使用AI生成</div>
            </div>
        `;
        return;
    }

    // 按时间倒序
    const sorted = [...items].sort((a, b) => (b.time || 0) - (a.time || 0));

    sorted.forEach(item => {
        const div = document.createElement('div');
        div.className = 'memory-item';
        div.style.cssText = 'display:flex; align-items:flex-start; gap:10px; padding:14px 15px; border-bottom:1px solid var(--tw-border); transition:background 0.15s;';

        div.innerHTML = `
            <input type="checkbox" class="memory-item-checkbox" data-mem-id="${item.id}" style="width:18px; height:18px; margin-top:3px; flex-shrink:0; cursor:pointer;">
            <div style="flex:1; min-width:0;">
                <div class="memory-text" style="font-size:15px; line-height:1.5; word-break:break-word;">${item.text}</div>
                <div style="font-size:12px; color:var(--tw-text-secondary); margin-top:6px;">
                    ${item.time ? this.timeSince(item.time) : '未知时间'}
                </div>
            </div>
            <div style="display:flex; gap:6px; flex-shrink:0;">
                <button class="mem-edit-btn" data-mem-id="${item.id}" style="padding:6px 10px; border:1px solid var(--tw-border); border-radius:8px; background:none; cursor:pointer; font-size:12px; color:var(--tw-accent);" title="编辑">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="mem-delete-btn" data-mem-id="${item.id}" style="padding:6px 10px; border:1px solid #f4212e; border-radius:8px; background:none; cursor:pointer; font-size:12px; color:#f4212e;" title="删除">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;

        // 复选框变化 → 更新批量删除按钮
        div.querySelector('.memory-item-checkbox').onchange = () => this.updateBulkDeleteBtn();

        // 编辑
        div.querySelector('.mem-edit-btn').onclick = (e) => {
            e.stopPropagation();
            const newText = prompt('编辑记忆内容：', item.text);
            if(newText === null) return;
            if(!newText.trim()) {
                Twitter_showToast('内容不能为空', 'error');
                return;
            }
            this.updateCurrentSettings(s => {
                if(!Array.isArray(s.memorySummary)) return;
                const target = s.memorySummary.find(m => m.id === item.id);
                if(target) {
                    target.text = newText.trim();
                    target.editedAt = Date.now();
                }
            });
            this.renderMemoryItems();
            Twitter_showToast('记忆已更新', 'success');
        };

        // 删除
        div.querySelector('.mem-delete-btn').onclick = (e) => {
            e.stopPropagation();
            if(!confirm('确定删除这条记忆？')) return;
            this.updateCurrentSettings(s => {
                if(!Array.isArray(s.memorySummary)) return;
                s.memorySummary = s.memorySummary.filter(m => m.id !== item.id);
            });
            this.renderMemoryItems();
            Twitter_showToast('记忆已删除', 'success');
        };

        container.appendChild(div);
    });
}

updateBulkDeleteBtn() {
    const selected = document.querySelectorAll('.memory-item-checkbox:checked').length;
    const btn = document.getElementById('memoryBulkDeleteBtn');
    if(btn) {
        if(selected > 0) {
            btn.style.display = 'inline-flex';
            btn.innerHTML = `<i class="fas fa-trash" style="margin-right:4px;"></i>删除选中 (${selected})`;
        } else {
            btn.style.display = 'none';
        }
    }
}

async openProfileReplyDetail(reply, profileData, profileAvatar) {
    const detail = document.getElementById('tTweetDetail');
    const content = document.getElementById('tDetailContent');
    content.innerHTML = '';

    const ot = reply.originalTweet;

    // 原推文
    const originalDiv = document.createElement('div');
    originalDiv.style.cssText = 'border-bottom:1px solid #eff3f4; padding:15px;';
    originalDiv.innerHTML = `
        <div style="display:flex; gap:12px;">
            <div style="width:48px; height:48px; border-radius:50%; background:url('${ot.authorAvatar}') center/cover; flex-shrink:0; cursor:pointer;" onclick="window.TwitterApp.renderProfile({name:'${ot.authorName}', handle:'${ot.authorHandle}', avatar:'${ot.authorAvatar}', bio:''})"></div>
            <div style="flex:1;">
                <div style="display:flex; align-items:center; gap:5px;">
                    <span style="font-weight:bold;">${ot.authorName}</span>
                    <span style="color:#536471;">${ot.authorHandle}</span>
                    <span style="color:#536471;">· ${this.timeSince(ot.time)}</span>
                </div>
                <div style="margin-top:8px; font-size:17px;">${ot.text}</div>
                <div style="display:flex; gap:20px; margin-top:12px; padding-top:12px; border-top:1px solid #eff3f4; font-size:14px; color:#536471;">
                    <span><b>${(ot.comments || []).length}</b> 回复</span>
                    <span><b>${ot.retweets || 0}</b> 转发</span>
                    <span><b>${ot.likes || 0}</b> 点赞</span>
                    <span><b>${ot.views || 0}</b> 浏览</span>
                </div>
            </div>
        </div>
    `;
    content.appendChild(originalDiv);

    // 分隔标签
    const divider1 = document.createElement('div');
    divider1.style.cssText = 'padding:10px 15px; background:#f7f9f9; font-size:13px; font-weight:bold; color:#536471; border-bottom:1px solid #eff3f4;';
    divider1.innerHTML = `<i class="fas fa-reply" style="margin-right:5px;"></i>${profileData.name} 的回复`;
    content.appendChild(divider1);

    // 角色的回复
    const replyDiv = document.createElement('div');
    replyDiv.style.cssText = 'padding:15px; border-bottom:1px solid #eff3f4;';
    replyDiv.innerHTML = `
        <div style="display:flex; gap:12px;">
            <div style="width:40px; height:40px; border-radius:50%; background:url('${profileAvatar}') center/cover; flex-shrink:0;"></div>
            <div style="flex:1;">
                <div style="display:flex; align-items:center; gap:5px;">
                    <span style="font-weight:bold;">${profileData.name}</span>
                    <span style="color:#536471;">${profileData.handle}</span>
                    <span style="color:#536471;">· ${this.timeSince(reply.time)}</span>
                </div>
                <div style="color:#536471; font-size:13px;">回复 <span style="color:#1d9bf0;">${ot.authorHandle}</span></div>
                <div style="margin-top:5px;">${reply.replyText}</div>
            </div>
        </div>
    `;
    content.appendChild(replyDiv);

    // 回复的评论
    if(reply.replyComments && reply.replyComments.length > 0) {
        const divider2 = document.createElement('div');
        divider2.style.cssText = 'padding:8px 15px; font-size:12px; color:#536471; border-bottom:1px solid #eff3f4;';
        divider2.innerHTML = `${reply.replyComments.length} 条回复`;
        content.appendChild(divider2);

        for(const c of reply.replyComments) {
            const cDiv = document.createElement('div');
            cDiv.style.cssText = 'padding:12px 15px; border-bottom:1px solid #eff3f4; margin-left:20px;';
            cDiv.innerHTML = `
                <div style="display:flex; gap:10px;">
                    <div style="width:32px; height:32px; border-radius:50%; background:url('${c.avatar}') center/cover; flex-shrink:0;"></div>
                    <div style="flex:1;">
                        <div style="display:flex; align-items:center; gap:5px;">
                            <span style="font-weight:bold; font-size:14px;">${c.name}</span>
                            <span style="color:#536471; font-size:13px;">${c.handle}</span>
                        </div>
                        <div style="margin-top:3px; font-size:14px;">${c.text}</div>
                        <div style="display:flex; gap:15px; margin-top:8px; font-size:12px; color:#536471;">
                            <span><i class="far fa-heart"></i> ${c.likes || 0}</span>
                        </div>
                    </div>
                </div>
            `;
            content.appendChild(cDiv);
        }
    }

    // 原推文的评论
    if(ot.comments && ot.comments.length > 0) {
        const divider3 = document.createElement('div');
        divider3.style.cssText = 'padding:10px 15px; background:#f7f9f9; font-size:13px; font-weight:bold; color:#536471; border-bottom:1px solid #eff3f4;';
        divider3.innerHTML = `<i class="far fa-comment" style="margin-right:5px;"></i>原推文的其他回复 (${ot.comments.length})`;
        content.appendChild(divider3);

        for(const c of ot.comments) {
            const cDiv = document.createElement('div');
            cDiv.style.cssText = 'padding:12px 15px; border-bottom:1px solid #eff3f4;';
            cDiv.innerHTML = `
                <div style="display:flex; gap:10px;">
                    <div style="width:36px; height:36px; border-radius:50%; background:url('${c.avatar}') center/cover; flex-shrink:0;"></div>
                    <div style="flex:1;">
                        <div style="display:flex; align-items:center; gap:5px;">
                            <span style="font-weight:bold; font-size:14px;">${c.name}</span>
                            <span style="color:#536471; font-size:13px;">${c.handle}</span>
                        </div>
                        <div style="margin-top:3px;">${c.text}</div>
                        <div style="display:flex; gap:15px; margin-top:8px; font-size:12px; color:#536471;">
                            <span><i class="far fa-heart"></i> ${c.likes || 0}</span>
                        </div>
                    </div>
                </div>
            `;
            content.appendChild(cDiv);
        }
    }

    // 关闭按钮
    const closeBtn = document.getElementById('closeTweetDetail');
    const newCloseBtn = closeBtn.cloneNode(true);
    closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn);
    newCloseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        detail.style.display = 'none';
    });

    detail.style.display = 'flex';
}

async openProfileLikedDetail(liked, profileData) {
    const t = liked.tweet;

    // 构造为标准推文格式然后用openTweetDetail打开
    const fakeTweet = {
        id: t.id,
        isAI: true,
        aiName: t.authorName,
        aiHandle: t.authorHandle,
        aiAvatar: t.authorAvatar,
        text: t.text,
        time: t.time,
        likes: t.likes || 0,
        retweets: t.retweets || 0,
        replies: (t.comments || []).length,
        views: t.views || 0,
        images: [],
        comments: (t.comments || []).map(c => ({
            ...c,
            likes: c.likes || 0,
            replies: []
        }))
    };

    this.openTweetDetail(fakeTweet);
}
openCommentProfile(name, handle, avatar) {
    if(!handle) handle = '@' + (name || 'unknown').replace(/\s/g, '_');
    if(!handle.startsWith('@')) handle = '@' + handle;
    const savedInfo = (this.store.get().profileInfos || {})[handle];
    this.renderProfile({
        name: savedInfo ? savedInfo.name : name,
        handle: handle,
        avatar: savedInfo ? savedInfo.avatar : (avatar || window.Utils.generateDefaultAvatar(name)),
        bio: savedInfo ? savedInfo.bio : '',
        followers: savedInfo ? savedInfo.followers : 0,
        following: savedInfo ? savedInfo.following : 0
    });
}

async openTweetById(tweetId) {
    const data = this.store.get();
    const tweet = data.tweets.find(t => t.id === tweetId);
    if(tweet) {
        this.openTweetDetail(tweet);
    }
}

renderBlockedList() {
    const container = document.getElementById('tBlockedList');
    if(!container) return;
    const data = this.store.get();
    const blocked = data.blockedUsers || [];
    const muted = data.mutedUsers || [];

    if(blocked.length === 0 && muted.length === 0) {
        container.innerHTML = '<div style="color:var(--tw-text-secondary); font-size:13px;">暂无屏蔽或静音的用户</div>';
        return;
    }

    container.innerHTML = '';
    [...blocked.map(h => ({handle: h, type: '屏蔽'})), ...muted.map(h => ({handle: h, type: '静音'}))].forEach(item => {
        const div = document.createElement('div');
        div.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid var(--tw-border);';
        div.innerHTML = `
            <div>
                <span style="font-weight:600;">${item.handle}</span>
                <span style="font-size:12px; color:${item.type === '屏蔽' ? '#f4212e' : 'var(--tw-text-secondary)'}; margin-left:8px;">${item.type}</span>
            </div>
            <button onclick="window.TwitterApp.${item.type === '屏蔽' ? 'unblockUser' : 'unmuteUser'}('${item.handle}'); window.TwitterApp.renderBlockedList();"
                style="padding:6px 12px; border:1px solid var(--tw-border); border-radius:20px; background:none; cursor:pointer; font-size:13px; color:var(--tw-accent);">解除</button>
        `;
        container.appendChild(div);
    });
}

unmuteUser(handle) {
    this.store.update(d => {
        d.mutedUsers = (d.mutedUsers || []).filter(h => h !== handle);
    });
    Twitter_showToast(`已取消静音 ${handle}`, 'info');
}

regenerateLastDM() {
    if(!confirm('确定要删除最后一条消息并重新生成吗？')) return;

    this.store.update(d => {
        const dm = d.dms.find(x => x.id === this.currentDmId);
        if(dm && dm.messages.length > 0) {
            // 移除最后一条消息
            dm.messages.pop();
        }
    });

    // 重新渲染（去掉被删除的消息）
    this.renderDMMessages();

    // 立即触发生成
    this.generateDMReply();
}

    // 新增：专门针对用户刚发表的那条评论触发网友的反击/附和/回复互动
/*
   📍 位置：class TwitterApp -> triggerReplyInteraction
   🛠️ 操作：完全替换旧方法
*/
async triggerReplyInteraction(originalTweet, userReplyText, userReplyId) {
    const apiConfig = window.API.getConfig();
    if(!apiConfig.chatApiKey) return;

    const data = this.store.get();
    const acc = data.accounts.find(a => a.id === data.currentAccountId);
    const settings = this.getCurrentSettings();
    const worldSetting = settings.worldSetting || '现代社会';
    const forbiddenInfo = this.getAllAccountForbiddenInfo();

    // 判断是否推主本尊（这里假设 AI Handle 匹配上的就是本尊）
    let targetHandle = originalTweet.aiHandle;
    let targetName = originalTweet.aiName;

    // 🔴 核心修复：尝试获取推主的 QQ 人设
    const qqInfo = await this.getQQPersonaByHandle(targetHandle);

    let personaContext = "";
    if (qqInfo) {
        targetName = qqInfo.name; // 修正名字
        personaContext = `
【原推主身份信息 (必须严格扮演)】
真名：${qqInfo.name}
人设：${qqInfo.persona}
${qqInfo.memory ? `相关记忆：${qqInfo.memory}` : ''}
`;
    }

    const isOP = (originalTweet.accountId === data.currentAccountId) ||
                 (targetHandle && acc.handle && targetHandle.toLowerCase() === acc.handle.toLowerCase());

    const prompt = `【世界观】"${worldSetting}"

【推文情境】
推文: "${originalTweet.text}"
推主: ${targetName} (${targetHandle})
${personaContext}

用户（${acc.name}）评论说: "${userReplyText}"

【任务】
生成 2-5 条针对用户这条评论的后续回复。
如果是推主(${targetName})亲自回复，**必须严格符合上述人设和记忆**！不能 OOC。
如果是路人回复请模拟真实网友语气。

不允许出现用户：${forbiddenInfo.accountDetails}。

返回JSON数组:
[{"name": "用户名", "handle": "@handle", "text": "回复内容", "isAuthor": false}]
"isAuthor": true 表示是推主本尊回复。`;

    try {
         const res = await window.API.callAI(prompt, apiConfig);
         const replies = Twitter_safeParseJSON(res, 'array');

         if(Array.isArray(replies) && replies.length > 0) {
             this.store.update(d => {
                  const tweet = d.tweets.find(x => x.id === originalTweet.id);
                  if (tweet) {
                      let userCommentFound = null;
                      const findComment = (cmts) => {
                           for (let c of cmts) {
                               if (c.id === userReplyId || (c.name === acc.name && c.text === userReplyText)) {
                                   userCommentFound = c;
                                   return;
                               }
                               if (c.replies) findComment(c.replies);
                           }
                      };
                      findComment(tweet.comments || []);

                      if (userCommentFound) {
                          if (!userCommentFound.replies) userCommentFound.replies = [];
                          replies.forEach(r => {
                               if(r.handle.toLowerCase() === acc.handle.toLowerCase()) return;

                               let avatar = window.Utils.generateDefaultAvatar(r.name);

                               // 🔴 如果是本尊回复强制使用 QQ 头像/名字
                               if(r.isAuthor) {
                                   if(qqInfo) {
                                       avatar = qqInfo.avatar;
                                       r.name = qqInfo.name;
                                   } else if(originalTweet.aiAvatar) {
                                       avatar = originalTweet.aiAvatar;
                                       r.name = originalTweet.aiName || r.name;
                                   }
                                   r.handle = targetHandle; // 强制修正 Handle
                               }

                               userCommentFound.replies.push({
                                    id: window.Utils.generateId('reply2'),
                                    name: r.name,
                                    handle: r.handle,
                                    text: r.text,
                                    time: Date.now() + Math.floor(Math.random() * 5000),
                                    avatar: avatar,
                                    likes: Math.floor(Math.random() * 10),
                                    replies: []
                               });
                               tweet.replies++;
                          });
                      }
                  }
             });
             Twitter_showToast('收到新回复', 'success');
         }
    } catch (e) {
         console.error('AI Reply Error:', e);
    }
}


}

window.TwitterApp = new TwitterApp();
