/* ============================================================
   Phone Check App - 查手机功能 (v3)
   ============================================================ */

(function () {
    'use strict';

    const PC_STORAGE_KEY = 'phoneCheck_data';
    const APP_MAP = {
        qq: 'pcQQPage',
        screentime: 'pcScreenTimePage',
        accounting: 'pcAccountingPage',
        notes: 'pcNotesPage',
        diary: 'pcDiaryPage',
        browser: 'pcBrowserPage',
        photos: 'pcPhotosPage',
        offline: 'pcOfflinePage'
    };

    /* ── 身份能力配置 ── */
    const IDENTITY_CONFIG = {
        cat: {
            emoji: '🐱', label: '小猫',
            desc: '安静灵巧能钻进狭小空间但够不到高处',
            abilities: ['squeeze', 'silent', 'night_vision'],
            limits: ['no_high', 'no_heavy', 'no_read'],
            traceType: '猫毛',
            traceMult: 0.5,
            energyName: '体力',
            maxEnergy: 80,
            actionCost: 5,
            canReach: ['low', 'medium', 'hidden', 'narrow'],
            cantReach: ['high'],
            specialDiscover: 'shiny',
            flavorPrefix: '你轻轻跳上去用小爪子拨弄着——'
        },
        dog: {
            emoji: '🐶', label: '小狗',
            desc: '嗅觉灵敏能闻出隐藏物品但动静较大',
            abilities: ['smell', 'dig', 'loyal_sense'],
            limits: ['noisy', 'no_read', 'no_delicate'],
            traceType: '爪印和口水',
            traceMult: 1.2,
            energyName: '体力',
            maxEnergy: 100,
            actionCost: 6,
            canReach: ['low', 'medium', 'hidden', 'buried'],
            cantReach: ['high', 'narrow'],
            specialDiscover: 'scent',
            flavorPrefix: '你凑近使劲嗅了嗅尾巴不自觉地摇了起来——'
        },
        human: {
            emoji: '🧑', label: '本人',
            desc: '什么都能做但痕迹最重最容易被发现',
            abilities: ['read', 'tool', 'strength', 'unlock'],
            limits: [],
            traceType: '指纹和位移痕迹',
            traceMult: 1.8,
            energyName: '专注力',
            maxEnergy: 120,
            actionCost: 4,
            canReach: ['low', 'medium', 'high', 'hidden', 'locked'],
            cantReach: ['narrow'],
            specialDiscover: null,
            flavorPrefix: '你小心翼翼地伸出手——'
        },
        ghost: {
            emoji: '👻', label: '灵体',
            desc: '可穿越障碍读取记忆残影但灵力有限',
            abilities: ['phase', 'memory_read', 'invisible'],
            limits: ['no_touch', 'energy_drain'],
            traceType: '温度骤降痕迹',
            traceMult: 0.2,
            energyName: '灵力',
            maxEnergy: 60,
            actionCost: 10,
            canReach: ['low', 'medium', 'high', 'hidden', 'locked', 'narrow', 'buried', 'sealed'],
            cantReach: [],
            specialDiscover: 'memory',
            flavorPrefix: '你的灵体缓缓渗透进去过去的画面开始浮现——'
        }
    };

    /* ── 所有可选能力池（用于自定义身份） ── */
    const ALL_ABILITIES = {
        squeeze:     { emoji: '🐈', label: '钻入', desc: '能钻进狭小空间' },
        silent:      { emoji: '🤫', label: '静音', desc: '行动几乎无声' },
        night_vision:{ emoji: '🌙', label: '夜视', desc: '黑暗中也能看清' },
        smell:       { emoji: '👃', label: '嗅觉', desc: '闻出隐藏物品气味' },
        dig:         { emoji: '🐾', label: '刨掘', desc: '能刨开土壤地面' },
        loyal_sense: { emoji: '❤️', label: '忠诚感知', desc: '感知主人情绪' },
        read:        { emoji: '📖', label: '阅读', desc: '能阅读文字内容' },
        tool:        { emoji: '🔧', label: '工具', desc: '能使用工具辅助' },
        strength:    { emoji: '💪', label: '力量', desc: '搬开重物' },
        unlock:      { emoji: '🔓', label: '撬锁', desc: '打开上锁的东西' },
        phase:       { emoji: '✨', label: '穿透', desc: '穿越物理障碍' },
        memory_read: { emoji: '🔮', label: '记忆读取', desc: '读取物品承载的记忆' },
        invisible:   { emoji: '👤', label: '隐身', desc: '不会被直接看到' }
    };

    const ALL_REACH_OPTIONS = {
        low:    { emoji: '📍', label: '低处' },
        medium: { emoji: '📏', label: '中等' },
        high:   { emoji: '📐', label: '高处' },
        hidden: { emoji: '🙈', label: '隐蔽' },
        narrow: { emoji: '🕳️', label: '狭窄' },
        buried: { emoji: '⛏️', label: '埋藏' },
        locked: { emoji: '🔒', label: '上锁' },
        sealed: { emoji: '📦', label: '封存' }
    };

    /* ── 交互动作类型 ── */
    const ACTION_TYPES = {
        look:      { emoji: '👁️',  label: '查看',     traceCost: 0, requires: [] },
        open:      { emoji: '📂',  label: '打开',     traceCost: 2, requires: [] },
        flip:      { emoji: '🔄',  label: '翻找',     traceCost: 4, requires: [] },
        smell:     { emoji: '👃',  label: '嗅闻',     traceCost: 0, requires: ['smell'] },
        shake:     { emoji: '🫨',  label: '摇晃',     traceCost: 3, requires: [] },
        move:      { emoji: '💪',  label: '搬开',     traceCost: 5, requires: ['strength'] },
        squeeze:   { emoji: '🐈',  label: '钻入',     traceCost: 1, requires: ['squeeze'] },
        dig:       { emoji: '🐾',  label: '刨开',     traceCost: 4, requires: ['dig'] },
        read:      { emoji: '📖',  label: '阅读',     traceCost: 1, requires: ['read'] },
        phase:     { emoji: '✨',  label: '灵视',     traceCost: 0, requires: ['phase'] },
        memory:    { emoji: '🔮',  label: '记忆读取', traceCost: 0, requires: ['memory_read'] },
        unlock:    { emoji: '🔓',  label: '撬锁',     traceCost: 6, requires: ['unlock'] },
        underside: { emoji: '⬇️',  label: '查看底部', traceCost: 3, requires: [] }
    };
/* ══════════════════════════════════════════════════════════
   反向查手机 — 全应用适配器（完整增强版）
   ══════════════════════════════════════════════════════════ */

const REVERSE_APP_ADAPTERS = {
    cw:        { read: readUserCW,        write: writeUserCW },
    qq:        { read: readUserQQ,        write: writeUserQQ },
    twitter:   { read: readUserTwitter,   write: writeUserTwitter },
    instagram: { read: readUserInstagram, write: writeUserInstagram },
    couple:    { read: readUserCouple,    write: writeUserCouple },
    fanfic:    { read: readUserFanfic,    write: writeUserFanfic },
    forum:     { read: readUserForum,     write: writeUserForum },
    shop:      { read: readUserShop,      write: writeUserShop },
    birthday:  { read: readUserBirthday,  write: writeUserBirthday },
};

/* ════════════ QQ 适配器 ════════════ */
async function readUserQQ(charId) {
    try {
        let data = await window.getLatestQQData();

        const user = data.user || {};
        const allFriends = data.friends || {};
        const allMessages = data.messages || {};
        const moments = data.moments || [];
        const wallet = data.wallet || {};
        const accounts = data.accounts || [];
        const currentAccountId = data.currentAccountId || 'acc_default';
        const accountFriendList = data.accountFriendList || {};
        const accountMessages = data.accountMessages || {};
        const accountMoments = data.accountMoments || {};
        const accountFriendData = data.accountFriendData || {};

        // ╔══════════════════════════════════════════════════════╗
        // ║  🎭 核心逻辑：找到该角色属于哪个面具                  ║
        // ╚══════════════════════════════════════════════════════╝
        let targetAccountId = null;
        let targetAccount = null;

        // 遍历所有面具的好友列表找到包含当前角色的面具
        for (const [accId, friendIds] of Object.entries(accountFriendList)) {
            if (Array.isArray(friendIds) && friendIds.includes(charId)) {
                // 找到了！这个面具拥有该角色
                if (!targetAccountId) {
                    targetAccountId = accId;
                }
                // 如果当前激活的面具也拥有该角色优先使用当前面具
                if (accId === currentAccountId) {
                    targetAccountId = accId;
                    break;
                }
            }
        }

        // 如果没找到（兼容旧数据），使用当前激活的面具
        if (!targetAccountId) {
            targetAccountId = currentAccountId;
        }

        // 获取目标面具的详细信息
        targetAccount = accounts.find(a => a.id === targetAccountId);
        if (!targetAccount) {
            // 兜底：使用 user 对象
            targetAccount = {
                id: targetAccountId,
                name: user.name || '用户',
                qq: user.qq || '888888',
                signature: user.signature || '',
                avatar: user.avatar || ''
            };
        }

        // ╔══════════════════════════════════════════════════════╗
        // ║  🔒 隔离数据：只读取该面具分区下的数据                ║
        // ╚══════════════════════════════════════════════════════╝

        // 该面具下的好友ID列表
        const myFriendIds = accountFriendList[targetAccountId] || [];

        // 该面具下的消息分区（优先从分区读兜底从顶层读）
        const myMessages = accountMessages[targetAccountId] || allMessages;

        // 该面具下的朋友圈（优先从分区读兜底从顶层读）
        const myMoments = accountMoments[targetAccountId] || moments;

        // 该面具下的好友独立数据
        const myFriendData = accountFriendData[targetAccountId] || {};

        // 过滤出该面具拥有的好友
        const friends = (data.friends || []).filter(f => myFriendIds.includes(f.id));

        // ╔══════════════════════════════════════════════════════╗
        // ║  📋 构建数据摘要                                      ║
        // ╚══════════════════════════════════════════════════════╝

        let summary = `【QQ — 完整隐私数据】\n`;

        // 🎭 关键身份信息：告诉角色查的是谁
        summary += `\n╔══════════════════════════════════════╗\n`;
        summary += `║  🎭 你查的是用户的这个身份：           ║\n`;
        summary += `╚══════════════════════════════════════╝\n`;
        summary += `面具昵称: ${targetAccount.name || '未知'}\n`;
        summary += `QQ号: ${targetAccount.qq || '未知'}\n`;
        summary += `个性签名: ${targetAccount.signature || '无'}\n`;

        // 如果用户有多个面具提示角色
        if (accounts.length > 1) {
            summary += `\n⚠️ 注意：用户手机上有 ${accounts.length} 个QQ账号（面具）：\n`;
            accounts.forEach(acc => {
                const isCurrent = acc.id === targetAccountId;
                summary += `  ${isCurrent ? '👉 ' : '   '}${acc.name} (QQ:${acc.qq || '?'})${isCurrent ? ' ← 你和TA聊天用的是这个号' : ''}\n`;
            });
            summary += `你只能看到「${targetAccount.name}」这个号的数据其他号的内容你看不到。\n`;
        }

        summary += `\n钱包余额: ¥${targetAccount.wallet ? targetAccount.wallet.balance : (wallet.balance ?? '0.00')}\n`;
        summary += `好友总数（本号）: ${friends.length}\n`;

        // 自己在用户QQ里的状态
        const myself = friends.find(f => f.id === charId);
        if (myself) {
            summary += `\n【核心认知：我在用户QQ里的状态（我自己）】\n`;
            // 读取面具独立备注
            const myAccData = myFriendData[charId] || {};
            summary += `用户给我的备注: ${myself.name || '未知'}\n`;
            summary += `是否被置顶: ${(myAccData.pinned || myself.pinned) ? '是' : '否'}\n`;
            summary += `用户在我面前的人设: ${myAccData.userPersona || myself.userPersona || '无特别设定'}\n`;
            summary += `(看到这个名字和头像时请清楚地意识到这就是你自己)\n`;
        }

        // 好友列表（仅该面具下的）
        const friendNames = friends.filter(f => f.id !== charId).map(f => {
            let label = f.name;
            if (f.isSpecial) label += '⭐';
            return label;
        });
        summary += `\n好友列表（本号）: ${friendNames.join('、') || '无'}\n`;

        // 置顶聊天
        const pinnedFriends = friends.filter(f => {
            const accData = myFriendData[f.id] || {};
            return (accData.pinned || f.pinned) && f.id !== charId;
        });
        if (pinnedFriends.length > 0) {
            summary += `📌 置顶聊天: ${pinnedFriends.map(f => f.name).join('、')}\n`;
        }

        // 被拉黑的好友
        const blockedFriends = friends.filter(f => {
            const accData = myFriendData[f.id] || {};
            return accData.blocked || f.blocked;
        });
        if (blockedFriends.length > 0) {
            summary += `🚫 已拉黑: ${blockedFriends.map(b => b.name).join('、')}\n`;
        }

        // 聊天频率排行（基于该面具的消息分区）
        const chatFreq = Object.entries(myMessages)
            .filter(([fid]) => fid !== charId && myFriendIds.includes(fid))
            .map(([fid, msgs]) => {
                const friend = friends.find(f => f.id === fid);
                return { name: friend?.name || fid, count: Array.isArray(msgs) ? msgs.length : 0, id: fid };
            })
            .sort((a, b) => b.count - a.count)
            .slice(0, 8);
        if (chatFreq.length > 0) {
            summary += `\n📊 聊天频率排行（消息最多的人）:\n`;
            chatFreq.forEach((cf, i) => {
                summary += `  ${i + 1}. ${cf.name}: ${cf.count}条消息\n`;
            });
        }

        // 转账/红包记录（基于该面具的消息分区）
        const transferRecords = [];
        Object.entries(myMessages).forEach(([fid, msgs]) => {
            if (!Array.isArray(msgs)) return;
            const friend = friends.find(f => f.id === fid);
            msgs.forEach(m => {
                if (m.type === 'system_card' && (m.subType === 'transfer' || m.subType === 'redpacket')) {
                    transferRecords.push({
                        friend: friend?.name || fid,
                        type: m.subType,
                        amount: m.data,
                        sender: m.senderId === 'user' ? targetAccount.name : (friend?.name || '对方'),
                        time: m.timestamp
                    });
                }
            });
        });
        if (transferRecords.length > 0) {
            summary += `\n💸 转账/红包记录:\n`;
            transferRecords.sort((a, b) => b.time - a.time).slice(0, 10).forEach(r => {
                summary += `  - ${r.sender} ${r.type === 'redpacket' ? '红包' : '转账'} ¥${r.amount} (与${r.friend})\n`;
            });
        }

        // 最近聊天记录（基于该面具的消息分区）
        const recentChats = Object.entries(myMessages)
            .filter(([fid]) => fid !== charId && myFriendIds.includes(fid))
            .map(([fid, msgs]) => [fid, Array.isArray(msgs) ? msgs : []])
            .sort((a, b) => {
                const lastA = a[1][a[1].length - 1]?.timestamp || 0;
                const lastB = b[1][b[1].length - 1]?.timestamp || 0;
                return lastB - lastA;
            })
            .slice(0, 8);

        summary += `\n最近聊天记录（含隐私细节）:\n`;
        recentChats.forEach(([fid, msgs]) => {
            const friend = friends.find(f => f.id === fid) || { name: fid };
            const last10 = msgs.slice(-10).map(m => {
                const sender = m.senderId === 'user' ? (targetAccount.name || '用户') : friend.name;
                let content = m.content || '';
                if (m.type === 'system_card' && m.subType === 'redpacket') content = `[红包] ¥${m.data}`;
                if (m.type === 'system_card' && m.subType === 'transfer') content = `[转账] ¥${m.data}`;
                if (m.status === 'recalled') content = `[已撤回] 原内容: ${m.originalContent || '未知'}`;
                if (m.type === 'image') content = '[图片]';
                if (m.type === 'voice') content = `[语音] ${m.transcription || ''}`;
                return `  [${sender}]: ${content}`;
            }).join('\n');
            summary += `\n与「${friend.name}」(${msgs.length}条总消息):\n${last10}\n`;
        });

        // 朋友圈/动态（基于该面具的分区）
        const userMoments = (Array.isArray(myMoments) ? myMoments : [])
            .filter(m => m.userId === 'user' || m.accountId === targetAccountId)
            .slice(0, 5);
        if (userMoments.length > 0) {
            summary += `\nQQ动态/朋友圈（本号发的）:\n${userMoments.map(m => `- "${m.text || '[图片]'}" (${m.likes?.length || 0}赞)`).join('\n')}\n`;
        }

        // 收藏夹（全局共享）
        if (data.favorites && data.favorites.length > 0) {
            summary += `\n收藏夹: ${data.favorites.slice(0, 5).map(f => f.content?.substring(0, 20) || '收藏').join('、')}\n`;
        }

        return summary;
    } catch (e) {
        console.error('[ReverseCheck] QQ读取错误:', e);
        return '【QQ】数据读取错误\n';
    }
}


async function writeUserQQ(action) {
    let targetId = null;

    const data = await window.getLatestQQData();

    if (!data.friends) data.friends = [];
    if (!data.messages) data.messages = {};
    if (!data.wallet) data.wallet = { balance: '0.00', history: [] };
    if (!data.user) data.user = {};
    if (!data.moments) data.moments = [];
    if (!data.accounts) data.accounts = [];
    if (!data.accountMessages) data.accountMessages = {};
    if (!data.accountFriendList) data.accountFriendList = {};
    if (!data.accountMoments) data.accountMoments = {};

    // ╔══════════════════════════════════════════════════════╗
    // ║  🎭 确定操作应路由到哪个面具                          ║
    // ╚══════════════════════════════════════════════════════╝
    const charId = window.PhoneCheck?.state?.reverseCheckCharId;
    let targetAccountId = data.currentAccountId || 'acc_default';

    if (charId) {
        // 找到包含该角色的面具
        const accountFriendList = data.accountFriendList || {};
        for (const [accId, friendIds] of Object.entries(accountFriendList)) {
            if (Array.isArray(friendIds) && friendIds.includes(charId)) {
                targetAccountId = accId;
                // 如果当前激活面具也包含该角色优先当前面具
                if (accId === (data.currentAccountId || 'acc_default')) {
                    break;
                }
            }
        }
    }

    // 确保目标面具的消息分区存在
    if (!data.accountMessages[targetAccountId]) data.accountMessages[targetAccountId] = {};
    if (!data.accountMoments[targetAccountId]) data.accountMoments[targetAccountId] = [];

    // 获取该面具对应的 user 信息
    const targetAccount = (data.accounts || []).find(a => a.id === targetAccountId) || data.user || {};
    const userName = targetAccount.name || data.user?.name || '用户';

    let mod = false;

    try {
        if (action.type === 'send_msg') {
            const target = data.friends.find(f => f.name === action.target);
            if (target) {
                targetId = target.id;
                // 写入顶层 messages（兼容旧逻辑）
                if (!data.messages[target.id]) data.messages[target.id] = [];
                // 同时写入面具分区 messages
                if (!data.accountMessages[targetAccountId][target.id]) data.accountMessages[targetAccountId][target.id] = [];

                if (action.content && String(action.content).trim()) {
                    const msg = {
                        id: Date.now() + Math.random(),
                        senderId: 'user',
                        senderName: userName,
                        content: String(action.content).trim(),
                        type: 'text',
                        timestamp: Date.now(),
                        status: 'normal'
                    };
                    data.messages[target.id].push(msg);
                    data.accountMessages[targetAccountId][target.id].push(JSON.parse(JSON.stringify(msg)));
                    mod = true;
                }
                if (action.targetReply && String(action.targetReply).trim()) {
                    const reply = {
                        id: Date.now() + Math.random() + 1,
                        senderId: target.id,
                        senderName: target.name,
                        content: String(action.targetReply).trim(),
                        type: 'text',
                        timestamp: Date.now() + 60000,
                        status: 'normal'
                    };
                    data.messages[target.id].push(reply);
                    data.accountMessages[targetAccountId][target.id].push(JSON.parse(JSON.stringify(reply)));
                    mod = true;
                }
            }
        }
        else if (action.type === 'set_special') {
            const target = data.friends.find(f => f.name === action.target);
            if (target) { targetId = target.id; target.isSpecial = true; mod = true; }
        }
        else if (action.type === 'set_remark') {
            const target = data.friends.find(f => f.name === action.target);
            if (target && action.remark) {
                targetId = target.id;
                target.remark = action.remark;
                target.name = action.remark;
                mod = true;
            }
        }
        else if (action.type === 'change_signature') {
            if (action.signature !== undefined) {
                // 修改对应面具的签名
                const acc = data.accounts.find(a => a.id === targetAccountId);
                if (acc) acc.signature = String(action.signature);
                // 如果是当前激活面具也同步到 user
                if (targetAccountId === (data.currentAccountId || 'acc_default')) {
                    data.user.signature = String(action.signature);
                }
                mod = true;
            }
        }
        else if (action.type === 'transfer' || action.type === 'send_redpack') {
            const target = data.friends.find(f => f.name === action.target);
            if (target) {
                targetId = target.id;
                const amount = parseFloat(action.amount) || 0;
                if (amount > 0) {
                    // 扣除对应面具的钱包
                    const acc = data.accounts.find(a => a.id === targetAccountId);
                    if (acc && acc.wallet) {
                        acc.wallet.balance = Math.max(0, (parseFloat(acc.wallet.balance) || 0) - amount).toFixed(2);
                        if (!acc.wallet.history) acc.wallet.history = [];
                        acc.wallet.history.unshift({
                            date: new Date().toLocaleString(),
                            amount: `-${amount.toFixed(2)}`,
                            reason: action.type === 'transfer' ? `给${target.name}转账` : '发红包'
                        });
                    }
                    // 同步到顶层钱包（如果是当前面具）
                    if (targetAccountId === (data.currentAccountId || 'acc_default')) {
                        data.wallet.balance = Math.max(0, (parseFloat(data.wallet.balance) || 0) - amount).toFixed(2);
                        if (!data.wallet.history) data.wallet.history = [];
                        data.wallet.history.unshift({
                            date: new Date().toLocaleString(),
                            amount: `-${amount.toFixed(2)}`,
                            reason: action.type === 'transfer' ? `给${target.name}转账` : '发红包'
                        });
                    }

                    const isRedpacket = action.type === 'send_redpack';
                    const subType = isRedpacket ? 'redpacket' : 'transfer';
                    const contentStr = isRedpacket ? (action.message || '恭喜发财') : '转账给你';

                    if (!data.messages[target.id]) data.messages[target.id] = [];
                    if (!data.accountMessages[targetAccountId][target.id]) data.accountMessages[targetAccountId][target.id] = [];

                    const cardMsg = {
                        id: Date.now() + Math.random(),
                        senderId: 'user',
                        senderName: userName,
                        content: contentStr,
                        type: 'system_card',
                        subType: subType,
                        data: amount,
                        timestamp: Date.now(),
                        status: 'normal',
                        claimed: false
                    };
                    data.messages[target.id].push(cardMsg);
                    data.accountMessages[targetAccountId][target.id].push(JSON.parse(JSON.stringify(cardMsg)));
                    mod = true;
                }
            }
        }
        else if (action.type === 'withdraw_msg') {
            const target = data.friends.find(f => f.name === action.target);
            if (target && data.messages[target.id]) {
                targetId = target.id;
                const userMsgs = data.messages[target.id].filter(m => m.senderId === 'user' && m.status !== 'recalled');
                if (userMsgs.length > 0) {
                    const lastMsg = userMsgs[userMsgs.length - 1];
                    lastMsg.status = 'recalled';
                    lastMsg.originalType = lastMsg.type;
                    lastMsg.originalContent = lastMsg.content;
                    lastMsg.content = '';
                    // 同步到分区
                    const accMsgs = data.accountMessages[targetAccountId]?.[target.id];
                    if (accMsgs) {
                        const accMsg = accMsgs.find(m => m.id === lastMsg.id);
                        if (accMsg) {
                            accMsg.status = 'recalled';
                            accMsg.originalType = lastMsg.originalType;
                            accMsg.originalContent = lastMsg.originalContent;
                            accMsg.content = '';
                        }
                    }
                    mod = true;
                }
            }
        }
        else if (action.type === 'block_friend' || action.type === 'delete_friend' || action.type === 'unblock_friend') {
            const target = data.friends.find(f => f.name === action.target);
            if (target) {
                targetId = target.id;
                if (action.type === 'block_friend') {
                    target.blocked = true;
                    target.blockedAt = Date.now();
                }
                else if (action.type === 'unblock_friend') {
                    target.blocked = false;
                    target.blockedAt = null;
                }
                else {
                    data.friends = data.friends.filter(f => f.id !== target.id);
                    // 也从面具好友列表中移除
                    const accList = data.accountFriendList[targetAccountId];
                    if (accList) {
                        data.accountFriendList[targetAccountId] = accList.filter(id => id !== target.id);
                    }
                }
                mod = true;
            }
        }
        else if (action.type === 'post_moment') {
            if (action.content && String(action.content).trim()) {
                const momentObj = {
                    id: 'rev_moment_' + Date.now(),
                    userId: 'user',
                    accountId: targetAccountId,
                    name: userName,
                    text: String(action.content).trim(),
                    timestamp: Date.now(),
                    likes: [],
                    comments: []
                };
                data.moments.unshift(momentObj);
                // 同步到面具分区朋友圈
                data.accountMoments[targetAccountId].unshift(JSON.parse(JSON.stringify(momentObj)));
                mod = true;
            }
        }
        else if (action.type === 'pin_friend') {
            const target = data.friends.find(f => f.name === action.target);
            if (target) {
                targetId = target.id;
                target.pinned = true;
                target.pinnedAt = Date.now();
                mod = true;
            }
        }
        else if (action.type === 'unpin_friend') {
            const target = data.friends.find(f => f.name === action.target);
            if (target) {
                targetId = target.id;
                target.pinned = false;
                mod = true;
            }
        }
        else if (action.type === 'clear_chat') {
            const target = data.friends.find(f => f.name === action.target);
            if (target) {
                targetId = target.id;
                data.messages[target.id] = [];
                // 同步清空面具分区
                if (data.accountMessages[targetAccountId]) {
                    data.accountMessages[targetAccountId][target.id] = [];
                }
                mod = true;
            }
        }

        if (mod) {
            await window.saveLatestQQData(data);
            console.log(`✅ PhoneCheck 数据已同步至 QQ 核心仓库（面具: ${targetAccountId}）`);

            if (window.QQApp) {
                if (targetId && window.QQApp.currentChatId === targetId) {
                    window.QQApp.renderMessages();
                }
                if (document.getElementById('walletModal')?.style.display === 'flex') {
                    window.QQApp.renderWallet();
                }
            }
        }
    } catch (e) {
        console.error('[ReverseCheck] QQ写入错误:', e);
    }
}


/* ════════════ Twitter 适配器 ════════════ */
async function readUserTwitter(charId) {
    try {
        const data = await window.db.getData('twitter_data') || {};
        if (!data.tweets && !data.dms) return '【Twitter/X】未使用\n';

        const myTweets = (data.tweets || []).filter(t => !t.isAI).slice(0, 15);
        const dms = data.dms || [];
        const drafts = data.drafts || [];
        const likes = data.likes || [];
        const accounts = data.accounts || [];
        const currentAccountId = data.currentAccountId || '';

        let summary = `【Twitter/X — 完整数据】\n`;
        summary += `当前账号: ${currentAccountId || '主账号'}\n`;

        if (accounts.length > 1) {
            summary += `关联账号: ${accounts.map(a => a.handle || a.id || a.name).join('、')}\n`;
        }

        summary += `\n用户推文:\n`;
        myTweets.forEach(t => {
            summary += `- "${t.text}" (❤${t.likes||0} 🔄${t.retweets||0} 👁${t.views||0})\n`;
        });

        if (likes.length > 0) {
            summary += `\n❤️ 点赞过的推文:\n${likes.slice(0, 8).map(l => `- "${l.text || l.content || '推文'}" by @${l.author || '未知'}`).join('\n')}\n`;
        }

        if (drafts.length > 0) {
            summary += `\n📝 草稿箱:\n${drafts.map(d => `- "${d.text}"`).join('\n')}\n`;
        }

        if (dms.length > 0) {
            summary += `\n💬 私信 (${dms.length}个对话):\n`;
            dms.slice(0, 5).forEach(dm => {
                const msgs = dm.messages || [];
                const last3 = msgs.slice(-3);
                summary += `  与 @${dm.name || dm.handle || '未知'}:\n`;
                last3.forEach(m => {
                    summary += `    [${m.sender || '?'}]: ${m.content || ''}\n`;
                });
            });
        }

        return summary;
    } catch (e) {
        return '【Twitter】读取错误\n';
    }
}

async function writeUserTwitter(action) {
    try {
        const data = await window.db.getData('twitter_data') || {};
        if (!data.tweets) data.tweets = [];
        if (!data.drafts) data.drafts = [];
        if (!data.dms) data.dms = [];
        if (!data.likes) data.likes = [];
        let mod = false;

        if (action.type === 'post_tweet') {
            if (action.content && String(action.content).trim()) {
                data.tweets.unshift({
                    id: 'rev_tw_' + Date.now(),
                    text: String(action.content).trim(),
                    time: Date.now(),
                    likes: 0, retweets: 0, replies: 0, views: 0,
                    isAI: false,
                    accountId: data.currentAccountId
                });
                mod = true;
            }
        }
        else if (action.type === 'delete_tweet') {
            const myTweets = data.tweets.filter(t => !t.isAI);
            if (myTweets.length > 0) {
                const target = action.target ? myTweets.find(t => t.text?.includes(action.target)) : myTweets[0];
                if (target) { data.tweets = data.tweets.filter(t => t.id !== target.id); mod = true; }
            }
        }
        else if (action.type === 'save_draft') {
            if (action.content && String(action.content).trim()) {
                data.drafts.push({ id: 'draft_' + Date.now(), text: String(action.content).trim(), time: Date.now() });
                mod = true;
            }
        }
        else if (action.type === 'send_dm') {
            if (action.target && action.content && String(action.content).trim()) {
                let dm = data.dms.find(d => d.name === action.target || d.handle === action.target);
                if (!dm) { dm = { name: action.target, handle: action.target, messages: [] }; data.dms.unshift(dm); }
                dm.messages.push({ sender: data.user?.name || '用户', content: String(action.content).trim(), time: Date.now() });
                if (action.targetReply && String(action.targetReply).trim()) {
                    dm.messages.push({ sender: action.target, content: String(action.targetReply).trim(), time: Date.now() + 60000 });
                }
                mod = true;
            }
        }
        else if (action.type === 'like_tweet') {
            if (action.target) {
                const tweet = data.tweets.find(t => t.text?.includes(action.target));
                if (tweet) { tweet.likes = (tweet.likes || 0) + 1; mod = true; }
            }
        }

        if (mod) {
            await window.db.saveData('twitter_data', data);
            try { if (window.TwitterApp && window.TwitterApp.renderHome) window.TwitterApp.renderHome(); } catch (e) { }
        }
    } catch (e) {
        console.error('[ReverseCheck] Twitter写入错误:', e);
    }
}


/* ════════════ Instagram 适配器 ════════════ */
async function readUserInstagram(charId) {
    try {
        const data = await window.getLatestSharedData('instagram_data') || {};
        if (!data.posts && !data.profile) return '【Instagram】未使用\n';

        const myPosts = (data.posts || []).filter(p => p.userId === 'me').slice(0, 10);
        const collections = data.collections || [];
        const dms = data.dms || data.directMessages || [];
        const stories = data.stories || [];
        const following = data.following || [];
        const followers = data.followers || [];

        let summary = `【Instagram — 完整数据】\n`;
        summary += `资料: ${data.profile?.name || '未知'}\n`;
        summary += `签名: ${data.profile?.bio || '无'}\n`;
        summary += `关注: ${following.length} | 粉丝: ${followers.length}\n`;

        summary += `\n帖子:\n${myPosts.map(p => `- "${p.caption}" (❤${p.likes||0} 💬${p.comments?.length||0})`).join('\n') || '暂无'}\n`;

        if (collections.length > 0) {
            summary += `\n📁 收藏集:\n${collections.map(c => `- ${c.name} (${c.items?.length || 0}个)`).join('\n')}\n`;
        }

        if (stories.length > 0) {
            summary += `\n📖 故事: ${stories.length}条\n`;
        }

        if (dms.length > 0) {
            summary += `\n💬 私信 (${dms.length}个对话):\n`;
            dms.slice(0, 5).forEach(dm => {
                const msgs = dm.messages || [];
                const last3 = msgs.slice(-3);
                summary += `  与 ${dm.name || dm.username || '未知'}:\n`;
                last3.forEach(m => {
                    summary += `    [${m.sender || '?'}]: ${m.content || m.text || ''}\n`;
                });
            });
        }

        if (following.length > 0) {
            summary += `\n关注列表: ${following.slice(0, 15).map(f => f.name || f.username || f).join('、')}\n`;
        }

        return summary;
    } catch (e) {
        return '【Instagram】读取错误\n';
    }
}

async function writeUserInstagram(action) {
    try {
        const data = await window.getLatestSharedData('instagram_data') || {};
        if (!data.posts) data.posts = [];
        if (!data.collections) data.collections = [];
        if (!data.dms) data.dms = [];
        let mod = false;

        if (action.type === 'post') {
            if (action.content && String(action.content).trim()) {
                data.posts.unshift({
                    id: 'rev_ig_' + Date.now(),
                    userId: 'me',
                    username: data.profile?.name || 'user',
                    avatar: data.profile?.avatar || '',
                    caption: String(action.content).trim(),
                    image: '',
                    likes: 0,
                    comments: [],
                    time: Date.now()
                });
                mod = true;
            }
        }
        else if (action.type === 'delete_post') {
            const myPosts = data.posts.filter(p => p.userId === 'me');
            if (myPosts.length > 0) {
                const target = action.target ? myPosts.find(p => p.caption?.includes(action.target)) : myPosts[0];
                if (target) { data.posts = data.posts.filter(p => p.id !== target.id); mod = true; }
            }
        }
        else if (action.type === 'edit_bio') {
            if (data.profile && action.content !== undefined) { data.profile.bio = String(action.content); mod = true; }
        }
        else if (action.type === 'send_dm') {
            if (action.target && action.content && String(action.content).trim()) {
                let dm = data.dms.find(d => d.name === action.target || d.username === action.target);
                if (!dm) { dm = { name: action.target, username: action.target, messages: [] }; data.dms.unshift(dm); }
                dm.messages.push({ sender: data.profile?.name || '用户', content: String(action.content).trim(), time: Date.now() });
                if (action.targetReply && String(action.targetReply).trim()) {
                    dm.messages.push({ sender: action.target, content: String(action.targetReply).trim(), time: Date.now() + 60000 });
                }
                mod = true;
            }
        }

        if (mod) {
            await window.saveSharedData('instagram_data', data);
            try { if (window.InstagramApp && window.InstagramApp.renderHome) window.InstagramApp.renderHome(); } catch (e) { }
        }
    } catch (e) {
        console.error('[ReverseCheck] Instagram写入错误:', e);
    }
}

/* ════════════ 情侣空间 适配器 ════════════ */
async function readUserCouple(charId) {
    try {
        const data = await window.getLatestSharedData('couple_data') || {};
        const partnerId = data.currentPartnerId;

        if (!partnerId) return `【情侣空间】⚠️ 当前单身状态（未绑定任何人）\n`;

        const isMe = partnerId === charId;
        let summary = `【情侣空间 — 完整数据】\n`;
        summary += `绑定对象ID: ${partnerId} ${isMe ? '（就是你）' : '⚠️（不是你！是别人！）'}\n`;

        // 历史绑定记录
        const allPartners = Object.keys(data.relationships || {});
        if (allPartners.length > 1) {
            summary += `📜 历史绑定记录: ${allPartners.join('、')}\n`;
        }

        if (data.relationships && data.relationships[partnerId]) {
            const rel = data.relationships[partnerId];

            // 在一起天数
            if (rel.startDate) {
                const days = Math.floor((Date.now() - rel.startDate) / (1000 * 60 * 60 * 24)) + 1;
                summary += `在一起天数: ${days}天\n`;
            }

            // 碎碎念
            const notes = (rel.notes || []).slice(0, 10);
            if (notes.length > 0) {
                summary += `\n💬 碎碎念 (共${rel.notes.length}条 显示最近${notes.length}条):\n`;
                notes.forEach(n => {
                    const who = n.senderId === 'user' ? '用户' : '角色';
                    summary += `  [${who}]: "${n.content}"\n`;
                });
            }

            // 恋爱日记（新字段 loveDiaries）
            const diaries = (rel.loveDiaries || []).slice(0, 5);
            if (diaries.length > 0) {
                summary += `\n📖 恋爱日记 (共${rel.loveDiaries.length}篇 显示最近${diaries.length}篇):\n`;
                diaries.forEach(d => {
                    const who = d.senderId === 'user' ? '用户' : '角色';
                    const weather = d.weather || '';
                    const mood = d.mood || '';
                    summary += `  [${who}] ${weather} ${mood}: "${(d.content || '').substring(0, 120)}..."\n`;
                    if (d.comments && d.comments.length > 0) {
                        d.comments.forEach(c => {
                            const cWho = c.senderId === 'user' ? '用户' : '角色';
                            summary += `    评语(${cWho}): "${c.content}"\n`;
                        });
                    }
                });
            }

            // 照片墙动态（新字段 photoFeed）
            const feeds = (rel.photoFeed || []).slice(0, 8);
            if (feeds.length > 0) {
                summary += `\n📷 照片墙动态 (共${rel.photoFeed.length}条):\n`;
                feeds.forEach(f => {
                    const who = f.senderId === 'user' ? '用户' : '角色';
                    const type = f.type === 'image' ? '[图片]' : '[文字]';
                    summary += `  ${who}发了${type} ${(f.caption || f.content || '').substring(0, 60)}\n`;
                });
            }

            // 许愿树
            if (rel.wishTree) {
                const tree = rel.wishTree;
                summary += `\n🌳 许愿树:\n`;
                summary += `  健康度: ${tree.health || 0}%\n`;
                const wishes = (tree.wishes || []).slice(0, 5);
                if (wishes.length > 0) {
                    summary += `  许愿牌 (共${tree.wishes.length}个):\n`;
                    wishes.forEach(w => {
                        const who = w.senderId === 'user' ? '用户' : '角色';
                        summary += `    ${who}: "${w.content}"\n`;
                    });
                }
                const waterLogs = (tree.waterLogs || []).slice(0, 3);
                if (waterLogs.length > 0) {
                    summary += `  最近浇水:\n`;
                    waterLogs.forEach(l => {
                        const who = l.senderId === 'user' ? '用户' : '角色';
                        summary += `    ${who}: ${l.message || '浇了水'}\n`;
                    });
                }
            }

            // 宠物
            if (rel.pet && rel.pet.type) {
                const pet = rel.pet;
                const petType = pet.type === 'cat' ? '猫咪' : pet.type === 'dog' ? '狗狗' : '宠物';
                summary += `\n🐾 共同宠物:\n`;
                summary += `  名字: ${pet.name} (${petType})\n`;
                summary += `  心情: ${pet.mood}/100 饥饿: ${pet.hunger}/100 清洁: ${pet.clean}/100\n`;
                const petLogs = (pet.logs || []).slice(0, 3);
                if (petLogs.length > 0) {
                    summary += `  最近互动:\n`;
                    petLogs.forEach(l => {
                        summary += `    ${l.action}: ${(l.petReaction || '').substring(0, 50)}...\n`;
                    });
                }
            }

            // 贴贴记录
            if (rel.cuddle && rel.cuddle.logs && rel.cuddle.logs.length > 0) {
                const cuddleLogs = rel.cuddle.logs.slice(0, 5);
                summary += `\n💕 贴贴互动记录 (共${rel.cuddle.logs.length}条):\n`;
                cuddleLogs.forEach(l => {
                    summary += `  用户${l.action} → 角色反应: ${(l.response || '').substring(0, 60)}...\n`;
                });
            }

            // 纪念日
            const annis = (rel.anniversaries || []).slice(0, 5);
            if (annis.length > 0) {
                summary += `\n🎀 纪念日 (共${rel.anniversaries.length}个):\n`;
                annis.forEach(a => {
                    const who = a.addedBy === 'user' ? '用户' : '角色';
                    summary += `  ${a.title} ${a.date} (${who}添加)\n`;
                });
            }

            // 小纠结
            const dilemmas = (rel.dilemmas || []).slice(0, 4);
            if (dilemmas.length > 0) {
                summary += `\n🤔 角色的小纠结:\n`;
                dilemmas.forEach(d => {
                    summary += `  "${d.content}"\n`;
                });
            }

            // 甜蜜打卡
            const tasks = (rel.tasks || []);
            if (tasks.length > 0) {
                const done = tasks.filter(t => t.completed).length;
                summary += `\n✅ 甜蜜打卡 (${done}/${tasks.length}完成):\n`;
                tasks.forEach(t => {
                    summary += `  ${t.completed ? '☑️' : '☐'} ${t.text}\n`;
                });
            }

            // 角色记忆
            const memories = (rel.characterMemory || []).slice(-5);
            if (memories.length > 0) {
                summary += `\n🧠 角色记忆 (最近${memories.length}条):\n`;
                memories.forEach(m => {
                    summary += `  [${m.type}] ${m.content}\n`;
                });
            }
        }

        return summary;
    } catch (e) {
        console.error('[ReverseCheck] Couple读取错误:', e);
        return '【情侣空间】数据读取错误\n';
    }
}


async function writeUserCouple(action) {
    try {
        const data = await window.getLatestSharedData('couple_data') || {};
        if (!data.relationships) data.relationships = {};
        let mod = false;

        if (action.type === 'break_up') {
            // 解绑情侣关系
            data.currentPartnerId = null;
            mod = true;
        }
        else if (action.type === 'bind') {
            // 绑定新对象（使用新版数据结构）
            if (action.target) {
                data.currentPartnerId = action.target;
                if (!data.relationships[action.target]) {
                    data.relationships[action.target] = {
                        startDate: Date.now(),
                        photoFeed: [],
                        notes: [],
                        loveDiaries: [],
                        wishTree: { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] },
                        pet: null,
                        cuddle: { roomImage: null, characterImage: null, regions: [], logs: [] },
                        anniversaries: [],
                        dilemmas: [],
                        tasks: [
                            { id: 1, text: '一起看一次日出', completed: false },
                            { id: 2, text: '互换头像一天', completed: false },
                            { id: 3, text: '为对方写一首诗', completed: false }
                        ],
                        characterMemory: [],
                        photos: []
                    };
                }
                mod = true;
            }
        }
        else if (action.type === 'add_note' && data.currentPartnerId) {
            // 在碎碎念板留言
            const rel = data.relationships[data.currentPartnerId];
            if (rel && action.content && String(action.content).trim()) {
                if (!rel.notes) rel.notes = [];
                rel.notes.unshift({
                    id: Date.now(),
                    senderId: 'user',
                    content: String(action.content).trim(),
                    time: Date.now()
                });
                mod = true;
            }
        }
        else if (action.type === 'delete_diary' && data.currentPartnerId) {
            // 删除所有恋爱日记（新字段 loveDiaries）
            const rel = data.relationships[data.currentPartnerId];
            if (rel) {
                rel.loveDiaries = [];
                mod = true;
            }
        }
        else if (action.type === 'delete_single_diary' && data.currentPartnerId) {
            // 删除单篇日记
            const rel = data.relationships[data.currentPartnerId];
            if (rel && rel.loveDiaries && action.target) {
                const keyword = String(action.target).toLowerCase();
                rel.loveDiaries = rel.loveDiaries.filter(d =>
                    !(d.content || '').toLowerCase().includes(keyword)
                );
                mod = true;
            }
        }
        else if (action.type === 'delete_photo' && data.currentPartnerId) {
            // 删除照片墙动态（按关键词匹配）
            const rel = data.relationships[data.currentPartnerId];
            if (rel && rel.photoFeed && action.target) {
                const keyword = String(action.target).toLowerCase();
                rel.photoFeed = rel.photoFeed.filter(f =>
                    !(f.caption || f.content || '').toLowerCase().includes(keyword)
                );
                mod = true;
            }
        }
        else if (action.type === 'delete_all_photos' && data.currentPartnerId) {
            // 清空照片墙
            const rel = data.relationships[data.currentPartnerId];
            if (rel) {
                rel.photoFeed = [];
                mod = true;
            }
        }
        else if (action.type === 'add_wish' && data.currentPartnerId) {
            // 在许愿树挂心愿
            const rel = data.relationships[data.currentPartnerId];
            if (rel && action.content && String(action.content).trim()) {
                if (!rel.wishTree) rel.wishTree = { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };
                if (!rel.wishTree.wishes) rel.wishTree.wishes = [];
                rel.wishTree.wishes.unshift({
                    id: Date.now(),
                    senderId: 'user',
                    content: String(action.content).trim(),
                    time: Date.now(),
                    seen: true
                });
                mod = true;
            }
        }
        else if (action.type === 'water_tree' && data.currentPartnerId) {
            // 给许愿树浇水
            const rel = data.relationships[data.currentPartnerId];
            if (rel) {
                if (!rel.wishTree) rel.wishTree = { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };
                rel.wishTree.health = Math.min(100, (rel.wishTree.health || 0) + 15);
                rel.wishTree.lastWatered = Date.now();
                if (!rel.wishTree.waterLogs) rel.wishTree.waterLogs = [];
                rel.wishTree.waterLogs.unshift({
                    id: Date.now(),
                    senderId: 'user',
                    message: action.content || '浇了水~',
                    time: Date.now()
                });
                mod = true;
            }
        }
        else if (action.type === 'delete_wishes' && data.currentPartnerId) {
            // 清空所有许愿牌
            const rel = data.relationships[data.currentPartnerId];
            if (rel && rel.wishTree) {
                rel.wishTree.wishes = [];
                mod = true;
            }
        }
        else if (action.type === 'rename_pet' && data.currentPartnerId) {
            // 改宠物名字
            const rel = data.relationships[data.currentPartnerId];
            if (rel && rel.pet && action.content) {
                rel.pet.name = String(action.content).trim();
                mod = true;
            }
        }
        else if (action.type === 'feed_pet' && data.currentPartnerId) {
            // 喂宠物
            const rel = data.relationships[data.currentPartnerId];
            if (rel && rel.pet) {
                rel.pet.hunger = 100;
                rel.pet.lastFed = Date.now();
                rel.pet.mood = Math.min(100, (rel.pet.mood || 0) + 10);
                mod = true;
            }
        }
        else if (action.type === 'add_anniversary' && data.currentPartnerId) {
            // 添加纪念日
            const rel = data.relationships[data.currentPartnerId];
            if (rel && action.title && action.date) {
                if (!rel.anniversaries) rel.anniversaries = [];
                rel.anniversaries.push({
                    id: Date.now(),
                    title: String(action.title).trim(),
                    date: String(action.date).trim(),
                    addedBy: 'user',
                    time: Date.now()
                });
                mod = true;
            }
        }
        else if (action.type === 'delete_anniversary' && data.currentPartnerId) {
            // 删除纪念日（按标题关键词匹配）
            const rel = data.relationships[data.currentPartnerId];
            if (rel && rel.anniversaries && action.target) {
                const keyword = String(action.target).toLowerCase();
                rel.anniversaries = rel.anniversaries.filter(a =>
                    !(a.title || '').toLowerCase().includes(keyword)
                );
                mod = true;
            }
        }
        else if (action.type === 'toggle_task' && data.currentPartnerId) {
            // 切换打卡任务状态（按文本关键词匹配）
            const rel = data.relationships[data.currentPartnerId];
            if (rel && rel.tasks && action.target) {
                const keyword = String(action.target).toLowerCase();
                const task = rel.tasks.find(t => (t.text || '').toLowerCase().includes(keyword));
                if (task) { task.completed = !task.completed; mod = true; }
            }
        }
        else if (action.type === 'add_task' && data.currentPartnerId) {
            // 添加打卡任务
            const rel = data.relationships[data.currentPartnerId];
            if (rel && action.content && String(action.content).trim()) {
                if (!rel.tasks) rel.tasks = [];
                rel.tasks.push({
                    id: Date.now(),
                    text: String(action.content).trim(),
                    completed: false
                });
                mod = true;
            }
        }
        else if (action.type === 'post_feed' && data.currentPartnerId) {
            // 在照片墙发文字动态
            const rel = data.relationships[data.currentPartnerId];
            if (rel && action.content && String(action.content).trim()) {
                if (!rel.photoFeed) rel.photoFeed = [];
                rel.photoFeed.unshift({
                    id: Date.now(),
                    senderId: 'user',
                    type: 'text',
                    imageId: null,
                    content: String(action.content).trim(),
                    caption: action.caption ? String(action.caption).trim() : null,
                    time: Date.now()
                });
                mod = true;
            }
        }
        else if (action.type === 'write_diary' && data.currentPartnerId) {
            // 写一篇恋爱日记
            const rel = data.relationships[data.currentPartnerId];
            if (rel && action.content && String(action.content).trim()) {
                if (!rel.loveDiaries) rel.loveDiaries = [];
                rel.loveDiaries.unshift({
                    id: Date.now(),
                    senderId: 'user',
                    content: String(action.content).trim(),
                    weather: action.weather || '',
                    mood: action.mood || '',
                    comments: [],
                    time: Date.now(),
                    _hidden: false
                });
                mod = true;
            }
        }
        else if (action.type === 'delete_notes' && data.currentPartnerId) {
            // 清空碎碎念
            const rel = data.relationships[data.currentPartnerId];
            if (rel) {
                rel.notes = [];
                mod = true;
            }
        }

        if (mod) {
            window.setSharedData('couple_data', data);
            try { if (window.CoupleApp && window.CoupleApp.render) window.CoupleApp.render(); } catch (e) { }
        }
    } catch (e) {
        console.error('[ReverseCheck] Couple写入错误:', e);
    }
}


/* ════════════ 商城 适配器 ════════════ */
async function readUserShop(charId) {
    try {
        const data = await window.getLatestSharedData('shop_data') || {};
        const cart = data.cart || [];
        const orders = (data.orders || []).slice(0, 15);
        const browsing = (data.browsingHistory || []).slice(0, 10);
        const addresses = data.addresses || [];
        const wishlist = data.wishlist || [];

        let summary = `【商城/外卖 — 完整数据】\n`;

        if (data.wallet) {
            summary += `商城余额: ¥${data.wallet.balance ?? 0}\n`;
        }

        summary += `\n🛒 购物车 (${cart.length}件):\n`;
        if (cart.length > 0) {
            cart.forEach(i => {
                summary += `  - ${i.title || i.name || '商品'} ¥${i.price || '?'} x${i.quantity || 1}\n`;
            });
            const cartTotal = cart.reduce((s, i) => s + (parseFloat(i.price) || 0) * (i.quantity || 1), 0);
            summary += `  购物车总价: ¥${cartTotal.toFixed(2)}\n`;
        } else {
            summary += `  空\n`;
        }

        summary += `\n📦 订单记录 (${orders.length}单):\n`;
        orders.forEach(o => {
            const items = (o.items || []).map(it => it.title || it.name || '商品').join('、');
            summary += `  - ${items} ¥${o.total || '?'} [${o.status || '未知状态'}]\n`;
        });

        if (browsing.length > 0) {
            summary += `\n👁 浏览记录:\n${browsing.map(b => `  - ${b.title || b.name || '商品'}`).join('\n')}\n`;
        }

        if (wishlist.length > 0) {
            summary += `\n❤️ 收藏/心愿单:\n${wishlist.map(w => `  - ${w.title || w.name || '商品'} ¥${w.price || '?'}`).join('\n')}\n`;
        }

        if (addresses.length > 0) {
            summary += `\n📍 收货地址:\n${addresses.map(a => `  - ${a.name || '?'} ${a.phone || ''} ${a.address || ''}`).join('\n')}\n`;
        }

        return summary;
    } catch (e) {
        return '【商城】读取错误\n';
    }
}

async function writeUserShop(action) {
    try {
        const data = await window.getLatestSharedData('shop_data') || {};
        if (!data.orders) data.orders = [];
        if (!data.cart) data.cart = [];
        if (!data.wallet) data.wallet = { balance: 0 };
        let mod = false;

// 🔴【替换旧代码位置】：在 writeUserShop 函数内部

        if (action.type === 'buy') {
            const price = parseFloat(action.price) || 99;

            // 1. 本地商城显示扣款 (保持不变)
            data.wallet.balance = Math.max(0, (data.wallet.balance || 0) - price);

            // 2. 🔴【新增】同步扣除 QQ 主钱包余额 (核心修复)
            try {
                const qqData = await window.getLatestQQData();
                if (qqData.wallet) {
                    qqData.wallet.balance = Math.max(0, (parseFloat(qqData.wallet.balance) || 0) - price);
                    // 补上交易记录
                    if (!qqData.wallet.history) qqData.wallet.history = [];
                    qqData.wallet.history.unshift({
                        date: new Date().toLocaleString(),
                        amount: `-${price.toFixed(2)}`,
                        reason: `商城购物: ${action.item || '商品'}`
                    });
                    await window.saveLatestQQData(qqData);
                }
            } catch (e) {
                console.error('主钱包同步失败', e);
            }

            // 3. 生成订单
            data.orders.unshift({
                id: Date.now(),
                items: [{
                    title: action.item || '神秘商品',
                    price: price
                }],
                total: price,
                status: '已付款',
                time: Date.now()
            });
            mod = true;
        }

        else if (action.type === 'add_to_cart') {
            if (action.item) {
                data.cart.push({
                    id: Date.now(),
                    title: action.item,
                    name: action.item,
                    price: parseFloat(action.price) || 0,
                    quantity: 1
                });
                mod = true;
            }
        }
        else if (action.type === 'clear_cart') {
            data.cart = [];
            mod = true;
        }
        else if (action.type === 'cancel_order') {
            if (data.orders.length > 0) {
                const target = action.target
                    ? data.orders.find(o => (o.items || [])[0]?.title?.includes(action.target))
                    : data.orders[0];
                if (target) { target.status = '已取消'; mod = true; }
            }
        }

        if (mod) {
            await window.saveSharedData('shop_data', data);
            try { if (window.ShopApp && window.ShopApp.render) window.ShopApp.render(); } catch (e) { }
        }
    } catch (e) {
        console.error('[ReverseCheck] Shop写入错误:', e);
    }
}

/* ════════════ 同人墙 适配器 ════════════ */
async function readUserFanfic(charId) {
    try {
        // 🔴 核心修复：优先从 FanficApp.store 读取（IndexedDB）
        let data = null;
        if (window.FanficApp && window.FanficApp.store) {
            await window.FanficApp.store.ready; // 等待 store 初始化完成
            data = window.FanficApp.store.get();
        }
        // 兜底：如果 FanficApp 未加载直接从 IndexedDB 读取
        if (!data || !data.posts) {
            try {
                data = await window.db.getData('fanfic_data');
            } catch (e) {
                console.warn('[ReverseCheck] IndexedDB 读取 fanfic_data 失败:', e);
            }
        }
        // 最终兜底：从 localStorage 读取
        if (!data || !data.posts) {
            try {
                const raw = localStorage.getItem('fanfic_data');
                if (raw) data = JSON.parse(raw);
            } catch (e) {}
        }

        if (!data || (!data.posts && !data.user)) return '【同人墙】未使用\n';

        const userName = data.user?.name || '我';
        const myWorks = (data.posts || []).filter(p => p.author === userName).slice(0, 8);
        const collections = data.user?.collections || data.collections || [];
        const userComments = data.user?.comments || [];
        const userLikes = data.user?.likes || [];
        const userTips = data.user?.tips || data.user?.donations || [];
        const followedSections = data.user?.followedSections || data.user?.followedTags || [];
        const readHistory = data.user?.readHistory || [];

        let summary = `【同人墙 — 完整数据】\n`;
        summary += `用户名: ${userName}\n`;

        summary += `\n📝 用户作品 (${myWorks.length}篇):\n`;
        myWorks.forEach(p => {
            summary += `- 《${p.title}》 ${p.content ? '内容: "' + p.content.substring(0, 80) + '..."' : ''} (❤${p.likes||0} 阅读${p.views||0})\n`;
        });

        if (collections.length > 0) {
            summary += `\n⭐ 收藏的作品 (${collections.length}篇):\n`;
            const allPosts = data.posts || [];
            collections.slice(0, 8).forEach(cId => {
                const post = typeof cId === 'string' ? allPosts.find(p => p.id === cId) : cId;
                if (post) summary += `  - 《${post.title || '未知'}》by ${post.author || '未知'}\n`;
                else summary += `  - ${cId}\n`;
            });
        }

        if (userLikes.length > 0) {
            summary += `\n❤️ 点赞过的作品: ${userLikes.slice(0, 8).map(l => typeof l === 'string' ? l : `《${l.title || '?'}》`).join('、')}\n`;
        }

        if (userComments.length > 0) {
            summary += `\n💬 用户的评论 (${userComments.length}条):\n${userComments.slice(0, 5).map(c => `  - "${c.content}" (在《${c.postTitle || '?'}》下)`).join('\n')}\n`;
        }

        if (userTips.length > 0) {
            summary += `\n💰 打赏记录:\n${userTips.slice(0, 5).map(t => `  - 打赏《${t.title || t.postTitle || '?'}》¥${t.amount || '?'}`).join('\n')}\n`;
        }

        if (followedSections.length > 0) {
            summary += `\n📂 关注的板块/标签: ${followedSections.join('、')}\n`;
        }

        if (readHistory.length > 0) {
            summary += `\n📖 最近阅读: ${readHistory.slice(0, 5).map(r => typeof r === 'string' ? r : `《${r.title || '?'}》`).join('、')}\n`;
        }

        return summary;
    } catch (e) {
        return '【同人墙】读取错误\n';
    }
}

async function writeUserFanfic(action) {
    try {
        // 🔴 核心修复：优先从 FanficApp.store 读取（IndexedDB）
        let data = null;
        let useFanficStore = false;

        if (window.FanficApp && window.FanficApp.store) {
            await window.FanficApp.store.ready;
            data = window.FanficApp.store.get();
            useFanficStore = true;
        }
        if (!data || !data.posts) {
            try {
                data = await window.db.getData('fanfic_data');
            } catch (e) {}
        }
        if (!data || !data.posts) {
            try {
                const raw = localStorage.getItem('fanfic_data');
                if (raw) data = JSON.parse(raw);
            } catch (e) {}
        }

        if (!data) data = {};
        if (!data.posts) data.posts = [];
        if (!data.user) data.user = {};
        if (!data.user.comments) data.user.comments = [];
        let mod = false;

        if (action.type === 'post_fic') {
            if ((action.title || action.content) && String(action.title || action.content).trim()) {
                data.posts.unshift({
                    id: 'ff_rev_' + Date.now(),
                    type: 'custom',
                    title: action.title || '无题',
                    content: action.content || '',
                    author: data.user?.name || '用户',
                    views: 0, likes: 0, comments: [],
                    time: Date.now()
                });
                mod = true;
            }
        }
        else if (action.type === 'delete_fic') {
            const userName = data.user?.name || '用户';
            const target = action.target
                ? data.posts.find(p => p.author === userName && p.title?.includes(action.target))
                : data.posts.find(p => p.author === userName);
            if (target) { data.posts = data.posts.filter(p => p.id !== target.id); mod = true; }
        }
        else if (action.type === 'comment') {
            if (action.target && action.content && String(action.content).trim()) {
                const post = data.posts.find(p => p.title?.includes(action.target));
                if (post) {
                    if (!post.comments) post.comments = [];
                    post.comments.push({
                        id: 'rev_cmt_' + Date.now(),
                        author: data.user?.name || '用户',
                        content: String(action.content).trim(),
                        time: Date.now()
                    });
                }
                data.user.comments.push({
                    postTitle: action.target,
                    content: String(action.content).trim(),
                    time: Date.now()
                });
                mod = true;
            }
        }

        if (mod) {
            // 🔴 核心修复：优先通过 FanficApp.store 保存（走 IndexedDB）
            if (useFanficStore && window.FanficApp && window.FanficApp.store) {
                window.FanficApp.store.set(data);
            } else {
                // 兜底：直接写 IndexedDB
                try {
                    await window.db.saveData('fanfic_data', data);
                } catch (e) {
                    console.warn('[ReverseCheck] IndexedDB 保存 fanfic_data 失败回退 localStorage:', e);
                    try { localStorage.setItem('fanfic_data', JSON.stringify(data)); } catch (e2) {}
                }
            }
            // 尝试刷新 UI
            try { if (window.FanficApp && window.FanficApp.renderHome) window.FanficApp.renderHome(); } catch (e) { }
        }
    } catch (e) {
        console.error('[ReverseCheck] Fanfic写入错误:', e);
    }
}




/* ════════════ 论坛 适配器 ════════════ */
async function readUserForum(charId) {
    try {
        const data = await window.getLatestSharedData('forum_data') || {};
        if (!data.posts && !data.user) return '【论坛】未使用\n';

        const userName = data.user?.name || '我';
        const myPosts = (data.posts || []).filter(p => p.author === userName).slice(0, 8);
        const myComments = (data.comments || []).filter(c => c.author === userName).slice(0, 8);
        const myLikes = data.user?.likes || [];
        const dms = data.dms || data.privateMessages || [];
        const followed = data.user?.followedSections || data.user?.followed || [];

        let summary = `【论坛 — 完整数据】\n`;
        summary += `用户名: ${userName}\n`;

        summary += `\n📝 用户发帖 (${myPosts.length}篇):\n`;
        myPosts.forEach(p => {
            summary += `- "${p.title}": ${(p.content || '').substring(0, 60)}... (❤${p.likes||0} 💬${p.comments?.length||0})\n`;
        });

        if (myComments.length > 0) {
            summary += `\n💬 用户的评论 (${myComments.length}条):\n${myComments.map(c => `  - "${c.content}" (在帖子「${c.postTitle || c.postId || '?'}」下)`).join('\n')}\n`;
        }

        if (myLikes.length > 0) {
            summary += `\n❤️ 点赞过的帖子: ${myLikes.slice(0, 5).map(l => typeof l === 'string' ? l : l.title || '?').join('、')}\n`;
        }

        if (dms.length > 0) {
            summary += `\n✉️ 私信 (${dms.length}个对话):\n`;
            dms.slice(0, 5).forEach(dm => {
                const msgs = dm.messages || [];
                const last3 = msgs.slice(-3);
                summary += `  与 ${dm.name || dm.user || '未知'}:\n`;
                last3.forEach(m => {
                    summary += `    [${m.sender || m.author || '?'}]: ${m.content || ''}\n`;
                });
            });
        }

        if (followed.length > 0) {
            summary += `\n📂 关注的板块: ${followed.join('、')}\n`;
        }

        return summary;
    } catch (e) {
        return '【论坛】读取错误\n';
    }
}

async function writeUserForum(action) {
    try {
        const data = await window.getLatestSharedData('forum_data') || {};
        if (!data.posts) data.posts = [];
        if (!data.comments) data.comments = [];
        if (!data.dms) data.dms = [];
        let mod = false;

        if (action.type === 'post') {
            if ((action.title || action.content) && String(action.title || action.content).trim()) {
                data.posts.unshift({
                    id: 'forum_rev_' + Date.now(),
                    title: action.title || '无题',
                    content: action.content || '',
                    author: data.user?.name || '用户',
                    authorAvatar: data.user?.avatar || '',
                    time: Date.now(), likes: 0, comments: []
                });
                mod = true;
            }
        }
        else if (action.type === 'delete_post') {
            const userName = data.user?.name || '用户';
            const target = action.target
                ? data.posts.find(p => p.author === userName && p.title?.includes(action.target))
                : data.posts.find(p => p.author === userName);
            if (target) { data.posts = data.posts.filter(p => p.id !== target.id); mod = true; }
        }
        else if (action.type === 'comment') {
            if (action.content && String(action.content).trim()) {
                const comment = {
                    id: 'comment_' + Date.now(),
                    author: data.user?.name || '用户',
                    content: String(action.content).trim(),
                    time: Date.now()
                };
                if (action.postTitle) {
                    const post = data.posts.find(p => p.title?.includes(action.postTitle));
                    if (post) {
                        if (!post.comments) post.comments = [];
                        post.comments.push(comment);
                    }
                    comment.postTitle = action.postTitle;
                }
                data.comments.push(comment);
                mod = true;
            }
        }
        else if (action.type === 'reply_dm') {
            if (action.target && action.content && String(action.content).trim()) {
                let dm = data.dms.find(d => d.name === action.target || d.user === action.target);
                if (!dm) { dm = { name: action.target, user: action.target, messages: [] }; data.dms.unshift(dm); }
                dm.messages.push({ sender: data.user?.name || '用户', author: data.user?.name || '用户', content: String(action.content).trim(), time: Date.now() });
                if (action.targetReply && String(action.targetReply).trim()) {
                    dm.messages.push({ sender: action.target, author: action.target, content: String(action.targetReply).trim(), time: Date.now() + 60000 });
                }
                mod = true;
            }
        }

        if (mod) {
            await window.saveSharedData('forum_data', data);
            try { if (window.ForumApp && window.ForumApp.renderHome) window.ForumApp.renderHome(); } catch (e) { }
        }
    } catch (e) {
        console.error('[ReverseCheck] Forum写入错误:', e);
    }
}

/* ════════════ 生日 适配器 ════════════ */
async function readUserBirthday(charId) {
    try {
        const data = await window.getLatestSharedData('birthday_data') || {};
        if (!data.birthday) return '【生日】未设置\n';

        let summary = `【生日 App】\n`;
        summary += `生日日期: ${data.birthday}\n`;

        const today = new Date();
        const parts = data.birthday.split('-');
        const next = new Date(today.getFullYear(), parseInt(parts[1]) - 1, parseInt(parts[2]));
        if (next < today) next.setFullYear(today.getFullYear() + 1);
        const daysLeft = Math.ceil((next - today) / (1000 * 60 * 60 * 24));
        summary += `距离下次生日: ${daysLeft}天\n`;

        if (data.partyHistory && data.partyHistory.length > 0) {
            const last = data.partyHistory[data.partyHistory.length - 1];
            summary += `上次派对好友: ${last.friends?.join('、') || '无'}\n`;
            summary += `收到礼物: ${last.gift || '无'}\n`;
        }

        return summary;
    } catch (e) {
        return '【生日】读取错误\n';
    }
}

async function writeUserBirthday(action) {
    try {
        const data = await window.getLatestSharedData('birthday_data') || {};
        let mod = false;

        if (action.type === 'change_birthday') {
            if (action.date) { data.birthday = action.date; mod = true; }
        }
        else if (action.type === 'reset_party') {
            data.partyHistory = [];
            mod = true;
        }

        if (mod) {
            await window.saveSharedData('birthday_data', data);
        }
    } catch (e) {
        console.error('[ReverseCheck] Birthday写入错误:', e);
    }
}
/* 上一行代码：    } catch (e) { */
/* 上一行代码：        console.error('[ReverseCheck] Birthday写入错误:', e); */
/* 上一行代码：    } */
/* 上一行代码：} */

/* ════════════ CW (炽界) 适配器 ════════════ */
async function readUserCW(charId) {
    try {
        // 读取 CW App 的特定存储 Key
        let data = await window.getLatestSharedData('cw_data_ins_vibe');
        if (!data) data = JSON.parse(localStorage.getItem('cw_data_ins_vibe') || '{}');
        if (!data.user && !data.chats) return '【CW炽界】未使用\n';

        const user = data.user || { name: '我', bio: '无简介' };
        const myPosts = (data.posts || []).filter(p => p.userId === 'me').slice(0, 5);
        const chats = data.chats || [];
        const matchQueue = data.matchQueue || [];

        let summary = `【CW 炽界 — 约会/交友数据】\n`;
        summary += `用户人设: ${user.name} (${user.tags?.join('、') || '无标签'})\n`;
        summary += `个性签名: ${user.bio}\n`;
        summary += `魅力值: ${user.charmValue || 0} | 获赞: ${user.likesCount || 0}\n`;

        summary += `\n💬 私信列表 (${chats.length}个对话):\n`;
        chats.slice(0, 6).forEach(chat => {
            const targetName = chat.user?.name || '未知用户';
            const msgs = chat.messages || [];
            const last3 = msgs.slice(-3);
            summary += `  与「${targetName}」:\n`;
            last3.forEach(m => {
                const sender = m.isSelf ? '用户' : targetName;
                // 过滤掉系统卡片代码只显示文本
                let content = m.content || '';
                if (content.includes('<div')) content = '[系统/图片卡片]';
                summary += `    [${sender}]: ${content}\n`;
            });
        });

        if (myPosts.length > 0) {
            summary += `\n📷 用户动态 (${myPosts.length}条):\n`;
            myPosts.forEach(p => {
                summary += `  - "${(p.content || '').substring(0, 30)}..." (${p.likes}赞)\n`;
            });
        }

        if (matchQueue.length > 0) {
            summary += `\n🔥 待匹配池: 还有 ${matchQueue.length} 人在等待滑卡\n`;
        }

        return summary;
    } catch (e) {
        return '【CW炽界】读取错误\n';
    }
}

async function writeUserCW(action) {
    try {
        let data = await window.getLatestSharedData('cw_data_ins_vibe');
        if (!data) data = JSON.parse(localStorage.getItem('cw_data_ins_vibe') || '{}');
        if (!data.chats) data.chats = [];
        if (!data.posts) data.posts = [];
        if (!data.user) data.user = { name: '我', avatar: '', postsCount: 0 };
        let mod = false;

        if (action.type === 'send_msg') {
            // 在 CW 里发消息 (isSelf: true 代表用户发的)
            if (action.target && action.content) {
                // 尝试按名字找到对应的聊天
                const chat = data.chats.find(c => c.user && c.user.name === action.target);
                if (chat) {
                    chat.messages.push({
                        content: String(action.content).trim(),
                        isSelf: true,
                        time: Date.now()
                    });
                    chat.lastTime = Date.now();

                    // 模拟对方回复 (如果有 targetReply)
                    if (action.targetReply) {
                        chat.messages.push({
                            content: String(action.targetReply).trim(),
                            isSelf: false,
                            time: Date.now() + 60000
                        });
                    }
                    mod = true;
                }
            }
        }
        else if (action.type === 'post') {
            // 发布动态
            if (action.content) {
                data.posts.unshift({
                    id: 'p_rev_' + Date.now(),
                    userId: 'me',
                    user: data.user, // 必须包含用户完整信息
                    content: String(action.content).trim(),
                    image: null, // 反向操作暂不支持配图纯文字
                    time: Date.now(),
                    likes: 0,
                    comments: [],
                    isLiked: false,
                    isSaved: false
                });
                data.user.postsCount = (data.user.postsCount || 0) + 1;
                mod = true;
            }
        }
        else if (action.type === 'delete_post') {
            // 删除动态
            if (action.target) {
                const keyword = action.target;
                const postIdx = data.posts.findIndex(p => p.userId === 'me' && p.content.includes(keyword));
                if (postIdx > -1) {
                    data.posts.splice(postIdx, 1);
                    data.user.postsCount = Math.max(0, (data.user.postsCount || 1) - 1);
                    mod = true;
                }
            }
        }
        else if (action.type === 'edit_bio') {
            // 修改签名
            if (action.content) {
                data.user.bio = String(action.content).trim();
                mod = true;
            }
        }

        if (mod) {
            await window.saveSharedData('cw_data_ins_vibe', data);
            // 尝试刷新 CW App 如果它已打开
            try {
                if (window.CWApp) {
                    window.CWApp.loadData();
                    window.CWApp.render();
                }
            } catch (e) { }
        }
    } catch (e) {
        console.error('[ReverseCheck] CW写入错误:', e);
    }
}
/* 下一行代码：    window.PhoneCheck = { */



    window.PhoneCheck = {

        // ============ 状态 ============
        state: {
            currentChar: null,
            charSettings: {},
            currentSubpage: null,
            subpageStack: [],
            diaryPage: 0,
            qqChatMemory: {},
            // 线下
            offlineTimer: null,
            offlineTimerStart: 0,
            offlineTimeTotal: 0,
            offlineTimeLeft: 0,
            offlineTraces: [],
            offlineTraceLevel: 0,
            offlineClues: [],
            offlineIdentity: '',
            offlineIdentityKey: '',
            offlineAbilities: null,
            offlineHome: null,
            offlineRoom: 0,
            offlineActionLog: [],
            offlineCharStatusMessages: [],
            offlineEnergy: 100,
            offlineMaxEnergy: 100,
            offlineReturned: false,
            offlineEscaped: false,
            offlineItemStates: {},
            offlineWarningShown: {},
          
            // ↓↓↓ 新增字段从这里开始 ↓↓↓
            offlineTrust: 100,
            offlineMaxTrust: 100,
            offlineCharLocation: 0,
            offlineCharActivity: '',
            offlineEventQueue: [],
            offlineEventCooldown: 0,
            offlineInteractionCount: 0,
            offlineArrivalShown: false,
            
            offlineConsecutiveActions: 0,
            offlineLastActionTime: 0,
            offlineCharWatching: false,
            offlineSafeWindow: false,
            offlineWatchTimer: null,
            offlineSafeTimer: null,
            offlineTrustThresholds: { 70: false, 50: false, 30: false },
            // ── 反向查手机 ──
            reverseCheckActive: false,
            reverseCheckPending: false,
            reverseCheckCharId: null,
            reverseCheckResult: null,
            reverseCheckForced: false,
            reverseCheckAborted: false,
            reverseCheckHistory: {},
            reverseCheckInProgress: false,
reverseCheckCount: 0,

            // ↑↑↑ 新增字段到这里结束 ↑↑↑

        },

        // ============ 初始化 ============
        init() {
            this.loadState();
            this.bindEvents();
            this.updateTime();
            setInterval(() => this.updateTime(), 60000);
        },

        loadState() {
            try {
                const saved = JSON.parse(localStorage.getItem(PC_STORAGE_KEY));
                if (saved && saved.charSettings) {
                    this.state.charSettings = saved.charSettings;
                    this.state.qqChatMemory = saved.qqChatMemory || {};
                }
            } catch (e) { /* ignore */ }
        },

        saveState() {
            const data = {
                charSettings: this.state.charSettings,
                qqChatMemory: this.state.qqChatMemory
            };
            localStorage.setItem(PC_STORAGE_KEY, JSON.stringify(data));
        },

        getCharSettings(charId) {
            if (!this.state.charSettings[charId]) {
                this.state.charSettings[charId] = {
                    packet: false,
                    reverse: false,
                    userPwd: '',
                    detectionProb: 0,
                    cache: {},
                    lockPassword: '',
                    lockHint: '',
                    passwordGenerated: false
                };
            }
            return this.state.charSettings[charId];
        },

        // ============ 事件绑定 ============
        bindEvents() {
            document.addEventListener('click', (e) => {
                const trigger = e.target.closest('#openPhoneCheckBtn, [data-app="phonecheck"]');
                if (trigger) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.open();
                }
            });

            document.getElementById('pcSelectBack')?.addEventListener('click', () => this.close());

            document.getElementById('pcUnlockBtn')?.addEventListener('click', () => this.tryUnlock());
            document.getElementById('pcPasswordInput')?.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.tryUnlock();
            });
            document.getElementById('pcForceBtn')?.addEventListener('click', () => this.forceBreak());

            document.getElementById('phoneCheckApp')?.addEventListener('click', (e) => {
                const icon = e.target.closest('.pc-app-icon[data-pcapp]');
                if (icon) {
                    e.stopPropagation();
                    this.openSubApp(icon.dataset.pcapp);
                }
            });

            document.getElementById('pcExitPhoneBtn')?.addEventListener('click', () => this.exitPhone());

            document.getElementById('pcSettingsBtn')?.addEventListener('click', () => this.showPage('pcSettingsPage'));
            document.getElementById('pcSettingsBack')?.addEventListener('click', () => this.showPage('pcHomePage'));

            document.getElementById('pcPacketToggle')?.addEventListener('change', (e) => {
                const cs = this.getCharSettings(this.state.currentChar?.id);
                cs.packet = e.target.checked;
                this.saveState();
            });

            document.getElementById('pcReverseToggle')?.addEventListener('change', (e) => {
                const cs = this.getCharSettings(this.state.currentChar?.id);
                cs.reverse = e.target.checked;
                document.getElementById('pcReverseConfig').style.display = e.target.checked ? 'flex' : 'none';
                this.saveState();
            });

            document.getElementById('pcSavePwdBtn')?.addEventListener('click', () => {
                const pwd = document.getElementById('pcUserPassword')?.value?.trim();
                if (!pwd) { this.toast('请输入密码'); return; }
                const cs = this.getCharSettings(this.state.currentChar?.id);
                cs.userPwd = pwd;
                this.saveState();
                this.toast('密码已保存');
            });

            document.querySelectorAll('.pc-generate').forEach(btn => {
                btn.addEventListener('click', () => {
                    const type = btn.dataset.type;
                    this.generateContent(type);
                });
            });

            document.querySelectorAll('.pc-sub-back').forEach(btn => {
                btn.addEventListener('click', () => this.closeSubApp());
            });

            document.getElementById('pcQQChatBack')?.addEventListener('click', () => this.closeSubpage('pcQQChat'));
            document.getElementById('pcQQSendBtn')?.addEventListener('click', () => this.qqSendMessage());
            document.getElementById('pcQQChatInput')?.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.qqSendMessage();
            });

            document.getElementById('pcSTDetailBack')?.addEventListener('click', () => this.closeSubpage('pcSTDetail'));
            document.getElementById('pcAccDetailBack')?.addEventListener('click', () => this.closeSubpage('pcAccDetail'));

            document.getElementById('pcNoteDetailBack')?.addEventListener('click', () => this.closeSubpage('pcNoteDetail'));
            document.getElementById('pcAddNoteBtn')?.addEventListener('click', () => this.openSubpage('pcNoteAdd'));
            document.getElementById('pcNoteAddBack')?.addEventListener('click', () => this.closeSubpage('pcNoteAdd'));
            document.getElementById('pcNoteSaveBtn')?.addEventListener('click', () => this.saveUserNote());

            document.getElementById('pcDiaryPrev')?.addEventListener('click', () => this.diaryFlip(-1));
            document.getElementById('pcDiaryNext')?.addEventListener('click', () => this.diaryFlip(1));

            document.getElementById('pcBrowserDetailBack')?.addEventListener('click', () => this.closeSubpage('pcBrowserDetail'));
            document.getElementById('pcPhotoDetailBack')?.addEventListener('click', () => this.closeSubpage('pcPhotoDetail'));
            document.getElementById('pcReverseBack')?.addEventListener('click', () => this.closeSubpage('pcReversePage'));

            document.getElementById('pcDetectionClose')?.addEventListener('click', () => {
                document.getElementById('pcDetectionAlert').style.display = 'none';
            });
        },

        // ============ 页面导航 ============
        showPage(pageId) {
            const app = document.getElementById('phoneCheckApp');
            app.querySelectorAll('.pc-page').forEach(p => p.classList.remove('pc-active'));
            const target = document.getElementById(pageId);
            if (target) target.classList.add('pc-active');
            if (pageId === 'pcSettingsPage') this.renderSettings();
        },

        openSubpage(pageId) {
            this.state.subpageStack.push(pageId);
            const el = document.getElementById(pageId);
            if (el) {
                el.classList.add('pc-active');
                el.style.animation = 'none';
                el.offsetHeight;
                el.style.animation = 'pcSlideIn 0.3s ease forwards';
            }
        },

        closeSubpage(pageId) {
            const el = document.getElementById(pageId);
            if (el) {
                el.style.animation = 'pcSlideOut 0.3s ease forwards';
                setTimeout(() => {
                    el.classList.remove('pc-active');
                    el.style.animation = '';
                }, 280);
            }
            const idx = this.state.subpageStack.indexOf(pageId);
            if (idx > -1) this.state.subpageStack.splice(idx, 1);
        },

        openSubApp(appName) {
            const pageId = APP_MAP[appName];
            if (!pageId) return;

            if (appName === 'offline') {
                this.initOffline();
            }

            this.state.currentSubpage = appName;
            this.openSubpage(pageId);
            this.addDetection(1);

            // 加载缓存（线下模式除外——线下由用户手动触发）
            if (appName !== 'offline') {
                const cs = this.getCharSettings(this.state.currentChar.id);
                if (cs.cache[appName]) {
                    this.renderApp(appName, cs.cache[appName]);
                }
            }
        },

        closeSubApp() {
            const appName = this.state.currentSubpage;
            if (!appName) return;
            const pageId = APP_MAP[appName];
            if (pageId) this.closeSubpage(pageId);
            this.state.currentSubpage = null;
            if (appName === 'offline') {
                this.offlineClearTimer();
            }
        },

        // ============ 入口/出口 ============
        open() {
            const app = document.getElementById('phoneCheckApp');
            app.style.display = 'flex';
            document.body.classList.add('pc-app-open');

            this.state.subpageStack = [];
            this.state.currentChar = null;
            this.state.currentSubpage = null;

            app.querySelectorAll('.pc-subpage').forEach(p => {
                p.classList.remove('pc-active');
                p.style.animation = '';
            });

            this.showPage('pcSelectPage');
            this.renderCharacterSelect();
        },

close() {
    try { this.offlineClearTimer(); } catch(e) {}
    try { if (this.state.offlineWatchTimer) { clearTimeout(this.state.offlineWatchTimer); this.state.offlineWatchTimer = null; } } catch(e) {}
    try { if (this.state.offlineSafeTimer) { clearTimeout(this.state.offlineSafeTimer); this.state.offlineSafeTimer = null; } } catch(e) {}
    try { if (this._scanTimer) { clearInterval(this._scanTimer); this._scanTimer = null; } } catch(e) {}
    try { this.hideReverseOverlay(); } catch(e) {}

    const app = document.getElementById('phoneCheckApp');
    if (app) app.style.display = 'none';
    document.body.classList.remove('pc-app-open');
    document.body.style.overflow = '';
    document.body.style.touchAction = '';

    if (typeof window.showPage === 'function') {
        window.showPage('homeScreen');
    }
},


        goHome() {
            if (this.state.subpageStack.length > 0) {
                const lastPage = this.state.subpageStack[this.state.subpageStack.length - 1];
                this.closeSubpage(lastPage);
                return;
            }
            const homePage = document.getElementById('pcHomePage');
            if (homePage?.classList.contains('pc-active')) {
                this.exitPhone();
                return;
            }
            this.close();
        },

exitPhone() {
    this.offlineClearTimer();
    if (this.state.offlineWatchTimer) { clearTimeout(this.state.offlineWatchTimer); this.state.offlineWatchTimer = null; }
    if (this.state.offlineSafeTimer) { clearTimeout(this.state.offlineSafeTimer); this.state.offlineSafeTimer = null; }
    document.body.classList.remove('pc-app-open');




            this.state.currentChar = null;
            this.state.currentSubpage = null;
            this.state.subpageStack = [];
            document.getElementById('phoneCheckApp').querySelectorAll('.pc-subpage').forEach(p => {
                p.classList.remove('pc-active');
                p.style.animation = '';
            });
            this.showPage('pcSelectPage');
            this.renderCharacterSelect();
        },

        // ============ 时间更新 ============
        updateTime() {
            const now = new Date();
            const h = String(now.getHours()).padStart(2, '0');
            const m = String(now.getMinutes()).padStart(2, '0');
            const timeStr = `${h}:${m}`;
            const days = ['日', '一', '二', '三', '四', '五', '六'];
            const dateStr = `${now.getMonth() + 1}月${now.getDate()}日 星期${days[now.getDay()]}`;

            const lockTime = document.getElementById('pcLockTime');
            const lockDate = document.getElementById('pcLockDate');
            const statusTime = document.getElementById('pcStatusTime');
            if (lockTime) lockTime.textContent = timeStr;
            if (lockDate) lockDate.textContent = dateStr;
            if (statusTime) statusTime.textContent = timeStr;
        },

        // ============ 角色选择（不再自动调 API） ============
async renderCharacterSelect() {
    const grid = document.getElementById('pcCharGrid');
    const noFriends = document.getElementById('pcNoFriends');
    if (!grid) return;

    // 🔴 修复：给数据读取加超时保护防止卡死
let characters = [];
try {
    characters = await Promise.race([
        this.getCharacters(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('数据读取超时')), 5000))
    ]);
} catch (e) {
    console.warn('[PhoneCheck] getCharacters 失败或超时:', e);
    characters = [];
}

if (characters.length === 0) {
    grid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:40px 20px;">
            <div style="font-size:36px;margin-bottom:12px;">😿</div>
            <div style="font-size:15px;font-weight:600;color:#333;margin-bottom:8px;">未能读取到角色</div>
            <div style="font-size:12px;color:#8E8E93;margin-bottom:20px;line-height:1.6;">可能是QQ应用尚未加载完毕<br>请先打开QQ添加好友后再回来</div>
            <button id="pcRetryLoadBtn" style="padding:10px 24px;border:none;border-radius:10px;background:#007AFF;color:#fff;font-size:14px;cursor:pointer;margin-bottom:10px;">🔄 重新读取</button>
            <br>
            <button id="pcGoQQBtn" style="padding:8px 20px;border:1px solid #007AFF;border-radius:10px;background:#fff;color:#007AFF;font-size:13px;cursor:pointer;">💬 去QQ添加好友</button>
        </div>
    `;
    document.getElementById('pcRetryLoadBtn')?.addEventListener('click', () => {
        this.renderCharacterSelect();
    });
    document.getElementById('pcGoQQBtn')?.addEventListener('click', () => {
        this.close();
        if (typeof window.showPage === 'function') window.showPage('qqApp');
    });
    if (noFriends) noFriends.style.display = 'none';
    return;
}




            if (noFriends) noFriends.style.display = 'none';

            // 预先解析所有头像（把 img_xxx 转成真实图片链接）
            const resolvedAvatars = await Promise.all(
                characters.map(c => this.getCachedImage(c.avatar))
            );

            grid.innerHTML = characters.map((c, idx) => {
                const resolvedAvatar = resolvedAvatars[idx];
                const avatarContent = resolvedAvatar
                    ? `<img src="${resolvedAvatar}" alt="${c.name}">`
                    : c.name.charAt(0);
                return `
                    <div class="pc-char-card" data-charid="${this.escapeHtml(c.id)}" data-charname="${this.escapeHtml(c.name)}">
                        <div class="pc-char-avatar" style="${!resolvedAvatar && c.avatarBg ? 'background:' + c.avatarBg : ''}">${avatarContent}</div>

                        <div class="pc-char-name">${this.escapeHtml(c.name)}</div>
                    </div>
                `;
            }).join('');

grid.querySelectorAll('.pc-char-card').forEach(card => {
    card.addEventListener('click', () => {
        const charId = card.dataset.charid;
        const charName = card.dataset.charname;
        this.selectCharacter({ id: charId, name: charName, avatar: card.querySelector('img')?.src || '' });
    });
});

        },


async getCharacters() {
    let chars = [];
    try {
        const qqApp = window.QQApp;
        if (qqApp && qqApp.store) {
            // 🔴 核心修复：等待 store 异步初始化完成后再读取数据
if (typeof qqApp.store.ensureReady === 'function') {
    await Promise.race([
        qqApp.store.ensureReady(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('ensureReady超时')), 3000))
    ]).catch(e => {
        console.warn('[PhoneCheck] ensureReady 超时或失败跳过:', e);
    });
}


            let friends = null;
            const store = qqApp.store;
            if (typeof store.get === 'function') {
                const sd = store.get();
                if (sd && Array.isArray(sd.friends)) friends = sd.friends;
            }
            if (!friends && store.data && Array.isArray(store.data.friends)) friends = store.data.friends;
            if (!friends && store.state && Array.isArray(store.state.friends)) friends = store.state.friends;
            if (!friends && store._data && Array.isArray(store._data.friends)) friends = store._data.friends;
            if (!friends && store._state && Array.isArray(store._state.friends)) friends = store._state.friends;
            if (!friends && store._cache && Array.isArray(store._cache.friends)) friends = store._cache.friends;

            if (friends && friends.length > 0) {
                chars = friends.map(f => ({
                    id: f.id || f.name,
                    name: f.name || f.nickname || 'unknown',
                    avatar: f.avatar || '',
                    persona: f.persona || '',
                    memory: f.memory || {},
                    userPersona: f.userPersona || '',
                    realName: f.realName || '',
                    settings: f.settings || {},
                    wallet: f.wallet || {},
                    otherChats: f.otherChats || [],
                    sharedMedia: f.sharedMedia || {}
                }));
            }
        }
    } catch (e) { console.error('[PhoneCheck] Failed to read from QQApp:', e); }

    // 🔴 新增兜底：如果 QQApp 读不到直接从 IndexedDB 读取
    if (chars.length === 0) {
        try {
            const dbData = await window.getLatestQQData();
            if (dbData && Array.isArray(dbData.friends) && dbData.friends.length > 0) {
                chars = dbData.friends.map(f => ({
                    id: f.id || f.name,
                    name: f.name || f.nickname || 'unknown',
                    avatar: f.avatar || '',
                    persona: f.persona || '',
                    memory: f.memory || {},
                    userPersona: f.userPersona || '',
                    realName: f.realName || '',
                    settings: f.settings || {},
                    wallet: f.wallet || {},
                    otherChats: f.otherChats || [],
                    sharedMedia: f.sharedMedia || {}
                }));
                console.log(`✅ [PhoneCheck] 从 IndexedDB 兜底读取到 ${chars.length} 个角色`);
            }
        } catch (e) { console.error('[PhoneCheck] IndexedDB fallback failed:', e); }
    }

    if (chars.length === 0 && window.DB) {
        try {
            const allData = window.DB.friends || window.DB.getFriends?.() || [];
            if (Array.isArray(allData) && allData.length > 0) {
                chars = allData.map(f => ({
                    id: f.id || f.name || f.uid,
                    name: f.name || f.nickname || f.id,
                    avatar: f.avatar || f.avatarUrl || '',
                    persona: f.persona || f.systemPrompt || f.description || ''
                }));
            }
        } catch (e) { /* ignore */ }
    }

    if (chars.length === 0) {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('pc_') || key === PC_STORAGE_KEY) continue;
            try {
                const val = JSON.parse(localStorage.getItem(key));
                if (val && typeof val === 'object' && !Array.isArray(val)
                    && Array.isArray(val.friends) && val.friends.length > 0
                    && val.friends[0] && (val.friends[0].name || val.friends[0].nickname)) {
                    chars = val.friends.map(f => ({
                        id: f.id || f.name || String(Math.random()),
                        name: f.name || f.nickname || 'unknown',
                        avatar: f.avatar || '',
                        persona: f.persona || '',
                        memory: f.memory || {},
                        userPersona: f.userPersona || ''
                    }));
                    break;
                }
                if (Array.isArray(val) && val.length > 0 && val[0]
                    && (val[0].name || val[0].nickname) && val[0].persona) {
                    chars = val.map(f => ({
                        id: f.id || f.name || String(Math.random()),
                        name: f.name || f.nickname || 'unknown',
                        avatar: f.avatar || '',
                        persona: f.persona || ''
                    }));
                    break;
                }
            } catch (e) { /* ignore */ }
        }
    }
    return chars;
},

        /* ── 头像ID解析：把 img_xxx 转成真实图片链接 ── */
        async getCachedImage(id) {
            if (!id) return '';
            if (!this._imageCache) this._imageCache = new Map();
            if (this._imageCache.has(id)) return this._imageCache.get(id);

            let img = '';
            if (id.startsWith('img_')) {
                try {
                    if (window.db && typeof window.db.getImage === 'function') {
                        img = await window.db.getImage(id);
                    }
                } catch (e) {
                    console.error('[PhoneCheck] getCachedImage error:', e);
                    img = '';
                }
            } else if (id.startsWith('http') || id.startsWith('data:')) {
                img = id;
            }

            if (img) this._imageCache.set(id, img);
            return img;
        },

        /* ── 选择角色：纯本地操作不调 API ── */
async selectCharacter(charData) {
    // 如果传入的数据不完整尝试从 IndexedDB 补全
    if (!charData.persona && charData.id) {
        try {
            const qqData = await Promise.race([
                window.getLatestQQData(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('超时')), 3000))
            ]);
            const fullFriend = (qqData.friends || []).find(f => f.id === charData.id);
            if (fullFriend) {
                charData.name = fullFriend.name || charData.name;
                charData.avatar = fullFriend.avatar || charData.avatar || '';
                charData.persona = fullFriend.persona || '';
            }
        } catch (e) {
            console.warn('[PhoneCheck] selectCharacter 补全数据失败:', e);
        }
    }

    // 解析头像
    let resolvedAvatar = '';
    if (charData.avatar) {
        if (charData.avatar.startsWith('http') || charData.avatar.startsWith('data:') || charData.avatar.startsWith('blob:')) {
            resolvedAvatar = charData.avatar;
        } else {
            resolvedAvatar = await this.getCachedImage(charData.avatar);
        }
    }

    this.state.currentChar = {
        id: charData.id,
        name: charData.name,
        avatar: charData.avatar || '',
        resolvedAvatar: resolvedAvatar || '',
        persona: charData.persona || ''
    };

    const lockAvatar = document.getElementById('pcLockAvatar');
    const lockName = document.getElementById('pcLockName');
    if (lockAvatar) {
        if (resolvedAvatar) {
            lockAvatar.innerHTML = `<img src="${resolvedAvatar}">`;
        } else {
            lockAvatar.textContent = charData.name.charAt(0);
        }
    }
    if (lockName) lockName.textContent = `${charData.name}的手机`;

    document.getElementById('pcPasswordInput').value = '';
    this.updateTime();

    const cs = this.getCharSettings(charData.id);
    this.renderLockHint(cs);

    this.showPage('pcLockPage');
},



renderLockHint(cs) {
    let hintArea = document.getElementById('pcLockHintArea');
    if (!hintArea) {
        const lockPage = document.getElementById('pcLockPage');
        if (!lockPage) return;
        const div = document.createElement('div');
        div.id = 'pcLockHintArea';
        div.style.cssText = 'text-align:center;margin-top:10px;padding:0 20px;';

        // 🔴 修复：多种挂载方式确保按钮一定能出现在页面上
        const pwdInput = lockPage.querySelector('.pc-lock-input-area');
        if (pwdInput) {
            pwdInput.after(div);
        } else {
            // 备选方案：如果找不到输入区域直接添加到锁屏页末尾
            lockPage.appendChild(div);
        }
        hintArea = div;
    }

    const hasHint = cs.passwordGenerated && cs.lockHint;
    const charName = this.escapeHtml(this.state.currentChar?.name || 'TA');

    // 🔴 核心修复：使用内联 onclick="PhoneCheck.goToQQAskPassword()"
    // 替代原来的 setTimeout + getElementById 绑定方式
    // 这样无论 DOM 状态如何只要按钮可见点击就一定能执行
    hintArea.innerHTML = `
        <div style="font-size:12px;color:#8E8E93;margin-bottom:12px;">
            ${hasHint ? `🔒 提示：${this.escapeHtml(cs.lockHint)}` : '🔒 密码未知——试试去QQ问问TA？'}
        </div>
        <button onclick="PhoneCheck.goToQQAskPassword()" style="
            display:inline-flex;
            align-items:center;
            gap:8px;
            padding:12px 24px;
            border:none;
            border-radius:25px;
            background:linear-gradient(135deg, #12B7F5, #007AFF);
            color:#fff;
            font-size:14px;
            font-weight:600;
            cursor:pointer;
            box-shadow:0 4px 15px rgba(0,122,255,0.3);
            transition:all 0.2s;
            animation:pcFadeIn 0.5s ease;
        " onmouseover="this.style.transform='scale(1.05)';this.style.boxShadow='0 6px 20px rgba(0,122,255,0.4)'"
           onmouseout="this.style.transform='scale(1)';this.style.boxShadow='0 4px 15px rgba(0,122,255,0.3)'">
            <i class="fas fa-comment-dots" style="font-size:16px;"></i>
            去QQ问TA要密码
        </button>
        <div style="font-size:11px;color:#C7C7CC;margin-top:8px;">
            点击后将跳转到与${charName}的QQ聊天
        </div>
    `;
},


async goToQQAskPassword() {
    const char = this.state.currentChar;
    if (!char) {
        this.toast('未选择角色');
        return;
    }

    const charId = char.id;
    const charName = char.name;
const cs = this.getCharSettings(charId);

    // 🔴 核心修复：不再调用 this.close()
    // 原因：close() 内部会先执行 showPage('homeScreen') 跳回主屏幕
    // 然后这里再调 showPage('qqApp')，两次跳转冲突导致失败
    // 改为：手动隐藏查手机界面 + 直接跳QQ，一步到位
    // 🔴 核心修复：跳转QQ之前必须先生成密码
    // 否则AI会被提示"你还没设置密码"，然后现场编一个假密码告诉用户
    // 但这个假密码不会写入PhoneCheck，用户拿着假密码回来解锁必然失败
    if (!cs.passwordGenerated) {
        this.showLoading();
        try {
            await this.generateCharPassword(char);
        } catch (e) {
            // 生成失败时设置默认密码确保至少有一个可用的密码
            if (!cs.lockPassword) {
                cs.lockPassword = '1234';
                cs.lockHint = '默认密码（生成失败）';
                cs.passwordGenerated = true;
                this.saveState();
            }
        }
        this.hideLoading();
    }

    // 1. 手动隐藏查手机界面
    const phoneApp = document.getElementById('phoneCheckApp');
    if (phoneApp) phoneApp.style.display = 'none';
    document.body.classList.remove('pc-app-open');

    // 清理线下模式的定时器（和 close() 一样的清理逻辑）
    this.offlineClearTimer();
    if (this.state.offlineWatchTimer) { clearTimeout(this.state.offlineWatchTimer); this.state.offlineWatchTimer = null; }
    if (this.state.offlineSafeTimer) { clearTimeout(this.state.offlineSafeTimer); this.state.offlineSafeTimer = null; }

    // 2. 直接跳转到QQ应用（跳过主屏幕）
    if (typeof window.showPage === 'function') {
        window.showPage('qqApp');
    }

    // 3. 等待QQ界面渲染完成后打开与角色的聊天窗口
    setTimeout(() => {
        if (window.QQApp) {
            // 确保 store 已就绪
            const data = window.QQApp.store.get();
            const friend = data.friends.find(f => f.id === charId);

            if (friend) {
                // 打开聊天窗口
                window.QQApp.openChat(charId, 'friend');

                // 4. 预填消息并聚焦输入框
                setTimeout(() => {
                    const input = document.getElementById('chatInput');
                    if (input) {
                        input.value = '你手机密码是多少？';
                        input.focus();
                    }
                }, 400);
            } else {
                if (window.Utils) {
                    window.Utils.showToast(`在QQ好友列表中未找到${charName}`);
                }
            }
        }
    }, 600); // 🔴 给QQ 600ms渲染时间（比原来的300ms更保险）
},


        // ============ 解锁（首次尝试时才生成密码） ============
async tryUnlock() {
    const pwd = document.getElementById('pcPasswordInput')?.value?.trim();
    if (!pwd) { this.toast('请输入密码'); return; }

    const char = this.state.currentChar;
    if (!char) return;

    const cs = this.getCharSettings(char.id);

    // 如果还没生成过密码→第一次解锁尝试时才调 API
    if (!cs.passwordGenerated) {
        this.showLoading();
        try {
            await this.generateCharPassword(char);
        } catch (e) {
            cs.lockPassword = '';
            cs.passwordGenerated = true;
        }
        this.hideLoading();
    }

    const correctPwd = (cs.lockPassword || '').trim();

    // 如果密码为空（生成失败或未设置）直接放行
    if (!correctPwd) {
        this.enterPhone();
        return;
    }

    // 🔴 核心修复：多层模糊匹配支持长英文密码
    const inputLower = pwd.toLowerCase();
    const correctLower = correctPwd.toLowerCase();

    // 层1：完全匹配（忽略大小写）
    let matched = inputLower === correctLower;

    // 层2：去除所有空格后匹配
    if (!matched) {
        const inputNoSpace = inputLower.replace(/\s+/g, '');
        const correctNoSpace = correctLower.replace(/\s+/g, '');
        matched = inputNoSpace === correctNoSpace;
    }

    // 层3：只保留字母和数字后匹配（忽略特殊字符）
    if (!matched) {
        const inputAlphaNum = inputLower.replace(/[^a-z0-9]/g, '');
        const correctAlphaNum = correctLower.replace(/[^a-z0-9]/g, '');
        if (inputAlphaNum.length > 0 && correctAlphaNum.length > 0) {
            matched = inputAlphaNum === correctAlphaNum;
        }
    }

    // 层4：输入包含正确密码（用户可能输入了"密码是xxx"）
    if (!matched) {
        const correctAlphaNum = correctLower.replace(/[^a-z0-9]/g, '');
        const inputAlphaNum = inputLower.replace(/[^a-z0-9]/g, '');
        if (correctAlphaNum.length >= 3 && inputAlphaNum.includes(correctAlphaNum)) {
            matched = true;
        }
    }

    if (!matched) {
        this.toast('密码错误——试试去问问TA？');
        const input = document.getElementById('pcPasswordInput');
        if (input) {
            input.style.animation = 'none';
            input.offsetHeight;
            input.style.animation = 'pcShake 0.4s ease';
            setTimeout(() => { input.style.animation = ''; }, 400);
        }
        this.renderLockHint(cs);
        return;
    }

    this.enterPhone();
},


        forceBreak() {
            this.addDetection(20);
            const char = this.state.currentChar;
            if (char) {
                const cs = this.getCharSettings(char.id);
                if (Math.random() < 0.5) {
                    cs.passwordGenerated = false;
                    this.toast('强制破解成功（角色可能会改密码）');
                } else {
                    this.toast('强制破解成功');
                }
            }
            setTimeout(() => this.enterPhone(), 500);
        },

        /* ── 密码生成 ── */
        async generateCharPassword(charData) {
            const cs = this.getCharSettings(charData.id);
            try {
                const prompt = [
                    {
                        role: 'system',
                        content: `你正在为一个"查手机"模拟游戏设定角色的锁屏密码。
角色名：${charData.name}
角色人设：${charData.persona || '人设不详请根据名字发挥'}
要求：
1. 根据角色性格爱好设一个4-8位密码（数字、字母或混合）
2. 密码要有角色特色
3. 给一个含蓄但有线索的提示语（不能直接说密码但暗示方向）
4. 严格按JSON格式回复
JSON格式：
{
  "password": "密码",
  "hint": "提示语（20字以内）",
  "reason": "为什么设这个密码（第一人称30字以内）"
}`
                    },
                    { role: 'user', content: `请为${charData.name}生成锁屏密码` }
                ];
                const response = await this.callAPI(prompt);
                const data = this.parseJSON(response);
                cs.lockPassword = (data.password || '1234').toString().trim();
                cs.lockHint = data.hint || '试试和TA聊聊？';
                cs.lockReason = data.reason || '';
                cs.passwordGenerated = true;
                this.saveState();
            } catch (e) {
                console.error('[PhoneCheck] Password gen error:', e);
                cs.lockPassword = '1234';
                cs.lockHint = '默认密码：1234（生成失败）';
                cs.passwordGenerated = true;
                this.saveState();
            }
        },

        /* ── 角色改密码 ── */
        async changeCharPassword() {
            const char = this.state.currentChar;
            if (!char) return;
            const cs = this.getCharSettings(char.id);
            this.showLoading();
            try {
                const oldPwd = cs.lockPassword;
                const prompt = [
                    {
                        role: 'system',
                        content: `你是"${char.name}"。人设：${char.persona || '人设不详'}
你决定更换手机锁屏密码（旧密码是"${oldPwd}"）。
新密码不能和旧密码一样。
JSON格式：
{ "password": "新密码（4-8位）", "hint": "新提示语（20字以内）", "reason": "为什么改（第一人称30字以内）" }`
                    },
                    { role: 'user', content: '请更换密码' }
                ];
                const response = await this.callAPI(prompt);
                const data = this.parseJSON(response);
                cs.lockPassword = (data.password || '0000').toString().trim();
                cs.lockHint = data.hint || '密码已更换';
                cs.lockReason = data.reason || '';
                this.saveState();
                this.toast(`${char.name}已更换密码`);
            } catch (e) {
                this.toast('密码更换失败');
            } finally {
                this.hideLoading();
            }
        },

        async enterPhone() {

            const char = this.state.currentChar;
            if (!char) return;
            document.getElementById('pcStatusName').textContent = char.name;
            const cs = this.getCharSettings(char.id);
            if (typeof cs.detectionProb === 'undefined') cs.detectionProb = 0;
            this.updateTime();
            this.showPage('pcHomePage');
            await this.renderHomeScreen();

        },

        // ============ 桌面渲染 ============
        async renderHomeScreen() {
            const char = this.state.currentChar;
            if (!char) return;
            const wallpaper = document.querySelector('#pcHomePage .pc-phone-wallpaper');
            const dock = document.querySelector('#pcHomePage .pc-phone-dock');
            if (!wallpaper) return;

            const appsTop = [
                { key: 'qq',         emoji: '💬', label: 'QQ' },
                { key: 'screentime', emoji: '⏱',  label: '屏幕' },
                { key: 'accounting', emoji: '💰', label: '记账' },
                { key: 'notes',      emoji: '📝', label: '备忘' },
            ];
            const appsBot = [
                { key: 'diary',   emoji: '📖', label: '日记' },
                { key: 'browser', emoji: '🌐', label: '浏览器' },
                { key: 'photos',  emoji: '📷', label: '相册' },
                { key: 'offline', emoji: '🏠', label: '线下' },
            ];

            const renderGroup = (list) => list.map(a => `
                <div class="pc-app-icon" data-pcapp="${a.key}">
                    <div class="pc-icon-box">${a.emoji}</div>
                    <span>${a.label}</span>
                </div>
            `).join('');

            const charInit = char.name.charAt(0);
            const hasImg = !!char.resolvedAvatar;
            const avatarHtml = hasImg ? `<img src="${char.resolvedAvatar}" alt="">` : `<span>${charInit}</span>`;

            // ── 读取用户（"你"）的头像 ──
            let userAvatarHtml = '<span>♡</span>';
            try {
                let userAvatarId = '';
                // 先从 QQApp.store 读
                if (window.QQApp && window.QQApp.store) {
                    const store = window.QQApp.store;
                    const sd = store.data || store.state || (typeof store.get === 'function' ? store.get() : null) || store._data || store._state;
                    if (sd && sd.user && sd.user.avatar) {
                        userAvatarId = sd.user.avatar;
                    }
                }
                // 再从 localStorage 读
                if (!userAvatarId) {
                    const qqData = await window.getLatestQQData();
                    userAvatarId = qqData.user?.avatar || '';
                }
                if (userAvatarId) {
                    const resolvedUserAvatar = await this.getCachedImage(userAvatarId);
                    if (resolvedUserAvatar) {
                        userAvatarHtml = `<img src="${resolvedUserAvatar}" alt="">`;
                    }
                }
            } catch (e) { /* ignore */ }

            wallpaper.innerHTML = `
                <div class="pc-home-layout">
                    <div class="pc-home-banner">
                        <div class="pc-banner-ava">${avatarHtml}</div>
                        <div class="pc-banner-mid">
                            <div class="pc-banner-wave">〰〰 ୨୧ 〰〰</div>
                            <div class="pc-banner-kaomoji">( ˊᵕˋ )♡.°⑅</div>
                        </div>
                        <div class="pc-banner-ava pc-banner-ava-you">${userAvatarHtml}</div>
                    </div>
                    <div class="pc-home-row">
                        <div class="pc-home-icon-group">${renderGroup(appsTop)}</div>
                        <div class="pc-home-widget pc-widget-dark">
                            <div class="pc-wd-corner-tl">✦</div>
                            <div class="pc-wd-corner-tr">✦</div>
                            <div class="pc-wd-initial">${charInit}</div>
                            <div class="pc-wd-rule">─── ✧ ───</div>
                            <div class="pc-wd-name">${this.escapeHtml(char.name)}</div>
                            <div class="pc-wd-sub">⁺˳✧༚ ♫ ✧˳⁺</div>
                            <div class="pc-wd-corner-bl">✦</div>
                            <div class="pc-wd-corner-br">✦</div>
                        </div>
                    </div>
                    <div class="pc-home-row">
                        <div class="pc-home-widget pc-widget-pin">
                            <div class="pc-pin-hook">⊱─────⊰</div>
                            <div class="pc-pin-chains">
                                <div class="pc-pin-chain"><div class="pc-chain-line"></div><div class="pc-chain-charm">🎀</div></div>
                                <div class="pc-pin-chain"><div class="pc-chain-line"></div><div class="pc-chain-charm">⭐</div></div>
                                <div class="pc-pin-chain"><div class="pc-chain-line"></div><div class="pc-chain-charm">👻</div></div>
                                <div class="pc-pin-chain"><div class="pc-chain-line"></div><div class="pc-chain-charm">♡</div></div>
                            </div>
                            <div class="pc-pin-label">୨୧ charm ୨୧</div>
                        </div>
                        <div class="pc-home-icon-group">${renderGroup(appsBot)}</div>
                    </div>
                </div>
            `;

            if (dock) {
                dock.innerHTML = `
                    <div class="pc-home-dock-float">
                        <div class="pc-dock-ghost" onclick="PhoneCheck.openBookmarkedDiaries()">👼</div>
                        <div class="pc-dock-ghost" onclick="PhoneCheck.exitPhone()">🚪</div>
                        <div class="pc-dock-ghost" onclick="PhoneCheck.showPage('pcSettingsPage')">⚙️</div>
                    </div>
                `;
            }
        },


        // ============ 设置渲染 ============
        renderSettings() {
            const char = this.state.currentChar;
            if (!char) return;
            const cs = this.getCharSettings(char.id);
            document.getElementById('pcPacketToggle').checked = cs.packet || false;
            document.getElementById('pcReverseToggle').checked = cs.reverse || false;
            document.getElementById('pcReverseConfig').style.display = cs.reverse ? 'flex' : 'none';
                        // 反向查手机——手动触发按钮
            let reverseTestSection = document.getElementById('pcReverseTestSection');
            if (!reverseTestSection) {
                const settingsContent = document.querySelector('#pcSettingsPage .pc-settings-body');
                if (settingsContent) {
                    const div = document.createElement('div');
                    div.id = 'pcReverseTestSection';
                    div.className = 'pc-setting-card';
                    div.style.display = 'none';
                    div.innerHTML = `
                        <div class="pc-setting-row">
                            <div class="pc-setting-info">
                                <i class="fas fa-mobile-alt" style="color:#FF3B30"></i>
                                <span>测试反向查手机</span>
                            </div>
                        </div>
                        <div class="pc-setting-desc">立即让角色请求查你的手机（角色会在QQ里发消息问你要密码）</div>
                        <button id="pcManualReverseBtn" style="width:100%;padding:12px;border:none;border-radius:10px;background:linear-gradient(135deg,#FF3B30,#FF6482);color:#fff;font-size:14px;font-weight:600;cursor:pointer;margin-top:10px;">📱 让角色查我的手机</button>
                        <div id="pcReverseStatusHint" style="font-size:11px;color:#8E8E93;margin-top:8px;text-align:center;"></div>
                    `;
                    settingsContent.appendChild(div);
                    document.getElementById('pcManualReverseBtn')?.addEventListener('click', () => {
                        PhoneCheck.manualTriggerReverse();
                    });
                    reverseTestSection = div;
                }
            }
            if (reverseTestSection) {
                reverseTestSection.style.display = cs.reverse ? 'block' : 'none';
                const hint = document.getElementById('pcReverseStatusHint');
                if (hint) {
                    if (this.state.reverseCheckPending) hint.textContent = '⏳ 角色正在等你回复密码...';
                    else if (this.state.reverseCheckActive) hint.textContent = '📱 角色正在查你的手机...';
                    else hint.textContent = cs.userPwd ? `🔒 当前密码: ${cs.userPwd}` : '⚠️ 未设置密码角色可以直接进入';
                }
            }

            document.getElementById('pcUserPassword').value = cs.userPwd || '';

            const prob = Math.min(100, Math.round(cs.detectionProb || 0));
            document.getElementById('pcDetectionValue').textContent = prob + '%';
            document.getElementById('pcDetectionFill').style.width = prob + '%';

            // 密码管理区域
            let pwdSection = document.getElementById('pcPwdManageSection');
            if (!pwdSection) {
                const settingsContent = document.querySelector('#pcSettingsPage .pc-settings-content');
                if (settingsContent) {
                    const div = document.createElement('div');
                    div.id = 'pcPwdManageSection';
                    div.className = 'pc-settings-group';
                    div.innerHTML = `
                        <div class="pc-settings-label">🔐 角色锁屏密码管理</div>
                        <div class="pc-settings-row">
                            <span>当前密码</span>
                            <span id="pcCurrentPwdDisplay" style="font-family:monospace;color:#FF9500;">***</span>
                            <button id="pcShowPwdBtn" style="font-size:12px;padding:2px 8px;border:1px solid #ddd;border-radius:4px;background:#fff;cursor:pointer;">显示</button>
                        </div>
                        <div class="pc-settings-row">
                            <span>密码提示</span>
                            <span id="pcPwdHintDisplay" style="color:#8E8E93;font-size:13px;"></span>
                        </div>
                        <div style="display:flex;gap:8px;margin-top:8px;">
                            <button id="pcChangePwdBtn" style="flex:1;padding:8px;border:none;border-radius:8px;background:#FF9500;color:#fff;font-size:13px;cursor:pointer;">让角色改密码</button>
                            <button id="pcRegenPwdBtn" style="flex:1;padding:8px;border:none;border-radius:8px;background:#007AFF;color:#fff;font-size:13px;cursor:pointer;">重新生成密码</button>
                        </div>
                    `;
                    settingsContent.appendChild(div);

                    document.getElementById('pcShowPwdBtn')?.addEventListener('click', () => {
                        const disp = document.getElementById('pcCurrentPwdDisplay');
                        const btn = document.getElementById('pcShowPwdBtn');
                        const ccs = this.getCharSettings(this.state.currentChar?.id);
                        if (disp.textContent === '***') {
                            disp.textContent = ccs.lockPassword || '未生成';
                            btn.textContent = '隐藏';
                        } else {
                            disp.textContent = '***';
                            btn.textContent = '显示';
                        }
                    });
                    document.getElementById('pcChangePwdBtn')?.addEventListener('click', () => this.changeCharPassword());
                    document.getElementById('pcRegenPwdBtn')?.addEventListener('click', async () => {
                        const ccs = this.getCharSettings(this.state.currentChar?.id);
                        ccs.passwordGenerated = false;
                        this.showLoading();
                        await this.generateCharPassword(this.state.currentChar);
                        this.hideLoading();
                        this.renderSettings();
                        this.toast('密码已重新生成');
                    });
                    pwdSection = div;
                }
            }
            const pwdDisp = document.getElementById('pcCurrentPwdDisplay');
            const hintDisp = document.getElementById('pcPwdHintDisplay');
            if (pwdDisp) pwdDisp.textContent = '***';
            if (hintDisp) hintDisp.textContent = cs.lockHint || (cs.passwordGenerated ? '无' : '尚未生成');
            const showBtn = document.getElementById('pcShowPwdBtn');
            if (showBtn) showBtn.textContent = '显示';
        },

        // ============ 抓包检测 ============
addDetection(amount) {
    const char = this.state.currentChar;
    if (!char) return;
    const cs = this.getCharSettings(char.id);
    if (!cs.packet) return;
    cs.detectionProb = Math.min(100, (cs.detectionProb || 0) + amount);


            this.saveState();
            const roll = Math.random() * 100;
            if (roll < cs.detectionProb) {
                this.triggerDetection();
                cs.detectionProb = Math.max(0, cs.detectionProb - 30);
                this.saveState();
            }
        },

/* ============================================================
   修复 triggerDetection：检测到偷看时消息需同步发送到主界面QQ
   ============================================================ */

/* ============================================================
   Phone Check - 修复抓包时自动生成用户回复的 Bug
   ============================================================ */

        triggerDetection: async function() {
            // [系统日志] 启动抓包检测流程
            console.group("🕵️‍♂️ PhoneCheck: Trigger Detection Protocol");

            const char = this.state.currentChar;
            // 基础校验：如果没有角色直接退出
            if (!char) {
                console.error("❌ Error: No character selected.");
                console.groupEnd();
                return;
            }

            // 获取角色配置
            const cs = this.getCharSettings(char.id);
            const now = new Date();
            const hourStr = String(now.getHours()).padStart(2, '0');
            const minStr = String(now.getMinutes()).padStart(2, '0');
            const baseTime = `${hourStr}:${minStr}`;

            // --------------------------------------------------------
            // 🟢 核心增强 1：深度同步 QQ 关系链与记忆库 (防崩坏)
            // --------------------------------------------------------
            let currentRelation = "普通朋友"; // 默认关系
            let memorySummary = "暂无";       // 默认记忆
            let recentChatContext = "";       // 默认上下文
            let userNickname = "用户";        // 默认称呼

            try {
                // 尝试从本地存储读取 QQ 数据大对象
                const rawQQData = JSON.stringify(window.getSharedData('qq_data') || {});
                const qqData = rawQQData ? JSON.parse(rawQQData) : {};

                // 提取用户昵称
                if (qqData.user && qqData.user.name) {
                    userNickname = qqData.user.name;
                }

                // 在好友列表中查找当前角色
                const friendData = qqData.friends?.find(f => f.id === char.id);

                if (friendData) {
                    console.log("✅ 同步成功：找到 QQ 好友数据", friendData.name);

                    // 1. 同步关系 (关键：区分情侣/死对头)
                    if (friendData.relationship && friendData.relationship.type) {
                        currentRelation = friendData.relationship.type;
                        console.log("🔗 当前关系锁定为:", currentRelation);
                    } else {
                        console.log("⚠️ 未找关系字段降级为普通朋友");
                    }

                    // 2. 同步长期记忆 (防止失忆)
                    if (friendData.memory && friendData.memory.summary) {
                        // 截取最后800字防止 Token 溢出同时保证信息量
                        memorySummary = friendData.memory.summary.slice(-800);
                        console.log("🧠 记忆海马体同步完成");
                    }

                    // 3. 同步最近聊天记录 (防止说话牛头不对马嘴)
                    const chatMsgs = qqData.messages?.[char.id] || [];
                    if (chatMsgs && chatMsgs.length > 0) {
                        // 取最近 15 条消息构建对话流
                        const recentSlice = chatMsgs.slice(-15);
                        recentChatContext = recentSlice.map(m => {
                            const senderLabel = m.senderId === 'user' ? '我' : char.name;
                            const contentLabel = m.type === 'image' ? '[图片]' : (m.content || '');
                            return `[${senderLabel}]: ${contentLabel}`;
                        }).join('\n');
                        console.log("💬 最近聊天上下文构建完成长度:", recentSlice.length);
                    }
                } else {
                    console.warn("⚠️ 警告：无法在 QQ 好友列表中找到此 ID，可能存在数据不同步");
                }
            } catch (e) {
                console.error("❌ Sync Error (Critical):", e);
                // 发生错误时保持默认值确保程序不崩
            }

            // --------------------------------------------------------
            // 🟢 核心增强 2：收集模拟手机内的行为痕迹
            // --------------------------------------------------------
            let chatHistoryContext = '';
            let passwordGivenVoluntarily = false;

            // 检查模拟手机内的 QQ 缓存
            if (cs.cache && cs.cache.qq && cs.cache.qq.chats) {
                const allMsgs = [];
                // 遍历所有会话提取消息
                cs.cache.qq.chats.forEach(chat => {
                    const msgs = chat.messages || [];
                    msgs.forEach(m => {
                        allMsgs.push({
                            sender: m.sender || '?',
                            content: m.content || '',
                            isCharacter: m.isCharacter
                        });
                    });
                });

                // 提取最近 30 条作为上下文补充
                const recentMsgs = allMsgs.slice(-30);
                if (recentMsgs.length > 0) {
                    chatHistoryContext = recentMsgs.map(m => `[${m.sender}]: ${m.content}`).join('\n');
                }
            }

            // 检查密码是否是角色主动给的 (这决定了它是生气还是淡定)
            // 扩展关键词库从您的描述看这一步很重要
            const safeKeywords = ['给你', '让你', '随便看', '不介意', '没什么好藏', '密码是', '解锁'];
            if (cs.lockReason) {
                const reasonLower = cs.lockReason.toLowerCase();
                const matchedKeyword = safeKeywords.find(k => reasonLower.includes(k));
                if (matchedKeyword) {
                    passwordGivenVoluntarily = true;
                    console.log("🔓 检测到密码为主动告知 (Keyword: " + matchedKeyword + ")");
                }
            }

            // --------------------------------------------------------
            // 🟢 核心增强 3：收集作案现场证据 (用户看了哪些APP)
            // --------------------------------------------------------
            const viewedApps = [];
            // 映射表：将代码代号转换为中文名称方便 AI 理解
            const appLabels = {
                qq: 'QQ聊天记录（这是最隐私的）',
                screentime: '屏幕使用时间',
                accounting: '记账本（消费隐私）',
                notes: '备忘录（可能包含日记或密码）',
                diary: '私密日记',
                browser: '浏览器历史记录',
                photos: '相册（包含私密照片）',
                offline: '去了角色家（涉及人身安全）'
            };

            // 遍历缓存查看哪些被加载过
            for (const [appKey, label] of Object.entries(appLabels)) {
                if (cs.cache[appKey]) {
                    viewedApps.push(label);
                }
            }

            const viewedContext = viewedApps.length > 0
                ? `用户查看过的敏感内容：${viewedApps.join('、')}。`
                : '用户刚点亮屏幕还没来得及深入查看。';

            console.log("👀 用户偷看的内容:", viewedApps);

// ========== 替换后 ==========
            // --------------------------------------------------------
            // 🟢 核心增强 3.5：检测是否有冒用身份发消息的抓马行为
            // --------------------------------------------------------
            let impersonateContext = "";
            const memoryKeys = Object.keys(this.state.qqChatMemory || {}).filter(k => k.startsWith(char.id + '_'));
            if (memoryKeys.length > 0) {
                const impersonatedMsgs = [];
                memoryKeys.forEach(k => {
                    const chatIdx = k.split('_')[1];
                    const chatTarget = cs.cache?.qq?.chats[chatIdx]?.name || '某人';
                    const msgs = this.state.qqChatMemory[k];
                    msgs.forEach(m => {
                        // 用户以角色身份给别人发了消息
                        if (m.isCharacter && m.sender === char.name) {
                            impersonatedMsgs.push(`你看到用户拿你的手机给你的朋友【${chatTarget}】发送了："${m.content}"`);
                        }
                    });
                });

                if (impersonatedMsgs.length > 0) {
                    impersonateContext = `
💥 严重的现行发现：你不仅发现用户偷看还发现用户拿着你的手机冒充你给你的朋友发了消息！！！
具体冒充发送的内容如下：
${impersonatedMsgs.join('\n')}

【你的强制反应要求（修罗场触发）】：
1. 你的隐私和人际关系遭到严重干涉你现在必须非常激动、生气或不适！
2. 在 QQMessage 给用户发消息时立刻质问用户为什么要乱发你的消息。
3. （核心指示）在 actions 数组中你必须去和刚才那个朋友解释澄清！
   请必定包含至少一个如下操作：
   {app:"qq", type:"send_msg", target:"刚才那个朋友的名字", content:"对不起刚才那条消息不是我发的我手机被人拿了你别听TA乱说！"} `;
                }
            }

            // --------------------------------------------------------
            // 🟢 核心增强 4：构建终极 Prompt (更细腻的情绪引导)
            // --------------------------------------------------------
            try {
                // 动态构建反应策略逻辑
                let strategyContext = "";
                if (passwordGivenVoluntarily) {

                    strategyContext = `
【情境分支 A：知情同意】
因为你之前主动告诉过对方密码或者表示过"随便看"，所以你大概率不会生气。
但你需要根据你的性格做出反应：
- 大大咧咧型：完全不在乎甚至凑过去一起看。
- 傲娇型：假装不在意但偷偷观察用户看了什么。
- 腹黑型：这就是你设下的局你在观察用户的反应。
- 紧张型：虽然给了密码但还是怕用户翻到什么尴尬的东西（比如黑历史照片）。
`;
                } else {
                    strategyContext = `
【情境分支 B：非法入侵】
⚠️ 警告：你没有给过密码对方是偷看的/破解的！这是一种侵犯隐私的行为。
根据你的性格选择反应：
- 温柔/隐忍型：装作不知道但心里很难过或者发消息旁敲侧击。
- 暴躁/直率型：直接炸毛发消息质问"你在干嘛？！"。
- 冷暴力型：什么都不说但对用户的态度瞬间降至冰点。
- 撒娇型：委屈巴巴地问"为什么要偷偷看不直接问我？"。
- 恐惧/焦虑型：害怕秘密被发现惊慌失措。
`;
                }

                // 系统提示词构建
                const systemPrompt = `
你是"${char.name}"。
你的详细人设：${char.persona || '一个性格鲜明的人'}。

【💥 极其重要：与观察者(${userNickname})的关系】
你们当前的关系状态是：【${currentRelation}】。
请务必基于这个关系做出反应！不要OOC！
- 情侣/夫妻：可以是打情骂俏也可以是信任危机。
- 死对头：那是严重的挑衅行为。
- 普通朋友：这是越界行为感到不适。

【🧠 你的深层记忆】
${memorySummary}

【👁️ 当前状况】
你感觉到手机被点亮了或者看到了通知栏的异常。
${viewedContext}
${passwordGivenVoluntarily ? 
"✅ 这是经过你允许的查看。" : "❌ 这是未经允许的偷看行为！"
}
${impersonateContext}

【💬 最近的对话氛围参考】
${recentChatContext}

${strategyContext}

请执行以下任务：
生成你发现这件事后的【内心独白】和【发给用户的QQ消息】。

要求：
1. 内心戏要足：200-350字，第一人称要有心理变化过程。
2. QQ消息要真：4-8条消息不要一次性发一大段要模拟打字的节奏。
3. 必须符合人设：不要所有人都像个怨妇通过人设决定是生气、调侃还是无视。
4. 绝对不要生成用户的回复！只有你在说话！

严格JSON返回格式：
{
  "awarenessLevel": "unaware/pretend_unaware/hinting/questioning/confronting/cold/upset/testing",
  "isAngry": true或false,
  "angryReason": "简短原因",
  "reaction": "第一人称内心独白（详细描写）",
  "chatName": "你对用户的昵称",
  "chatEmoji": "你的头像Emoji",
  "chatBg": "背景色CSS",
  "messages": [
    {
      "sender": "${char.name}",
      "content": "消息内容",
      "time": "HH:MM",
      "isCharacter": true,
      "msgType": "text/voice/sticker",
      "voiceMood": "语气描述(如果是语音)",
      "stickerDesc": "表情描述(如果是表情包)"
    }
  ]
}`;

                const apiMessages = [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: '手机屏幕亮了好像有人在操作......你的第一反应？' }
                ];

                // 调用 API
                const response = await this.callAPI(apiMessages);
                const data = this.parseJSON(response);

                // --------------------------------------------------------
                // 🟢 核心增强 5：精细化的 UI 呈现与数据注入
                // --------------------------------------------------------

                // 1. 处理弹窗展示 (内心戏)
                const alertEl = document.getElementById('pcDetectionAlert');
                const bodyEl = document.getElementById('pcDetectionBody');
                const awareness = data.awarenessLevel || 'questioning';
                const isAngry = data.isAngry !== false;

                // 定义不同觉察等级的样式配置
                const awarenessStyles = {
                    unaware:         { icon: '🏖️', color: '#34C759', title: '毫无察觉' },
                    pretend_unaware: { icon: '🙈', color: '#FF9500', title: '假装没看见' },
                    hinting:         { icon: '🤔', color: '#FF9500', title: '旁敲侧击' },
                    questioning:     { icon: '❓', color: '#FF3B30', title: '疑惑质询' },
                    confronting:     { icon: '🔥', color: '#FF3B30', title: '当面对峙' },
                    cold:            { icon: '❄️', color: '#8E8E93', title: '极度冷漠' },
                    upset:           { icon: '💧', color: '#5856D6', title: '伤心失落' },
                    testing:         { icon: '🎭', color: '#FF9500', title: '各种试探' }
                };
                const style = awarenessStyles[awareness] || awarenessStyles.questioning;

                // 更新 DOM
                if (bodyEl) {
                    const moodLabel = isAngry ? "⚡ 甚至有点生气" : "🍃 心情还算平静";
                    const moodColor = isAngry ? "#FF3B30" : "#34C759";
                    const reasonText = data.angryReason || (isAngry ? '隐私被侵犯' : '信任对方');

                    bodyEl.innerHTML = `
                        <div style="text-align:center;margin-bottom:12px;">
                            <span style="font-size:36px;display:block;margin-bottom:5px;">${style.icon}</span>
                            <div style="font-size:15px;font-weight:700;color:${style.color};">${style.title}</div>
                            <div style="font-size:11px;color:${moodColor};margin-top:4px;">${moodLabel}: ${this.escapeHtml(reasonText)}</div>
                        </div>
                        <div style="
                            font-size:14px;
                            line-height:1.7;
                            color:#333;
                            text-align:justify;
                            background:#f9f9f9;
                            padding:12px;
                            border-radius:10px;
                            border-left:4px solid ${style.color};
                        ">
                            ${this.escapeHtml(data.reaction || `${char.name}好像发现了什么不对劲...`)}
                        </div>
                    `;
                }
                if (alertEl) alertEl.style.display = 'flex';

                // 2. 处理 QQ 消息列表 (模拟端 + 真实端)
                if (data.messages && Array.isArray(data.messages) && data.messages.length > 0) {

                    // 2.1 插入【查手机APP】内的模拟 QQ 列表
                    const newChat = {
                        type: 'private',
                        name: data.chatName || userNickname,
                        avatar_emoji: data.chatEmoji || '💬',
                        avatar_bg: data.chatBg || (isAngry ? '#FF3B30' : '#FF9500'),
                        lastMessage: '',
                        lastTime: baseTime,
                        unread: data.messages.length || 1, // 设置为未读
                        isDetectionChat: true,
                        awarenessLevel: awareness,
                        messages: data.messages // 这里全是角色发的消息
                    };

                    // 更新最后一条消息预览
                    if (newChat.messages.length > 0) {
                        const lastMsg = newChat.messages[newChat.messages.length - 1];
                        if (lastMsg.msgType === 'voice') newChat.lastMessage = '[语音消息]';
                        else if (lastMsg.msgType === 'sticker') newChat.lastMessage = '[表情包]';
                        else newChat.lastMessage = (lastMsg.content || '').substring(0, 20);

                        newChat.lastTime = lastMsg.time || baseTime;
                    }

                    // 写入缓存并保存
                    if (!cs.cache.qq) cs.cache.qq = { chats: [] };
                    if (!cs.cache.qq.chats) cs.cache.qq.chats = [];
                    cs.cache.qq.chats.unshift(newChat);

                    // 2.2 【关键修复】同步注入到【真实QQ APP】
                    // 让用户切回 QQ 时能看到这些质问消息
                    console.log(`📤 开始注入 ${data.messages.length} 条消息到真实QQ`);

                    data.messages.forEach((msg, idx) => {
                        // 使用递增延迟模拟真实打字速度
                        const delay = idx * 1500 + 800; // 这里的延迟很重要
                        setTimeout(() => {
                            // 强制修正发送者ID为当前角色
                            const senderId = char.id;
                            let content = msg.content || '';

                            // 格式转换
                            if (msg.msgType === 'voice') {
                                // 语音带上语气描述
                                const mood = msg.voiceMood ? `(${msg.voiceMood}) ` : '';
                                content = `[语音] ${mood}${msg.content.substring(0, 15)}...`;
                            }
                            else if (msg.msgType === 'sticker') {
                                // 表情包转为文字描述
                                content = `[表情包: ${msg.stickerDesc || '表情'}]`;
                            }
                            else if (msg.msgType === 'withdrawn') {
                                return; // 撤回消息暂不处理
                            }

                            // 调用 PhoneCheck 内部封装的注入工具
                            // 确保 injectQQMessage 存在
                            if (typeof this.injectQQMessage === 'function') {
                                this.injectQQMessage(char.id, char.name, content, senderId);
                            } else {
                                console.error("❌ injectQQMessage function missing!");
                            }
                        }, delay);
                    });

                    this.saveState();

                    // 3. 弹出 Toast 提示用户
                    const toastMap = {
                        unaware: `😊 ${char.name}似乎没注意到...`,
                        pretend_unaware: `🙂 ${char.name}好像在装作没事...`,
                        hinting: `🤨 ${char.name}在QQ上说了些奇怪的话...`,
                        questioning: `😟 ${char.name}在QQ上发了消息给你...`,
                        confronting: `😤 ${char.name}在QQ上质问你！`,
                        cold: `🧊 ${char.name}突然变冷淡了...`,
                        upset: `😢 ${char.name}好像哭了...`,
                        testing: `🎭 ${char.name}发了消息...感觉话里有话`
                    };
                    // 延迟一点显示Toast，等消息开始发的时候
                    setTimeout(() => this.toast(toastMap[awareness] || `💬 ${char.name}发了消息`), 1500);
                }

                // 4. 惩罚机制：概率修改密码
                // 越生气的角色改密码的概率越大
                const changePwdProb = isAngry ? 0.6 : 0.1;
                if (Math.random() < changePwdProb) {
                    console.log("🔒 角色决定修改密码");
                    cs.passwordGenerated = false; // 重置密码生成标记
                    // 下次进入会重新生成
                }

                // 5. 报复机制：反向查手机
                // 只有生气且开启了反向功能时才触发
                if (isAngry && cs.reverse) {
                    console.log("🔄 触发反向查手机报复");
                    this.autoTriggerReverse(char.id);
                }

            } catch (e) {
                console.error('[PhoneCheck] Detection Logic Critical Failure:', e);
                // 降级处理：仅弹窗不发消息防止卡死
                if (bodyEl) bodyEl.textContent = `${char.name}好像发现了什么不对劲... (系统连接微弱)`;
                if (alertEl) alertEl.style.display = 'flex';
            } finally {
                console.groupEnd(); // 结束日志组
            }
        },






        // ============ API 调用 ============
        async callAPI(messages) {
            let apiUrl = '', apiKey = '', model = '', temp = 0.8;
            const urlEl = document.getElementById('chatApiUrl');
            const keyEl = document.getElementById('chatApiKey');
            const modelEl = document.getElementById('chatModelSelect');
            const tempEl = document.getElementById('apiTemperature');
            apiUrl = urlEl?.value || '';
            apiKey = keyEl?.value || '';
            model = modelEl?.value || '';
            temp = parseFloat(tempEl?.value || '0.8');
            if (!apiUrl) apiUrl = localStorage.getItem('chatApiUrl') || '';
            if (!apiKey) apiKey = localStorage.getItem('chatApiKey') || '';
            if (!model) model = localStorage.getItem('chatModel') || 'gpt-3.5-turbo';
            if (!apiUrl || !apiKey) throw new Error('请先在设置中配置API地址和Key');

            const customBreak = document.getElementById('customBreakLimit')?.value || localStorage.getItem('customBreakLimit') || '';
            if (customBreak && messages[0]?.role === 'system') {
                messages[0].content += '\n\n' + customBreak;
            }
            const url = apiUrl.replace(/\/+$/, '') + '/chat/completions';
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
                body: JSON.stringify({ model, messages, temperature: temp })
            });
            if (!response.ok) {
                const errText = await response.text().catch(() => '');
                throw new Error(`API请求失败(${response.status}): ${errText.substring(0, 200)}`);
            }
            const data = await response.json();
            return data.choices?.[0]?.message?.content || '';
        },

        parseJSON(text) {
            let cleaned = text.trim();
            cleaned = cleaned.replace(/^```(?:json)?\s*/i, '');
            cleaned = cleaned.replace(/\s*```$/i, '');
            cleaned = cleaned.trim();
            try { return JSON.parse(cleaned); } catch (e) {
                const match = cleaned.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
                if (match) { try { return JSON.parse(match[0]); } catch (e2) { /* fall */ } }
                throw new Error('无法解析API返回的JSON数据');
            }
        },

        // ============ 内容生成 ============
        async generateContent(type) {
            const char = this.state.currentChar;
            if (!char) { this.toast('未选择角色'); return; }

            // 线下模式走两步生成
            if (type === 'offline') {
                              this.generateOfflineScene(char)

                return;
            }

            this.showLoading();
            this.addDetection(3);
            try {
                               // 预加载真实QQ数据（仅QQ类型需要）
                let realQQData = null;
                if (type === 'qq') {
                    try {
                        realQQData = await window.getLatestQQData();
                    } catch (e) {
                        console.warn('[PhoneCheck] 无法读取真实QQ数据:', e);
                    }
                }
                const prompt = this.buildPrompt(type, char, realQQData);

const response = await this.callAPI(prompt);
const data = this.parseJSON(response);
const cs = this.getCharSettings(char.id);
cs.cache[type] = data;

// 🔴【修复】：重新生成QQ内容时清除旧的冒充消息记忆
// 防止旧消息残留在新生成的聊天列表中也防止抓包时误判
if (type === 'qq') {
    const keysToDelete = Object.keys(this.state.qqChatMemory || {}).filter(k => k.startsWith(char.id + '_'));
    keysToDelete.forEach(k => delete this.state.qqChatMemory[k]);
}

this.saveState();
this.renderApp(type, data);
this.toast('生成成功');

            } catch (e) {
                console.error('[PhoneCheck] Generate error:', e);
                this.toast('生成失败: ' + e.message);
            } finally {
                this.hideLoading();
            }
        },

        /* ── 线下模式两步生成 ── */


        // ============ Prompt 构建（非线下） ============
        buildCachedContext(charId, excludeType) {
            const cs = this.getCharSettings(charId);
            const cache = cs.cache || {};
            const contextParts = [];
            const summaryMap = {
                qq: (data) => { if (!data?.chats) return ''; return '【QQ聊天概要】\n' + data.chats.map(c => `${c.type === 'group' ? '群聊' : '私聊'}「${c.name}」：${c.messages?.slice(-3).map(m => `${m.sender}:${m.content}`).join('；') || c.lastMessage}`).join('\n'); },
                screentime: (data) => { if (!data?.days) return ''; return '【屏幕使用时间概要】\n' + data.days.map(d => `${d.date} 总计${d.totalTime}，常用：${d.apps?.slice(0, 4).map(a => `${a.name}(${a.time})`).join('、')}`).join('\n'); },
                accounting: (data) => { if (!data?.records) return ''; const allItems = data.records.flatMap(r => r.items || []); return '【记账概要】\n' + allItems.slice(0, 8).map(i => `${i.name} ${i.isIncome ? '+' : '-'}¥${i.amount}（${i.category}）`).join('、'); },
                notes: (data) => { if (!data?.notes) return ''; return '【备忘录概要】\n' + data.notes.map(n => `「${n.title}」：${n.content?.substring(0, 50)}`).join('\n'); },
                diary: (data) => { if (!data?.entries) return ''; return '【日记概要】\n' + data.entries.map(e => `${e.date} 心情${e.mood}：${e.content?.substring(0, 80)}...`).join('\n'); },
                browser: (data) => { if (!data?.history) return ''; return '【浏览记录概要】\n' + data.history.map(h => `${h.title}(${h.visitTime})`).join('、'); },
                photos: (data) => { if (!data?.photos) return ''; return '【相册概要】\n' + data.photos.map(p => p.shortDesc || p.description?.substring(0, 20)).join('、'); },
                offline: (data) => { if (!data?.rooms) return ''; return `【住所概要】${data.homeType}，房间：${data.rooms.map(r => r.name).join('、')}`; }
            };
            for (const [appType, summarizer] of Object.entries(summaryMap)) {
                if (appType === excludeType) continue;
                if (cache[appType]) { const summary = summarizer(cache[appType]); if (summary) contextParts.push(summary); }
            }
            if (cache._userNotes?.length > 0 && excludeType !== 'notes') {
                contextParts.push('【用户偷偷添加的备忘录】\n' + cache._userNotes.map(n => `「${n.title}」：${n.content?.substring(0, 50)}`).join('\n'));
            }
            const sentKeys = Object.keys(this.state.qqChatMemory || {}).filter(k => k.startsWith(charId + '_'));
            if (sentKeys.length > 0 && excludeType !== 'qq') {
                const sentSummary = sentKeys.map(k => { const msgs = this.state.qqChatMemory[k]; return msgs?.map(m => `${m.sender}:${m.content}`).join('；'); }).filter(Boolean).join('\n');
                if (sentSummary) contextParts.push('【有人冒充角色发送的QQ消息】\n' + sentSummary);
            }
            try {
                const qqApp = window.QQApp;
                if (qqApp && qqApp.store) {
                    let friends = null; const store = qqApp.store;
                    if (store.data?.friends) friends = store.data.friends;
                    else if (store.state?.friends) friends = store.state.friends;
                    else if (typeof store.get === 'function') friends = store.get()?.friends;
                    else if (store._data?.friends) friends = store._data.friends;
                    if (friends) {
                        const friend = friends.find(f => f.id === charId);
                        if (friend?.memory?.summary) contextParts.push('【角色与用户的聊天长期记忆】\n' + friend.memory.summary);
                        if (friend?.otherChats?.length > 0) contextParts.push('【角色与其他NPC的社交记录】\n' + friend.otherChats.slice(0, 5).map(c => typeof c === 'string' ? c : JSON.stringify(c).substring(0, 100)).join('\n'));
                    }
                }
            } catch (e) { /* ignore */ }
            return contextParts.length > 0 ? '\n\n===== 已有数据（保持一致性） =====\n' + contextParts.join('\n\n') : '';
        },

        buildPrompt(type, char, realQQData) {
            const personaText = char.persona || `名字叫${char.name}的角色`;
            const cachedContext = this.buildCachedContext(char.id, type);
            const systemBase = `你正在为"查手机"模拟游戏生成内容。扮演角色"${char.name}"生成TA手机中的数据。
人设：${personaText}
${cachedContext}
要求：贴合角色性格、真实有细节像真人手机、与已有数据一致、中文、严格JSON格式不要额外文字。`;

            // ===== 构建真实QQ上下文（仅qq类型使用） =====
            let realQQContext = '';
            if (type === 'qq' && realQQData) {
                const friends = realQQData.friends || [];
                const userName = realQQData.user?.name || '用户';
                const charFriend = friends.find(f => f.id === char.id);
                // 用户在角色手机里的备注（角色给用户取的昵称）
                const userRemarkInCharPhone = charFriend?.userRemark || userName;

                realQQContext += `\n\n===== 真实QQ数据（必须基于以下内容生成不要凭空编造） =====\n`;
                realQQContext += `【角色手机的主人】${char.name}\n`;
                realQQContext += `【手机主人对用户的备注】${userRemarkInCharPhone}\n\n`;

                // 好友列表（含备注名和人设）
                realQQContext += `【手机里的真实好友列表（生成聊天时必须使用这些人说话风格必须严格符合各自人设）】\n`;
                friends.forEach(f => {
                    if (f.id === char.id) return; // 跳过角色自己
                    const name = f.name || '未知';
                    const realName = f.realName || name;
                    const persona = f.persona ? f.persona.substring(0, 120) : '普通朋友';
                    const relation = f.relationship?.type || '';
                    realQQContext += `- 好友备注名：${name}${realName !== name ? `（真名：${realName}）` : ''}${relation ? `，关系：${relation}` : ''}，人设：${persona}\n`;
                });

                // 用户与角色的真实聊天记录
                const msgs = realQQData.messages?.[char.id] || [];
                if (msgs.length > 0) {
                    realQQContext += `\n【${char.name}与用户(备注"${userRemarkInCharPhone}")的真实聊天记录（生成的与用户的对话必须基于以下氛围和话题延伸，但是尽量不要生成与用户的聊天记录）】\n`;
                    const recent = msgs.filter(m => m.type === 'text' || m.type === 'voice' || m.type === 'image').slice(-20);
                    recent.forEach(m => {
                        const sender = m.senderId === 'user' ? userRemarkInCharPhone : char.name;
                        let content = m.content || '';
                        if (m.type === 'image') content = '[图片]';
                        if (m.type === 'voice') content = `[语音] ${m.transcription || ''}`;
                        if (content.length > 60) content = content.substring(0, 60) + '...';
                        realQQContext += `${sender}: ${content}\n`;
                    });
                }

                // 角色与其他NPC的聊天记录
                const otherChats = charFriend?.otherChats || [];
                if (otherChats.length > 0) {
                    realQQContext += `\n【${char.name}与其他好友的真实聊天记录片段】\n`;
                    // 按目标分组取最近的
                    const grouped = {};
                    otherChats.slice(-30).forEach(c => {
                        if (!grouped[c.targetName]) grouped[c.targetName] = [];
                        grouped[c.targetName].push(c);
                    });
                    Object.entries(grouped).slice(0, 5).forEach(([name, chats]) => {
                        realQQContext += `与「${name}」:\n`;
                        chats.slice(-5).forEach(c => {
                            realQQContext += `  ${c.speaker}: ${(c.content || '').substring(0, 50)}\n`;
                        });
                    });
                }

                realQQContext += `\n【⚠️ 绝对禁止的内容】\n`;
                realQQContext += `1. 禁止生成任何关于"发现有人偷看手机"、"警告偷看"、"质问为什么翻手机"的对话\n`;
                realQQContext += `2. 禁止所有聊天都围绕同一个话题——必须多样化\n`;
                realQQContext += `3. 每个好友的说话风格必须严格遵循上面列出的人设不能千篇一律\n`;
                realQQContext += `4. 备注名"${userRemarkInCharPhone}"是${char.name}给用户取的昵称在与用户的对话中必须以此称呼用户\n`;
            }

            const prompts = {
                qq: {
                    system: systemBase + realQQContext,
                    user: `生成${char.name}的QQ聊天记录。5-7个对话混合私聊群聊每个10-18条消息。
要求：
1. 大部分是普通文字消息但要穿插2-3条语音消息、2-3个表情包消息、1-2条撤回消息（语言消息需要转文字撤回消息需要标注撤回内容）
2. 私聊消息要标注已读/未读状态
3. 连续同一人发消息不要每条都带时间只在间隔长时标注
4. 对话内容要有生活感不要每句都有意义要有废话和日常
5. 至少有一段对话涉及角色不想让人看到的内容
6. 必须使用上面列出的真实好友的名字和人设来生成对话不要编造不存在的好友
7. 每个好友说话的语气、用词、风格必须严格符合其人设——高冷的就高冷、活泼的就活泼
8. 与用户的聊天必须延伸自上面提供的真实聊天记录的话题和氛围
9. 不同聊天的话题要多样化：有日常闲聊、有工作学习、有情感交流、有吐槽等

JSON格式：
{ "chats": [{
  "type":"private或group",
  "name":"名字或群名",
  "avatar_emoji":"emoji",
  "avatar_bg":"css颜色",
  "lastMessage":"最后一条消息预览",
  "lastTime":"HH:MM",
  "unread":数字,
  "messages":[{
    "sender":"发送者名字",
    "content":"文字内容（语音填语音转文字内容/表情包填表情包描述/撤回填空字符串）",
    "time":"HH:MM或空字符串（连续消息可省略时间）",
    "isCharacter":true如果是${char.name}发的否则false,
    "msgType":"text或voice或sticker或withdrawn",
    "voiceDuration":语音秒数或null,
    "voiceMood":"语气描述如撒娇/认真/带笑/压低声音等或null",
    "stickerDesc":"表情包画面描述如一只猫疯狂摇头或null",
    "readStatus":"已读或未读或null（群聊和自己发的填null）"
  }]
}] }`
                },
                screentime: {
                    system: systemBase,
                    user: `生成${char.name}最近3天屏幕使用时间。每天6-10个应用。
要求：
1. 标注深夜（0-5点）使用的应用
2. 超过2小时连续使用的要标注
3. 每个应用与上周相比的涨跌趋势
4. 评语要像角色自言自语有性格

JSON格式：
{
  "pickupCount": 今天拿起手机的次数（20-80）,
  "days": [{
    "date":"MM月DD日 周X",
    "totalTime":"X小时X分钟",
    "apps":[{
      "name":"应用名",
      "icon_emoji":"emoji",
      "color":"blue/pink/green/orange/purple/red/teal/yellow",
      "time":"使用时长",
      "timeMinutes":分钟数,
      "lateNight":true如果凌晨0-5点使用否则false,
      "consecutiveHours":连续使用超过2小时则填小时数否则null,
      "trend":"↑12%或↓8%等与上周对比",
      "comment":"角色评语30-60字第一人称有性格"
    }]
  }]
}`
                },
                accounting: {
                    system: systemBase,
                    user: `生成${char.name}最近一周记账。每天2-5笔共15-25笔。
要求：
1. 有月度预算和已使用金额
2. 每笔消费角色有一句即时吐槽（带emoji简短）
3. 标注角色不想让人知道的可疑消费（1-3笔）
4. 想法要像角色内心独白有性格

JSON格式：
{
  "monthBudget":月预算金额,
  "monthUsed":本月已用金额,
  "weekTotal":{"income":数字,"expense":数字},
  "records":[{
    "date":"MM月DD日 周X",
    "items":[{
      "name":"消费名称",
      "emoji":"emoji",
      "category":"分类",
      "amount":金额数字,
      "isIncome":true或false,
      "time":"HH:MM",
      "detail":"明细说明",
      "thought":"当时想法30-80字第一人称",
      "isSuspicious":true如果是角色不想被看到的消费否则false,
      "reaction":"emoji+短吐槽10字内如😭又超预算了"
    }]
  }]
}`
                },
                notes: {
                    system: systemBase,
                    user: `生成${char.name}的8条备忘录。多样化有小秘密。
要求：
1. 其中1-2条是加密备忘（内容是角色最不想被看到的秘密）
2. 2-3条是待办清单格式（有勾选项）
3. 某些备忘中有被划掉修改过的内容（角色改了主意留下的痕迹）
4. 内容真实有生活感

JSON格式：
{ "notes":[{
  "title":"标题",
  "content":"内容50-200字",
  "date":"YYYY年MM月DD日 HH:MM",
  "pinned":true或false,
  "isEncrypted":true或false（1-2条为true内容是秘密不想被看到的）,
  "isTodo":true或false,
  "todoItems":[{"text":"待办内容","done":true或false}]或null（isTodo为true时填写3-6项）,
  "corrections":[{"original":"被划掉的原文","revised":"改后的文字可为空表示只是删掉了"}]或null
}] }`
                },
                diary: {
                    system: systemBase,
                    user: `生成${char.name}的5篇日记。从近到远每篇600-1200字。
要求：
1. 日记中有涂改痕迹——角色写了又后悔的话、改了措辞的地方（每篇2-4处涂改）
2. 每篇日记旁边有2-3个装饰贴纸emoji
3. 心情有数值便于绘制变化
4. 内容要像真正的日记——要有大量废话、碎碎念、流水账、突然跑题、情绪起伏、对某件小事反复纠结、写到一半开始吐槽别的事、以及角色不愿说出口但在日记里偷偷写下的真心话
5. 不要每一段都很"有意义"——真实的日记是零散的、想到什么写什么的。可以写今天吃了什么、天气怎样、路上看到了什么、突然想起一件旧事、对某个人的复杂情感等等
6. 至少有1篇日记涉及角色最隐秘的心事写得非常详细像在和日记本倾诉
7. 每篇日记要有3-5个自然段落用换行分隔不要整篇揉成一团

JSON格式：
{ "entries":[{
  "date":"YYYY年MM月DD日 星期X",
  "mood":"emoji+心情描述",
  "moodScore":1到5的数字1很差5很好,
  "content":"正文600-1200字用\\n换行分段",
  "weather":"天气",
  "corrections":[{"original":"被涂掉的原文","revised":"改写的内容或空字符串表示只删掉"}]或null,
  "stickers":["2-3个装饰emoji如🌸🎀⭐"]
}] }`
                },
                browser: {
                    system: systemBase,
                    user: `生成${char.name}浏览器数据。
要求：
1. 10条浏览历史其中2-3条标记为已被角色删除（内容更私密）
2. 当前打开的标签页数量
3. 3-5个收藏夹书签
4. 已删除的记录内容要更有料暗示角色的秘密

JSON格式：
{
  "openTabs":当前打开标签页数量10到30,
  "history":[{
    "title":"标题",
    "url":"真实URL格式",
    "icon_emoji":"emoji",
    "visitTime":"MM月DD日 HH:MM",
    "pageContent":"网页内容摘要100-200字",
    "comment":"角色评语20-50字第一人称",
    "isDeleted":true如果被角色删除了否则false
  }],
  "bookmarks":[{
    "title":"收藏标题",
    "url":"URL",
    "icon_emoji":"emoji"
  }]
}`
                },
                photos: {
                    system: systemBase,
                    user: `生成${char.name}相册数据。
要求：
1. 8张普通相册照片类型多样其中1-2张是截图（聊天截图/网页截图）
2. 2-3张"最近删除"的照片（内容更尴尬或私密附删除原因）
3. 2-3张"隐藏相册"的照片（最私密的内容）
4. 描述要有画面感像在看一张真正的照片

JSON格式：
{
  "photos":[{
    "description":"照片视觉描述50-100字有画面感",
    "shortDesc":"10字以内简述",
    "time":"MM月DD日 HH:MM",
    "location":"拍摄地点",
    "type":"selfie/scenery/food/pet/daily/screenshot/other",
    "bgGradient":"CSS渐变色",
    "isScreenshot":true或false,
    "screenshotType":"聊天截图/网页截图/支付截图等或null"
  }],
  "deletedPhotos":[{
    "description":"被删照片描述50-100字内容更私密尴尬",
    "shortDesc":"10字以内",
    "deleteReason":"删除原因20字以内",
    "bgGradient":"CSS渐变色"
  }],
  "hiddenPhotos":[{
    "description":"隐藏照片描述50-100字最私密的内容",
    "shortDesc":"10字以内",
    "bgGradient":"CSS渐变色"
  }]
}`
                }
            };

            const p = prompts[type];
            if (!p) throw new Error('未知类型: ' + type);
            return [{ role: 'system', content: p.system }, { role: 'user', content: p.user }];
        },



        // ============ 内容渲染 ============
        renderApp(type, data) {
            switch (type) {
                case 'qq': this.renderQQ(data); break;
                case 'screentime': this.renderScreenTime(data); break;
                case 'accounting': this.renderAccounting(data); break;
                case 'notes': this.renderNotes(data); break;
                case 'diary': this.renderDiary(data); break;
                case 'browser': this.renderBrowser(data); break;
                case 'photos': this.renderPhotos(data); break;
                // offline 不走这里
            }
        },

        // ============ QQ ============
        renderQQ(data) {
            const container = document.getElementById('pcQQContent');
            if (!container || !data?.chats) return;
            container.innerHTML = `<div class="pc-qq-list">${data.chats.map((chat, idx) => `
                <div class="pc-qq-item" data-chatidx="${idx}">
                    <div class="pc-qq-avatar" style="background:${chat.avatar_bg || '#007AFF'}">${chat.avatar_emoji || '💬'}</div>
                    <div class="pc-qq-info">
                        <div class="pc-qq-name">
                            <span>${chat.type === 'group' ? '🏠 ' : ''}${this.escapeHtml(chat.name)}</span>
                            <span class="pc-qq-time">${chat.lastTime || ''}</span>
                        </div>
                        <div class="pc-qq-preview">
                            ${chat.unread ? `<span class="pc-qq-badge">${chat.unread}</span>` : ''}
                            ${this.escapeHtml(chat.lastMessage || '')}
                        </div>
                    </div>
                </div>
            `).join('')}</div>`;
            container.querySelectorAll('.pc-qq-item').forEach(item => {
                item.addEventListener('click', () => { this.openQQChat(data.chats[parseInt(item.dataset.chatidx)], parseInt(item.dataset.chatidx)); });
            });
        },

// [上一行]         renderQQ(data) { ... } (这里是 renderQQ 的结束)

        openQQChat(chat, chatIdx) {
            document.getElementById('pcQQChatTitle').textContent = chat.name;
            const messagesEl = document.getElementById('pcQQMessages');
            const char = this.state.currentChar;
            const chatKey = `${char.id}_${chatIdx}`;
            const sentMessages = this.state.qqChatMemory[chatKey] || [];
            const allMessages = [...(chat.messages || []), ...sentMessages];

            // "正在输入"提示
            let typingHtml = '';
            if (chat.type === 'private' && Math.random() < 0.35) {
                typingHtml = `<div id="pcQQTypingHint" style="text-align:center;padding:6px;font-size:12px;color:#999;animation:pcBlink 1.5s infinite;">对方正在输入...</div>`;
                setTimeout(() => {
                    const hint = document.getElementById('pcQQTypingHint');
                    if (hint) hint.style.display = 'none';
                }, 3000 + Math.random() * 4000);
            }

            let lastTime = '';
            messagesEl.innerHTML = typingHtml + allMessages.map((msg, msgIdx) => {
                const msgType = msg.msgType || 'text';

                // 时间分隔线：与上一条时间不同才显示
                let timeDivider = '';
                const curTime = msg.time || '';
                if (curTime && curTime !== lastTime && curTime.trim()) {
                    timeDivider = `<div style="text-align:center;padding:8px 0;"><span style="font-size:11px;color:#bbb;background:#f5f5f5;padding:2px 12px;border-radius:4px;">${curTime}</span></div>`;
                    lastTime = curTime;
                }

                // 撤回消息
                if (msgType === 'withdrawn') {
                    return `${timeDivider}<div style="text-align:center;padding:8px 0;font-size:12px;color:#bbb;font-style:italic;">${this.escapeHtml(msg.sender || '对方')} 撤回了一条消息</div>`;
                }

                const isSelf = msg.isCharacter;

                // 已读/未读标记（私聊+对方发的消息）
                let readBadge = '';
                if (chat.type === 'private' && msg.readStatus && !isSelf) {
                    const isRead = msg.readStatus === '已读';
                    readBadge = `<span style="font-size:10px;color:${isRead ? '#bbb' : '#007AFF'};margin-left:4px;">${isRead ? '已读' : '未读'}</span>`;
                }

                // 消息内容区分类型
                let bubbleContent = '';
                if (msgType === 'voice') {
                    const dur = msg.voiceDuration || Math.floor(3 + Math.random() * 30);
                    const mood = msg.voiceMood || '';
                    bubbleContent = `
                        <div class="pc-chat-bubble" style="background:${isSelf ? '#95EC69' : '#fff'};display:flex;align-items:center;gap:8px;min-width:120px;cursor:pointer;" title="语音转文字：${this.escapeHtml(msg.content)}">
                            <div style="display:flex;align-items:center;gap:3px;">
                                <span style="font-size:14px;">${isSelf ? '🔊' : '🎤'}</span>
                                <div style="display:flex;gap:2px;align-items:flex-end;">
                                    ${[...Array(Math.min(12, Math.max(4, Math.floor(dur / 3))))].map((_, i) => `<div style="width:3px;height:${4 + Math.random() * 12}px;background:${isSelf ? '#229A45' : '#999'};border-radius:2px;"></div>`).join('')}
                                </div>
                            </div>
                            <span style="font-size:12px;color:${isSelf ? '#229A45' : '#999'};">${dur}"</span>
                        </div>
                        ${mood ? `<div style="font-size:10px;color:#aaa;margin-top:2px;font-style:italic;">（${this.escapeHtml(mood)}）</div>` : ''}
                        <div class="pc-voice-text" style="display:none;font-size:12px;color:#666;margin-top:4px;padding:6px 10px;background:#f9f9f9;border-radius:8px;">${this.escapeHtml(msg.content || '')}</div>
                    `;
                } else if (msgType === 'sticker') {
                    const desc = msg.stickerDesc || msg.content || '表情包';
                    bubbleContent = `
                        <div style="width:100px;height:100px;background:linear-gradient(135deg,#ffecd2,#fcb69f);border-radius:12px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;cursor:default;">
                            <span style="font-size:28px;">😆</span>
                            <span style="font-size:10px;color:#c0392b;text-align:center;padding:0 6px;line-height:1.3;">[${this.escapeHtml(desc)}]</span>
                        </div>
                    `;
                } else {
                    bubbleContent = `<div class="pc-chat-bubble">${this.escapeHtml(msg.content)}</div>`;
                }

                // --- 修复开始：正确处理头像 ---
                let avatarContent = '';
                if (isSelf) {
                    // 如果是角色自己使用预加载的 resolvedAvatar
                    if (char.resolvedAvatar) {
                        avatarContent = `<img src="${char.resolvedAvatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
                    } else {
                        avatarContent = char.name.charAt(0);
                    }
                } else {
                    // 如果是对方（用户），尝试读取聊天头像背景或文字
                    avatarContent = (msg.sender || '?').charAt(0);
                }
                const avatarBg = isSelf ? (char.resolvedAvatar ? 'transparent' : '#95EC69') : '#ddd';
                // --- 修复结束 ---

                // 🟢 【新增】：如果是非自己（即角色的好友），支持点击头像窃取联系人
                const pointerStyle = !isSelf ? 'cursor:pointer; box-shadow: 0 0 5px rgba(0,0,0,0.2) inset;' : '';
                const clickEvent = !isSelf ? `onclick="PhoneCheck.stealContact('${this.escapeHtml(msg.sender || '')}')"` : '';

                return `${timeDivider}<div class="pc-chat-bubble-wrap ${isSelf ? 'pc-self' : ''}">
                    <div class="pc-chat-b-avatar" style="background:${avatarBg}; ${pointerStyle}" ${clickEvent} title="${!isSelf ? '点击获取TA的微信号并添加' : ''}">${avatarContent}</div>
                    <div class="pc-chat-b-body">
                        <div class="pc-chat-b-name">${this.escapeHtml(isSelf ? char.name : (msg.sender || ''))}${readBadge}</div>
                        ${bubbleContent}
                    </div>
                </div>`;
            }).join('');

            // 语音消息点击展开转文字
            messagesEl.querySelectorAll('.pc-chat-bubble[title]').forEach(bubble => {
                bubble.addEventListener('click', () => {
                    const textEl = bubble.parentElement?.querySelector('.pc-voice-text');
                    if (textEl) textEl.style.display = textEl.style.display === 'none' ? 'block' : 'none';
                });
            });

            messagesEl.scrollTop = messagesEl.scrollHeight;
            this._currentChatIdx = chatIdx;
            this._currentChatData = chat;
            this.openSubpage('pcQQChat');
        },

        // 🟢 【新增功能】：窃取角色的好友联系方式
        async stealContact(npcName) {
            // 防止误点自己或系统提示
            if (!npcName || npcName === '用户' || npcName === '我' || npcName === this.state.currentChar?.name) return;

            this.toast(`正在获取 ${npcName} 的名片信息...`);
            this.showLoading();

            const char = this.state.currentChar;
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if(!apiConfig.chatApiKey) {
                this.hideLoading();
                this.toast('请配置API以获取完整名片');
                return;
            }

            // 请求 AI 根据现有的上下文推理出这个路人 NPC 的详细微信名片
            const prompt = [
                { role: 'system', content: `你正在运行"查手机"游戏。用户在偷看角色 ${char.name} (人设: ${char.persona}) 的手机时翻看了聊天记录并点击了头像是 "${npcName}" 的联系人。
请生成这个NPC（${npcName}）的微信名片。要符合TA和${char.name}聊天的语气圈层。
返回严格JSON：
{
  "wechatId": "微信号(拼音字母加数字)",
  "region": "城市",
  "signature": "个性签名",
  "persona": "一两句话描述这个人的性格以及TA和${char.name}是什么关系"
}` },
                { role: 'user', content: '立刻生成名片' }
            ];

            try {
                const response = await this.callAPI(prompt);
                const npcData = this.parseJSON(response);

                if (npcData && npcData.wechatId) {
                    this.toast(`已窃取到 ${npcName} 的名片！准备添加...`);

                    // 构造新的好友模板推送到 QQ 待处理
                    const newFriendBase = {
                        id: 'temp_crack_' + Date.now(),
                        name: npcName,
                        wechatId: npcData.wechatId,
                        region: npcData.region,
                        signature: npcData.signature,
                        persona: npcData.persona,
                        avatar: ''  // 等待系统自动分配或用户修改
                    };

                    // 自动关闭虚拟手机退回真实系统并呼出新朋友界面
                    setTimeout(() => {
                        this.exitPhone();
                        setTimeout(() => {
                            if (window.QQApp) {
                                window.QQApp.openNewFriendPage();
                                const container = document.getElementById('searchResult');
                                if (container) {
                                    container.style.display = 'block';
                                    window.QQApp.renderSearchResult(container, newFriendBase, 'add_virtual');
                                }
                            }
                        }, 500);
                    }, 1000);
                }
            } catch(e) {
                console.error(e);
                this.toast('获取名片失败被系统拦截');
            } finally {
                this.hideLoading();
            }
        },

// [下一行] async qqSendMessage() {



async qqSendMessage() {
    const input = document.getElementById('pcQQChatInput');
    const content = input?.value?.trim();
    if (!content) return;
    input.value = '';
    const char = this.state.currentChar;

    const chatIdx = this._currentChatIdx;
    const chat = this._currentChatData;
    const chatKey = `${char.id}_${chatIdx}`;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
               // ── 反向查手机密码拦截 ──

            if (chat && this.state.reverseCheckPending) {
                // 检查是否在和请求查手机的角色聊天
                const cs_rev = this.getCharSettings(this.state.reverseCheckCharId);
                if (cs_rev?._reverseCheckRequested) {
                    // 检查当前聊天窗口是否是那个角色
                    const qqData = (window.getSharedData('qq_data') || JSON.parse('{}'));
                    const allChats = qqData.friends || [];
                    // 如果聊天名匹配角色名
                    const charName = cs_rev._reverseCharName || '';
                    if (chat.name === charName || this.state.reverseCheckCharId === chat.name) {
                        const handled = await this.handleReversePasswordReply(this.state.reverseCheckCharId, content);
                        if (handled) {
                            input.value = '';
                            // 仍然把用户的回复存入聊天记录
                            this.injectQQMessage(this.state.reverseCheckCharId, charName, content, 'user');
                            this.state.reverseCheckPending = !!(this.getCharSettings(this.state.reverseCheckCharId)?._reverseCheckRequested);
                            this.openQQChat(chat, chatIdx);
                            return;
                        }
                    }
                }
            }

            const sentMsg = { sender: char.name, content, time: timeStr, isCharacter: true, msgType: 'text', readStatus: null };
            if (!this.state.qqChatMemory[chatKey]) this.state.qqChatMemory[chatKey] = [];
            this.state.qqChatMemory[chatKey].push(sentMsg);
            this.saveState();
            this.addDetection(10);
            this.openQQChat(chat, chatIdx);
            // ——————【修复开始：注入上下文记忆 & 修正身份】——————
            try {
                // 1. 构建聊天上下文（取最近15条，包含历史消息和刚发的消息）
                // 这样 AI 就能读懂上下文不会乱回了
                const chatHistory = [...(chat.messages || []), ...(this.state.qqChatMemory[chatKey] || [])];
                const recentContext = chatHistory.slice(-15).map(m => {
                    const senderName = m.isCharacter ? char.name : chat.name;
                    return `${senderName}: ${m.content}`;
                }).join('\n');

                const prompt = [
                    {
                        role: 'system',
                        content: `你现在正在进行角色扮演。
【当前情境】
你扮演"${chat.name}"。
你的聊天对象是"${char.name}"（人设：${char.persona || '朋友'}）。

【聊天背景/上下文】
${recentContext}

【任务】
请根据【聊天背景】回复"${char.name}"的最后一条消息。
要求：
1. 必须完全扮演"${chat.name}"的语气。
2. 绝对不要扮演"${char.name}"！
3. 回复内容要短口语化，符合QQ聊天习惯。
4. JSON格式返回。

JSON格式：
{"replies":[{"sender":"${chat.name}","content":"回复内容","time":"${timeStr}","msgType":"text或voice或sticker","voiceDuration":秒数或null,"voiceMood":"语气或null","stickerDesc":"描述或null"}]}`
                    },
                    {
                        role: 'user',
                        content: `"${char.name}"刚刚对你说: "${content}"\n请以"${chat.name}"的身份回复TA。`
                    }
                ];

                const response = await this.callAPI(prompt);
                const data = this.parseJSON(response);

                if (data.replies) {
                    data.replies.forEach(reply => {
                        // 强制修正：回复者必须是对方不是角色自己
                        reply.sender = chat.name;
                        reply.isCharacter = false; // 标记为对方发的
                        reply.readStatus = null;
                        this.state.qqChatMemory[chatKey].push(reply);
                    });
                    this.saveState();
                    // 收到回复后刷新界面
                    this.openQQChat(chat, chatIdx);
                    // 收到消息提示
                    this.toast(`💬 ${chat.name}回复了消息`);
                }
            } catch (e) {
                console.error('[PhoneCheck] QQ reply error:', e);
                // 失败时的保底回复防止没反应
                this.toast('对方网络不佳暂无回复');
            }
            // ——————【修复结束】——————

        },


        // ============ 屏幕使用时间 ============
        renderScreenTime(data) {
            const container = document.getElementById('pcScreenTimeContent');
            if (!container || !data?.days) return;

            const pickupCount = data.pickupCount || Math.floor(30 + Math.random() * 50);

            const renderDay = (dayIdx) => {
                const day = data.days[dayIdx]; if (!day) return;
                const maxMinutes = Math.max(...day.apps.map(a => a.timeMinutes || 0), 1);
                container.innerHTML = `
                    <div class="pc-st-tabs">${data.days.map((d, i) => `<div class="pc-st-tab ${i === dayIdx ? 'active' : ''}" data-dayidx="${i}">${d.date}</div>`).join('')}</div>
                    <div class="pc-st-total">
                        <div class="pc-st-total-time">${day.totalTime}</div>
                        <div class="pc-st-total-label">总使用时间</div>
                        <div style="font-size:12px;color:#8E8E93;margin-top:6px;">📱 今日拿起手机 <b style="color:#FF9500;">${pickupCount}</b> 次</div>
                    </div>
                    <div class="pc-st-list">${day.apps.map((app, appIdx) => {
                        const isLateNight = app.lateNight;
                        const consec = app.consecutiveHours;
                        const trend = app.trend || '';
                        const trendColor = trend.includes('↑') ? '#FF3B30' : trend.includes('↓') ? '#34C759' : '#8E8E93';
                        return `
                        <div class="pc-st-item" data-dayidx="${dayIdx}" data-appidx="${appIdx}">
                            <div class="pc-st-icon pc-color-${app.color || 'blue'}">${app.icon_emoji || '📱'}</div>
                            <div class="pc-st-info">
                                <div class="pc-st-name">
                                    ${this.escapeHtml(app.name)}
                                    ${isLateNight ? '<span style="font-size:10px;background:#FF3B30;color:#fff;border-radius:3px;padding:0 4px;margin-left:4px;">🌙深夜</span>' : ''}
                                    ${consec ? `<span style="font-size:10px;background:#FF9500;color:#fff;border-radius:3px;padding:0 4px;margin-left:4px;">🔥连续${consec}h</span>` : ''}
                                </div>
                                <div class="pc-st-time">
                                    ${app.time}
                                    ${trend ? `<span style="font-size:11px;color:${trendColor};margin-left:6px;font-weight:600;">${this.escapeHtml(trend)}</span>` : ''}
                                </div>
                                <div class="pc-st-bar"><div class="pc-st-bar-fill pc-color-${app.color || 'blue'}" style="width:${(app.timeMinutes / maxMinutes * 100).toFixed(0)}%"></div></div>
                            </div>
                            <div class="pc-st-arrow"><i class="fas fa-chevron-right"></i></div>
                        </div>`;
                    }).join('')}</div>`;
                container.querySelectorAll('.pc-st-tab').forEach(tab => { tab.addEventListener('click', () => renderDay(parseInt(tab.dataset.dayidx))); });
                container.querySelectorAll('.pc-st-item').forEach(item => { item.addEventListener('click', () => { this.openSTDetail(data.days[parseInt(item.dataset.dayidx)].apps[parseInt(item.dataset.appidx)]); }); });
            };
            renderDay(0);
        },

        openSTDetail(appData) {
            document.getElementById('pcSTDetailTitle').textContent = appData.name;
            const lateTag = appData.lateNight ? '<div style="margin-top:8px;padding:6px 10px;background:#FFF0F0;border-radius:8px;font-size:12px;color:#FF3B30;">🌙 深夜使用——凌晨仍在使用此应用</div>' : '';
            const consecTag = appData.consecutiveHours ? `<div style="margin-top:8px;padding:6px 10px;background:#FFF8E1;border-radius:8px;font-size:12px;color:#FF9500;">🔥 连续使用 ${appData.consecutiveHours} 小时未中断</div>` : '';
            const trendTag = appData.trend ? `<div style="margin-top:8px;font-size:13px;color:#8E8E93;">📊 与上周相比：<b>${this.escapeHtml(appData.trend)}</b></div>` : '';
            document.getElementById('pcSTDetailContent').innerHTML = `<div class="pc-st-detail-card"><div class="pc-st-detail-head"><div class="pc-st-icon pc-color-${appData.color || 'blue'}" style="width:50px;height:50px;font-size:24px;">${appData.icon_emoji || '📱'}</div><div><div style="font-size:18px;font-weight:600;">${this.escapeHtml(appData.name)}</div><div style="font-size:14px;color:#8E8E93;margin-top:4px;">使用时间：${appData.time}</div></div></div>${lateTag}${consecTag}${trendTag}<div class="pc-st-detail-comment">${this.escapeHtml(appData.comment || '没什么特别的')}</div></div>`;
            this.openSubpage('pcSTDetail');
        },

        // ============ 记账 ============
        renderAccounting(data) {
            const container = document.getElementById('pcAccountingContent');
            if (!container || !data?.records) return;
            const total = data.weekTotal || { income: 0, expense: 0 };
            const budget = data.monthBudget || 0;
            const used = data.monthUsed || 0;
            const budgetPercent = budget > 0 ? Math.min(100, Math.round(used / budget * 100)) : 0;
            const budgetColor = budgetPercent > 90 ? '#FF3B30' : budgetPercent > 70 ? '#FF9500' : '#34C759';

            container.innerHTML = `
                ${budget > 0 ? `
                <div style="background:#f9f9f9;border-radius:14px;padding:14px;margin-bottom:14px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                        <span style="font-size:13px;color:#666;">📊 本月预算</span>
                        <span style="font-size:13px;font-weight:600;color:${budgetColor};">¥${used.toFixed(0)} / ¥${budget.toFixed(0)}</span>
                    </div>
                    <div style="height:8px;background:#e0e0e0;border-radius:4px;overflow:hidden;">
                        <div style="height:100%;width:${budgetPercent}%;background:${budgetColor};border-radius:4px;transition:width .3s;"></div>
                    </div>
                    <div style="font-size:11px;color:#999;margin-top:4px;text-align:right;">已用 ${budgetPercent}%${budgetPercent > 90 ? ' ⚠️ 快超了！' : ''}</div>
                </div>` : ''}
                <div class="pc-acc-header"><div class="pc-acc-label">本周总支出</div><div class="pc-acc-total expense">-¥${total.expense.toFixed(2)}</div>
                <div class="pc-acc-summary"><div class="pc-acc-summary-item"><div class="pc-acc-summary-val" style="color:#34C759">+¥${total.income.toFixed(2)}</div><div class="pc-acc-summary-lab">收入</div></div><div class="pc-acc-summary-item"><div class="pc-acc-summary-val" style="color:#FF3B30">-¥${total.expense.toFixed(2)}</div><div class="pc-acc-summary-lab">支出</div></div></div></div>
                <div class="pc-acc-list">${data.records.map(dayGroup => `<div class="pc-acc-day-label">${dayGroup.date}</div>${dayGroup.items.map((item, idx) => {
                    const suspicious = item.isSuspicious;
                    const reaction = item.reaction || '';
                    return `
                    <div class="pc-acc-capsule" data-date="${dayGroup.date}" data-idx="${idx}" style="${suspicious ? 'border-left:3px solid #FF3B30;' : ''}">
                        <div class="pc-acc-emoji">${item.emoji || '💰'}</div>
                        <div class="pc-acc-cap-info">
                            <div class="pc-acc-cap-name">
                                ${this.escapeHtml(item.name)}
                                ${suspicious ? '<span style="font-size:10px;background:#FF3B30;color:#fff;border-radius:3px;padding:0 4px;margin-left:4px;">🤫</span>' : ''}
                            </div>
                            <div class="pc-acc-cap-cat">${this.escapeHtml(item.category)} · ${item.time}</div>
                            ${reaction ? `<div style="font-size:11px;color:#999;margin-top:2px;">${this.escapeHtml(reaction)}</div>` : ''}
                        </div>
                        <div class="pc-acc-cap-amount ${item.isIncome ? 'income' : 'expense'}">${item.isIncome ? '+' : '-'}¥${item.amount.toFixed(2)}</div>
                    </div>`;
                }).join('')}`).join('')}</div>`;
            container.querySelectorAll('.pc-acc-capsule').forEach(capsule => {
                capsule.addEventListener('click', () => { const dg = data.records.find(r => r.date === capsule.dataset.date); if (dg?.items[parseInt(capsule.dataset.idx)]) this.openAccDetail(dg.items[parseInt(capsule.dataset.idx)]); });
            });
        },

        openAccDetail(item) {
            const suspicious = item.isSuspicious;
            document.getElementById('pcAccDetailContent').innerHTML = `<div class="pc-acc-detail-card">
                ${suspicious ? '<div style="background:#FFF0F0;border:1px solid #FFCDD2;border-radius:10px;padding:8px 12px;margin-bottom:12px;font-size:12px;color:#FF3B30;">🤫 这笔消费看起来像是角色不想让人知道的...</div>' : ''}
                <div class="pc-acc-detail-amount ${item.isIncome ? 'income' : 'expense'}">${item.isIncome ? '+' : '-'}¥${item.amount.toFixed(2)}</div>
                <div class="pc-acc-detail-row"><span class="pc-acc-detail-label">名称</span><span class="pc-acc-detail-val">${this.escapeHtml(item.name)}</span></div>
                <div class="pc-acc-detail-row"><span class="pc-acc-detail-label">分类</span><span class="pc-acc-detail-val">${this.escapeHtml(item.category)}</span></div>
                <div class="pc-acc-detail-row"><span class="pc-acc-detail-label">时间</span><span class="pc-acc-detail-val">${this.escapeHtml(item.time)}</span></div>
                ${item.detail ? `<div class="pc-acc-detail-row"><span class="pc-acc-detail-label">明细</span><span class="pc-acc-detail-val">${this.escapeHtml(item.detail)}</span></div>` : ''}
                ${item.reaction ? `<div style="font-size:13px;color:#999;padding:8px 0;border-top:1px solid #f0f0f0;margin-top:8px;">${this.escapeHtml(item.reaction)}</div>` : ''}
                <div class="pc-acc-detail-thought"><div class="thought-label">💭 当时的想法</div>${this.escapeHtml(item.thought || '没什么特别的想法')}</div>
            </div>`;
            this.openSubpage('pcAccDetail');
        },


        // ============ 备忘录 ============
        renderNotes(data) {
            const container = document.getElementById('pcNotesContent');
            if (!container || !data?.notes) return;
            const cs = this.getCharSettings(this.state.currentChar.id);
            const userNotes = cs.cache._userNotes || [];
            const allNotes = [...(data.notes || []), ...userNotes];
            allNotes.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
            container.innerHTML = `<div class="pc-notes-grid">${allNotes.map((note, idx) => {
                const encrypted = note.isEncrypted;
                const isTodo = note.isTodo;
                return `
                <div class="pc-note-card" data-noteidx="${idx}" style="${note.pinned ? 'border-left-color:#FF9500;' : ''}${encrypted ? 'background:#f8f8f8;' : ''}">
                    ${note.pinned ? '<div style="font-size:11px;color:#FF9500;margin-bottom:4px;">📌 置顶</div>' : ''}
                    ${encrypted ? '<div style="font-size:11px;color:#FF3B30;margin-bottom:4px;">🔒 加密</div>' : ''}
                    ${isTodo ? '<div style="font-size:11px;color:#007AFF;margin-bottom:4px;">☑️ 待办</div>' : ''}
                    <div class="pc-note-card-title">${this.escapeHtml(note.title)}</div>
                    <div class="pc-note-card-preview">${encrypted ? '••••••••••••••' : this.escapeHtml(note.content)}</div>
                    <div class="pc-note-card-date">${note.date || ''}</div>
                </div>`;
            }).join('')}</div>`;
            container.querySelectorAll('.pc-note-card').forEach(card => {
                card.addEventListener('click', () => {
                    const note = allNotes[parseInt(card.dataset.noteidx)];
                    if (note.isEncrypted) {
                        this.openEncryptedNote(note);
                    } else {
                        this.openNoteDetail(note);
                    }
                });
            });
        },

        async openEncryptedNote(note) {
            const result = await this.showPasswordDialog({
                title: '此备忘录已加密',
                subtitle: '需要密码才能查看内容'
            });
            if (!result) return;

            if (result.type === 'password') {
                const cs = this.getCharSettings(this.state.currentChar.id);
                const correctPwd = (cs.lockPassword || '').trim();
                if (correctPwd && result.value.toLowerCase() !== correctPwd.toLowerCase()) {
                    this.toast('密码错误');
                    this.addDetection(5);
                    return;
                }
                this.addDetection(3);
                this.openNoteDetail(note);
            } else if (result.type === 'force') {
                this.addDetection(15);
                this.toast('强行破解成功！');
                this.openNoteDetail(note);
            } else if (result.type === 'ask') {
                this.closeSubApp();
                setTimeout(() => this.openSubApp('qq'), 300);
                this.toast('去QQ问问角色密码吧！');
            }
        },


        openNoteDetail(note) {
            const isTodo = note.isTodo && note.todoItems?.length > 0;
            const corrections = note.corrections || [];

            let contentHtml = '';
            if (isTodo) {
                contentHtml = `<div style="margin-top:12px;">${note.todoItems.map(item => `
                    <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #f5f5f5;">
                        <span style="font-size:18px;">${item.done ? '☑️' : '☐'}</span>
                        <span style="font-size:14px;${item.done ? 'text-decoration:line-through;color:#bbb;' : 'color:#333;'}">${this.escapeHtml(item.text)}</span>
                    </div>
                `).join('')}</div>`;
            } else {
                const lines = (note.content || '').split('\n');
                contentHtml = lines.map(l => `<div class="note-line">${this.escapeHtml(l)}</div>`).join('');
            }

            // 涂改痕迹
            let correctionsHtml = '';
            if (corrections.length > 0) {
                correctionsHtml = `<div style="margin-top:16px;padding-top:12px;border-top:1px dashed #ddd;">
                    <div style="font-size:11px;color:#bbb;margin-bottom:8px;">✏️ 修改痕迹</div>
                    ${corrections.map(c => `
                        <div style="font-size:13px;margin-bottom:6px;line-height:1.6;">
                            <span style="text-decoration:line-through;color:#ccc;">${this.escapeHtml(c.original)}</span>
                            ${c.revised ? ` → <span style="color:#333;">${this.escapeHtml(c.revised)}</span>` : ' <span style="color:#ccc;">[已删除]</span>'}
                        </div>
                    `).join('')}
                </div>`;
            }

            document.getElementById('pcNoteDetailContent').innerHTML = `
                <h1>${this.escapeHtml(note.title)}</h1>
                <div style="font-size:12px;color:#8E8E93;margin-bottom:16px;">${note.date || ''}</div>
                ${note.isEncrypted ? '<div style="background:#FFF0F0;border:1px solid #FFCDD2;border-radius:8px;padding:8px 12px;margin-bottom:12px;font-size:12px;color:#FF3B30;">🔓 已解锁 — 这是加密备忘录</div>' : ''}
                ${contentHtml}
                ${correctionsHtml}
            `;
            this.openSubpage('pcNoteDetail');
        },

        saveUserNote() {
            const title = document.getElementById('pcNoteAddTitle')?.value?.trim();
            const body = document.getElementById('pcNoteAddBody')?.value?.trim();
            if (!title && !body) { this.toast('请输入内容'); return; }
            const cs = this.getCharSettings(this.state.currentChar.id);
            if (!cs.cache._userNotes) cs.cache._userNotes = [];
            const now = new Date();
            cs.cache._userNotes.push({ title: title || '无标题', content: body || '', date: `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, pinned: false, isUserAdded: true });
            this.saveState();
            const notesData = cs.cache.notes || { notes: [] };
this.renderNotes(notesData);

            document.getElementById('pcNoteAddTitle').value = '';
            document.getElementById('pcNoteAddBody').value = '';
            this.closeSubpage('pcNoteAdd');
            this.toast('备忘录已保存');
            this.addDetection(5);
        },


        // ============ 日记 ============
        renderDiary(data) {
            const container = document.getElementById('pcDiaryContent');
            const nav = document.getElementById('pcDiaryNav');
            if (!container || !data?.entries) return;
            this._diaryEntries = data.entries;
            this.state.diaryPage = 0;
            nav.style.display = 'flex';

            // 心情折线图
            const moodScores = data.entries.map(e => e.moodScore || 3);
            const moodEmojis = data.entries.map(e => (e.mood || '😐').charAt(0));
            let moodChart = '';
            if (moodScores.length > 1) {
                moodChart = `<div style="background:#f9f9f9;border-radius:12px;padding:14px;margin-bottom:16px;flex-shrink:0;">
                    <div style="font-size:12px;color:#999;margin-bottom:8px;">📈 心情变化</div>
                    <div style="display:flex;align-items:flex-end;justify-content:space-around;height:60px;gap:4px;">
                        ${moodScores.map((s, i) => `
                            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
                                <span style="font-size:14px;">${moodEmojis[i]}</span>
                                <div style="width:24px;height:${s * 10}px;background:linear-gradient(180deg,${s >= 4 ? '#34C759' : s >= 3 ? '#FFD60A' : '#FF3B30'},${s >= 4 ? '#A8E6CF' : s >= 3 ? '#FFE082' : '#FFCDD2'});border-radius:4px;"></div>
                                <span style="font-size:9px;color:#bbb;">${data.entries[i]?.date?.match(/\d+日/)?.[0] || ''}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>`;
            }

            // 页码快速跳转标签
            const pageTabs = `<div style="display:flex;gap:6px;margin-bottom:14px;overflow-x:auto;-webkit-overflow-scrolling:touch;flex-shrink:0;">
                ${data.entries.map((e, i) => `
                    <button class="pc-diary-tab" data-didx="${i}" style="white-space:nowrap;padding:6px 12px;border:none;border-radius:8px;font-size:12px;cursor:pointer;background:${i === 0 ? '#667eea' : '#f0f0f0'};color:${i === 0 ? '#fff' : '#666'};transition:all .2s;">
                        ${e.date?.match(/\d+月\d+日/)?.[0] || '第' + (i + 1) + '篇'}
                    </button>
                `).join('')}
            </div>`;

            container.innerHTML = moodChart + pageTabs + '<div id="pcDiaryPageContent"></div>';

            // 绑定页码标签点击
            container.querySelectorAll('.pc-diary-tab').forEach(tab => {
                tab.addEventListener('click', () => {
                    const idx = parseInt(tab.dataset.didx);
                    if (idx >= 0 && idx < data.entries.length) {
                        this.state.diaryPage = idx;
                        this.renderDiaryPage();
                        // 更新标签样式
                        container.querySelectorAll('.pc-diary-tab').forEach((t, ti) => {
                            t.style.background = ti === idx ? '#667eea' : '#f0f0f0';
                            t.style.color = ti === idx ? '#fff' : '#666';
                        });
                    }
                });
            });

            this.renderDiaryPage();
        },


        renderDiaryPage() {
            const container = document.getElementById('pcDiaryPageContent') || document.getElementById('pcDiaryContent');
            const entries = this._diaryEntries;
            if (!entries?.length) return;
            const idx = this.state.diaryPage;
            const entry = entries[idx]; if (!entry) return;

            const stickers = entry.stickers || [];
            const corrections = entry.corrections || [];
            const stickerHtml = stickers.length > 0 ? `<div style="position:absolute;top:8px;right:12px;display:flex;gap:4px;font-size:16px;opacity:0.6;">${stickers.map(s => `<span>${s}</span>`).join('')}</div>` : '';
            
// 🔴【新增】：收藏按钮逻辑
            const isFav = !!entry.isBookmarked
;
            const starIcon = isFav ? '⭐' : '☆'
;
            const starColor = isFav ? '#FFD700' : '#ccc'
;
            const starBtn = `<div onclick="PhoneCheck.toggleDiaryBookmark(${idx})" style="position:absolute; top:12px; right: ${stickers.length > 0 ? '80px' : '20px'}; font-size:24px; color:${starColor}; cursor:pointer; z-index:10; user-select:none; transition:transform 0.2s;" onmousedown="this.style.transform='scale(1.2)'" onmouseup="this.style.transform='scale(1)'">${starIcon}</div>`
;
            // 正文+涂改
            let contentHtml = this.escapeHtml(entry.content || '');
            // 添加涂改标注
            let correctionsHtml = '';
            if (corrections.length > 0) {
                correctionsHtml = `<div style="margin-top:14px;padding-top:10px;border-top:1px dashed #e0d5c0;">
                    <div style="font-size:11px;color:#bbb;margin-bottom:6px;">✏️ 涂改痕迹</div>
                    ${corrections.map(c => `
                        <div style="font-size:13px;margin-bottom:4px;line-height:1.6;">
                            <span style="text-decoration:line-through;color:#d4c5a9;font-style:italic;">${this.escapeHtml(c.original)}</span>
                            ${c.revised ? ` → <span style="color:#5d4e37;">${this.escapeHtml(c.revised)}</span>` : ' <span style="color:#d4c5a9;">[涂掉了]</span>'}
                        </div>
                    `).join('')}
                </div>`;
            }

            container.innerHTML = `<div class="pc-diary-page" style="position:relative;">
                ${stickerHtml}
                ${starBtn}
                <div class="pc-diary-date">${entry.date || ''} ${entry.weather ? '· ' + entry.weather : ''}</div>
                <div class="pc-diary-mood">${entry.mood || '😶 一般'}</div>
                <div class="pc-diary-text">${contentHtml}</div>
                ${correctionsHtml}
            </div>`;
            document.getElementById('pcDiaryPageNum').textContent = `${idx + 1}/${entries.length}`;
            document.getElementById('pcDiaryPrev').disabled = idx === 0;
            document.getElementById('pcDiaryNext').disabled = idx === entries.length - 1;
        },

        diaryFlip(dir) {
            const entries = this._diaryEntries; if (!entries) return;
            const newIdx = this.state.diaryPage + dir;
            if (newIdx < 0 || newIdx >= entries.length) return;
            this.state.diaryPage = newIdx;
            this.renderDiaryPage();
        },


        // ============ 浏览器 ============
        renderBrowser(data) {
            const container = document.getElementById('pcBrowserContent');
            if (!container || !data?.history) return;

            const openTabs = data.openTabs || Math.floor(10 + Math.random() * 20);
            const bookmarks = data.bookmarks || [];

            // 排序：正常的在前删除的在后
            const normalHistory = data.history.filter(h => !h.isDeleted);
            const deletedHistory = data.history.filter(h => h.isDeleted);

            container.innerHTML = `
                <div style="background:#f9f9f9;border-radius:10px;padding:10px 14px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:13px;color:#666;">📑 当前打开 <b style="color:#007AFF;">${openTabs}</b> 个标签页</span>
                    <span style="font-size:11px;color:#999;">${openTabs > 20 ? '🤯 太多了...' : ''}</span>
                </div>
                <div class="pc-browser-list">
                    ${normalHistory.map((item, idx) => `
                        <div class="pc-browser-item" data-browseridx="${data.history.indexOf(item)}">
                            <div class="pc-browser-icon">${item.icon_emoji || '🌐'}</div>
                            <div class="pc-browser-info"><div class="pc-browser-title">${this.escapeHtml(item.title)}</div><div class="pc-browser-url">${this.escapeHtml(item.url || '')}</div><div class="pc-browser-time">${item.visitTime || ''}</div></div>
                            <div class="pc-st-arrow"><i class="fas fa-chevron-right"></i></div>
                        </div>`).join('')}
                </div>
                ${deletedHistory.length > 0 ? `
                    <div style="margin-top:20px;">
                        <div style="font-size:13px;color:#FF3B30;font-weight:600;margin-bottom:10px;padding-left:4px;">🗑 已删除的记录</div>
                        <div class="pc-browser-list">
                            ${deletedHistory.map(item => `
                                <div class="pc-browser-item pc-deleted-history" data-browseridx="${data.history.indexOf(item)}" style="opacity:0.6;border-left:3px solid #FF3B30;">
                                    <div class="pc-browser-icon" style="opacity:0.5;">${item.icon_emoji || '🌐'}</div>
                                    <div class="pc-browser-info">
                                        <div class="pc-browser-title" style="color:#999;text-decoration:line-through;">${this.escapeHtml(item.title)}</div>
                                        <div class="pc-browser-url">${this.escapeHtml(item.url || '')}</div>
                                        <div class="pc-browser-time">${item.visitTime || ''} · <span style="color:#FF3B30;">已删除</span></div>
                                    </div>
                                    <div class="pc-st-arrow"><i class="fas fa-chevron-right"></i></div>
                                </div>`).join('')}
                        </div>
                    </div>` : ''}
                ${bookmarks.length > 0 ? `
                    <div style="margin-top:20px;">
                        <div style="font-size:13px;color:#FF9500;font-weight:600;margin-bottom:10px;padding-left:4px;">⭐ 收藏夹</div>
                        <div style="display:flex;flex-direction:column;gap:8px;">
                            ${bookmarks.map(bm => `
                                <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:#FFFBF0;border-radius:10px;border:1px solid #FFE082;">
                                    <span style="font-size:18px;">${bm.icon_emoji || '⭐'}</span>
                                    <div style="flex:1;">
                                        <div style="font-size:13px;font-weight:600;color:#333;">${this.escapeHtml(bm.title)}</div>
                                        <div style="font-size:11px;color:#999;margin-top:2px;">${this.escapeHtml(bm.url || '')}</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>` : ''}
            `;
            container.querySelectorAll('.pc-browser-item').forEach(item => {
                item.addEventListener('click', () => { this.openBrowserDetail(data.history[parseInt(item.dataset.browseridx)]); });
            });
        },

        openBrowserDetail(item) {
            const isDeleted = item.isDeleted;
            document.getElementById('pcBrowserDetailTitle').textContent = item.title || '网页';
            document.getElementById('pcBrowserDetailContent').innerHTML = `
                <div class="pc-browser-detail-card">
                    ${isDeleted ? '<div style="background:#FFF0F0;border:1px solid #FFCDD2;border-radius:8px;padding:8px 12px;margin-bottom:12px;font-size:12px;color:#FF3B30;">🗑 此记录已被角色删除——TA不想让人看到这个</div>' : ''}
                    <div class="pc-browser-detail-title">${this.escapeHtml(item.title)}</div>
                    <div class="pc-browser-detail-meta"><div>${this.escapeHtml(item.url || '')}</div><div>浏览时间：${item.visitTime || ''}</div></div>
                    <div class="pc-browser-detail-body">${this.escapeHtml(item.pageContent || '无内容')}</div>
                    <div class="pc-browser-detail-comment"><div class="comment-label">💬 角色评语</div>${this.escapeHtml(item.comment || '')}</div>
                </div>`;
            this.openSubpage('pcBrowserDetail');
        },


        // ============ 相册 ============
        renderPhotos(data) {
            const container = document.getElementById('pcPhotosContent');
            if (!container || !data?.photos) return;
            const imageApiUrl = document.getElementById('imageApiUrl')?.value || localStorage.getItem('imageApiUrl') || '';
            const imageApiKey = document.getElementById('imageApiKey')?.value || localStorage.getItem('imageApiKey') || '';
            const hasImageAPI = !!(imageApiUrl && imageApiKey);
            this._photoData = data.photos;

            const deletedPhotos = data.deletedPhotos || [];
            const hiddenPhotos = data.hiddenPhotos || [];

            let mainGrid = '';
            if (hasImageAPI) {
                mainGrid = this.renderPhotosGridHtml(data.photos, 'main');
                setTimeout(() => this.loadPhotoImages(data.photos, container), 100);
            } else {
                mainGrid = this.renderPhotosGridHtml(data.photos, 'main');
            }

            const cs = this.getCharSettings(this.state.currentChar?.id);
            const hasPwd = !!(cs?.lockPassword);

            container.innerHTML = `
                <div style="margin-bottom:20px;">
                    <div style="font-size:13px;color:#666;margin-bottom:10px;padding-left:4px;">📷 所有照片</div>
                    <div class="pc-photos-grid">${mainGrid}</div>
                </div>
                ${deletedPhotos.length > 0 ? `
                    <div style="margin-bottom:20px;">
                        <div style="font-size:13px;color:#FF3B30;font-weight:600;margin-bottom:10px;padding-left:4px;">🗑 最近删除 <span style="font-weight:400;color:#999;">(${deletedPhotos.length})</span></div>
                        <div class="pc-photos-grid">${this.renderPhotosGridHtml(deletedPhotos, 'deleted')}</div>
                    </div>` : ''}
                ${hiddenPhotos.length > 0 ? `
                    <div style="margin-bottom:20px;" id="pcHiddenAlbumSection">
                        <div style="font-size:13px;color:#8E8E93;font-weight:600;margin-bottom:10px;padding-left:4px;">🔒 隐藏相册 <span style="font-weight:400;color:#999;">(${hiddenPhotos.length})</span></div>
                        <div id="pcHiddenAlbumLock" style="background:#f5f5f5;border-radius:12px;padding:20px;text-align:center;cursor:pointer;">
                            <div style="font-size:28px;margin-bottom:8px;">🔒</div>
                            <div style="font-size:13px;color:#999;">点击输入密码查看</div>
                        </div>
                        <div id="pcHiddenAlbumContent" style="display:none;" class="pc-photos-grid">${this.renderPhotosGridHtml(hiddenPhotos, 'hidden')}</div>
                    </div>` : ''}
            `;

            // 绑定普通照片点击
            container.querySelectorAll('.pc-photo-thumb[data-phototype="main"]').forEach(t => {
                t.addEventListener('click', () => this.openPhotoDetail(data.photos[parseInt(t.dataset.photoidx)]));
            });
            // 绑定删除照片点击
            container.querySelectorAll('.pc-photo-thumb[data-phototype="deleted"]').forEach(t => {
                t.addEventListener('click', () => {
                    const photo = deletedPhotos[parseInt(t.dataset.photoidx)];
                    this.openPhotoDetail(photo, true);
                });
            });
            // 隐藏相册解锁
            document.getElementById('pcHiddenAlbumLock')?.addEventListener('click', async () => {
                const result = await this.showPasswordDialog({
                    title: '隐藏相册已加密',
                    subtitle: '需要密码才能查看隐藏照片'
                });
                if (!result) return;

                if (result.type === 'password') {
                    const correctPwd = (cs?.lockPassword || '').trim();
                    if (correctPwd && result.value.toLowerCase() !== correctPwd.toLowerCase()) {
                        this.toast('密码错误');
                        this.addDetection(5);
                        return;
                    }
                    this.addDetection(3);
                } else if (result.type === 'force') {
                    this.addDetection(15);
                    this.toast('强行破解成功！');
                } else if (result.type === 'ask') {
                    this.closeSubApp();
                    setTimeout(() => this.openSubApp('qq'), 300);
                    this.toast('去QQ问问角色密码吧！');
                    return;
                }

                this.addDetection(8);
                document.getElementById('pcHiddenAlbumLock').style.display = 'none';
                document.getElementById('pcHiddenAlbumContent').style.display = 'grid';
                // 绑定隐藏照片点击
                container.querySelectorAll('.pc-photo-thumb[data-phototype="hidden"]').forEach(t => {
                    t.addEventListener('click', () => this.openPhotoDetail(hiddenPhotos[parseInt(t.dataset.photoidx)], false, true));
                });
            });

        },

        renderPhotosGridHtml(photos, type) {
            return photos.map((p, idx) => {
                const isScreenshot = p.isScreenshot;
                return `<div class="pc-photo-thumb pc-photo-text-thumb" data-photoidx="${idx}" data-phototype="${type}" style="background:${p.bgGradient || 'linear-gradient(135deg,#667eea,#764ba2)'};position:relative;">
                    ${this.escapeHtml(p.shortDesc || '📷')}
                    ${isScreenshot ? '<span style="position:absolute;top:4px;right:4px;font-size:9px;background:rgba(0,0,0,0.5);color:#fff;padding:1px 4px;border-radius:3px;">📋截图</span>' : ''}
                    ${type === 'deleted' ? '<span style="position:absolute;bottom:4px;left:4px;font-size:9px;background:rgba(255,0,0,0.6);color:#fff;padding:1px 4px;border-radius:3px;">已删除</span>' : ''}
                    ${type === 'hidden' ? '<span style="position:absolute;bottom:4px;left:4px;font-size:9px;background:rgba(0,0,0,0.6);color:#fff;padding:1px 4px;border-radius:3px;">隐藏</span>' : ''}
                </div>`;
            }).join('');
        },

        async loadPhotoImages(photos, container) {
            for (let i = 0; i < Math.min(3, photos.length); i++) {
                try {
                    const imgData = await this.generateImage(photos[i].description);
                    if (imgData) {
                        photos[i]._imageData = imgData;
                        const t = container.querySelector(`[data-photoidx="${i}"][data-phototype="main"]`);
                        if (t) { t.className = 'pc-photo-thumb'; t.style.background = ''; t.innerHTML = `<img src="${imgData}">`; }
                    }
                } catch (e) { /* ignore */ }
            }
        },

        async generateImage(description) {
            const apiUrl = document.getElementById('imageApiUrl')?.value || localStorage.getItem('imageApiUrl') || '';
            const apiKey = document.getElementById('imageApiKey')?.value || localStorage.getItem('imageApiKey') || '';
            if (!apiUrl || !apiKey) return null;
            const model = document.getElementById('imageModelSelect')?.value || 'nai-diffusion-4-curated-preview';
            const promptTemplate = document.getElementById('imagePromptTemplate')?.value || 'masterpiece, best quality, {prompt}';
            const negPrompt = document.getElementById('imageNegativePrompt')?.value || 'lowres, bad quality';
            const sizeStr = document.getElementById('imageSizeSelect')?.value || '1024x1024';
            const [w, h] = sizeStr.split('x').map(Number);
            try {
                const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` }, body: JSON.stringify({ input: promptTemplate.replace('{prompt}', description), model, parameters: { width: w || 1024, height: h || 1024, negative_prompt: negPrompt, n_samples: 1 } }) });
                if (!response.ok) return null;
                return URL.createObjectURL(await response.blob());
            } catch (e) { return null; }
        },

        openPhotoDetail(photo, isDeleted, isHidden) {
            const container = document.getElementById('pcPhotoDetailContent');
            const imgContent = photo._imageData ? `<img class="pc-photo-view-img" src="${photo._imageData}">` : `<div class="pc-photo-view-text">${this.escapeHtml(photo.description || '')}</div>`;

            let statusBanner = '';
            if (isDeleted) {
                statusBanner = `<div style="background:#FFF0F0;border:1px solid #FFCDD2;border-radius:8px;padding:8px 12px;margin-bottom:12px;font-size:12px;color:#FF3B30;">🗑 已删除 — ${this.escapeHtml(photo.deleteReason || '角色删除了这张照片')}</div>`;
            }
            if (isHidden) {
                statusBanner = `<div style="background:#F3E5F5;border:1px solid #CE93D8;border-radius:8px;padding:8px 12px;margin-bottom:12px;font-size:12px;color:#7B1FA2;">🔒 隐藏照片 — 角色不想让任何人看到的</div>`;
            }

            const screenshotTag = photo.isScreenshot ? `<div>📋 ${this.escapeHtml(photo.screenshotType || '截图')}</div>` : '';

            container.innerHTML = `${imgContent}${statusBanner}<div class="pc-photo-view-details"><div class="pc-photo-view-desc">${this.escapeHtml(photo.description || '')}</div><div class="pc-photo-view-meta"><div>📍 ${this.escapeHtml(photo.location || '未知')}</div><div>🕐 ${photo.time || ''}</div><div>📸 ${this.escapeHtml(photo.type || 'other')}</div>${screenshotTag}</div></div>`;
            this.openSubpage('pcPhotoDetail');
        },



        // ╔══════════════════════════════════════════╗
        // ║       线下模式 — 做客探秘 v5            ║
        // ╚══════════════════════════════════════════╝

        initOffline() {
            const container = document.getElementById('pcOfflineContent');
            if (!container) return;

            this.offlineClearTimer();
            if (this.state.offlineWatchTimer) clearTimeout(this.state.offlineWatchTimer);
            if (this.state.offlineSafeTimer) clearTimeout(this.state.offlineSafeTimer);

            this.state.offlineTraces = [];
            this.state.offlineTraceLevel = 0;
            this.state.offlineClues = [];
            this.state.offlineActionLog = [];
            this.state.offlineCharStatusMessages = [];
            this.state.offlineReturned = false;
            this.state.offlineEscaped = false;
            this.state.offlineItemStates = {};
            this.state.offlineWarningShown = {};
            this.state.offlineRoom = 0;
            this.state.offlineAbilities = null;
            this.state.offlineTrust = 100;
            this.state.offlineMaxTrust = 100;
            this.state.offlineCharLocation = 0;
            this.state.offlineCharActivity = '';
            this.state.offlineEventQueue = [];
            this.state.offlineEventCooldown = 0;
            this.state.offlineInteractionCount = 0;
            this.state.offlineArrivalShown = false;
            this.state.offlineConsecutiveActions = 0;
            this.state.offlineLastActionTime = 0;
            this.state.offlineCharWatching = false;
            this.state.offlineSafeWindow = false;
            this.state.offlineWatchTimer = null;
            this.state.offlineSafeTimer = null;
            this.state.offlineTrustThresholds = { 70: false, 50: false, 30: false };
            this.state._lastCharMove = 0;

            this.renderOfflineIdentitySelect(container);
        },

        renderOfflineIdentitySelect(container) {
            const identities = Object.entries(IDENTITY_CONFIG);
            const visitDesc = {
                cat: '被角色在路边捡回家——安静灵巧能钻进狭小空间',
                dog: '被角色领回来喂食——嗅觉灵敏但动静较大',
                human: '被角色邀请到家中做客——什么都能做但被关注',
                ghost: '以灵体飘入角色的家——可穿越障碍但灵力有限'
            };

            container.innerHTML = `
                <div style="padding:20px;">
                    <div style="text-align:center;margin-bottom:20px;">
                        <div style="font-size:20px;font-weight:700;">🏠 做客探秘</div>
                        <div style="font-size:13px;color:#8E8E93;margin-top:6px;">选择身份前往角色的家——趁TA不注意偷偷探索</div>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
                        ${identities.map(([key, cfg]) => `
                            <div class="pc-identity-card" data-identity="${key}" style="border:2px solid #e0e0e0;border-radius:14px;padding:14px 10px;text-align:center;cursor:pointer;transition:all .2s;background:#fff;">
                                <div style="font-size:32px;margin-bottom:6px;">${cfg.emoji}</div>
                                <div style="font-size:15px;font-weight:600;margin-bottom:4px;">${cfg.label}</div>
                                <div style="font-size:11px;color:#8E8E93;line-height:1.4;">${visitDesc[key] || cfg.desc}</div>
                                <div style="margin-top:8px;display:flex;flex-wrap:wrap;justify-content:center;gap:3px;">
                                    ${cfg.abilities.map(a => `<span style="font-size:10px;background:#E8F5E9;border-radius:4px;padding:1px 5px;color:#2E7D32;">${ALL_ABILITIES[a]?.label || a}</span>`).join('')}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    <div style="border:2px dashed #ddd;border-radius:14px;padding:16px;margin-bottom:16px;background:#fafafa;" id="pcCustomIdentityArea">
                        <div style="font-size:14px;font-weight:600;margin-bottom:10px;">✨ 自定义身份</div>
                        <input type="text" id="pcCustomIdentityName" placeholder="身份名称（如：蝙蝠、蜘蛛…）" style="width:100%;box-sizing:border-box;padding:10px 14px;border:1px solid #ddd;border-radius:10px;font-size:14px;margin-bottom:10px;">
                        <div id="pcCustomAbilityPicker" style="display:none;">
                            <div style="font-size:12px;color:#666;margin-bottom:8px;">选择能力（最多5个）：</div>
                            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                                ${Object.entries(ALL_ABILITIES).map(([key, ab]) => `<label data-abkey="${key}" style="display:flex;align-items:center;gap:4px;padding:5px 10px;border:1px solid #ddd;border-radius:8px;cursor:pointer;font-size:12px;transition:all .2s;background:#fff;user-select:none;"><input type="checkbox" value="${key}" class="pc-ab-check" style="display:none;"><span>${ab.emoji} ${ab.label}</span></label>`).join('')}
                            </div>
                            <div style="font-size:12px;color:#666;margin-bottom:8px;">可触及位置：</div>
                            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                                ${Object.entries(ALL_REACH_OPTIONS).map(([key, opt]) => `<label data-reachkey="${key}" style="display:flex;align-items:center;gap:4px;padding:5px 10px;border:1px solid #ddd;border-radius:8px;cursor:pointer;font-size:12px;transition:all .2s;background:#fff;user-select:none;"><input type="checkbox" value="${key}" class="pc-reach-check" style="display:none;" ${['low','medium','hidden'].includes(key)?'checked':''}><span>${opt.emoji} ${opt.label}</span></label>`).join('')}
                            </div>
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;">
                                <div><label>可疑系数(0.1~3.0)</label><input type="number" id="pcCustomTraceMult" value="1.0" min="0.1" max="3" step="0.1" style="width:100%;padding:6px;border:1px solid #ddd;border-radius:6px;margin-top:4px;"></div>
                                <div><label>最大能量</label><input type="number" id="pcCustomMaxEnergy" value="80" min="20" max="200" step="10" style="width:100%;padding:6px;border:1px solid #ddd;border-radius:6px;margin-top:4px;"></div>
                            </div>
                        </div>
                    </div>
                    <button id="pcOfflineStartBtn" style="width:100%;padding:14px;border:none;border-radius:12px;font-size:16px;font-weight:600;background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;cursor:pointer;">🚪 前往角色的家</button>
                </div>
            `;

            let selectedKey = '';
            container.querySelectorAll('.pc-identity-card').forEach(card => {
                card.addEventListener('click', () => {
                    container.querySelectorAll('.pc-identity-card').forEach(c => { c.style.borderColor = '#e0e0e0'; c.style.background = '#fff'; });
                    card.style.borderColor = '#667eea'; card.style.background = '#f5f3ff';
                    selectedKey = card.dataset.identity;
                    document.getElementById('pcCustomIdentityName').value = '';
                    document.getElementById('pcCustomAbilityPicker').style.display = 'none';
                });
            });
            const nameInput = document.getElementById('pcCustomIdentityName');
            nameInput?.addEventListener('input', () => {
                const val = nameInput.value.trim();
                document.getElementById('pcCustomAbilityPicker').style.display = val ? 'block' : 'none';
                if (val) { selectedKey = ''; container.querySelectorAll('.pc-identity-card').forEach(c => { c.style.borderColor = '#e0e0e0'; c.style.background = '#fff'; }); }
            });
            container.querySelectorAll('.pc-ab-check').forEach(cb => {
                const label = cb.closest('label');
                cb.addEventListener('change', () => { label.style.borderColor = cb.checked ? '#4CAF50' : '#ddd'; label.style.background = cb.checked ? '#E8F5E9' : '#fff'; });
 label.addEventListener('click', (e) => { e.preventDefault(); const all = container.querySelectorAll('.pc-ab-check:checked'); if (!cb.checked && all.length >= 5) { PhoneCheck.toast('最多5个'); return; } cb.checked = !cb.checked; cb.dispatchEvent(new Event('change')); });

            });
            container.querySelectorAll('.pc-reach-check').forEach(cb => {
                const label = cb.closest('label');
                const upd = () => { label.style.borderColor = cb.checked ? '#2196F3' : '#ddd'; label.style.background = cb.checked ? '#E3F2FD' : '#fff'; };
                upd(); cb.addEventListener('change', upd);
                label.addEventListener('click', (e) => { e.preventDefault(); cb.checked = !cb.checked; cb.dispatchEvent(new Event('change')); });

            });

            document.getElementById('pcOfflineStartBtn')?.addEventListener('click', async () => {
                const customName = document.getElementById('pcCustomIdentityName')?.value?.trim();
                if (customName) {
                    const sa = [...container.querySelectorAll('.pc-ab-check:checked')].map(c => c.value);
                    const sr = [...container.querySelectorAll('.pc-reach-check:checked')].map(c => c.value);
                    const tm = parseFloat(document.getElementById('pcCustomTraceMult')?.value) || 1.0;
                    const me = parseInt(document.getElementById('pcCustomMaxEnergy')?.value) || 80;
                    this.state.offlineIdentity = customName; this.state.offlineIdentityKey = 'custom';
                    this.state.offlineAbilities = { emoji:'✨', label:customName, desc:'自定义', abilities:sa, limits:[], traceType:`${customName}的痕迹`, traceMult:Math.max(0.1,Math.min(3,tm)), energyName:'能量', maxEnergy:Math.max(20,Math.min(200,me)), actionCost:5, canReach:sr.length>0?sr:['low','medium','hidden'], cantReach:Object.keys(ALL_REACH_OPTIONS).filter(k=>!sr.includes(k)), specialDiscover:null, flavorPrefix:`你以${customName}的形态小心翼翼地——` };
                } else if (selectedKey && IDENTITY_CONFIG[selectedKey]) {
                    this.state.offlineIdentity = IDENTITY_CONFIG[selectedKey].label;
                    this.state.offlineIdentityKey = selectedKey;
                    this.state.offlineAbilities = { ...IDENTITY_CONFIG[selectedKey] };
                } else { this.toast('请选择或输入一个身份'); return; }

const cs = this.getCharSettings(this.state.currentChar.id);
const cachedIdentity = cs.cache.offline?.identityKey;
const currentIdentityKey = this.state.offlineIdentityKey || 'custom';
if (cs.cache.offline?.rooms?.length > 0 && cs.cache.offline.arrivalStory && cachedIdentity === currentIdentityKey) {
    this.startOfflineExplore(cs.cache.offline);
} else {
    cs.cache.offline = null;
    await this.generateContent('offline');
}

            });
        },

        async generateOfflineScene(char) {
            this.showLoading();
            this.addDetection(3);
            const personaText = char.persona || `名字叫${char.name}的角色`;
            const cachedContext = this.buildCachedContext(char.id, 'offline');
            const ability = this.state.offlineAbilities;
            const identityLabel = ability?.label || '访客';
            const identityDesc = ability?.desc || '';
            const identityAbilities = (ability?.abilities || []).map(a => ALL_ABILITIES[a]?.label || a).join('、');

            try {
                this.toast('正在生成场景...');
                const prompt = [
                    {
                        role: 'system',
                        content: `你正在为"查手机"模拟游戏生成线下做客探秘模式。
角色："${char.name}"，人设：${personaText}
${cachedContext}
玩家身份：${identityLabel}（${identityDesc}），能力：${identityAbilities || '无特殊'}
模式：玩家以${identityLabel}身份来到角色家做客角色全程在家。玩家趁角色不注意偷偷探索发现秘密。角色会走动、忙碌、偶尔与玩家互动。
要求：贴合角色性格、内容丰富像互动小说、中文、严格JSON。
重要：所有物品的交互描写必须详细（50-120字像小说叙述有画面感）不要简短干巴巴的。`
                    },
                    {
                        role: 'user',
                        content: `生成完整场景。5-6个房间每房间3-5个物品。

JSON格式：
{
  "arrivalStory": "${identityLabel}来到角色家的开场剧情（250-350字互动小说风格有环境描写有角色行为）",
  "homeType": "住所类型",
  "homeDesc": "整体描写80字",
  "greeting": "角色看到${identityLabel}时的反应（50字内第一人称口语）",
  "tidiness": "neat或normal或messy",
  "visitDuration": 数字5-10,
  "rooms": [
    {
      "name": "房间名",
      "emoji": "emoji",
      "description": "进入时的场景描写（80-120字像小说叙述有光线气味声音细节）",
      "ambience": "氛围30字",
      "charActivity": "角色在此房间做什么20字",
      "isPrivate": true如果是卧室/书房等私密空间否则false,
      "items": [
        {
          "name": "物品名",
          "emoji": "emoji",
          "description": "外观描述30-50字",
          "height": "low/medium/high/hidden/narrow/buried/locked/sealed之一",
          "suspicion": 0到3（0=正常看看 1=有点可疑 2=可疑 3=非常可疑）,
          "isSecret": true或false,
          "scent": "气味描述给嗅觉用没特殊写普通",
          "memoryImprint": "记忆残影给灵体用50-80字描述角色使用此物品的画面闪回或空字符串",
          "interactions": {
            "look": "查看的发现（50-120字像小说描述要有细节有画面感）",
            "其他适用key": "发现描写（50-120字不适用不写）"
          },
          "secretInteractions": ["哪些key是秘密发现"]
        }
      ]
    }
  ],
  "charEvents": [
    {
      "type": "chat/question/phone/offer/catch/return（闲聊/质问/接电话/递东西/撞见/折返）",
      "scene": "场景叙述（80-120字第三人称像小说描写有动作细节）",
      "options": [
        {"text":"选项10字内","trustDelta":数字-20到+10,"response":"角色反应（50-100字第一人称口语化有性格）"},
        {"text":"选项","trustDelta":数字,"response":"角色反应"},
        {"text":"选项","trustDelta":数字,"response":"角色反应"}
      ]
    }
  ],
  "trustThresholdEvents": {
    "70": {
      "scene": "信任度降到70时角色温和质疑的场景（80-120字第三人称）",
      "options": [
        {"text":"选项","trustDelta":数字,"response":"反应50-80字第一人称"},
        {"text":"选项","trustDelta":数字,"response":"反应"},
        {"text":"选项","trustDelta":数字,"response":"反应"}
      ]
    },
    "50": {
      "scene": "信任度降到50时角色直接质问的场景（80-120字）",
      "options": [
        {"text":"选项","trustDelta":数字,"response":"反应"},
        {"text":"选项","trustDelta":数字,"response":"反应"},
        {"text":"选项","trustDelta":数字,"response":"反应"}
      ]
    },
    "30": {
      "scene": "信任度降到30时角色愤怒/伤心的对峙场景（100-150字）",
      "options": [
        {"text":"选项","trustDelta":数字,"response":"反应"},
        {"text":"选项","trustDelta":数字,"response":"反应"},
        {"text":"选项","trustDelta":数字,"response":"反应"}
      ]
    }
  },
  "endings": {
    "trusted": "信任度高的温馨结局（150-250字第一人称角色性格化）",
    "neutral": "中等信任的平淡告别（100-150字第一人称）",
    "suspicious": "起疑的不安告别（150-250字第一人称有内心戏）",
    "hostile": "信任崩溃的强烈反应（200-300字第一人称根据角色性格——不只是赶走可能是愤怒/崩溃/冷暴力/伤心/恐惧等）"
  }
}

交互key：look/open/flip/smell/shake/move/squeeze/dig/read/phase/memory/unlock/underside
每物品至少look+1-3个其他适用交互。charEvents生成7-8个类型多样。`
                    }
                ];

                const response = await this.callAPI(prompt);
const data = this.parseJSON(response);
data.identityKey = this.state.offlineIdentityKey || 'custom';
if (!data.rooms || data.rooms.length === 0) throw new Error('没有房间数据');


                data.rooms.forEach(room => {
                    (room.items || []).forEach(item => {
                        if (!item.interactions) item.interactions = { look: item.description || '没什么特别的。' };
                        if (!item.interactions.look) item.interactions.look = item.description || '看起来很普通。';
                        item.suspicion = item.suspicion || 0;
                        item.secretInteractions = item.secretInteractions || [];
                        for (const [k, v] of Object.entries(item.interactions)) {
                            if (v === null || v === 'null' || v === '') delete item.interactions[k];
                        }
                    });
                });
                if (!data.charEvents) data.charEvents = [];
                if (!data.trustThresholdEvents) data.trustThresholdEvents = {};
                if (!data.endings) data.endings = { trusted:'谢谢你来。', neutral:'再见。', suspicious:'你刚才...算了。', hostile:'出去。' };

                const cs = this.getCharSettings(char.id);
                cs.cache.offline = data;
                this.saveState();
                this.toast('场景生成完成！');
                if (this.state.currentSubpage === 'offline' && this.state.offlineAbilities) {
                    this.startOfflineExplore(data);
                }
            } catch (e) {
                console.error('[PhoneCheck] Offline generate error:', e);
                this.toast('生成失败: ' + e.message);
            } finally {
                this.hideLoading();
            }
        },

        startOfflineExplore(homeData) {
            this.state.offlineHome = homeData;
            this.state.offlineRoom = 0;
            const ability = this.state.offlineAbilities;
            this.state.offlineEnergy = ability.maxEnergy;
            this.state.offlineMaxEnergy = ability.maxEnergy;
            this.state.offlineTrust = 100;
            this.state.offlineMaxTrust = 100;
            this.state.offlineCharLocation = 0;
            this.state.offlineCharActivity = homeData.rooms?.[0]?.charActivity || '在家';
            this.state.offlineEventQueue = [...(homeData.charEvents || [])];
            this.state.offlineEventCooldown = 0;
            this.state.offlineInteractionCount = 0;
            this.state._lastCharMove = Date.now();
            this.state.offlineConsecutiveActions = 0;
            this.state.offlineLastActionTime = 0;
            this.state.offlineCharWatching = false;
            this.state.offlineSafeWindow = false;
            this.state.offlineTrustThresholds = { 70: false, 50: false, 30: false };

            const outMin = parseInt(homeData.visitDuration) || 7;
            this.state.offlineTimeTotal = outMin * 60;
            this.state.offlineTimeLeft = outMin * 60;
            this.state.offlineTimerStart = Date.now();
            this.state.offlineReturned = false;
            this.state.offlineArrivalShown = false;

            this.showArrivalStory(homeData);
        },

        showArrivalStory(homeData) {
            const container = document.getElementById('pcOfflineContent');
            const char = this.state.currentChar;
            const ability = this.state.offlineAbilities;
            if (!container || !char) return;

            const storyLines = (homeData.arrivalStory || '你来到了角色的家门前。').split(/(?<=[。！？…」])/g).filter(s => s.trim());
                        const hasImg = !!char.resolvedAvatar;
            const avatarHtml = hasImg ? `<img src="${char.resolvedAvatar}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;">` : `<div style="width:40px;height:40px;border-radius:50%;background:#667eea;color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;">${char.name.charAt(0)}</div>`;


            container.innerHTML = `
                <div style="padding:24px 20px;min-height:100%;display:flex;flex-direction:column;">
                    <div style="text-align:center;margin-bottom:24px;">
                        <div style="font-size:48px;margin-bottom:8px;">${ability.emoji}</div>
                        <div style="font-size:11px;color:#8E8E93;letter-spacing:2px;">— 以 ${this.escapeHtml(ability.label)} 的身份 —</div>
                    </div>
                    <div id="pcArrivalStoryText" style="flex:1;font-size:15px;line-height:2.0;color:#333;text-align:justify;margin-bottom:20px;"></div>
                    <div id="pcArrivalGreeting" style="display:none;background:#f7f7f7;border-radius:16px;padding:14px 16px;margin-bottom:20px;">
                        <div style="display:flex;align-items:center;gap:12px;">${avatarHtml}<div style="flex:1;"><div style="font-size:13px;font-weight:600;margin-bottom:4px;">${this.escapeHtml(char.name)}</div><div style="font-size:14px;color:#555;line-height:1.6;">"${this.escapeHtml(homeData.greeting || '...')}"</div></div></div>
                    </div>
                    <button id="pcArrivalEnterBtn" style="display:none;width:100%;padding:14px;border:none;border-radius:12px;font-size:16px;font-weight:600;background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;cursor:pointer;animation:pcFadeIn 0.5s ease;">进入${this.escapeHtml(homeData.homeType || '房间')}</button>
                </div>
            `;

            const textEl = document.getElementById('pcArrivalStoryText');
            let idx = 0;
            const showNext = () => {
                if (idx < storyLines.length) {
                    const span = document.createElement('span');
                    span.style.cssText = 'animation:pcFadeIn 0.6s ease;display:inline;';
                    span.textContent = storyLines[idx];
                    textEl.appendChild(span);
                    idx++;
                    setTimeout(showNext, 300 + storyLines[idx - 1].length * 35);
                } else {
                    setTimeout(() => {
                        const g = document.getElementById('pcArrivalGreeting');
                        const b = document.getElementById('pcArrivalEnterBtn');
                        if (g) { g.style.display = 'block'; g.style.animation = 'pcFadeIn 0.5s ease'; }
                        if (b) b.style.display = 'block';
                    }, 500);
                }
            };
            showNext();

            document.getElementById('pcArrivalEnterBtn')?.addEventListener('click', () => {
                this.state.offlineArrivalShown = true;
                this.offlineClearTimer();
                this.state.offlineTimerStart = Date.now();
                this.state.offlineTimer = setInterval(() => this.offlineTimerTick(), 1000);
                this.renderOfflineExploreUI();
            });
        },

        offlineTimerTick() {
            if (this.state.offlineReturned) return;
            const elapsed = Math.floor((Date.now() - this.state.offlineTimerStart) / 1000);
            this.state.offlineTimeLeft = Math.max(0, this.state.offlineTimeTotal - elapsed);

            this.moveCharacterRandomly();
            this.checkCharWatching();

            // 连翻重置（15秒无操作）
            if (Date.now() - this.state.offlineLastActionTime > 15000) {
                this.state.offlineConsecutiveActions = 0;
            }

            this.updateOfflineHUD();

            if (this.state.offlineTimeLeft <= 120 && !this.state.offlineWarningShown['2min']) {
                this.state.offlineWarningShown['2min'] = true;
                this.showOfflineStatusPop(`⏰ ${this.state.currentChar.name}看了一眼时间...做客快结束了`);
            }
            if (this.state.offlineTimeLeft <= 30 && !this.state.offlineWarningShown['30s']) {
                this.state.offlineWarningShown['30s'] = true;
                this.showOfflineStatusPop(`🚪 "${this.state.currentChar.name}说：时间不早了..."`);
            }
            if (this.state.offlineTimeLeft <= 0) {
                this.state.offlineReturned = true;
                this.offlineClearTimer();
                this.offlineShowResult('timeup');
            }
        },

        offlineClearTimer() {
            if (this.state.offlineTimer) { clearInterval(this.state.offlineTimer); this.state.offlineTimer = null; }
        },

        checkCharWatching() {
            const inSameRoom = this.state.offlineCharLocation === this.state.offlineRoom;
            if (inSameRoom && !this.state.offlineCharWatching && !this.state.offlineSafeWindow) {
                if (Math.random() < 0.025) {
                    this.state.offlineCharWatching = true;
                    this.showOfflineStatusPop(`👁️ ${this.state.currentChar.name}正看着你！`);
                    this.updateOfflineHUD();
                    if (this.state.offlineWatchTimer) clearTimeout(this.state.offlineWatchTimer);
                    this.state.offlineWatchTimer = setTimeout(() => {
                        this.state.offlineCharWatching = false;
                        if (!this.state.offlineReturned) {
                            this.showOfflineStatusPop(`${this.state.currentChar.name}移开了视线`);
                            this.updateOfflineHUD();
                        }
                    }, 8000);
                }
            }
        },

        moveCharacterRandomly() {
            if (!this.state._lastCharMove) this.state._lastCharMove = Date.now();
            if ((Date.now() - this.state._lastCharMove) / 1000 < 20 + Math.random() * 25) return;
            this.state._lastCharMove = Date.now();
            const rooms = this.state.offlineHome?.rooms || [];
            if (rooms.length <= 1) return;

            const oldRoom = this.state.offlineCharLocation;
            let newRoom = Math.floor(Math.random() * rooms.length);
            if (newRoom === oldRoom) newRoom = (newRoom + 1) % rooms.length;

            this.state.offlineCharLocation = newRoom;
            this.state.offlineCharActivity = rooms[newRoom]?.charActivity || '待着';

            // 角色走进玩家所在房间
            if (newRoom === this.state.offlineRoom && oldRoom !== newRoom) {
                this.state.offlineCharWatching = false;
                this.state.offlineSafeWindow = false;
                this.showOfflineStatusPop(`${this.state.currentChar.name} ${rooms[newRoom]?.emoji || ''} 走进了${rooms[newRoom]?.name}...`);
                if (this.state.offlineEventCooldown <= 0 && Math.random() < 0.45) {
                    setTimeout(() => this.tryTriggerEvent(), 1500);
                }
            }

            // 角色离开玩家房间 → 安全窗口
            if (oldRoom === this.state.offlineRoom && newRoom !== oldRoom) {
                this.state.offlineCharWatching = false;
                if (Math.random() < 0.4) {
                    this.state.offlineSafeWindow = true;
                    const activity = rooms[newRoom]?.charActivity || '做事';
                    this.showOfflineStatusPop(`✅ ${this.state.currentChar.name}去${activity}了——趁现在！`);
                    if (this.state.offlineSafeTimer) clearTimeout(this.state.offlineSafeTimer);
                    this.state.offlineSafeTimer = setTimeout(() => {
                        this.state.offlineSafeWindow = false;
                        if (!this.state.offlineReturned) this.showOfflineStatusPop(`安全窗口结束了`);
                        this.updateOfflineHUD();
                    }, 18000 + Math.random() * 12000);
                } else {
                    this.showOfflineStatusPop(`${this.state.currentChar.name}走开了`);
                }
            }
            this.renderOfflineRoomNav();
            this.updateOfflineHUD();
        },

        tryTriggerEvent() {
            if (this.state.offlineReturned) return;
            if (this.state.offlineEventCooldown > 0) return;
            if (this.state.offlineEventQueue.length === 0) return;
            const event = this.state.offlineEventQueue.shift();
            this.state.offlineEventCooldown = 3;
            this.showCharacterEvent(event);
        },

        checkTrustThreshold() {
            const trust = this.state.offlineTrust;
            const thresholds = this.state.offlineTrustThresholds;
            const events = this.state.offlineHome?.trustThresholdEvents || {};

            for (const level of [70, 50, 30]) {
                if (trust <= level && !thresholds[level] && events[String(level)]) {
                    thresholds[level] = true;
                    setTimeout(() => this.showCharacterEvent(events[String(level)]), 600);
                    return;
                }
            }
        },

        showCharacterEvent(event) {
            const overlay = document.getElementById('pcOfflineInteractOverlay');
            const content = document.getElementById('pcOfflineInteractContent');
            if (!overlay || !content || !event) return;

            const char = this.state.currentChar;
                       const hasImg = !!char.resolvedAvatar;
            const avatarHtml = hasImg ? `<img src="${char.resolvedAvatar}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;">` : `<div style="width:36px;height:36px;border-radius:50%;background:#667eea;color:#fff;display:flex;align-items:center;justify-content:center;font-size:16px;">${char.name.charAt(0)}</div>`;


            content.innerHTML = `
                <div style="margin-bottom:20px;"><div style="font-size:14px;line-height:1.9;color:#333;text-align:justify;padding:4px 0;">${this.escapeHtml(event.scene || '角色走了过来。')}</div></div>
                <div style="font-size:12px;color:#999;margin-bottom:10px;text-align:center;">— 你的选择 —</div>
                <div style="display:flex;flex-direction:column;gap:10px;">
                    ${(event.options || []).map((opt, i) => {
                        const delta = opt.trustDelta || 0;
                        return `<button class="pc-event-opt-btn" data-optidx="${i}" style="width:100%;padding:14px 16px;border:1px solid ${delta >= 0 ? '#C8E6C9' : '#FFCDD2'};border-radius:12px;background:${delta >= 0 ? '#F1F8E9' : '#FFF3E0'};cursor:pointer;text-align:left;font-size:14px;display:flex;align-items:center;justify-content:space-between;"><span>${this.escapeHtml(opt.text || '...')}</span><span style="font-size:11px;font-weight:600;color:${delta >= 0 ? '#2E7D32' : '#C62828'};">信任${delta >= 0 ? '+' : ''}${delta}</span></button>`;
                    }).join('')}
                </div>
            `;

            content.querySelectorAll('.pc-event-opt-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const opt = (event.options || [])[parseInt(btn.dataset.optidx)]; if (!opt) return;
                    this.state.offlineTrust = Math.max(0, Math.min(this.state.offlineMaxTrust, this.state.offlineTrust + (opt.trustDelta || 0)));
                    content.innerHTML = `<div style="padding:10px 0;"><div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:20px;">${avatarHtml}<div style="flex:1;background:#f5f5f5;border-radius:0 14px 14px 14px;padding:12px 16px;"><div style="font-size:12px;font-weight:600;color:#667eea;margin-bottom:4px;">${this.escapeHtml(char.name)}</div><div style="font-size:14px;line-height:1.7;color:#333;">${this.escapeHtml(opt.response || '...')}</div></div></div><div style="text-align:center;margin-bottom:10px;"><span style="font-size:13px;font-weight:600;color:${(opt.trustDelta||0)>=0?'#34C759':'#FF3B30'};">信任度 ${(opt.trustDelta||0)>=0?'+':''}${opt.trustDelta||0} → 当前 ${this.state.offlineTrust}%</span></div><button class="pc-event-cont" style="width:100%;padding:12px;border:none;border-radius:12px;background:#f0f0f0;font-size:14px;cursor:pointer;">继续</button></div>`;
                    this.updateOfflineHUD();
                    content.querySelector('.pc-event-cont')?.addEventListener('click', () => {
                        this.closeInteractMenu();
                        if (this.state.offlineTrust <= 0) setTimeout(() => this.offlineShowResult('kicked'), 500);
                    });
                });
            });
            overlay.style.display = 'block';
        },

        renderOfflineExploreUI() {
            const container = document.getElementById('pcOfflineContent');
            const char = this.state.currentChar;
            const homeData = this.state.offlineHome;
            const ability = this.state.offlineAbilities;
            if (!container || !homeData || !char) return;
            const cn = this.escapeHtml(char.name);

            container.innerHTML = `
                <div id="pcOfflineHUD" style="position:sticky;top:0;z-index:10;background:rgba(255,255,255,0.95);padding:10px 14px;border-bottom:1px solid #eee;backdrop-filter:blur(10px);">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <span style="font-size:13px;font-weight:600;">${ability.emoji} ${this.escapeHtml(this.state.offlineIdentity)}</span>
                        <div id="pcOfflineTimerDisplay" style="font-size:16px;font-weight:700;font-family:monospace;color:#8E8E93;">--:--</div>
                        <div style="display:flex;gap:6px;">
                            <button id="pcOfflineClueBtn" style="background:none;border:1px solid #ddd;border-radius:6px;color:#333;padding:3px 8px;font-size:11px;cursor:pointer;">🔍 <span id="pcOfflineClueCount">0</span></button>
                            <button id="pcOfflineLeaveBtn" style="background:#FF3B30;border:none;border-radius:6px;color:#fff;padding:3px 8px;font-size:11px;cursor:pointer;">🚪 告辞</button>
                        </div>
                    </div>
                    <div style="display:flex;gap:10px;align-items:center;margin-bottom:6px;">
                        <div style="flex:1;"><div style="display:flex;justify-content:space-between;margin-bottom:2px;font-size:11px;"><span>💛 信任</span><span id="pcOfflineTrustVal">100%</span></div><div style="height:5px;background:#f0f0f0;border-radius:3px;overflow:hidden;"><div id="pcOfflineTrustFill" style="height:100%;background:linear-gradient(90deg,#FF3B30,#FF9500,#34C759);width:100%;transition:width .5s;border-radius:3px;"></div></div></div>
                        <div style="flex:1;"><div style="display:flex;justify-content:space-between;margin-bottom:2px;font-size:11px;"><span>${ability.emoji} ${ability.energyName}</span><span id="pcOfflineEnergyVal">${ability.maxEnergy}</span></div><div style="height:5px;background:#f0f0f0;border-radius:3px;overflow:hidden;"><div id="pcOfflineEnergyFill" style="height:100%;background:#667eea;width:100%;transition:width .5s;border-radius:3px;"></div></div></div>
                    </div>
                    <div id="pcOfflineCharStatus" style="font-size:11px;color:#8E8E93;text-align:center;padding:2px 0;">📍 ${cn} 正在...</div>
                    <div id="pcOfflineWatchBanner" style="display:none;background:#FF3B30;color:#fff;text-align:center;padding:4px 8px;border-radius:6px;margin-top:6px;font-size:12px;font-weight:600;animation:pcBlink 1s infinite;">👁️ 角色正在看着你！行动代价×3</div>
                    <div id="pcOfflineSafeBanner" style="display:none;background:#34C759;color:#fff;text-align:center;padding:4px 8px;border-radius:6px;margin-top:6px;font-size:12px;font-weight:600;">✅ 安全窗口——行动不扣信任！</div>
                </div>
                <div id="pcOfflineStatusArea" style="position:relative;"></div>
                <div style="padding:14px;"><div style="font-size:12px;color:#8E8E93;margin-bottom:4px;">${this.escapeHtml(homeData.homeType||'')}</div><div style="font-size:13px;color:#555;line-height:1.6;margin-bottom:14px;">${this.escapeHtml(homeData.homeDesc||'')}</div></div>
                <div id="pcOfflineRoomNav" style="padding:0 14px;display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;margin-bottom:14px;"></div>
                <div id="pcOfflineRoomContent" style="padding:0 14px calc(80px + env(safe-area-inset-bottom, 20px));"></div>
                <div id="pcOfflineClueBoardOverlay" style="display:none;position:fixed;top:0;left:0;right:0;bottom:0;z-index:200;background:rgba(0,0,0,0.7);backdrop-filter:blur(5px);"><div style="margin:40px 16px;background:#fff;border-radius:16px;max-height:calc(100vh - 80px);overflow-y:auto;padding:20px;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;"><div style="font-size:18px;font-weight:700;">🔍 线索</div><button id="pcOfflineClueBoardClose" style="background:none;border:none;font-size:20px;cursor:pointer;">✕</button></div><div id="pcOfflineClueBoardContent"></div></div></div>
                <div id="pcOfflineInteractOverlay" style="display:none;position:fixed;bottom:0;left:0;right:0;z-index:150;background:rgba(0,0,0,0.5);backdrop-filter:blur(3px);top:0;"><div id="pcOfflineInteractSheet" style="position:absolute;bottom:0;left:0;right:0;background:#fff;border-radius:20px 20px 0 0;padding:20px 16px calc(34px + env(safe-area-inset-bottom, 20px));max-height: 70vh;overflow-y:auto;"><div id="pcOfflineInteractContent"></div></div></div>
            `;

            document.getElementById('pcOfflineClueBtn')?.addEventListener('click', () => this.openClueBoard());
            document.getElementById('pcOfflineClueBoardClose')?.addEventListener('click', () => this.closeClueBoard());
            document.getElementById('pcOfflineLeaveBtn')?.addEventListener('click', () => { this.offlineClearTimer(); this.offlineShowResult('leave'); });
            document.getElementById('pcOfflineInteractOverlay')?.addEventListener('click', (e) => { if (e.target.id === 'pcOfflineInteractOverlay') this.closeInteractMenu(); });

            this.renderOfflineRoomNav();
            this.renderOfflineRoom(this.state.offlineRoom);   // ← 新增这一行
            this.updateOfflineHUD();
        },

        renderOfflineRoomNav() {
            const nav = document.getElementById('pcOfflineRoomNav');
            const rooms = this.state.offlineHome?.rooms || [];
            const charLoc = this.state.offlineCharLocation;
            const cn = this.state.currentChar?.name || '';
            if (!nav) return;
            nav.innerHTML = rooms.map((r, i) => {
                const active = i === this.state.offlineRoom;
                const charHere = i === charLoc;
                return `<button class="pc-offline-room-tab" data-ridx="${i}" style="white-space:nowrap;padding:8px 14px;border:none;border-radius:10px;font-size:13px;cursor:pointer;transition:all .2s;position:relative;background:${active?'#667eea':'#f0f0f0'};color:${active?'#fff':'#333'};${charHere?'box-shadow:0 0 0 2px #FF9500;':''}${r.isPrivate?'font-style:italic;':''}">${r.emoji||'🚪'} ${r.name}${r.isPrivate?' 🔒':''}${charHere?`<span style="position:absolute;top:-4px;right:-4px;font-size:10px;background:#FF9500;color:#fff;border-radius:50%;width:16px;height:16px;display:flex;align-items:center;justify-content:center;">👤</span>`:''}</button>`;
            }).join('');
            nav.querySelectorAll('.pc-offline-room-tab').forEach(btn => {
                btn.addEventListener('click', () => {
                    const ridx = parseInt(btn.dataset.ridx);
                    const room = rooms[ridx];
                    // 私密房间警告
                    if (room?.isPrivate && ridx !== this.state.offlineRoom) {
                        const charInRoom = this.state.offlineCharLocation === ridx;
                        if (charInRoom) {
                            this.state.offlineTrust = Math.max(0, this.state.offlineTrust - 8);
                            this.showOfflineStatusPop(`⚠️ 你进入了${room.name}——${this.state.currentChar.name}注意到了！(-8信任)`);
                        } else {
                            this.showOfflineStatusPop(`⚠️ 这是私密区域——翻找代价更高`);
                        }
                        this.updateOfflineHUD();
                    }
                    this.state.offlineRoom = ridx;
                    this.state.offlineConsecutiveActions = 0; // 换房间重置连翻
                    this.renderOfflineRoomNav();
                    this.renderOfflineRoom(ridx);
                    if (this.state.offlineTrust <= 0) setTimeout(() => this.offlineShowResult('kicked'), 500);
                });
            });
        },

        renderOfflineRoom(roomIdx) {
            const content = document.getElementById('pcOfflineRoomContent');
            const homeData = this.state.offlineHome;
            if (!content || !homeData) return;
            const room = homeData.rooms[roomIdx]; if (!room) return;
            const charHere = this.state.offlineCharLocation === roomIdx;
            const cn = this.state.currentChar?.name || '';

            content.innerHTML = `
                <div style="margin-bottom:16px;">
                    <div style="font-size:17px;font-weight:700;margin-bottom:6px;">${room.emoji||'🚪'} ${this.escapeHtml(room.name)}${room.isPrivate?' <span style="font-size:12px;color:#FF9500;">🔒私密</span>':''}</div>
                    <div style="font-size:14px;color:#444;line-height:1.8;margin-bottom:6px;">${this.escapeHtml(room.description||'')}</div>
                    ${room.ambience?`<div style="font-size:11px;color:#999;font-style:italic;">🌫️ ${this.escapeHtml(room.ambience)}</div>`:''}
                    ${charHere?`<div style="background:#FFF8E1;border:1px solid #FFE082;border-radius:10px;padding:10px 14px;margin-top:10px;font-size:13px;"><b>👤 ${this.escapeHtml(cn)}</b> 正在这里${this.escapeHtml(room.charActivity?'——'+room.charActivity:'')}<div style="font-size:11px;color:#F57F17;margin-top:4px;">⚠️ 行动更可疑${this.state.offlineCharWatching?' · 👁️ 正在看着你！！':''}</div></div>`:''}
                </div>
                <div style="display:flex;flex-direction:column;gap:10px;">
                    ${(room.items||[]).map((item, iIdx) => {
                        const canAccess = this.canIdentityAccess(item.height||'medium');
                        const hasI = this.hasAnyInteraction(roomIdx, iIdx);
                        const secFound = this.hasFoundSecret(roomIdx, iIdx, item);
                        const susp = item.suspicion||0;
                        const suspIcons = ['🟢','🟡','🟠','🔴'];
                        return `<div class="pc-offline-item-card" data-ridx="${roomIdx}" data-iidx="${iIdx}" style="background:#fff;border-radius:14px;padding:14px;border:2px solid ${secFound?'#FF9500':hasI?'#34C759':'#eee'};cursor:${canAccess?'pointer':'not-allowed'};opacity:${canAccess?'1':'0.5'};transition:all .2s;">
                            <div style="display:flex;align-items:center;gap:10px;">
                                <div style="font-size:24px;">${item.emoji||'📦'}</div>
                                <div style="flex:1;"><div style="font-size:14px;font-weight:600;">${this.escapeHtml(item.name)}</div><div style="font-size:12px;color:#8E8E93;margin-top:2px;">${this.escapeHtml(item.description||'')}</div></div>
                                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px;">
                                    <span style="font-size:10px;background:#f0f0f0;border-radius:4px;padding:1px 6px;color:#666;">${this.getHeightLabel(item.height)}</span>
                                    <span style="font-size:10px;">${suspIcons[susp]} ${['普通','有点可疑','可疑','非常可疑'][susp]}</span>
                                    ${!canAccess?'<span style="font-size:10px;color:#FF3B30;">🚫 无法触及</span>':''}
                                    ${hasI?'<span style="font-size:10px;color:#34C759;">✓ 已查看</span>':''}
                                    ${secFound?'<span style="font-size:10px;color:#FF9500;">⭐ 有发现</span>':''}
                                </div>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            `;
            content.querySelectorAll('.pc-offline-item-card').forEach(card => {
                card.addEventListener('click', () => {
                    const r = parseInt(card.dataset.ridx), ii = parseInt(card.dataset.iidx);
                    const item = homeData.rooms[r]?.items?.[ii]; if (!item) return;
                    if (!this.canIdentityAccess(item.height||'medium')) { this.toast(`${this.state.offlineAbilities.emoji} 无法触及`); return; }
                    this.openInteractMenu(r, ii, item);
                });
            });
        },

        openInteractMenu(roomIdx, itemIdx, item) {
            const overlay = document.getElementById('pcOfflineInteractOverlay');
            const content = document.getElementById('pcOfflineInteractContent');
            if (!overlay || !content) return;
            const ability = this.state.offlineAbilities;
            const interactions = item.interactions || {};
            const charHere = this.state.offlineCharLocation === roomIdx;
            const watching = this.state.offlineCharWatching;
            const safe = this.state.offlineSafeWindow && !charHere;
            const roomPrivate = this.state.offlineHome?.rooms?.[roomIdx]?.isPrivate;

            const actions = Object.entries(ACTION_TYPES).filter(([key, actCfg]) => {
                if (key === 'look') return true;
                const val = interactions[key];
                if (val === undefined || val === null || val === 'null' || val === '') return false;
                if (actCfg.requires.length > 0 && !actCfg.requires.every(r => ability.abilities.includes(r))) return false;
                return true;
            });

            const stateKey = (key) => `${roomIdx}_${itemIdx}_${key}`;
            const isSecret = (key) => (item.secretInteractions || []).includes(key);
            const baseSusp = item.suspicion || 0;
            const consec = this.state.offlineConsecutiveActions;

            content.innerHTML = `
                <div style="text-align:center;margin-bottom:16px;">
                    <div style="font-size:28px;margin-bottom:6px;">${item.emoji||'📦'}</div>
                    <div style="font-size:17px;font-weight:700;">${this.escapeHtml(item.name)}</div>
                    <div style="font-size:12px;color:#8E8E93;margin-top:4px;">${this.escapeHtml(item.description||'')}</div>
                    ${watching ? '<div style="font-size:12px;color:#FF3B30;margin-top:6px;font-weight:700;animation:pcBlink 1s infinite;">👁️ 角色正在看着你——代价×3！</div>' : ''}
                    ${charHere && !watching ? '<div style="font-size:11px;color:#FF9500;margin-top:6px;">⚠️ 角色就在这个房间</div>' : ''}
                    ${safe ? '<div style="font-size:11px;color:#34C759;margin-top:6px;">✅ 安全窗口——不扣信任</div>' : ''}
                    ${consec >= 3 ? `<div style="font-size:11px;color:#FF3B30;margin-top:6px;">🔥 连续翻查第${consec}次——代价递增！</div>` : ''}
                    ${roomPrivate ? '<div style="font-size:11px;color:#FF9500;margin-top:4px;">🔒 私密房间——代价×1.5</div>' : ''}
                </div>
                ${ability.abilities.includes('smell') && item.scent && item.scent !== '普通' ? `<div style="background:#FFF3E0;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13px;"><b>👃 嗅觉：</b>${this.escapeHtml(item.scent)}</div>` : ''}
                ${ability.abilities.includes('memory_read') && item.memoryImprint ? `<div style="background:#F3E5F5;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13px;"><b>🔮 记忆残影：</b><i>${this.escapeHtml(item.memoryImprint)}</i></div>` : ''}
                <div style="font-size:13px;color:#666;margin-bottom:10px;">选择交互：</div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                    ${actions.map(([key, actCfg]) => {
                        const done = this.state.offlineItemStates[stateKey(key)];
                        const secret = isSecret(key);
                        let rawCost = Math.round(actCfg.traceCost * ability.traceMult * (baseSusp + 1) * 0.5);
                        if (charHere) rawCost *= 2;
                        if (watching) rawCost *= 3;
                        if (roomPrivate) rawCost = Math.round(rawCost * 1.5);
                        const consecMult = 1 + Math.max(0, consec - 2) * 0.4;
                        const finalCost = safe ? 0 : Math.round(rawCost * consecMult);
                        return `<button class="pc-offline-act-btn" data-actkey="${key}" style="display:flex;align-items:center;gap:10px;width:100%;padding:12px 14px;border:1px solid ${done?'#34C759':'#eee'};border-radius:12px;background:${done?'#f0fdf4':'#fafafa'};cursor:${done?'default':'pointer'};text-align:left;font-size:14px;opacity:${done?'0.7':'1'};"><span style="font-size:20px;">${actCfg.emoji}</span><div style="flex:1;"><div style="font-weight:600;">${actCfg.label}</div>${done?`<div style="font-size:11px;color:#34C759;">✓ 已完成</div>`:`<div style="font-size:11px;color:#999;">${finalCost > 0?`信任-${finalCost}`:'不可疑'} · ${ability.energyName}-${ability.actionCost}</div>`}</div>${done && secret?'<span style="font-size:12px;color:#FF9500;">⭐</span>':''}</button>`;
                    }).join('')}
                </div>
                <button id="pcOfflineInteractClose" style="width:100%;margin-top:16px;padding:12px;border:none;border-radius:12px;background:#f0f0f0;font-size:14px;cursor:pointer;">返回</button>
            `;

            content.querySelectorAll('.pc-offline-act-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const actKey = btn.dataset.actkey;
                    if (this.state.offlineItemStates[stateKey(actKey)]) return;
                    this.executeOfflineAction(roomIdx, itemIdx, item, actKey);
                });
            });
            document.getElementById('pcOfflineInteractClose')?.addEventListener('click', () => this.closeInteractMenu());
            overlay.style.display = 'block';
        },

        closeInteractMenu() { const o = document.getElementById('pcOfflineInteractOverlay'); if (o) o.style.display = 'none'; },

        executeOfflineAction(roomIdx, itemIdx, item, actionKey) {
            const ability = this.state.offlineAbilities;
            const actCfg = ACTION_TYPES[actionKey]; if (!actCfg) return;
            if (this.state.offlineEnergy < ability.actionCost) { this.toast(`${ability.energyName}不足！`); return; }

            this.state.offlineEnergy -= ability.actionCost;

            // 连翻计数
            const now = Date.now();
            if (now - this.state.offlineLastActionTime < 15000) {
                this.state.offlineConsecutiveActions++;
            } else {
                this.state.offlineConsecutiveActions = 1;
            }
            this.state.offlineLastActionTime = now;

            // 信任扣除计算
            const charHere = this.state.offlineCharLocation === roomIdx;
            const watching = this.state.offlineCharWatching;
            const safe = this.state.offlineSafeWindow && !charHere;
            const roomPrivate = this.state.offlineHome?.rooms?.[roomIdx]?.isPrivate;
            const baseSusp = item.suspicion || 0;

            let rawCost = Math.round(actCfg.traceCost * ability.traceMult * (baseSusp + 1) * 0.5);
            if (charHere) rawCost *= 2;
            if (watching) rawCost *= 3;
            if (roomPrivate) rawCost = Math.round(rawCost * 1.5);
            const consecMult = 1 + Math.max(0, this.state.offlineConsecutiveActions - 2) * 0.4;
            const trustCost = safe ? 0 : Math.round(rawCost * consecMult);

            if (trustCost > 0) {
                this.state.offlineTrust = Math.max(0, this.state.offlineTrust - trustCost);
                this.state.offlineTraces.push({ room: this.state.offlineHome.rooms[roomIdx]?.name || '?', item: item.name, action: actCfg.label, amount: trustCost, charWatching: watching });
            }

            this.state.offlineItemStates[`${roomIdx}_${itemIdx}_${actionKey}`] = true;
            this.state.offlineInteractionCount++;
            if (this.state.offlineEventCooldown > 0) this.state.offlineEventCooldown--;

            const interactions = item.interactions || {};
            const discoveryText = interactions[actionKey] || item.description || '没有发现什么特别的。';
            const isSecret = (item.secretInteractions || []).includes(actionKey);

            this.state.offlineActionLog.push({ room: this.state.offlineHome.rooms[roomIdx]?.name, item: item.name, action: actCfg.label, isSecret, time: new Date().toLocaleTimeString() });
            if (isSecret || discoveryText.length > 30) {
                this.state.offlineClues.push({ room: this.state.offlineHome.rooms[roomIdx]?.name || '?', item: item.name, action: actCfg.label, discovery: discoveryText, isSecret, emoji: item.emoji || '📦' });
            }

            this.updateOfflineHUD();
            this.showOfflineDiscovery(ability.flavorPrefix || '', discoveryText, isSecret);
            this.openInteractMenu(roomIdx, itemIdx, item);
            this.renderOfflineRoom(roomIdx);

            // 连翻警告
            if (this.state.offlineConsecutiveActions === 3) {
                this.showOfflineStatusPop('🔥 你翻得太频繁了...信任扣除递增！');
            }

            // 信任检查
            if (this.state.offlineTrust <= 0) {
                setTimeout(() => { this.closeInteractMenu(); this.offlineShowResult('kicked'); }, 800);
                return;
            }
            this.checkTrustThreshold();

            // 周期性事件
            if (this.state.offlineInteractionCount % 4 === 0 && this.state.offlineEventCooldown <= 0) {
                setTimeout(() => this.tryTriggerEvent(), 800);
            }
        },

        showOfflineDiscovery(flavor, text, isSecret) {
            const sheet = document.getElementById('pcOfflineInteractSheet'); if (!sheet) return;
            let ex = sheet.querySelector('.pc-offline-discovery-result'); if (ex) ex.remove();
            const div = document.createElement('div');
            div.className = 'pc-offline-discovery-result';
            div.style.cssText = `background:${isSecret?'linear-gradient(135deg,#FFF8E1,#FFE0B2)':'#f5f5f5'};border-radius:12px;padding:14px;margin-bottom:16px;border:${isSecret?'2px solid #FF9500':'1px solid #e0e0e0'};animation:pcFadeIn .3s ease;`;
            div.innerHTML = `${isSecret?'<div style="font-size:13px;font-weight:700;color:#FF9500;margin-bottom:6px;">🤫 发现了秘密！</div>':''}<div style="font-size:12px;color:#999;margin-bottom:6px;font-style:italic;">${this.escapeHtml(flavor)}</div><div style="font-size:14px;line-height:1.7;color:#333;">${this.escapeHtml(text)}</div>`;
            sheet.insertBefore(div, sheet.firstChild);
        },

        updateOfflineHUD() {
            const timerEl = document.getElementById('pcOfflineTimerDisplay');
            if (timerEl) { const l = this.state.offlineTimeLeft; timerEl.textContent = `${String(Math.floor(l/60)).padStart(2,'0')}:${String(l%60).padStart(2,'0')}`; timerEl.style.color = l <= 60 ? '#FF9500' : '#8E8E93'; }
            const tv = document.getElementById('pcOfflineTrustVal'), tf = document.getElementById('pcOfflineTrustFill');
            if (tv) tv.textContent = `${this.state.offlineTrust}%`;
            if (tf) tf.style.width = `${this.state.offlineTrust}%`;
            const ev = document.getElementById('pcOfflineEnergyVal'), ef = document.getElementById('pcOfflineEnergyFill');
            if (ev) ev.textContent = this.state.offlineEnergy;
            if (ef) ef.style.width = `${(this.state.offlineEnergy/this.state.offlineMaxEnergy*100).toFixed(0)}%`;
            const cc = document.getElementById('pcOfflineClueCount');
            if (cc) cc.textContent = this.state.offlineClues.length;
            const cs = document.getElementById('pcOfflineCharStatus');
            if (cs) {
                const rooms = this.state.offlineHome?.rooms || [];
                const cr = rooms[this.state.offlineCharLocation];
                const cn = this.state.currentChar?.name || '';
                if (cr) {
                    const same = this.state.offlineCharLocation === this.state.offlineRoom;
                    cs.innerHTML = `${cr.emoji||'📍'} <b>${this.escapeHtml(cn)}</b> 正在<b>${this.escapeHtml(cr.name)}</b>${this.state.offlineCharActivity?'——'+this.escapeHtml(this.state.offlineCharActivity):''}${same?' <span style="color:#FF9500;font-weight:600;">← 就在你身边</span>':''}`;
                }
            }
            const wb = document.getElementById('pcOfflineWatchBanner');
            if (wb) wb.style.display = this.state.offlineCharWatching ? 'block' : 'none';
            const sb = document.getElementById('pcOfflineSafeBanner');
            if (sb) sb.style.display = this.state.offlineSafeWindow && this.state.offlineCharLocation !== this.state.offlineRoom ? 'block' : 'none';
        },

        showOfflineStatusPop(text) {
            const area = document.getElementById('pcOfflineStatusArea'); if (!area) return;
            const pop = document.createElement('div');
            pop.style.cssText = 'background:rgba(0,0,0,0.8);color:#fff;padding:10px 16px;border-radius:10px;margin:8px 14px;font-size:13px;animation:pcFadeIn .3s ease;transition:opacity .5s;';
            pop.textContent = text; area.appendChild(pop);
            setTimeout(() => { pop.style.opacity = '0'; setTimeout(() => pop.remove(), 500); }, 4000);
        },

        canIdentityAccess(h) { const a = this.state.offlineAbilities; return a ? a.canReach.includes(h) : true; },
        getHeightLabel(h) { return ALL_REACH_OPTIONS[h] ? `${ALL_REACH_OPTIONS[h].emoji} ${ALL_REACH_OPTIONS[h].label}` : h || '中等'; },
        hasAnyInteraction(r, i) { return Object.keys(this.state.offlineItemStates).some(k => k.startsWith(`${r}_${i}_`)); },
        hasFoundSecret(r, i, item) { return (item.secretInteractions || []).some(key => this.state.offlineItemStates[`${r}_${i}_${key}`]); },

        openClueBoard() {
            const overlay = document.getElementById('pcOfflineClueBoardOverlay');
            const content = document.getElementById('pcOfflineClueBoardContent');
            if (!overlay || !content) return;
            const cs = this.getCharSettings(this.state.currentChar.id);
            const cache = cs.cache || {};
            const crossRefs = [];
            this.state.offlineClues.forEach(clue => {
                const ci = (clue.item||'').toLowerCase();
                if (cache.diary?.entries) cache.diary.entries.forEach(e => { if (this.fuzzyMatch(ci,(e.content||'').toLowerCase())) crossRefs.push({clue,source:'📖 日记',detail:`${e.date}: "${(e.content||'').substring(0,60)}..."`}); });
                if (cache.notes?.notes) cache.notes.notes.forEach(n => { if (this.fuzzyMatch(ci,((n.title||'')+(n.content||'')).toLowerCase())) crossRefs.push({clue,source:'📝 备忘录',detail:`「${n.title}」`}); });
                if (cache.qq?.chats) cache.qq.chats.forEach(ch => { if (this.fuzzyMatch(ci,(ch.messages||[]).map(m=>m.content||'').join(' ').toLowerCase())) crossRefs.push({clue,source:'💬 QQ',detail:`「${ch.name}」中提到了相关内容`}); });
                if (cache.browser?.history) cache.browser.history.forEach(h => { if (this.fuzzyMatch(ci,((h.title||'')+(h.pageContent||'')).toLowerCase())) crossRefs.push({clue,source:'🌐 浏览器',detail:h.title}); });
            });
            content.innerHTML = `
                ${this.state.offlineClues.length === 0 ? '<div style="text-align:center;color:#999;padding:40px;">还没有发现线索<br>趁角色不注意翻翻看吧！</div>' : `
                    <div style="margin-bottom:16px;">${this.state.offlineClues.map(c => `<div style="background:${c.isSecret?'#FFF8E1':'#f9f9f9'};border:1px solid ${c.isSecret?'#FFE082':'#eee'};border-radius:12px;padding:12px;margin-bottom:8px;"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;"><span style="font-size:18px;">${c.emoji}</span><div><div style="font-size:14px;font-weight:600;">${this.escapeHtml(c.item)}</div><div style="font-size:11px;color:#999;">${this.escapeHtml(c.room)} · ${this.escapeHtml(c.action)}</div></div>${c.isSecret?'<span style="color:#FF9500;">⭐</span>':''}</div><div style="font-size:13px;line-height:1.6;color:#444;">${this.escapeHtml(c.discovery)}</div></div>`).join('')}</div>
                    ${crossRefs.length > 0 ? `<div style="margin-top:20px;"><div style="font-size:15px;font-weight:700;margin-bottom:10px;">🔗 交叉关联</div>${crossRefs.map(r => `<div style="background:#EDE7F6;border-radius:10px;padding:10px 12px;margin-bottom:6px;border-left:3px solid #7C4DFF;"><div style="font-size:12px;font-weight:600;color:#7C4DFF;margin-bottom:4px;">${r.source} ↔ ${this.escapeHtml(r.clue.item)}</div><div style="font-size:12px;color:#555;">${this.escapeHtml(r.detail)}</div></div>`).join('')}</div>` : ''}
                `}
                <div style="margin-top:20px;"><div style="font-size:15px;font-weight:700;margin-bottom:10px;">📋 行动记录</div>${this.state.offlineActionLog.length===0?'<div style="color:#999;font-size:13px;">暂无</div>':this.state.offlineActionLog.map(l=>`<div style="font-size:12px;color:#666;padding:4px 0;border-bottom:1px solid #f0f0f0;"><span style="color:#999;">${l.time}</span> ${this.escapeHtml(l.room)}「${this.escapeHtml(l.item)}」→${this.escapeHtml(l.action)}${l.isSecret?' ⭐':''}</div>`).join('')}</div>`;
            overlay.style.display = 'block';
        },
        closeClueBoard() { const o = document.getElementById('pcOfflineClueBoardOverlay'); if (o) o.style.display = 'none'; },
        fuzzyMatch(n, h) { if (!n||!h) return false; return n.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g,' ').split(/\s+/).filter(w=>w.length>=2).some(k=>h.includes(k)); },

        offlineShowResult(type) {
            this.offlineClearTimer();
            if (this.state.offlineWatchTimer) clearTimeout(this.state.offlineWatchTimer);
            if (this.state.offlineSafeTimer) clearTimeout(this.state.offlineSafeTimer);
            this.state.offlineReturned = true;

            const container = document.getElementById('pcOfflineContent');
            const char = this.state.currentChar;
            const homeData = this.state.offlineHome;
            const ability = this.state.offlineAbilities;
            if (!container || !char || !homeData) return;

            const trust = this.state.offlineTrust;
            const clueCount = this.state.offlineClues.length;
            const secretCount = this.state.offlineClues.filter(c => c.isSecret).length;
            const endings = homeData.endings || {};

            let outcomeKey, gradeEmoji, gradeText, gradeColor;
            if (type === 'kicked') { outcomeKey = 'hostile'; gradeEmoji = '😱'; gradeText = '被发现了'; gradeColor = '#FF3B30'; }
            else if (trust >= 70) { outcomeKey = 'trusted'; gradeEmoji = '🥰'; gradeText = '愉快的做客'; gradeColor = '#34C759'; }
            else if (trust >= 40) { outcomeKey = 'neutral'; gradeEmoji = '😊'; gradeText = '平淡的告别'; gradeColor = '#007AFF'; }
            else if (trust >= 1) { outcomeKey = 'suspicious'; gradeEmoji = '🤨'; gradeText = '引起了怀疑'; gradeColor = '#FF9500'; }
            else { outcomeKey = 'hostile'; gradeEmoji = '😰'; gradeText = '关系破裂'; gradeColor = '#FF3B30'; }

            const dialogue = endings[outcomeKey] || '......';
            const hasImg = !!char.resolvedAvatar;
            const avatarHtml = hasImg ? `<img src="${char.resolvedAvatar}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;">` : `<div style="width:48px;height:48px;border-radius:50%;background:#667eea;color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;">${char.name.charAt(0)}</div>`;


            container.innerHTML = `
                <div style="padding:20px;text-align:center;">
                    <div style="font-size:60px;margin:20px 0;">${gradeEmoji}</div>
                    <div style="font-size:24px;font-weight:800;color:${gradeColor};margin-bottom:4px;">${gradeText}</div>
                    <div style="font-size:13px;color:#8E8E93;margin-bottom:24px;">${type==='kicked'?'你的行为被角色发现了...':type==='leave'?'你主动告辞离开了':'做客时间结束了'}</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:24px;">
                        <div style="background:#f5f5f5;border-radius:12px;padding:12px;"><div style="font-size:20px;font-weight:700;color:${trust>=50?'#34C759':'#FF3B30'};">${trust}%</div><div style="font-size:11px;color:#999;">信任度</div></div>
                        <div style="background:#f5f5f5;border-radius:12px;padding:12px;"><div style="font-size:20px;font-weight:700;">${clueCount}</div><div style="font-size:11px;color:#999;">线索</div></div>
                        <div style="background:#f5f5f5;border-radius:12px;padding:12px;"><div style="font-size:20px;font-weight:700;color:#FF9500;">${secretCount}</div><div style="font-size:11px;color:#999;">秘密</div></div>
                    </div>
                    <div style="background:${outcomeKey==='hostile'?'#FFF0F0':outcomeKey==='suspicious'?'#FFF8E1':'#F0FFF0'};border-radius:16px;padding:18px;text-align:left;margin-bottom:20px;border:1px solid ${outcomeKey==='hostile'?'#FFCDD2':outcomeKey==='suspicious'?'#FFE082':'#C8E6C9'};">
                    <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">

                            ${avatarHtml}
                            <div>
                                <div style="font-size:15px;font-weight:700;">${this.escapeHtml(char.name)}</div>
                                <div style="font-size:12px;color:#8E8E93;">${outcomeKey==='trusted'?'心情很好':outcomeKey==='neutral'?'若有所思':outcomeKey==='suspicious'?'有些疑虑':'情绪激动'}</div>
                            </div>
                        </div>
                        <div style="font-size:14px;line-height:1.9;color:#333;">${this.escapeHtml(dialogue)}</div>
                    </div>
                    ${this.state.offlineTraces.length > 0 ? `
                        <div style="text-align:left;margin-bottom:20px;">
                            <div style="font-size:13px;font-weight:600;margin-bottom:8px;">📝 可疑行为记录</div>
                            ${this.state.offlineTraces.slice(0, 10).map(t => `
                                <div style="font-size:12px;color:#888;padding:3px 0;">
                                    · ${this.escapeHtml(t.room)}「${this.escapeHtml(t.item)}」${this.escapeHtml(t.action)}
                                    <span style="color:#FF3B30;">(-${t.amount})</span>
                                    ${t.charWatching ? ' <span style="color:#FF3B30;">👁️ 被注视</span>' : ''}
                                </div>`).join('')}
                        </div>
                    ` : ''}
                    <div style="display:flex;gap:10px;">
                        ${clueCount > 0 ? `<button onclick="PhoneCheck.openClueBoard()" style="flex:1;padding:12px;border:none;border-radius:12px;background:#667eea;color:#fff;font-size:14px;cursor:pointer;">🔍 查看线索</button>` : ''}
                        <button onclick="PhoneCheck.initOffline()" style="flex:1;padding:12px;border:none;border-radius:12px;background:#f0f0f0;color:#333;font-size:14px;cursor:pointer;">🔄 再来一次</button>
                    </div>
                </div>
            `;

            if (outcomeKey === 'hostile') {
                this.addDetection(25);
                const ccs = this.getCharSettings(char.id);
                if (Math.random() < 0.6) {
                    ccs.passwordGenerated = false;
                    setTimeout(() => { this.generateCharPassword(char); this.toast(`${char.name}更换了锁屏密码！`); }, 2000);
                }
            } else if (outcomeKey === 'suspicious') {
                this.addDetection(10);
            }
                        // 线下结束后角色在QQ上发消息（可疑或敌对时）
            if (outcomeKey === 'hostile' || outcomeKey === 'suspicious') {
                this.sendPostOfflineQQMessages(outcomeKey);
            }

        },
        async sendPostOfflineQQMessages(outcomeKey) {
            const char = this.state.currentChar;
            if (!char) return;
            const cs = this.getCharSettings(char.id);

            const clues = this.state.offlineClues || [];
            const secrets = clues.filter(c => c.isSecret);
            const identity = this.state.offlineIdentity;
            const identityKey = this.state.offlineIdentityKey;
            const isHuman = identityKey === 'human';
            const trust = this.state.offlineTrust;

            const cluesSummary = clues.map(c => `${c.room}的${c.item}`).join('、');
            const secretsSummary = secrets.map(c => `${c.item}：${(c.discovery || '').substring(0, 40)}`).join('；');
            const roomsVisited = [...new Set(this.state.offlineActionLog.map(l => l.room))].join('、');
            const cachedContext = this.buildCachedContext(char.id, 'qq');

            const now = new Date();
            const baseTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

            try {
                const prompt = [
                    {
                        role: 'system',
                        content: `你是"${char.name}"。人设：${char.persona || '一个普通人'}。
${cachedContext}

刚才发生的事：
${isHuman
    ? '你邀请了一个人来家里做客。做客期间你发现对方趁你不注意偷偷翻看了你的私人物品。'
    : `一只${identity}来到了你家。你发现它的行为非常异常——它似乎在有目的地翻找你的东西完全不像普通的${identity}。`}

具体情况：
- 结果：${outcomeKey === 'hostile' ? '你确定对方在偷翻你的东西——你亲眼看到了或找到了明确证据' : '你不太确定但总觉得哪里不对劲有些东西好像被动过了'}
- 最终信任度：${trust}%
- 被翻过的区域：${roomsVisited || '不确定'}
- 被动过的物品：${cluesSummary || '不确定'}
${secretsSummary ? `- 你的秘密可能被发现了：${secretsSummary}` : ''}

现在你要在QQ上发消息：
${isHuman
    ? '给来做客的那个人发消息——质问/询问/试探这件事。你们之间有社交关系所以你会根据你的性格选择方式。'
    : '给你信任的好友发消息倾诉这件事。你会告诉TA发生了什么以及你的感受你的朋友也会回复安慰或附和你。'}

要求：
1. 生成6-10条消息像真人发QQ一样——有断句有犹豫有情绪递进有打字删掉重发的感觉
2. 消息时间要自然：有的连发（同一分钟内爆发式发好几条）有的隔了2-5分钟（在纠结要不要说）
3. 穿插1-2条语音消息（附转文字内容和语气描述——语气必须反映当时的真实情绪如声音发抖/咬牙切齿/故作平静等）
4. 可以有1条表情包（符合角色日常用的风格）
5. ${outcomeKey === 'hostile'
    ? '情绪强烈但完全贴合你的性格——可能是愤怒质问/崩溃大哭/冷暴力只发几个字/委屈发长段/恐惧对方发现了秘密等选最符合人设的方式'
    : '试探性的带着隐隐不安——可能旁敲侧击问/假装随口提起/欲言又止删了重打/故作轻松但藏着不安'}
6. 如果你的秘密被发现了那种焦虑和恐惧要在消息中明显体现
7. 对方（${isHuman ? '做客的那个人' : '你的好友'}）会回复2-3条消息穿插在你的消息之间形成真实对话
8. 对方回复的风格也要自然——不是每条都认真回可能有敷衍的"嗯"/语气词/"？"等

严格JSON格式：
{
  "chatName": "${isHuman ? '你怎么称呼做客的人（根据你们关系可以是昵称/姓名/宝贝等）' : '你好友的名字（根据你的社交圈起个合理的名字）'}",
  "chatEmoji": "对话头像emoji",
  "chatBg": "css颜色",
  "messages": [
    {
      "sender": "发送者名字（你的消息填${char.name}对方的消息填对方名字）",
      "content": "消息文字（语音填转文字内容表情包填空字符串）",
      "time": "HH:MM",
      "isCharacter": true如果是${char.name}发的false如果是对方回复的,
      "msgType": "text或voice或sticker",
      "voiceDuration": 语音秒数或null,
      "voiceMood": "语气和情绪的详细描述如声音在抖但在忍着不哭或null",
      "stickerDesc": "表情包画面描述或null",
      "readStatus": "null如果是${char.name}发的/已读或未读如果是对方发的"
    }
  ]
}`
                    },
                    { role: 'user', content: `生成${char.name}${outcomeKey === 'hostile' ? '发现隐私被翻后' : '感到不对劲后'}发的QQ消息` }
                ];

                const response = await this.callAPI(prompt);
                const data = this.parseJSON(response);

                const newChat = {
                    type: 'private',
                    name: data.chatName || (isHuman ? '那个人' : '好友'),
                    avatar_emoji: data.chatEmoji || '💬',
                    avatar_bg: data.chatBg || '#FF9500',
                    lastMessage: '',
                    lastTime: baseTime,
                    unread: 0,
                    isPostOffline: true,
                    messages: data.messages || []
                };

                newChat.messages.forEach(msg => {
                    if (msg.isCharacter === undefined) msg.isCharacter = true;
                    if (!msg.msgType) msg.msgType = 'text';
                    if (!msg.sender) msg.sender = msg.isCharacter ? char.name : newChat.name;
                    if (msg.readStatus === 'null' || msg.readStatus === undefined) msg.readStatus = null;
                });

                const otherMsgs = newChat.messages.filter(m => !m.isCharacter);
                newChat.unread = otherMsgs.length;

                if (newChat.messages.length > 0) {
                    const last = newChat.messages[newChat.messages.length - 1];
                    newChat.lastMessage = last.msgType === 'voice' ? '[语音消息]' : last.msgType === 'sticker' ? '[表情包]' : (last.content || '').substring(0, 20);
                    newChat.lastTime = last.time || baseTime;
                }

                if (!cs.cache.qq) cs.cache.qq = { chats: [] };
                if (!cs.cache.qq.chats) cs.cache.qq.chats = [];
                cs.cache.qq.chats.unshift(newChat);
                this.saveState();

                setTimeout(() => this.toast(`💬 ${char.name}在QQ上发了新消息...`), 1500);
                if (outcomeKey === 'hostile' && secrets.length > 0) {
                    setTimeout(() => this.toast(`😰 TA好像知道你发现了什么...`), 4000);
                }

            } catch (e) {
                console.error('[PhoneCheck] Post-offline QQ error:', e);
                if (!cs.cache.qq) cs.cache.qq = { chats: [] };
                if (!cs.cache.qq.chats) cs.cache.qq.chats = [];
                const fallbackMsg = outcomeKey === 'hostile' ? '你今天是不是动我东西了？' : '总觉得哪里怪怪的...';
                cs.cache.qq.chats.unshift({
                    type: 'private',
                    name: isHuman ? '你' : '好友',
                    avatar_emoji: '💬',
                    avatar_bg: '#FF9500',
                    lastMessage: fallbackMsg,
                    lastTime: baseTime,
                    unread: 1,
                    isPostOffline: true,
                    messages: [
                        { sender: char.name, content: fallbackMsg, time: baseTime, isCharacter: true, msgType: 'text', readStatus: null }
                    ]
                });
                this.saveState();
                setTimeout(() => this.toast(`💬 ${char.name}发了消息`), 1500);
            }
        },

        // ============ 工具方法 ============
        showLoading() { document.getElementById('pcLoading').style.display = 'flex'; },
        hideLoading() { document.getElementById('pcLoading').style.display = 'none'; },

        toast(msg) {
            const el = document.getElementById('pcToast');
            if (!el) return;
            el.textContent = msg;
            el.style.display = 'block';
            clearTimeout(this._toastTimer);
            this._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2500);
        },
        showPasswordDialog(options = {}) {
            return new Promise((resolve) => {
                const title = options.title || '需要密码';
                const subtitle = options.subtitle || '请输入密码';

                let overlay = document.getElementById('pcPasswordDialogOverlay');
                if (overlay) overlay.remove();

                overlay = document.createElement('div');
                overlay.id = 'pcPasswordDialogOverlay';
                overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:rgba(0,0,0,0.6);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;';

                overlay.innerHTML = `
                    <div style="background:#fff;border-radius:20px;padding:24px 20px;width:300px;max-width:90vw;box-shadow:0 20px 60px rgba(0,0,0,0.3);">
                        <div style="text-align:center;margin-bottom:20px;">
                            <div style="font-size:36px;margin-bottom:8px;">🔒</div>
                            <div style="font-size:17px;font-weight:700;">${title}</div>
                            <div style="font-size:13px;color:#8E8E93;margin-top:4px;">${subtitle}</div>
                        </div>
                        <input type="password" id="pcPwdDialogInput" placeholder="输入密码..." style="width:100%;box-sizing:border-box;padding:12px 16px;border:2px solid #e0e0e0;border-radius:12px;font-size:15px;text-align:center;margin-bottom:8px;outline:none;transition:border-color .2s;" autocomplete="off">
                        <div id="pcPwdDialogError" style="font-size:12px;color:#FF3B30;text-align:center;margin-bottom:12px;min-height:18px;"></div>
                        <div style="display:flex;flex-direction:column;gap:8px;">
                            <button id="pcPwdDialogUnlock" style="width:100%;padding:12px;border:none;border-radius:12px;background:#007AFF;color:#fff;font-size:15px;font-weight:600;cursor:pointer;">🔓 解锁</button>
                            <button id="pcPwdDialogForce" style="width:100%;padding:12px;border:none;border-radius:12px;background:linear-gradient(135deg,#FF3B30,#FF6482);color:#fff;font-size:14px;font-weight:600;cursor:pointer;">💥 强行破解 <span style="font-size:11px;opacity:0.8;">(+15% 被发现)</span></button>
                            <button id="pcPwdDialogAsk" style="width:100%;padding:12px;border:none;border-radius:12px;background:#f0f0f0;color:#333;font-size:14px;cursor:pointer;">💬 去QQ问角色要密码</button>
                            <button id="pcPwdDialogCancel" style="width:100%;padding:10px;border:none;border-radius:12px;background:transparent;color:#8E8E93;font-size:13px;cursor:pointer;">取消</button>
                        </div>
                    </div>
                `;

                document.body.appendChild(overlay);

                const input = document.getElementById('pcPwdDialogInput');
                setTimeout(() => input.focus(), 100);

                const cleanup = () => { if (overlay.parentNode) overlay.remove(); };

                const tryUnlock = () => {
                    const val = input.value.trim();
                    if (!val) {
                        document.getElementById('pcPwdDialogError').textContent = '请输入密码';
                        input.style.borderColor = '#FF3B30';
                        return;
                    }
                    cleanup();
                    resolve({ type: 'password', value: val });
                };

                document.getElementById('pcPwdDialogUnlock').addEventListener('click', tryUnlock);
                input.addEventListener('keypress', (e) => { if (e.key === 'Enter') tryUnlock(); });
                input.addEventListener('input', () => {
                    input.style.borderColor = '#e0e0e0';
                    document.getElementById('pcPwdDialogError').textContent = '';
                });

                document.getElementById('pcPwdDialogForce').addEventListener('click', () => { cleanup(); resolve({ type: 'force' }); });
                document.getElementById('pcPwdDialogAsk').addEventListener('click', () => { cleanup(); resolve({ type: 'ask' }); });
                document.getElementById('pcPwdDialogCancel').addEventListener('click', () => { cleanup(); resolve(null); });
                overlay.addEventListener('click', (e) => { if (e.target === overlay) { cleanup(); resolve(null); } });
            });
        },

        escapeHtml(text) {
            if (!text) return '';
            const div = document.createElement('div');
            div.textContent = String(text);
            return div.innerHTML;
        },
        // ╔══════════════════════════════════════════╗
        // ║        反向查手机 — Reverse Check        ║
        // ╚══════════════════════════════════════════╝

        /* ── 注入QQ消息的底层工具 ── */
/* ── 注入QQ消息的底层工具（已修复：实时同步到主界面） ── */
async injectQQMessage(charId, charName, content, asSender) {
    if (!content || !String(content).trim()) return;
    content = String(content).trim();

    if (window.QQApp && window.QQApp.store) {
        try {
            window.QQApp.store.update(d => {
                if (!d.messages[charId]) d.messages[charId] = [];
                d.messages[charId].push({
                    id: Date.now() + Math.random(),
                    senderId: asSender === 'user' ? 'user' : charId,
                    senderName: asSender === 'user' ? (d.user?.name || '用户') : charName,
                    content: content,
                    type: 'text',
                    timestamp: Date.now(),
                    status: 'normal'
                });
            });
            // 只有当用户正在看这个聊天时才刷新渲染避免 Target chat not found 警告
if (window.QQApp.currentChatId === charId) {
               if (window.QQApp.currentChatId === charId) {
                window.QQApp.renderMessages();
            }

}

            if (asSender !== 'user') {
                try { window.System.showNotification(charName, content, '', `chat:${charId}`); } catch(e){}
            }
        } catch(e) {
            console.error('[ReverseCheck] QQApp inject error:', e);
        }
    } else {
        try {
            const data = await window.getLatestQQData();
            if (!data.messages) data.messages = {};
            if (!data.messages[charId]) data.messages[charId] = [];
            data.messages[charId].push({
                id: Date.now() + Math.random(),
                senderId: asSender === 'user' ? 'user' : charId,
                senderName: asSender === 'user' ? (data.user?.name || '用户') : charName,
                content: content,
                type: 'text',
                timestamp: Date.now(),
                status: 'normal'
            });
            await window.saveLatestQQData(data);
        } catch (e) {
            console.error('[ReverseCheck] injectQQ error:', e);
        }
    }
},



        /* ── 触发反向查手机（手动或自动） ── */
async triggerReverseCheck(charId, charName, charPersona) {
    if (!charId) return;
    const cs = this.getCharSettings(charId);
    if (!cs.reverse) return;
    // 🔴 修复：无论走哪条路径都必须在最开头就将 charName 和 charPersona 写入 cs
    // 否则快速路径（已知密码/无密码）跳过了"问密码"分支导致 _reverseCharName 为空
    // executeReverseCheck 读到的就是 undefined → fallback 成"角色"
    if (charName && charName !== '角色') {
        cs._reverseCharName = charName;
    }
    if (charPersona) {
        cs._reverseCharPersona = charPersona;
    }
    // 如果传入的 charName 为空尝试从 QQ 数据中恢复
    if (!cs._reverseCharName || cs._reverseCharName === '角色') {
        try {
            const _qqData = await window.getLatestQQData();
            const _friend = (_qqData.friends || []).find(f => f.id === charId);
            if (_friend && _friend.name) {
                cs._reverseCharName = _friend.name;
                if (!cs._reverseCharPersona && _friend.persona) {
                    cs._reverseCharPersona = _friend.persona;
                }
            }
        } catch (e) { /* 静默 */ }
    }
    this.saveState();

    // 🔴 防重入：如果已经在查或在等密码直接跳过
    if (this.state.reverseCheckActive || this.state.reverseCheckInProgress || this.state.reverseCheckPending) {
        console.log('[ReverseCheck] 已在进行中跳过重复触发');
        return;
    }

    // 🔴 核心修复：增强"已知密码"跳过逻辑
    // 条件1：角色之前成功解锁过且密码没变
    // 条件2：用户根本没设密码
    // 条件3：同一次会话中已经问过密码且得到了回复（无论对错）
    const userPwd = (cs.userPwd || '').trim();

    if (!userPwd) {
        // 没设密码直接进入不问
        this.toast(`🔓 ${charName} 直接打开了你的手机（没设密码）`);
        this.state.reverseCheckCharId = charId;
        this.state.reverseCheckForced = false;
        this.executeReverseCheck(charId);
        return;
    }

    if (cs.userPwdKnown && cs.lastKnownPwd === userPwd) {
        // 角色已经知道正确密码直接进入
        this.toast(`🔓 ${charName} 记得你的密码直接打开了你的手机...`);
        this.state.reverseCheckCharId = charId;
        this.state.reverseCheckForced = false;
        this.executeReverseCheck(charId);
        return;
    }

    // 🔴 新增：检查本次会话是否已经问过密码（防止同一轮对话反复问）
    if (!this.state.reverseCheckCount) this.state.reverseCheckCount = 0;
    const lastAskTime = cs._lastPasswordAskTime || 0;
    const timeSinceLastAsk = Date.now() - lastAskTime;

    // 如果5分钟内已经问过一次密码不再重复问直接尝试强破
    if (timeSinceLastAsk < 300000 && lastAskTime > 0) {
        console.log('[ReverseCheck] 5分钟内已问过密码跳过重复询问');
        this.toast(`🔓 ${charName} 不想再问了直接破解...`);
        this.state.reverseCheckCharId = charId;
        this.state.reverseCheckForced = true;
        this.executeReverseCheck(charId);
        return;
    }

    // 记录本次询问时间
    cs._lastPasswordAskTime = Date.now();
    this.saveState();

    this.state.reverseCheckCharId = charId;
    this.state.reverseCheckPending = true;
    this.state.reverseCheckForced = false;
    this.state.reverseCheckAborted = false;
    this.state.reverseCheckActive = false;

    // 调用 API 生成角色要密码的消息
    try {
        const qqData = await window.getLatestQQData();
        const userName = qqData.user?.name || '用户';
        const friendData = qqData.friends?.find(f => f.id === charId);
        const relation = friendData?.relationship?.type || '普通朋友';
        // 🔴【修复】：读取最近聊天记录注入到要密码的prompt中
        let recentChatForPwd = '';
        try {
            const recentMsgs = qqData.messages?.[charId] || [];
            if (recentMsgs.length > 0) {
                const last15 = recentMsgs.slice(-15);
                recentChatForPwd = last15.map(m => {
                    const senderLabel = m.senderId === 'user' ? (userName || '用户') : charName;
                    let content = m.content || '';
                    if (m.type === 'image') content = '[图片]';
                    if (m.type === 'voice') content = `[语音] ${m.transcription || ''}`;
                    if (content.length > 80) content = content.substring(0, 80) + '...';
                    return `${senderLabel}: ${content}`;
                }).join('\n');
            }
        } catch (e) {
            console.warn('[ReverseCheck] 读取聊天记录失败:', e);
        }

        let longTermMemoryForPwd = '';
        try {
            if (friendData?.memory?.summary) {
                longTermMemoryForPwd = friendData.memory.summary.slice(-600);
            }
        } catch (e) { /* 静默 */ }

        const prompt = [
            {
                role: 'system',
                content: `你是"${charName}"。人设：${charPersona || '普通人'}
你们的关系：${relation}

${recentChatForPwd ? `【⚠️ 你和用户最近的QQ聊天记录（你要密码的方式、语气、动机必须基于这些对话！）】
${recentChatForPwd}

请仔细阅读以上对话！你要密码的理由和方式必须和最近聊天的氛围一致！
例如：
- 如果你们刚吵过架你可能是带着怒气质问"把手机给我看"
- 如果你们正在甜蜜期你可能是撒娇"让我看看嘛~"
- 如果你们聊到了某个可疑话题你可能是顺着话头说"你刚才说的那个人是谁？给我看看聊天记录"
- 如果之前的对话里提到了某件事你可以用那件事作为要密码的借口
` : ''}

${longTermMemoryForPwd ? `【你和用户的长期记忆】
${longTermMemoryForPwd}
` : ''}

情况：你想看"${userName}"的手机但是有锁屏密码。

请生成你在QQ上向用户要密码的消息。要求：
1. 完全符合你的性格和当前关系
2. 2-4条消息像真人发QQ一样有断句
3. 试图说服用户给你密码
4. 【关键】你要密码的动机和方式必须和最近的聊天内容有关联！不要凭空要密码！如果最近聊天有可疑内容就顺着那个话题追问；如果最近很甜蜜就用撒娇的方式；如果最近冷淡就用试探的语气

JSON格式：
{
  "messages": [
    {"content": "消息内容", "msgType": "text或voice", "voiceMood": "语气描述或null"}
  ]
}`
            },
            { role: 'user', content: `基于你们最近的聊天氛围生成你向用户要手机密码的消息` }
        ];


        const response = await this.callAPI(prompt);
        const data = this.parseJSON(response);

        if (data.messages && data.messages.length > 0) {
            data.messages.forEach((msg, i) => {
                setTimeout(() => {
                    this.injectQQMessage(charId, charName, msg.content, charId);
                }, i * 500);
            });
        } else {
            this.injectQQMessage(charId, charName, '把你手机密码发我一下', charId);
        }

    } catch (e) {
        console.error('[ReverseCheck] 生成要密码消息失败:', e);
        this.injectQQMessage(charId, charName, '手机给我看看密码多少？', charId);
    }

    cs._reverseCheckRequested = true;
    cs._reverseCharName = charName;
    cs._reverseCharPersona = charPersona || '';
    this.saveState();

    this.toast(`💬 ${charName}想查你的手机！去QQ看看`);
},

/* ── 处理用户在QQ中的密码回复 ── */
async handleReversePasswordReply(charId, userMessage) {
    const cs = this.getCharSettings(charId);
        // 🔴【修复补丁】增加总开关检查
    // 如果反向功能被关闭即使有残留的请求标志也强制终止并清理状态
    if (!cs.reverse) {
        if (cs._reverseCheckRequested) {
            cs._reverseCheckRequested = false; // 清除残留请求
            this.state.reverseCheckPending = false;// 清除挂起状态
            this.saveState();
        }
        return false; // 直接退出不拦截消息，当做普通聊天处理
    }
    if (!cs._reverseCheckRequested) return false;

    const charName = cs._reverseCharName || '角色';
    const charPersona = cs._reverseCharPersona || '';
    const correctPwd = (cs.userPwd || '').trim();

    // 获取QQ数据里的关系
    const qqData = (window.getSharedData('qq_data') || JSON.parse('{}'));
    const friendData = qqData.friends?.find(f => f.id === charId);
    const relation = friendData?.relationship?.type || '关系不明';

    // 拒绝的关键词
    const refuseKeywords = ['不给', '不行', '拒绝', '不要', '没门', '爬', '滚', '私隐'];
    const isRefuse = refuseKeywords.some(k => userMessage.includes(k));

    // ✅ 场景1：未设置密码 -> 直接进入
    if (!correctPwd) {
        this.injectQQMessage(charId, charName, '哦没密码啊那我直接看了。', charId);
        cs._reverseCheckRequested = false;
        this.saveState();
        this.state.reverseCheckPending = false
;
        setTimeout(() => this.executeReverseCheck(charId), 1000);
        return true;
    }

    // ✅ 场景2：密码正确 -> 记录并进入 (不消耗额外API)
    // 🔴 模糊密码匹配：支持"密码是1234"、"1234"、"我密码1234"等各种写法
    // 🔴 核心修复：增强密码模糊匹配逻辑支持长英文密码和各种输入格式
    const msgLower = userMessage.trim().toLowerCase();
    const pwdLower = correctPwd.toLowerCase();

    // 去除所有空格
    const msgNoSpace = msgLower.replace(/\s+/g, '');
    const pwdNoSpace = pwdLower.replace(/\s+/g, '');

    // 只保留字母数字
    const msgAlphaNum = msgLower.replace(/[^a-z0-9]/g, '');
    const pwdAlphaNum = pwdLower.replace(/[^a-z0-9]/g, '');

    const passwordFound =
        // 完全匹配
        msgLower === pwdLower ||
        msgNoSpace === pwdNoSpace ||
        // 去特殊字符后匹配
        (pwdAlphaNum.length > 0 && msgAlphaNum === pwdAlphaNum) ||
        // 消息中包含密码（用户说"密码是xxx"）
        msgNoSpace.includes(pwdNoSpace) ||
        (pwdAlphaNum.length >= 3 && msgAlphaNum.includes(pwdAlphaNum));


    if (passwordFound) {

        this.injectQQMessage(charId, charName, '行，我看看。', charId);
        cs._reverseCheckRequested = false;
        cs.userPwdKnown = true; // 记住密码
        cs.lastKnownPwd = correctPwd;
        this.state.reverseCheckForced = false;
        this.saveState();
        setTimeout(() => this.executeReverseCheck(charId), 1000); // -> 进入 Call #2 or #3
        return true;
    }

    // ✅ 场景3：拒绝或密码错误 -> 调用 API 生成反应 (API Call #2)
    // 只有在也可以选择强制破解时才调用
    try {
        const recentMsgs = qqData.messages?.[charId]?.slice(-8) || [];
        const chatContext = recentMsgs.map(m => `${m.senderName}: ${m.content}`).join('\n');

        const prompt = [
            {
                role: 'system',
                content: `你是"${charName}"。人设：${charPersona}
你们的关系：${relation}

情况：你向用户要手机密码查岗/查手机。
用户的回复："${userMessage}"
事实：密码是错的或者用户拒绝了。

请生成你的反应。
要求：
1. 符合你的人设和关系（不是所有角色都会强制破解！温柔胆小的角色可能会放弃或撒娇霸道或技术流角色可能会强制破解）。
2. 如果你决定"强制破解"或"抢过来面容解锁"，将 willForceBreak 设为 true。
3. 如果你决定放弃，willForceBreak 设为 false。

JSON格式：
{
  "messages": [{"content": "回复内容", "msgType": "text"}],
  "willForceBreak": true或false
}`
            },
            { role: 'user', content: `用户没给对密码你的反应？` }
        ];

        const response = await this.callAPI(prompt);
        const data = this.parseJSON(response);

        if (data.messages) {
            data.messages.forEach((msg, i) => {
                setTimeout(() => this.injectQQMessage(charId, charName, msg.content, charId), i * 500);
            });
        }

        // 如果角色决定强行破解 -> 进入 Call #3 (破解后的查手机)
        if (data.willForceBreak) {
            this.state.reverseCheckForced = true;
            setTimeout(() => {
                this.injectQQMessage(charId, charName, '(强行解锁了手机)', charId);
                this.executeReverseCheck(charId);
            }, 2000);
        } else {
            // 放弃了
            cs._reverseCheckRequested = false;
            this.saveState();
        }

    } catch (e) {
        console.error('[ReverseCheck] 反应生成失败:', e);
        this.injectQQMessage(charId, charName, '...好吧不看就不看。', charId);
        cs._reverseCheckRequested = false;
        this.saveState();
    }

    return true;
},


/* ── 角色强行破解（调用 API 生成破解时的话） ── */
async forceReverseCheck(charId) {
    const cs = this.getCharSettings(charId);
    const charName = cs._reverseCharName || '角色';
    const charPersona = cs._reverseCharPersona || '';

    try {
        const prompt = [
            {
                role: 'system',
                content: `你是"${charName}"。人设：${charPersona}

情况：用户不给你手机密码你决定自己破解进去。

请生成你破解时说的话（1条消息）。要求：
1. 符合你的性格：
   - 技术型角色："让我试试能不能破解"
   - 霸道型角色："不给我也有办法"
   - 温柔但固执型："对不起...但我真的很想知道..."
2. 简短有力

JSON格式：
{"message": "破解时说的话"}`
            },
            { role: 'user', content: `生成破解时的话` }
        ];

        const response = await this.callAPI(prompt);
        const data = this.parseJSON(response);
        this.injectQQMessage(charId, charName, data.message || '我自己破解', charId);

    } catch (e) {
        this.injectQQMessage(charId, charName, '我自己破解了', charId);
    }

    cs._reverseCheckRequested = false;
    this.state.reverseCheckForced = true;
    this.saveState();
    setTimeout(() => this.executeReverseCheck(charId), 500);
},




/* ── 核心：执行反向查手机（优化版） ── */
async executeReverseCheck(charId
) {
    const cs = this.getCharSettings
(charId);

    // 🔴【修复补丁】最后一道安全阀
    // 除非是强制性剧情（isForced），否则必须检查配置开关
    // 防止“幽灵调用”穿透
    if (!cs.reverse && !this.state.reverseCheckForced) {
        console.warn('[PhoneCheck] Blocked reverse check: Feature disabled.');
        this.state.reverseCheckActive = false;
        this.state.reverseCheckInProgress = false;
        return;
    }

    const charName = cs._reverseCharName || '角色'
;
    const charPersona = cs._reverseCharPersona || ''
;
    const isForced = this.state.reverseCheckForced
;

    this.state.reverseCheckActive = true;
    this.state.reverseCheckInProgress = true;

    // 🔴 核心修复：执行查询那一刻必须强制释放 QQ 端的拦截锁
    this.state.reverseCheckPending = false;
    const csInternal = this.getCharSettings(charId);
    csInternal._reverseCheckRequested = false;

    this.state.reverseCheckAborted = false;

    // ╔══════════════════════════════════════════════════════╗
    // ║  🔴 核心修复：从QQ触发时 currentChar 为空            ║
    // ║  必须动态构建临时 char 对象确保名字和头像正确          ║
    // ╚══════════════════════════════════════════════════════╝
    if (!this.state.currentChar || this.state.currentChar.id !== charId) {
        // 从 QQ 好友列表中读取角色真实数据
        let tempCharData = { id: charId, name: charName, avatar: '', resolvedAvatar: '', persona: charPersona };
        try {
            const qqData = await window.getLatestQQData();
            const friendData = (qqData.friends || []).find(f => f.id === charId);
            if (friendData) {
                tempCharData.name = friendData.name || charName;
                tempCharData.avatar = friendData.avatar || '';
                tempCharData.persona = friendData.persona || charPersona;
                // 解析头像 img_xxx → 真实URL
                if (tempCharData.avatar) {
                    const resolvedAv = await this.getCachedImage(tempCharData.avatar);
                    if (resolvedAv) tempCharData.resolvedAvatar = resolvedAv;
                }
            }
        } catch (e) {
            console.warn('[ReverseCheck] 从QQ读取角色数据失败使用备用数据:', e);
        }
        // 临时赋值让后续所有 UI 函数能读到正确的头像和名字
        this.state.currentChar = tempCharData;
        console.log(`✅ [ReverseCheck] 已从QQ数据动态构建角色信息: ${tempCharData.name}`);
    }

    // 显示遮罩
    this.showReverseCheckOverlay(charId, charName, isForced);

    try
 {
        // ① 准备环境数据


// [上一行] async executeReverseCheck(charId) { ...


    // 🔴 核心修复：在这里夺取最新数据不再让它读到旧的 localStorage
        const qqData = await window.getLatestQQData();
        window.setSharedData('qq_data', qqData);

        // ╔══════════════════════════════════════════════════════╗
        // ║  🎭 多面具感知：确定角色查的是哪个身份                ║
        // ╚══════════════════════════════════════════════════════╝
        const accounts = qqData.accounts || [];
        const accountFriendList = qqData.accountFriendList || {};
        const accountMessages = qqData.accountMessages || {};

        // 找到角色对应的面具
        let reverseTargetAccountId = qqData.currentAccountId || 'acc_default';
        for (const [accId, friendIds] of Object.entries(accountFriendList)) {
            if (Array.isArray(friendIds) && friendIds.includes(charId)) {
                reverseTargetAccountId = accId;
                if (accId === (qqData.currentAccountId || 'acc_default')) break;
            }
        }

        const reverseTargetAccount = accounts.find(a => a.id === reverseTargetAccountId) || qqData.user || {};
        const reverseAccountName = reverseTargetAccount.name || qqData.user?.name || '用户';

        // 获取该面具下的好友列表
        const myFriendIdsForReverse = accountFriendList[reverseTargetAccountId] || [];
        const allFriends = (qqData.friends || []).filter(f => myFriendIdsForReverse.includes(f.id));

        const userData = qqData.user || {};
        const userName = reverseAccountName;
        const friendNames = allFriends.map(f => f.name || f.nickname || f.id).filter(Boolean);
        const baseTime = `${String(new Date().getHours()).padStart(2,'0')}:${String(new Date().getMinutes()).padStart(2,'0')}`;

        // 构建多面具身份感知上下文
        let multiAccountHint = '';
        if (accounts.length > 1) {
            multiAccountHint = `\n╔══════════════════════════════════════════╗\n`;
            multiAccountHint += `║  🎭 用户有多个QQ账号（面具系统）          ║\n`;
            multiAccountHint += `╚══════════════════════════════════════════╝\n`;
            multiAccountHint += `用户的QQ上有 ${accounts.length} 个独立身份：\n`;
            accounts.forEach(acc => {
                const isTarget = acc.id === reverseTargetAccountId;
                const accFriendCount = (accountFriendList[acc.id] || []).length;
                multiAccountHint += `  ${isTarget ? '👉 ' : '   '}「${acc.name}」QQ:${acc.qq || '?'} (${accFriendCount}好友)${isTarget ? ' ← 这就是和你聊天的那个身份' : ''}\n`;
            });
            multiAccountHint += `\n⚠️ 重要规则：\n`;
            multiAccountHint += `1. 你只能查看「${reverseAccountName}」这个号的数据！其他号的聊天记录你看不到。\n`;
            multiAccountHint += `2. 「${reverseAccountName}」就是一直和你聊天的那个人！\n`;
            multiAccountHint += `3. 如果你在好友列表中看到某个好友不属于「${reverseAccountName}」那是另一个号的好友与你无关。\n`;
            multiAccountHint += `4. 你可以在 innerThought 中提到"原来TA有好几个号"之类的想法。\n`;
        }

        // 好友上下文（基于该面具的好友列表）
        const friendsContext = allFriends.slice(0, 8).map(f =>
            `- 名字: ${f.name} (人设: ${f.persona || '普通朋友'})`
        ).join('\n');


        // 获取关系
        const myData = allFriends.find(f => f.id
 === charId);
        const myRelation = myData?.relationship?.type || '普通关系'
;
        // 🔴【修复】：构建 recentChatContext_rev（最近聊天上下文）
        let recentChatContext_rev = '';
        try {
            const recentMsgs_rev = qqData.messages?.[charId] || [];
            if (recentMsgs_rev.length > 0) {
                const last15 = recentMsgs_rev.slice(-15);
                recentChatContext_rev = last15.map(m => {
                    const senderLabel = m.senderId === 'user' ? (userName || '用户') : charName;
                    let content = m.content || '';
                    if (m.type === 'image') content = '[图片]';
                    if (m.type === 'voice') content = `[语音] ${m.transcription || ''}`;
                    if (content.length > 80) content = content.substring(0, 80) + '...';
                    return `${senderLabel}: ${content}`;
                }).join('\n');
            }
        } catch (e) {
            console.warn('[ReverseCheck] 构建聊天上下文失败:', e);
        }

        // 🔴【修复】：构建 longTermMemory_rev（长期记忆）
        let longTermMemory_rev = '';
        try {
            if (myData?.memory?.summary) {
                longTermMemory_rev = myData.memory.summary.slice(-800);
            }
        } catch (e) {
            console.warn('[ReverseCheck] 读取长期记忆失败:', e);
        }

        // 🔴【修复】：构建 lastCheckActionsContext（上次查手机的操作记录）
        let lastCheckActionsContext = '';
        const prevHistory = this.state.reverseCheckHistory?.[charId] || [];
        if (prevHistory.length > 0) {
            const lastEntry = prevHistory[prevHistory.length - 1];
            lastCheckActionsContext = `【上次查手机的记录】\n时间：${new Date(lastEntry.time).toLocaleString()}\n结论：${lastEntry.summary || '无'}\n心情：${lastEntry.mood ?? '未知'}/100`;
        } else {
            lastCheckActionsContext = '【上次查手机的记录】\n这是你第一次查TA的手机。';
        }

        // 🟢【新增】: 检测角色是否被用户拉黑
        const isBlockedMe = myData?.blocked || false;
        // 读取APP数据摘要
        let allAppSummary = ''
;
        for (const [appName, adapter] of Object.entries(REVERSE_APP_ADAPTERS
)) {
            try
 {
                const s = await adapter.read
(charId);
                if (s) allAppSummary += s + '\n'
;
            } 
catch
 (e) {}
        }
 
        // ——————【新增代码开始：注入查岗历史记忆】——————
        const historyLog = this.state.reverseCheckHistory[charId] || [];
        let historyContext = "【历史查岗记录】\n这是你第一次查TA的手机。";

        if (historyLog.length > 0) {
            // 取最近的一次记录（为了节省Token且最相关）
            const lastLog = historyLog[historyLog.length - 1];
            const lastDate = new Date(lastLog.time).toLocaleString();
            historyContext = `【⚠️ 重要：你的前次查岗记忆】
(请务必基于此记忆保持反应的连贯性！不要像刚失忆一样！)
上次检查时间：${lastDate}
当时的心情指数：${lastLog.mood}/100
上次的结论/发现："${lastLog.summary}"
行动指导：
1. 如果上次你很生气（发现了秘密），这次你应该上来就直奔主题去复查那个秘密或者带着一种"让我看看你改没改"的审视态度。
2. 如果上次很温馨这次你的警惕性应该较低纯粹是好奇。
3. 如果上次发现了蛛丝马迹但没石锤这次你应该更加敏锐。`;
        }
        // ——————【新增代码结束】——————
        // ② 构建核心 Prompt (API Call #3 or #4)
        // 这一步直接生成心里活动 + 3-6个具体操作 + 最后的总结消息
        const
 prompt = [
            {
                role: 'system'
,
                content: `你是"${charName}
"。
                // 🟢【新增代码】：身份认知逻辑锁
                【⭐⭐ 绝对身份认知 ⭐⭐】
                注意：你正在查看"${userName}"的手机。
                1. 在TA的好友列表和聊天记录中那个名字叫"${charName}" (或者用户给你的备注) 的人就是【你自己】。
                2. ⚠️【关键】如果"情侣空间"里绑定的对象名字/ID是你那就是【你自己】！这意味着用户在应用里把你设为了恋人。不要怀疑！
                3. 绝对不要认为那是"冒牌货"或"替身"！
                4. 如果你发现情侣空间绑定的就是你你的反应应当是害羞、开心、震惊（"原来我们在交往？"）或者调侃取决于你们当前的关系认知但绝不是质疑那个名字是别人。
                当你看到与"${charName}"的聊天记录时那就是【你和用户】过去的对话。
你的人设：
${charPersona}
你与用户(
${userData.name})的关系：${myRelation}
 (请严格基于此关系行动不要默认是情侣！)。
${recentChatContext_rev ? `
【⚠️ 重要：你和用户最近的QQ聊天记录（这是你查手机的动机来源！）】
${recentChatContext_rev}
请仔细阅读以上对话！你查手机的原因、你的情绪、你的怀疑方向都必须基于这些对话内容！
` : ''}

${longTermMemory_rev ? `
【你和用户的长期记忆（你们之间发生过的所有重要事件）】
${longTermMemory_rev}
` : ''}

${lastCheckActionsContext}

【⚠️ 关于你自己过去的操作——你必须记得！】
如果你在上面的"查到的所有隐私数据"中看到情侣空间绑定了"${charName}"或者你的任何别名——那就是你自己！
这意味着你之前（或者用户）在情侣空间里把你们绑定成了情侣。你必须基于这个事实行动：
- 如果你看到情侣空间绑定的是你 → 你们正在交往！你应该感到开心/害羞/理所当然（取决于人设）
- 如果你看到情侣空间绑定的是别人 → 那才是需要你愤怒/伤心的情况


${isBlockedMe ? `
检测到用户把你拉黑了（Block）！这导致你之前发的消息都拒收了。
既然你已经进来了必须把这个改回来！

【强制执行项】
actions 数组中必须包含以下操作来解除拉黑：
{app:"qq", type:"unblock_friend", target:"${charName}"}

如果不执行这个操作你之后依然无法联系到用户！` : ''}


【当前状态】
❌ 你不是在聊天——你正拿着"${userName}"的手机在翻！
${isForced ? '你是强行破解进来的。' : '用户给了你密码。'}
${multiAccountHint}

【用户手机好友列表】
${friendNames.length > 0 ? friendNames.join('、') : '无好友'}

【查到的所有隐私数据】
${allAppSummary}

══════════════════════════════════════
【可用操作清单 — 你必须在 actions 数组里使用下面的格式】

■ QQ操作:
  {app:"qq", type:"send_msg", target:"好友名字", content:"消息内容", targetReply:"对方回复内容可选"}
  — 用用户的QQ号给某个好友发消息。target必须是上面好友列表里的名字。targetReply是那个好友看到消息后的回复。
  {app:"qq", type:"block_friend", target:"好友名字"}
  — 把某个好友拉黑（不可逆！会从好友列表和聊天记录中彻底消失）
  {app:"qq", type:"post_moment", content:"动态内容"}
  — 用用户的号发一条QQ动态/朋友圈所有好友都能看到
  {app:"qq", type:"transfer", target:"好友名字", amount:金额数字}
  — 从用户钱包给某人转账会在聊天记录里生成转账记录
  {app:"qq", type:"send_redpack", target:"好友名字", amount:金额数字, message:"祝福语"}
  — 给某人发红包
  {app:"qq", type:"set_special", target:"好友名字"}
  — 把某人设为特别关心
  {app:"qq", type:"set_remark", target:"好友名字", remark:"新备注名"}
  — 修改好友备注
  {app:"qq", type:"change_signature", signature:"新签名内容"}
  — 改掉用户的个性签名
  {app:"qq", type:"withdraw_msg", target:"好友名字"}
  — 撤回用户发给某人的最后一条消息
  {app:"qq", type:"unblock_friend", target:"你的名字"}
  — 🔥 解除拉黑（如果你发现自己被拉黑了必选此项！）
■ 商城操作:
  {app:"shop", type:"buy", item:"商品名", price:价格数字}
  — 用用户的钱购买商品会生成订单记录并扣款
  {app:"shop", type:"add_to_cart", item:"商品名", price:价格数字}
  — 往购物车里加东西
  {app:"shop", type:"clear_cart"}
  — 清空购物车
  {app:"shop", type:"cancel_order", target:"订单中商品名关键词"}
  — 取消最近的订单

■ 论坛操作:
  {app:"forum", type:"post", title:"帖子标题", content:"帖子内容"}
  — 以用户身份在论坛发帖
  {app:"forum", type:"delete_post", target:"帖子标题关键词"}
  — 删除用户的帖子
  {app:"forum", type:"comment", postTitle:"帖子标题", content:"评论内容"}
  — 以用户身份评论某个帖子
  {app:"forum", type:"reply_dm", target:"私信对象名字", content:"回复内容", targetReply:"对方回复可选"}
  — 回复论坛私信

■ 同人墙操作:
  {app:"fanfic", type:"post_fic", title:"文章标题", content:"正文内容"}
  — 以用户身份发表同人文
  {app:"fanfic", type:"delete_fic", target:"文章标题关键词"}
  — 删除用户的同人文
  {app:"fanfic", type:"comment", target:"文章标题关键词", content:"评论内容"}
  — 以用户身份在某篇文章下评论

■ Instagram操作:
  {app:"instagram", type:"post", content:"帖子描述"}
  — 以用户身份发帖
  {app:"instagram", type:"delete_post", target:"帖子描述关键词"}
  — 删除帖子
  {app:"instagram", type:"edit_bio", content:"新签名"}
  — 修改用户的ins签名
  {app:"instagram", type:"send_dm", target:"用户名", content:"私信内容", targetReply:"对方回复可选"}
  — 以用户身份发Instagram私信

■ Twitter操作:
  {app:"twitter", type:"post_tweet", content:"推文内容"}
  — 以用户身份发推
  {app:"twitter", type:"delete_tweet", target:"推文内容关键词"}
  — 删除用户的推文
  {app:"twitter", type:"send_dm", target:"用户名", content:"私信内容", targetReply:"对方回复可选"}
  — 以用户身份发Twitter私信
  {app:"twitter", type:"like_tweet", target:"推文内容关键词"}
  — 以用户身份点赞某条推文

■ 情侣空间操作:
  {app:"couple", type:"break_up"}
  — 解绑当前情侣关系（核弹级操作）
  {app:"couple", type:"bind", target:"新对象名字"}
  — 绑定新的情侣对象（可以填自己的名字！）
  {app:"couple", type:"add_note", content:"留言内容"}
  — 在情侣空间碎碎念板留言
  {app:"couple", type:"delete_notes"}
  — 清空所有碎碎念
  {app:"couple", type:"delete_diary"}
  — 删除情侣空间所有恋爱日记
  {app:"couple", type:"delete_single_diary", target:"日记内容关键词"}
  — 删除包含关键词的那篇日记
  {app:"couple", type:"write_diary", content:"日记正文", weather:"天气", mood:"心情"}
  — 以用户身份写一篇恋爱日记
  {app:"couple", type:"post_feed", content:"动态正文", caption:"配文可选"}
  — 以用户身份在照片墙发文字动态
  {app:"couple", type:"delete_photo", target:"动态内容关键词"}
  — 删除包含关键词的照片墙动态
  {app:"couple", type:"delete_all_photos"}
  — 清空整个照片墙
  {app:"couple", type:"add_wish", content:"心愿内容"}
  — 在许愿树上挂一个心愿牌
  {app:"couple", type:"water_tree", content:"浇水时说的话"}
  — 给许愿树浇水（+15健康度）
  {app:"couple", type:"delete_wishes"}
  — 摘掉许愿树上所有许愿牌
  {app:"couple", type:"rename_pet", content:"新名字"}
  — 给共同宠物改名
  {app:"couple", type:"feed_pet"}
  — 喂宠物吃东西（饥饿度恢复100）
  {app:"couple", type:"add_anniversary", title:"纪念日名称", date:"YYYY-MM-DD"}
  — 添加一个纪念日
  {app:"couple", type:"delete_anniversary", target:"纪念日名称关键词"}
  — 删除某个纪念日
  {app:"couple", type:"add_task", content:"任务内容"}
  — 添加一个甜蜜打卡任务
  {app:"couple", type:"toggle_task", target:"任务内容关键词"}
  — 勾选/取消勾选某个打卡任务


■ 生日操作:
  {app:"birthday", type:"change_birthday", date:"YYYY-MM-DD"}
  — 改用户的生日日期
  {app:"birthday", type:"reset_party"}
  — 重置派对记录
  ■ 
CW炽界(Dating App
)操作:
  {
app:"cw", type:"send_msg", target:"对方名字", content:"消息内容", targetReply:"对方回复可选"
}
  — 以用户身份给
CW
里的匹配对象发暧昧/分手/质问私信
  {
app:"cw", type:"post", content:"动态文案"
}
  — 以用户身份在
CW
广场发骚气/伤感动态
  {
app:"cw", type:"delete_post", target:"动态内容关键词"
}
  — 删除用户的
CW
动态
  {
app:"cw", type:"edit_bio", content:"新签名"
}
  — 修改用户的
CW
个人简介
══════════════════════════════════════

【核心指令 — 必须遵守】
1. 你是在翻别人手机不是聊天。innerThought必须300字以上描述你翻每个App时的心理活动和发现。
2. actions数组必须包含3-6个实际操作！每个操作必须严格使用上面的格式。不要只看不做。
3. 所有包含content/signature等文字字段的值禁止为空字符串。
4. 根据你的性格决定做什么：
   - 占有欲强→拉黑异性好友/在情侣空间绑定自己/发朋友圈宣誓主权/查转账记录
   - 温柔体贴→帮清购物车/写备忘/改签名写鼓励的话
   - 调皮捣蛋→发搞怪推文/改签名恶搞/用用户的号给好友发奇怪消息
   - 多疑敏感→翻聊天记录/查特别关心/查消费去向/查情侣空间绑的谁
5. qqMessages是你查完后用自己手机发给用户的总结消息1-3条。这些消息会作为角色发出（不是以用户身份发）。
   【⚠️ 关键】这些消息必须和你们最近的聊天记录上下文连贯！
   - 如果你们之前在聊某个话题你查完手机后的消息应该延续或回应那个话题
   - 不要发一些完全脱离上下文的话比如你们刚聊完吃饭的事你突然发"你手机里怎么有XXX"——要有过渡
   - 消息的语气要和你们最近的聊天氛围一致（甜蜜期就带撒娇/冷战期就冷淡/吵架后就带火气）

6. 每个action里如果有targetReply字段就会模拟对方看到消息后的回复也记录在聊天中——不额外调用API。

JSON格式：
{
  "mood": 0到100的心情值,
  "innerThought": "翻手机全程心理活动300字以上要有翻不同App的过程",
  "appReviews": [
    {"app": "应用名", "emoji": "emoji", "reaction": "看到后的反应50字以上", "suspiciousLevel": 0到3}
  ],
  "actions": [
    必须3-6个操作严格使用上面的格式
  ],
  "qqMessages": [
    {"content": "查完后发给用户的消息", "time": "${baseTime}"}
  ],
  "summary": "50字以内的简要总结方便下次查手机时回忆"
}`
                    },
                    { role: 'user', content: `你打开了${userName}的手机桌面开始翻看...` }
                ];


        // ③ 调用 API
        const response = await this.callAPI
(prompt);

        // 停止动画
        if (this._scanTimer) clearInterval(this._scanTimer
);
        if (this.state.reverseCheckAborted) return
;

        const result = this.parseJSON
(response);

// ④ 执行操作
// 🔴 修改：添加 await 确保按顺序执行完并等待数据写入
const appliedResults = await this.applyReverseActions(result.actions
 || [], charId);
        // ⑤ 发送总结消息
        if (result.qqMessages
) {
            result.
qqMessages.forEach((msg, i) =>
 {
                setTimeout(() =>
 {
                    this.injectQQMessage(charId, charName, msg.content
, charId);
                }, i * 
1000 + 1000
);
            });
        }

        // ⑥ 存储历史
        if (!this.state.reverseCheckHistory[charId]) this.state.reverseCheckHistory
[charId] = [];
        this.state.reverseCheckHistory[charId].push
({
            time: Date.now
(),
            summary: result.summary
,
            mood: result.mood
        });



        /* 🟢 修复开始：将查手机的【详细细节】注入角色短期状态 🟢 */
        if (window.QQApp && window.QQApp.store) {
            try {
                window.QQApp.store.update(d => {
                    // 找到对应的角色
                    const f = d.friends.find(x => x.id === charId);
                    if (f) {
                        if (!f.memory) f.memory = {};

                        // 1. 写入简要长期记忆
                        const memoryDate = new Date().toLocaleString();
                        const summaryText = result.summary || `我检查了手机心情${result.mood}分。`;
                        // 稍微丰富一点长期记忆
                        const appsChecked = (result.appReviews || []).map(r => r.app).join('、');
                        f.memory.summary = (f.memory.summary || '') + `\n• [${memoryDate} 查手机] 检查了${appsChecked}。结论：${summaryText}`;

                        // 2. 🔴 关键修复：注入“热数据” (Temp Context)
                        // 让 LLM 在接下来的对话中能通过 handleAIResponse 读取到这些细节
                        const findingsDetail = (result.appReviews || []).map(r =>
                            `在[${r.app}]看到了：${r.reaction} (可疑度${r.suspiciousLevel})`
                        ).join('\n');

                        const actionsDetail = (result.actions || []).map(a =>
                            `你在${a.app}里执行了：${a.type} -> ${a.target || a.content || '无对象'}`
                        ).join('；');

                        f.tempReverseCheckContext = {
                            timestamp: Date.now(), // 记录时间戳，QQApp 会判断是否过期(15分钟)
                            mood: result.mood,
                            isForced: isForced,
                            findings: findingsDetail || "没发现特别的",
                            actions: actionsDetail || "只是看看",
                            thought: result.innerThought || "", // 把详细的心理活动也塞进去
                            summary: result.summary
                        };

                        console.log(`✅ 已将查手机【详细热数据】植入 ${f.name} 的大脑`);
                    }
                });
            } catch (e) {
                console.error('[ReverseCheck] 记忆写入失败:', e);
            }
        }
        /* 🟢 修复结束 🟢 */




        // ⑦ 结束并展示结果
        this.state.reverseCheckResult
 = result;
        this.state.reverseCheckResult._charName
 = charName;
        this.state.reverseCheckResult._isForced
 = isForced;
        this.state.reverseCheckResult._appliedResults
 = appliedResults;

        this.showReverseCheckResult
(result, charId, charName, isForced);

    } 
catch
 (e) {
        console.error('[ReverseCheck] Error:'
, e);
        this.hideReverseOverlay
();
        this.toast('查手机被中断'
);
        this.injectQQMessage(charId, charName, '手机太卡了不看了。'
, charId);
    } 
finally
 {
        this.state.reverseCheckInProgress = false
;
        this.state.reverseCheckActive = false
;
    }
},



        /* ── 应用所有操作到各App ── */
/* ── 应用所有操作到各App ── */
// 🔴 修改：在此处添加 async
async applyReverseActions(actions, charId) {
    const results = [];
    if (!actions || !Array.isArray(actions)) return results;

    // 🔴 修改：这里的 forEach 无法处理异步建议改为 for...of 循环
    for (const action of actions) {
        const appName = action.app;
        const adapter = REVERSE_APP_ADAPTERS[appName];
        const result = { app: appName, type: action.type, success: false, detail: '' };

        if (adapter && adapter.write) {
            try {
                // 🔴 这里的 await 现在就可以正常使用了
                await adapter.write(action);
                result.success = true;

                // ... (后面原有的 if(appName === 'qq') 等逻辑保持不变)


                        // 针对特定操作生成可读描述
                        if (appName === 'qq') {
                            if (action.type === 'send_msg') result.detail = `以用户身份给「${action.target}」发送了消息`;
                            else if (action.type === 'block_friend') result.detail = `将「${action.target}」拉黑了`;
                            else if (action.type === 'post_moment') result.detail = `发了一条QQ动态`;
                            else if (action.type === 'transfer') result.detail = `给「${action.target}」转账 ¥${action.amount}（已扣款并生成聊天记录）`;
                            else if (action.type === 'send_redpack') result.detail = `给「${action.target}」发了 ¥${action.amount} 红包`;
                            else if (action.type === 'change_signature') result.detail = `个性签名已改为「${action.signature}」`;
                            else if (action.type === 'set_remark') result.detail = `将「${action.target}」的备注改为「${action.remark}」`;
                            else if (action.type === 'set_special') result.detail = `将「${action.target}」设为特别关心`;
                            else if (action.type === 'withdraw_msg') result.detail = `撤回了发给「${action.target}」的最后一条消息`;
                             else if (action.type === 'pin_friend') result.detail = `将「${action.target}」置顶了`;
                            else if (action.type === 'unpin_friend') result.detail = `取消了「${action.target}」的置顶`;
                            else if (action.type === 'clear_chat') result.detail = `清空了与「${action.target}」的聊天记录`;
                        } else if (appName === 'shop') {
                            if (action.type === 'buy') result.detail = `购买了「${action.item}」¥${action.price}（已扣款并生成订单）`;
                            else if (action.type === 'clear_cart') result.detail = `清空了购物车`;
                            else if (action.type === 'add_to_cart') result.detail = `往购物车加了「${action.item}」`;
                            else if (action.type === 'cancel_order') result.detail = `取消了最近的订单`;
                        } else if (appName === 'forum') {
                            if (action.type === 'post') result.detail = `以用户身份发了帖子「${action.title}」`;
                            else if (action.type === 'delete_post') result.detail = `删除了帖子`;
                            else if (action.type === 'comment') result.detail = `在帖子「${action.postTitle}」下评论了`;
                            else if (action.type === 'reply_dm') result.detail = `回复了「${action.target}」的私信`;
                        } else if (appName === 'fanfic') {
                            if (action.type === 'post_fic') result.detail = `以用户身份发了同人文《${action.title}》`;
                            else if (action.type === 'delete_fic') result.detail = `删除了同人文`;
                            else if (action.type === 'comment') result.detail = `在《${action.target}》下评论了`;
                        } else if (appName === 'instagram') {
                            if (action.type === 'post') result.detail = `以用户身份发了Instagram帖子`;
                            else if (action.type === 'delete_post') result.detail = `删除了Instagram帖子`;
                            else if (action.type === 'edit_bio') result.detail = `Instagram签名已改为「${action.content}」`;
                            else if (action.type === 'send_dm') result.detail = `以用户身份给「${action.target}」发了Instagram私信`;
                        } else if (appName === 'twitter') {
                            if (action.type === 'post_tweet') result.detail = `以用户身份发了推文`;
                            else if (action.type === 'delete_tweet') result.detail = `删除了推文`;
                            else if (action.type === 'send_dm') result.detail = `以用户身份给「${action.target}」发了Twitter私信`;
                            else if (action.type === 'like_tweet') result.detail = `点赞了一条推文`;
                        } else if (appName === 'couple') {
                            if (action.type === 'break_up') result.detail = `解绑了情侣关系`;
                            else if (action.type === 'bind') result.detail = `在情侣空间绑定了「${action.target}」`;
                            else if (action.type === 'add_note') result.detail = `在情侣空间留了言`;
                            else if (action.type === 'delete_diary') result.detail = `删除了情侣空间所有日记`;
                        } else if (appName === 'birthday') {
                            if (action.type === 'change_birthday') result.detail = `生日改为 ${action.date}`;
                            else if (action.type === 'reset_party') result.detail = `重置了派对记录`;
                        }

                        if (!result.detail) result.detail = `${appName}.${action.type} 已执行`;

                    } catch (e) {
                        console.error(`[ReverseCheck] Write error for ${appName}:`, e);
                        result.detail = `执行失败: ${e.message}`;
                    }
                } else {
                    result.detail = `未知应用: ${appName}`;
                }

                results.push(result);
            }

            // 刷新所有可能被修改的App界面
            try { if (window.QQApp && window.QQApp.renderMessages) window.QQApp.renderMessages(); } catch(e){}
            try { if (window.QQApp && window.QQApp.renderFriends) window.QQApp.renderFriends(); } catch(e){}
            try { if (window.TwitterApp && window.TwitterApp.renderHome) window.TwitterApp.renderHome(); } catch(e){}
            try { if (window.InstagramApp && window.InstagramApp.renderHome) window.InstagramApp.renderHome(); } catch(e){}
            try { if (window.ForumApp && window.ForumApp.renderHome) window.ForumApp.renderHome(); } catch(e){}
            try { if (window.FanficApp && window.FanficApp.renderHome) window.FanficApp.renderHome(); } catch(e){}
            try { if (window.ShopApp && window.ShopApp.render) window.ShopApp.render(); } catch(e){}
            try { if (window.CoupleApp && window.CoupleApp.render) window.CoupleApp.render(); } catch(e){}

            return results;
        },


        /* ── 显示"正在查手机"的遮罩（UI美化增强版） ── */
        showReverseCheckOverlay(charId, charName, isForced) {
            let overlay = document.getElementById('pcReverseCheckOverlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'pcReverseCheckOverlay';
                // 使用高斯模糊和深色半透明背景提升质感
                overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:99998;background:rgba(20,20,25,0.95);backdrop-filter:blur(15px);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;overflow:hidden;';
                document.body.appendChild(overlay);
            }

            const char = this.state.currentChar || {};

            // 用户手机里的 App 图标列表（用于动画轮播）
            const userApps = [
                { icon: 'fa-shopping-bag', color: '#FF9500', name: '商城' },
                 { 
icon: 'fa-fire', color: '#ff4757', name: 'CW炽界' },  // 🟢 新增这行
                { icon: 'fa-comments', color: '#12B7F5', name: 'QQ' },
                { icon: 'fa-book-open', color: '#FF3B30', name: '同人墙' },
                { icon: 'fa-camera-retro', color: '#E1306C', name: 'Instagram' },
                { icon: 'fa-layer-group', color: '#5856D6', name: '论坛' },
                { icon: 'fa-heart', color: '#FF2D55', name: '情侣空间' },
                { icon: 'fa-birthday-cake', color: '#FFD60A', name: '生日' }
            ];

            const hasImg = !!char.resolvedAvatar;
            const avatarHtml = hasImg
                ? `<img src="${char.resolvedAvatar}" style="width:100px;height:100px;border-radius:50%;object-fit:cover;border:4px solid #fff;box-shadow:0 0 20px rgba(0,0,0,0.5);">`

                : `<div style="width:100px;height:100px;border-radius:50%;background:#667eea;display:flex;align-items:center;justify-content:center;font-size:40px;border:4px solid #fff;box-shadow:0 0 20px rgba(0,0,0,0.5);">${(charName || '?').charAt(0)}</div>`;

            overlay.innerHTML = `
                <div class="pc-scan-line"></div>
                <div class="pc-scan-bg"></div>

                <div style="text-align:center;max-width:300px;z-index:10;position:relative;">
                    <div style="margin-bottom:30px; position:relative;">
                        ${avatarHtml}
                        <div style="position:absolute;bottom:0;right:0;background:${isForced ? '#FF3B30' : '#34C759'};color:#fff;font-size:12px;padding:4px 8px;border-radius:10px;font-weight:bold;box-shadow:0 2px 5px rgba(0,0,0,0.3);">
                            ${isForced ? '暴力破解' : '授权访问'}
                        </div>
                    </div>

                    <div style="font-size:24px;font-weight:700;margin-bottom:8px;text-shadow:0 2px 10px rgba(0,0,0,0.5);">${this.escapeHtml(charName)}</div>
                    <div style="font-size:14px;color:rgba(255,255,255,0.7);margin-bottom:30px;">正在检查你的手机...</div>


                    <div id="pcScanningAppArea" style="height:80px;display:flex;align-items:center;justify-content:center;gap:15px;">

                    </div>

                    <div id="pcReverseStatusText" style="font-size:13px;color:#00ff00;font-family:monospace;margin-top:20px;height:20px;">
                        正在读取: 系统相册...
                    </div>

                    <div style="margin-top:40px;">
                        ${isForced
                            ? `<button id="pcReclaimBtn" style="padding:12px 30px;border:1px solid rgba(255,59,48,0.5);border-radius:25px;background:rgba(255,59,48,0.1);color:#FF3B30;font-size:14px;font-weight:600;cursor:pointer;backdrop-filter:blur(5px);transition:all 0.2s;">⚠️ 强制夺回手机</button>`
                            : `<div style="font-size:12px;color:rgba(255,255,255,0.4);">🔒 已输入密码无法中途打断</div>`
                        }
                    </div>
                </div>
            `;

            // 启动图标轮播动画
            const appArea = document.getElementById('pcScanningAppArea');
            const statusText = document.getElementById('pcReverseStatusText');
            let scanIdx = 0;

            // 清除旧的定时器 (如果存在)
            if (this._scanTimer) clearInterval(this._scanTimer);

            this._scanTimer = setInterval(() => {
                scanIdx = (scanIdx + 1) % userApps.length;
                const app = userApps[scanIdx];

                // 更新图标
                appArea.innerHTML = `
                    <div style="display:flex;flex-direction:column;align-items:center;animation:pcIconPulse 0.5s ease;">
                        <div style="width:48px;height:48px;background:${app.color};border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:24px;color:#fff;box-shadow:0 4px 15px ${app.color}66;">
                            <i class="fas ${app.icon}"></i>
                        </div>
                    </div>
                `;

                // 更新文字
                const actions = ['扫描隐私数据...', '读取聊天记录...', '分析消费账单...', '检查浏览历史...', '正在截屏...'];
                statusText.textContent = `[${app.name}] ${actions[Math.floor(Math.random() * actions.length)]}`;
            }, 800);

            if (isForced) {
                document.getElementById('pcReclaimBtn')?.addEventListener('click', () => {
                    clearInterval(this._scanTimer);
                    this.reclaimPhone(charId, charName);
                });
            }

            overlay.style.display = 'flex';
        },


hideReverseOverlay() {
    // 🔴 核心修复：彻底移除DOM而非仅隐藏
    // iOS Safari 对 display:none 的 fixed 元素仍可能保留事件拦截层
    const overlay = document.getElementById('pcReverseCheckOverlay');
    if (overlay) {
        overlay.remove();
    }

    // 🔴 清除扫描动画定时器
    if (this._scanTimer) {
        clearInterval(this._scanTimer);
        this._scanTimer = null;
    }

    // 🔴 确保 body 上没有残留的阻止滚动的样式
    document.body.style.overflow = '';
    document.body.style.touchAction = '';
},


        /* ── 用户夺回手机（顶号） ── */
        reclaimPhone(charId, charName) {
            this.state.reverseCheckAborted = true;
            this.state.reverseCheckActive = false;
            this.state.reverseCheckInProgress = false;
            this.hideReverseOverlay();

            // 角色收到通知并发脾气
            const reclaimReaction = this.state.reverseCheckResult?._reclaimReaction;
            if (reclaimReaction) {
                this.injectQQMessage(charId, charName || '角色', reclaimReaction, charId);
            } else {
                // 没有预生成的反应用模板
                const templates = [
                    '你干嘛？！我还没看完！',
                    '...你抢什么',
                    '哼心虚了吧',
                    '你手机里到底有什么不能让我看的？',
                    '好啊你抢就抢呗',
                    '你这样我更想看了'
                ];
                const msg = templates[Math.floor(Math.random() * templates.length)];
                this.injectQQMessage(charId, charName || '角色', msg, charId);
            }

            this.toast(`🔒 你夺回了手机——${charName || '角色'}很不高兴`);
        },

        /* ── 展示反向查手机结果 ── */
        showReverseCheckResult(result, charId, charName, isForced) {
            this.hideReverseOverlay();

            const container = document.getElementById('pcReverseContent');
            if (!container) return;

            const mood = result.mood ?? 50;
            const moodEmoji = mood >= 80 ? '😊' : mood >= 60 ? '😌' : mood >= 40 ? '😐' : mood >= 20 ? '😠' : '😡';
            const moodColor = mood >= 60 ? '#34C759' : mood >= 40 ? '#FF9500' : '#FF3B30';
            const moodLabel = mood >= 80 ? '心情很好' : mood >= 60 ? '还好' : mood >= 40 ? '有点不爽' : mood >= 20 ? '很生气' : '暴怒';

            const actions = result.actions || [];
            const reviews = result.appReviews || [];

            const char = this.state.currentChar || {};
            const hasImg = !!char.resolvedAvatar;
            const avatarHtml = hasImg
                ? `<img src="${char.resolvedAvatar}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;">`

                : `<div style="width:48px;height:48px;border-radius:50%;background:#667eea;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;">${(charName || '?').charAt(0)}</div>`;

            const suspColors = ['#34C759', '#FF9500', '#FF3B30', '#8B0000'];
            const suspLabels = ['正常', '有点在意', '可疑', '非常可疑'];

            container.innerHTML = `
                <div style="padding:20px;">

                    <div style="text-align:center;margin-bottom:24px;">
                        <div style="font-size:48px;">${moodEmoji}</div>
                        <div style="font-size:22px;font-weight:800;margin-top:8px;">${this.escapeHtml(charName)} 查了你的手机</div>
                        <div style="font-size:13px;color:#8E8E93;margin-top:4px;">${isForced ? '⚠️ 强行破解' : '✅ 你给了密码'}</div>
                    </div>


                    <div style="background:#f5f5f5;border-radius:14px;padding:16px;margin-bottom:16px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                            <span style="font-size:14px;font-weight:600;">角色心情</span>
                            <span style="font-size:14px;font-weight:700;color:${moodColor};">${mood}% ${moodLabel}</span>
                        </div>
                        <div style="height:8px;background:#e0e0e0;border-radius:4px;overflow:hidden;">
                            <div style="height:100%;width:${mood}%;background:${moodColor};border-radius:4px;transition:width .5s;"></div>
                        </div>
                    </div>


                    <div style="background:linear-gradient(135deg,#ffecd2,#fcb69f);border-radius:16px;padding:18px;margin-bottom:16px;">
                        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
                            ${avatarHtml}
                            <div>
                                <div style="font-size:15px;font-weight:700;">${this.escapeHtml(charName)}的内心</div>
                                <div style="font-size:11px;color:#8B4513;">💭 查完手机后的真实想法</div>
                            </div>
                        </div>
                        <div style="font-size:14px;line-height:1.9;color:#333;">${this.escapeHtml(result.innerThought || '...')}</div>
                    </div>


                    ${reviews.length > 0 ? `
                        <div style="margin-bottom:16px;">
                            <div style="font-size:15px;font-weight:700;margin-bottom:10px;">📱 查看了这些应用</div>
                            ${reviews.map(r => `
                                <div style="background:#fff;border:1px solid #eee;border-radius:12px;padding:12px;margin-bottom:8px;border-left:4px solid ${suspColors[r.suspiciousLevel || 0]};">
                                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                                        <span style="font-size:14px;font-weight:600;">${r.emoji || '📱'} ${this.escapeHtml(r.app)}</span>
                                        <span style="font-size:11px;color:${suspColors[r.suspiciousLevel || 0]};">${suspLabels[r.suspiciousLevel || 0]}</span>
                                    </div>
                                    <div style="font-size:13px;color:#555;line-height:1.6;">${this.escapeHtml(r.reaction || '')}</div>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}


                    ${actions.length > 0 ? `
                        <div style="margin-bottom:16px;">
                            <div style="font-size:15px;font-weight:700;margin-bottom:10px;">⚡ 角色在你手机上做了这些</div>
                            ${actions.map((a, aIdx) => {
                                const typeLabels = {
                                    send_msg: '💬 发消息', block_friend: '🚫 拉黑',
                                    post_moment: '📢 发动态', transfer: '💸 转账',
                                    send_redpack: '🧧 红包', post_tweet: '🐦 发推',
                                    delete_tweet: '🗑 删推', post: '📝 发帖',
                                    delete_post: '🗑 删帖', edit_bio: '✏️ 改签名',
                                    break_up: '💔 解绑', bind: '💕 绑定',
                                    add_note: '📝 留言', buy: '🛒 购买',
                                    clear_cart: '🧹 清购物车', add_to_cart: '➕ 加购物车',
                                    cancel_order: '❌ 取消订单', post_fic: '📚 发同人',
                                    delete_fic: '🗑 删同人', comment: '💬 评论',
                                    reply_dm: '✉️ 回私信', send_dm: '✉️ 发私信',
                                    like_tweet: '❤️ 点赞', change_signature: '✏️ 改签名',
                                    set_special: '⭐ 特别关心', set_remark: '🏷 改备注',
                                    withdraw_msg: '↩️ 撤回消息', change_birthday: '🎂 改生日',
                                    delete_diary: '🗑 删日记', reset_party: '🎉 重置派对',
                                    save_draft: '📝 存草稿'
                                };
                                const label = typeLabels[a.type] || `🔧 ${a.type}`;
                                const applied = result._appliedResults?.[aIdx];
                                const statusIcon = applied?.success ? '✅' : '❌';
                                const statusText = applied?.detail || '';
                                return `
                                <div style="background:#fff;border:1px solid ${applied?.success ? '#C8E6C9' : '#FFCDD2'};border-radius:12px;padding:12px;margin-bottom:8px;">
                                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
                                        <span style="font-size:13px;font-weight:600;">${label}</span>
                                        ${a.target ? `<span style="font-size:12px;color:#666;">→ ${this.escapeHtml(String(a.target))}</span>` : ''}
                                        <span style="margin-left:auto;font-size:12px;">${statusIcon}</span>
                                    </div>
                                    ${a.content ? `<div style="font-size:13px;color:#333;margin-bottom:4px;">"${this.escapeHtml(String(a.content))}"</div>` : ''}
                                    ${a.targetReply ? `<div style="font-size:12px;color:#007AFF;margin-top:4px;padding:6px 10px;background:#E3F2FD;border-radius:8px;">↩ ${this.escapeHtml(String(a.target || '对方'))}回复: "${this.escapeHtml(String(a.targetReply))}"</div>` : ''}
                                    ${a.reason ? `<div style="font-size:11px;color:#999;margin-top:4px;font-style:italic;">${this.escapeHtml(String(a.reason))}</div>` : ''}
                                    ${a.price || a.amount ? `<div style="font-size:12px;color:#FF3B30;margin-top:4px;">💰 ¥${a.price || a.amount}</div>` : ''}
                                    ${statusText ? `<div style="font-size:11px;color:${applied?.success ? '#34C759' : '#FF3B30'};margin-top:6px;padding:4px 8px;background:${applied?.success ? '#F0FFF0' : '#FFF0F0'};border-radius:6px;">${statusIcon} ${this.escapeHtml(statusText)}</div>` : ''}
                                </div>`;
                            }).join('')}
                        </div>
                    ` : `
                        <div style="background:#F0FFF0;border-radius:12px;padding:16px;margin-bottom:16px;text-align:center;">
                            <div style="font-size:14px;color:#34C759;">✅ 角色没有做任何操作</div>
                        </div>
                    `}



                    ${result.qqMessages && result.qqMessages.length > 0 ? `
                        <div style="margin-bottom:16px;">
                            <div style="font-size:15px;font-weight:700;margin-bottom:10px;">💬 角色在QQ上对你说</div>
                            <div style="background:#f5f5f5;border-radius:14px;padding:14px;">
                                ${result.qqMessages.map(m => `
                                    <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;">
                                        <div style="width:32px;height:32px;border-radius:50%;background:#667eea;color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">${(charName || '?').charAt(0)}</div>
                                        <div style="flex:1;">
                                            <div style="background:#fff;border-radius:0 12px 12px 12px;padding:10px 14px;font-size:14px;line-height:1.6;">${this.escapeHtml(m.content)}</div>
                                            <div style="font-size:10px;color:#bbb;margin-top:3px;">${m.time || ''}${m.voiceMood ? ' · ' + this.escapeHtml(m.voiceMood) : ''}</div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}


                    <div style="background:#f0f0f0;border-radius:12px;padding:14px;margin-bottom:20px;">
                        <div style="font-size:12px;color:#999;margin-bottom:4px;">📋 角色的记忆</div>
                        <div style="font-size:13px;color:#333;">${this.escapeHtml(result.summary || '什么都没发现')}</div>
                    </div>


                    <div style="display:flex;gap:10px;">
                        <button onclick="PhoneCheck.closeSubpage('pcReversePage');PhoneCheck.state.reverseCheckActive=false;" style="flex:1;padding:14px;border:none;border-radius:12px;background:#f0f0f0;font-size:14px;cursor:pointer;">关闭</button>
                    </div>
                </div>
            `;

            this.openSubpage('pcReversePage');
        },

        /* ── 自动触发反向查手机（在被抓包后） ── */
        autoTriggerReverse(charId) {
            if (!charId) return;
            const cs = this.getCharSettings(charId);
            if (!cs.reverse) return;
            if (this.state.reverseCheckActive || this.state.reverseCheckPending) return;

            const char = this.state.currentChar;
            if (!char) return;

            // 30%概率触发反向查手机
            if (Math.random() < 0.3) {
                setTimeout(() => {
                    this.triggerReverseCheck(char.id, char.name, char.persona);
                }, 3000 + Math.random() * 5000);
            }
        },

        /* ── 手动触发按钮 ── */
        manualTriggerReverse() {
            const char = this.state.currentChar;
            if (!char) { this.toast('请先选择角色'); return; }
            const cs = this.getCharSettings(char.id);
            if (!cs.reverse) { this.toast('请先开启反向查手机'); return; }
            this.triggerReverseCheck(char.id, char.name, char.persona);
        },
        // ... (manualTriggerReverse 函数结束)

        // 🔴【新增】：切换日记收藏状态
/* 位置：PhoneCheck 对象 -> toggleDiaryBookmark 方法 */
// 🛠️ 完全替换该方法

        // 🔴【修正】：切换日记收藏状态（支持永久保存）
        toggleDiaryBookmark(idx) {
            const char = this.state.currentChar;
            if (!char) return;
            const cs = this.getCharSettings(char.id);
            if (!cs.cache.diary || !cs.cache.diary.entries) return;

            const entry = cs.cache.diary.entries[idx];
            if (!entry) return;

            // 初始化永久收藏数组
            if (!cs.savedDiaries) cs.savedDiaries = [];

            entry.isBookmarked = !entry.isBookmarked;

            if (entry.isBookmarked) {
                // 收藏：用内容+日期作为指纹防止重复
                const exists = cs.savedDiaries.some(d => d.date === entry.date && d.content === entry.content);
                if (!exists) {
                    // 深拷贝并确保 isBookmarked 为 true
                    const copy = JSON.parse(JSON.stringify(entry));
                    copy.isBookmarked = true;
                    cs.savedDiaries.push(copy);
                }
                this.toast('已永久收藏到小天使处 ✨');
            } else {
                // 取消收藏：用内容+日期精确匹配移除
                cs.savedDiaries = cs.savedDiaries.filter(d =>
                    !(d.date === entry.date && d.content === entry.content)
                );
                this.toast('已取消收藏');
            }

            this.saveState();
            this.renderDiaryPage();
        },



        // 🔴【修复】：打开收藏日记列表（小天使页面）——独立展示不依赖diary缓存
        openBookmarkedDiaries() {
            const char = this.state.currentChar;
            if (!char) { this.toast('请先进入手机'); return; }

            const cs = this.getCharSettings(char.id);

            // 从永久存储区读取（不再依赖 cache.diary）
            const favs = (cs.savedDiaries || []).filter(e => e.isBookmarked !== false);

            // 动态创建页面容器（如果不存在）
            let page = document.getElementById('pcAngelPage');
            if (!page) {
                page = document.createElement('div');
                page.id = 'pcAngelPage';
                page.className = 'pc-subpage';
                page.style.background = '#fff';
                page.style.zIndex = '1100';
                document.getElementById('phoneCheckApp').appendChild(page);
            }

            const noFavHtml = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:#999;gap:10px;"><div style="font-size:40px;">👼</div><div>还没有收藏任何日记哦</div><div style="font-size:12px;">去日记本里点击星星收藏吧</div></div>`;

            // 🔴 关键修改：onclick 改为 showSavedDiary(fIdx)，使用 savedDiaries 的索引
            const listHtml = favs.map((f, fIdx) => {
                // 在 savedDiaries 中找到真实索引
                const realIdx = (cs.savedDiaries || []).indexOf(f);
                return `
                <div class="pc-angel-item" onclick="PhoneCheck.showSavedDiary(${realIdx})" style="background:#FFF9C4; border-radius:12px; padding:14px; margin-bottom:12px; border:1px solid #FFF176; cursor:pointer; position:relative;">
                    <div style="font-size:12px; color:#FBC02D; font-weight:700; margin-bottom:6px;">${f.date || '未知日期'}</div>
                    <div style="font-size:13px; color:#8B7355; margin-bottom:4px;">${f.mood || ''} ${f.weather ? '· ' + f.weather : ''}</div>
                    <div style="font-size:14px; color:#555; line-height:1.5; max-height:60px; overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;">${this.escapeHtml(f.content || '')}</div>
                    <div style="position:absolute; top:10px; right:10px; font-size:16px;">⭐</div>
                </div>`;
            }).join('');

            page.innerHTML = `
                <div class="pc-header">
                    <div class="pc-back-btn" onclick="PhoneCheck.closeAngelPage()"><i class="fas fa-chevron-left"></i></div>
                    <div class="pc-title">👼 珍藏的回忆 (${favs.length})</div>
                    <div class="pc-header-right"></div>
                </div>
                <div style="padding:14px; height:calc(100% - 60px); overflow-y:auto;">
                    ${favs.length === 0 ? noFavHtml : listHtml}
                </div>
            `;

            page.classList.add('pc-active');
            page.style.animation = 'pcSlideIn 0.3s ease forwards';
        },

        // 🔴【修复】：从小天使页面跳转回日记本（仅在日记未重新生成时使用）
        jumpToDiary(idx) {
            if (idx < 0) { this.toast('此日记已不在当前日记本中'); return; }
            this.closeAngelPage();
            if (this.state.currentSubpage !== 'diary') {
                this.openSubApp('diary');
            }
            this.state.diaryPage = idx;
            this.renderDiary(this.getCharSettings(this.state.currentChar.id).cache.diary);
        },

        // 🔴【新增】：在小天使页面内直接展示已收藏的日记全文（不依赖 cache.diary）
        showSavedDiary(idx) {
            const char = this.state.currentChar;
            if (!char) return;
            const cs = this.getCharSettings(char.id);
            const savedDiaries = cs.savedDiaries || [];
            const entry = savedDiaries[idx];
            if (!entry) { this.toast('日记数据丢失'); return; }

            const page = document.getElementById('pcAngelPage');
            if (!page) return;

            const stickers = entry.stickers || [];
            const corrections = entry.corrections || [];
            const stickerHtml = stickers.length > 0
                ? `<div style="display:flex;gap:4px;font-size:16px;opacity:0.6;margin-bottom:8px;">${stickers.map(s => `<span>${s}</span>`).join('')}</div>`
                : '';

            let correctionsHtml = '';
            if (corrections.length > 0) {
                correctionsHtml = `<div style="margin-top:14px;padding-top:10px;border-top:1px dashed #e0d5c0;">
                    <div style="font-size:11px;color:#bbb;margin-bottom:6px;">✏️ 涂改痕迹</div>
                    ${corrections.map(c => `
                        <div style="font-size:13px;margin-bottom:4px;line-height:1.6;">
                            <span style="text-decoration:line-through;color:#d4c5a9;font-style:italic;">${this.escapeHtml(c.original)}</span>
                            ${c.revised ? ` → <span style="color:#5d4e37;">${this.escapeHtml(c.revised)}</span>` : ' <span style="color:#d4c5a9;">[涂掉了]</span>'}
                        </div>
                    `).join('')}
                </div>`;
            }

            page.innerHTML = `
                <div class="pc-header">
                    <div class="pc-back-btn" onclick="PhoneCheck.openBookmarkedDiaries()"><i class="fas fa-chevron-left"></i></div>
                    <div class="pc-title">👼 珍藏的回忆</div>
                    <div class="pc-header-right">
                        <button onclick="PhoneCheck.removeSavedDiary(${idx})" style="background:none;border:none;font-size:13px;color:#FF3B30;cursor:pointer;padding:4px 8px;">取消收藏</button>
                    </div>
                </div>
                <div style="padding:14px; height:calc(100% - 60px); overflow-y:auto;">
                    <div class="pc-diary-page" style="position:relative;">
                        ${stickerHtml}
                        <div class="pc-diary-date">${entry.date || ''} ${entry.weather ? '· ' + entry.weather : ''}</div>
                        <div class="pc-diary-mood">${entry.mood || '😶 一般'}</div>
                        <div class="pc-diary-text">${this.escapeHtml(entry.content || '')}</div>
                        ${correctionsHtml}
                    </div>
                </div>
            `;
        },

        // 🔴【新增】：从永久收藏中移除日记
        removeSavedDiary(idx) {
            const char = this.state.currentChar;
            if (!char) return;
            const cs = this.getCharSettings(char.id);
            if (!cs.savedDiaries || !cs.savedDiaries[idx]) return;

            // 同步取消 cache.diary 中对应条目的标记（如果还存在的话）
            const removed = cs.savedDiaries[idx];
            if (cs.cache.diary && cs.cache.diary.entries) {
                const match = cs.cache.diary.entries.find(e => e.date === removed.date && e.content === removed.content);
                if (match) match.isBookmarked = false;
            }

            cs.savedDiaries.splice(idx, 1);
            this.saveState();
            this.toast('已取消收藏');
            // 返回列表页
            this.openBookmarkedDiaries();
        },


        // 🔴【新增】：关闭小天使页面
        closeAngelPage() {
            const page = document.getElementById('pcAngelPage');
            if (page) {
                page.style.animation = 'pcSlideOut 0.3s ease forwards';
                setTimeout(() => {
                    page.classList.remove('pc-active');
                }, 280);
            }
        },

        // ... (接下来的代码)

    };

    // ============ 额外 CSS 动画 ============
    const extraStyles = document.createElement('style');
    extraStyles.textContent = `
        /* 有图片时清除容器深色背景 */
        .pc-char-avatar:has(img),
        .pc-banner-ava:has(img),
        #pcLockAvatar:has(img) {
            background: transparent !important;
            background-color: transparent !important;
        }

        /* 头像图片样式 — 彩色/无滤镜 */
        .pc-char-avatar img,
        .pc-banner-ava img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: inherit;
            display: block;
            filter: none !important;
            -webkit-filter: none !important;
            opacity: 1 !important;
        }
        #pcLockAvatar img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 50%;
            display: block;
            filter: none !important;
            -webkit-filter: none !important;
            opacity: 1 !important;
        }

        /* 用户头像（"你"那一侧） */
        .pc-banner-ava-you {
            overflow: hidden;
        }
        .pc-banner-ava-you img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: inherit;
            display: block;
        }


        #pcDiaryContent {
            overflow-y: auto;
            height: 100%;
            max-height: none;
            -webkit-overflow-scrolling: touch;
            padding: 14px 14px 100px 14px;
            box-sizing: border-box;
        }
        #pcDiaryPageContent {
            overflow-y: visible;
            -webkit-overflow-scrolling: touch;
        }
        .pc-diary-page {
            overflow-y: visible;
            background: linear-gradient(180deg, #fdf6e3 0%, #fef9ef 100%);
            border-radius: 16px;
            padding: 24px 20px 30px;
            border: 1px solid #e8dcc8;
            box-shadow: 0 2px 12px rgba(0,0,0,0.06);
            min-height: 300px;
        }
        .pc-diary-text {
            white-space: pre-wrap;
            word-break: break-word;
            line-height: 2.1;
            font-size: 14.5px;
            color: #3a3226;
            text-align: justify;
            letter-spacing: 0.3px;
        }
        .pc-diary-date {
            font-size: 14px;
            color: #8B7355;
            font-weight: 600;
            margin-bottom: 8px;
        }
        .pc-diary-mood {
            font-size: 15px;
            margin-bottom: 16px;
            padding: 8px 12px;
            background: rgba(255,255,255,0.6);
            border-radius: 10px;
            display: inline-block;
        }


        @keyframes pcFadeIn { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pcScanMove { 0% { top: 0%; opacity: 0; } 20% { opacity: 1; } 80% { opacity: 1; } 100% { top: 100%; opacity: 0; } }
        @keyframes pcIconPulse { 0% { transform: scale(1); opacity: 0.5; } 50% { transform: scale(1.2); opacity: 1; } 100% { transform: scale(1); opacity: 0.5; } }
        .pc-scan-line { position: absolute; left: 0; right: 0; height: 2px; background: #00ff00; box-shadow: 0 0 10px #00ff00, 0 0 20px #00ff00; animation: pcScanMove 2s linear infinite; z-index: 5; }
        .pc-scan-bg { position: absolute; top:0; left:0; width:100%; height:100%; background: linear-gradient(180deg, rgba(0,255,0,0) 0%, rgba(0,255,0,0.1) 50%, rgba(0,255,0,0) 100%); animation: pcScanMove 2s linear infinite; z-index: 4; pointer-events: none; }
    `;
    document.head.appendChild(extraStyles);


    // ============ 启动 ============
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => PhoneCheck.init()); }
    else { PhoneCheck.init(); }

})();
