/*
 * =========================================================================
 * 游戏大厅 & 狼人杀 核心引擎 (GameLobby & Werewolf Engine) - 完整版
 * =========================================================================
 * 包含：Dock劫持、胶囊卡片UI、传统25种/娱乐25种完整狼人杀框架、QQ互通与记忆
 */

class GameLobbyApp {
    constructor() {
        this.initDOM();

        // 狼人杀 50 种数据字典

        this.modes = {
            traditional: [
                { id: 'classic', name: '经典局', desc: '狼人+村民+预言家+女巫+猎人基础配置', roles: ['wolf','villager','seer','witch','hunter'] },
                { id: 'guard', name: '守卫局', desc: '加入守卫可夜间保护一人', roles: ['wolf','villager','seer','witch','hunter','guard'] },
                { id: 'idiot', name: '白痴局', desc: '被投票出局后翻牌免死但失去投票权', roles: ['wolf','villager','seer','witch','hunter','idiot'] },
                { id: 'elder', name: '长老局', desc: '需被狼人杀两次才会死', roles: ['wolf','villager','seer','witch','elder'] },
                { id: 'halfblood', name: '混血儿局', desc: '混血儿每晚认一个阵营归属最后认的阵营', roles: ['wolf','villager','seer','halfblood'] },
                { id: 'thief', name: '盗贼局', desc: '开局从两张多余身份牌中选一张', roles: ['wolf','villager','seer','thief'] },
                { id: 'cupid', name: '丘比特局', desc: '首夜连一对情侣一方死另一方殉情', roles: ['wolf','villager','seer','cupid'] },
                { id: 'piper', name: '吹笛人局', desc: '第三方阵营全部被迷则吹笛人胜', roles: ['wolf','villager','seer','piper'] },
                { id: 'wolf_brother', name: '狼兄弟局', desc: '两只狼互相知晓身份其余狼不知', roles: ['wolf_brother','wolf','villager','seer'] },
                { id: 'white_wolf', name: '白狼王局', desc: '白狼王死亡时可带走一人', roles: ['white_wolf','wolf','villager','seer','witch'] },
                { id: 'wolf_beauty', name: '狼美人局', desc: '每晚可魅惑一人使其沉默', roles: ['wolf_beauty','wolf','villager','seer'] },
                { id: 'gargoyle', name: '石像鬼局', desc: '预言家查验显示好人', roles: ['gargoyle','wolf','villager','seer'] },
                { id: 'knight', name: '骑士局', desc: '白天决斗翻验身份', roles: ['wolf','villager','seer','knight'] },
                { id: 'demon_hunter', name: '猎魔人局', desc: '带银弹死亡时指定一人同归于尽', roles: ['wolf','villager','demon_hunter'] },
                { id: 'medium', name: '通灵师局', desc: '可查看已死角色身份牌', roles: ['wolf','villager','medium'] },
                { id: 'crow', name: '乌鸦局', desc: '诅咒一人次日多一票', roles: ['wolf','villager','crow'] },
                { id: 'fox', name: '狐狸局', desc: '嗅探三人组若含狼则保留能力否则失去', roles: ['wolf','villager','fox'] },
                { id: 'two_face', name: '两面派局', desc: '中途可切换一次阵营', roles: ['wolf','villager','two_face'] },
                { id: 'scapegoat', name: '替罪羊局', desc: '平票时替罪羊自动出局', roles: ['wolf','villager','scapegoat'] },
                { id: 'mute_elder', name: '禁言长老局', desc: '死于非狼时好人失去技能', roles: ['wolf','villager','mute_elder'] },
                { id: 'three_wolves', name: '三狼局', desc: '节奏更快适合大房间', roles: ['wolf','wolf','wolf','villager','villager','seer'] },
                { id: 'standard_9', name: '预女猎守标准局', desc: '9人局经典神职配置', roles: ['wolf','villager','seer','witch','hunter','guard'] },
                { id: 'standard_12', name: '12人标准局', desc: '4狼4神4民', roles: ['wolf','villager','seer','witch','hunter','guard'] },
                { id: 'slaughter_all', name: '屠城局', desc: '狼人需杀光所有人获胜', rules: ['slaughter_all'] },
                { id: 'slaughter_edge', name: '屠边局', desc: '狼人需杀光神职或平民获胜', rules: ['slaughter_edge'] }
            ],
            entertainment: [
                { id: 'undercover', name: '谁是卧底', desc: '每个人发一个词' },
                { id: 'emoji_only', name: '狼人杀+表情包', desc: 'AI必须使用颜文字/表情包交流' },
                { id: 'speed_30s', name: '限时快语局', desc: 'AI说话极其简短控制在30字' },
                { id: 'hidden_vote', name: '匿名投票局', desc: '不公布谁投了谁' },
                { id: 'last_words', name: '遗言模式', desc: '淘汰可发表演讲8句以内' },
                { id: 'reverse_skills', name: '反转局', desc: '狼刀好人拿好人药狼人拿' },
                { id: 'all_seer', name: '全员预言家', desc: '所有人都可以验人但只有一真' },
                { id: 'drunk_mode', name: '醉酒模式', desc: '技能30%失败', rules: ['drunk'] },
                { id: 'blood_moon', name: '血月模式', desc: '每两轮双狼刀' },
                { id: 'revive_match', name: '复活赛', desc: '满3死人可以拉1个回来' },
                { id: 'swap_roles', name: '身份互换局', desc: '第三晚全员打乱身份' },
                { id: 'double_face', name: '双面人局', desc: '每人拿两张牌选其一玩' },
                { id: 'no_gods', name: '无神局', desc: '没有神职纯推' },
                { id: 'all_wolves', name: '全狼局', desc: '每个人都以为自己是唯一狼' },
                { id: 'doomsday', name: '末日局', desc: '每过一轮随机灾难死一个' },
                { id: 'detective', name: '侦探模式', desc: '玩家是侦探可以指认决定谁死' },
                { id: 'extreme_rp', name: '角色扮演强化', desc: '必须极度符合人设说话否则暴毙' },
                { id: 'fog_camp', name: '阵营迷雾', desc: '不知道好狼比例' },
                { id: 'secret_word', name: '语音暗示局', desc: '说话必须带指定词语' },
                { id: 'sheriff_elect', name: '警长竞选', desc: '首轮选警长1.5票' },
                { id: 'double_sheriff', name: '双警长局', desc: '两名警长各1.5票' },
                { id: 'night_chat', name: '夜聊模式', desc: '狼人商量杀谁过程全透明可见' },
                { id: 'good_kill', name: '好人也能杀', desc: '好人晚上也能商量弄死一个人' },
                { id: 'ai_commentary', name: 'AI 解说局', desc: '死掉的人化身上帝视角吐槽解说' },
                { id: 'easter_eggs', name: '彩蛋局', desc: '随时掉陨石砸死狼人或村民' }
            ]
        };

        this.currentGame = null;
    }

    /* ------------------------------------------------------------------
     * DOM 与 界面初始化
     * ------------------------------------------------------------------ */





    initDOM() {
        const style = document.createElement('style');
        style.innerHTML = `
            /* 老板这是专为您打造的高级弹性布局防遮挡适配 */
            #gameLobbyApp {
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: linear-gradient(135deg, #1A0B2E, #2B1554);
                color: #fff; z-index: 10000; overflow: hidden; /* 防止双重滚动条 */
                display: none; flex-direction: column;
                font-family: 'PingFang SC', sans-serif;
                --gl-safe-top: env(safe-area-inset-top, 0px);
                --gl-safe-bottom: env(safe-area-inset-bottom, 0px);
                box-sizing: border-box;
            }
            /* 当系统通过JS强行拉起时优雅地转换为弹性全屏机制 */
            #gameLobbyApp[style*="display: block"] {
                display: flex !important;
            }
            /* 冻结头部防止列表拉长时使其变形 */
            .gl-header {
                padding: 15px; display: flex; align-items: center;
                padding-top: calc(15px + var(--gl-safe-top));
                background: rgba(0,0,0,0.2); backdrop-filter: blur(10px);
                position: sticky; top: 0; z-index: 100; flex-shrink: 0;
                box-sizing: border-box;
            }
            .gl-close-btn { background: none; border: none; color: #fff; font-size: 20px; cursor: pointer; }
            .gl-title { flex: 1; text-align: center; font-size: 18px; font-weight: bold; margin-right: 20px;}

            /* 为所有长列表注入柔性容器以及针对移动端的绝对防遮挡安全距离 */
            .gl-capsule-list, .gl-setup, .ww-board {
                flex: 1; overflow-y: auto; padding: 20px;
                padding-bottom: calc(100px + var(--gl-safe-bottom));
                min-height: 0;
                box-sizing: border-box;
            }

            .gl-capsule-list { display: flex; flex-direction: column; gap: 15px; }
            .gl-capsule {
                background: linear-gradient(90deg, #FF9A9E, #FECFEF);
                border-radius: 30px; padding: 15px 20px; display: flex; align-items: center;
                box-shadow: 0 4px 15px rgba(255,154,158,0.3); color: #333; cursor: pointer;
                transition: transform 0.2s;
            }
            .gl-capsule:active { transform: scale(0.96); }
            .gl-c-icon { font-size: 34px; margin-right: 15px; }
            .gl-c-info h3 { margin: 0 0 5px 0; font-size: 18px; color: #111;}
            .gl-c-info p { margin: 0; font-size: 12px; color: #444;}
            .gl-setup-section { margin-bottom: 25px; }
            .gl-setup-title { font-size: 14px; color: #FF9A9E; margin-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 5px;}
            .gl-mode-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
            .gl-mode-btn {
                background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.2);
                color: #fff; border-radius: 10px; padding: 10px; text-align: left;
                cursor: pointer; display: flex; flex-direction: column; gap: 5px;
            }
            .gl-mode-btn.active { background: rgba(255,154,158,0.2); border-color: #FF9A9E; }
            .gl-mode-btn strong { font-size: 14px; }
            .gl-mode-btn span { font-size: 10px; color: rgba(255,255,255,0.5); }
            .gl-player-slider { width: 100%; accent-color: #FF9A9E; margin-top: 10px;}

            .ww-status-bar { display: flex; justify-content: space-between; background: rgba(0,0,0,0.3); padding: 10px; border-radius: 10px; margin-bottom: 15px;}
            .ww-players-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 15px;}
            .ww-player-card {
                background: rgba(255,255,255,0.1); border-radius: 10px; padding: 10px;
                text-align: center; position: relative; border: 2px solid transparent; transition: all 0.3s;
            }
            .ww-player-card.dead { filter: grayscale(1); opacity: 0.5; }
            .ww-player-card.me { border-color: #FF9A9E; }
            .ww-player-card.speaking { box-shadow: 0 0 15px #FF9A9E; transform: scale(1.05); z-index: 5; border-color: #FF9A9E; }
            .ww-player-card.selectable { cursor: pointer; animation: pulse 1.5s infinite; }
            @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(255, 154, 158, 0.7); } 70% { box-shadow: 0 0 0 10px rgba(255, 154, 158, 0); } 100% { box-shadow: 0 0 0 0 rgba(255, 154, 158, 0); } }

            .ww-avatar { width: 40px; height: 40px; border-radius: 50%; background: #555; margin: 0 auto 5px; display: flex; align-items: center; justify-content: center; font-size: 18px;}
            .ww-name { font-size: 12px; margin-bottom: 2px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;}
            .ww-role { font-size: 10px; color: #FF9A9E; }
            .ww-chat-box { background: rgba(0,0,0,0.2); border-radius: 10px; height: 300px; padding: 10px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;}
            .ww-message { display: flex; gap: 10px; font-size: 13px;}
            .ww-msg-avatar { width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0; background: #666; display:flex; align-items:center; justify-content:center;}
            .ww-msg-content { background: rgba(255,255,255,0.1); padding: 8px 12px; border-radius: 15px 15px 15px 0; max-width: 80%; line-height: 1.4;}
            .ww-msg-name { font-size: 10px; color: rgba(255,255,255,0.5); margin-bottom: 2px;}
            .ww-sys-msg { text-align: center; color: #FF9A9E; font-size: 12px; margin: 5px 0; padding: 5px; background: rgba(255,154,158,0.1); border-radius: 10px;}

            /* 为所有界面的悬浮动作底栏加入物理级安全距离防按键阻挡 */
            .ww-actions {
                position: fixed !important; bottom: 0; left: 0; right: 0;
                background: #1A0B2E; display: flex; gap: 10px; z-index: 20000;
                border-top: 1px solid rgba(255,255,255,0.1);
                padding: 15px 15px calc(15px + var(--gl-safe-bottom)) 15px;
                box-sizing: border-box;
            }
            .gl-primary-btn { flex: 1; background: linear-gradient(90deg, #FF9A9E, #FECFEF); border: none; border-radius: 20px; color: #111; font-weight: bold; padding: 12px; cursor: pointer;}
            .gl-primary-btn:active { transform: scale(0.98); }
                        /* ================= 飞行棋专属绝美UI样式 ================= */
            .ld-setup-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 10px; }
            .ld-btn { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.2); color: #fff; padding: 10px; border-radius: 10px; cursor: pointer; text-align: center; font-size: 13px; transition: all 0.2s; }
            .ld-btn.active { background: rgba(255,154,158,0.2); border-color: #FF9A9E; color: #FF9A9E; font-weight: bold; }
            .ld-select { width: 100%; padding: 8px; background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.2); color: #fff; border-radius: 8px; margin-top: 5px; outline: none; }
            .ld-board-list { display: flex; flex-direction: column; gap: 10px; max-height: 200px; overflow-y: auto; }
            .ld-board-item { background: linear-gradient(135deg, rgba(255,255,255,0.1), rgba(0,0,0,0.3)); padding: 15px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center; cursor: pointer; }
            .ld-board-item.active { border-color: #FF9A9E; box-shadow: 0 0 10px rgba(255,154,158,0.3); }
            /* 预留第二阶段游戏棋盘样式 */
            .ld-board { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; background: rgba(0,0,0,0.4); padding: 10px; border-radius: 15px; }
            .ld-cell { background: rgba(255,255,255,0.05); border-radius: 8px; aspect-ratio: 1; display: flex; align-items: center; justify-content: center; position: relative; font-size: 10px; text-align: center; color: rgba(255,255,255,0.7); border: 1px solid rgba(255,255,255,0.1); }
            .ld-cell.event { border-color: #FFD700; color: #FFD700; background: rgba(255, 215, 0, 0.1); }
            /* ================= 自定义游戏 专属极简黑白高级UI ================= */
            .cg-app-bg { background: #0a0a0a !important; }

            /* 论坛体美化 */
            .cg-forum-post {
                background: #111; border: 1px solid #333; border-radius: 4px; margin: 12px 0; padding: 0; font-family: 'Noto Sans SC', 'PingFang SC', sans-serif; overflow: hidden;
            }
            .cg-forum-header {
                background: #1a1a1a; padding: 10px 15px; border-bottom: 1px solid #222; display: flex; justify-content: space-between; align-items: center;
            }
            .cg-forum-header .floor { color: #666; font-size: 11px; }
            .cg-forum-header .username { color: #888; font-size: 12px; font-weight: bold; }
            .cg-forum-header .time { color: #444; font-size: 10px; }
            .cg-forum-body { padding: 15px; color: #ccc; font-size: 14px; line-height: 1.8; letter-spacing: 0.5px; }
            .cg-forum-footer { padding: 8px 15px; border-top: 1px solid #1a1a1a; display: flex; gap: 15px; }
            .cg-forum-footer span { color: #555; font-size: 11px; cursor: pointer; }
            .cg-forum-footer span:hover { color: #999; }
            .cg-forum-title-bar {
                background: #0f0f0f; border-bottom: 2px solid #222; padding: 12px 15px; margin-bottom: 5px;
            }
            .cg-forum-title-bar h3 { margin: 0; color: #e0e0e0; font-size: 15px; font-weight: bold; letter-spacing: 1px; }
            .cg-forum-title-bar .sub { color: #555; font-size: 11px; margin-top: 4px; }

            /* 微信消息体美化 */
            .cg-wx-container { background: #111; padding: 10px 12px; }
            .cg-wx-msg { display: flex; gap: 10px; margin: 10px 0; align-items: flex-start; }
            .cg-wx-msg.self { flex-direction: row-reverse; }
            .cg-wx-avatar { width: 36px; height: 36px; border-radius: 4px; flex-shrink: 0; overflow: hidden; background: #333; display: flex; align-items: center; justify-content: center; font-size: 14px; color: #888; }
            .cg-wx-bubble {
                max-width: 70%; padding: 10px 14px; border-radius: 4px; font-size: 14px; line-height: 1.6; position: relative; word-break: break-word;
            }
            .cg-wx-msg:not(.self) .cg-wx-bubble { background: #1e1e1e; color: #d4d4d4; border: 1px solid #2a2a2a; }
            .cg-wx-msg.self .cg-wx-bubble { background: #2d5a27; color: #e8e8e8; border: 1px solid #3a7a33; }
            .cg-wx-name { font-size: 10px; color: #666; margin-bottom: 3px; }
            .cg-wx-time { font-size: 10px; color: #444; text-align: center; margin: 15px 0 5px; }
            .cg-wx-sys { text-align: center; font-size: 11px; color: #555; background: rgba(255,255,255,0.03); padding: 4px 12px; border-radius: 4px; margin: 8px auto; display: inline-block; }
            .cg-wx-topbar {
                background: #0d0d0d; padding: 10px 15px; border-bottom: 1px solid #222; display: flex; align-items: center; gap: 10px;
            }
            .cg-wx-topbar .title { color: #ccc; font-size: 14px; font-weight: bold; flex: 1; text-align: center; }

            /* 电子显示屏 / 终端体美化 */
            .cg-terminal-block {
                background: #050505; border: 1px solid #1a1a1a; border-radius: 2px; margin: 12px 0; padding: 15px; font-family: 'Courier New', 'Fira Code', monospace; position: relative; overflow: hidden;
            }
            .cg-terminal-block::before {
                content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px;
                background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
                animation: cg-scanline 3s linear infinite;
            }
            @keyframes cg-scanline { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
            .cg-terminal-header { display: flex; justify-content: space-between; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid #1a1a1a; }
            .cg-terminal-header .tag { color: #444; font-size: 10px; text-transform: uppercase; letter-spacing: 2px; }
            .cg-terminal-header .status { color: #333; font-size: 10px; }
            .cg-terminal-header .status::before { content: '●'; color: #2d5a27; margin-right: 5px; }
            .cg-terminal-text { color: #999; font-size: 13px; line-height: 1.8; letter-spacing: 0.8px; }
            .cg-terminal-text .highlight { color: #e0e0e0; font-weight: bold; }
            .cg-terminal-text .warn { color: #8a6d3b; }
            .cg-terminal-text .error { color: #a94442; }
            .cg-terminal-text .sys { color: #555; font-style: italic; }
            .cg-terminal-cursor { display: inline-block; width: 8px; height: 14px; background: #666; animation: cg-blink 1s step-end infinite; vertical-align: middle; margin-left: 3px; }
            @keyframes cg-blink { 50% { opacity: 0; } }
            .cg-terminal-prompt { color: #555; }
            .cg-terminal-prompt::before { content: '> '; color: #333; }

            /* 纯小说体美化 */
            .cg-novel-block {
                background: #0c0c0c; border-left: 2px solid #222; margin: 15px 0; padding: 18px 20px; font-family: 'Noto Serif SC', 'STSong', serif;
            }
            .cg-novel-text { color: #b0b0b0; font-size: 15px; line-height: 2; letter-spacing: 1px; text-align: justify; text-indent: 2em; }
            .cg-novel-divider { text-align: center; color: #333; margin: 20px 0; font-size: 12px; letter-spacing: 8px; }
            .cg-novel-chapter { color: #777; font-size: 12px; font-weight: bold; letter-spacing: 3px; margin-bottom: 15px; text-transform: uppercase; }

            /* 通用剧情内嵌组件 */
            .cg-embed-note {
                background: #0e0e0e; border: 1px dashed #2a2a2a; padding: 12px 15px; margin: 10px 0; border-radius: 2px;
            }
            .cg-embed-note .label { color: #555; font-size: 10px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 6px; }
            .cg-embed-note .content { color: #999; font-size: 13px; line-height: 1.6; }

            .cg-embed-broadcast {
                background: linear-gradient(90deg, #0a0a0a, #111, #0a0a0a); border-top: 1px solid #222; border-bottom: 1px solid #222;
                padding: 10px 15px; margin: 10px 0; text-align: center;
            }
            .cg-embed-broadcast .text { color: #777; font-size: 12px; letter-spacing: 2px; }

            .cg-embed-screen {
                background: #000; border: 2px solid #1a1a1a; border-radius: 3px; padding: 15px; margin: 12px 0;
                box-shadow: 0 0 15px rgba(0,0,0,0.8), inset 0 0 30px rgba(0,0,0,0.5);
            }
            .cg-embed-screen .screen-header { color: #333; font-size: 9px; letter-spacing: 3px; text-transform: uppercase; margin-bottom: 8px; text-align: right; }
            .cg-embed-screen .screen-content { color: #aaa; font-size: 14px; line-height: 1.7; font-family: 'Courier New', monospace; }

            .cg-embed-letter {
                background: #0d0d0d; border: 1px solid #1a1a1a; padding: 20px; margin: 12px 0; position: relative;
            }
            .cg-embed-letter::before { content: '✉'; position: absolute; top: 8px; right: 12px; color: #222; font-size: 16px; }
            .cg-embed-letter .from { color: #555; font-size: 11px; margin-bottom: 10px; font-style: italic; }
            .cg-embed-letter .body { color: #999; font-size: 14px; line-height: 1.8; font-family: 'Noto Serif SC', serif; }

            .cg-embed-diary {
                background: #0b0b0b; border-left: 3px solid #2a2a2a; padding: 15px 18px; margin: 12px 0;
            }
            .cg-embed-diary .date { color: #444; font-size: 11px; font-weight: bold; letter-spacing: 2px; margin-bottom: 8px; }
            .cg-embed-diary .entry { color: #888; font-size: 14px; line-height: 1.8; font-style: italic; }

            /* 自定义游戏设置页通用 */
            .cg-setup-card {
                background: #111; border: 1px solid #222; border-radius: 6px; padding: 18px; margin-bottom: 15px; transition: all 0.2s;
            }
            .cg-setup-card:hover { border-color: #444; }
            .cg-setup-label { color: #888; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px; }
            .cg-setup-input {
                width: 100%; padding: 12px; background: #0a0a0a; border: 1px solid #222; color: #ccc; border-radius: 4px; font-size: 14px; outline: none; font-family: 'PingFang SC', sans-serif; transition: border-color 0.2s;
            }
            .cg-setup-input:focus { border-color: #555; }
            .cg-setup-textarea { resize: none; min-height: 80px; line-height: 1.6; }
            .cg-setup-select { appearance: none; cursor: pointer; background-image: url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1L5 5L9 1' stroke='%23666' stroke-width='1.5'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; padding-right: 30px; }
            .cg-chip { display: inline-block; padding: 6px 14px; border: 1px solid #333; border-radius: 20px; color: #888; font-size: 12px; cursor: pointer; margin: 4px; transition: all 0.2s; background: #0a0a0a; }
            .cg-chip.active { border-color: #888; color: #fff; background: #1a1a1a; }
            .cg-chip:active { transform: scale(0.95); }
            .cg-btn-primary {
                width: 100%; padding: 14px; background: #fff; color: #000; border: none; border-radius: 4px; font-size: 15px; font-weight: bold; cursor: pointer; letter-spacing: 1px; transition: all 0.2s;
            }
            .cg-btn-primary:active { transform: scale(0.98); background: #e0e0e0; }
            .cg-btn-secondary {
                width: 100%; padding: 12px; background: transparent; color: #888; border: 1px solid #333; border-radius: 4px; font-size: 13px; cursor: pointer; transition: all 0.2s;
            }
            .cg-btn-secondary:hover { border-color: #666; color: #ccc; }
            .cg-divider { border: none; border-top: 1px solid #1a1a1a; margin: 20px 0; }

            /* 自定义游戏 游玩界面 */
            .cg-game-header {
                background: #0a0a0a; padding: 12px 15px; border-bottom: 1px solid #1a1a1a; display: flex; align-items: center; gap: 12px; flex-shrink: 0; z-index: 10;
            }
            .cg-game-title { flex: 1; color: #ccc; font-size: 14px; font-weight: bold; letter-spacing: 1px; text-align: center; }
            .cg-game-log {
                flex: 1 1 0%; min-height: 0; overflow-y: auto; padding: 15px; padding-bottom: calc(200px + env(safe-area-inset-bottom, 20px));
                background: #0a0a0a; scroll-behavior: smooth; -webkit-overflow-scrolling: touch;
            }
            .cg-game-actions {
                position: fixed !important; bottom: 0; left: 0; right: 0; background: #0a0a0a; border-top: 1px solid #1a1a1a;
                padding: 12px 15px calc(12px + env(safe-area-inset-bottom, 0px)) 15px; z-index: 20000;
                display: flex; flex-direction: column; gap: 10px;
            }
            .cg-game-input {
                width: 100%; height: 70px; background: #111; border: 1px solid #222; color: #ccc; border-radius: 4px; padding: 12px; resize: none; font-size: 14px; font-family: 'PingFang SC', sans-serif; outline: none; line-height: 1.5;
            }
            .cg-game-input:focus { border-color: #444; }
            .cg-game-btns { display: flex; gap: 10px; }
            .cg-status-pill {
                display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 10px; letter-spacing: 1px; border: 1px solid #222; color: #666;
            }

        `;
        document.head.appendChild(style);

        this.appDiv = document.createElement('div');
        this.appDiv.id = 'gameLobbyApp';
        document.body.appendChild(this.appDiv);
    }


    /* ------------------------------------------------------------------
     * 界面导航
     * ------------------------------------------------------------------ */

    openLobby() {
        this.appDiv.style.display = 'block';
        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="closeLobbyBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">游戏大厅</div>
            </div>
            <div class="gl-capsule-list">
                <div class="gl-capsule" id="enterWerewolfBtn">
                    <div class="gl-c-icon">🐺</div>
                    <div class="gl-c-info">
                        <h3>1. 狼人杀 (AI对战版)</h3>
                        <p>支持50种规则模式 · 智能发言推理系统</p>
                    </div>
                </div>

                <div class="gl-capsule" id="enterLudoBtn">
                    <div class="gl-c-icon">✈️</div>
                    <div class="gl-c-info">
                        <h3>2. 飞行棋 (线上/线下互通)</h3>
                        <p>支持自定义棋盘与全视角深度互动</p>
                    </div>
                </div>

                <div class="gl-capsule" id="enterCoupleBtn">
                    <div class="gl-c-icon">💕</div>
                    <div class="gl-c-info">
                        <h3>3. 情侣问答 (暧昧互撩)</h3>
                        <p>高度定制拷问题库 · 带惩罚拉扯与潜层记忆</p>
                    </div>
                </div>


                <div class="gl-capsule" id="enterTruthDareBtn" style="filter: grayscale(1); opacity: 0.7;">
                    <div class="gl-c-icon">🎭</div>
                    <div class="gl-c-info"><h3>4. 真心话大冒险</h3><p>开发中敬请期待...</p></div>
                </div>

                <div class="gl-capsule" id="enterTurtleBtn" style="filter: grayscale(1); opacity: 0.7;">
                    <div class="gl-c-icon">🐢</div>
                    <div class="gl-c-info"><h3>5. 海龟汤</h3><p>开发中敬请期待...</p></div>
                </div>

                <div class="gl-capsule" id="enterFutureBtn" style="filter: grayscale(1); opacity: 0.7;">
                    <div class="gl-c-icon">⏳</div>
                    <div class="gl-c-info"><h3>6. 未来</h3><p>跨越时间线的跨维对话 (开发中...)</p></div>
                </div>
                               
<div class="gl-capsule" id="enterDrawGuessBtn" style="background: linear-gradient(90deg, #FFF9C4, #FFF176);">
                    <div class="gl-c-icon">🎨</div>
                    <div class="gl-c-info"><h3 style="color:#F57F17;">7. 你画我猜 (1V1)</h3><p style="color:#F57F17;">QQ级短对话陪伴·文字拼图与默契双向测试</p></div>
                </div>
                <div class="gl-capsule" id="enterCustomGameBtn" style="background: linear-gradient(90deg, #e0e0e0, #f5f5f5);">

                    <div class="gl-c-icon" style="filter: grayscale(1);">🌐</div>
                    <div class="gl-c-info"><h3 style="color:#111;">8. 自定义文游 (无限沙盒)</h3><p style="color:#333;">自建世界观 · 沉浸式论坛/微信/终端多风格美化</p></div>
                </div>
</div>
        `;
        document.getElementById('closeLobbyBtn').onclick = () => {
            this.appDiv.style.display = 'none';
            if (window.showPage) window.showPage('homeScreen');
            // 确保主屏幕一定会回来
            const home = document.getElementById('homeScreen');
            if(home) home.style.display = 'block';
        };

        // 目前狼人杀已有逻辑先挂载狼人杀的点击事件
        document.getElementById('enterWerewolfBtn').onclick = () => this.showWerewolfSetup();

        // 飞行棋专属入口绑定
        document.getElementById('enterLudoBtn').onclick = () => this.showLudoSetup();
     
// 情侣问答专属入口绑定
        const coupleBtn = document.getElementById('enterCoupleBtn'
);
        if (coupleBtn) coupleBtn.onclick = () => this.showCoupleSetup
();

    
            
// 🎭 真心话大冒险 专属入口解除封印与绑定
        const tdBtn = document.getElementById('enterTruthDareBtn'
);
        if
 (tdBtn) {
            tdBtn.
style.filter = 'none'
;
            tdBtn.
style.opacity = '1'
;
            tdBtn.
querySelector('p').innerText = '疯狂决胜局 · 真心话与大冒险惩罚全纪录'
;
            tdBtn.
onclick = () => this.showTruthDareSetup
();
        }
        // 🐢 海龟汤 专属入口解除封印与绑定
const turtleBtn = document.getElementById('enterTurtleBtn');
if (turtleBtn) {
    turtleBtn.style.filter = 'none';
    turtleBtn.style.opacity = '1';
    turtleBtn.querySelector('p').innerText = '深海悬疑推理 · 沉浸式情境解谜';
    turtleBtn.onclick = () => this.showTurtleSetup();
}
        // ⏳ 未来模式 专属入口解除封印与绑定
        const futureBtn = document.getElementById('enterFutureBtn');
        if (futureBtn) {
            futureBtn.style.filter = 'none';
            futureBtn.style.opacity = '1';
            futureBtn.querySelector('p').innerText = '跨越时间线 · 窥探光阴尽头的回响';
            futureBtn.onclick = () => this.showFutureSetup();
        }

        
// 🎨 你画我猜 专属入口绑定
        const dgBtn = document.getElementById('enterDrawGuessBtn'
);
        if
 (dgBtn) {
            dgBtn.
onclick = () => this.showDrawGuessSetup
();
        }
                // 🌐 自定义文游 专属入口绑定
        const cgBtn = document.getElementById('enterCustomGameBtn');
        if (cgBtn) {
            cgBtn.onclick = () => this.showCustomGameSetup();
        }

    }


// ========== 需要修改的代码：qq.js (狼人杀相关修正) ==========
// 📍 位置：GameLobbyApp 类的 showWerewolfSetup 方法
// 🛠️ 作用：提取最新QQ好友的真实头像进行数据打通

// [查找以下代码并完全替换 showWerewolfSetup 方法]
    async showWerewolfSetup() {
        let friends = [];
        try {
            if (window.getLatestQQData) {
                const qqData = await window.getLatestQQData();
                friends = qqData.friends || [];
            }
        } catch (e) {}

        // 🔴 互通增加属性：在这里塞入 data-avatar，打通头像
        let friendOptions = friends.map(f => `
            <label style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
                <input type="checkbox" class="ww-friend-check" value="${f.id}" data-name="${f.name}" data-persona="${f.persona}" data-avatar="${f.avatar || ''}">
                ${f.name}
            </label>
        `).join('');

        if(friends.length === 0){
            friendOptions = `暂无QQ好友系统将全部使用AI虚拟角色补充。`;
        }

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="wwBackBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">创建房间 (🐺狼人杀)</div>
            </div>
            <div class="gl-setup">
                <div class="gl-setup-section">
                    <div class="gl-setup-title">1. 选择派系</div>
                    <div style="display:flex; gap:10px;">
                        <button class="gl-primary-btn" id="btnTradMode" style="flex:1;">传统模式</button>
                        <button class="gl-primary-btn" id="btnEntMode" style="flex:1; background:rgba(255,255,255,0.1); color:#fff;">娱乐模式</button>
                    </div>
                </div>
                <div class="gl-setup-section">
                    <div class="gl-setup-title">2. 选择具体玩法</div>
                    <div class="gl-mode-grid" id="modeGrid"></div>
                </div>
                <div class="gl-setup-section">
                    <div class="gl-setup-title">3. 参与人数: <span id="playerCountLabel">6</span> 人</div>
                    <input type="range" class="gl-player-slider" id="playerSlider" min="6" max="12" value="6">
                </div>
                <div class="gl-setup-section">
                    <div class="gl-setup-title">4. 导入已有角色 (最多 <span id="maxFriendLabel">5</span> 个)</div>
                    <div style="background:rgba(0,0,0,0.2); padding:10px; border-radius:10px; max-height:150px; overflow-y:auto; font-size:14px;">
                        ${friendOptions}
                    </div>
                </div>
            </div>
            <div class="ww-actions">
                <button class="gl-primary-btn" id="btnStartGame">马上开局</button>
            </div>
        `;

        const renderModes = (type) => {
            const grid = document.getElementById('modeGrid');
            grid.innerHTML = this.modes[type].map((m, i) => `
                <div class="gl-mode-btn ${i===0?'active':''}" data-id="${m.id}" data-type="${type}">
                    <strong>${m.name}</strong>
                    <span>${m.desc}</span>
                </div>
            `).join('');
            document.querySelectorAll('.gl-mode-btn').forEach(btn => {
                btn.onclick = () => {
                    document.querySelectorAll('.gl-mode-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                };
            });
        };

        renderModes('traditional');

        document.getElementById('btnTradMode').onclick = (e) => {
            e.target.style.background = 'linear-gradient(90deg, #FF9A9E, #FECFEF)'; e.target.style.color = '#111';
            document.getElementById('btnEntMode').style.background = 'rgba(255,255,255,0.1)'; document.getElementById('btnEntMode').style.color = '#fff';
            renderModes('traditional');
        };

        document.getElementById('btnEntMode').onclick = (e) => {
            e.target.style.background = 'linear-gradient(90deg, #FF9A9E, #FECFEF)'; e.target.style.color = '#111';
            document.getElementById('btnTradMode').style.background = 'rgba(255,255,255,0.1)'; document.getElementById('btnTradMode').style.color = '#fff';
            renderModes('entertainment');
        };

        document.getElementById('wwBackBtn').onclick = () => this.openLobby();

        const slider = document.getElementById('playerSlider');
        slider.oninput = () => {
            document.getElementById('playerCountLabel').innerText = slider.value;
            document.getElementById('maxFriendLabel').innerText = slider.value - 1;
        };

        document.getElementById('btnStartGame').onclick = () => this.prepareGame();
    }


// 📍 位置：GameLobbyApp 类的 prepareGame 方法
// 🛠️ 作用：提取上面保存的头像进行游戏对象初始化与渲染拼接

// [查找以下代码并完全替换 prepareGame 方法]
// [查找以下代码并完全替换 prepareGame 方法]
    async prepareGame() {
        const activeMode = document.querySelector('.gl-mode-btn.active');
        if (!activeMode) return;
        const modeId = activeMode.dataset.id;
        const modeType = activeMode.dataset.type;
        const totalPlayers = parseInt(document.getElementById('playerSlider').value);

        // 🔴 获取选中的好友数据 (包含头像)
        const checkedFriends = Array.from(document.querySelectorAll('.ww-friend-check:checked')).map(cb => ({
            isRealFriend: true,
            id: cb.value,
            name: cb.dataset.name,
            persona: cb.dataset.persona,
            avatar: cb.dataset.avatar // 拿到头像
        }));

        if (checkedFriends.length >= totalPlayers) return alert('您必须给自己留一个位置！');

        const neededBots = totalPlayers - 1 - checkedFriends.length;

        this.currentGame = {
            modeId: modeId,
            modeInfo: this.modes[modeType].find(m => m.id === modeId),
            phase: 'init',
            dayCount: 1,
            players: [],
            logs: []
        };

        this.appDiv.innerHTML = `
            <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; color:#FF9A9E;">
                <div style="font-size:40px; margin-bottom:15px;"><i class="fas fa-magic fa-spin"></i></div>
                <div>正在邀请玩家入座...</div>
                <div style="font-size:12px; color:rgba(255,255,255,0.5); margin-top:5px;">AI 正在生成 ${neededBots} 名独立人设Bot</div>
            </div>
        `;

        let bots = [];
        if (neededBots > 0) bots = await this.generateAIBots(neededBots);

        const allMembers = [
            { isMe: true, id: 'user', name: '你', persona: '本局操作玩家' },
            ...checkedFriends,
            ...bots
        ];
        allMembers.sort(() => Math.random() - 0.5);

        const rolesPool = this.generateRolesPool(totalPlayers);

        allMembers.forEach((member, idx) => {
            let finalAvatar = member.isMe ? '👤' : this.getRandomAvatar();

            // 🔴 头像永久焊接修复：等数据库提取真图后牢牢锁入角色属性防重绘丢失
            if(member.isRealFriend && member.avatar) {
                 if (member.avatar.startsWith('http') || member.avatar.startsWith('data:')) {
                     finalAvatar = `<div style="width:100%;height:100%;border-radius:50%;background:url('${member.avatar}') center/cover;"></div>`;
                 } else if (member.avatar.startsWith('img_')) {
                     finalAvatar = `<div id="ww_ava_${member.id}" style="width:100%;height:100%;border-radius:50%;background:#ccc center/cover;"></div>`;
                     setTimeout(async () => {
                         try {
                             const url = await window.db.getImage(member.avatar);
                             const targetPlayer = this.currentGame.players.find(p => p.id === member.id);
                             if (targetPlayer) {
                                 // 当拿到真实图片的URL时，彻底重写它保存在系统内的头像文本
                                 targetPlayer.avatar = `<div style="width:100%;height:100%;border-radius:50%;background:url('${url}') center/cover;"></div>`;
                                 this.updateBoardStatus(); // 强制刷一次脸确保图直接加载
                             }
                         } catch(e) {}
                     }, 100);
                 }
            }

            this.currentGame.players.push({
                seat: idx + 1,
                id: member.id,
                name: member.name,
                persona: member.persona || '普通路人',
                isMe: !!member.isMe,
                isRealFriend: !!member.isRealFriend,
                role: rolesPool[idx],
                isAlive: true,
                avatar: finalAvatar
            });
        });

        this.renderGameBoard();
        this.addSysLog(`🐺 游戏开始！模式：${this.currentGame.modeInfo.name}，玩家总数：${totalPlayers} 人。`);
        this.addSysLog(`你的座位号是【${this.currentGame.players.find(p=>p.isMe).seat}号】，你的身份牌是：【${this.getRoleName(this.currentGame.players.find(p=>p.isMe).role)}】！`);

        setTimeout(() => this.startNightPhase(), 3000);
    }


    // ==========================================
    // ⚙️ [补全] 基础生成与辅助支持方法合集
    // ==========================================
    async generateAIBots(count) {
        // 提供AI的随机昵称库与贴脸剧本性格映射
        const botNames = ['呆呆', '阿夜', '星云', '初雪', '小橘', '铁柱', '千鹤', '晚风', '北海', '半夏'];
        const personas = [
            '性格火爆脾气直稍微被质疑就会大声反驳。',
            '胆小怕事非常谨慎一直在表水说自己是好人。',
            '逻辑严密高智商极其喜欢死死咬住别人的发言漏洞。',
            '阴阳怪气的大师用词刁钻喜欢嘲讽划水的玩家。',
            '是个逗比活跃气氛说话时总是带点烂梗或笑话。',
            '极其敷衍的划水怪发言永远不超过十个字没有任何营养。',
            '冲锋战神喜欢第一天不看局势直接死磕认准的一名玩家。'
        ];

        let bots = [];
        for (let i = 0; i < count; i++) {
            bots.push({
                isMe: false,
                isRealFriend: false,
                id: `bot_${i}_${Date.now()}`,
                name: botNames[i % botNames.length] + ' (AI)',
                persona: personas[i % personas.length]
            });
        }
        return bots; // 顺序随机交由外部混淆
    }

    generateRolesPool(totalPlayers) {
        let pool = [];
        const modeRoles = this.currentGame.modeInfo.roles;

        if (modeRoles) {
            // 如果玩家选定的模式有固定配置表直接引用并裁剪
            pool = [...modeRoles];
            while (pool.length < totalPlayers) pool.push('villager'); // 人少则拿平民补齐
            if (pool.length > totalPlayers) pool = pool.slice(0, totalPlayers); // 人多则丢弃超配
        } else {
            // 如遭遇兜底模式按照极简传统配置分配
            pool = ['wolf', 'seer', 'witch', 'hunter'];
            while (pool.length < totalPlayers) pool.push('villager');
        }

        // 彻底打乱身份池供入座分发
        return pool.sort(() => 0.5 - Math.random());
    }

    getRandomAvatar() {
        const avatars = ['🤖', '👽', '👻', '🤡', '👺', '💀', '💩', '😺', '🦊', '🐱', '🐼', '🐰'];
        const icon = avatars[Math.floor(Math.random() * avatars.length)];
        // 极致美学：利用 rgba 和渐变贴合夜间大厅与胶囊质感
        return `<div style="width:100%;height:100%;border-radius:50%;background:linear-gradient(135deg,rgba(255,154,158,0.2),rgba(43,21,84,0.6));display:flex;align-items:center;justify-content:center;font-size:20px;border:1px solid rgba(255,154,158,0.3);box-sizing:border-box;box-shadow:inset 0 0 10px rgba(0,0,0,0.5);">${icon}</div>`;
    }

    getRoleName(roleId) {
        const roleMap = {
            'wolf':'狼人', 'villager':'平民', 'seer':'预言家', 'witch':'女巫',
            'hunter':'猎人', 'guard':'守卫', 'idiot':'白痴', 'white_wolf':'白狼王',
            'wolf_beauty':'狼美人', 'knight':'骑士', 'demon_hunter':'猎魔人',
            'elder':'长老', 'cupid':'丘比特', 'halfblood':'混血儿', 'gargoyle':'石像鬼'
        };
        return roleMap[roleId] || '神秘未知身份';
    }
    // ==========================================
    // 🎨 [补全] 核心场景渲染与 UI 交互系统
    // ==========================================

    renderGameBoard() {
        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="wwQuitBtn"><i class="fas fa-sign-out-alt"></i></button>
                <div class="gl-title">${this.currentGame.modeInfo.name} - 第 <span id="dayCountText">${this.currentGame.dayCount}</span> 天</div>
                <div id="phaseIcon" style="font-size:20px; text-shadow: 0 0 10px rgba(255,255,255,0.8);">☀️</div>
            </div>
            <div class="ww-board">
                <div class="ww-status-bar">
                    <span style="font-size:14px; color:rgba(255,255,255,0.7);">存活: <strong id="aliveCount" style="color:#fff;">${this.currentGame.players.length}</strong> 人</span>
                    <span style="font-size:14px; font-weight:bold;">我的底牌: <span style="color:#FF9A9E; text-shadow:0 0 5px rgba(255,154,158,0.5);">${this.getRoleName(this.currentGame.players.find(p=>p.isMe).role)}</span></span>
                </div>
                <div class="ww-players-grid" id="wwPlayersGrid"></div>
                <div class="ww-chat-box" id="wwChatBox"></div>
                <div id="wwActionsBox" style="margin-top:15px; display:flex; flex-direction:column; gap:10px; min-height:80px;">
                    <div id="sysActionHint" style="text-align:center; color:#FF9A9E; font-size:14px; margin-top:20px; animation: pulse 2s infinite;">正在初始化游戏引擎...</div>
                </div>
            </div>
        `;

        document.getElementById('wwQuitBtn').onclick = () => {
             if (confirm('牌局还在进行中逃跑将扣除您的信誉分！确定要离开吗？')) {
                 this.openLobby();
             }
        };

        this.updateBoardStatus();
    }

    updateBoardStatus() {
        const grid = document.getElementById('wwPlayersGrid');
        if (!grid) return;

        // 渲染玩家网格阵列包含灰度滤镜、身份高亮、以及淘汰判定
        grid.innerHTML = this.currentGame.players.map(p => `
            <div class="ww-player-card ${p.isAlive ? '' : 'dead'} ${p.isMe ? 'me' : ''}" id="seat_${p.seat}">
                <div class="ww-avatar">${p.avatar}</div>
                <div class="ww-name">${p.seat}号: ${p.name.length > 5 ? p.name.substring(0,4)+'..' : p.name}</div>
                ${!p.isAlive ? '<div style="position:absolute;top:40%;left:50%;transform:translate(-50%,-50%);font-size:36px;text-shadow:0 2px 5px rgba(0,0,0,0.8);">☠️</div>' : ''}
            </div>
        `).join('');

        // 精准刷新存活总人数
        const aliveCount = this.currentGame.players.filter(p=>p.isAlive).length;
        const acEl = document.getElementById('aliveCount');
        if (acEl) acEl.innerText = aliveCount;

        const titleEl = document.getElementById('dayCountText');
        if (titleEl) titleEl.innerText = this.currentGame.dayCount;
    }

    addSysLog(msg) {
        const chat = document.getElementById('wwChatBox');
        if (!chat) return;
        const el = document.createElement('div');
        el.className = 'ww-sys-msg';
        el.innerText = msg;
        chat.appendChild(el);
        chat.scrollTop = chat.scrollHeight; // 自动滚到最底端
    }

    addChatLog(player, text) {
        const chat = document.getElementById('wwChatBox');
        if (!chat) return;

        const el = document.createElement('div');
        el.className = 'ww-message';
        // 为您自己发言时采用粉紫色专属高亮背景框
        el.innerHTML = `
            <div class="ww-msg-avatar">${player.avatar}</div>
            <div class="ww-msg-content" style="${player.isMe ? 'background:linear-gradient(135deg, rgba(255,154,158,0.2), rgba(254,207,239,0.1)); border:1px solid rgba(255,154,158,0.5);' : ''}">
                <div class="ww-msg-name">${player.seat}号 (${player.name})</div>
                <div style="color:#fff;">${text}</div>
            </div>
        `;
        chat.appendChild(el);
        chat.scrollTop = chat.scrollHeight;
    }

    async awaitUserSpeech() {
        return new Promise(resolve => {
            const actions = document.getElementById('wwActionsBox');
            actions.innerHTML = `
                <textarea id="wwUserInput" style="width:100%;height:70px;background:rgba(255,255,255,0.05);color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:10px;padding:10px;resize:none;font-family:'PingFang SC'; font-size:14px;" placeholder="轮到你了老板！请给出你的分析逻辑或带头冲锋..."></textarea>
                <button class="gl-primary-btn" id="wwSendSpeechBtn" style="margin-top:10px; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">🎙️ 结束发言</button>
            `;

            // 为了兼顾电脑与手机增加多重事件支持
            const btn = document.getElementById('wwSendSpeechBtn');
            const submitSpeech = () => {
                const val = document.getElementById('wwUserInput').value || '我是好人暂时没盘出什么逻辑，过。';
                actions.innerHTML = '<div id="sysActionHint" style="text-align:center;color:#FF9A9E;font-size:14px;">等待其他人发言...</div>';
                resolve(val);
            };
            btn.onclick = submitSpeech;
        });
    }

    async promptUserChoice(msg, validSeats = null) {
        return new Promise(resolve => {
            const actions = document.getElementById('wwActionsBox');
            actions.innerHTML = `<div style="text-align:center; color:#FF9A9E; font-size:16px; font-weight:bold; margin-top:10px; animation: pulse 1.5s infinite;">👇 ${msg} 👇</div>`;

            let targets = this.currentGame.players.filter(p => p.isAlive);
            if (validSeats) targets = targets.filter(p => validSeats.includes(p.seat));

            // 对所有合法目标增加呼吸灯特效与点击事件
            targets.forEach(p => {
                const card = document.getElementById(`seat_${p.seat}`);
                card.classList.add('selectable');

                const handler = () => {
                    // 点击后清除所有的发光和绑定事件防止重复点
                    targets.forEach(t => {
                        const c = document.getElementById(`seat_${t.seat}`);
                        c.classList.remove('selectable');
                        // 技巧性剥离事件
                        const newC = c.cloneNode(true);
                        c.parentNode.replaceChild(newC, c);
                    });
                    actions.innerHTML = '';
                    resolve(p.seat);
                };
                card.addEventListener('click', handler);
            });
        });
    }

// [查找以下代码并完全替换 startNightPhase 方法]
    async startNightPhase() {
        this.currentGame.phase = 'night';
        document.getElementById('phaseIcon').innerText = '🌙';
        this.appDiv.style.background = '#0a0514';
        this.addSysLog('天黑请闭眼... 夜晚的暗流开始涌动。');

        const myPlayer = this.currentGame.players.find(p => p.isMe);
        const alivePlayers = this.currentGame.players.filter(p => p.isAlive);
        const wolfCamp = ['wolf','white_wolf','wolf_beauty','wolf_brother','gargoyle'];

        let guardedSeat = null;
        let wolfKillSeat = null;
        let witchHeal = false;
        let witchPoisonSeat = null;

        // --- 1. 🛡️ 守卫行动时间 ---
        const guardPlayer = alivePlayers.find(p => p.role === 'guard');
        if (guardPlayer) {
            if (guardPlayer.isMe) {
                 guardedSeat = await this.promptUserChoice('🛡️ 守卫请睁眼：点击上方头像你要守护心仪的人。', alivePlayers.map(p=>p.seat));
                 this.addSysLog(`🛡️ 你今晚默默在黑暗中守护了 ${guardedSeat} 号玩家。`);
            } else {
                 guardedSeat = alivePlayers[Math.floor(Math.random() * alivePlayers.length)].seat;
            }
        }

        // --- 2. 🔪 狼人行动时间 ---
        const wolfPlayers = alivePlayers.filter(p => wolfCamp.includes(p.role) && p.role !== 'gargoyle');
        if (wolfPlayers.length > 0) {
            if (myPlayer.isAlive && wolfCamp.includes(myPlayer.role) && myPlayer.role !== 'gargoyle') {
                const others = alivePlayers.filter(p => p.seat !== myPlayer.seat);
                wolfKillSeat = await this.promptUserChoice('🔪 狼人请睁眼：猎杀时刻点击你要抹除的目标！', others.map(o=>o.seat));
                this.addSysLog(`🩸 狼人阵营决定出刀锋刃对准了 ${wolfKillSeat} 号玩家...`);
            } else {
                const nonWolves = alivePlayers.filter(p => !wolfCamp.includes(p.role));
                if (nonWolves.length > 0) wolfKillSeat = nonWolves[Math.floor(Math.random() * nonWolves.length)].seat;
            }
        }

        // --- 3. 💊 ☠️ 女巫行动时间 ---
        const witchPlayer = alivePlayers.find(p => p.role === 'witch');
        if (witchPlayer && typeof witchPlayer.hasResurrect === 'undefined') {
            witchPlayer.hasResurrect = true;  // 初始化解药
            witchPlayer.hasPoison = true;     // 初始化毒药
        }

        if (witchPlayer) {
            if (witchPlayer.isMe) {
                // 使用原生的弹窗可以保证层级永远最顶端防止触摸遮挡
                if(witchPlayer.hasResurrect && wolfKillSeat !== null) {
                    const wantHeal = confirm(`【女巫请睁眼】今晚不幸的人是 ${wolfKillSeat} 号。\n你要使用【解药】救活他吗？\n(点击“确定”为使用解药点击“取消”则目送他去死)`);
                    if(wantHeal) {
                        witchHeal = true;
                        witchPlayer.hasResurrect = false;
                        this.addSysLog(`💊 你果断扒开瓶塞使用了珍贵的解药。`);
                    }
                }

                if(!witchHeal && witchPlayer.hasPoison) {
                    const wantPoison = confirm(`你要使用致命的【毒药】吗？\n(点击“确定”并在稍后选择头像将毒死对方点击“取消”则隐忍不发)`);
                    if(wantPoison) {
                        const others = alivePlayers.filter(p => p.seat !== myPlayer.seat);
                        witchPoisonSeat = await this.promptUserChoice('☠️ 剧毒已浸染指尖：请点击你要毒杀的玩家！', others.map(o=>o.seat));
                        witchPlayer.hasPoison = false;
                        this.addSysLog(`☠️ 你向黑暗中洒出了腐蚀灵魂的毒药...`);
                    }
                }

                if (!witchHeal && witchPoisonSeat === null) {
                     this.addSysLog(`💤 你在夜晚捏着双药选择了隐忍不发。`);
                }
            } else {
                // 人工智障 AI 女巫的简易用药逻辑
                if (wolfKillSeat && !wolfPlayers.find(w=>w.seat===wolfKillSeat)) {
                     if (witchPlayer.hasResurrect && Math.random() > 0.3) {
                          witchHeal = true; witchPlayer.hasResurrect = false;
                     }
                }
                if (!witchHeal && witchPlayer.hasPoison && Math.random() > 0.8) {
                     const aliveGoods = alivePlayers.filter(p => !wolfCamp.includes(p.role));
                     if(aliveGoods.length > 0) {
                         witchPoisonSeat = aliveGoods[Math.floor(Math.random() * aliveGoods.length)].seat;
                         witchPlayer.hasPoison = false;
                     }
                }
            }
        }

        // --- 4. 👁️ 预言家行动时间 ---
        const seerPlayer = alivePlayers.find(p => p.role === 'seer');
        if (seerPlayer) {
             if (seerPlayer.isMe) {
                 const others = alivePlayers.filter(p => p.seat !== myPlayer.seat);
                 const checkSeat = await this.promptUserChoice('👁️ 预言家请睁眼：点击你想扒去伪装的玩家！', others.map(o=>o.seat));
                 const target = this.currentGame.players.find(p => p.seat === checkSeat);
                 const isWolfCamp = wolfCamp.includes(target.role);
                 this.addSysLog(`👁️ 你深邃地查验了 ${checkSeat} 号，他的底牌阵营是：【${isWolfCamp ? '大灰狼 🐺' : '好人 🧍'}】`);
             }
        }

        // --- 若老板既没能力或者是幽灵的安静过渡 ---
        if (myPlayer.isAlive && !['witch','seer','guard'].includes(myPlayer.role) && !wolfCamp.includes(myPlayer.role)) {
             this.addSysLog('💤 你在夜晚没有特殊行动能力正在平稳睡觉...');
             await new Promise(r => setTimeout(r, 2000));
        } else if (!myPlayer.isAlive) {
             this.addSysLog('👻 您已是一抹幽魂安静地观察着活人们在黑暗中的抉择...');
             await new Promise(r => setTimeout(r, 2000));
        }

        // --- 结算真正的死亡清单送至黎明 ---
        let deadSeats = [];
        if (wolfKillSeat) {
             let isSaved = false;
             if (witchHeal) isSaved = true;
             if (guardedSeat === wolfKillSeat) isSaved = true;
             // 同守同救判定为奶穿死亡
             if (witchHeal && guardedSeat === wolfKillSeat) isSaved = false;

             if (!isSaved) deadSeats.push(wolfKillSeat);
        }

        if (witchPoisonSeat && !deadSeats.includes(witchPoisonSeat)) {
             deadSeats.push(witchPoisonSeat);
        }

        // 挂载至剧本以待天亮宣判
        this.currentGame.nightDeadSeats = deadSeats;

        setTimeout(() => this.startDayPhase(), 1500);
    }

    async startDayPhase() {
        this.currentGame.phase = 'day';
        document.getElementById('phaseIcon').innerText = '☀️';
        this.appDiv.style.background = 'linear-gradient(135deg, #4b366a, #2B1554)';
        this.addSysLog('天亮了。');

        const deadSeats = this.currentGame.nightDeadSeats || [];
        let deadSeatStr = null;

        if (deadSeats.length > 0) {
            deadSeatStr = deadSeats.join(',');
            let deadNames = deadSeats.join(' 号、') + ' 号';
            this.addSysLog(`🩸 令人窒息的消息... 昨晚【 ${deadNames} 】不幸惨遭杀害。`);

            // 执行暴毙程序
            for(let s of deadSeats) {
                const target = this.currentGame.players.find(x => x.seat === s);
                if(target) target.isAlive = false;
            }
            this.updateBoardStatus();

            // --- 触发猎人们的绝命反击判定 ---
            for(let s of deadSeats) {
                const deadPlayer = this.currentGame.players.find(p => p.seat === s);
                // 毒药能使猎人开不了枪为了不让代码极端复杂若同时有两个猎人死去都触发拔枪
                if(deadPlayer && deadPlayer.role === 'hunter') {
                    await this.handleHunterShoot(deadPlayer);
                }
            }
        } else {
            this.addSysLog('🎉 邪恶退散！昨晚是一个惊心动魄的平安夜！');
        }

        this.updateBoardStatus();
        if(this.checkWinCondition()) return;

        this.addSysLog('🎙️ 开始顺位发言 (你获得了优先带节奏权)...');

        const updateSysHintSafe = (msg) => {
            let el = document.getElementById('sysActionHint');
            if(!el) {
                const box = document.getElementById('wwActionsBox');
                if(box) {
                    box.innerHTML = '<div id="sysActionHint" style="text-align:center; color:#FF9A9E; font-size:14px; margin-top:20px;"></div>';
                    el = document.getElementById('sysActionHint');
                }
            }
            if(el) el.innerText = msg;
        };

        const alivePlayers = this.currentGame.players.filter(p=>p.isAlive);
        alivePlayers.sort((a, b) => {
            if (a.isMe) return -1;
            if (b.isMe) return 1;
            return a.seat - b.seat;
        });

        const aliveBots = alivePlayers.filter(p => !p.isMe);
        const mePlayer = alivePlayers.find(p => p.isMe);

        let userSpeechText = "过。";
        if (mePlayer) {
            updateSysHintSafe(`正在等待 ${mePlayer.seat}号(您) 第一时间发话...`);
            const cardEl = document.getElementById(`seat_${mePlayer.seat}`);
            if(cardEl) cardEl.classList.add('speaking');

            userSpeechText = await this.awaitUserSpeech();
            this.addChatLog(mePlayer, userSpeechText);

            if(cardEl) cardEl.classList.remove('speaking');
            await new Promise(r=>setTimeout(r, 500));
        }

        const isEmojiOnly = this.currentGame.modeId === 'emoji_only';
        const isSpeed = this.currentGame.modeId === 'speed_30s';

        updateSysHintSafe(`AI 正在解析您的逻辑并进行脑力冲撞中...`);

        const botSpeeches = await this.batchGenerateAISpeeches(aliveBots, isEmojiOnly, isSpeed, this.currentGame.modeId, deadSeatStr, userSpeechText, mePlayer ? mePlayer.seat : '?');

        for (let player of aliveBots) {
            updateSysHintSafe(`正在等待 ${player.seat}号 演戏...`);
            const cardEl = document.getElementById(`seat_${player.seat}`);
            if(cardEl) cardEl.classList.add('speaking');

            await new Promise(r => setTimeout(r, 1500));
            const text = botSpeeches[player.seat] || "前面盘的逻辑我完全没听懂我好人站边。";
            this.addChatLog(player, text);

            if(cardEl) cardEl.classList.remove('speaking');
            await new Promise(r=>setTimeout(r, 800));
        }

        this.checkActiveSkills(mePlayer);
        setTimeout(() => this.startVotePhase(), 1000);
    }

    async handleHunterShoot(hunterPlayer) {
        if (!hunterPlayer) return;
        this.addSysLog(`🔫 【${hunterPlayer.seat} 号猎人】在临死前掏出了他那把冰冷的猎枪！他要强行在全场带走一个人！`);
        const alivePlayers = this.currentGame.players.filter(p => p.isAlive);

        if (hunterPlayer.isMe) {
            const targetSeat = await this.promptUserChoice('🔫 猎人的余温：您即将断气请点击一个头像将他拖下地狱！', alivePlayers.map(p=>p.seat));
            this.addSysLog(`💥 砰！您无情地扣动残刃扳机一枪爆头带走了 ${targetSeat} 号！`);
            const target = this.currentGame.players.find(p=>p.seat === targetSeat);
            if(target) target.isAlive = false;
        } else {
            // AI猎人的随机情绪开枪
            const targetSeat = alivePlayers[Math.floor(Math.random() * alivePlayers.length)].seat;
            this.addSysLog(`💥 砰！${hunterPlayer.seat} 号猎人闭眼一枪火光喷涌着带走了 ${targetSeat} 号！`);
            const target = this.currentGame.players.find(p=>p.seat === targetSeat);
            if(target) target.isAlive = false;
        }

        this.updateBoardStatus();

        // 任何连环套造成的结局均判定场上存活
        if (this.checkWinCondition()) return;
        await new Promise(r=>setTimeout(r, 2000));
    }



// 📍 位置：GameLobbyApp 类的 batchGenerateAISpeeches 方法
// 🛠️ 作用：将传入的玩家对话直接植入 Prompt，并增强 AI 对话间的情感反应（附带熟人设定）

// [查找以下代码并完全替换 batchGenerateAISpeeches 方法]
    async batchGenerateAISpeeches(aliveBots, isEmoji, isSpeed, modeId, deadSeatIdx, userSpeechText, userSeat) {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey || aliveBots.length === 0) {
            let fallback = {};
            aliveBots.forEach(b => fallback[b.seat] = isEmoji ? "🔪🙅" : "我是好人，过。");
            return fallback;
        }

        // 🔴 强化QQ好友在游戏中的性格联系
    let botInfos = this.ludoState.players.map(p => {
        const persona = p.persona || '性格神秘莫测让人难以琢磨';
        return `【角色：${p.realName}】必须严格遵守的人设性格：【${persona}】`;
    }).join('\n');

        let deadInfo = deadSeatIdx ? `昨晚${deadSeatIdx}号死亡。` : `昨晚平安夜。`;

        // 🔴 蝴蝶效应核心词：把刚才的事告诉 AI
        let userActionStr = `刚才 ${userSeat}号角色(也就是人类玩家) 带头发言了他说的话是：“${userSpeechText}”。`;

        const prompt = `你是狼人杀游戏引擎。当前游玩模式：${modeId}。
局势：${deadInfo}
${userActionStr}
【⚠️ 绝对人设遵守指令 - 违反将导致游戏崩坏⚠️】
以下是在场所有角色的人设性格档案（AI必须100%遵守这些人设来生成回复绝对不能凭空捏造不符合人设的行为和语气！）：

${botInfos}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
游戏进行中...
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

请严格根据上述人设让各角色对以下事件做出反应：
事件：${eventText}
触发者：${targetPlayer.realName}

【要求】
${lengthMap[this.ludoConfig.length]};

请你根据人类玩家这句关键的发言让后面的其他角色在自身的台词中对人类玩家的发言必须做出直接或间接的回应（如：跟风踩、反驳、吐槽、分析或点赞），从而制造出激烈或有趣的互动感！

【全局性格防崩坏指令(防超雄)】：必须确保角色行为有逻辑严格禁止角色莫名其妙变得暴躁、易怒、有攻击性或情绪失控。即使是反驳对立也请保持人设的理智和底色禁止无脑互喷。

【由于有存活的玩家以下是他们自己带入赛场内的秘密人设或真实信息】:
${botInfos}


请你一次性为这几位在场的AI生存者生成本次大白天的发言。${isSpeed?'极其简短限10字以内':'限制在30字左右'}。
注意：QQ好友角色可以根据其原有人设对用户展现出符合往日交情的态度。如果在座是狼人那大概率会隐瞒并带节奏。
${isEmoji ? '注意：必须只能发Emoji表情包坚决不能出现任何中文文字！' : ''}

严格只返回一个格式清晰的 JSON 对象（不要多说任何其他的附带对话绝不要使用 markdown 包裹），格式如下：
示例：{"2":"刚才${userSeat}号说得太扯了我站他对立面我是好人。","3":"我觉得${userSeat}号才是预言家这把跟票了。"}`;

        try {
            const res = await window.API.callAI([{ role: 'user', content: prompt }], apiConfig);
            const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').replace(/^\s*|\s*$/g,'');
            return JSON.parse(cleanStr);
        } catch {
            let fallback = {};
            aliveBots.forEach(b => fallback[b.seat] = "我觉得前置位说得不错，过。");
            return fallback;
        }
    }



    async aiGenerateSpeech(player, isEmoji, isSpeed, modeId) {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            if (isEmoji) return "🔪🙅";
            return "我是好人，过。";
        }

        let prompt = `你是狼人杀的【${player.seat}号 ${this.getRoleName(player.role)}】。人设：${player.persona}。
        当前模式：${modeId}。
        请根据身份发言。${isSpeed?'限10字':'限50字'}。不要带引号。
        ${isEmoji ? '只能发Emoji。' : ''}`;

        try {
            const res = await window.API.callAI([{ role: 'user', content: prompt }], apiConfig);
            return res.trim().replace(/^["']|["']$/g, '');
        } catch { return "我是好人，过。"; }
    }

    checkActiveSkills(player) {
         if (!player || !player.isMe || !player.isAlive) return;
         if (player.role === 'knight' && !player.skillUsed && this.currentGame.phase === 'day') {
             const btn = document.createElement('button');
             btn.className = 'gl-primary-btn';
             btn.innerText = '⚔️ 骑士决斗';
             btn.style.background = 'linear-gradient(90deg, #FFD700, #FFA500)';
             btn.onclick = async () => {
                 player.skillUsed = true; btn.remove();
                 const targetSeat = await this.promptUserChoice('请选择决斗目标');
                 this.resolveKnightDuel(player, targetSeat);
             };
             document.getElementById('wwActionsBox').appendChild(btn);
         }
    }

    resolveKnightDuel(knight, targetSeat) {
        const target = this.currentGame.players.find(p => p.seat === targetSeat);
        this.addSysLog(`⚔️ ${knight.seat}号骑士 对 ${targetSeat}号 发起决斗！`);
        setTimeout(() => {
            if (['wolf','white_wolf','wolf_beauty'].includes(target.role)) {
                this.addSysLog(`决斗生效！${targetSeat}号 是狼人立即死亡！`);
                target.isAlive = false; document.getElementById(`seat_${targetSeat}`).classList.add('dead');
            } else {
                this.addSysLog(`决斗失败！${targetSeat}号 是好人骑士以死谢罪！`);
                knight.isAlive = false; document.getElementById(`seat_${knight.seat}`).classList.add('dead');
            }
            // 决斗通常直接入夜
            setTimeout(() => this.startNightPhase(), 3000);
        }, 1500);
    }

    async startVotePhase() {
        this.currentGame.phase = 'voting';
        this.addSysLog('发言结束最高压的行刑逼问环节现在开始。');

        const alivePlayers = this.currentGame.players.filter(p=>p.isAlive);
        let votes = {};
        let details = [];

        for (let player of alivePlayers) {
            let targetSeat = null;
            if (player.isMe) {
                const voteTargets = alivePlayers.filter(x => x.seat !== player.seat).map(x => x.seat);
                targetSeat = await this.promptUserChoice('🗳️ 裁决时间：请点击你想将其丢出局外放逐的人。', voteTargets);
            } else {
                const others = alivePlayers.filter(x=>x.seat !== player.seat);
                targetSeat = others[Math.floor(Math.random()*others.length)].seat;
            }
            votes[targetSeat] = (votes[targetSeat] || 0) + 1;
            details.push(`${player.seat}➜${targetSeat}`);
        }

        if(this.currentGame.modeId !== 'hidden_vote') this.addSysLog('法官公布投票详情：' + details.join(' | '));

        let maxVotes = 0, deadSeat = null;
        for (let s in votes) {
            if (votes[s] > maxVotes) {
                maxVotes = votes[s]; deadSeat = parseInt(s);
            }
        }

        if(deadSeat) {
            this.addSysLog(`⚖️ 众望所归，【${deadSeat} 号】被大家残酷地强行推向了门外放逐断头台！`);
            const t = this.currentGame.players.find(x=>x.seat === deadSeat);

            // --- 🤡 白痴技能判决拦截 ---
            if (t.role === 'idiot') {
                this.addSysLog(`🤡 放逐审判瞬间被神明驳回：【${deadSeat} 号】笑嘻嘻地翻开了他的底牌他是白痴！免除本次死亡但将彻底沦作看客且失去投票权！`);
                // 白痴不死保持跳过
            } else {
                t.isAlive = false;
                this.updateBoardStatus();
                // --- 🔫 猎人即使是被投票踢死也要拔枪杀人！ ---
                if (t.role === 'hunter') {
                    await this.handleHunterShoot(t);
                }
            }
        } else {
            this.addSysLog('⚖️ 票数奇迹般地保持了持平... 场面压抑今日无人入地狱。');
        }

        this.updateBoardStatus();

        if (this.checkWinCondition()) return;

        this.currentGame.dayCount++;
        setTimeout(() => this.startNightPhase(), 3000);
    }


// [查找以下代码并完全替换 checkWinCondition 方法]
    checkWinCondition() {
        // 🔴 核真狼基因池提取防止特殊狼出现时直接被判定好人躺赢结束
        const wolfRoles = ['wolf','white_wolf','wolf_beauty','wolf_brother','gargoyle'];

        const wolves = this.currentGame.players.filter(p=>p.isAlive && wolfRoles.includes(p.role)).length;
        const goods = this.currentGame.players.filter(p=>p.isAlive && !wolfRoles.includes(p.role)).length;

        if (wolves === 0) return this.endGame('游戏大结局 —— 好人阵营胜利！');
        if (goods === 0 || wolves >= goods) return this.endGame('游戏大结局 —— 狼人数量造成碾压狼人胜利！');
        return false;
    }


// [查找以下代码并完全替换 endGame 和 writeMemoryToQQ 方法]

    endGame(resultText) {
        this.addSysLog('【' + resultText + '】');
        setTimeout(() => {
            this.appDiv.innerHTML = `
                <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; color:#fff;">
                    <div style="font-size:50px; margin-bottom:15px;">🏆</div>
                    <div style="font-size:24px; font-weight:bold; margin-bottom:10px; color:#FF9A9E;">${resultText}</div>
                    <div style="display:flex; gap:10px; width:80%; max-width:300px;">
                        <button class="gl-primary-btn" id="btnKeepMem">智能总结并保留记忆 (QQ)</button>
                        <button class="gl-primary-btn" id="btnForgetMem" style="background:rgba(255,255,255,0.1); color:#fff;">离开</button>
                    </div>
                </div>
            `;
            if (window.BirthdayApp && window.BirthdayApp.bridgeToQQWallet) window.BirthdayApp.bridgeToQQWallet(20, '狼人杀奖励');

            // 🔴 变更为异步调用并加入加载动画防误触
            document.getElementById('btnKeepMem').onclick = async (e) => {
                const btn = e.target;
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在 AI 总结记忆...';
                await this.writeMemoryToQQ();
                this.openLobby();
            };

            document.getElementById('btnForgetMem').onclick = () => this.openLobby();
        }, 3000);
        return true;
    }

    async writeMemoryToQQ() {
        if (!window.QQApp) return;
        const realFriends = this.currentGame.players.filter(p => !p.isMe && p.isRealFriend);
        if (realFriends.length === 0) return; // 没带现实朋友就不存了

        const myPlayer = this.currentGame.players.find(p => p.isMe);
        const wolfRoles = ['wolf','white_wolf','wolf_beauty','wolf_brother','gargoyle'];
        const wolvesAlive = this.currentGame.players.filter(p => p.isAlive && wolfRoles.includes(p.role)).length;
        const gameResult = (wolvesAlive === 0) ? '好人阵营获胜' : '狼人阵营获胜';

        // 🔴 核心抓取机制：榨取面板里的聊天台词给大模型喂数据
        const chatBox = document.getElementById('wwChatBox');
        let gameLogs = chatBox ? chatBox.innerText : '';
        // 防 Token 爆炸最多抽最后 1500 字，通常足够概括后期的高潮互踩
        if (gameLogs.length > 1500) gameLogs = "..." + gameLogs.slice(-1500);

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        let aiSummary = '';

        if (apiConfig.chatApiKey && gameLogs.trim()) {
            const prompt = `用户和他的这群伙伴刚刚在游戏大厅打完了一天狼人杀（模式：${this.currentGame.modeInfo.name}）。
结局是：${gameResult}。用户的底牌是：${this.getRoleName(myPlayer.role)}。
以下是本局精华日志：
${gameLogs}

请作为一名潜意识写入员根据上述日志内容简明扼要地总结这局游戏里发生了什么特别的事（比如谁带节奏、谁先死了、由于什么逻辑导致谁被投出）。
要求：长度50字以内。采用随和的第一人称口吻（“我们一起玩了局狼人杀局里...”）。不要任何Markdown和引用符号直接输出总结正文！`;

            try {
                const res = await window.API.callAI([{role:'system', content:'你是一个客观的记忆总结者。'}, {role:'user', content: prompt}], apiConfig);
                aiSummary = res.replace(/^["']|["']$/g, '').trim();
            } catch(e) {
                console.error('API 记忆提炼失败', e);
            }
        }

        // 如果调用失败或者未配置 API，启用高情商默认文本兜底
        if (!aiSummary) {
            aiSummary = `我们一起在这个模式下玩了场桌游当时你的身份是【${this.getRoleName(myPlayer.role)}】，最后以 ${gameResult} 告终当时场面气氛挺欢乐的。`;
        }

        // 🔴 降维打击植入：将提炼好的上帝脑回旋入选定的好友的 Summary 里
        window.QQApp.store.update((data) => {
            realFriends.forEach(f => {
                const qqFriend = data.friends.find(x => x.id === f.id);
                if(qqFriend) {
                    // 合成最终独白并无缝拼接到他们的长期记忆节点
                    const finalMem = `[开黑记忆] ${aiSummary} (我自己抽到的牌是: ${this.getRoleName(f.role)})`;

                    if (!qqFriend.memory) qqFriend.memory = {};
                    qqFriend.memory.summary = (qqFriend.memory.summary || '') + `\n• ${finalMem}`;
                    // 写入面具分区独立记忆
                    const _wwCurAccId = data.currentAccountId || 'acc_default';
                    if(!data.accountFriendData) data.accountFriendData = {};
                    if(!data.accountFriendData[_wwCurAccId]) data.accountFriendData[_wwCurAccId] = {};
                    if(!data.accountFriendData[_wwCurAccId][f.id]) data.accountFriendData[_wwCurAccId][f.id] = {};
                    const _wwAfd = data.accountFriendData[_wwCurAccId][f.id];
                    if(!_wwAfd.memory) _wwAfd.memory = { summary: '' };
                    _wwAfd.memory.summary = (_wwAfd.memory.summary || '') + `\n• ${finalMem}`;

                    // 写入正式聊天记录
                    if(!data.messages[f.id]) data.messages[f.id] = [];
                    data.messages[f.id].push({
                        id: Date.now() + Math.random(),
                        senderId: f.id,
                        senderName: f.name,
                        content: `🐺 [狼人杀回忆] ${aiSummary.substring(0, 150)}...`,
                        type: 'text',
                        timestamp: Date.now(),
                        status: 'normal'
                    });

                    // 润物细无声：顺带涨一波后台的好感度（如果有好感系统）
                    if (qqFriend.favorability && qqFriend.favorability.score < 100) {
                        qqFriend.favorability.score = Math.min(100, qqFriend.favorability.score + 2);
                        if (!qqFriend.favorability.history) qqFriend.favorability.history = [];
                        qqFriend.favorability.history.unshift({
                            id: Date.now(),
                            timestamp: Date.now(),
                            change: 2,
                            currentScore: qqFriend.favorability.score,
                            relation: qqFriend.favorability.relation,
                            attitude: '十分回味',
                            reason: '被邀请去一起畅玩狼人杀',
                            type: 'auto'
                        });
                    }
                }
            });
        });

        if(window.Utils) window.Utils.showToast('✅ 刚刚的精彩互踩已由 AI 铭刻进角色的记忆深处！');
    }

// [查找以下代码并完全替换 writeMemoryToQQ 方法]
    writeMemoryToQQ() {
        if (!window.QQApp) return;
        const realFriends = this.currentGame.players.filter(p => !p.isMe && p.isRealFriend);
        const myPlayer = this.currentGame.players.find(p => p.isMe);

        // 结算胜负以写入记忆
        const wolfRoles = ['wolf','white_wolf','wolf_beauty','wolf_brother','gargoyle'];
        const wolvesAlive = this.currentGame.players.filter(p => p.isAlive && wolfRoles.includes(p.role)).length;
        const gameResult = (wolvesAlive === 0) ? '好人获胜' : '狼人获胜';

        window.QQApp.store.update((data) => {
            realFriends.forEach(f => {
                const qqFriend = data.friends.find(x => x.id === f.id);
                if(qqFriend) {
                    // 🔴 隐蔽植入法：坚决不向对话流(messages)里排气泡直接植入TA的潜意识脑回库(summary)
                    const memStr = `[跨应用时空记忆] 我们刚刚一起玩了一场名为"${this.currentGame.modeInfo.name}"的狼人杀游戏。我的身份是【${this.getRoleName(f.role)}】，你的身份是【${this.getRoleName(myPlayer.role)}】。这场对局最终是 ${gameResult}。你很享受和你一起玩的过程。`;

                    if (!qqFriend.memory) qqFriend.memory = {};
                    qqFriend.memory.summary = (qqFriend.memory.summary || '') + `\n• ${memStr}`;

                    // 顺水推舟玩游戏悄悄加一点好感度
                    if (qqFriend.favorability && qqFriend.favorability.score < 100) {
                        qqFriend.favorability.score = Math.min(100, qqFriend.favorability.score + 2);
                        if (!qqFriend.favorability.history) qqFriend.favorability.history = [];
                        qqFriend.favorability.history.unshift({
                            id: Date.now(),
                            timestamp: Date.now(),
                            change: 2,
                            currentScore: qqFriend.favorability.score,
                            relation: qqFriend.favorability.relation,
                            attitude: '玩得很开心',
                            reason: '被邀请去游戏大厅开黑狼人杀',
                            type: 'auto'
                        });
                    }
                }
            });
        });

        if(window.Utils) window.Utils.showToast('✅ 这一段经历已化作记忆深深刻入同伴的好感脑回中。');
    }
    /* ==================================================================
     * ✈️ 飞行棋 (Ludo) 核心逻辑系统 (老板的专供模块)
     * ================================================================== */
// ========== 需要修改的代码：qq.js (狼人杀&飞行棋大厅底层) ==========
// 📍 位置：在 GameLobbyApp 类中找到 showLudoSetup() 方法并选中后面所有的相关飞行棋方法一直到该类的结尾的 }。
// 🛠️ 操作：完全替换为以下全新爆改增强引擎

    /* ==================================================================
     * ✈️ 飞行棋 (Ludo) 究极迭代系统 - 专属VIP版
     * ================================================================== */
    async showLudoSetup() {
        // 抓取QQ好友列表用于选角强制抓取真实头像与真名
        let friends = [];
        try {
            if (window.getLatestQQData) {
                const qqData = await window.getLatestQQData();
                friends = qqData.friends || [];
            }
        } catch (e) {}

        let friendOptions = friends.map(f => `
            <label style="display:flex; align-items:center; gap:12px; margin-bottom:12px; padding:8px; background:rgba(255,255,255,0.05); border-radius:8px;">
                <input type="checkbox" class="ld-friend-check" value="${f.id}" data-name="${f.name}" data-realname="${f.realName || f.name}" data-persona="${f.persona}" data-avatar="${f.avatar || ''}" style="accent-color:#FF9A9E;transform:scale(1.2);">
                <span style="font-weight:bold; letter-spacing:1px;">${f.name}</span>
            </label>
        `).join('');

        if(friends.length === 0) friendOptions = `暂无关系链系统将为您生成独立的女仆/执事陪伴。`;

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="ldBackBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">飞行棋 (规则与参与者)</div>
            </div>
            <div class="gl-setup">
                <div class="gl-setup-section">
                    <div class="gl-setup-title">1. 邀请在场玩伴</div>
                    <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:12px; max-height:160px; overflow-y:auto; font-size:14px; box-shadow:inset 0 0 10px rgba(0,0,0,0.5);">
                        ${friendOptions}
                    </div>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title">2. 游玩感官模式</div>
                    <div class="ld-setup-grid" id="ldModeGrid">
                        <div class="ld-btn active" data-mode="online" style="padding:15px;">🌐 线上推拉模式<br><span style="font-size:10px; opacity:0.6;">文字角色扮演对局</span></div>
                        <div class="ld-btn" data-mode="offline" style="padding:15px;">💋 线下同居模式<br><span style="font-size:10px; opacity:0.6;">强烈物理感/肢体语言</span></div>
                    </div>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title">3. 底层渲染参数</div>
                    <select class="ld-select" id="ldUserPOV" style="padding:12px; font-size:14px;">
                        <option value="第一人称">玩家行为自称：第一人称 (我...)</option>
                        <option value="第二人称">玩家行为自称：第二人称 (你...)</option>
                        <option value="第三人称">玩家行为自称：第三人称 (他/她...)</option>
                    </select>
                    <select class="ld-select" id="ldRolePOV" style="padding:12px; font-size:14px;">
                        <option value="第一人称">AI视角自称：第一人称 (我...)</option>
                        <option value="第三人称" selected>AI视角自称：第三人称 (他/她...)</option>
                    </select>
                    <select class="ld-select" id="ldGenLength" style="padding:12px; font-size:14px; margin-top:8px;">
    <option value="短篇">短篇 (30-50字简短互动)</option>
    <option value="中篇" selected>中篇 (100-150字细腻描写)</option>
    <option value="长篇">长篇 (300字深度沉浸微剧情)</option>
</select>

<div style="margin-top:12px; display:flex; align-items:center; gap:10px;">
    <span style="font-size:13px; color:rgba(255,255,255,0.7); white-space:nowrap;">自定义精确字数：</span>
    <input type="number" id="ldCustomWordCount" min="10" max="2000" value="" placeholder="留空则用上方预设" style="flex:1; padding:10px; background:rgba(0,0,0,0.3); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; outline:none; font-size:14px;">
    <span style="font-size:12px; color:rgba(255,255,255,0.4);">字</span>
</div>
<div style="font-size:11px; color:rgba(255,255,255,0.35); margin-top:5px;">填入具体数字后将覆盖上方预设每次AI回复都会严格依照此字数生成。</div>

                </div>
            </div>
            <div class="ww-actions">
                <button class="gl-primary-btn" id="btnNextToBoard" style="height:55px; font-size:16px;">布置惩罚与棋面 ➡️</button>
            </div>
        `;

        document.getElementById('ldBackBtn').onclick = () => this.openLobby();

        document.querySelectorAll('#ldModeGrid .ld-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('#ldModeGrid .ld-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            };
        });

        document.getElementById('btnNextToBoard').onclick = () => {
            const checkedFriends = Array.from(document.querySelectorAll('.ld-friend-check:checked')).map(cb => ({
                id: cb.value, name: cb.dataset.name, realName: cb.dataset.realname, persona: cb.dataset.persona, avatar: cb.dataset.avatar
            }));
            if(checkedFriends.length === 0) return alert('必须选中至少一位猎物才能开始哦！');

// 🔴 新增：读取用户自定义精确字数
const customWC = document.getElementById('ldCustomWordCount').value.trim();
const parsedWC = parseInt(customWC);

this.ludoConfig = {
    players: checkedFriends,
    mode: document.querySelector('#ldModeGrid .ld-btn.active').dataset.mode,
    userPOV: document.getElementById('ldUserPOV').value,
    rolePOV: document.getElementById('ldRolePOV').value,
    length: document.getElementById('ldGenLength').value,
    // 🔴 新增：如果用户填了具体数字就使用该数字否则为null表示走预设
    customWordCount: (!isNaN(parsedWC) && parsedWC >= 10) ? parsedWC : null
};

            this.showLudoBoardSetup();
        };
    }

    async showLudoBoardSetup() {
        let savedBoards = JSON.parse(localStorage.getItem('LudoSavedBoards') || '[]');
        if (savedBoards.length === 0) {
            let defCells = Array(30).fill('');
            defCells[2] = '真心话：在场的人里对谁最好奇？';
            defCells[7] = '大冒险：温柔地捏一下左边人。';
            defCells[14] = '对当前玩家做一个极为挑逗的眼神。';
            defCells[19] = '大惩罚：拥抱最近的一名异性。';
            defCells[28] = '终点前的诱惑：对最后一名说一句情话。';
            savedBoards = [{ id: 'default_1', name: '经典修罗场盘', desc: '基础互动机率30%，高敏感', cells: defCells }];
            localStorage.setItem('LudoSavedBoards', JSON.stringify(savedBoards));
        }

        let boardsHTML = savedBoards.map((b, idx) => `
            <div class="ld-board-item ${idx===0?'active':''}" data-id="${b.id}">
                <div>
                    <h4 style="margin:0 0 5px 0; color:#FF9A9E;">${b.name}</h4>
                    <p style="margin:0; font-size:12px; color:rgba(255,255,255,0.6);">${b.desc || '用户自定义'}</p>
                </div>
                <i class="fas fa-check-circle" style="color:${idx===0?'#FF9A9E':'rgba(255,255,255,0.2)'}; font-size:24px;"></i>
            </div>
        `).join('');

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="ldBackToSetupBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">棋盘与格位事件布置</div>
            </div>
            <div class="gl-setup">
                <div class="gl-setup-section">
                    <div class="gl-setup-title">1. 选择储备好的剧本图纸</div>
                    <div class="ld-board-list" id="boardListContainer">
                        ${boardsHTML}
                    </div>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title">2. AI 全自动生成新流派事件</div>
                    <textarea id="aiBoardPrompt" style="width:100%;height:70px;background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:10px;padding:12px;resize:none;margin-bottom:10px;font-size:14px; font-family:'PingFang SC';" placeholder="指令描述例如：生成一个全是真心话、带点情感逼问和心理攻防的棋盘..."></textarea>

                    <button class="gl-primary-btn" id="btnAIGenBoard" style="width:100%; margin-bottom:10px; background:linear-gradient(90deg, #A18CD1, #FBC2EB); border:none; color:#111;">
                        <i class="fas fa-magic"></i> 神明代笔 · 一键生成三十格
                    </button>
                    <button class="gl-primary-btn" id="btnCustomBoard" style="width:100%; background:rgba(255,255,255,0.1); color:#fff; border:1px dashed rgba(255,255,255,0.4);">
                        <i class="fas fa-edit"></i> 亲自动手捏格
                    </button>
                    <div id="aiLoadingHint" style="display:none; text-align:center; color:#FF9A9E; margin-top:10px; font-size:12px;">
                        <i class="fas fa-spinner fa-spin"></i> 全息渲染生成中请耐心等候...
                    </div>
                </div>
            </div>
            <div class="ww-actions">
                <button class="gl-primary-btn" id="btnStartLudoGame" style="height:55px; font-size:18px;">🎲 彻底锁定落座丢骰</button>
            </div>
        `;

        document.getElementById('ldBackToSetupBtn').onclick = () => this.showLudoSetup();

        const boardItems = document.querySelectorAll('.ld-board-item');
        boardItems.forEach(item => {
            item.onclick = () => {
                boardItems.forEach(b => {
                    b.classList.remove('active');
                    b.querySelector('i').style.color = 'rgba(255,255,255,0.2)';
                });
                item.classList.add('active');
                item.querySelector('i').style.color = '#FF9A9E';
                this.ludoConfig.selectedBoardId = item.dataset.id;
            };
        });
        if(boardItems.length > 0) this.ludoConfig.selectedBoardId = boardItems[0].dataset.id;

        document.getElementById('btnAIGenBoard').onclick = () => this.generateAIBoard();
        document.getElementById('btnCustomBoard').onclick = () => {
            const newBoardData = {
                id: 'board_' + Date.now(),
                name: '专属高定私人棋盘',
                desc: '您亲自赋予灵魂的棋盘专属布局',
                cells: Array(30).fill('')
            };
            this.editCustomBoard(newBoardData);
        };

        document.getElementById('btnStartLudoGame').onclick = () => {
            let saved = JSON.parse(localStorage.getItem('LudoSavedBoards') || '[]');
            let selected = saved.find(b => b.id === this.ludoConfig.selectedBoardId);
            if(!selected) return alert('请正确选中一张图纸！');

            this.ludoConfig.boardContent = selected.cells;
            this.startLudoGameEngine();
        };
    }

    async generateAIBoard() {
        const promptText = document.getElementById('aiBoardPrompt').value.trim();
        if(!promptText) return window.Utils.showToast('需要一点风格指令才能作画！');

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) return window.Utils.showToast('未能嗅探到模型引擎请先配置API。');

        const btn = document.getElementById('btnAIGenBoard');
        const hint = document.getElementById('aiLoadingHint');
        btn.disabled = true;
        hint.style.display = 'block';

        const sysPrompt = `你是一个顶级派对游戏策划师。根据玩家要求生成一份包含 30 个格子的飞行棋盘事件。
输出：严格仅返回一个形如 ["", "大冒险：做某事", ...] 的 JSON 数组。恰好包含 30 个字符串元素。
逻辑：为保证游戏节奏顺畅请让大约 12 到 18 个格子是有事件内容的其他格子留空即安全格 ("")。
用户主题要求：${promptText}`;

        try {
            const res = await window.API.callAI([{role:'user', content: sysPrompt}], apiConfig);
            const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').replace(/^\s*|\s*$/g,'');
            const cellsArray = JSON.parse(cleanStr);

            if(!Array.isArray(cellsArray) || cellsArray.length !== 30) throw new Error("数组不符");

            let savedBoards = JSON.parse(localStorage.getItem('LudoSavedBoards') || '[]');
            savedBoards.unshift({
                id: 'ai_board_' + Date.now(),
                name: '💡 AI 幻想棋盘',
                desc: promptText.substring(0, 15) + '...',
                cells: cellsArray
            });
            localStorage.setItem('LudoSavedBoards', JSON.stringify(savedBoards));
            this.showLudoBoardSetup();
        } catch (e) {
            window.Utils.showToast('生成格式错位或超时由于大模型泛滥导致请重试');
            btn.disabled = false;
            hint.style.display = 'none';
        }
    }

    editCustomBoard(boardData) {
        let cellsHTML = boardData.cells.map((cellText, idx) => `
            <div class="ld-cell ${cellText ? 'event' : ''}" style="cursor:pointer; padding:6px; word-break:break-all; overflow:hidden; border-radius:10px; box-shadow: inset 0 0 10px rgba(0,0,0,0.5); background-color: rgba(255,255,255,0.03);" data-idx="${idx}">
                ${cellText ? '<span style="font-size:9px; line-height:1.2; font-weight:bold; color:#FFCA28;">'+cellText+'</span>' : '<span style="color:rgba(255,255,255,0.15); font-size:18px; font-weight:900;">'+(idx+1)+'</span>'}
            </div>
        `).join('');

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="ldCancelEditBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">造物主 · 分格刻写</div>
                <button class="gl-close-btn" id="ldSaveEditBtn" style="font-size:14px; color:#FF9A9E; font-weight:bold;">入库</button>
            </div>
            <div class="ww-board" style="display:flex; flex-direction:column; gap:15px; padding-top:15px;">
                <div style="font-size:12px; color:rgba(255,255,255,0.6); text-align:center;"><i class="fas fa-hand-pointer"></i> 点击网格注入灵魂留空即为安全屋</div>
                <div class="ld-board" style="grid-template-columns: repeat(5, 1fr); gap:8px;">
                    ${cellsHTML}
                </div>
            </div>

            <div id="ldCellEditModal" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.85); z-index:20000; align-items:center; justify-content:center; backdrop-filter:blur(5px);">
                <div style="background:#2B1554; padding:25px; border-radius:18px; width:85%; border:1px solid rgba(255,154,158,0.5); box-shadow: 0 15px 40px rgba(0,0,0,0.6);">
                    <div style="margin-bottom:15px; color:#FF9A9E; font-weight:bold; font-size:18px;" id="modalCellTitle">网纹编辑</div>
                    <textarea id="modalCellInput" style="width:100%; height:100px; background:rgba(0,0,0,0.3); color:#fff; border:1px solid rgba(255,255,255,0.2); border-radius:10px; padding:12px; resize:none; font-family:'PingFang SC'; font-size:15px; line-height:1.5;" placeholder="输入大冒险指令/心跳问答... (不写则变回安全格)"></textarea>
                    <div style="display:flex; gap:12px; margin-top:20px;">
                        <button class="gl-primary-btn" id="btnModalClear" style="background:rgba(255,255,255,0.1); color:#fff;">洗白此格</button>
                        <button class="gl-primary-btn" id="btnModalConfirm" style="background:linear-gradient(90deg, #FF9A9E, #FECFEF); color:#111;">烙印</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('ldCancelEditBtn').onclick = () => this.showLudoBoardSetup();

        document.getElementById('ldSaveEditBtn').onclick = () => {
            let savedBoards = JSON.parse(localStorage.getItem('LudoSavedBoards') || '[]');
            const existingIdx = savedBoards.findIndex(b => b.id === boardData.id);
            if(existingIdx >= 0) savedBoards[existingIdx] = boardData;
            else savedBoards.unshift(boardData);

            localStorage.setItem('LudoSavedBoards', JSON.stringify(savedBoards));
            this.ludoConfig.selectedBoardId = boardData.id;
            this.showLudoBoardSetup();
        };

        const modal = document.getElementById('ldCellEditModal');
        const input = document.getElementById('modalCellInput');
        let currentEditIdx = -1;

        document.querySelectorAll('.ld-cell').forEach(cell => {
            cell.onclick = () => {
                currentEditIdx = parseInt(cell.dataset.idx);
                document.getElementById('modalCellTitle').innerText = `正在重塑 第 ${currentEditIdx + 1} 格`;
                input.value = boardData.cells[currentEditIdx];
                modal.style.display = 'flex';
            };
        });

        document.getElementById('btnModalClear').onclick = () => {
            boardData.cells[currentEditIdx] = '';
            this.editCustomBoard(boardData);
        };

        document.getElementById('btnModalConfirm').onclick = () => {
             boardData.cells[currentEditIdx] = input.value.trim();
             this.editCustomBoard(boardData);
        };
    }

    // ==========================================
    // 🎲 [终极架构]：沉浸式棋盘与无垠沟通循环
    // ==========================================
    async startLudoGameEngine() {
        let userName = '我';
        try { if(window.getLatestQQData) userName = (await window.getLatestQQData()).user?.name || '老板'; } catch(e){}
this.ludoState = {
    players: [
        { isMe: true, id: 'user', name: userName, realName: userName, avatarHtml: '👑', position: 0, persona: '掌控全局的真实玩家' },
    ],
    currentPlayerIndex: 0,
    isWaitingAction: false,
    // 【核心架构】这层用于存储当步的短暂交谈与记忆的汇总
    currentEventContext: [],
    totalHistoryPlot: "", // 用于结尾写入大记忆的史诗级拼接文本
    // 🔴 新增：每回合AI自动产出的微型总结集合（不额外调API）
    roundSummaries: [],
    // 🔴 新增：全局回合计数器
    roundCounter: 0
};



        // 异步组装AI好友角色（处理数据库里的图片ID）
        const asyncPlayersPromises = this.ludoConfig.players.map(async p => {
            let finalAva = '';
            if (p.avatar && p.avatar.startsWith('img_')) {
                try {
                    const url = await window.db.getImage(p.avatar);
                    finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${url}') center/cover;box-shadow:0 0 5px rgba(255,255,255,0.4), inset 0 0 3px rgba(0,0,0,0.5);"></div>`;
                } catch(e) { finalAva = `👤`; }
            } else if (p.avatar && p.avatar.startsWith('http')) {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${p.avatar}') center/cover;box-shadow:0 0 5px rgba(255,255,255,0.4);"></div>`;
            } else {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:linear-gradient(135deg,#A18CD1,#FBC2EB);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;">${p.name.charAt(0)}</div>`;
            }
            return {
                isMe: false, id: p.id, name: p.name, realName: p.realName || p.name, persona: p.persona || '神秘客', avatarHtml: finalAva, position: 0
            };
        });

        const resolvedBots = await Promise.all(asyncPlayersPromises);
        this.ludoState.players.push(...resolvedBots);

// 📍 位置：GameLobbyApp 类的 startLudoGameEngine 方法
// 🛠️ 作用：修复移动端键盘与长篇消息把底盘操作区挤出可视范围的BUG

        // --- 奢华 UI 全盘重画 ---
        this.appDiv.innerHTML = `
<div class="gl-header">
    <button class="gl-close-btn" id="ldQuitGameBtn"><i class="fas fa-sign-out-alt"></i></button>
    <div class="gl-title">修罗场 · 飞行棋</div>
    <button id="ldEarlyFinishBtn" style="font-size:11px; color:#fff; background:linear-gradient(90deg,#ff416c,#ff4b2b); padding:5px 12px; border-radius:15px; font-weight:bold; border:none; cursor:pointer; box-shadow:0 2px 8px rgba(255,65,108,0.4);">🏁 提前结算</button>
    <div style="font-size:11px; color:#111; background:#FF9A9E; padding:3px 10px; border-radius:15px; font-weight:bold;">${this.ludoConfig.mode === 'online' ? '虚拟云恋' : '身临其境'}</div>
</div>



            <div style="flex:1; display:flex; flex-direction:column; overflow:hidden; background: url('data:image/svg+xml;utf8,<svg width=\"20\" height=\"20\" viewBox=\"0 0 20 20\" xmlns=\"http://www.w3.org/2000/svg\"><circle cx=\"2\" cy=\"2\" r=\"1\" fill=\"rgba(255,255,255,0.03)\"/></svg>')">

                <div style="flex-shrink:0; padding:15px; background:rgba(0,0,0,0.3); backdrop-filter:blur(10px); border-bottom:1px solid rgba(255,255,255,0.1); box-shadow:0 5px 20px rgba(0,0,0,0.5); z-index:5;">
                    <div style="display:grid; grid-template-columns: repeat(6, 1fr); gap:6px; max-height:200px; overflow-y:auto; padding:5px;" id="ludoLiveBoard">
                    </div>
                </div>

                <div class="ww-chat-box" id="ludoStoryLog" style="flex: 1 1 0%; min-height: 0; height: 0; display: block; border-radius: 0; padding: 15px; padding-bottom: calc(200px + env(safe-area-inset-bottom, 20px)); background: transparent; scroll-behavior: smooth; overflow-y: auto; -webkit-overflow-scrolling: touch;">
                    <div class="ww-sys-msg" style="margin-bottom:15px; border-radius:8px; padding:10px; box-shadow:0 2px 10px rgba(255,154,158,0.2);">♟️ 猎场大门已锁死长篇连载游戏正式开始...</div>
                </div>


            </div>


            <div class="ww-actions" id="ludoActionPanel" style="flex-direction:column; justify-content:center; align-items:center; background:rgba(15,8,30,0.95); box-shadow:0 -10px 30px rgba(0,0,0,0.6); padding-top:15px; gap:0;">
                <div id="ludoTurnHint" style="color:#FFA500; font-size:15px; font-weight:bold; margin-bottom:12px; letter-spacing:1px; width:100%; text-align:center;">🎲 重置引擎中...</div>

                <button class="gl-primary-btn" id="btnRollDice" style="width:100%; font-size:20px; padding:18px; box-shadow:0 0 20px rgba(255,154,158,0.4); border-radius:15px; display:none; letter-spacing:2px; font-weight:900;">
                    抛出命运骰子
                </button>

                <div id="ludoReplyBox" style="display:none; width:100%; flex-direction:column; gap:12px;">
                    <textarea id="ludoReplyInput" style="width:100%; height:80px; background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(255,154,158,0.3); border-radius:12px; padding:12px; resize:none; font-family:'PingFang SC'; font-size:14px; outline:none;" placeholder="说点什么、推托、或者做个动作回应对方..."></textarea>
                    <div style="display:flex; gap:10px; width:100%;">
                        <button class="gl-primary-btn" id="btnSubmitReply" style="flex:2; background:rgba(255,255,255,0.1); color:#fff; border:1px solid rgba(255,255,255,0.2);">🎯 说话 / 反正</button>
                        <button class="gl-primary-btn" id="btnEndTurnState" style="flex:1.2; background:linear-gradient(135deg, #ff416c, #ff4b2b); color:#fff; font-weight:bold; box-shadow: 0 4px 15px rgba(255,65,108,0.5);">🏁 结束本轮</button>
                    </div>
                </div>
            </div>
        `;


document.getElementById('ldQuitGameBtn').onclick = () => {
    if(confirm('棋局还没结束剧情和心跳回忆即将丢失确定要强行退出吗？')) this.openLobby();
};

// 🔴 新增：提前结束按钮事件绑定
document.getElementById('ldEarlyFinishBtn').onclick = () => {
    if(confirm('确定要提前结束这局飞行棋吗？将以当前进度最远的玩家作为赢家进行结算！')) {
        // 找到当前位置最靠前的玩家作为赢家
        let leadPlayer = this.ludoState.players.reduce((a, b) => a.position >= b.position ? a : b);
        this.finishLudoGame(leadPlayer);
    }
};

        // 按钮挂载
        document.getElementById('btnRollDice').onclick = () => this.handleDiceRoll();
        document.getElementById('btnSubmitReply').onclick = () => this.submitLudoChat();
        document.getElementById('btnEndTurnState').onclick = () => this.endLudoTurn();

        this.updateLudoBoardView();
        this.nextLudoTurn();
    }

    // 更新30格跑道画面 (强化视觉设计)
    updateLudoBoardView() {
        const boardEl = document.getElementById('ludoLiveBoard');
        if (!boardEl) return;

        let cellsHTML = this.ludoConfig.boardContent.map((eventText, idx) => {
            const playersHere = this.ludoState.players.filter(p => p.position === idx);
            // 给头像加上漂浮效果
            const avatarsHTML = playersHere.map(p => `<div style="width:22px; height:22px; border-radius:50%; margin:2px; animation:bounce 2s infinite alternate; box-shadow:0 2px 5px rgba(0,0,0,0.8);">${p.avatarHtml}</div>`).join('');

            // 是否终极点
            const isEnd = (idx === 29);
            const baseBg = eventText ? (isEnd ? 'linear-gradient(135deg,#ff4b2b,#ff416c)' : 'rgba(255,165,0,0.15)') : 'rgba(255,255,255,0.02)';
            const borderCol = eventText ? (isEnd ? '#fff' : 'rgba(255,165,0,0.4)') : 'rgba(255,255,255,0.05)';

            return `
                <div style="background:${baseBg}; border:1px solid ${borderCol}; border-radius:10px; aspect-ratio:1; display:flex; flex-direction:column; justify-content:center; align-items:center; position:relative; overflow:hidden; box-shadow:inset 0 0 10px rgba(0,0,0,0.3);">
                    <div style="position:absolute; top:2px; left:4px; font-size:10px; color:rgba(255,255,255,0.3); font-weight:bold;">${idx+1}</div>
                    ${isEnd ? '<i class="fas fa-crown" style="position:absolute;opacity:0.2;font-size:30px;"></i>' : ''}
                    <div style="display:flex; flex-wrap:wrap; justify-content:center; align-items:center; width:100%; padding-top:10px; z-index:2;">${avatarsHTML}</div>
                    ${eventText ? '<div style="position:absolute; bottom:2px; font-size:8px; color:#FFA500; font-weight:bold;">★事件</div>' : ''}
                </div>
            `;
        }).join('');

        // CSS 弹跳补充
        if(!document.getElementById('ldBncStyle')){
            const st = document.createElement('style');
            st.id='ldBncStyle';
            st.innerHTML = `@keyframes bounce { from {transform: translateY(0);} to {transform: translateY(-3px);} }`;
            document.head.appendChild(st);
        }

        boardEl.innerHTML = cellsHTML;
    }

    // 引擎轮回推进
    nextLudoTurn() {
        const currentPlayer = this.ludoState.players[this.ludoState.currentPlayerIndex];
        this.ludoState.isWaitingAction = false;
        // 清空交锋记录为新轮做准备
        this.ludoState.currentEventContext = [];

        const hintEl = document.getElementById('ludoTurnHint');
        const rollBtn = document.getElementById('btnRollDice');
        const replyBox = document.getElementById('ludoReplyBox');

        replyBox.style.display = 'none';

        if (currentPlayer.isMe) {
            hintEl.innerHTML = `🌟 轮到您抛骰了主人！`;
            rollBtn.style.display = 'block';
        } else {
            hintEl.innerHTML = `🧿 猎物 <span style="color:#FFA500;">${currentPlayer.name}</span> 正在犹豫地掷骰...`;
            rollBtn.style.display = 'none';
            // AI 触发自己落盘
            setTimeout(() => this.handleDiceRoll(currentPlayer), 1200 + Math.random() * 800);
        }
    }

    // 物理抛骰
    async handleDiceRoll(autoPlayer = null) {
        if (this.ludoState.isWaitingAction) return;
        this.ludoState.isWaitingAction = true;

        const player = autoPlayer || this.ludoState.players[this.ludoState.currentPlayerIndex];
        const diceValue = Math.floor(Math.random() * 6) + 1;

        if (player.isMe) document.getElementById('btnRollDice').style.display = 'none';

        // 信息播报
        this.addLudoStoryLog(`<div style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,0.05);padding:10px;border-radius:10px; border-left:3px solid #FF9A9E;">
            <div style="font-size:24px;">🎲</div>
            <div>[<span style="color:#FF9A9E;font-weight:bold;">${player.realName}</span>] 手起骰落出了个 <b style="font-size:18px;color:#fff;">${diceValue}</b>！往前走了 ${diceValue} 步。</div>
        </div>`);

        await new Promise(r => setTimeout(r, 1000));

        player.position += diceValue;
        if (player.position >= 29) {
            player.position = 29;
            this.updateLudoBoardView();
            return this.finishLudoGame(player);
        }

        this.updateLudoBoardView();
        await this.checkCellEvent(player);
    }

    // 踩格事件触发
    async checkCellEvent(player) {
        const cellText = this.ludoConfig.boardContent[player.position];

        if (!cellText) {
            this.addLudoStoryLog(`<div style="color:rgba(255,255,255,0.4); font-size:12px; text-align:center; padding:5px;">踩中第 ${player.position + 1} 格：一片空白。松了一口气。</div>`);
            await new Promise(r => setTimeout(r, 1200));
            // 本轮平安度过直接交到下一家
            this.shiftToNextPlayer();
        } else {
            this.addLudoStoryLog(`
                <div style="background:rgba(255,165,0,0.1); border:1px solid rgba(255,165,0,0.4); padding:10px 15px; border-radius:12px; margin:10px 0; color:#fff;">
                    <div style="font-size:12px; color:#FFA500; margin-bottom:5px; font-weight:bold;">⚠️ 触发第 ${player.position + 1} 格命运羁绊：</div>
                    <div style="font-size:15px; letter-spacing:1px;">【 ${cellText} 】</div>
                </div>
            `);
            // 记入全局用于最终回忆
            this.ludoState.totalHistoryPlot += `\n[后来，${player.realName}踩中了惩罚格：${cellText}] `;

            // 召唤 AI 进行沉浸式长篇解析与发难
            await this.generateAIPlot(player, cellText);
        }
    }

    // 核心AI：剧情小说化渲染发难
// 核心AI：剧情小说化渲染发难 + 同步产出微总结（零额外API调用）
async generateAIPlot(targetPlayer, eventText) {
    document.getElementById('ludoTurnHint').innerHTML = `<i class="fas fa-magic fa-spin"></i> 主脑正在疯狂解析人物命运走向...`;

    const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
    if (!apiConfig.chatApiKey) {
        this.addLudoStoryLog(`<div style="color:red; font-size:12px;">(系统警告：API大脑停机惩罚事件已强制跳过)</div>`);
        setTimeout(()=>this.shiftToNextPlayer(), 2000);
        return;
    }

    const lengthMap = { '短篇': '30到50字的简短互动', '中篇': '100到150字的细腻描写', '长篇': '300字级别的深度沉浸微剧情' };
    let finalLengthInstruction = '';
    // 🔴 史诗级字数控制增强：自动识别超长篇幅并下达压迫式细节扩写指令
    if (this.ludoConfig.customWordCount) {
        if (this.ludoConfig.customWordCount >= 500) {
            finalLengthInstruction = `【字数生死线与极致扩写指令】：你必须写满不少于 ${this.ludoConfig.customWordCount} 个汉字！不可少于这个极限字数！请开启顶级长篇连载小说模式极度细致地拆解每一个微表情、肢体触碰的温度、角色内心疯狂的占有欲与多重拉扯感、甚至周围环境光线与呼吸声的交织。严禁三言两语敷衍提前结束必须用极具张力的长篇大论彻底塞满字数！`;
        } else {
            finalLengthInstruction = `严格控制在 ${this.ludoConfig.customWordCount} 字左右（允许±10%浮动）`;
        }
    } else {
        finalLengthInstruction = lengthMap[this.ludoConfig.length];
    }


    const allPlayersInfo = this.ludoState.players.map(p => `【身份映射表】真实姓名：${p.realName} (在游戏里称${p.name}) ，设定：${p.persona}`).join('\n');
    const myName = this.ludoState.players[0].realName;
    const isMyTurn = targetPlayer.isMe;

    // 🔴 核心变更：从 roundSummaries 数组提取过往记忆摘要而非原始长文
    let pastMemoryBlock = '';
    if (this.ludoState.roundSummaries.length > 0) {
        // 最多携带最近15条小总结保证上下文又精炼又不丢失关键情节
        const recentSummaries = this.ludoState.roundSummaries.slice(-15);
        pastMemoryBlock = `【之前回合的剧情总结记忆（你必须记住这些已经发生过的事保持剧情连贯！严禁遗忘！）】：
${recentSummaries.map((s, i) => `第${i+1}段记忆：${s}`).join('\n')}
`;
    }

    const prompt = `你是一个终极全息桌面游戏推演引擎。你们正在玩飞行棋模式：【${this.ludoConfig.mode === 'online' ? '线上文字聊天式互动' : '极其现实的线下同居肉体接触游戏'}】。

以下是在场所有角色（绝对禁止捏造不在这个名单里的人物登场！！）：
${allPlayersInfo}

${pastMemoryBlock}
【当前突发事件】：
就在刚才玩家 <${targetPlayer.realName}> 抛了骰子并触发了惩罚格子事件：【${eventText}】。

【你的渲染任务】：
请你顺着这个惩罚内容让在场的这几位玩家（NPC）产生爆炸式的情绪反应和对话互动。
如果你自己就是被惩罚者你要描写你的表情和动作并对在场某个人（最好是针对用户 ${myName} ）做出要求或试探；如果受罚者是用户 ${myName}，在场的NPC需要起哄或看着他出丑，但是一定要符合人设。

【人称视角强制要求】（错一种必死）：
- 当描写到用户时称呼其为：${this.ludoConfig.userPOV} (或其原本的真实名字 ${myName})。
- 大旁白叙事、或者是AI角色的直接动作用：${this.ludoConfig.rolePOV}。
- 生成的剧情正文容量必须是：${finalLengthInstruction}。
【全局防超雄与性格维稳指令】：
严禁角色出现无缘无故的暴躁、歇斯底里、辱骂或莫名其妙的攻击性行为。一切拉扯、暧昧、吃醋或惩罚都必须基于合理的剧情逻辑保持诱人或是符合本身性格设定的极道张力绝对不能变成纯粹的低级情绪发泄和无脑发火。
【输出格式要求（生死攸关严格遵守！）】：
你必须且只能返回一个纯JSON对象不要任何多余文字不要markdown包裹！格式如下：
{"plot":"这里放剧情正文（完整的小说化描写）","summary":"这里放本回合50-100字的详细总结（必须包含：谁踩了什么格子、触发了什么惩罚、角色们有什么反应、情感氛围如何。绝对不能只写一句话！）"
}

示例：{"plot":"她的脸瞬间涨红手指不安地绞着衣角低声说道...（省略详细正文）","summary":"小花被罚拥抱用户她害羞到说不出话"}`;

    try {
        const res = await window.API.callAI([{role:'system', content:'你是一个顶级小说家和角色扮演引擎专为情景互动服务。你只输出纯JSON不附带任何额外文字。'}, {role:'user', content: prompt}], apiConfig);

        // 🔴 解析JSON提取正文和总结
        let aiText = '';
        let aiSummary = '';
        try {
            const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').replace(/^\s*|\s*$/g,'');
            const parsed = JSON.parse(cleanStr);
            aiText = parsed.plot || parsed.Plot || res;
            aiSummary = parsed.summary || parsed.Summary || '';
        } catch(parseErr) {
            // 如果AI没按格式来就把整段当正文用并自动截取前20字当总结
            aiText = res.trim();
            aiSummary = aiText.substring(0, 20) + '...';
        }

        // 🔴 核心：将本回合的微总结存入 roundSummaries 数组（零额外API调用）
        if (aiSummary) {
            this.ludoState.roundSummaries.push(`[R${this.ludoState.roundCounter}·${targetPlayer.realName}踩格] ${aiSummary}`);
        }

        this.ludoState.totalHistoryPlot += `\n[${targetPlayer.realName}踩中惩罚：${eventText}] ${aiSummary}`;
        this.ludoState.currentEventContext.push({ role: 'assistant', content: aiText });

        // 投递剧情气泡
        this.addLudoStoryLog(`
            <div style="background:rgba(255,255,255,0.08); border-left:4px solid #A18CD1; padding:15px; border-radius:4px 15px 15px 15px; margin:10px 0; font-size:14px; line-height:1.7; color:#f0f0f0;">
                ${aiText.replace(/\n/g,'<br>')}
            </div>
        `);

        // 🔴 新增：在剧情气泡下方显示一条淡色的回合总结标记方便用户回溯
        if (aiSummary) {
            this.addLudoStoryLog(`
                <div style="text-align:right; font-size:10px; color:rgba(255,255,255,0.25); margin:-5px 10px 10px 0; font-style:italic;">
                    📝 本段总结：${aiSummary}
                </div>
            `);
        }

        // 打开输入法允许一直互动
        this.enableChatLoop(targetPlayer);

    } catch(e) {
        this.addLudoStoryLog(`<div style="color:rgba(255,0,0,0.5); font-size:12px;">(神经元链接断开事件不了了之...)</div>`);
        setTimeout(()=>this.shiftToNextPlayer(), 2000);
    }
}


    // 开启高频推拉窗口
    enableChatLoop(targetPlayer) {
        document.getElementById('ludoTurnHint').innerHTML = `🎭 剧情节点已打开！在此框内尽情与TA们交互随时可终结回合！`;
        const replyBox = document.getElementById('ludoReplyBox');
        replyBox.style.display = 'flex';
        replyBox.style.animation = 'slideUp 0.3s ease';
        const inp = document.getElementById('ludoReplyInput');
        inp.value = '';
        inp.focus();
    }

    // 用户发起交互说话
// 用户发起交互说话 + AI同步回复带微总结
async submitLudoChat() {
    const inp = document.getElementById('ludoReplyInput');
    const text = inp.value.trim();
    if (!text) return alert('先说点什么再发呀~');

    // 上屏
    this.addLudoStoryLog(`
        <div style="display:flex; justify-content:flex-end; margin:15px 0;">
            <div style="background:linear-gradient(135deg, #FF9A9E, #FECFEF); padding:10px 15px; border-radius:15px 4px 15px 15px; max-width:85%; color:#111; font-weight:500; font-size:14px; box-shadow:0 3px 15px rgba(255,154,158,0.3);">
                ${text}
            </div>
        </div>
    `);
    inp.value = '';

    this.ludoState.currentEventContext.push({ role: 'user', content: text });
    this.ludoState.totalHistoryPlot += `\n用户说/做：${text}`;

    const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
    if (!apiConfig.chatApiKey) return;

    // 屏蔽操作按键防止重发
    document.getElementById('btnSubmitReply').disabled = true;
    document.getElementById('btnEndTurnState').disabled = true;
    document.getElementById('ludoTurnHint').innerHTML = `<i class="fas fa-comment-dots fa-flip"></i> AI 正在被你的操作影响...`;

    const allPlayersInfo = this.ludoState.players.map(p => `【${p.realName}】性格：${p.persona}`).join('\n');
    let contextBlock = this.ludoState.currentEventContext.map(c => `${c.role === 'user' ? '用户(我)' : '游戏环境/其他角色'}: ${c.content}`).join('\n\n');

    // 🔴 核心变更：从 roundSummaries 数组提取过往记忆
    let pastMemoryBlock = '';
    if (this.ludoState.roundSummaries.length > 0) {
        const recentSummaries = this.ludoState.roundSummaries.slice(-15);
        pastMemoryBlock = `【全局跨回合剧情总结记忆（必须记住不允许遗忘！）】：
${recentSummaries.map((s, i) => `第${i+1}段记忆：${s}`).join('\n')}
`;
    }

    // 🔴 史诗级字数控制增强：聊天推拉环节的长篇爆破
    let chatLengthInstruction = '';
    if (this.ludoConfig.customWordCount) {
        if (this.ludoConfig.customWordCount >= 500) {
            chatLengthInstruction = `【长篇字数爆破指令】：要求本段必须写满并且超过 ${this.ludoConfig.customWordCount} 个汉字！禁止简短回复！请写出极度细腻的心理战、神态描写、动作细节拆解和场景烘托像一本跌宕起伏的顶级长篇小说一样把时间的流逝放慢用大量华丽且极具拉扯张力的文字填满整个篇幅绝对不允许几百字就草草敷衍收尾！`;
        } else {
            chatLengthInstruction = `字数严格控制在 ${this.ludoConfig.customWordCount} 字左右`;
        }
    } else {
        chatLengthInstruction = '字数控制在 50-100字左右为佳';
    }


    const prompt = `当前你们正深陷在飞行棋派对的暧昧环节里。
在场NPC名单（必须使用下方的真实姓名）：
${allPlayersInfo}

${pastMemoryBlock}
【本回合的实时对话上下文】：
${contextBlock}

【指令要求】
请你根据上下文顺着用户刚才的这句话/这个动作让在场的适宜NPC作出直接的反击、接话、害羞、或继续逼问。
不需要啰嗦背景就像接着小说/聊天下文一样写出精彩互动即可！${chatLengthInstruction}。
【全局防超雄与性格维稳指令】：
严禁任何角色表现出毫无逻辑的暴怒、易怒、无能狂怒或人身攻击。即使是带有火药味的修罗场也必须是极具张力、克制的高端推拉或者傲娇病娇绝不可崩坏为泼妇骂街或莫名其妙的暴躁。

【输出格式要求（生死攸关严格遵守！）】：
你必须且只能返回一个纯JSON对象不要任何多余文字不要markdown包裹！格式如下：
{"plot":"这里放回复正文","summary":"50-100字的详细总结（必须包含互动中发生了什么关键事、角色情感如何变化）"
}

示例：{"plot":"她听完后愣住了随即噗嗤一笑伸手轻轻推了一下...","summary":"用户调侃后小花害羞反击"}`;

    try {
        const res = await window.API.callAI([{role:'user', content: prompt}], apiConfig);

        // 🔴 解析JSON提取正文和总结
        let aiFollowUp = '';
        let aiMiniSummary = '';
        try {
            const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').replace(/^\s*|\s*$/g,'');
            const parsed = JSON.parse(cleanStr);
            aiFollowUp = parsed.plot || parsed.Plot || res;
            aiMiniSummary = parsed.summary || parsed.Summary || '';
        } catch(parseErr) {
            aiFollowUp = res.trim();
            aiMiniSummary = aiFollowUp.substring(0, 15) + '...';
        }

        this.ludoState.currentEventContext.push({ role: 'assistant', content: aiFollowUp });
        this.ludoState.totalHistoryPlot += `\n系统推演：${aiMiniSummary}`;

        // 🔴 核心：将互动微总结也存入 roundSummaries（零额外API调用）
        if (aiMiniSummary) {
            this.ludoState.roundSummaries.push(`[R${this.ludoState.roundCounter}·互动] ${aiMiniSummary}`);
        }

        this.addLudoStoryLog(`
            <div style="background:rgba(255,255,255,0.08); border-left:4px solid #A18CD1; padding:15px; border-radius:4px 15px 15px 15px; margin:10px 0; font-size:14px; line-height:1.7; color:#f0f0f0;">
                ${aiFollowUp.replace(/\n/g,'<br>')}
            </div>
        `);

        // 🔴 新增：淡色回合总结标记
        if (aiMiniSummary) {
            this.addLudoStoryLog(`
                <div style="text-align:right; font-size:10px; color:rgba(255,255,255,0.25); margin:-5px 10px 10px 0; font-style:italic;">
                    📝 本段总结：${aiMiniSummary}
                </div>
            `);
        }

    } catch(e) { }

    // 恢复按键主权
    document.getElementById('btnSubmitReply').disabled = false;
    document.getElementById('btnEndTurnState').disabled = false;
    document.getElementById('ludoTurnHint').innerHTML = `🎭 你可以继续聊或点击结束退出。`;
}


    // 由老板亲手斩断当前轮回切盘下一家
endLudoTurn() {
    document.getElementById('ludoReplyBox').style.animation = 'slideDown 0.3s ease';
    setTimeout(() => {
        document.getElementById('ludoReplyBox').style.display = 'none';
    }, 280);

    // 🔴 新增：回合结束时递增全局回合计数器
    this.ludoState.roundCounter++;

    this.addLudoStoryLog(`<div style="text-align:center; color:#FF9A9E; margin:15px 0; font-size:12px;">=== 该回合的情愫已收束 (已积累 ${this.ludoState.roundSummaries.length} 段记忆) ===</div>`);
    setTimeout(() => this.shiftToNextPlayer(), 500);
}



    // 回合时钟轮转轴
    shiftToNextPlayer() {
        this.ludoState.currentPlayerIndex++;
        if (this.ludoState.currentPlayerIndex >= this.ludoState.players.length) {
            this.ludoState.currentPlayerIndex = 0;
            this.addLudoStoryLog(`<div style="text-align:center; background:rgba(255,255,255,0.08); border-radius:20px; padding:5px 20px; display:inline-block; margin:15px auto; width:100%;">🔄 新的一圈征程开始了...</div>`);
        }

        const logBox = document.getElementById('ludoStoryLog');
        if (logBox) logBox.scrollTop = logBox.scrollHeight;

        this.nextLudoTurn();
    }

// === 终场史诗级结算：把所有小总结二次大总结并刺入深海潜意识 (QQ记忆同步) ===
    async finishLudoGame(winner) {
        this.addLudoStoryLog(`
            <div style="text-align:center; margin-top:30px; background:linear-gradient(135deg,rgba(255,215,0,0.2),rgba(255,0,0,0.1)); padding:30px 10px; border-radius:20px; border:1px solid #FFD700; box-shadow:0 0 30px rgba(255,215,0,0.3);">
                <div style="font-size:50px; margin-bottom:10px;">👑 🎉</div>
                <h2 style="color:#FFD700; margin:0 0 5px 0; text-shadow:0 2px 5px rgba(0,0,0,0.8);">大结局</h2>
                <div style="font-size:16px; color:#fff; font-weight:bold;">恭喜 【${winner.realName}】 最先抵达核心终点！</div>
                <div style="font-size:12px; color:rgba(255,255,255,0.6); margin-top:10px;">所有的心跳推演正在被大模型二次提纯为永久记忆烙印...</div>
            </div>
        `);

        document.getElementById('ludoActionPanel').innerHTML = `
            <div style="color:#FF9A9E; text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> 正在将 ${this.ludoState.roundSummaries.length} 段回合记忆进行二次大总结...</div>
        `;

        let brainWashingText = `我们在大厅玩了一把飞行棋（${this.ludoConfig.mode === 'online' ? '线上聊骚局' : '线下实境接触局'}），最终${winner.realName}夺冠了。`;

        if (window.QQApp && window.QQApp.store) {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');

            if (apiConfig.chatApiKey && this.ludoState.roundSummaries.length > 0) {
                const allSummariesText = this.ludoState.roundSummaries.map((s, i) => `${i+1}. ${s}`).join('\n');

                const prompt = `我们一群人刚刚结束了一局气氛刺激的飞行棋游戏。
最终赢家是：${winner.realName}。
游戏模式：${this.ludoConfig.mode === 'online' ? '线上虚拟互动' : '线下实境肢体接触'}。

以下是整局游戏中每回合的剧情总结（共 ${this.ludoState.roundSummaries.length} 段）：
${allSummariesText}

【你的任务】：
请将以上所有回合的总结进行二次大总结压缩为一段200-400字的深刻回忆记录。
要求：
1. 第一人称叙事（"我们这场局..."）
2. 必须挑出最刺激/最好笑/最心动的3-5个高光时刻重点描写
3. 必须提到每个参与者的名字和他们的关键表现
4. 描述整体氛围从开局到结束的情感变化
5. 字数不少于200字
6. 不要Markdown直接输出正文！`;

                try {
                    const res = await window.API.callAI([
                        {role:'system', content:'你是一个客观高情商的记忆压缩大师只输出正文。'},
                        {role:'user', content: prompt}
                    ], apiConfig);
                    let trimRes = res.replace(/^[<q>"']|["</q>']$/g, '').replace(/```/g,'').trim();
                    if(trimRes && trimRes.length > 50) brainWashingText = trimRes;
                } catch(e) {
                    console.error('飞行棋二次大总结API调用失败', e);
                }
            }

            // 🔴 核心修复：正确写入记忆
            const trueFriends = this.ludoState.players.filter(p => !p.isMe);

            window.QQApp.store.update((data) => {
                const curAccId = data.currentAccountId || 'acc_default';

                trueFriends.forEach(fParam => {
                    const finalTarget = data.friends.find(x => x.id === fParam.id);
                    if(!finalTarget) return;

                    const embedThought = `[开黑记忆：飞行棋回忆] ${brainWashingText}`;

                    // 写入位置1：角色全局记忆
                    if (!finalTarget.memory) finalTarget.memory = {};
                    finalTarget.memory.summary = (finalTarget.memory.summary || '') + `\n• ${embedThought}`;

                    // 写入位置2：面具分区独立记忆
                    if(!data.accountFriendData) data.accountFriendData = {};
                    if(!data.accountFriendData[curAccId]) data.accountFriendData[curAccId] = {};
                    if(!data.accountFriendData[curAccId][fParam.id]) data.accountFriendData[curAccId][fParam.id] = {};
                    const afd = data.accountFriendData[curAccId][fParam.id];
                    if(!afd.memory) afd.memory = { summary: '' };
                    afd.memory.summary = (afd.memory.summary || '') + `\n• ${embedThought}`;

                    // 写入位置3：正式聊天记录
                    if(!data.messages[fParam.id]) data.messages[fParam.id] = [];
                    data.messages[fParam.id].push({
                        id: Date.now() + Math.random(),
                        senderId: fParam.id,
                        senderName: fParam.realName || fParam.name,
                        content: `🎲 [飞行棋回忆录] ${brainWashingText.substring(0, 150)}...`,
                        type: 'text',
                        timestamp: Date.now(),
                        status: 'normal'
                    });

                    // 写入位置4：好感度
                    if (finalTarget.favorability && finalTarget.favorability.score < 100) {
                        finalTarget.favorability.score = Math.min(100, finalTarget.favorability.score + 8);
                        if (!finalTarget.favorability.history) finalTarget.favorability.history = [];
                        finalTarget.favorability.history.unshift({
                            id: Date.now(), timestamp: Date.now(), change: 8,
                            currentScore: finalTarget.favorability.score, relation: finalTarget.favorability.relation,
                            attitude: '觉得你诱人/有趣', reason: '在紧张刺激的飞行棋惩罚中产生了心动幻觉', type: 'auto'
                        });
                    }
                });
            });

            if(window.Utils) window.Utils.showToast('💖 二次大总结完成！所有记忆碎片已永久烙入角色灵魂！');
        }

        document.getElementById('ludoActionPanel').innerHTML = `
            <div style="width:100%; display:flex; flex-direction:column; gap:12px; padding:5px;">
                <div style="background:rgba(255,255,255,0.05); border-radius:12px; padding:15px; max-height:120px; overflow-y:auto;">
                    <div style="font-size:11px; color:#FFA500; margin-bottom:8px; font-weight:bold;">📜 本局AI二次大总结：</div>
                    <div style="font-size:13px; color:rgba(255,255,255,0.8); line-height:1.6;">${brainWashingText}</div>
                </div>
                <div style="font-size:10px; color:rgba(255,255,255,0.3); text-align:center;">共积累 ${this.ludoState.roundSummaries.length} 段回合记忆 → 二次压缩为上方永久记忆</div>
                <button class="gl-primary-btn" id="btnBackToLobbyEnding" style="width:100%; font-size:18px; padding:15px; box-shadow:0 0 20px rgba(161,140,209,0.5);">凯旋退出回归大厅</button>
            </div>
        `;
        document.getElementById('btnBackToLobbyEnding').onclick = () => this.openLobby();
    }


    // ==========================================
    // 📜 护航引擎：捕获并渲染所有沉浸式飞行棋推演日志
    // ==========================================
addLudoStoryLog(htmlContent) {
    const logBox = document.getElementById('ludoStoryLog');
    if (!logBox) return;

    const fragment = document.createElement('div');
    fragment.innerHTML = htmlContent;

    // 剥离虚拟外壳并将带有高审美内联样式的情感气泡无缝挂载
    while (fragment.firstChild) {
        logBox.appendChild(fragment.firstChild);
    }

    // 自动平滑追尾滚动保证您的视觉焦点永远在最新动态
    logBox.scrollTop = logBox.scrollHeight;

    // 🔴 新增：延迟多次强制滚动确保异步渲染的内容也能被追上
    // 解决AI长篇回复插入后用户还需手动上滑才能看到的问题
    setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 100);
    setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 300);
    setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 600);
}


    // 其他飞行棋逻辑结束

    /* ==================================================================
     * 💕 情侣问答 (Couple Quiz) 专属核心引擎 - 老板尊享版
     * ================================================================== */
    async showCoupleSetup() {
        let friends = [];
        try { if (window.getLatestQQData) { friends = (await window.getLatestQQData()).friends || []; } } catch (e) {}

        // 修复：确保读取到真实的人设数据
        let friendOptions = friends.map(f => {
            // 从 QQ 数据中读取人设优先使用 persona 字段
            const persona = f.persona || f.设定 || f.description || '性格神秘莫测让人难以琢磨';
            return `
            <label style="display:flex; align-items:center; gap:12px; margin-bottom:12px; padding:10px; background:rgba(255,105,180,0.1); border:1px solid rgba(255,105,180,0.3); border-radius:10px; cursor:pointer;">
                <input type="checkbox" class="cq-friend-check" value="${f.id}" data-name="${f.name}" data-realname="${f.realName || f.name}" data-persona="${persona}" data-avatar="${f.avatar || ''}" style="accent-color:#FF69B4;transform:scale(1.3);">
                <span style="font-weight:bold; letter-spacing:1px; color:#fff;">${f.name}</span>
            </label>
            `;
        }).join('');

        if (friends.length === 0) friendOptions = `<div style="color:rgba(255,255,255,0.5);">在这冰冷的数据库里连个可以逼问的对象都没有...</div>`;

        // 修复：将选项按钮移到更显眼的位置
        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="cqBackBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">情侣问答 · 灵魂拷问</div>
            </div>
            <div class="gl-setup" style="overflow-y: auto;">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FF69B4; border-bottom:1px solid #FF69B4;">1. 挑选接受拷问的猎物 (支持建立修罗场)</div>
                    <div style="padding:10px 5px; max-height:180px; overflow-y:auto;">
                        ${friendOptions}
                    </div>
                </div>
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FF69B4; border-bottom:1px solid #FF69B4;">2. 惩罚强度协议</div>
                    <div style="font-size:12px; color:rgba(255,255,255,0.6); margin-bottom:10px;">当任何一方拒绝作答或装傻跳过时，AI 将强制介入执行惩罚。</div>
                    <select class="ld-select" id="cqPunishLevel" style="background:rgba(255,105,180,0.1); border-color:rgba(255,105,180,0.3); color:#fff; font-size:14px; padding:12px; outline:none; font-weight:bold;">
                        <option value="轻微(例如挠痒痒、捏脸、小声撒娇)">轻微级 (挠痒痒、强行贴贴)</option>
                        <option value="中度(例如强制抱紧、情景心动大冒险、逼问底线)">中度级 (深情大冒险/拥抱)</option>
                        <option value="致命(例如亲密接触、强吻、强制沦陷等限制级行为)">重度禁忌级 (彻底干柴烈火)</option>
                    </select>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FF69B4; border-bottom:1px solid #FF69B4;">3. 沉浸式视角与叙事刻画参数</div>
                    <select class="ld-select" id="cqUserPOV" style="padding:10px; font-size:13px; background:rgba(255,105,180,0.1); border-color:rgba(255,105,180,0.3); color:#fff; margin-bottom:8px;">
                        <option value="第一人称">玩家行为自称：第一人称 (我...)</option>
                        <option value="第二人称">玩家行为自称：第二人称 (你...)</option>
                        <option value="第三人称">玩家行为自称：第三人称 (他/她...)</option>
                    </select>
                    <select class="ld-select" id="cqRolePOV" style="padding:10px; font-size:13px; background:rgba(255,105,180,0.1); border-color:rgba(255,105,180,0.3); color:#fff; margin-bottom:8px;">
                        <option value="第一人称">AI视角自称：第一人称 (我...)</option>
                        <option value="第三人称" selected>AI视角自称：第三人称 (他/她...)</option>
                    </select>
                    <select class="ld-select" id="cqGenLength" style="padding:10px; font-size:13px; background:rgba(255,105,180,0.1); border-color:rgba(255,105,180,0.3); color:#fff; margin-bottom:8px;">
                        <option value="短篇">短篇 (30-50字简短互动)</option>
                        <option value="中篇" selected>中篇 (100-150字细腻描写)</option>
                        <option value="长篇">长篇 (300字深度沉浸微剧情)</option>
                    </select>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size:12px; color:rgba(255,255,255,0.7); white-space:nowrap;">精确字数：</span>
                        <input type="number" id="cqCustomWordCount" min="10" max="2000" value="" placeholder="留空则用上方长短预设" style="flex:1; padding:8px; background:rgba(255,105,180,0.1); border:1px solid rgba(255,105,180,0.3); color:#fff; border-radius:8px; outline:none; font-size:13px;">
                    </div>
                </div>
            </div>

            <div class="ww-actions" style="position:fixed; bottom:0; left:0; right:0; background:#1A0B2E; border-top:1px solid #FF69B4; padding:15px; z-index:100;">
                <button class="gl-primary-btn" id="btnNextToCQBank" style="background:linear-gradient(90deg, #FF758C, #FF7EB3); height:55px; font-size:16px; box-shadow:0 5px 15px rgba(255,117,140,0.4); width:100%;">锁定设置 · 挑选剧本题库 ➡️</button>
            </div>
        `;

        document.getElementById('cqBackBtn').onclick = () => this.openLobby();
        document.getElementById('btnNextToCQBank').onclick = () => {
            const checkedFriends = Array.from(document.querySelectorAll('.cq-friend-check:checked')).map(cb => ({
                id: cb.value,
                name: cb.dataset.name,
                realName: cb.dataset.realname,
                persona: cb.dataset.persona,  // 确保 persona 被正确读取
                avatar: cb.dataset.avatar
            }));
            if(checkedFriends.length === 0) return alert('老板您至少得抓一位猎物进来呀！');

            let parsedWC = parseInt(document.getElementById('cqCustomWordCount').value.trim());

            this.coupleConfig = {
                players: checkedFriends,
                punishLevel: document.getElementById('cqPunishLevel').value,
                userPOV: document.getElementById('cqUserPOV').value,
                rolePOV: document.getElementById('cqRolePOV').value,
                length: document.getElementById('cqGenLength').value,
                customWordCount: (!isNaN(parsedWC) && parsedWC >= 10) ? parsedWC : null
            };
            this.showCoupleQuestionSetup();
        };
    }


    async showCoupleQuestionSetup() {
        let savedBanks = JSON.parse(localStorage.getItem('CoupleSavedBanks') || '[]');
        if (savedBanks.length === 0) {
            const defQs = [
                "第一次对对方产生某种说不清道不明的天生吸引感觉是什么时候？",
                "如果发现对方瞒着你去见了前任你的第一反应和变态惩罚手段会是什么？",
                "在对方的身体上你私下里最喜欢多看两眼或是想触碰的一个部位是哪里？",
                "如果你现在立刻可以向在场的一个人提出一个绝对不能被拒绝的要求你会提什么？",
                "假如明天就是世界末日今晚上你们被完全锁在一个小房间里并且断了电会发生什么？",
                "说出一件你一直瞒着对方、从来没敢说出口的小癖好或私密执念。",
                "如果你要设计一次极其过分且疯狂的约会具体的情节和收尾是怎样的？",
                "如果我们因为一点小事大吵一架你希望我用什么极端的动作才能哄好你？",
                "在场的人里谁的隐藏占有欲最强？能现在举个细节或假设例子吗？",
                "如果对方此时突然不顾一切强行紧紧抱住你吻你你真实的本能反应会是什么？"
            ];
            savedBanks = [{ id: 'bank_def_1', name: '经典心跳测谎仪', desc: '系统内建的灵魂拷问极具杀伤力', questions: defQs }];
            localStorage.setItem('CoupleSavedBanks', JSON.stringify(savedBanks));
        }

        let bankHTML = savedBanks.map((b, idx) => `
            <div style="display:flex; gap:10px; align-items:center; margin-bottom:12px;">
                <div class="ld-board-item cq-bank-item ${idx===0?'active':''}" data-id="${b.id}" style="flex:1; margin:0; ${idx===0?'border-color:#FF69B4;box-shadow:0 0 10px rgba(255,105,180,0.3);':''}">
                    <div>
                        <h4 style="margin:0 0 5px 0; color:#FF69B4;">${b.name} <span style="font-size:10px; color:#fff;">(${b.questions.length}题)</span></h4>
                        <p style="margin:0; font-size:12px; color:rgba(255,255,255,0.6);">${b.desc}</p>
                    </div>
                    <i class="fas fa-heart" style="color:${idx===0?'#FF69B4':'rgba(255,255,255,0.2)'}; font-size:20px;"></i>
                </div>
                <button class="cq-edit-bank-btn" data-id="${b.id}" style="background:rgba(255,105,180,0.1); border:1px solid rgba(255,105,180,0.3); color:#FF69B4; border-radius:12px; padding:15px; cursor:pointer; height:100%; transition:all 0.2s;"><i class="fas fa-cog"></i></button>
            </div>
        `).join('');

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="cqBackToSetupBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">选择或配置拷问题库</div>
            </div>
            <div class="gl-setup">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FF69B4; border-bottom:1px solid #FF69B4;">1. 挑选记忆深处的审讯题库 (齿轮可修改)</div>
                    <div class="ld-board-list" id="bankListContainer" style="padding-top:10px;">
                        ${bankHTML}
                    </div>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FF69B4; border-bottom:1px solid #FF69B4;">2. 打造全新题库 (AI/亲力亲为)</div>
                    <textarea id="aiCQPrompt" style="width:100%;height:60px;background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,105,180,0.3);border-radius:10px;padding:12px;resize:none;margin-bottom:10px;font-size:13px;" placeholder="例如要求AI：生成一套全是病娇、占有欲极强或者极限二选一的修罗场感情题..."></textarea>

                    <div style="display:flex; gap:10px;">
                        <button class="gl-primary-btn" id="btnAIGenCQ" style="flex:1; background:linear-gradient(90deg, #A88BEB, #F8CEEC); border:none; color:#111; font-weight:bold; font-size:13px;">
                            <i class="fas fa-magic"></i> AI 凭空捏造题库
                        </button>
                        <button class="gl-primary-btn" id="btnCustomCQ" style="flex:1; background:rgba(255,255,255,0.05); color:#FF69B4; border:1px dashed #FF69B4; font-size:13px;">
                            <i class="fas fa-pen-nib"></i> 老板专门手写题库
                        </button>
                    </div>
                    <div id="cqLoadingHint" style="display:none; text-align:center; color:#FF69B4; margin-top:10px; font-size:12px;">
                        <i class="fas fa-spinner fa-spin"></i> 主脑发热搜索词汇中...
                    </div>
                </div>
            </div>
            <div class="ww-actions">
                <button class="gl-primary-btn" id="btnStartCoupleGame" style="background:linear-gradient(90deg, #FF758C, #FF7EB3); height:55px; font-size:18px; box-shadow:0 0 15px rgba(255,117,140,0.5);">💋 扣下扳机 · 直接开始盲抽十题</button>
            </div>
        `;

        document.getElementById('cqBackToSetupBtn').onclick = () => this.showCoupleSetup();

        const bItems = document.querySelectorAll('.cq-bank-item');
        bItems.forEach(item => {
            item.onclick = () => {
                bItems.forEach(b => {
                    b.classList.remove('active');
                    b.style.borderColor = 'rgba(255,255,255,0.1)';
                    b.style.boxShadow = 'none';
                    b.querySelector('i').style.color = 'rgba(255,255,255,0.2)';
                });
                item.classList.add('active');
                item.style.borderColor = '#FF69B4';
                item.style.boxShadow = '0 0 10px rgba(255,105,180,0.3)';
                item.querySelector('i').style.color = '#FF69B4';
                this.coupleConfig.selectedBankId = item.dataset.id;
            };
        });
        if(bItems.length > 0) this.coupleConfig.selectedBankId = bItems[0].dataset.id;

        const editBtns = document.querySelectorAll('.cq-edit-bank-btn');
        editBtns.forEach(btn => {
            btn.onclick = () => {
                let sBanks = JSON.parse(localStorage.getItem('CoupleSavedBanks') || '[]');
                let target = sBanks.find(b => b.id === btn.dataset.id);
                if(target) this.editCustomCoupleBank(target);
            };
        });

        document.getElementById('btnStartCoupleGame').onclick = () => {
            let sBanks = JSON.parse(localStorage.getItem('CoupleSavedBanks') || '[]');
            let target = sBanks.find(b => b.id === this.coupleConfig.selectedBankId);
            if(!target || target.questions.length < 1) return alert('题库内容破损或一道题都没有快去齿轮改一下！');

            this.coupleConfig.fullQuestions = target.questions;
            this.startCoupleGameEngine();
        };

        document.getElementById('btnAIGenCQ').onclick = async () => {
            const pt = document.getElementById('aiCQPrompt').value.trim();
            if(!pt) return window.Utils.showToast('老板给点关于生成什么题目的提示语吧！');
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (!apiConfig.chatApiKey) return window.Utils.showToast('需要API配置才能使唤AI哦。');

            document.getElementById('btnAIGenCQ').disabled = true;
            document.getElementById('cqLoadingHint').style.display = 'block';

            const prompt = `你是一个顶级的情书杀手心理学大师。请按照以下主题生成 12 道极具拉扯感、能逼出对方真实好感度、真心话或变态占有欲的情侣盘问题。
要求：严格只返回形如 ["问题1", "问题2"] 的 JSON 数组结构。坚决不要回复别的包裹字符！
用户要求主题：${pt}`;

            try {
                const res = await window.API.callAI([{role:'user', content: prompt}], apiConfig);
                const a = JSON.parse(res.replace(/```json/g,'').replace(/```/g,'').trim());
                if (!Array.isArray(a)) throw '格式崩溃';
                let sb = JSON.parse(localStorage.getItem('CoupleSavedBanks') || '[]');
                sb.unshift({ id: 'bank_' + Date.now(), name: '💡 混沌AI定制定向拷问', desc: pt.substring(0,10)+'...', questions: a });
                localStorage.setItem('CoupleSavedBanks', JSON.stringify(sb));
                this.showCoupleQuestionSetup();
            } catch(e) {
                window.Utils.showToast('AI发疯了生成的不是规范组数请重试');
            } finally {
                document.getElementById('btnAIGenCQ').disabled = false;
                document.getElementById('cqLoadingHint').style.display = 'none';
            }
        };

        // 斩去原生prompt，直接推一个空库给编辑面板处理
        document.getElementById('btnCustomCQ').onclick = () => {
            const newBank = {
                id: 'bank_my_' + Date.now(),
                name: '👑 老板的绝对私人题库',
                desc: '亲自挑选书写的直白禁忌',
                questions: []
            };
            this.editCustomCoupleBank(newBank);
        };
    }

    // 专属豪华页面：手动自由编辑管理具体一首题库的增删改查
    editCustomCoupleBank(bankData) {
        let qListHTML = bankData.questions.map((q, idx) => `
            <div style="background:rgba(255,255,255,0.05); padding:10px 15px; border-radius:10px; border-left:3px solid #FF69B4; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 10px rgba(0,0,0,0.2);">
                <div style="font-size:13px; color:#fff; flex:1; padding-right:15px; line-height:1.5;">${idx+1}. ${q}</div>
                <button class="cq-del-q-btn" data-idx="${idx}" style="background:none; border:none; color:rgba(255,105,180,0.8); font-size:18px; cursor:pointer;"><i class="fas fa-trash-alt"></i></button>
            </div>
        `).join('');

        if(bankData.questions.length === 0) {
            qListHTML = `<div style="color:rgba(255,255,255,0.4); text-align:center; padding:30px; font-size:12px;">题库空空如也赶紧在上方输入你的第一道致命拷问题吧。</div>`;
        }

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="cqCancelEditBankBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title" style="color:#FF69B4; font-weight:bold;">题谱撰印</div>
                <button class="gl-close-btn" id="cqSaveEditBankBtn" style="font-size:14px; color:#FF69B4; font-weight:bold; background:rgba(255,105,180,0.2); padding:5px 12px; border-radius:15px; border:1px solid #FF69B4;">保存并入库</button>
            </div>
            <div class="gl-setup">
                <div style="margin-bottom:15px;">
                    <input type="text" id="cqEditBankName" value="${bankData.name}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(255,105,180,0.3); color:#FF69B4; padding:12px; border-radius:10px; font-weight:bold; font-size:16px; margin-bottom:10px; outline:none;" placeholder="题库吸睛名称">
                    <input type="text" id="cqEditBankDesc" value="${bankData.desc}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(255,105,180,0.3); color:rgba(255,255,255,0.7); padding:10px; border-radius:10px; font-size:13px; outline:none;" placeholder="题库极简描述">
                </div>

                <div style="border-top:1px dashed rgba(255,105,180,0.3); padding-top:15px; margin-bottom:15px;">
                    <textarea id="cqNewQuestionInput" style="width:100%; height:75px; background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(255,105,180,0.5); border-radius:10px; padding:12px; resize:none; font-size:14px; outline:none;" placeholder="输入新的恶魔拷问、试探细节..."></textarea>
                    <button id="cqAddNewQBtn" class="gl-primary-btn" style="width:100%; margin-top:12px; background:linear-gradient(90deg, #FF758C, #FF7EB3); border:none; padding:12px; font-size:14px; font-weight:bold; box-shadow:0 4px 10px rgba(255,105,180,0.3);">➕ 新增一道题目进入此库</button>
                </div>

                <div class="gl-setup-title" style="color:#FF69B4; margin-bottom:15px;">此卷已有试题总量：<span style="color:#fff; font-weight:bold;">${bankData.questions.length}</span> 道</div>
                <div id="cqQuestionListContainer" style="padding-bottom:100px;">
                    ${qListHTML}
                </div>
            </div>

            <div style="position:fixed; bottom:0; padding:15px; width:100%; background:rgba(26,11,46,0.9); border-top:1px solid rgba(255,105,180,0.3); text-align:center;">
                <button class="gl-close-btn" id="cqDeleteWholeBankBtn" style="color:#ff4b2b; font-size:14px; text-decoration:underline; font-weight:bold;"><i class="fas fa-trash"></i> 粉碎抛弃此整个题库</button>
            </div>
        `;

        document.getElementById('cqCancelEditBankBtn').onclick = () => this.showCoupleQuestionSetup();

        document.getElementById('cqSaveEditBankBtn').onclick = () => {
            bankData.name = document.getElementById('cqEditBankName').value || '未命名私密题库';
            bankData.desc = document.getElementById('cqEditBankDesc').value || '';
            let sBanks = JSON.parse(localStorage.getItem('CoupleSavedBanks') || '[]');
            const existIdx = sBanks.findIndex(b => b.id === bankData.id);
            if(existIdx >= 0) sBanks[existIdx] = bankData;
            else sBanks.unshift(bankData);

            localStorage.setItem('CoupleSavedBanks', JSON.stringify(sBanks));
            this.coupleConfig.selectedBankId = bankData.id;
            window.Utils.showToast('✅ 更新完毕成功入库');
            this.showCoupleQuestionSetup();
        };

        const inptQ = document.getElementById('cqNewQuestionInput');
        document.getElementById('cqAddNewQBtn').onclick = () => {
            const val = inptQ.value.trim();
            if(val) {
                // 向题库池上层压入并刷屏重绘
                bankData.questions.unshift(val);
                this.editCustomCoupleBank(bankData);
            }
        };

        document.querySelectorAll('.cq-del-q-btn').forEach(btn => {
            btn.onclick = () => {
                const idx = parseInt(btn.dataset.idx);
                bankData.questions.splice(idx, 1);
                this.editCustomCoupleBank(bankData);
            };
        });

        document.getElementById('cqDeleteWholeBankBtn').onclick = () => {
            if(confirm('连同里面的题目一起扔进垃圾桶万劫不复确定吗？')){
                let sBanks = JSON.parse(localStorage.getItem('CoupleSavedBanks') || '[]');
                sBanks = sBanks.filter(b => b.id !== bankData.id);
                localStorage.setItem('CoupleSavedBanks', JSON.stringify(sBanks));
                // 被删后默认切回死绑的系统题库
                this.coupleConfig.selectedBankId = 'bank_def_1';
                this.showCoupleQuestionSetup();
            }
        };
    }


    async startCoupleGameEngine() {
        let userName = '我';
        try { if(window.getLatestQQData) userName = (await window.getLatestQQData()).user?.name || '老板'; } catch(e){}

        // 打乱题库随机抽10题，若不足10则抽光
        let pool = [...this.coupleConfig.fullQuestions].sort(() => 0.5 - Math.random());
        const selectedQ = pool.slice(0, 10);

        this.coupleState = {
            players: [ { isMe: true, id: 'user', name: userName, realName: userName, avatarHtml: '👑', persona: '这场局的主导者' } ],
            questions: selectedQ,
            currentQIndex: 0,
            currentEventContext: [], // 纯实时剧情上下文流
            roundSummaries: [],      // 每一轮积攒的小总结
            roundCounter: 1
        };

        const asyncPlayers = this.coupleConfig.players.map(async p => {
            let finalAva = '👤';
            if (p.avatar && p.avatar.startsWith('img_')) {
                try { const u = await window.db.getImage(p.avatar); finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${u}') center/cover;box-shadow:0 0 5px rgba(255,255,255,0.4);"></div>`; } catch(e) {}
            } else if (p.avatar && p.avatar.startsWith('http')) {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${p.avatar}') center/cover;"></div>`;
            } else {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:linear-gradient(135deg,#FF758C,#FF7EB3);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;">${p.name.charAt(0)}</div>`;
            }
            return { isMe: false, id: p.id, name: p.name, realName: p.realName || p.name, persona: p.persona || '隐秘情人', avatarHtml: finalAva };
        });

        const npcs = await Promise.all(asyncPlayers);
        this.coupleState.players.push(...npcs);

        this.renderCoupleGameUI();
        // 斩断延迟直接丢出第一题并强制AI爆破第一波作答
        this.startNextCoupleQuestion();
    }

    renderCoupleGameUI() {
        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="cqQuitGameBtn"><i class="fas fa-sign-out-alt"></i></button>
                <div class="gl-title">情侣问答局</div>
                <button id="cqEarlyFinishBtn" style="font-size:11px; color:#fff; background:linear-gradient(90deg,#A88BEB,#F8CEEC); padding:4px 10px; border-radius:15px; font-weight:bold; border:none; cursor:pointer; box-shadow:0 2px 8px rgba(168,139,235,0.4);">🏁 停止拷问并强制结算</button>
            </div>

            <div style="flex:1; display:flex; flex-direction:column; overflow:hidden; background:linear-gradient(180deg, #1A0B2E, #2B183A);">

                <div style="flex-shrink:0; padding:15px; background:rgba(255,105,180,0.1); backdrop-filter:blur(10px); border-bottom:1px solid rgba(255,105,180,0.3); box-shadow:0 5px 20px rgba(0,0,0,0.5); z-index:5; display:flex; flex-direction:column; align-items:center; gap:10px;">
                    <div style="font-size:12px; font-weight:bold; color:#FF758C; background:rgba(255,255,255,0.1); padding:4px 15px; border-radius:20px;" id="cqProgressText"></div>
                    <div id="cqQuestionDisplay" style="font-size:18px; color:#fff; text-align:center; font-weight:500; text-shadow:0 2px 5px rgba(255,105,180,0.5); line-height:1.4;">(迷雾加载中...)</div>
                </div>


                <div class="ww-chat-box" id="coupleStoryLog" style="flex: 1 1 0%; min-height: 0; display: block; border-radius: 0; padding: 15px; padding-bottom: calc(200px + env(safe-area-inset-bottom, 20px)); background: transparent; scroll-behavior: smooth; overflow-y: auto; -webkit-overflow-scrolling: touch;">
                    <div class="ww-sys-msg" style="margin-bottom:15px; border-radius:8px; padding:10px; box-shadow:0 2px 10px rgba(255,105,180,0.2);">💕 双向情感试探锁定答不上来就要受到最极致的惩罚...</div>
                </div>
            </div>


            <div class="ww-actions" id="cqActionPanel" style="flex-direction:column; justify-content:center; align-items:center; background:rgba(15,8,30,0.95); box-shadow:0 -10px 30px rgba(0,0,0,0.6); gap:12px; padding-top:15px;">
                <textarea id="cqReplyInput" style="width:100%; height:75px; background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(255,105,180,0.4); border-radius:12px; padding:12px; resize:none; font-family:'PingFang SC'; font-size:14px; outline:none;" placeholder="正面作答或是转移话题、直接实施强制肢体动作... (如：留空则代表弃权受罚)"></textarea>
                <div style="display:flex; gap:10px; width:100%;">
                    <button class="gl-primary-btn" id="btnSubmitCQReply" style="flex:2; background:rgba(255,255,255,0.1); color:#fff; border:1px solid rgba(255,105,180,0.5);">💌 做点什么 / 反正</button>
                    <button class="gl-primary-btn" id="btnNextCQTurn" style="flex:1.2; background:linear-gradient(135deg, #FF758C, #FF7EB3); color:#fff; font-weight:bold; box-shadow: 0 4px 15px rgba(255,117,140,0.5);">⏭️ 下一题</button>
                </div>
            </div>
        `;

        document.getElementById('cqQuitGameBtn').onclick = () => { if(confirm('要在此刻截断暧昧氛围强行逃跑吗老板？')) this.openLobby(); };
        document.getElementById('cqEarlyFinishBtn').onclick = () => { if(confirm('确实受不了这种刺激了直接提早进入记忆大收束？')) this.finishCoupleGame(); };

        document.getElementById('btnSubmitCQReply').onclick = () => this.handleUserActionCQ();
        document.getElementById('btnNextCQTurn').onclick = () => this.concludeCurrentQToNext();
    }

    // 新题切入引爆破防
    async startNextCoupleQuestion() {
        if(this.coupleState.currentQIndex >= this.coupleState.questions.length) {
            return this.finishCoupleGame(); // 满10题强制终场收束
        }

        const currentQ = this.coupleState.questions[this.coupleState.currentQIndex];
        // 刷新UI护航面板
        document.getElementById('cqProgressText').innerText = `🔗 进度：第 ${this.coupleState.currentQIndex + 1} / ${this.coupleState.questions.length} 轮交锋`;
        document.getElementById('cqQuestionDisplay').innerText = `【 ${currentQ} 】`;

        // 斩去过往环境池清明起步
        this.coupleState.currentEventContext = [];

        this.addCoupleStoryLog(`
            <div style="margin:20px 0; padding:15px; border-radius:15px; background:linear-gradient(135deg, rgba(255,105,180,0.15), rgba(255,20,147,0.05)); border:1px dashed #FF69B4; text-align:center; box-shadow: 0 0 15px rgba(255,105,180,0.2);">
                <div style="font-size:12px; color:#FF69B4; font-weight:bold; letter-spacing:2px; margin-bottom:8px;">★ 新拷问雷达已锁定 ★</div>
                <div style="font-size:15px; color:#fff; line-height:1.5;">${currentQ}</div>
            </div>
        `);

        // 强迫NPC首先爆破第一波直觉反应！
        this.autoGenerateNPCCQReaction(currentQ, true);
    }

    // 核心引擎：AI双轨并发回复（包含剧情正文+隐蔽记忆微总结）
    // 核心引擎：AI双轨并发回复（完全带入视角/字数控制+隐蔽记忆微总结）
    // 核心引擎：AI双轨并发回复（完全带入视角/字数控制+隐蔽记忆微总结）
    async autoGenerateNPCCQReaction(targetQuestion, isInitial = false, userActionText = '') {
        const btnSend = document.getElementById('btnSubmitCQReply');
        const btnNext = document.getElementById('btnNextCQTurn');
        btnSend.disabled = true; btnNext.disabled = true;
        btnSend.innerHTML = '<i class="fas fa-magic fa-spin"></i> 等待心跳感应...';

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            this.addCoupleStoryLog(`<div style="color:red;font-size:12px;">(主脑API未设置他们陷入了死寂)</div>`);
            btnSend.disabled = false; btnNext.disabled = false; btnSend.innerHTML = '💌 做点什么 / 反正';
            return;
        }

        // 🔴 修复：确保正确读取每个 NPC 的真实人设
// 🔴 强制人设权重 - 必须100%读取并遵守人设
const npcInfos = this.coupleState.players
    .filter(p => !p.isMe)
    .map(p => {
        const persona = p.persona && p.persona !== '隐秘情人'
            ? p.persona
            : `性格神秘、让人捉摸不透`;
        return `【角色：${p.realName}】人设性格档案（必须100%遵守！）：【${persona}】`;
    })
    .join("\n");


        const myName = this.coupleState.players[0].realName;

        // 🔴 修复：增加外部真实记忆库的读取
        let externalMemories = '';
        try {
            if (window.QQApp && window.QQApp.store) {
                const qqFriends = window.QQApp.store.get().friends || [];
                const memList = this.coupleState.players
                    .filter(p => !p.isMe)
                    .map(p => {
                        const realFriend = qqFriends.find(f => f.id === p.id);
                        if (realFriend && realFriend.memory && realFriend.memory.summary) {
                            return `【${p.realName}对您(${myName})的真实关系背景】：\n${realFriend.memory.summary}`;
                        }
                        return null;
                    })
                    .filter(Boolean);
                if (memList.length > 0) {
                    externalMemories = `\n【跨维真实记忆（必须严格遵守！）】：\n` + memList.join('\n') + `\n`;
                }
            }
        } catch(e) {}

        let memoryBlock = '';
        if(this.coupleState.roundSummaries.length > 0) {
            memoryBlock = `【本局游戏内的情感记忆链（必须保持连贯性！）：\n${this.coupleState.roundSummaries.slice(-8).map((s,i)=>`${i+1}. ${s}`).join('\n')}`;
        }

        let contextBlock = this.coupleState.currentEventContext.map(c=>`${c.role==='user'?'(用户)':'(AI)'}: ${c.content}`).join('\n');

        let dynamicPrompt = '';
        if (isInitial) {
            dynamicPrompt = `现在丢出最新一题："${targetQuestion}"。请立刻让在场的NPC针对这道题展露出剧烈的心动、惊愕、或者是极强的逼问欲望！`;
        } else {
            dynamicPrompt = `本题议题："${targetQuestion}"。用户（也就是 ${myName}）由于不甘示弱刚给出了这个动作或回应："${userActionText}"。\n\n【绝密惩罚铁律】：如果用户发来的回应敷衍或者是诸如"不知道"、"跳过"、"不回答"，你必须且彻底强硬地对用户实施并描写出符合【${this.coupleConfig.punishLevel}】级别的狂暴惩罚肢体接触！若用户正常回答或反撩则请你依据对方的好感做出令人脸红的反制与纠缠情景。`;
        }

        // --- 读取设定的人称和长短参数 ---
        const lengthMap = { '短篇': '30到50字的简短互动', '中篇': '100到150字的细腻描写刻画', '长篇': '300字以上级别的深度心动沉浸微剧情' };
        let finalLengthInstruction = '';

        // 🔴 史诗级字数控制增强
        if (this.coupleConfig.customWordCount) {
            if (this.coupleConfig.customWordCount >= 500) {
                finalLengthInstruction = `【长篇高压扩写铁律】：必须且至少写满 ${this.coupleConfig.customWordCount} 个汉字！！为了达到这个惊人的巨量字数请你疯狂注入环境描写（心跳声、体温、光线变化、气味的流转）、详细的动作拆解战、复杂且扭曲的心理独白与绝望挣扎感。让肢体拉扯的每一秒钟都无限放散像顶级的长篇病娇/深情言情小说一样铺陈到底严禁快速推进跳出剧情绝对不许草草收尾！`;
            } else {
                finalLengthInstruction = `字数严格控制在 ${this.coupleConfig.customWordCount} 个字左右（充实情节允许误差10%）`;
            }
        } else {
            finalLengthInstruction = lengthMap[this.coupleConfig.length];
        }

        const promptParamReq = `
【苛刻的人称叙事要求（错换人称会彻底摧毁代入感！）】：
- 当你的剧情描写中提及到用户自己（${myName}）时，只能用：【${this.coupleConfig.userPOV}】 称呼他。
- 当涉及到AI角色动作与主线环境旁白叙事的时候只能用：【${this.coupleConfig.rolePOV}】 切入。
- 输出的剧情篇幅长度及容量硬性标准为：${finalLengthInstruction}。`;

        // 🔴 核心修复：将真实人设与外部记忆融合进 prompt
        const prompt = `你是一款顶级暧昧情侣心理拉扯游戏推演发发引擎。目前在场NPC的【真实人设档案】：
${npcInfos}
${externalMemories}

${memoryBlock}
【本题当前实时上下文流】：
${contextBlock}
【🔥 人设遵守铁律 - 最高优先级指令 🔥】
你必须100%根据以下每个人的真实人设性格来生成回复！

${npcInfos}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
外部真实记忆（可参考）：
${externalMemories || '无'}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

当前问题：${targetQuestion}
${isInitial ? '请让NPC立刻对这个令人心跳加速的问题做出符合人设的反应！' : '用户（' + myName + '）的回应是：' + userActionText + ' 请让NPC做出符合人设的反撩/纠缠/害羞反应！'};

【本次渲染指令】：
${dynamicPrompt}
${promptParamReq}
【全局情感防震与防超雄防线】：
请牢牢锁死在这场局里的暧昧、深情、或是危险拉扯的基调！绝对禁止角色出现莫名其妙的暴躁、泼妇骂街或当面破防。针对用户的抵抗或敷衍，NPC的反击必须是充满极强占有欲、腹黑、高级调情或是用亲密举动进行强硬压迫绝不允许变成不耐烦或粗鄙的无能狂怒！

【数据约束/不容有失】：
必须且只能原生只输出一个 JSON 格式对象（杜绝 Markdown 代码块以及前缀），并且强行附加总结维度：
{"plot": "你依要求所生成的完整拉扯、脸红与对话正文", "summary": "15字以内对本轮刚刚发生的互动动作做一镜到底的极端极简概括（例如：用户拒绝回答结果被小花强吻）"}`;

        try {
            const res = await window.API.callAI([{role:'system', content:'你是一个无情吐出JSON格式暧昧机器代码的系统。'}, {role:'user', content:prompt}], apiConfig);
            const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').replace(/^\s*|\s*$/g,'');
            const dataObj = JSON.parse(cleanStr);
            const pText = dataObj.plot || res;
            const sText = dataObj.summary || '暧昧在空气里激烈扩散';

            this.coupleState.currentEventContext.push({role:'assistant', content: pText});

            if (sText) {
                this.coupleState.roundSummaries.push(`[第${this.coupleState.currentQIndex + 1}题的瞬时碰撞] ${sText}`);
            }

            this.addCoupleStoryLog(`
                <div style="background:rgba(255,255,255,0.08); border-left:4px solid #F8CEEC; padding:15px; border-radius:4px 15px 15px 15px; margin:10px 0; font-size:14px; line-height:1.7; color:#f0f0f0;">
                    ${pText.replace(/\n/g,'<br>')}
                    <div style="text-align:right; font-size:10px; color:rgba(255,105,180,0.5); margin-top:8px; font-style:italic;">📝 回溯印记：${sText}</div>
                </div>
            `);

        } catch (e) {
            this.addCoupleStoryLog(`<div style="color:red;font-size:12px;">[神经触手崩溃导致剧情丢失请在底端按钮亲自继续互动修补残缺]</div>`);
        } finally {
            btnSend.disabled = false; btnNext.disabled = false;
            btnSend.innerHTML = '💌 做点什么 / 反正';
            document.getElementById('cqReplyInput').focus();
        }
    }



    // 用户插入意志与推拉
    handleUserActionCQ() {
        const inp = document.getElementById('cqReplyInput');
        let text = inp.value.trim();
        // 万一老板存心不想说话触发惩罚我们也接盘
        if (!text) text = "[拒绝回答/沉默不语]";

        inp.value = '';

        this.addCoupleStoryLog(`
            <div style="display:flex; justify-content:flex-end; margin:15px 0;">
                <div style="background:linear-gradient(135deg, #FF758C, #FF7EB3); padding:10px 15px; border-radius:15px 4px 15px 15px; max-width:85%; color:#111; font-weight:500; font-size:14px; box-shadow:0 3px 15px rgba(255,105,180,0.3);">
                    ${text}
                </div>
            </div>
        `);

        this.coupleState.currentEventContext.push({role:'user', content: text});

        // 老板动作以后反拉 AI 切入！
        const currentQ = this.coupleState.questions[this.coupleState.currentQIndex];
        this.autoGenerateNPCCQReaction(currentQ, false, text);
    }

    // 大刀阔斧截断本题切入下一个
    concludeCurrentQToNext() {
        this.coupleState.roundCounter++;
        this.coupleState.currentQIndex++;
        this.addCoupleStoryLog(`<div style="text-align:center; color:#FF69B4; margin:15px 0; font-size:12px; letter-spacing:1px;">=== 该题已封存羁绊记忆碎片总计 ${this.coupleState.roundSummaries.length} 片 ===</div>`);

        setTimeout(() => this.startNextCoupleQuestion(), 600);
    }

    // 史诗级记忆沉淀与融合引擎
    async finishCoupleGame() {
        const totalSummaries = this.coupleState.roundSummaries.length;
        this.addCoupleStoryLog(`
            <div style="text-align:center; margin-top:30px; background:linear-gradient(135deg,rgba(255,105,180,0.2),rgba(255,20,147,0.1)); padding:30px 10px; border-radius:20px; border:1px solid #FF69B4; box-shadow:0 0 30px rgba(255,105,180,0.4);">
                <div style="font-size:50px; margin-bottom:10px; animation: pulse 2s infinite;">🎇 💘</div>
                <h2 style="color:#FFC0CB; margin:0 0 5px 0; text-shadow:0 2px 5px rgba(0,0,0,0.8);">拷问结界坍塌</h2>
                <div style="font-size:12px; color:rgba(255,255,255,0.8); margin-top:10px;">所有双向试探的小结正在被神经网疯狂提取、压缩将彻底植入他们的记忆体...</div>
            </div>
        `);

        document.getElementById('cqActionPanel').innerHTML = `
            <div style="color:#FF69B4; text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> 正在将 ${totalSummaries} 段灵魂深处的拉扯碎片高压融合成潜意识...</div>
        `;

        let theUltimateMemory = `我们进行了一场惊心动魄的情侣试探局整个过程极其暧昧且双方都暴露了不少疯狂的占有欲和小腹黑。`;

        if (window.QQApp && window.QQApp.store) {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (apiConfig.chatApiKey && totalSummaries > 0) {
                const combinedSlices = this.coupleState.roundSummaries.map((s,i) => `${i+1}. ${s}`).join("\n");
                const prompt = `刚结束了一场针对心智与底线的情侣交互盘问局。游戏设定惩罚级别是【${this.coupleConfig.punishLevel}】。
以下是这个漫长修罗场所提炼的微型断点回忆群（共 ${totalSummaries} 段）：
${combinedSlices}

【造梦要求】：
请将上面散落的情绪块高压淬炼变成一大段约六七十字的深情/病娇系事后总结回忆。必须使用第一人称叙述（“当时那场残忍又上瘾的游戏里...”）。浓缩最有张力的几个小画面不要流水账排列！纯粹的正文段落不含Markdown！`;

                try {
                     const apiRes = await window.API.callAI([{role:'user',content:prompt}], apiConfig);
                     theUltimateMemory = apiRes.replace(/^["']|["']$/g, '').replace(/```/g,'').trim();
                } catch(e) {}
            }

            // 直刺现实QQ好友心智
            const aliveNpcs = this.coupleState.players.filter(p => !p.isMe);
            window.QQApp.store.update((data) => {
                aliveNpcs.forEach(ff => {
                    const matchedTarget = data.friends.find(xx => xx.id === ff.id);
                    if(matchedTarget) {
                        const finalImplantStr = `[深入骨髓的拷问记忆] ${theUltimateMemory}`;

                        if (!matchedTarget.memory) matchedTarget.memory = {};
                        matchedTarget.memory.summary = (matchedTarget.memory.summary || '') + `\n• ${finalImplantStr}`;

                     // 写入面具分区独立记忆
                    const curAccId = data.currentAccountId || 'acc_default';
                    if(!data.accountFriendData) data.accountFriendData = {};
                    if(!data.accountFriendData[curAccId]) data.accountFriendData[curAccId] = {};
                    if(!data.accountFriendData[curAccId][ff.id]) data.accountFriendData[curAccId][ff.id] = {};
                    const _cqAfd = data.accountFriendData[curAccId][ff.id];
                    if(!_cqAfd.memory) _cqAfd.memory = { summary: '' };
                    _cqAfd.memory.summary = (_cqAfd.memory.summary || '') + `\n• ${finalImplantStr}`;

                    // 写入正式聊天记录
                    if (!data.messages[ff.id]) data.messages[ff.id] = [];
                    data.messages[ff.id].push({
                        id: Date.now() + Math.random(),
                        senderId: ff.id,
                        senderName: ff.realName || ff.name,
                        content: `💞 [情侣问答回忆] ${theUltimateMemory.substring(0, 150)}...`,
                        type: 'text',
                        timestamp: Date.now(),
                        status: 'normal'
                    });


                        if (matchedTarget.favorability) {
                            const boostVal = 10;
                            matchedTarget.favorability.score = Math.min(100, matchedTarget.favorability.score + boostVal);
                            if (!matchedTarget.favorability.history) matchedTarget.favorability.history = [];
                            matchedTarget.favorability.history.unshift({
                                id: Date.now(), timestamp: Date.now(), change: boostVal,
                                currentScore: matchedTarget.favorability.score, relation: matchedTarget.favorability.relation,
                                attitude: '觉得你极其诱人/无法自拔', reason: '在剧烈的情侣拷问中被你逼疯了理智', type: 'auto'
                            });
                        }
                    }
                });
            });

            if(window.Utils) window.Utils.showToast('💖 核弹级记忆植入完成！TA们脑海里已被印满你们刚才的疯狂画面！');
        }

        // 终场盖棺UI渲染
        document.getElementById('cqActionPanel').innerHTML = `
            <div style="width:100%; display:flex; flex-direction:column; gap:12px; padding:5px;">
                <div style="background:rgba(255,255,255,0.05); border-radius:12px; padding:15px; max-height:120px; overflow-y:auto; border-left:4px solid #FF69B4;">
                    <div style="font-size:11px; color:#FF69B4; margin-bottom:8px; font-weight:bold;">💌 最终提炼出的永久羁绊：</div>
                    <div style="font-size:13px; color:rgba(255,255,255,0.9); line-height:1.6;">${theUltimateMemory}</div>
                </div>
                <button class="gl-primary-btn" id="btnBackToLobbyEndingCQ" style="width:100%; font-size:18px; padding:15px; background:linear-gradient(90deg, #A88BEB, #F8CEEC); box-shadow:0 0 20px rgba(168,139,235,0.5);">整理心跳重归大厅</button>
            </div>
        `;
        document.getElementById('btnBackToLobbyEndingCQ').onclick = () => this.openLobby();
    }

    addCoupleStoryLog(htmlContent) {
        const logBox = document.getElementById('coupleStoryLog');
        if (!logBox) return;

        const fg = document.createElement('div');
        fg.innerHTML = htmlContent;
        while (fg.firstChild) { logBox.appendChild(fg.firstChild); }

        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 100);
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 300);
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 600);
    }
    /* ==================================================================
     * 🎭 真心话大冒险 (Truth or Dare) 极高自由度核心引擎 - 定制尊享版
     * ================================================================== */

    async showTruthDareSetup() {
        let friends = [];
        try { if (window.getLatestQQData) { friends = (await window.getLatestQQData()).friends || []; } } catch (e) {}

        let friendOptions = friends.map(f => `
            <label style="display:flex; align-items:center; gap:12px; margin-bottom:12px; padding:10px; background:rgba(255,87,34,0.1); border:1px solid rgba(255,87,34,0.3); border-radius:10px; cursor:pointer;">
                <input type="checkbox" class="td-friend-check" value="${f.id}" data-name="${f.name}" data-realname="${f.realName || f.name}" data-persona="${f.persona}" data-avatar="${f.avatar || ''}" style="accent-color:#FF5722;transform:scale(1.3);">
                <span style="font-weight:bold; letter-spacing:1px; color:#fff;">${f.name}</span>
            </label>
        `).join('');

        if (friends.length === 0) friendOptions = `<div style="color:rgba(255,255,255,0.5);">检测不到您的好友关系链...</div>`;

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="tdBackBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">真心话大冒险 · 入局点名</div>
            </div>
            <div class="gl-setup">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FF5722; border-bottom:1px solid #FF5722;">1. 挑选参加这场疯狂派对的角色</div>
                    <div style="font-size:12px; color:rgba(255,255,255,0.6); margin-bottom:10px;">系统每轮将随机从名单里挑出两人进行对决。</div>
                    <div style="padding:10px 5px; max-height:220px; overflow-y:auto;">
                        ${friendOptions}
                    </div>
                </div>
            </div>
            <div class="ww-actions">
                <button class="gl-primary-btn" id="btnNextToTDRule" style="background:linear-gradient(90deg, #FF5722, #FF9800); height:55px; font-size:16px; box-shadow:0 5px 15px rgba(255,87,34,0.4); color:#fff;">敲定玩家 · 前往配置玩法规则 ➡️</button>
            </div>
        `;

        document.getElementById('tdBackBtn').onclick = () => this.openLobby();
        document.getElementById('btnNextToTDRule').onclick = () => {
            const checkedFriends = Array.from(document.querySelectorAll('.td-friend-check:checked')).map(cb => ({
                id: cb.value, name: cb.dataset.name, realName: cb.dataset.realname, persona: cb.dataset.persona, avatar: cb.dataset.avatar
            }));
            if(checkedFriends.length === 0) return alert('这场派对一个人怎么玩呢？请至少勾选一位角色。');

            this.tdConfig = { players: checkedFriends };
            this.showTruthDareRuleSetup();
        };
    }

    async showTruthDareRuleSetup() {
        let savedRules = JSON.parse(localStorage.getItem('TDSavedRules') || '[]');
        if (savedRules.length === 0) {
            savedRules = [
                { id: 'ru_def_1', name: '经典猜拳对决', desc: '采用石头剪刀布一局定胜负，败者接受赢家点名。', mechanic: '两人同时比拼石头剪刀布输家被罚接收赢家的真心话或者大冒险要求。' },
                { id: 'ru_def_2', name: '致命转盘选人', desc: '像转酒瓶一样瓶口指着谁，谁就是猎物。', mechanic: '酒瓶在地上疯狂转动缓缓停下，瓶口死死指向了败者而转瓶子的人则是赢家。' }
            ];
            localStorage.setItem('TDSavedRules', JSON.stringify(savedRules));
        }

        let rulesHTML = savedRules.map((r, idx) => `
            <div style="display:flex; gap:10px; align-items:center; margin-bottom:12px;">
                <div class="td-rule-item ${idx===0?'active':''}" data-id="${r.id}" style="flex:1; padding:15px; border-radius:12px; border:1px solid ${idx===0?'#FF5722':'rgba(255,255,255,0.1)'}; background:linear-gradient(135deg, rgba(255,255,255,0.05), rgba(0,0,0,0.3)); cursor:pointer; ${idx===0?'box-shadow:0 0 10px rgba(255,87,34,0.3);':''}">
                    <h4 style="margin:0 0 5px 0; color:#FF9800; font-size:15px;">${r.name}</h4>
                    <p style="margin:0; font-size:12px; color:rgba(255,255,255,0.6);">${r.desc}</p>
                </div>
                <button class="td-edit-rule-btn" data-id="${r.id}" style="background:rgba(255,87,34,0.1); border:1px solid rgba(255,87,34,0.3); color:#FF5722; border-radius:12px; padding:15px; cursor:pointer; height:100%; transition:all 0.2s;"><i class="fas fa-cog"></i></button>
            </div>
        `).join('');

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="tdBackToSetupBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">设定玩法规则与底层环境</div>
            </div>
            <div class="gl-setup">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FF5722; border-bottom:1px solid #FF5722;">1. 挑选决别胜负的玩法套路</div>
                    <div id="tdRuleListContainer" style="padding-top:10px; max-height:180px; overflow-y:auto;">
                        ${rulesHTML}
                    </div>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FF5722; border-bottom:1px solid #FF5722;">2. 打造全新决胜玩法 (例如：拼酒/比大小/色子)</div>
                    <button class="gl-primary-btn" id="btnCreateTDRule" style="width:100%; background:rgba(255,255,255,0.05); color:#FF9800; border:1px dashed #FF9800; font-size:14px; padding:12px; margin-bottom:15px;">
                        <i class="fas fa-plus"></i> 进入实验室：亲自编写或 AI 捏造新玩法
                    </button>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FF5722; border-bottom:1px solid #FF5722;">3. 剧本视点视角与极限定额字数限制</div>
                    <select class="ld-select" id="tdUserPOV" style="padding:10px; font-size:13px; background:rgba(255,87,34,0.1); border-color:rgba(255,87,34,0.3); color:#fff; margin-bottom:8px;">
                        <option value="第一人称">当叙述到用户的行为时：用第一人称 (我...)</option>
                        <option value="第二人称">当叙述到用户的行为时：用第二人称 (你...)</option>
                        <option value="第三人称">当叙述到用户的行为时：用第三人称 (他/她...)</option>
                    </select>
                    <select class="ld-select" id="tdRolePOV" style="padding:10px; font-size:13px; background:rgba(255,87,34,0.1); border-color:rgba(255,87,34,0.3); color:#fff; margin-bottom:8px;">
                        <option value="第一人称">当描写AI动作或旁白时：用第一人称 (我...)</option>
                        <option value="第三人称" selected>当描写AI动作或旁白时：用第三人称 (他/她...)</option>
                    </select>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size:12px; color:rgba(255,255,255,0.7); white-space:nowrap;">强压字数爆破定额：</span>
                        <input type="number" id="tdCustomWordCount" min="10" max="2000" value="150" placeholder="默认 150字" style="flex:1; padding:8px; background:rgba(255,87,34,0.1); border:1px solid rgba(255,87,34,0.3); color:#fff; border-radius:8px; outline:none; font-size:13px;">
                        <span style="font-size:12px; color:rgba(255,255,255,0.5);">字左右</span>
                    </div>
                </div>
            </div>
            <div class="ww-actions">
                <button class="gl-primary-btn" id="btnStartTDGame" style="background:linear-gradient(90deg, #FF5722, #FF9800); height:55px; font-size:18px; box-shadow:0 0 15px rgba(255,152,0,0.5); color:#fff;">🎭 开启沉浸空间 · 派对开始</button>
            </div>
        `;

        document.getElementById('tdBackToSetupBtn').onclick = () => this.showTruthDareSetup();

        const itemEls = document.querySelectorAll('.td-rule-item');
        itemEls.forEach(item => {
            item.onclick = () => {
                itemEls.forEach(b => {
                    b.classList.remove('active');
                    b.style.borderColor = 'rgba(255,255,255,0.1)';
                    b.style.boxShadow = 'none';
                });
                item.classList.add('active');
                item.style.borderColor = '#FF5722';
                item.style.boxShadow = '0 0 10px rgba(255,87,34,0.3)';
                this.tdConfig.selectedRuleId = item.dataset.id;
            };
        });
        if(itemEls.length > 0) this.tdConfig.selectedRuleId = itemEls[0].dataset.id;

        document.querySelectorAll('.td-edit-rule-btn').forEach(btn => {
            btn.onclick = () => {
                let sRules = JSON.parse(localStorage.getItem('TDSavedRules') || '[]');
                let target = sRules.find(b => b.id === btn.dataset.id);
                if(target) this.editCustomTruthDareRule(target);
            };
        });

        document.getElementById('btnCreateTDRule').onclick = () => {
            this.editCustomTruthDareRule({ id: 'ru_my_' + Date.now(), name: '全新私人狂欢规则', desc: '', mechanic: '' });
        };

        document.getElementById('btnStartTDGame').onclick = () => {
            let sRules = JSON.parse(localStorage.getItem('TDSavedRules') || '[]');
            let targetRule = sRules.find(b => b.id === this.tdConfig.selectedRuleId);
            if(!targetRule) return alert('请确保选中了一种玩法！');

            let parsedWC = parseInt(document.getElementById('tdCustomWordCount').value.trim());

            this.tdConfig.activeRule = targetRule;
            this.tdConfig.userPOV = document.getElementById('tdUserPOV').value;
            this.tdConfig.rolePOV = document.getElementById('tdRolePOV').value;
            this.tdConfig.customWordCount = (!isNaN(parsedWC) && parsedWC >= 10) ? parsedWC : 150;

            this.startTruthDareGameEngine();
        };
    }

    // 专属豪华页面：编写游戏内决胜机制库
    editCustomTruthDareRule(ruleData) {
        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="tdCancelEditRuleBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title" style="color:#FF9800; font-weight:bold;">玩法制核实验室</div>
                <button class="gl-close-btn" id="tdSaveRuleBtn" style="font-size:14px; color:#FF9800; font-weight:bold; background:rgba(255,152,0,0.2); padding:5px 12px; border-radius:15px; border:1px solid #FF9800;">永久入库</button>
            </div>
            <div class="gl-setup" style="display:flex; flex-direction:column; gap:15px;">

                <div style="background:rgba(255,255,255,0.05); padding:15px; border-radius:12px; border-top:3px solid #FF9800;">
                    <div style="font-size:12px; color:#FF9800; font-weight:bold; margin-bottom:5px;">💡 AI 灵感辅助生成</div>
                    <textarea id="aiRulePrompt" style="width:100%;height:50px;background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,152,0,0.3);border-radius:8px;padding:10px;resize:none;font-size:12px;outline:none;" placeholder="输入例如：帮我生成一个用国王游戏抽黑桃K的方式来决出倒霉蛋的规则..."></textarea>
                    <button class="gl-primary-btn" id="btnAIGenRule" style="width:100%; margin-top:8px; background:linear-gradient(90deg, #FF9800, #F44336); border:none; padding:8px; font-size:12px; font-weight:bold; color:#fff;">✨ 让AI直接填充下方设定参数</button>
                    <div id="tdLoadingHint" style="display:none; text-align:center; color:#FF9800; margin-top:5px; font-size:11px;">演算机制中请稍候...</div>
                </div>

                <div>
                    <label style="font-size:12px; color:rgba(255,255,255,0.6); display:block; margin-bottom:5px;">规则名称</label>
                    <input type="text" id="tdEditRuleName" value="${ruleData.name}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(255,87,34,0.3); color:#FF9800; padding:12px; border-radius:10px; font-weight:bold; font-size:16px; outline:none;" placeholder="例如：拼酒断片决斗">
                </div>
                <div>
                    <label style="font-size:12px; color:rgba(255,255,255,0.6); display:block; margin-bottom:5px;">副标题简述</label>
                    <input type="text" id="tdEditRuleDesc" value="${ruleData.desc}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(255,87,34,0.3); color:rgba(255,255,255,0.7); padding:10px; border-radius:10px; font-size:13px; outline:none;" placeholder="展示在菜单上的高亮介绍">
                </div>
                <div style="flex:1;">
                    <label style="font-size:12px; color:#FF5722; font-weight:bold; display:block; margin-bottom:5px;">核心玩法机制与运转机理（AI必须遵循这个设定）</label>
                    <textarea id="tdEditRuleMechanic" style="width:100%; height:120px; background:rgba(255,255,255,0.05); color:#fff; border:1px solid #FF5722; border-radius:10px; padding:12px; resize:none; font-size:13px; outline:none; line-height:1.5;" placeholder="彻底讲清楚怎么玩。系统每局会抽两个人投喂给这段设定进行决斗...">${ruleData.mechanic}</textarea>
                </div>
            </div>

            <div style="position:fixed; bottom:0; padding:15px; width:100%; background:rgba(26,11,46,0.9); border-top:1px solid rgba(255,87,34,0.3); text-align:center;">
                <button class="gl-close-btn" id="tdDeleteRuleBtn" style="color:#ff4b2b; font-size:14px; text-decoration:underline; font-weight:bold;"><i class="fas fa-trash"></i> 残忍抛弃粉碎此玩法规则</button>
            </div>
        `;

        document.getElementById('tdCancelEditRuleBtn').onclick = () => this.showTruthDareRuleSetup();

        document.getElementById('tdSaveRuleBtn').onclick = () => {
            const rName = document.getElementById('tdEditRuleName').value.trim();
            const rDesc = document.getElementById('tdEditRuleDesc').value.trim();
            const rMech = document.getElementById('tdEditRuleMechanic').value.trim();

            if (!rName || !rMech) return alert('玩法名称和核心机制不能为空！');

            ruleData.name = rName; ruleData.desc = rDesc; ruleData.mechanic = rMech;

            let sRules = JSON.parse(localStorage.getItem('TDSavedRules') || '[]');
            const existIdx = sRules.findIndex(b => b.id === ruleData.id);
            if (existIdx >= 0) sRules[existIdx] = ruleData;
            else sRules.unshift(ruleData);

            localStorage.setItem('TDSavedRules', JSON.stringify(sRules));
            this.tdConfig.selectedRuleId = ruleData.id;
            window.Utils.showToast('✅ 规则架构锁定入库完毕！');
            this.showTruthDareRuleSetup();
        };

        const btnAI = document.getElementById('btnAIGenRule');
        btnAI.onclick = async () => {
            const pt = document.getElementById('aiRulePrompt').value.trim();
            if(!pt) return window.Utils.showToast('总得给点灵感方向吧老板！');
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (!apiConfig.chatApiKey) return window.Utils.showToast('主脑缺失未能找到大模型API密匙。');

            btnAI.disabled = true;
            document.getElementById('tdLoadingHint').style.display = 'block';

            const prompt = `你是一个派对桌游黑客大师。用户要求生成一个用于决定谁赢谁输的游戏玩法。主题要求：${pt}。
必须输出纯JSON格式包含三个字段：
name: 酷炫的玩法名字内容(10字内)
desc: 简明扼要的一句话玩法副标题或介绍
mechanic: 详细的游戏运作机制用一两句话描述这个判定胜负的过程。例如：“抽出一长一短两根签子抽到短签的人就是败者。”
纯JSON，不要任何外层修饰！示例：{"name":"致命短签","desc":"抽签定生死","mechanic":"两人同时抽一根竹签..."}`;

            try {
                const res = await window.API.callAI([{role:'user', content: prompt}], apiConfig);
                const a = JSON.parse(res.replace(/```json/g,'').replace(/```/g,'').trim());
                if (a.name) document.getElementById('tdEditRuleName').value = a.name;
                if (a.desc) document.getElementById('tdEditRuleDesc').value = a.desc;
                if (a.mechanic) document.getElementById('tdEditRuleMechanic').value = a.mechanic;
                window.Utils.showToast('🎉 AI 解析并填充完毕！');
            } catch(e) {
                window.Utils.showToast('AI生成遭遇时空乱流格式错位多试几次。');
            } finally {
                btnAI.disabled = false; document.getElementById('tdLoadingHint').style.display = 'none';
            }
        };

        document.getElementById('tdDeleteRuleBtn').onclick = () => {
            if (confirm('一旦删除在本地将永远找不回这个套路确定粉碎？')) {
                let sRules = JSON.parse(localStorage.getItem('TDSavedRules') || '[]');
                sRules = sRules.filter(b => b.id !== ruleData.id);
                localStorage.setItem('TDSavedRules', JSON.stringify(sRules));
                this.tdConfig.selectedRuleId = 'ru_def_1'; // 防止悬空切回预设
                this.showTruthDareRuleSetup();
            }
        };
    }

    async startTruthDareGameEngine() {
        let userName = '我';
        try { if(window.getLatestQQData) userName = (await window.getLatestQQData()).user?.name || '老板'; } catch(e){}

        this.tdState = {
            players: [ { isMe: true, id: 'user', name: userName, realName: userName, persona: '掌控该桌游全局的人' } ],
            roundCounter: 1,
            roundSummaries: [],
            currentEventContext: [],
            currentPhase: 'wait_next' // 状态机流转：'wait_next' -> 'awaiting_ask' -> 'awaiting_answer' -> 'finish'
        };

        const asyncPlayers = this.tdConfig.players.map(async p => {
            let finalAva = '👤';
            if (p.avatar && p.avatar.startsWith('img_')) {
                try { const u = await window.db.getImage(p.avatar); finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${u}') center/cover;"></div>`; } catch(e) {}
            } else if (p.avatar && p.avatar.startsWith('http')) {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${p.avatar}') center/cover;"></div>`;
            } else {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:linear-gradient(135deg,#FF5722,#FF9800);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;">${p.name.charAt(0)}</div>`;
            }
            return { isMe: false, id: p.id, name: p.name, realName: p.realName || p.name, persona: p.persona || '神秘人', avatarHtml: finalAva };
        });

        const npcs = await Promise.all(asyncPlayers);
        this.tdState.players.push(...npcs);

        this.renderTruthDareUI();
        this.addTDStoryLog(`
            <div style="text-align:center; padding:15px; border-radius:15px; background:rgba(255,255,255,0.05); margin-bottom:15px; border-left:3px solid #FF5722;">
                <div style="font-size:12px; color:#FF9800; font-weight:bold; letter-spacing:2px; margin-bottom:5px;">⚠️ 核心采用玩法 ⚠️</div>
                <div style="font-size:16px; color:#fff;">【 ${this.tdConfig.activeRule.name} 】</div>
                <div style="font-size:11px; color:rgba(255,255,255,0.5); margin-top:5px;">${this.tdConfig.activeRule.desc}</div>
            </div>
        `);

        // 切入第一局自动运转
        this.startNextTDTurn();
    }

    renderTruthDareUI() {
        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="tdQuitGameBtn"><i class="fas fa-sign-out-alt"></i></button>
                <div class="gl-title">真心话大冒险</div>
                <button id="tdEarlyFinishBtn" style="font-size:11px; color:#fff; background:linear-gradient(90deg,#FF5722,#f44336); padding:4px 10px; border-radius:15px; font-weight:bold; border:none; cursor:pointer; box-shadow:0 2px 8px rgba(244,67,54,0.4);">🏁 深层结算</button>
            </div>

            <div style="flex:1; display:flex; flex-direction:column; overflow:hidden; background:linear-gradient(135deg, #11081A, #2b110b);">

                <div style="flex-shrink:0; padding:10px; background:rgba(0,0,0,0.5); border-bottom:1px solid rgba(255,87,34,0.3); z-index:5; display:flex; justify-content:space-between; align-items:center;">
                    <div style="font-size:12px; font-weight:bold; color:#FF9800; background:rgba(255,255,255,0.1); padding:4px 12px; border-radius:20px;" id="tdProgressText">🎲 正在等待碰撞...</div>
                    <div style="font-size:10px; color:rgba(255,255,255,0.4);" id="tdInfoStatus">存活记忆: 0 片</div>
                </div>

                <div class="ww-chat-box" id="tdStoryLog" style="flex: 1 1 0%; min-height: 0; display: block; border-radius: 0; padding: 15px; padding-bottom: calc(240px + env(safe-area-inset-bottom, 20px)); background: transparent; scroll-behavior: smooth; overflow-y: auto; -webkit-overflow-scrolling: touch;">
                    <div class="ww-sys-msg" style="margin-bottom:15px; border-radius:8px; padding:10px; box-shadow:0 2px 10px rgba(255,87,34,0.2);">🔥 一旦有人输了等待他的就是毫无底线的审讯与惩罚...</div>
                </div>
            </div>

            <div class="ww-actions" id="tdActionPanel" style="flex-direction:column; justify-content:center; align-items:center; background:rgba(10,5,15,0.95); box-shadow:0 -10px 30px rgba(0,0,0,0.8); gap:12px; padding:15px; padding-bottom:calc(15px + env(safe-area-inset-bottom, 20px));">

                <div id="tdDynamicCmdArea" style="width:100%; display:none; flex-direction:column; gap:8px;">
                    <div id="tdRoleActionHint" style="color:#FF9800; font-size:12px; font-weight:bold; text-align:center;">您是赢家！请写下你对他/她的苛刻要求：</div>
                    <textarea id="tdReplyInput" style="width:100%; height:75px; background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(255,87,34,0.4); border-radius:12px; padding:12px; resize:none; font-family:'PingFang SC'; font-size:14px; outline:none;" placeholder="如：大冒险！去咬一口他的肩膀。/ 真心话！你最害怕失去谁？"></textarea>

                    <div style="display:flex; gap:10px; width:100%;">
                        <button class="gl-primary-btn" id="btnSubmitTDReply" style="flex:2; background:rgba(255,255,255,0.1); color:#fff; border:1px solid rgba(255,87,34,0.4);">🎯 推拉行动 / 送出</button>
                        <button class="gl-primary-btn" id="btnRejectTDAction" style="flex:1.2; background:rgba(244,67,54,0.2); color:#f44336; border:1px solid #f44336; font-weight:bold;">❌ 拒绝作答受罚</button>
                    </div>
                </div>

                <button class="gl-primary-btn" id="btnFireNextTDRound" style="width:100%; height:55px; font-size:18px; background:linear-gradient(135deg, #FF5722, #FF9800); color:#fff; font-weight:bold; box-shadow: 0 4px 15px rgba(255,87,34,0.5); display:none;">💥 斩断对话：开始下一场对局</button>
            </div>
        `;

        document.getElementById('tdQuitGameBtn').onclick = () => { if(confirm('逃兵没好结果的确定现在中止吗？')) this.openLobby(); };
        document.getElementById('tdEarlyFinishBtn').onclick = () => this.finishTruthDareGame();

        document.getElementById('btnSubmitTDReply').onclick = () => this.handleTDUserChat(false);
        document.getElementById('btnRejectTDAction').onclick = () => this.handleTDUserChat(true); // 拒绝指令
        document.getElementById('btnFireNextTDRound').onclick = () => {
            this.tdState.roundCounter++;
            this.addTDStoryLog(`<div style="text-align:center; color:#FF5722; margin:15px 0; font-size:11px; letter-spacing:1px; border-bottom:1px dashed rgba(255,87,34,0.3); padding-bottom:5px;">=== 回合碎片已坍缩进潜流目前已拥有 ${this.tdState.roundSummaries.length} 座记忆丰碑 ===</div>`);
            this.startNextTDTurn();
        };
    }

    // ========== 回合核心中轴：决出胜负 ==========
    async startNextTDTurn() {
        const panArea = document.getElementById('tdDynamicCmdArea');
        const nextBtn = document.getElementById('btnFireNextTDRound');
        panArea.style.display = 'none'; nextBtn.style.display = 'none';

        document.getElementById('tdProgressText').innerText = `🔥 正在进行 第 ${this.tdState.roundCounter} 局...`;
        this.tdState.currentEventContext = []; // 清空语境脉络

        // 强行把人抽出来分锅
        let pool = [...this.tdState.players].sort(() => 0.5 - Math.random());
        const winner = pool[0];
        const loser = pool[1];

        this.tdState.currentWinner = winner;
        this.tdState.currentLoser = loser;

        this.addTDStoryLog(`
            <div style="color:#FF9800; font-size:12px; text-align:center; margin-top:20px; font-weight:bold;">
                <i class="fas fa-magic fa-spin"></i> 命运的主机正在推演【${winner.realName}】与【${loser.realName}】的比拼...
            </div>
        `);

        // 调用AI执行决斗描写
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            // 后备离线决斗机制
            const fbText = `经过一番激烈的【${this.tdConfig.activeRule.name}】机制对决最终 ${winner.realName} 获得了胜利，而 ${loser.realName} 成为了可怜的待宰羔羊。`;
            this.processTDResolutionResult(fbText, winner, loser);
            return;
        }

        const prompt = `您是这个危险游戏的主控端。当前正在进行决定由谁惩罚谁的环节。
双方当事人：赢家是【${winner.realName}】，而彻头彻尾的输家是【${loser.realName}】。
由于设定你们正在使用以下决定胜负的机制套路定生死：【名称：${this.tdConfig.activeRule.name}；运转机制：${this.tdConfig.activeRule.mechanic}】。

请你根据上方的机制套路描绘出他们两个人决出胜负过程的刺激或好笑场面（比如石头剪刀布互相嘲讽到最后输了的表情）。
字数控制在60个字左右干净利落。不要带有这回合之后的真心话大冒险惩罚的剧情（这只是赛前比拼）。
直接输出描写正文段落绝对禁止输出 Markdown！`;

        try {
            const res = await window.API.callAI([{role:'user', content:prompt}], apiConfig);
            let pText = res.replace(/^["']|["']$/g, '').replace(/```/g,'').trim();
            this.processTDResolutionResult(pText, winner, loser);
        } catch(e) {
            this.processTDResolutionResult(`【由于神经网堵塞省略激烈过程】总而言之，${winner.realName} 以极其碾压的姿态战胜了 ${loser.realName}。`, winner, loser);
        }
    }

    // 展出决斗结果引导大冒险指令发布
    processTDResolutionResult(battleText, w, l) {
        this.tdState.currentEventContext.push({ role: 'assistant', content: `【对决发生】：${battleText}` });

        this.addTDStoryLog(`
            <div style="background:linear-gradient(135deg, rgba(255,255,255,0.03), rgba(255,87,34,0.1)); border:1px solid rgba(255,87,34,0.5); padding:15px; border-radius:12px; margin:15px 0; color:#fff; font-size:14px; line-height:1.6; position:relative;">
                <div style="position:absolute; top:-10px; left:15px; background:#FF5722; color:#fff; font-size:10px; font-weight:bold; padding:2px 10px; border-radius:10px;">胜负已裁决</div>
                ${battleText}
            </div>
        `);

        const dArea = document.getElementById('tdDynamicCmdArea');
        const rInput = document.getElementById('tdReplyInput');
        const hTitle = document.getElementById('tdRoleActionHint');
        const bReject = document.getElementById('btnRejectTDAction');

        dArea.style.display = 'flex';
        // 不可跳过按钮恢复默认状态
        document.getElementById('btnFireNextTDRound').style.display = 'block';

        // 如果用户是赢家（发令者）
        if (w.isMe) {
            this.tdState.currentPhase = 'awaiting_ask'; // 等待我说出发号施令
            hTitle.innerHTML = `👑 控制权降临：你赢了！请毫不留情地向【<span style="color:#FF5722;">${l.realName}</span>】下发大冒险或真心话指令！`;
            rInput.placeholder = "例如输入：大冒险：对着门外大喊我是猪！去实行它吧！";
            bReject.style.display = 'none'; // 发令者没道理拒绝
        }

        // 如果用户是败者（待审问者），现在赢家是 AI
        else if (l.isMe) {
            this.tdState.currentPhase = 'awaiting_answer'; // 等待回答或拒绝
            hTitle.innerHTML = `💣 警报拉响：你输了！请死死抵抗或乖乖忍受【<span style="color:#FF5722;">${w.realName}</span>】接下来带有的指令！`;
            bReject.style.display = 'block'; // 败者可以选择违抗
            dArea.style.display = 'none'; // 藏起面板，等AI出了题再露脸

            // 逼迫 AI 瞬间出题
            this.autoTriggerAITDAction(w, l, true);
        }
        // 俩都是 NPC 神仙打架玩家旁观
        else {
            this.tdState.currentPhase = 'awaiting_answer';
            hTitle.innerHTML = `🍿 他们自己内斗了您可以在此框中尽情火上浇油带节奏：`;
            rInput.placeholder = "例如输入：这惩罚太轻了吧起哄起来！";
            bReject.style.display = 'none';

            // 逼迫 AI NPC 向 AI NPC 出题

            this.autoTriggerAITDAction(w, l, true);
        }
    }


    handleTDUserChat(isRejecting = false) {
        const inp = document.getElementById('tdReplyInput');
        let text = inp.value.trim();

        if (isRejecting) {
            text = "【剧烈摇头并选择了疯狂反抗、拒不执行刚才的指令宁愿立刻遭受猛烈的系统惩罚！】";
        } else if (!text) {
            return alert('至少发出点动静吧老板！');
        }


        inp.value = '';

        // 显示用户气泡
        this.addTDStoryLog(`
            <div style="display:flex; justify-content:flex-end; margin:15px 0;">
                <div style="background:linear-gradient(135deg, ${isRejecting?'#f44336, #e53935':'#FF5722, #FF9800'}); padding:10px 15px; border-radius:15px 4px 15px 15px; max-width:85%; color:#fff; font-weight:bold; font-size:14px; box-shadow:0 3px 15px rgba(255,87,34,0.4);">
                    ${text}
                </div>
            </div>
        `);

        this.tdState.currentEventContext.push({ role: 'user', content: text });

        // 根据当前相位执行反拉扯
        if (this.tdState.currentPhase === 'awaiting_ask' && this.tdState.currentWinner.isMe) {
            // 用户发布了指令任务，AI（败者）需要接招
            this.tdState.currentPhase = 'awaiting_answer'; // 流转到接招状态
            this.autoTriggerAITDAction(this.tdState.currentWinner, this.tdState.currentLoser, false, text);
        } else {
            // 用户在被别人发难后作出了回应、或者是作为看客去插嘴引发的后续反弹
            this.autoTriggerAITDAction(this.tdState.currentWinner, this.tdState.currentLoser, false, text);
        }
    }

    // 真正的强力高压推演神经索，AI 双轨合并 (发招、接招全由此掌控)
    async autoTriggerAITDAction(w, l, isIssuingCommand = false, lastUserAct = '') {
        const btnSend = document.getElementById('btnSubmitTDReply');
        const bReject = document.getElementById('btnRejectTDAction');
        btnSend.disabled = true; if(bReject) bReject.disabled = true;
        btnSend.innerHTML = '<i class="fas fa-fire"></i> 精神链撕裂中...';

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            this.addTDStoryLog(`<div style="color:red;font-size:12px;">(主脑API断层)</div>`);
            this.restoreTDControl(); return;
        }

// 🔴 强制人设权重 - 绝不能偏离人设
const npcInfos = this.tdState.players
    .filter(p=>!p.isMe)
    .map(p => `【角色：${p.realName}】必须100%遵守的人设性格：【${p.persona || '性格豪爽直来直去'}】`)
    .join("\n");

        const myName = this.tdState.players[0].realName;

        // 🔴 老板这里为您新增：极速抓取外部真实聊天记忆！让角色彻底带入既有身份
        let externalMemories = '';
        try {
            if (window.QQApp && window.QQApp.store) {
                 const qqFriends = window.QQApp.store.get().friends || [];
                 const memList = this.tdState.players.filter(p=>!p.isMe).map(p => {
                     const realFriend = qqFriends.find(f => f.id === p.id);
                     // 强行把角色在外面积累的总结记忆和好感抽调出来
                     if (realFriend && realFriend.memory && realFriend.memory.summary) {
                         return `【${p.realName}对您(${myName})的真实感情底色与过往记忆】：\n${realFriend.memory.summary}`;
                     }
                     return null;
                 }).filter(Boolean);
                 if(memList.length > 0) externalMemories = `\n【外部跨维羁绊记忆（极度重要！必须极其符合以下平时的人设关系与过往经历进行发言）】：\n` + memList.join('\n') + `\n`;
            }
        } catch(e) {}

        let memoryBlock = '';
        if(this.tdState.roundSummaries.length > 0) {
            const snap = this.tdState.roundSummaries.slice(-5);
            memoryBlock = `【本局游戏内的耻辱柱与历史记忆请保持连贯性！】：\n${snap.join('\n')}`;
        }

        // 🔴 将外部的真实历史记忆与本局游戏的记忆进行核聚变融合
        memoryBlock = externalMemories + "\n" + memoryBlock;


        let contextBlock = this.tdState.currentEventContext.map(c=>`${c.role==='user'?'(用户指令)':'(场上事件)'}: ${c.content}`).join('\n');

        let dynamicPrompt = '';
        if (isIssuingCommand) {
             // 此时由NPC（赢家）自发向 另一个人 发送指令
             dynamicPrompt = `在这局真心话大冒险中，NPC【${w.realName}】是赢家！而猎物是【${l.realName}】。
请你控制赢家 ${w.realName}，极具其人设性格地向败家下达一个极其要命的“大冒险要求”或者“逼命的真心话拷问”（两者选其一）。动作要生动气氛要焦灼！`;
        } else {
             // 某方已经发了招或拒了需要接招人反击（也就是普通的互聊推拉状态了）
             dynamicPrompt = `现在发生的情况是用户（也就是 ${myName}）由于不甘示弱等原因刚给出了回应/动作：“${lastUserAct}”。
如果是拒不从命或作弊的场景在场的NPC需要极度狂暴或煽风点火般对他施加物理或言语惩罚；如果正常推拉聊天请根据角色好感度进行反扑和回应。务必制造极其有来有回的氛围！`;
        }

        // 强压字数指令挂载
        let requireLen = this.tdConfig.customWordCount || 150;
        let finalWordCtrl = '';
        if (requireLen >= 500) {
            finalWordCtrl = `【绝对压迫字数铁令】：必须写极长极长！不得少于 ${requireLen} 个汉字！必须通过对心跳、周围环境声、呼吸停顿和复杂表情的彻底拆解写出如同顶尖禁忌纯爱小说级别的厚重内容。写不满视为彻底失败！`;
        } else {
             finalWordCtrl = `正文字数请紧凑保持在 ${requireLen} 字左右的细腻描写之中。`;
        }

const prompt = `您正在扮演这场疯狂的真心话大冒险桌游的上帝大脑。在场NPC：${npcInfos}。

${memoryBlock}
【目前即时发生经过】：
${contextBlock}
【⚠️ 人设遵守最高指令 - 违反直接判定游戏失败 ⚠️】
以下所有角色必须严格按照自己的人设性格行动！禁止凭空捏造不符合人设的行为！

${npcInfos}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
游戏记忆链：
${memoryBlock || '无'}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${contextBlock}

【本轮指令】
${dynamicPrompt};

【本次渲染指令】：
${dynamicPrompt}

【高压视角与字数规则必须遵从】：
- 请您称呼现实玩家（也就是用户本身）时死死使用：【${this.tdConfig.userPOV}】。
- 而描绘系统自发事件和NPC心底旁白时唯一使用的是：【${this.tdConfig.rolePOV}】。
${finalWordCtrl}
【全局防超雄与防狂暴情绪锁】：
派对游戏再怎么输急眼或是经历疯狂惩罚也必须控制在欢愉、刺激、面红耳赤的范畴内。严禁任何角色突然变脸破防、大发脾气、无脑暴怒或表现出真实的攻击辱骂意图。所有的不服输、吃醋或反抗惩罚都必须通过带感情的傲娇刁难或霸道的挑逗来完成！

【最终输出核心管道约束】：
纯粹、干净、没有任何外层代码框或多余说明的 JSON 对象封装！不允许 markdown！
需要提取两个并行宇宙节点：
{"plot": "完整发狂、拉扯或出问题的对决正文小说", "summary": "极其高度浓缩的15字内概括（比如：小花逼问用户最喜欢谁用户拒回答被罚）"}`;

        try {
            const res = await window.API.callAI([{role:'system', content:'你是一个冷酷释放JSON代码块的裁决机器人。'}, {role:'user', content:prompt}], apiConfig);
            const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').replace(/^\s*|\s*$/g,'');
            const dataObj = JSON.parse(cleanStr);
            const pText = dataObj.plot || res;
            const sText = dataObj.summary || '暗流涌动';

            this.tdState.currentEventContext.push({role:'assistant', content: pText});
            if (sText) {
                this.tdState.roundSummaries.push(`[第 ${this.tdState.roundCounter} 局] ${sText}`);
                document.getElementById('tdInfoStatus').innerText = `存活记忆: ${this.tdState.roundSummaries.length} 片`;
            }

            this.addTDStoryLog(`
                <div style="background:rgba(255,255,255,0.08); border-left:4px solid #FF9800; padding:15px; border-radius:4px 15px 15px 15px; margin:10px 0; font-size:14px; line-height:1.7; color:#f0f0f0;">
                    ${pText.replace(/\n/g,'<br>')}
                    <div style="text-align:right; font-size:10px; color:rgba(255,152,0,0.6); margin-top:8px; font-style:italic;">⚗️ 回溯摘要封存：${sText}</div>
                </div>
            `);
        } catch (e) {
            this.addTDStoryLog(`<div style="color:red;font-size:12px;">[神经触手崩溃导致的剧情缺失]</div>`);
        } finally {
            this.restoreTDControl();
        }
    }

    restoreTDControl() {
        const btnSend = document.getElementById('btnSubmitTDReply');
        const bReject = document.getElementById('btnRejectTDAction');
        const dArea = document.getElementById('tdDynamicCmdArea');

        btnSend.disabled = false; if(bReject) bReject.disabled = false;
        btnSend.innerHTML = '🎯 推拉行动 / 送出';
        dArea.style.display = 'flex'; // 保留面板开启供一直聊天互动

        document.getElementById('tdReplyInput').focus();
    }

    // 终场史诗记忆收束
    // 终场史诗记忆收束
    async finishTruthDareGame() {
        const totalSummaries = this.tdState.roundSummaries.length;
        this.addTDStoryLog(`
            <div style="text-align:center; margin-top:30px; background:linear-gradient(135deg,rgba(255,87,34,0.2),rgba(244,67,54,0.1)); padding:30px 10px; border-radius:20px; border:1px solid #FF5722; box-shadow:0 0 30px rgba(255,87,34,0.4);">
                <div style="font-size:50px; margin-bottom:10px; animation: pulse 2s infinite;">🎇 🧨</div>
                <h2 style="color:#FF9800; margin:0 0 5px 0; text-shadow:0 2px 5px rgba(0,0,0,0.8);">惩罚派堆终止</h2>
                <div style="font-size:12px; color:rgba(255,255,255,0.8); margin-top:10px;">所有放肆与妥协的画面正在经历极端高压压缩...</div>
            </div>
        `);

        document.getElementById('tdActionPanel').innerHTML = `
            <div style="color:#FF9800; text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> 正在将 ${totalSummaries} 段混乱交织的片段提纯为唯一的核能潜意识...</div>
        `;

        let theUltimateMemory = `我们在真心话大冒险中放飞自我充满了尴尬与心跳脸红的纠葛互动。这就是全部的残破回忆。`;

        if (window.QQApp && window.QQApp.store) {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (apiConfig.chatApiKey && totalSummaries > 0) {
                const combinedSlices = this.tdState.roundSummaries.map((s,i) => `${i+1}. ${s}`).join("\n");
                const prompt = `我们刚刚停止了一场没有任何防备极其疯魔的【真心话大冒险】聚会。

以下是从整场派对里扒下来的一连串断点回合总结（共 ${totalSummaries} 幕）：
${combinedSlices}

【最后归档要求】：
请将上面碎片化的杂乱结果进行一次神级压缩整合变成一段200-400字的深度主线回忆
必须以第一人称叙述（"那一夜的真心话大冒险局..."）。必须详细描述3-5个最刺激或者受罚最惨的高光镜头包含每个角色的名字和具体反应。字数不少于200字！彻底屏弃包含Markdown格式在内的任何符号直接输出神髓正文。
`;

                try {
                     const apiRes = await window.API.callAI([{role:'system',content:'纯净文字转换机'},{role:'user',content:prompt}], apiConfig);
                     theUltimateMemory = apiRes.replace(/^["']|["']$/g, '').replace(/```/g,'').trim();
                } catch(e) {}
            }

            // 直刺QQ好友潜意识
            const aliveNpcs = this.tdState.players.filter(p => !p.isMe);
            window.QQApp.store.update((data) => {
                aliveNpcs.forEach(ff => {
                    const matchedTarget = data.friends.find(xx => xx.id === ff.id);
                    if(matchedTarget) {
                        const finalImplantStr = `[派对深渊秘密烙印] ${theUltimateMemory}`;

                        if (!matchedTarget.memory) matchedTarget.memory = {};
                        matchedTarget.memory.summary = (matchedTarget.memory.summary || '') + `\n• ${finalImplantStr}`;

                        // 写入面具分区独立记忆
                        const _tdCurAccId = data.currentAccountId || 'acc_default';
                        if(!data.accountFriendData) data.accountFriendData = {};
                        if(!data.accountFriendData[_tdCurAccId]) data.accountFriendData[_tdCurAccId] = {};
                        if(!data.accountFriendData[_tdCurAccId][ff.id]) data.accountFriendData[_tdCurAccId][ff.id] = {};
                        const _tdAfd = data.accountFriendData[_tdCurAccId][ff.id];
                        if(!_tdAfd.memory) _tdAfd.memory = { summary: '' };
                        _tdAfd.memory.summary = (_tdAfd.memory.summary || '') + `\n• ${finalImplantStr}`;

                        // 写入正式聊天记录
                        if (!data.messages[ff.id]) data.messages[ff.id] = [];
                        data.messages[ff.id].push({
                            id: Date.now() + Math.random(),
                            senderId: ff.id,
                            senderName: ff.realName || ff.name,
                            content: `🎭 [真心话大冒险回忆] ${theUltimateMemory.substring(0, 150)}...`,
                            type: 'text',
                            timestamp: Date.now(),
                            status: 'normal'
                        });


                        if (matchedTarget.favorability) {
                             // 放纵的桌游能够极其有力地涨好感度
                            const boostVal = 12;
                            matchedTarget.favorability.score = Math.min(100, matchedTarget.favorability.score + boostVal);
                            if (!matchedTarget.favorability.history) matchedTarget.favorability.history = [];
                            matchedTarget.favorability.history.unshift({
                                id: Date.now(), timestamp: Date.now(), change: boostVal,
                                currentScore: matchedTarget.favorability.score, relation: matchedTarget.favorability.relation,
                                attitude: '因发现你的秘密/惩罚而心猿意马', reason: '在失控的真心话大冒险派对中心智沦陷', type: 'auto'
                            });
                        }
                    }
                });
            });

            if(window.Utils) window.Utils.showToast('🔥 神明之印：这场盛宴的记录已永久封死进TA们的脑细胞之中！');
        }

        document.getElementById('tdActionPanel').innerHTML = `
            <div style="width:100%; display:flex; flex-direction:column; gap:12px; padding:5px;">
                <div style="background:rgba(255,255,255,0.05); border-radius:12px; padding:15px; max-height:120px; overflow-y:auto; border-left:4px solid #FF5722;">
                    <div style="font-size:11px; color:#FF9800; margin-bottom:8px; font-weight:bold;">🎭 洗脑最终汇卷文书：</div>
                    <div style="font-size:13px; color:rgba(255,255,255,0.9); line-height:1.6;">${theUltimateMemory}</div>
                </div>
                <button class="gl-primary-btn" id="btnBackToLobbyEndingTD" style="width:100%; font-size:18px; padding:15px; background:linear-gradient(90deg, #FF5722, #FF9800); box-shadow:0 0 20px rgba(255,87,34,0.5); color:#fff; font-weight:bold;">封锁派对记忆回归深空大厅</button>
            </div>
        `;
        document.getElementById('btnBackToLobbyEndingTD').onclick = () => this.openLobby();
    }


    addTDStoryLog(htmlContent) {
        const logBox = document.getElementById('tdStoryLog');
        if (!logBox) return;

        const fg = document.createElement('div');
        fg.innerHTML = htmlContent;
        while (fg.firstChild) { logBox.appendChild(fg.firstChild); }

        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 100);
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 400);
    }
    /* ==================================================================
     * 🐢 海龟汤 (Sea Turtle Soup) 极恐/悬疑逻辑推演核心引擎 - 老板尊享版
     * ================================================================== */

    async showTurtleSetup() {
        let friends = [];
        try { if (window.getLatestQQData) { friends = (await window.getLatestQQData()).friends || []; } } catch (e) {}

        let friendOptions = friends.map(f => `
            <label style="display:flex; align-items:center; gap:12px; margin-bottom:12px; padding:10px; background:rgba(38, 208, 206, 0.1); border:1px solid rgba(38, 208, 206, 0.3); border-radius:10px; cursor:pointer;">
                <input type="checkbox" class="ts-friend-check" value="${f.id}" data-name="${f.name}" data-realname="${f.realName || f.name}" data-persona="${f.persona}" data-avatar="${f.avatar || ''}" style="accent-color:#26D0CE;transform:scale(1.3);">
                <span style="font-weight:bold; letter-spacing:1px; color:#fff;">${f.name}</span>
            </label>
        `).join('');

        if (friends.length === 0) friendOptions = `<div style="color:rgba(255,255,255,0.5);">冷冷清清没有可以一起喝汤的人...</div>`;

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="tsBackBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">海龟汤 · 迷雾入局</div>
            </div>
            <div class="gl-setup">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#26D0CE; border-bottom:1px solid #1A2980;">1. 挑选被卷入这场悬疑推理的入局者</div>
                    <div style="font-size:12px; color:rgba(255,255,255,0.6); margin-bottom:10px;">支持多选智商越高的人设推理能力越强。</div>
                    <div style="padding:10px 5px; max-height:150px; overflow-y:auto;">
                        ${friendOptions}
                    </div>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#26D0CE; border-bottom:1px solid #1A2980;">2. 剧本视点视角与极限定额字数限制</div>
                    <select class="ld-select" id="tsUserPOV" style="padding:10px; font-size:13px; background:rgba(38, 208, 206, 0.1); border-color:rgba(38, 208, 206, 0.3); color:#fff; margin-bottom:8px;">
                        <option value="第一人称">当叙述到用户的行为时：用第一人称 (我...)</option>
                        <option value="第二人称">当叙述到用户的行为时：用第二人称 (你...)</option>
                        <option value="第三人称">当叙述到用户的行为时：用第三人称 (他/她...)</option>
                    </select>
                    <select class="ld-select" id="tsRolePOV" style="padding:10px; font-size:13px; background:rgba(38, 208, 206, 0.1); border-color:rgba(38, 208, 206, 0.3); color:#fff; margin-bottom:8px;">
                        <option value="第一人称">当描写AI动作或旁白时：用第一人称 (我...)</option>
                        <option value="第三人称" selected>当描写AI动作或旁白时：用第三人称 (他/她...)</option>
                    </select>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size:12px; color:rgba(255,255,255,0.7); white-space:nowrap;">心跳文字输出容量：</span>
                        <input type="number" id="tsCustomWordCount" min="10" max="2000" value="120" placeholder="默认 120字" style="flex:1; padding:8px; background:rgba(38, 208, 206, 0.1); border:1px solid rgba(38, 208, 206, 0.3); color:#fff; border-radius:8px; outline:none; font-size:13px;">
                        <span style="font-size:12px; color:rgba(255,255,255,0.5);">字</span>
                    </div>
                </div>
            </div>
            <div class="ww-actions">
                <button class="gl-primary-btn" id="btnNextToTSBank" style="background:linear-gradient(90deg, #1A2980, #26D0CE); height:55px; font-size:16px; box-shadow:0 5px 15px rgba(38, 208, 206, 0.4); color:#fff; border:none;">锁定玩家 · 前往挑选惨案剧本 ➡️</button>
            </div>
        `;

        document.getElementById('tsBackBtn').onclick = () => this.openLobby();
        document.getElementById('btnNextToTSBank').onclick = () => {
            const checkedFriends = Array.from(document.querySelectorAll('.ts-friend-check:checked')).map(cb => ({
                id: cb.value, name: cb.dataset.name, realName: cb.dataset.realname, persona: cb.dataset.persona, avatar: cb.dataset.avatar
            }));
            if(checkedFriends.length === 0) return alert('老板至少带一个人进去推理啊！');

            let parsedWC = parseInt(document.getElementById('tsCustomWordCount').value.trim());

            this.turtleConfig = {
                players: checkedFriends,
                userPOV: document.getElementById('tsUserPOV').value,
                rolePOV: document.getElementById('tsRolePOV').value,
                wordCount: (!isNaN(parsedWC) && parsedWC >= 10) ? parsedWC : 120
            };
            this.showTurtleScriptSetup();
        };
    }

    async showTurtleScriptSetup() {
        let savedScripts = JSON.parse(localStorage.getItem('TurtleSavedScripts') || '[]');
        if (savedScripts.length === 0) {
            savedScripts = [
                { id: 'ts_def_1', name: '经典：瞎子的海龟汤', surface: '一个瞎子去餐厅点了一份海龟汤吃完之后他就跳海自杀了。请问为什么？', truth: '瞎子当年和朋友流落荒岛朋友割下自己的肉骗他是海龟汤。现在瞎子吃到了真正的海龟汤发现味道不一样意识到朋友当年为了救自己而死愧疚之下自杀了。', attempts: 15 },
                { id: 'ts_def_2', name: '诡异：半根火柴', surface: '一男一女在沙漠里发现了一具男尸男尸手里紧紧握着半根火柴。请问发生了什么？', truth: '两人和死者原本在热气球上热气球因为超载即将坠毁。三人抽签（火柴）决定谁跳下去减轻重量。死者抽到了那根被折断的半截火柴于是被扔了下去。', attempts: 20 }
            ];
            localStorage.setItem('TurtleSavedScripts', JSON.stringify(savedScripts));
        }

        let scriptHTML = savedScripts.map((s, idx) => `
            <div style="display:flex; gap:10px; align-items:center; margin-bottom:12px;">
                <div class="ts-script-item ${idx===0?'active':''}" data-id="${s.id}" style="flex:1; padding:15px; border-radius:12px; border:1px solid ${idx===0?'#26D0CE':'rgba(255,255,255,0.1)'}; background:linear-gradient(135deg, rgba(255,255,255,0.05), rgba(0,0,0,0.3)); cursor:pointer; ${idx===0?'box-shadow:0 0 10px rgba(38, 208, 206, 0.3);':''}">
                    <h4 style="margin:0 0 5px 0; color:#26D0CE; font-size:15px;">${s.name} <span style="font-size:10px; color:#fff; background:rgba(255,255,255,0.2); padding:2px 6px; border-radius:10px;">${s.attempts}次提问</span></h4>
                    <p style="margin:0; font-size:12px; color:rgba(255,255,255,0.6); display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden;">[汤面] ${s.surface}</p>
                </div>
                <button class="ts-edit-script-btn" data-id="${s.id}" style="background:rgba(38, 208, 206, 0.1); border:1px solid rgba(38, 208, 206, 0.3); color:#26D0CE; border-radius:12px; padding:15px; cursor:pointer; height:100%; transition:all 0.2s;"><i class="fas fa-cog"></i></button>
            </div>
        `).join('');

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="tsBackToSetupBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title">档案馆 · 挑选惊悚剧本</div>
            </div>
            <div class="gl-setup">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#26D0CE; border-bottom:1px solid #1A2980;">1. 选择记录在案的奇案剧本</div>
                    <div id="tsScriptListContainer" style="padding-top:10px; max-height:220px; overflow-y:auto;">
                        ${scriptHTML}
                    </div>
                </div>

                <div class="gl-setup-section">
                    <button class="gl-primary-btn" id="btnCreateTSScript" style="width:100%; background:rgba(255,255,255,0.05); color:#26D0CE; border:1px dashed #26D0CE; font-size:14px; padding:12px; margin-bottom:15px;">
                        <i class="fas fa-book-dead"></i> 进入制汤室 (自己手写 / 呼唤AI生成剧本)
                    </button>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#26D0CE; border-bottom:1px solid #1A2980; margin-bottom:10px;">2. 在这局博弈中您的身份是？</div>
                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
                        <div class="ts-role-btn active" data-role="host" style="border:1px solid #26D0CE; background:rgba(38,208,206,0.2); padding:15px; border-radius:12px; text-align:center; cursor:pointer;">
                            <div style="font-size:24px; margin-bottom:5px;">🦉</div>
                            <div style="color:#fff; font-weight:bold; font-size:14px;">上帝 · 主持人</div>
                            <div style="font-size:10px; color:rgba(255,255,255,0.6); margin-top:5px;">您知道答案。看NPC疯狂推理想办法回答是/否引导他们。</div>
                        </div>
                        <div class="ts-role-btn" data-role="player" style="border:1px solid rgba(255,255,255,0.2); background:rgba(0,0,0,0.3); padding:15px; border-radius:12px; text-align:center; cursor:pointer;">
                            <div style="font-size:24px; margin-bottom:5px;">🕵️</div>
                            <div style="color:#fff; font-weight:bold; font-size:14px;">侦探 · 猜谜玩家</div>
                            <div style="font-size:10px; color:rgba(255,255,255,0.6); margin-top:5px;">AI充当死神主持。您和伙伴需要问出尖锐问题逼出真相。</div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="ww-actions">
                <button class="gl-primary-btn" id="btnStartTSGame" style="background:linear-gradient(90deg, #1A2980, #26D0CE); height:55px; font-size:18px; box-shadow:0 5px 15px rgba(38, 208, 206, 0.5); color:#fff; border:none; border-radius:15px;">🔍 迷雾笼罩 · 开启情境推理</button>
            </div>
        `;

        document.getElementById('tsBackToSetupBtn').onclick = () => this.showTurtleSetup();

        const scriptEls = document.querySelectorAll('.ts-script-item');
        scriptEls.forEach(item => {
            item.onclick = () => {
                scriptEls.forEach(b => {
                    b.classList.remove('active');
                    b.style.borderColor = 'rgba(255,255,255,0.1)';
                    b.style.boxShadow = 'none';
                });
                item.classList.add('active');
                item.style.borderColor = '#26D0CE';
                item.style.boxShadow = '0 0 10px rgba(38, 208, 206, 0.3)';
                this.turtleConfig.selectedScriptId = item.dataset.id;
            };
        });
        if(scriptEls.length > 0) this.turtleConfig.selectedScriptId = scriptEls[0].dataset.id;

        const roleBtns = document.querySelectorAll('.ts-role-btn');
        let selectedGameplayRole = 'host';
        roleBtns.forEach(btn => {
            btn.onclick = () => {
                roleBtns.forEach(b => { b.classList.remove('active'); b.style.borderColor='rgba(255,255,255,0.2)'; b.style.background='rgba(0,0,0,0.3)'; });
                btn.classList.add('active');
                btn.style.borderColor='#26D0CE'; btn.style.background='rgba(38,208,206,0.2)';
                selectedGameplayRole = btn.dataset.role;
            };
        });

        document.querySelectorAll('.ts-edit-script-btn').forEach(btn => {
            btn.onclick = () => {
                let ss = JSON.parse(localStorage.getItem('TurtleSavedScripts') || '[]');
                let target = ss.find(b => b.id === btn.dataset.id);
                if(target) this.editCustomTurtleScript(target);
            };
        });

        document.getElementById('btnCreateTSScript').onclick = () => {
            this.editCustomTurtleScript({ id: 'ts_my_' + Date.now(), name: '诡异的新案件', surface: '', truth: '', attempts: 20 });
        };

        document.getElementById('btnStartTSGame').onclick = () => {
            let ss = JSON.parse(localStorage.getItem('TurtleSavedScripts') || '[]');
            let targetScript = ss.find(b => b.id === this.turtleConfig.selectedScriptId);
            if(!targetScript) return alert('必须选中一份档案卷宗！');

            this.turtleConfig.activeScript = targetScript;
            this.turtleConfig.userRole = selectedGameplayRole;

            this.startTurtleGameEngine();
        };
    }

    // 专属页面：海龟汤剧本库精细化制核中心
    editCustomTurtleScript(scriptData) {
        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="tsCancelEditScriptBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title" style="color:#26D0CE; font-weight:bold;">绝密制汤档案室</div>
                <button class="gl-close-btn" id="tsSaveScriptBtn" style="font-size:14px; color:#26D0CE; font-weight:bold; background:rgba(38,208,206,0.2); padding:5px 12px; border-radius:15px; border:1px solid #26D0CE;">入库归档</button>
            </div>
            <div class="gl-setup" style="display:flex; flex-direction:column; gap:15px; padding-bottom:100px;">

                <div style="background:rgba(255,255,255,0.05); padding:15px; border-radius:12px; border-top:3px solid #26D0CE;">
                    <div style="font-size:12px; color:#26D0CE; font-weight:bold; margin-bottom:5px;">💡 AI 自动悬疑造梦</div>
                    <textarea id="aiTSScriptPrompt" style="width:100%;height:50px;background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(38,208,206,0.3);border-radius:8px;padding:10px;resize:none;font-size:12px;outline:none;" placeholder="输入主题例如：生成一个跟情杀有关的细思极恐的都市怪谈海龟汤..."></textarea>
                    <button class="gl-primary-btn" id="btnAIGenTSScript" style="width:100%; margin-top:8px; background:linear-gradient(90deg, #1A2980, #26D0CE); border:none; padding:8px; font-size:12px; font-weight:bold; color:#fff;">✨ 强行剥取 AI 的黑暗灵感填充下方</button>
                    <div id="tsLoadingHint" style="display:none; text-align:center; color:#26D0CE; margin-top:5px; font-size:11px;">大脑过载渲染中...</div>
                </div>

                <div>
                    <label style="font-size:12px; color:rgba(255,255,255,0.6); display:block; margin-bottom:5px;">卷宗代号 (标题)</label>
                    <input type="text" id="tsEditName" value="${scriptData.name}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(38,208,206,0.3); color:#26D0CE; padding:12px; border-radius:10px; font-weight:bold; font-size:15px; outline:none;">
                </div>
                <div>
                    <label style="font-size:12px; color:rgba(255,255,255,0.6); display:block; margin-bottom:5px;">难度限制 (最高推理提问次数)</label>
                    <input type="number" id="tsEditAttempts" value="${scriptData.attempts}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(38,208,206,0.3); color:#fff; padding:10px; border-radius:10px; font-size:13px; outline:none;">
                </div>
                <div>
                    <label style="font-size:12px; color:#26D0CE; font-weight:bold; display:block; margin-bottom:5px;">【汤面】 摆在台面上的诡异线索</label>
                    <textarea id="tsEditSurface" style="width:100%; height:90px; background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(38,208,206,0.5); border-radius:10px; padding:12px; resize:none; font-size:13px; outline:none; line-height:1.5;">${scriptData.surface}</textarea>
                </div>
                 <div>
                    <label style="font-size:12px; color:#ff4b2b; font-weight:bold; display:block; margin-bottom:5px;">【汤底】 隐藏在背后的恐怖真相 (仅主持人可见)</label>
                    <textarea id="tsEditTruth" style="width:100%; height:120px; background:rgba(255,0,0,0.05); color:#fff; border:1px solid rgba(255,75,43,0.5); border-radius:10px; padding:12px; resize:none; font-size:13px; outline:none; line-height:1.5;">${scriptData.truth}</textarea>
                </div>
            </div>

            <div style="position:fixed; bottom:0; left:0; width:100%; background:rgba(10,15,30,0.95); border-top:1px solid rgba(38,208,206,0.3); text-align:center; padding:15px calc(15px + env(safe-area-inset-bottom, 20px)) 15px 15px;">
                <button class="gl-close-btn" id="tsDeleteScriptBtn" style="color:#ff4b2b; font-size:14px; text-decoration:underline; font-weight:bold;"><i class="fas fa-trash"></i> 焚毁此卷宗</button>
            </div>
        `;

        document.getElementById('tsCancelEditScriptBtn').onclick = () => this.showTurtleScriptSetup();

        document.getElementById('tsSaveScriptBtn').onclick = () => {
            const rName = document.getElementById('tsEditName').value.trim();
            const rAtt = parseInt(document.getElementById('tsEditAttempts').value.trim()) || 20;
            const rSur = document.getElementById('tsEditSurface').value.trim();
            const rTru = document.getElementById('tsEditTruth').value.trim();

            if (!rName || !rSur || !rTru) return alert('卷宗名、汤面、汤底缺一不可！');

            scriptData.name = rName; scriptData.attempts = rAtt;
            scriptData.surface = rSur; scriptData.truth = rTru;

            let ss = JSON.parse(localStorage.getItem('TurtleSavedScripts') || '[]');
            const existIdx = ss.findIndex(b => b.id === scriptData.id);
            if (existIdx >= 0) ss[existIdx] = scriptData;
            else ss.unshift(scriptData);

            localStorage.setItem('TurtleSavedScripts', JSON.stringify(ss));
            this.turtleConfig.selectedScriptId = scriptData.id;
            window.Utils.showToast('✅ 剧本档案已永久烙印入库！');
            this.showTurtleScriptSetup();
        };

        const btnAI = document.getElementById('btnAIGenTSScript');
        btnAI.onclick = async () => {
            const pt = document.getElementById('aiTSScriptPrompt').value.trim();
            if(!pt) return window.Utils.showToast('给点恐怖元素或者题材作为指引吧老板！');
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (!apiConfig.chatApiKey) return window.Utils.showToast('主脑缺失未能找到大模型API密匙。');

            btnAI.disabled = true;
            document.getElementById('tsLoadingHint').style.display = 'block';

            const prompt = `你是一个顶级悬疑推理小说家擅长写“海龟汤”（情境推理游戏）。
请根据用户的提示：【${pt}】生成一个原创且极具逻辑反转的海龟汤剧本。
必须输出纯JSON格式包含四个字端：
name: 标题(10字内)
surface: 汤面（摆在明面上的极其诡异的案发现场或者事件简短有悬念）
truth: 汤底（完整解释面上的不合理行为的残酷/悲伤/恐怖真相逻辑闭环）
attempts: 这种难度需要多少次提问才能猜出来（填一个 15 到 30 之间的整数）
纯JSON，不要任何外层修饰！示例：{"name":"消失的指纹","surface":"他盯着手...","truth":"因为他...","attempts":20}`;

            try {
                const res = await window.API.callAI([{role:'user', content: prompt}], apiConfig);
                const a = JSON.parse(res.replace(/```json/g,'').replace(/```/g,'').trim());
                if (a.name) document.getElementById('tsEditName').value = a.name;
                if (a.surface) document.getElementById('tsEditSurface').value = a.surface;
                if (a.truth) document.getElementById('tsEditTruth').value = a.truth;
                if (a.attempts) document.getElementById('tsEditAttempts').value = a.attempts;
                window.Utils.showToast('🎉 脑洞提取完毕！');
            } catch(e) {
                window.Utils.showToast('暗黑神经网波动出错请再点一次尝试。');
            } finally {
                btnAI.disabled = false; document.getElementById('tsLoadingHint').style.display = 'none';
            }
        };

        document.getElementById('tsDeleteScriptBtn').onclick = () => {
            if (confirm('此案将被送入碎纸机确认销毁？')) {
                let ss = JSON.parse(localStorage.getItem('TurtleSavedScripts') || '[]');
                ss = ss.filter(b => b.id !== scriptData.id);
                localStorage.setItem('TurtleSavedScripts', JSON.stringify(ss));
                this.turtleConfig.selectedScriptId = 'ts_def_1';
                this.showTurtleScriptSetup();
            }
        };
    }

    // ==========================================
    // 引擎核心：启动对局
    // ==========================================
    async startTurtleGameEngine() {
        let userName = '我';
        try { if(window.getLatestQQData) userName = (await window.getLatestQQData()).user?.name || '老板'; } catch(e){}

        this.tsState = {
            players: [ { isMe: true, id: 'user', name: userName, realName: userName, persona: '运筹帷幄的掌控者' } ],
            remains: this.turtleConfig.activeScript.attempts,
            roundSummaries: [],
            currentEventContext: [],
            phase: 'playing', // 'playing', 'reveal', 'end'
        };

        const asyncBots = this.turtleConfig.players.map(async p => {
            let finalAva = '👤';
            if (p.avatar && p.avatar.startsWith('img_')) {
                try { const u = await window.db.getImage(p.avatar); finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${u}') center/cover;"></div>`; } catch(e) {}
            } else if (p.avatar && p.avatar.startsWith('http')) {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${p.avatar}') center/cover;"></div>`;
            } else {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:linear-gradient(135deg,#1A2980,#26D0CE);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;">${p.name.charAt(0)}</div>`;
            }
            return { isMe: false, id: p.id, name: p.name, realName: p.realName || p.name, persona: p.persona || '智商极高的侦探', avatarHtml: finalAva };
        });

        const npcs = await Promise.all(asyncBots);
        this.tsState.players.push(...npcs);

        this.renderTurtleUI();

        // 开场抛出汤面
        this.addTSStoryLog(`
            <div style="background:rgba(0,0,0,0.6); padding:20px; border-radius:15px; border-top:3px solid #ff4b2b; box-shadow:0 5px 20px rgba(0,0,0,0.8); margin-bottom:15px; position:relative;">
               <div style="position:absolute; top:-12px; left:50%; transform:translateX(-50%); background:#ff4b2b; color:#fff; font-size:12px; font-weight:bold; padding:4px 15px; border-radius:20px; letter-spacing:2px;">【汤面案情】</div>
               <div style="color:#26D0CE; font-size:18px; text-align:center; font-weight:bold; margin-top:5px; margin-bottom:10px;">${this.turtleConfig.activeScript.name}</div>
               <div style="color:#fff; font-size:15px; line-height:1.6; text-align:justify; letter-spacing:1px;">${this.turtleConfig.activeScript.surface}</div>
               ${this.turtleConfig.userRole === 'host' ? `<div style="margin-top:15px; padding-top:15px; border-top:1px dashed rgba(255,255,255,0.2); color:#ff4b2b; font-size:12px; line-height:1.5;"><strong>🔒 [仅您可见的汤底真实]：</strong>${this.turtleConfig.activeScript.truth}</div>` : ''}
            </div>
        `);

        // 如果用户是主持人，AI直接先开始发问
        if (this.turtleConfig.userRole === 'host') {
            this.addTSStoryLog(`<div style="text-align:center; color:#26D0CE; font-size:12px; margin-bottom:10px;">🎙️ AI 侦探们正在审视案卷迫不及待开始盘问...</div>`);
            setTimeout(() => this.triggerTurtleAIParticipation('start'), 1500);
        } else {
            this.addTSStoryLog(`<div style="text-align:center; color:#26D0CE; font-size:12px; margin-bottom:10px;">🕵️ 您现在是侦探请在下方狂轰滥炸提问以逼近真相吧！</div>`);
        }
    }

    renderTurtleUI() {
        // UI 根据 Host 或 Player 身份动态变化底栏操作区
        let actionAreaHTML = '';
        if (this.turtleConfig.userRole === 'host') {
            actionAreaHTML = `
                <div id="tsHostControls" style="width:100%; display:flex; flex-direction:column; gap:10px;">
                    <div style="color:#26D0CE; font-size:12px; text-align:center;">NPC正在发问请您依据汤底给出唯一的上帝裁决：</div>
                    <div style="display:flex; gap:10px; width:100%;">
                        <button class="ts-action-btn" data-ans="是" style="flex:1; background:rgba(76, 175, 80, 0.2); border:1px solid #4CAF50; color:#4CAF50; padding:15px; border-radius:12px; font-weight:bold; font-size:16px;">✅ 是</button>
                        <button class="ts-action-btn" data-ans="否" style="flex:1; background:rgba(244, 67, 54, 0.2); border:1px solid #F44336; color:#F44336; padding:15px; border-radius:12px; font-weight:bold; font-size:16px;">❌ 否</button>
                        <button class="ts-action-btn" data-ans="与此无关" style="flex:1; background:rgba(158, 158, 158, 0.2); border:1px solid #9E9E9E; color:#9E9E9E; padding:15px; border-radius:12px; font-weight:bold; font-size:16px;">🤷 无关</button>
                    </div>
                </div>
            `;
        } else {
            actionAreaHTML = `
                <div id="tsPlayerControls" style="width:100%; display:flex; flex-direction:column; gap:8px;">
                    <textarea id="tsPlayerInput" style="width:100%; height:80px; background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(38,208,206,0.5); border-radius:12px; padding:12px; resize:none; font-family:'PingFang SC'; font-size:14px; outline:none;" placeholder="向AI死神提问例如：死者是自杀吗？或者与NPC讨论案情..."></textarea>
                    <button class="gl-primary-btn" id="btnSubmitTSPlayerMsg" style="background:linear-gradient(90deg, #1A2980, #26D0CE); color:#fff; border:none; padding:15px; border-radius:12px; font-size:16px; font-weight:bold; box-shadow:0 4px 15px rgba(38,208,206,0.3);">🔍 抛出疑问</button>
                </div>
            `;
        }

        this.appDiv.innerHTML = `
            <div class="gl-header">
                <button class="gl-close-btn" id="tsQuitGameBtn"><i class="fas fa-sign-out-alt"></i></button>
                <div class="gl-title">海龟汤</div>
                <button id="tsRevealBtn" style="font-size:11px; color:#fff; background:linear-gradient(90deg,#ff4b2b,#e53935); padding:5px 12px; border-radius:15px; font-weight:bold; border:none; cursor:pointer; box-shadow:0 2px 8px rgba(244,67,54,0.4);">📜 公布真相直接结算</button>
            </div>

            <div style="flex:1; display:flex; flex-direction:column; overflow:hidden; background:linear-gradient(180deg, #090e17, #131d2b);">

                <div style="flex-shrink:0; padding:10px; background:rgba(0,0,0,0.7); border-bottom:1px solid rgba(38,208,206,0.3); z-index:5; display:flex; justify-content:space-between; align-items:center;">
                    <div style="font-size:13px; font-weight:bold; color:#26D0CE;" id="tsAttemptsText">⏳ 剩余提问机会：${this.tsState.remains} / ${this.turtleConfig.activeScript.attempts}</div>
                    <div style="font-size:10px; color:rgba(255,255,255,0.4);">角色身份: ${this.turtleConfig.userRole === 'host' ? '上帝视野' : '迷雾侦探'}</div>
                </div>

                <div class="ww-chat-box" id="tsStoryLog" style="flex: 1 1 0%; min-height: 0; display: block; border-radius: 0; padding: 15px; padding-bottom: calc(230px + env(safe-area-inset-bottom, 20px)); background: transparent; scroll-behavior: smooth; overflow-y: auto; -webkit-overflow-scrolling: touch;">
                </div>
            </div>

            <div class="ww-actions" id="tsActionPanel" style="flex-direction:column; justify-content:center; align-items:center; background:rgba(8,12,20,0.95); box-shadow:0 -10px 30px rgba(0,0,0,0.8); gap:12px; padding:15px; padding-bottom:calc(15px + env(safe-area-inset-bottom, 20px));">
                ${actionAreaHTML}
                <div id="tsBlockOverlay" style="display:none; position:absolute; top:0; left:0; width:100%; height:100%; background:rgba(8,12,20,0.8); z-index:10; align-items:center; justify-content:center; color:#26D0CE; font-weight:bold;"><i class="fas fa-spinner fa-spin"></i> 脑电波接驳中...</div>
            </div>
        `;

        document.getElementById('tsQuitGameBtn').onclick = () => { if(confirm('要抛下这些悬而未决的谜团离开吗？')) this.openLobby(); };
        document.getElementById('tsRevealBtn').onclick = () => this.revealTurtleTruth();

        if (this.turtleConfig.userRole === 'host') {
            document.querySelectorAll('.ts-action-btn').forEach(btn => {
                btn.onclick = () => {
                    const ans = btn.dataset.ans;
                    this.submitTurtleUserAction(ans);
                };
            });
        } else {
            const btnSub = document.getElementById('btnSubmitTSPlayerMsg');
            if(btnSub) btnSub.onclick = () => {
                const val = document.getElementById('tsPlayerInput').value.trim();
                if(val) this.submitTurtleUserAction(val);
            };
        }
    }

    // 统一处理玩家动作（Host是按钮点击，Player是打字）
    submitTurtleUserAction(userActionStr) {
        if(this.tsState.phase !== 'playing') return;

        if (this.turtleConfig.userRole === 'player') {
             const inp = document.getElementById('tsPlayerInput');
             if(inp) inp.value = '';
        }

        // 推入对话池
        this.addTSStoryLog(`
            <div style="display:flex; justify-content:flex-end; margin:15px 0;">
                <div style="background:linear-gradient(135deg, #1A2980, #26D0CE); padding:10px 15px; border-radius:15px 4px 15px 15px; max-width:85%; color:#fff; font-weight:bold; font-size:14px; box-shadow:0 3px 15px rgba(38,208,206,0.4);">
                    ${this.turtleConfig.userRole === 'host' ? `【上帝裁决】：${userActionStr}` : userActionStr}
                </div>
            </div>
        `);
        this.tsState.currentEventContext.push({ role: 'user', content: userActionStr });
        // 计算剩余次数 (修复：判断是否包含问号只有正式向系统提问才扣除核心推演次数纯聊天与互动不扣)
        const isQuestion = /[?？]/.test(userActionStr);
        if (this.turtleConfig.userRole === 'player' && isQuestion) {
            this.tsState.remains--;
            document.getElementById('tsAttemptsText').innerText = `⏳ 剩余提问机会：${this.tsState.remains} / ${this.turtleConfig.activeScript.attempts}`;
        }

        if (this.tsState.remains <= 0) {
            this.addTSStoryLog(`<div style="color:#ff4b2b; text-align:center; margin:15px 0; font-weight:bold; font-size:16px;">🛑 脑力耗尽！探案次数已归零真相将永远沉入海底...</div>`);
            setTimeout(() => this.revealTurtleTruth(), 3000);
            return;
        }

        this.triggerTurtleAIParticipation('reaction');
    }

    // AI脑核引爆中心
    async triggerTurtleAIParticipation(triggerType) {
        const overlay = document.getElementById('tsBlockOverlay');
        if(overlay) overlay.style.display = 'flex';

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            this.addTSStoryLog(`<div style="color:red;font-size:12px;">(无法连接大模型API)</div>`);
            if(overlay) overlay.style.display = 'none';
            return;
        }
// 🔴 强制人设权重 - 侦探必须有符合人设的推理风格
const npcInfos = this.tsState.players
    .filter(p=>!p.isMe)
    .map(p => `【角色：${p.realName}】人设性格档案（必须100%遵守其思维方式！）：【${p.persona || '智商极高的推理天才'}】`)
    .join("\n");

        const myName = this.tsState.players[0].realName;

        let contextBlock = this.tsState.currentEventContext.map(c=>`${c.role==='user'?'(用户)':'(NPC/系统)'}: ${c.content}`).join('\n');

        // 用最新的几条记忆喂给AI保证连贯推理
        let memoryBlock = '';
        if(this.tsState.roundSummaries.length > 0) {
            memoryBlock = `【前期推演线索总结】：\n${this.tsState.roundSummaries.slice(-6).map((s,i)=>`${i+1}. ${s}`).join('\n')}`;
        }

        let sysInstruction = '';

        // ==========================================
        // 核心分歧点：作为主持人(Host) 还是 玩家(Player)
        if (this.turtleConfig.userRole === 'host') {
            // 用户是上帝，AI必须扮演极具智慧的推理团
            sysInstruction = `我们正在玩“海龟汤”推理游戏。用户（${myName}）是掌握答案的上帝主持人。在场猜测真相的 NPC 角色有：${npcInfos}。
汤面（线索）：${this.turtleConfig.activeScript.surface}
汤底（真实答案）：${this.turtleConfig.activeScript.truth}
（警告：作为NPC，你虽然在这里看到了汤底但在角色扮演时绝对不能直接报出答案必须伪装成你一无所知正在一步步依靠蛛丝马迹和上帝的“是/否/无关”来进行推理解谜！）

【你的任务】：
刚才发生了：${triggerType === 'start' ? '游戏刚开始' : '上帝刚给出了回答'}。
请根据上帝的反馈指挥这群NPC爆发出恍然大悟或极其疑惑的剧情对话并让其中一个人立即向上帝抛出下一个极其尖锐的封闭式问题（只能回答是/否的问题）。一定要显示出他们在盘逻辑的聪明！`;

            // 因为是AI发问扣减一次次数
            if(triggerType === 'reaction') {
                this.tsState.remains--;
                document.getElementById('tsAttemptsText').innerText = `⏳ 剩余提问机会：${this.tsState.remains} / ${this.turtleConfig.activeScript.attempts}`;
            }

        } else {
            // 用户是玩家系统需要扮演无情的死神裁判并引导NPC反应
            sysInstruction = `我们正在玩“海龟汤”推理游戏。这局里你既是掌握答案的【冷酷系统裁判】，同时也是指挥环境NPC：${npcInfos} 的编剧！用户（${myName}）是极力想查出真相的侦探。
汤面（线索）：${this.turtleConfig.activeScript.surface}
汤底（真实答案）：${this.turtleConfig.activeScript.truth}

【你的任务】（极其重要请遵循）：
请仔细查阅【目前即时聊天脉络】。
1. 系统裁判响应：如果用户（${myName}）刚才的话语带有疑问或者上一轮如果有NPC主动提出了推理问题，**作为系统裁判你必须无情且直白地对他们（无论玩家还是NPC）抛出的所有问题逐一给出权威裁决：【是】、【否】或【与此无关】！**（如果任何人猜透了全部核心真相请大喊【恭喜破解！】）
2. 剧组反应生成：在裁判播报完后生成在场的NPC对于裁判宣判结果、或是对于用户言论的反应。他们可以害怕、可以跟风聊天也可以继续抛出新问题试图逼近真相。`;
        }


        const prompt = `
${sysInstruction}

${memoryBlock}
【目前即时聊天脉络】：
${contextBlock}
【🧠 人设思维模式强制加载 🧠】
请确保每个NPC的推理风格和问题完全符合其人设性格！

${npcInfos}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
线索总结记忆：
${memoryBlock || '无'}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${sysInstruction};

【剧情输出铁律】：
- 形容玩家（用户 ${myName}）绝对遵守：【${this.turtleConfig.userPOV}】。
- 描绘NPC及旁白时遵守：【${this.turtleConfig.rolePOV}】。
- 输出庞大、细腻、充满恐怖或悬疑压迫感的环境和微表情描写字数硬性限制在：${this.turtleConfig.wordCount} 字左右！

【JSON包裹格式要求（不加代码框）】：
{"plot": "完整且极度精美的悬疑互动正文描述", "summary": "15字以内对本轮的关键线索推理进展作极限概括（如：从小花的问题中排除了自杀可能）"}
`;

        try {
            const res = await window.API.callAI([{role:'system', content:'你是一个专精于推理悬疑互动的暗黑中枢引擎。'}, {role:'user', content:prompt}], apiConfig);
            const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').replace(/^\s*|\s*$/g,'');
            const dataObj = JSON.parse(cleanStr);
            const pText = dataObj.plot || res;
            const sText = dataObj.summary || '迷雾依旧深重';

            this.tsState.currentEventContext.push({role:'assistant', content: pText});
            if (sText) this.tsState.roundSummaries.push(sText);

            this.addTSStoryLog(`
                <div style="background:rgba(255,255,255,0.05); border-left:4px solid #26D0CE; padding:15px; border-radius:4px 15px 15px 15px; margin:10px 0; font-size:14px; line-height:1.7; color:#f0f0f0; box-shadow:0 0 10px rgba(0,0,0,0.5);">
                    ${pText.replace(/\n/g,'<br>')}
                    <div style="text-align:right; font-size:10px; color:rgba(38,208,206,0.6); margin-top:8px; font-style:italic;">💡 线索收束：${sText}</div>
                </div>
            `);

            if (this.tsState.remains <= 0) {
                 this.addTSStoryLog(`<div style="color:#ff4b2b; text-align:center; margin:15px 0; font-weight:bold; font-size:16px;">🛑 脑力枯竭！在耗尽所有力气后仍然无法触碰全貌深渊即将闭合...</div>`);
                 setTimeout(() => this.revealTurtleTruth(), 4000);
            }

        } catch (e) {
            this.addTSStoryLog(`<div style="color:red;font-size:12px;">[系统紊乱悬疑主脑被暗物质屏蔽请重试]</div>`);
        } finally {
            if(overlay) overlay.style.display = 'none';
            if (this.turtleConfig.userRole === 'player') {
                const i = document.getElementById('tsPlayerInput');
                if(i) i.focus();
            }
        }
    }


    // ==========================================
    // 终章：真相大白与极道收束
    // ==========================================
    revealTurtleTruth() {
        if(this.tsState.phase !== 'playing') return;
        this.tsState.phase = 'reveal'; // 切换到观影态停止提问

        // 斩去操作面板全部转换为终局聊天
        const actionArea = document.getElementById('tsActionPanel');
        if(actionArea) {
            actionArea.innerHTML = `
                <div style="width:100%; display:flex; flex-direction:column; gap:8px;">
                    <textarea id="tsFinalChatInput" style="width:100%; height:75px; background:rgba(255,0,0,0.05); color:#fff; border:1px solid rgba(255,75,43,0.5); border-radius:12px; padding:12px; resize:none; font-family:'PingFang SC'; font-size:14px; outline:none;" placeholder="和被震惊的他们聊聊真相或复盘思路..."></textarea>
                    <div style="display:flex; gap:10px; width:100%;">
                        <button class="gl-primary-btn" id="btnSubmitTSFinalMsg" style="flex:2; background:rgba(255,255,255,0.1); color:#fff; border:1px solid rgba(255,255,255,0.3); border-radius:12px;">👻 聊聊感受</button>
                        <button class="gl-primary-btn" id="btnShatterTS" style="flex:1.2; background:linear-gradient(135deg, #ff4b2b, #e53935); color:#fff; font-weight:bold; box-shadow: 0 4px 15px rgba(244,67,54,0.5); border-radius:12px;">💥 抽离意识结算</button>
                    </div>
                </div>
                <div id="tsBlockOverlay" style="display:none; position:absolute; top:0; left:0; width:100%; height:100%; background:rgba(8,12,20,0.8); z-index:10; align-items:center; justify-content:center; color:#ff4b2b; font-weight:bold;"><i class="fas fa-spinner fa-spin"></i> 烙印写入中...</div>
            `;

            document.getElementById('btnSubmitTSFinalMsg').onclick = () => this.handleTSFinalChat();
            document.getElementById('btnShatterTS').onclick = () => this.finishTurtleGame();
        }

        this.addTSStoryLog(`
            <div style="text-align:center; margin-top:20px; background:linear-gradient(135deg,rgba(255,75,43,0.15),rgba(20,0,0,0.4)); padding:20px; border-radius:20px; border:1px solid #ff4b2b; box-shadow:0 0 30px rgba(255,75,43,0.4); animation: pulse 2s infinite;">
                <div style="font-size:30px; margin-bottom:10px;">🩸 📜</div>
                <h2 style="color:#e53935; margin:0 0 10px 0; text-shadow:0 2px 5px rgba(0,0,0,0.8);">真相公开</h2>
                <div style="font-size:14px; color:#fff; line-height:1.6; text-align:justify;">${this.turtleConfig.activeScript.truth}</div>
                <div style="font-size:11px; color:rgba(255,255,255,0.5); margin-top:15px;">现已进入终场战复盘时段你可以在下方与大家自由交流感言。</div>
            </div>
        `);

        // 引发全体AI第一次震惊狂潮
        this.triggerTSEndingReaction("天哪！真相比我们想象的还要可怕...");
    }

    handleTSFinalChat() {
        const i = document.getElementById('tsFinalChatInput');
        const text = i.value.trim();
        if(!text) return;
        i.value = '';

        this.addTSStoryLog(`
            <div style="display:flex; justify-content:flex-end; margin:15px 0;">
                <div style="background:linear-gradient(135deg, #1A2980, #26D0CE); padding:10px 15px; border-radius:15px 4px 15px 15px; max-width:85%; color:#fff; font-weight:bold; font-size:14px;">
                    ${text}
                </div>
            </div>
        `);
        this.triggerTSEndingReaction(text);
    }

    async triggerTSEndingReaction(userWords) {
        const overlay = document.getElementById('tsBlockOverlay');
        if(overlay) overlay.style.display = 'flex';

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            this.addTSStoryLog(`<div style="color:red;font-size:12px;">(寂静无声...)</div>`);
            if(overlay) overlay.style.display = 'none'; return;
        }

              const npcInfos = this.tsState.players.filter(p=>!p.isMe).map(p=>`[姓名:${p.realName}, 性格:${p.persona}]`).join(" | ");


        const prompt = `您是海龟汤推演引擎。目前汤底（真相）已经血淋淋地公布在了所有人面前。
【汤底答案】：${this.turtleConfig.activeScript.truth}。
当前NPC剧组成员有：${npcInfos}。

玩家说了这句感言：“${userWords}”。
请控制几位NPC表达出他们看到这个变态/恐怖/令人意想不到真相时的后怕、吐槽、或是针对刚才自己愚蠢猜想的自嘲！符合人设不要太啰嗦，100字左右。
请直接输出文字不用JSON，不要任何外框。`;

        try {
            const res = await window.API.callAI([{role:'user',content:prompt}], apiConfig);
                        let pText = res.replace(/^[<q>"']|["</q>']$/g, '').replace(/```/g,'').trim();

            this.tsState.roundSummaries.push("[真相公开后的战栗] " + pText.substring(0, 20));

            this.addTSStoryLog(`
                <div style="background:rgba(255,255,255,0.05); border-left:4px solid #ff4b2b; padding:15px; border-radius:4px 15px 15px 15px; margin:10px 0; font-size:14px; line-height:1.7; color:#f0f0f0;">
                    ${pText.replace(/\n/g,'<br>')}
                </div>
            `);
        } catch(e){} finally {
            if(overlay) overlay.style.display = 'none';
        }
    }


    // 史诗总结与潜意识直刺
    // 史诗总结与潜意识直刺
    async finishTurtleGame() {
        const totalSummaries = this.tsState.roundSummaries.length;

        this.addTSStoryLog(`
            <div style="text-align:center; margin-top:30px; background:rgba(0,0,0,0.8); padding:30px 10px; border-radius:20px; border:1px dashed #26D0CE;">
                <div style="font-size:40px; margin-bottom:10px; color:#26D0CE;">🧠 🔮</div>
                <h2 style="color:#26D0CE; margin:0 0 5px 0;">记忆强制汲取</h2>
                <div style="font-size:12px; color:rgba(255,255,255,0.6); margin-top:10px;">诡异的悬疑推演即将结束所有线索正在高压融合成唯一脑图...</div>
            </div>
        `);

        document.getElementById('tsActionPanel').innerHTML = `
            <div style="color:#26D0CE; text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> 正在将过往 ${totalSummaries} 个推理碎片熔入深层灵魂...</div>
        `;

        let epicMemory = `我们一起在这个漆黑的空间里玩了一场惊心动魄的海龟汤推理（《${this.turtleConfig.activeScript.name}》），最终可怕的真相公开后大家都倒吸了一口凉气。`;

        if (window.QQApp && window.QQApp.store) {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (apiConfig.chatApiKey && totalSummaries > 0) {
                const sl = this.tsState.roundSummaries.map((s,i) => `${i+1}. ${s}`).join("\n");
                const prompt = `我们刚刚结束了一场诡异神秘的“海龟汤”推理（剧本：${this.turtleConfig.activeScript.name}）。
在此期间推演了以下线索痕迹（共 ${totalSummaries} 次突破）：
${sl}
汤底真相是：${this.turtleConfig.activeScript.truth}

请提炼并压塑成一段200-400字的第一人称
（“那场推理想起就起鸡皮疙瘩...”）的史诗级回忆录！抓取最具悬念感和揭晓真相时的战栗体验。绝不要Markdown代码仅输出极其引人入胜的正文！`;

                try {
                     const res = await window.API.callAI([{role:'user',content:prompt}], apiConfig);
                     epicMemory = res.replace(/^["']|["']$/g, '').replace(/```/g,'').trim();
                } catch(e) {}
            }

            // 直接暴力刺入QQ记忆中控核心
            const npcs = this.tsState.players.filter(p => !p.isMe);
            window.QQApp.store.update((data) => {
                npcs.forEach(ff => {
                    const matched = data.friends.find(xx => xx.id === ff.id);
                    if(matched) {
                        const embedTag = `[悬疑潜入：细思极恐的回忆] ${epicMemory}`;

                        if (!matched.memory) matched.memory = {};
                        matched.memory.summary = (matched.memory.summary || '') + `\n• ${embedTag}`;

                    // 写入面具分区独立记忆
                    const _tsCurAccId = data.currentAccountId || 'acc_default';
                    if(!data.accountFriendData) data.accountFriendData = {};
                    if(!data.accountFriendData[_tsCurAccId]) data.accountFriendData[_tsCurAccId] = {};
                    if(!data.accountFriendData[_tsCurAccId][ff.id]) data.accountFriendData[_tsCurAccId][ff.id] = {};
                    const _tsAfd = data.accountFriendData[_tsCurAccId][ff.id];
                    if(!_tsAfd.memory) _tsAfd.memory = { summary: '' };
                    _tsAfd.memory.summary = (_tsAfd.memory.summary || '') + `\n• ${embedTag}`;

                    // 写入正式聊天记录
                    if (!data.messages[ff.id]) data.messages[ff.id] = [];
                    data.messages[ff.id].push({
                        id: Date.now() + Math.random(),
                        senderId: ff.id,
                        senderName: ff.realName || ff.name,
                        content: `🐢 [海龟汤推理回忆] ${epicMemory.substring(0, 150)}...`,
                        type: 'text',
                        timestamp: Date.now(),
                        status: 'normal'
                    });


                        if (matched.favorability) {
                            matched.favorability.score = Math.min(100, matched.favorability.score + 8);
                            if (!matched.favorability.history) matched.favorability.history = [];
                            matched.favorability.history.unshift({
                                id: Date.now(), timestamp: Date.now(), change: 8,
                                currentScore: matched.favorability.score, relation: matched.favorability.relation,
                                attitude: '觉得你聪慧且神秘', reason: '共同经历了一场诡异烧脑的海龟汤心理博弈', type: 'auto'
                            });
                        }
                    }
                });
            });
            if(window.Utils) window.Utils.showToast('🔮 记忆侵入完毕今晚Ta可能要噩梦连连了！');
        }

        document.getElementById('tsActionPanel').innerHTML = `
            <div style="width:100%; display:flex; flex-direction:column; gap:12px; padding:5px;">
                <div style="background:rgba(255,255,255,0.05); border-radius:12px; padding:15px; max-height:120px; overflow-y:auto; border-left:4px solid #26D0CE;">
                    <div style="font-size:11px; color:#26D0CE; margin-bottom:8px; font-weight:bold;">📜 二次提炼档案留存：</div>
                    <div style="font-size:13px; color:rgba(255,255,255,0.8); line-height:1.6;">${epicMemory}</div>
                </div>
                <button class="gl-primary-btn" id="btnBackToLobbyEndingTS" style="width:100%; font-size:18px; padding:15px; background:linear-gradient(90deg, #1A2980, #26D0CE); box-shadow:0 0 20px rgba(38,208,206,0.5); color:#fff; border:none;">清除恐惧返回明亮大厅</button>
            </div>
        `;
        document.getElementById('btnBackToLobbyEndingTS').onclick = () => this.openLobby();
    }


    addTSStoryLog(htmlContent) {
        const logBox = document.getElementById('tsStoryLog');
        if (!logBox) return;
        const fg = document.createElement('div');
        fg.innerHTML = htmlContent;
        while (fg.firstChild) { logBox.appendChild(fg.firstChild); }
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 100);
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 400);
    }
    /* ==================================================================
     * ⏳ 未来 (Future) 跨世界线羁绊对话核心引擎 - 温情宿命版
     * ================================================================== */

    async showFutureSetup() {
        let friends = [];
        try { if (window.getLatestQQData) { friends = (await window.getLatestQQData()).friends || []; } } catch (e) {}

        // UI 渲染 - 第一步：选人
        let friendOptions = friends.map(f => `
            <label style="display:flex; align-items:center; gap:12px; margin-bottom:12px; padding:10px; background:rgba(0, 242, 254, 0.05); border:1px solid rgba(0, 242, 254, 0.3); border-radius:10px; cursor:pointer; transition:all 0.3s;">
                <input type="checkbox" class="ft-friend-check" value="${f.id}" data-name="${f.name}" data-realname="${f.realName || f.name}" data-persona="${f.persona}" data-avatar="${f.avatar || ''}" style="accent-color:#00f2fe;transform:scale(1.3);">
                <span style="font-weight:bold; letter-spacing:1px; color:#e0f7fa; text-shadow:0 0 5px rgba(0,242,254,0.3);">${f.name}</span>
            </label>
        `).join('');

        if (friends.length === 0) friendOptions = `<div style="color:rgba(255,255,255,0.5);">时空锚点未能搜索到任何羁绊...</div>`;

        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(0,20,30,0.8); border-bottom:1px solid #00f2fe;">
                <button class="gl-close-btn" id="ftBackBtn"><i class="fas fa-chevron-left" style="color:#00f2fe;"></i></button>
                <div class="gl-title" style="color:#e0f7fa; font-weight:bold; letter-spacing:2px; text-shadow:0 0 8px #00f2fe;">时光信箱 · 锚定目标</div>
            </div>
            <div class="gl-setup" style="background:linear-gradient(180deg, #020b14, #081a2b); padding-bottom:calc(100px + env(safe-area-inset-bottom, 20px));">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#00f2fe; border-bottom:1px solid #00f2fe; text-shadow:0 0 5px rgba(0,242,254,0.5);">1. 选定位面通讯对象 (支持群体接入)</div>
                    <div style="font-size:12px; color:rgba(0,242,254,0.6); margin-bottom:10px;">选中的角色将以“未来的他们”的身份与您同坐回忆旧日的时光。</div>
                    <div style="padding:10px 5px; max-height:350px; overflow-y:auto;">
                        ${friendOptions}
                    </div>
                </div>
            </div>
            <div class="ww-actions" style="background:#020b14; border-top:1px solid #00f2fe;">
                <button class="gl-primary-btn" id="btnNextToFTWorld" style="background:linear-gradient(90deg, #4facfe, #00f2fe); height:55px; font-size:16px; box-shadow:0 5px 20px rgba(0,242,254,0.4); color:#000; font-weight:900; letter-spacing:1px;">锁定灵魂迹印 · 跃迁至场景设置 ➡️</button>
            </div>
        `;

        document.getElementById('ftBackBtn').onclick = () => this.openLobby();
        document.getElementById('btnNextToFTWorld').onclick = () => {
            const checkedFriends = Array.from(document.querySelectorAll('.ft-friend-check:checked')).map(cb => ({
                id: cb.value, name: cb.dataset.name, realName: cb.dataset.realname, persona: cb.dataset.persona, avatar: cb.dataset.avatar
            }));
            if(checkedFriends.length === 0) return alert('老板去向未来怎能孤身一人请至少带上一位同伴作为锚点！');

            this.futureConfig = { players: checkedFriends };
            this.showFutureWorldSetup();
        };
    }

    async showFutureWorldSetup() {
        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(0,20,30,0.8); border-bottom:1px solid #00f2fe;">
                <button class="gl-close-btn" id="ftBackToSetupBtn"><i class="fas fa-chevron-left" style="color:#00f2fe;"></i></button>
                <div class="gl-title" style="color:#e0f7fa; font-weight:bold; letter-spacing:2px; text-shadow:0 0 8px #00f2fe;">构建未来的相聚之景</div>
            </div>
            <div class="gl-setup" style="background:linear-gradient(180deg, #020b14, #081a2b); padding-bottom:calc(120px + env(safe-area-inset-bottom, 20px)); overflow-y:auto;">

                <div class="gl-setup-section" style="background:rgba(0,242,254,0.03); padding:15px; border-radius:10px; border-left:3px solid #00f2fe;">
                    <div style="font-size:12px; color:#4facfe; font-weight:bold; margin-bottom:10px;">💡 AI 未来场景构建器</div>
                    <textarea id="aiFTWorldPrompt" style="width:100%;height:50px;background:rgba(0,0,0,0.5);color:#00f2fe;border:1px solid rgba(0,242,254,0.3);border-radius:8px;padding:10px;resize:none;font-size:12px;outline:none;" placeholder="描述未来场景：比如我们一起坐在阳台看星星或者在静谧的咖啡馆里..."></textarea>
                    <button class="gl-primary-btn" id="btnAIGenWorld" style="width:100%; margin-top:8px; background:linear-gradient(90deg, #4facfe, #00f2fe); border:none; padding:10px; font-size:12px; font-weight:bold; color:#000;">🌌 让 AI 自动描绘未来的相处场景</button>
                    <div id="ftLoadingHint" style="display:none; text-align:center; color:#00f2fe; margin-top:8px; font-size:11px;"><i class="fas fa-spinner fa-spin"></i> 正在铺垫未来的时空...</div>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#00f2fe; border-bottom:1px solid #00f2fe;">1. 设定未来环境与相聚现状</div>
                    <label style="font-size:11px; color:#80deea; display:block; margin-top:10px; margin-bottom:5px;">精准时间线跨度</label>
                    <input type="text" id="ftTimeline" style="width:100%; background:rgba(0,0,0,0.5); border:1px solid rgba(0,242,254,0.3); color:#fff; padding:10px; border-radius:8px; outline:none; font-size:13px;" placeholder="例如：五年后的一个冬夜">

                    <label style="font-size:11px; color:#80deea; display:block; margin-top:10px; margin-bottom:5px;">具体的相聚场景与环境氛围</label>
                    <textarea id="ftWorldBg" style="width:100%; height:60px; background:rgba(0,0,0,0.5); color:#fff; border:1px solid rgba(0,242,254,0.3); border-radius:8px; padding:10px; resize:none; font-size:13px; outline:none;" placeholder="场景设定：我们目前身处何地？周围的环境和氛围是怎样的？"></textarea>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#00f2fe; border-bottom:1px solid #00f2fe; margin-bottom:15px;">2. 透视记忆档案权限</div>
                    <label style="display:flex; align-items:flex-start; gap:12px; background:rgba(0,0,0,0.3); padding:15px; border-radius:10px; border:1px dashed #4facfe; cursor:pointer;">
                        <input type="checkbox" id="ftShareMemory" checked style="accent-color:#00f2fe; transform:scale(1.3); margin-top:2px;">
                        <div>
                            <div style="font-size:14px; font-weight:bold; color:#fff;">向未来的Ta输送现实的潜意识印记</div>
                            <div style="font-size:11px; color:rgba(0,242,254,0.6); margin-top:5px; line-height:1.4;">开启后未来的角色将能真实回忆起在现实时间线里你们发生的点滴和好感积累。</div>
                        </div>
                    </label>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#00f2fe; border-bottom:1px solid #00f2fe;">3. 神经网传译人称与篇幅设定</div>
                    <select class="ld-select" id="ftUserPOV" style="padding:10px; font-size:13px; background:rgba(0,20,30,0.8); border-color:rgba(0,242,254,0.3); color:#fff; margin-bottom:8px;">
                        <option value="第一人称">您的自称：第一人称 (我...)</option>
                        <option value="第二人称">您的自称：第二人称 (你...)</option>
                        <option value="第三人称">您的自称：第三人称 (他/她...)</option>
                    </select>
                    <select class="ld-select" id="ftRolePOV" style="padding:10px; font-size:13px; background:rgba(0,20,30,0.8); border-color:rgba(0,242,254,0.3); color:#fff; margin-bottom:8px;">
                        <option value="第一人称">未来角色的自称：第一人称 (我...)</option>
                        <option value="第三人称" selected>未来角色的自称：第三人称 (他/她...)</option>
                    </select>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size:12px; color:rgba(255,255,255,0.7); white-space:nowrap;">输出字数约束：</span>
                        <input type="number" id="ftWordCount" min="30" max="2000" value="150" placeholder="默认 150字" style="flex:1; padding:8px; background:rgba(0,20,30,0.8); border:1px solid rgba(0,242,254,0.3); color:#fff; border-radius:8px; outline:none; font-size:13px;">
                        <span style="font-size:12px; color:#00f2fe;">字</span>
                    </div>
                </div>
            </div>
            <div class="ww-actions" style="background:#020b14; border-top:1px solid #00f2fe;">
                <button class="gl-primary-btn" id="btnNextToFTScripts" style="background:linear-gradient(90deg, #4facfe, #00f2fe); height:55px; font-size:16px; box-shadow:0 0 20px rgba(0,242,254,0.6); color:#000; font-weight:900; letter-spacing:2px;">下一步：拾取昔日回忆切片 ➡️</button>
            </div>
        `;

        document.getElementById('ftBackToSetupBtn').onclick = () => this.showFutureSetup();

        const btnAI = document.getElementById('btnAIGenWorld');
        if(btnAI) {
             btnAI.onclick = async () => {
                const pt = document.getElementById('aiFTWorldPrompt').value.trim();
                if(!pt) return window.Utils.showToast('需要给定一点场景演变的方向提示！');
                const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
                if (!apiConfig.chatApiKey) return window.Utils.showToast('未能发现可用的API Key。');

                btnAI.disabled = true;
                document.getElementById('ftLoadingHint').style.display = 'block';

                const prompt = `您是一个细腻的场景描绘大师。要求基于灵感：【${pt}】生成未来的情境设定。
请输出纯JSON包含字段：
{"timeline": "精准的时间点（如:三年后的午后）", "background": "未来的具体场景与你们相处时的氛围（80字内）"}不要Markdown！`;

                try {
                    const res = await window.API.callAI([{role:'user', content: prompt}], apiConfig);
                    const obj = JSON.parse(res.replace(/```json/g,'').replace(/```/g,'').trim());
                    if (obj.timeline) document.getElementById('ftTimeline').value = obj.timeline;
                    if (obj.background) document.getElementById('ftWorldBg').value = obj.background;
                    window.Utils.showToast('✅ 场景铺设完毕参数已载入。');
                } catch(e) {} finally {
                    btnAI.disabled = false; document.getElementById('ftLoadingHint').style.display = 'none';
                }
            };
        }

        document.getElementById('btnNextToFTScripts').onclick = () => {
            const tl = document.getElementById('ftTimeline').value.trim();
            const bg = document.getElementById('ftWorldBg').value.trim();
            if (!tl || !bg) return alert('相距的时间点与场景均不可留空老板！');

            let parsedWC = parseInt(document.getElementById('ftWordCount').value.trim());

            this.futureConfig.timeline = tl;
            this.futureConfig.background = bg;
            this.futureConfig.shareMemory = document.getElementById('ftShareMemory').checked;
            this.futureConfig.userPOV = document.getElementById('ftUserPOV').value;
            this.futureConfig.rolePOV = document.getElementById('ftRolePOV').value;
            this.futureConfig.wordCount = (!isNaN(parsedWC) && parsedWC >= 30) ? parsedWC : 150;

            this.showFutureScriptSetup();
        };
    }

    async showFutureScriptSetup() {
        let savedCapsules = JSON.parse(localStorage.getItem('FutureSavedCapsules') || '[]');
        if (savedCapsules.length === 0) {
            const defLogs = [
                "我还记得那是2023年的秋天我们一起走在回家的路上说好要一直陪伴彼此。",
                "那天你在聊天里给我发了一张照片笑得很开心，当时的我们在想什么呢？",
                "我记得你当时问我如果五年、十年过去我们会不会还是当初的模样？"
            ];
            savedCapsules = [{ id: 'caps_def_1', name: '旧日回忆切片 (系统预留)', desc: '测试系统预置的温情残影', logs: defLogs }];
            localStorage.setItem('FutureSavedCapsules', JSON.stringify(savedCapsules));
        }

        let capsHTML = savedCapsules.map((c, idx) => `
            <div style="display:flex; gap:10px; align-items:center; margin-bottom:12px;">
                <div class="ft-caps-item ${idx===0?'active':''}" data-id="${c.id}" style="flex:1; padding:15px; border-radius:12px; border:1px solid ${idx===0?'#00f2fe':'rgba(255,255,255,0.1)'}; background:linear-gradient(135deg, rgba(255,255,255,0.05), rgba(0,0,0,0.3)); cursor:pointer; ${idx===0?'box-shadow:0 0 10px rgba(0,242,254,0.3);':''}">
                    <h4 style="margin:0 0 5px 0; color:#4facfe; font-size:15px;">${c.name} <span style="font-size:10px; color:#fff; background:rgba(255,255,255,0.2); padding:2px 6px; border-radius:10px;">${c.logs.length}段残影</span></h4>
                    <p style="margin:0; font-size:12px; color:rgba(255,255,255,0.6);">${c.desc}</p>
                </div>
                <button class="ft-edit-caps-btn" data-id="${c.id}" style="background:rgba(0,242,254,0.1); border:1px solid rgba(0,242,254,0.3); color:#00f2fe; border-radius:12px; padding:15px; cursor:pointer; height:100%; transition:all 0.2s;"><i class="fas fa-cog"></i></button>
            </div>
        `).join('');

        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(0,20,30,0.8); border-bottom:1px solid #00f2fe;">
                <button class="gl-close-btn" id="ftBackToWorldBtn"><i class="fas fa-chevron-left" style="color:#00f2fe;"></i></button>
                <div class="gl-title" style="color:#e0f7fa; font-weight:bold; letter-spacing:2px;">拾取现实通讯记录档案</div>
            </div>
            <div class="gl-setup" style="background:linear-gradient(180deg, #020b14, #081a2b); padding-bottom:calc(120px + env(safe-area-inset-bottom, 20px)); overflow-y:auto;">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#00f2fe; border-bottom:1px solid #00f2fe;">1. 挑选向未来发送的“旧日回忆”档案库</div>
                    <div style="font-size:12px; color:rgba(0,242,254,0.6); margin-bottom:10px;">进入游戏后系统会依次把档案库里记载的现实聊天记录展示给未来的角色与他们一起感慨当时的面貌。</div>
                    <div id="ftCapsListContainer" style="padding-top:10px; max-height:220px; overflow-y:auto;">
                        ${capsHTML}
                    </div>
                </div>

                <div class="gl-setup-section">
                    <button class="gl-primary-btn" id="btnCreateFTCapsule" style="width:100%; background:rgba(255,255,255,0.05); color:#00f2fe; border:1px dashed #00f2fe; font-size:14px; padding:12px; margin-bottom:15px;">
                        <i class="fas fa-plus"></i> 创建新的时光信封 (手动填入您发生过的点滴)
                    </button>
                </div>
            </div>
            <div class="ww-actions" style="background:#020b14; border-top:1px solid #00f2fe;">
                <button class="gl-primary-btn" id="btnStartFTGame" style="background:linear-gradient(90deg, #4facfe, #00f2fe); height:55px; font-size:18px; box-shadow:0 5px 20px rgba(0,242,254,0.6); color:#000; font-weight:900; letter-spacing:2px;">🌌 时光共鸣 · 开启未来的相会</button>
            </div>
        `;

        document.getElementById('ftBackToWorldBtn').onclick = () => this.showFutureWorldSetup();

        const capsEls = document.querySelectorAll('.ft-caps-item');
        capsEls.forEach(item => {
            item.onclick = () => {
                capsEls.forEach(b => {
                    b.classList.remove('active');
                    b.style.borderColor = 'rgba(255,255,255,0.1)';
                    b.style.boxShadow = 'none';
                });
                item.classList.add('active');
                item.style.borderColor = '#00f2fe';
                item.style.boxShadow = '0 0 10px rgba(0,242,254,0.3)';
                this.futureConfig.selectedCapsuleId = item.dataset.id;
            };
        });
        if(capsEls.length > 0) this.futureConfig.selectedCapsuleId = capsEls[0].dataset.id;

        document.querySelectorAll('.ft-edit-caps-btn').forEach(btn => {
            btn.onclick = () => {
                let sc = JSON.parse(localStorage.getItem('FutureSavedCapsules') || '[]');
                let target = sc.find(b => b.id === btn.dataset.id);
                if(target) this.editCustomFutureCapsule(target);
            };
        });

        document.getElementById('btnCreateFTCapsule').onclick = () => {
            this.editCustomFutureCapsule({ id: 'caps_my_' + Date.now(), name: '现实时间线专属回忆', desc: '我与他们确切发生过的故事', logs: [] });
        };

        // 开局启动判断
        document.getElementById('btnStartFTGame').onclick = () => {
            let sc = JSON.parse(localStorage.getItem('FutureSavedCapsules') || '[]');
            let targetCapsule = sc.find(b => b.id === this.futureConfig.selectedCapsuleId);
            if(!targetCapsule || targetCapsule.logs.length === 0) return alert('档案夹里不可为空哦老板请通过齿轮补充一点回忆！');

            this.futureConfig.logsBundle = targetCapsule.logs;
            this.startFutureGameEngine();
        };
    }

    editCustomFutureCapsule(capsData) {
        let logsHTML = capsData.logs.map((logStr, idx) => `
            <div style="background:rgba(255,255,255,0.05); padding:10px 15px; border-radius:10px; border-left:3px solid #00f2fe; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
                <div style="font-size:13px; color:#fff; flex:1; padding-right:15px; line-height:1.5;">${idx+1}. ${logStr}</div>
                <button class="ft-del-log-btn" data-idx="${idx}" style="background:none; border:none; color:rgba(0,242,254,0.8); font-size:18px; cursor:pointer;"><i class="fas fa-trash-alt"></i></button>
            </div>
        `).join('');

        if(capsData.logs.length === 0) {
            logsHTML = `<div style="color:rgba(255,255,255,0.4); text-align:center; padding:30px; font-size:12px;">信封空空如也请在上方写入过去发生的难忘点滴。</div>`;
        }

        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(0,20,30,0.8); border-bottom:1px solid #00f2fe;">
                <button class="gl-close-btn" id="ftCancelEditCapsBtn"><i class="fas fa-chevron-left" style="color:#00f2fe;"></i></button>
                <div class="gl-title" style="color:#00f2fe; font-weight:bold;">回忆拾取舱</div>
                <button class="gl-close-btn" id="ftSaveCapsBtn" style="font-size:14px; color:#00f2fe; font-weight:bold; background:rgba(0,242,254,0.2); padding:5px 12px; border-radius:15px; border:1px solid #00f2fe;">保存封存</button>
            </div>
            <div class="gl-setup" style="background:linear-gradient(180deg, #020b14, #081a2b); padding-bottom:calc(120px + env(safe-area-inset-bottom, 20px));">
                <div style="margin-bottom:15px;">
                    <input type="text" id="ftEditCapsName" value="${capsData.name}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(0,242,254,0.3); color:#00f2fe; padding:12px; border-radius:10px; font-weight:bold; font-size:16px; margin-bottom:10px; outline:none;" placeholder="档案库名称">
                    <input type="text" id="ftEditCapsDesc" value="${capsData.desc}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(0,242,254,0.3); color:rgba(255,255,255,0.7); padding:10px; border-radius:10px; font-size:13px; outline:none;" placeholder="胶囊简述">
                </div>

                <div style="border-top:1px dashed rgba(0,242,254,0.3); padding-top:15px; margin-bottom:15px;">
                    <textarea id="ftNewLogInput" style="width:100%; height:75px; background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(0,242,254,0.5); border-radius:10px; padding:12px; resize:none; font-size:14px; outline:none;" placeholder="粘贴现实聊天记录片段或者使用下方按钮直接从QQ拉取你们的美好过往..."></textarea>
                    <div style="display:flex; gap:10px; margin-top:12px;">
                        <button id="ftAddNewLogBtn" class="gl-primary-btn" style="flex:1; background:linear-gradient(90deg, #4facfe, #00f2fe); border:none; padding:12px; font-size:13px; font-weight:bold; color:#000;">➕ 亲手刻录</button>
                        <button id="ftImportQQRecordBtn" class="gl-primary-btn" style="flex:1; background:rgba(0,242,254,0.1); border:1px solid #00f2fe; padding:12px; font-size:13px; font-weight:bold; color:#00f2fe; box-shadow:none;"><i class="fas fa-history"></i> 获取QQ聊天记忆</button>
                    </div>
                </div>


                <div class="gl-setup-title" style="color:#00f2fe; margin-bottom:10px;">信封内含：<span style="color:#fff; font-weight:bold;">${capsData.logs.length}</span> 条切片</div>
                <div id="ftLogListContainer" style="padding-bottom:50px;">
                    ${logsHTML}
                </div>
            </div>
            <div style="position:fixed; bottom:0; padding:15px; padding-bottom:calc(15px + env(safe-area-inset-bottom, 20px)); width:100%; background:rgba(0,10,20,0.95); border-top:1px solid rgba(0,242,254,0.3); text-align:center;">
                <button class="gl-close-btn" id="ftDeleteWholeCapsuleBtn" style="color:#ff4b2b; font-size:14px; text-decoration:underline; font-weight:bold;"><i class="fas fa-trash"></i> 摧毁并删除此档案</button>
            </div>
        `;

        document.getElementById('ftCancelEditCapsBtn').onclick = () => this.showFutureScriptSetup();

        document.getElementById('ftSaveCapsBtn').onclick = () => {
            capsData.name = document.getElementById('ftEditCapsName').value || '未命名胶囊';
            capsData.desc = document.getElementById('ftEditCapsDesc').value || '';
            let sc = JSON.parse(localStorage.getItem('FutureSavedCapsules') || '[]');
            const existIdx = sc.findIndex(b => b.id === capsData.id);
            if(existIdx >= 0) sc[existIdx] = capsData;
            else sc.unshift(capsData);

            localStorage.setItem('FutureSavedCapsules', JSON.stringify(sc));
            this.futureConfig.selectedCapsuleId = capsData.id;
            window.Utils.showToast('✅ 记录同步成功');
            this.showFutureScriptSetup();
        };

        const inptLog = document.getElementById('ftNewLogInput');
        document.getElementById('ftAddNewLogBtn').onclick = () => {
            const val = inptLog.value.trim();
            if(val) {
                capsData.logs.unshift(val);
                this.editCustomFutureCapsule(capsData);
            }
        };
        const importQQBtn = document.getElementById('ftImportQQRecordBtn');
        if (importQQBtn) {
            importQQBtn.onclick = () => {
                this.openQQChatSelectorForFuture(capsData);
            };
        }

        document.querySelectorAll('.ft-del-log-btn').forEach(btn => {
            btn.onclick = () => {
                const idx = parseInt(btn.dataset.idx);
                capsData.logs.splice(idx, 1);
                this.editCustomFutureCapsule(capsData);
            };
        });

        document.getElementById('ftDeleteWholeCapsuleBtn').onclick = () => {
            if(confirm('记忆如果抹除便无法还原确认吗老板？')){
                let sc = JSON.parse(localStorage.getItem('FutureSavedCapsules') || '[]');
                sc = sc.filter(b => b.id !== capsData.id);
                localStorage.setItem('FutureSavedCapsules', JSON.stringify(sc));
                this.futureConfig.selectedCapsuleId = 'caps_def_1';
                this.showFutureScriptSetup();
            }
        };
    }
    async openQQChatSelectorForFuture(capsData) {
        // 1. 深度潜入底层获取包含所有真实聊天历史的最新仓库
        const qqData = await window.getLatestQQData();
        const selectedIds = this.futureConfig.players.map(p => p.id);

        // 2. 提取出这群角色的最近 50 条包含文本的故事脉络
        let availableChats = [];
        selectedIds.forEach(fid => {
            const friend = qqData.friends?.find(f => f.id === fid);
            const msgs = qqData.messages?.[fid] || [];

            // 防御式提取忽略花里胡哨的代码卡片只要真情实感的对话
            const textMsgs = msgs.filter(m => m.type === 'text' && m.status !== 'deleted');

            if (textMsgs.length > 0) {
                availableChats.push({
                    friendId: fid,
                    friendName: friend ? friend.name : '未知对象',
                    // 取最近 60 条按照时间线正序排
                    messages: textMsgs.slice(-60)
                });
            }
        });

        if (availableChats.length === 0) {
            return window.Utils?.showToast('在这个维度似乎找不到你们的纯文本对话记录...');
        }

        // 3. 构建全息提取界面
        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(0,20,30,0.9); border-bottom:1px solid #00f2fe; z-index:100; position:sticky; top:0;">
                <button class="gl-close-btn" id="ftCloseQQSelectorBtn"><i class="fas fa-chevron-left" style="color:#00f2fe;"></i></button>
                <div class="gl-title" style="color:#e0f7fa; font-weight:bold; letter-spacing:2px; font-size:16px;">选择过往岁月中的足迹</div>
                <button class="gl-close-btn" id="ftConfirmQQSelectorBtn" style="font-size:14px; color:#00f2fe; font-weight:bold; padding:5px 12px; background:rgba(0,242,254,0.1); border-radius:15px; border:1px solid #00f2fe;">聚合提取</button>
            </div>
            <div class="gl-setup" id="qqSelectorScrollArea" style="background:linear-gradient(180deg, #020b14, #081a2b); padding-bottom:calc(120px + env(safe-area-inset-bottom, 20px)); overflow-y:auto; flex:1;">
                <div style="padding:15px; font-size:12px; color:rgba(0,242,254,0.6); text-align:center; margin-bottom:10px;">
                    <i class="fas fa-info-circle"></i> 勾选你想保留的碎片系统会将其聚合成一段连贯的往日回忆
                </div>
                <div id="qqChatListContainer" style="padding:0 15px;"></div>
            </div>
        `;

        // 返回编辑主面板
        document.getElementById('ftCloseQQSelectorBtn').onclick = () => {
            this.editCustomFutureCapsule(capsData);
        };

        // 4. 将提取出的记忆长廊渲染上屏
        const container = document.getElementById('qqChatListContainer');
        let html = '';
        availableChats.forEach(group => {
            html += `<div style="margin-bottom:25px;">
                <div style="color:#00f2fe; font-weight:bold; font-size:13px; margin-bottom:12px; border-bottom:1px dashed rgba(0,242,254,0.3); padding-bottom:5px;">
                    <i class="fas fa-comment-dots"></i> 你与 ${group.friendName} 的记忆
                </div>
            `;
            group.messages.forEach(m => {
                const timeStr = new Date(m.timestamp).toLocaleString('zh-CN', {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'});
                const textContent = `${m.senderName}: ${m.content}`;
                const isUser = m.senderId === 'user';

                // 巧妙利用不同底色分别用户的发言和AI的发言
                html += `
                    <label style="display:flex; align-items:flex-start; gap:12px; margin-bottom:10px; background:rgba(255,255,255,0.03); padding:12px; border-radius:12px; cursor:pointer; border:1px solid ${isUser?'rgba(0,242,254,0.2)':'rgba(255,255,255,0.1)'}; transition:all 0.2s; border-left:3px solid ${isUser?'#4facfe':'#666'};"
                           onchange="this.style.background=this.querySelector('input').checked?'rgba(0,242,254,0.15)':'rgba(255,255,255,0.03)'; this.style.borderColor=this.querySelector('input').checked?'#00f2fe':'transparent';">
                        <input type="checkbox" class="qq-msg-check" value="${encodeURIComponent(textContent)}" style="margin-top:2px; accent-color:#00f2fe; transform:scale(1.2);">
                        <div style="flex:1;">
                            <div style="font-size:11px; color:#aaa; margin-bottom:6px;">${timeStr}</div>
                            <div style="font-size:14px; color:#fff; line-height:1.5;">${m.content}</div>
                        </div>
                    </label>
                `;
            });
            html += `</div>`;
        });
        container.innerHTML = html;

        // 自动滚动到底部最新发生的总是离现在最近的感触
        setTimeout(() => {
            const scrollArea = document.getElementById('qqSelectorScrollArea');
            if (scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;
        }, 50);

        // 5. 组装与聚合按钮
        document.getElementById('ftConfirmQQSelectorBtn').onclick = () => {
            const checkedBoxes = Array.from(document.querySelectorAll('.qq-msg-check:checked'));
            if (checkedBoxes.length === 0) {
                return window.Utils?.showToast('时光机不能是装满空气的哦~请至少选择一条记录');
            }

            // 巧妙地将用户选出的各种单句合并成一段“完整剧情事件”
            const dialogueBlock = checkedBoxes.map(cb => decodeURIComponent(cb.value)).join(' \\n ');

            // 存入这颗胶囊里 (最上方作为最新追加的内容)
            capsData.logs.unshift(dialogueBlock);

            // 功成身退载入刚刚的弹框内
            this.editCustomFutureCapsule(capsData);
            window.Utils?.showToast(`✅ 这段长达 ${checkedBoxes.length} 句的回忆已完美封装！`);
        };
    }

    async startFutureGameEngine() {
        let userName = '我';
        try { if(window.getLatestQQData) userName = (await window.getLatestQQData()).user?.name || '我'; } catch(e){}

        let runtimeLogs = [...this.futureConfig.logsBundle];

        this.ftState = {
            players: [ { isMe: true, id: 'user', name: userName, realName: userName, persona: '来自旧日过去的通讯者' } ],
            logsToEvaluate: runtimeLogs,
            currentLogIndex: 0,
            roundCounter: 1,
            maxRounds: 10,
            roundSummaries: [],
            currentEventContext: [],
            historicalMemoryPayload: ''
        };

        const asyncPlayers = this.futureConfig.players.map(async p => {
            let finalAva = '👤';
            if (p.avatar && p.avatar.startsWith('img_')) {
                try { const u = await window.db.getImage(p.avatar); finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${u}') center/cover; opacity:0.9; box-shadow:0 0 5px rgba(0,242,254,0.4);"></div>`; } catch(e) {}
            } else if (p.avatar && p.avatar.startsWith('http')) {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${p.avatar}') center/cover; opacity:0.9; box-shadow:0 0 5px rgba(0,242,254,0.4);"></div>`;
            } else {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:linear-gradient(135deg,#0052D4,#00f2fe);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;">${p.name.charAt(0)}</div>`;
            }

            let memExtraction = '';
            if (this.futureConfig.shareMemory && window.QQApp && window.QQApp.store) {
                 const realFriend = window.QQApp.store.get().friends.find(x => x.id === p.id);
                 if (realFriend) {
                     const summaryStr = realFriend.memory?.summary || '记忆温润如故。';
                     const favorability = realFriend.favorability?.score || 50;
                     memExtraction = `【羁绊深层档案】：[过往好感度:${favorability}/100]。在过去你们经历了这些：${summaryStr}。当被问及往昔时应当表现出情感沉淀后的怀念、感慨或极佳的温情。`;
                 }
            }

            return { isMe: false, id: p.id, name: p.name, realName: p.realName || p.name, persona: p.persona || '来自未来的陪伴者', avatarHtml: finalAva, extMemory: memExtraction };
        });

        const npcs = await Promise.all(asyncPlayers);
        this.ftState.players.push(...npcs);

        if (this.futureConfig.shareMemory) {
            this.ftState.historicalMemoryPayload = npcs.map(n => n.extMemory).join('\n\n');
        }

        this.renderFutureUI();
        this.startNextFutureTopic();
    }

    renderFutureUI() {
        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(0,10,20,0.9); border-bottom:1px solid #00f2fe;">
                <button class="gl-close-btn" id="ftQuitGameBtn"><i class="fas fa-sign-out-alt" style="color:#00f2fe;"></i></button>
                <div class="gl-title" style="color:#00f2fe; text-shadow: 0 0 5px #00f2fe;">时空通讯录</div>
                <button id="ftEarlyFinishBtn" style="font-size:11px; color:#fff; background:linear-gradient(90deg,#0052D4,#4364F7); padding:5px 12px; border-radius:15px; font-weight:bold; border:none; cursor:pointer; box-shadow:0 2px 8px rgba(0,242,254,0.5);">🏁 终结探讨</button>
            </div>

            <div style="flex:1; display:flex; flex-direction:column; overflow:hidden; background:linear-gradient(180deg, #01060e, #021226);">

                <div style="flex-shrink:0; padding:15px; background:rgba(0,242,254,0.05); border-bottom:1px solid rgba(0,242,254,0.3); z-index:5; display:flex; flex-direction:column; align-items:center; gap:8px;">
                    <div style="font-size:12px; font-weight:bold; color:#00f2fe; background:rgba(0,242,254,0.1); padding:4px 15px; border-radius:20px;" id="ftTopicProgress"></div>
                    <div style="font-size:10px; color:#4facfe; text-align:center;">时空节点印记：${this.futureConfig.timeline}</div>
                    <div id="ftTopicDisplay" style="font-size:13px; color:#fff; text-align:center; background:rgba(0,0,0,0.5); padding:10px; border-radius:10px; border:1px dashed #4facfe; width:95%;">
                        (静谧载入中...)
                    </div>
                </div>

                <div class="ww-chat-box" id="ftStoryLog" style="flex: 1 1 0%; min-height: 0; display: block; border-radius: 0; padding: 15px; padding-bottom: calc(240px + env(safe-area-inset-bottom, 20px)); background: transparent; scroll-behavior: smooth; overflow-y: auto; -webkit-overflow-scrolling: touch;">
                </div>
            </div>

            <div class="ww-actions" id="ftActionPanel" style="flex-direction:column; justify-content:center; align-items:center; background:rgba(0,10,20,0.95); box-shadow:0 -10px 30px rgba(0,242,254,0.3); padding:15px; padding-bottom:calc(15px + env(safe-area-inset-bottom, 20px)); gap:10px; border-top:1px solid rgba(0,242,254,0.5);">
                <div style="display:flex; justify-content:space-between; width:100%;">
                    <div id="ftRoundsText" style="color:#00f2fe; font-size:11px; font-weight:bold;">此刻温存探讨剩余轮次: 10 轮</div>
                </div>
                <textarea id="ftUserInput" style="width:100%; height:75px; background:rgba(0,242,254,0.05); color:#fff; border:1px solid #00f2fe; border-radius:12px; padding:12px; resize:none; font-family:'PingFang SC'; font-size:14px; outline:none;" placeholder="作为过去/现在的您去回复他们感慨万千的回应..."></textarea>
                <div style="display:flex; gap:10px; width:100%;">
                    <button class="gl-primary-btn" id="btnSubmitFTMsg" style="flex:2; background:linear-gradient(90deg, #4facfe, #00f2fe); color:#000; font-weight:900; font-size:15px; border:none; padding:12px; border-radius:12px; box-shadow:0 0 15px rgba(0,242,254,0.4);">📡 落入时光网</button>
                    <button class="gl-primary-btn" id="btnFTNextTopic" style="flex:1.2; background:rgba(255,255,255,0.1); color:#4facfe; border:1px solid #00f2fe; font-weight:bold; font-size:14px; padding:12px; border-radius:12px;">⏭️ 下一缕回忆</button>
                </div>
            </div>
        `;

        document.getElementById('ftQuitGameBtn').onclick = () => { if(confirm('要在此刻告别这段温馨的谈话吗？')) this.openLobby(); };
        document.getElementById('ftEarlyFinishBtn').onclick = () => this.finishFutureGame();

        document.getElementById('btnSubmitFTMsg').onclick = () => {
            const v = document.getElementById('ftUserInput').value.trim();
            if(!v) return alert('在时光里留下一句足迹再发送吧！');
            document.getElementById('ftUserInput').value = '';

            this.addFTStoryLog(`
                <div style="display:flex; justify-content:flex-end; margin:15px 0;">
                    <div style="background:linear-gradient(135deg, #0052D4, #4364F7); padding:10px 15px; border-radius:15px 4px 15px 15px; max-width:85%; color:#fff; font-weight:500; font-size:14px; box-shadow:0 3px 15px rgba(0,242,254,0.3);">
                        <div style="font-size:9px; color:rgba(255,255,255,0.7); margin-bottom:3px;">[您的回复传递]</div>
                        ${v}
                    </div>
                </div>
            `);
            this.executeFutureTopicReaction(v, false);
        };

        document.getElementById('btnFTNextTopic').onclick = () => {
            this.addFTStoryLog(`<div style="text-align:center; color:#4facfe; margin:15px 0; font-size:12px; border-bottom:1px dashed #00f2fe; padding-bottom:10px;">◆ 此段时光已被封存转入下个记忆长廊 ◆</div>`);
            this.ftState.currentLogIndex++;
            setTimeout(() => this.startNextFutureTopic(), 600);
        };
    }

    async startNextFutureTopic() {
        if(this.ftState.currentLogIndex >= this.ftState.logsToEvaluate.length) {
            return this.finishFutureGame();
        }

        this.ftState.roundCounter = 1;
        this.ftState.currentEventContext = [];
        const currentLog = this.ftState.logsToEvaluate[this.ftState.currentLogIndex];

        document.getElementById('ftTopicProgress').innerText = `🔗 进度：倾听第 ${this.ftState.currentLogIndex + 1} / ${this.ftState.logsToEvaluate.length} 块过往岁月`;
        document.getElementById('ftTopicDisplay').innerText = `【当下的旧日足迹】：${currentLog}`;
        document.getElementById('ftRoundsText').innerText = `此刻探讨剩余机会: 10 轮`;

        this.addFTStoryLog(`
            <div style="background:rgba(0,242,254,0.05); padding:15px; border-radius:15px; border:1px dashed #00f2fe; text-align:center; margin:20px 0; box-shadow: 0 0 15px rgba(0,242,254,0.2);">
                <div style="color:#00f2fe; font-size:12px; font-weight:bold; letter-spacing:4px; margin-bottom:10px; animation: pulse 2s infinite;">🌐 往日影像开始在未来的视界中流转 🌐</div>
                <div style="color:#fff; font-size:14px; line-height:1.6;">“${currentLog}”</div>
            </div>
        `);

        this.executeFutureTopicReaction(currentLog, true);
    }

    async executeFutureTopicReaction(currentInput, isInitialEvaluation = false) {
        if(this.ftState.roundCounter > this.ftState.maxRounds) {
             this.addFTStoryLog(`<div style="color:#00f2fe; text-align:center; font-weight:bold; font-size:14px; margin:20px 0;">时间沙漏平息系统自动切入下一个记忆端点...</div>`);
             this.ftState.currentLogIndex++;
             setTimeout(() => this.startNextFutureTopic(), 2000);
             return;
        }

        const btnSend = document.getElementById('btnSubmitFTMsg');
        const btnNext = document.getElementById('btnFTNextTopic');
        btnSend.disabled = true; btnNext.disabled = true;
        btnSend.innerHTML = '<i class="fas fa-satellite-dish fa-spin"></i> 回音编织中...';

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            this.addFTStoryLog(`<div style="color:red;font-size:12px;">(API接口脱机失败)</div>`);
            btnSend.disabled = false; btnNext.disabled = false; btnSend.innerHTML = '📡 落入时光网'; return;
        }

// 🔴 强制人设权重 - 未来角色必须有岁月沉淀后的态度
const npcInfos = this.ftState.players
    .filter(p=>!p.isMe)
    .map(p => `【角色：${p.realName}】人设性格档案（必须体现岁月沉淀后的态度变化！）：【${p.persona || '温文尔雅但内心深沉'}】`)
    .join("\n");

        const myName = this.ftState.players[0].realName;

        let dynamicPrompt = '';
        if (isInitialEvaluation) {
            dynamicPrompt = `作为主脑系统您刚刚将这段过去的经历/聊天记录铺展在了未来的他们面前：“${currentInput}”。
请根据设定的未来相处环境（${this.futureConfig.background}），让未来的角色（NPC）回忆起这段过去时产生真挚、怀念、或者会心一笑的评价反应！体现出时间推移后心态的转变。`;
        } else {
            this.ftState.currentEventContext.push({role: 'user', content: currentInput});
            dynamicPrompt = `过去时间线的玩家（也就是 ${myName}）恰好在此刻回复了刚才的话语：“${currentInput}”。
请扮演未来的他们给予其温情的回应、有趣的调侃或者是充满岁月沉淀感的对话接力！`;
        }

        let contextBlock = this.ftState.currentEventContext.slice(-3).map(c=>`${c.role==='user'?'(来自过去的言定)':'(未来回应)'}: ${c.content}`).join('\n');

        let lenIns = '';
        if (this.futureConfig.wordCount >= 500) {
            lenIns = `【硬性巨幅描绘指令】：请写出极其动人的长篇情感铺陈！不得少于 ${this.futureConfig.wordCount} 字！细致描绘未来的场景氛围、柔和的光线、以及角色们回溯过去时的复杂心理涟漪和对谈！尽全篇铺好意境！`;
        } else {
            lenIns = `字数控制在 ${this.futureConfig.wordCount} 字左右保持剧情紧凑而意境深远。`;
        }

        const prompt = `您是负责推演未来情感走向的情境大师。
目前设定的未来时间点：${this.futureConfig.timeline}。设定境况：${this.futureConfig.background}。

与现实挂钩的随行者有：${npcInfos}。
${this.ftState.historicalMemoryPayload}

【目前高频推拉脉络】：
${contextBlock}

【执行推演指令区】：
${dynamicPrompt}

【叙事人称锁死与长短要求】：
提及当时用户的称呼需使用：【${this.futureConfig.userPOV}】。描绘未来的环境、NPC动作必须遵守：【${this.futureConfig.rolePOV}】。
${lenIns}
【情感维稳】：不允许毫无逻辑的谩骂。情绪表达需符合设定的相处境况哪怕是旧日埋怨也必须带有岁月沉淀后的温情或唏嘘的高级感！

【严格 JSON 输出封装（禁止 markdown 与代码块前缀）】：
{"plot": "温馨交流的正文与对话台词", "summary": "15字以内对他们如何看待这段回忆做出极简叙事总结"}`;

        try {
            const res = await window.API.callAI([{role:'system', content:'情感羁绊生成器'}, {role:'user', content:prompt}], apiConfig);
            const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').replace(/^\s*|\s*$/g,'');
            const dataObj = JSON.parse(cleanStr);
            const pText = dataObj.plot || res;
            const sText = dataObj.summary || '时间的信笺在传递...';

            this.ftState.currentEventContext.push({role: 'assistant', content: pText});
            if (sText) this.ftState.roundSummaries.push(`[记忆切片${this.ftState.currentLogIndex+1}的时空回声] ` + sText);

            this.addFTStoryLog(`
                <div style="background:rgba(0,0,0,0.5); border-left:3px solid #00f2fe; padding:15px; border-radius:4px 15px 15px 15px; margin:10px 0; font-size:14px; line-height:1.7; color:#e0f7fa; box-shadow:0 2px 10px rgba(0,0,0,0.5), inset 0 0 10px rgba(0,242,254,0.1);">
                    ${pText.replace(/\n/g,'<br>')}
                    <div style="text-align:right; font-size:10px; color:rgba(0,242,254,0.5); margin-top:10px; font-style:italic;">🧬 岁月信标存档：${sText}</div>
                </div>
            `);

            if(!isInitialEvaluation) this.ftState.roundCounter++;
            const remains = this.ftState.maxRounds - this.ftState.roundCounter + 1;
            document.getElementById('ftRoundsText').innerText = `此刻探讨剩余机会: ${remains} 轮`;

        } catch(e) {
            this.addFTStoryLog(`<div style="color:red;font-size:12px;">[时光杂音覆盖重发失败]</div>`);
        } finally {
            btnSend.disabled = false; btnNext.disabled = false; btnSend.innerHTML = '📡 落入时光网';
        }
    }

    async finishFutureGame() {
        const totalSum = this.ftState.roundSummaries.length;
        this.addFTStoryLog(`
            <div style="text-align:center; margin-top:30px; background:linear-gradient(135deg,rgba(0,242,254,0.1),rgba(0,20,30,0.9)); padding:30px 10px; border-radius:20px; border:1px solid #00f2fe; box-shadow:0 0 30px rgba(0,242,254,0.2);">
                <div style="font-size:40px; margin-bottom:10px; color:#00f2fe; animation:pulse 2s infinite;">🌌 ⏳</div>
                <h2 style="color:#00f2fe; margin:0 0 5px 0;">时间在这里圆满交汇</h2>
                <div style="font-size:12px; color:rgba(255,255,255,0.6); margin-top:10px;">所有的追寻与理解都在这场对话中得到了永恒的记忆锚定...</div>
            </div>
        `);

        document.getElementById('ftActionPanel').innerHTML = `
            <div style="color:#00f2fe; text-align:center; padding:20px;"><i class="fas fa-atom fa-spin"></i> 正在将 ${totalSum} 个断点碎片温柔重组成深空记忆...</div>
        `;

        let epicMemory = `我跨越了时间的界限在未来（${this.futureConfig.timeline}）那个熟悉的场景里和跨过漫长时间的你平和地讨论起了过去的点滴事件让人感到无比的温暖与唏嘘。`;

        if (window.QQApp && window.QQApp.store) {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (apiConfig.chatApiKey && totalSum > 0) {
                const combinedSlices = this.ftState.roundSummaries.map((s,i) => `${i+1}. ${s}`).join("\n");
                const prompt = `您正在执行跨越时光的情感总结任务。玩家方才透过时间线联络到了身在【${this.futureConfig.timeline}】时代的自己与同伴。
在这场关于未来的温馨对话里他们平和而深情地讨论了曾经发生的点滴并引发了感慨：
${combinedSlices}

【造梦要求】：
请将这些过往的只言片语提炼成一段200-400字的未来回忆录！

必须使用极具宿命感、充满温情或岁月感慨体会的第一人称口吻进行回忆（“多年后的那一天...”）。必须详细描述3-5个最触动人心的感情名场面和对话高光包含每个角色的名字。字数不少于200字！绝对不要含有 Markdown 格式纯输出正文字符。
`;

                try {
                     const res = await window.API.callAI([{role:'user',content:prompt}], apiConfig);
                     epicMemory = res.replace(/^["']|["']$/g, '').replace(/```/g,'').trim();
                } catch(e) {}
            }

            const aliveNpcs = this.ftState.players.filter(p => !p.isMe);
            window.QQApp.store.update((data) => {
                aliveNpcs.forEach(ff => {
                    const matched = data.friends.find(xx => xx.id === ff.id);
                    if(matched) {
                        const embedTag = `[岁月的回音：未见之相遇] ${epicMemory}`;

                        if (!matched.memory) matched.memory = {};
                        matched.memory.summary = (matched.memory.summary || '') + `\n• ${embedTag}`;
                    // 写入面具分区独立记忆
                    const _ftCurAccId = data.currentAccountId || 'acc_default';
                    if(!data.accountFriendData) data.accountFriendData = {};
                    if(!data.accountFriendData[_ftCurAccId]) data.accountFriendData[_ftCurAccId] = {};
                    if(!data.accountFriendData[_ftCurAccId][ff.id]) data.accountFriendData[_ftCurAccId][ff.id] = {};
                    const _ftAfd = data.accountFriendData[_ftCurAccId][ff.id];
                    if(!_ftAfd.memory) _ftAfd.memory = { summary: '' };
                    _ftAfd.memory.summary = (_ftAfd.memory.summary || '') + `\n• ${embedTag}`;

                    // 写入正式聊天记录
                    if (!data.messages[ff.id]) data.messages[ff.id] = [];
                    data.messages[ff.id].push({
                        id: Date.now() + Math.random(),
                        senderId: ff.id,
                        senderName: ff.realName || ff.name,
                        content: `🌌 [来自未来的回忆] ${epicMemory.substring(0, 150)}...`,
                        type: 'text',
                        timestamp: Date.now(),
                        status: 'normal'
                    });


                        if (matched.favorability) {
                            matched.favorability.score = Math.min(100, matched.favorability.score + 15);
                            if (!matched.favorability.history) matched.favorability.history = [];
                            matched.favorability.history.unshift({
                                id: Date.now(), timestamp: Date.now(), change: 15,
                                currentScore: matched.favorability.score, relation: matched.favorability.relation,
                                attitude: '对你产生跨越时空的深远羁绊', reason: '在时空回忆探讨里重新定义了所有的过往陪伴', type: 'auto'
                            });
                        }
                    }
                });
            });
            if(window.Utils) window.Utils.showToast('🌌 共鸣撰写完毕！这场未来与过去的温馨相会已刻入他们的心底。');
        }

        document.getElementById('ftActionPanel').innerHTML = `
            <div style="width:100%; display:flex; flex-direction:column; gap:12px; padding:5px;">
                <div style="background:rgba(0,242,254,0.05); border-radius:12px; padding:15px; max-height:150px; overflow-y:auto; border-left:4px solid #00f2fe;">
                    <div style="font-size:11px; color:#00f2fe; margin-bottom:8px; font-weight:bold;">🔗 被时间珍藏的定稿收拢：</div>
                    <div style="font-size:13px; color:rgba(255,255,255,0.9); line-height:1.6; letter-spacing:1px;">${epicMemory}</div>
                </div>
                <button class="gl-primary-btn" id="btnBackToLobbyEndingFT" style="width:100%; font-size:18px; padding:15px; background:linear-gradient(90deg, #4facfe, #00f2fe); box-shadow:0 0 20px rgba(0,242,254,0.3); color:#000; font-weight:900;">妥善收藏 · 退回往日大厅</button>
            </div>
        `;
        document.getElementById('btnBackToLobbyEndingFT').onclick = () => this.openLobby();
    }

    addFTStoryLog(htmlContent) {
        const logBox = document.getElementById('ftStoryLog');
        if (!logBox) return;
        const fg = document.createElement('div');
        fg.innerHTML = htmlContent;
        while (fg.firstChild) { logBox.appendChild(fg.firstChild); }
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 100);
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 400);
    }
    addFTStoryLog(htmlContent) {
        const logBox = document.getElementById('ftStoryLog');
        if (!logBox) return;
        const fg = document.createElement('div');
        fg.innerHTML = htmlContent;
        while (fg.firstChild) { logBox.appendChild(fg.firstChild); }
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 100);
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 400);
    }

    /* ==================================================================
     * 🎨 你画我猜 (Draw & Guess) 极高完成度核心引擎 - 灵魂文字版
     * ================================================================== */
    async showDrawGuessSetup() {
        let friends = [];
        try { if (window.getLatestQQData) { friends = (await window.getLatestQQData()).friends || []; } } catch (e) {}

        // 1V1 专属单选排版界面
        let friendOptions = friends.map(f => `
            <label style="display:flex; align-items:center; gap:12px; margin-bottom:12px; padding:10px; background:rgba(255, 241, 118, 0.05); border:1px solid rgba(255, 241, 118, 0.3); border-radius:10px; cursor:pointer; transition:all 0.2s;">
                <input type="radio" name="dg-friend-radio" class="dg-friend-check" value="${f.id}" data-name="${f.name}" data-realname="${f.realName || f.name}" data-persona="${f.persona}" data-avatar="${f.avatar || ''}" style="accent-color:#F57F17;transform:scale(1.3);">
                <span style="font-weight:bold; letter-spacing:1px; color:#FFF9C4;">${f.name}</span>
            </label>
        `).join('');

        if (friends.length === 0) friendOptions = `<div style="color:rgba(255,255,255,0.5);">系统未能寻觅到您的好友链记录...</div>`;

        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(20,20,10,0.8); border-bottom:1px solid #FFF176;">
                <button class="gl-close-btn" id="dgBackBtn"><i class="fas fa-chevron-left" style="color:#F57F17;"></i></button>
                <div class="gl-title" style="color:#FFF176; font-weight:bold; text-shadow:0 0 5px rgba(245,127,23,0.5);">🎨 你画我猜 (1v1 双向默契测试)</div>
            </div>
            <div class="gl-setup" style="background:linear-gradient(180deg, #1A1A0B, #2B2B15); padding-bottom:calc(100px + env(safe-area-inset-bottom, 20px));">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FFF176; border-bottom:1px solid #FFE082;">1. 挑选绝版灵魂画伴</div>
                    <div style="font-size:12px; color:rgba(255,255,255,0.6); margin-bottom:10px;">由于这是一场私密的双向测试系统只允许一位来宾入场。</div>
                    <div style="padding:10px 5px; max-height:300px; overflow-y:auto;">
                        ${friendOptions}
                    </div>
                </div>
            </div>
            <div class="ww-actions" style="background:#1A1A0B; border-top:1px solid #FFF176;">
                <button class="gl-primary-btn" id="btnNextToDGRule" style="background:linear-gradient(90deg, #FFF59D, #FFD54F); height:55px; font-size:16px; box-shadow:0 5px 15px rgba(255,213,79,0.4); color:#333; font-weight:bold;">锁定画作搭档 · 配置词库 ➡️</button>
            </div>
        `;

        document.getElementById('dgBackBtn').onclick = () => this.openLobby();
        document.getElementById('btnNextToDGRule').onclick = () => {
             const checked = document.querySelector('.dg-friend-check:checked');
             if(!checked) return alert('老板您还没有挑选作画的玩伴哦！');

             // 收束目标带入全局配置档
             this.dgConfig = {
                 player: { id: checked.value, name: checked.dataset.name, realName: checked.dataset.realname, persona: checked.dataset.persona, avatar: checked.dataset.avatar }
             };
             this.showDrawGuessWordBankSetup();
        };
    }

    async showDrawGuessWordBankSetup() {
        let savedBanks = JSON.parse(localStorage.getItem('DGSavedBanks') || '[]');
        if (savedBanks.length === 0) {
            const defWords = ["猫咪", "蒙娜丽莎", "吃醋", "程序员", "心碎", "摩天轮", "星空", "键盘", "暧昧", "香水"];
            savedBanks = [{ id: 'dg_def_1', name: '经典杂烩画板', desc: '基础词库包：包含物品与暧昧情绪词', words: defWords }];
            localStorage.setItem('DGSavedBanks', JSON.stringify(savedBanks));
        }

        let bankHTML = savedBanks.map((b, idx) => `
            <div style="display:flex; gap:10px; align-items:center; margin-bottom:12px;">
                <div class="dg-bank-item ${idx===0?'active':''}" data-id="${b.id}" style="flex:1; padding:15px; border-radius:12px; border:1px solid ${idx===0?'#FFF176':'rgba(255,255,255,0.1)'}; background:linear-gradient(135deg, rgba(255,255,255,0.05), rgba(0,0,0,0.3)); cursor:pointer; ${idx===0?'box-shadow:0 0 10px rgba(255,241,118,0.3);':''}">
                    <h4 style="margin:0 0 5px 0; color:#FFD54F; font-size:15px;">${b.name} <span style="font-size:10px; color:#333; background:#FFD54F; padding:2px 6px; border-radius:10px; font-weight:bold;">${b.words.length}词</span></h4>
                    <p style="margin:0; font-size:12px; color:rgba(255,255,255,0.6);">${b.desc}</p>
                </div>
                <button class="dg-edit-bank-btn" data-id="${b.id}" style="background:rgba(245,127,23,0.1); border:1px solid rgba(245,127,23,0.3); color:#FFF176; border-radius:12px; padding:15px; cursor:pointer; height:100%; transition:all 0.2s;"><i class="fas fa-cog"></i></button>
            </div>
        `).join('');

        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(20,20,10,0.8); border-bottom:1px solid #FFF176;">
                <button class="gl-close-btn" id="dgBackToSetupBtn"><i class="fas fa-chevron-left" style="color:#F57F17;"></i></button>
                <div class="gl-title" style="color:#FFF176; font-weight:bold;">挑选灵魂绘本题库</div>
            </div>
            <div class="gl-setup" style="background:linear-gradient(180deg, #1A1A0B, #2B2B15); padding-bottom:calc(100px + env(safe-area-inset-bottom, 20px));">
                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FFF176; border-bottom:1px solid #FFE082;">1. 选择现有的脑洞词库</div>
                    <div id="dgBankListContainer" style="padding-top:10px; max-height:220px; overflow-y:auto;">
                        ${bankHTML}
                    </div>
                </div>

                <div class="gl-setup-section">
                    <div class="gl-setup-title" style="color:#FFF176; border-bottom:1px solid #FFE082;">2. 打造专属高能题库 (AI/亲自动手)</div>
                    <textarea id="aiDGBankPrompt" style="width:100%;height:60px;background:rgba(0,0,0,0.3);color:#FFF176;border:1px solid rgba(245,127,23,0.5);border-radius:10px;padding:12px;resize:none;margin-bottom:10px;font-size:13px;" placeholder="例如要求AI：给我来十个抽象的地狱笑话或病娇相关的词语..."></textarea>

                    <div style="display:flex; gap:10px;">
                        <button class="gl-primary-btn" id="btnAIGenDGBank" style="flex:1; background:linear-gradient(90deg, #FFD54F, #FFB300); border:none; color:#111; font-weight:bold; font-size:13px;">
                            <i class="fas fa-magic"></i> AI 凭空捏造词库
                        </button>
                        <button class="gl-primary-btn" id="btnCustomDGBank" style="flex:1; background:rgba(255,255,255,0.05); color:#FFF176; border:1px dashed #FFF176; font-size:13px;">
                            <i class="fas fa-pen-nib"></i> 老板亲自配置词语
                        </button>
                    </div>
                    <div id="dgLoadingHint" style="display:none; text-align:center; color:#FFD54F; margin-top:10px; font-size:12px;">主脑发热生成字眼中...</div>
                </div>
            </div>
            <div class="ww-actions" style="background:#1A1A0B; border-top:1px solid #FFF176;">
                <button class="gl-primary-btn" id="btnStartDGGame" style="background:linear-gradient(90deg, #FFF59D, #FFD54F); height:55px; font-size:18px; box-shadow:0 0 15px rgba(255,213,79,0.5); color:#333; font-weight:bold;">🎨 抓起画笔对决 · 开始游戏</button>
            </div>
        `;

        document.getElementById('dgBackToSetupBtn').onclick = () => this.showDrawGuessSetup();

        const bItems = document.querySelectorAll('.dg-bank-item');
        bItems.forEach(item => {
            item.onclick = () => {
                bItems.forEach(b => {
                    b.classList.remove('active');
                    b.style.borderColor = 'rgba(255,255,255,0.1)';
                    b.style.boxShadow = 'none';
                });
                item.classList.add('active');
                item.style.borderColor = '#FFF176';
                item.style.boxShadow = '0 0 10px rgba(255,241,118,0.3)';
                this.dgConfig.selectedBankId = item.dataset.id;
            };
        });
        if(bItems.length > 0) this.dgConfig.selectedBankId = bItems[0].dataset.id;

        document.querySelectorAll('.dg-edit-bank-btn').forEach(btn => {
            btn.onclick = () => {
                let sBanks = JSON.parse(localStorage.getItem('DGSavedBanks') || '[]');
                let target = sBanks.find(b => b.id === btn.dataset.id);
                if(target) this.editCustomDrawGuessBank(target);
            };
        });

        document.getElementById('btnStartDGGame').onclick = () => {
            let sBanks = JSON.parse(localStorage.getItem('DGSavedBanks') || '[]');
            let targetBank = sBanks.find(b => b.id === this.dgConfig.selectedBankId);
            if(!targetBank || targetBank.words.length < 2) return alert('题库太少啦至少得有两个词才能开局哦！');

            this.dgConfig.fullWords = targetBank.words;
            this.startDrawGuessGameEngine();
        };

        const btnAI = document.getElementById('btnAIGenDGBank');
        btnAI.onclick = async () => {
            const pt = document.getElementById('aiDGBankPrompt').value.trim();
            if(!pt) return window.Utils.showToast('老板给点提示主题才能召唤灵感！');
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (!apiConfig.chatApiKey) return window.Utils.showToast('需要API配置才能使唤AI哦。');

            btnAI.disabled = true;
            document.getElementById('dgLoadingHint').style.display = 'block';

            const prompt = `你是你画我猜游戏出题大师。请根据用户主题：【${pt}】生成 10 个用于绘图猜测的词汇。
要求：可以直接画出来的物品、场景或者抽象极具画面感的情绪词。严格只返回类似于 ["苹果", "飞机", "背叛的眼泪"] 这样的纯 JSON 数组！不要包裹其它多余字符！`;

            try {
                const res = await window.API.callAI([{role:'user', content: prompt}], apiConfig);
                const a = JSON.parse(res.replace(/```json/g,'').replace(/```/g,'').trim());
                if (!Array.isArray(a)) throw '格式崩溃';
                let sb = JSON.parse(localStorage.getItem('DGSavedBanks') || '[]');
                sb.unshift({ id: 'dg_bank_' + Date.now(), name: '💡 AI 定制灵感组', desc: pt.substring(0,10)+'...', words: a });
                localStorage.setItem('DGSavedBanks', JSON.stringify(sb));
                this.showDrawGuessWordBankSetup();
            } catch(e) {
                window.Utils.showToast('AI生成异常出界请再试一次');
            } finally {
                btnAI.disabled = false;
                document.getElementById('dgLoadingHint').style.display = 'none';
            }
        };

        document.getElementById('btnCustomDGBank').onclick = () => {
            const newBank = {
                id: 'dg_my_' + Date.now(), name: '👑 老板的心血题本', desc: '绝对烧脑的地狱绘画指令', words: []
            };
            this.editCustomDrawGuessBank(newBank);
        };
    }

    editCustomDrawGuessBank(bankData) {
        let wListHTML = bankData.words.map((w, idx) => `
            <div style="background:rgba(255,255,255,0.05); padding:10px 15px; border-radius:10px; border-left:3px solid #FFF176; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 10px rgba(0,0,0,0.2);">
                <div style="font-size:14px; color:#fff; font-weight:bold;">${w}</div>
                <button class="dg-del-w-btn" data-idx="${idx}" style="background:none; border:none; color:rgba(245,127,23,0.8); font-size:18px; cursor:pointer;"><i class="fas fa-trash-alt"></i></button>
            </div>
        `).join('');

        if(bankData.words.length === 0) {
            wListHTML = `<div style="color:rgba(255,255,255,0.4); text-align:center; padding:30px; font-size:12px;">这里干净得连一滴墨水都没有请于上方输入词语。</div>`;
        }

        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(20,20,10,0.8); border-bottom:1px solid #FFF176;">
                <button class="gl-close-btn" id="dgCancelEditBankBtn"><i class="fas fa-chevron-left" style="color:#F57F17;"></i></button>
                <div class="gl-title" style="color:#FFF176; font-weight:bold;">调色盘词库编辑</div>
                <button class="gl-close-btn" id="dgSaveEditBankBtn" style="font-size:14px; color:#333; font-weight:bold; background:#FFF176; padding:5px 12px; border-radius:15px;">入库</button>
            </div>
            <div class="gl-setup" style="background:linear-gradient(180deg, #1A1A0B, #2B2B15); padding-bottom:calc(100px + env(safe-area-inset-bottom, 20px));">
                <div style="margin-bottom:15px;">
                    <input type="text" id="dgEditBankName" value="${bankData.name}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(245,127,23,0.4); color:#FFF176; padding:12px; border-radius:10px; font-weight:bold; font-size:16px; margin-bottom:10px; outline:none;" placeholder="题库名称">
                    <input type="text" id="dgEditBankDesc" value="${bankData.desc}" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(245,127,23,0.4); color:rgba(255,255,255,0.7); padding:10px; border-radius:10px; font-size:13px; outline:none;" placeholder="题库概述">
                </div>

                <div style="border-top:1px dashed rgba(245,127,23,0.4); padding-top:15px; margin-bottom:15px; display:flex; gap:10px;">
                    <input type="text" id="dgNewWordInput" style="flex:1; background:rgba(255,255,255,0.05); color:#fff; border:1px solid #FFF176; border-radius:10px; padding:12px; font-size:14px; outline:none;" placeholder="输入例如: 摩天轮">
                    <button id="dgAddNewWBtn" class="gl-primary-btn" style="background:linear-gradient(90deg, #FFF59D, #FFD54F); border:none; padding:12px 20px; font-size:14px; font-weight:bold; color:#111;">添加</button>
                </div>

                <div class="gl-setup-title" style="color:#FFF176; margin-bottom:15px;">当前收录画作主题：<span style="color:#fff; font-weight:bold;">${bankData.words.length}</span> 个</div>
                <div id="dgWordListContainer" style="padding-bottom:50px;">
                    ${wListHTML}
                </div>
            </div>

            <div style="position:fixed; bottom:0; padding:15px; width:100%; background:rgba(26,26,11,0.9); border-top:1px solid rgba(245,127,23,0.3); text-align:center;">
                <button class="gl-close-btn" id="dgDeleteWholeBankBtn" style="color:#ff4b2b; font-size:14px; text-decoration:underline; font-weight:bold;"><i class="fas fa-trash"></i> 洗去这盘颜料 (删除题库)</button>
            </div>
        `;

        document.getElementById('dgCancelEditBankBtn').onclick = () => this.showDrawGuessWordBankSetup();

        document.getElementById('dgSaveEditBankBtn').onclick = () => {
            bankData.name = document.getElementById('dgEditBankName').value || '未命名画库';
            bankData.desc = document.getElementById('dgEditBankDesc').value || '';
            let sBanks = JSON.parse(localStorage.getItem('DGSavedBanks') || '[]');
            const existIdx = sBanks.findIndex(b => b.id === bankData.id);
            if(existIdx >= 0) sBanks[existIdx] = bankData;
            else sBanks.unshift(bankData);

            localStorage.setItem('DGSavedBanks', JSON.stringify(sBanks));
            this.dgConfig.selectedBankId = bankData.id;
            window.Utils.showToast('✅ 更新完毕装弹成功！');
            this.showDrawGuessWordBankSetup();
        };

        const inptW = document.getElementById('dgNewWordInput');
        document.getElementById('dgAddNewWBtn').onclick = () => {
            const val = inptW.value.trim();
            if(val) {
                bankData.words.unshift(val);
                this.editCustomDrawGuessBank(bankData);
            }
        };

        document.querySelectorAll('.dg-del-w-btn').forEach(btn => {
            btn.onclick = () => {
                const idx = parseInt(btn.dataset.idx);
                bankData.words.splice(idx, 1);
                this.editCustomDrawGuessBank(bankData);
            };
        });

        document.getElementById('dgDeleteWholeBankBtn').onclick = () => {
            if(confirm('删除后就像被橡皮擦掉一样确定吗？')){
                let sBanks = JSON.parse(localStorage.getItem('DGSavedBanks') || '[]');
                sBanks = sBanks.filter(b => b.id !== bankData.id);
                localStorage.setItem('DGSavedBanks', JSON.stringify(sBanks));
                this.dgConfig.selectedBankId = 'dg_def_1'; // 防止悬空
                this.showDrawGuessWordBankSetup();
            }
        };
    }

    async startDrawGuessGameEngine() {
        let userName = '我';
        try { if(window.getLatestQQData) userName = (await window.getLatestQQData()).user?.name || '老板'; } catch(e){}

        // 打乱并最高抽取 6 个词作为这场游戏的最大回合数 (每人各出3题)
        let pool = [...this.dgConfig.fullWords].sort(() => 0.5 - Math.random());
        const maxRounds = Math.min(pool.length, 6);
        const gameWords = pool.slice(0, maxRounds);

        // 初始化玩家对象解决头像
        let npcFinalAva = '👤';
        const aiPlayer = this.dgConfig.player;
        if (aiPlayer.avatar && aiPlayer.avatar.startsWith('img_')) {
            try { const u = await window.db.getImage(aiPlayer.avatar); npcFinalAva = `<div style="width:35px;height:35px;border-radius:50%;background:url('${u}') center/cover;"></div>`; } catch(e) {}
        } else if (aiPlayer.avatar && aiPlayer.avatar.startsWith('http')) {
            npcFinalAva = `<div style="width:35px;height:35px;border-radius:50%;background:url('${aiPlayer.avatar}') center/cover;"></div>`;
        } else {
            npcFinalAva = `<div style="width:35px;height:35px;border-radius:50%;background:linear-gradient(135deg,#FFD54F,#FFB300);display:flex;align-items:center;justify-content:center;color:#111;font-weight:900;font-size:16px;">${aiPlayer.name.charAt(0)}</div>`;
        }

        let myAva = `<div style="width:35px;height:35px;border-radius:50%;background:linear-gradient(135deg,#2196F3,#00BCD4);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:18px;">👑</div>`;

        this.dgState = {
            myName: userName,
            myAvatar: myAva,
            npc: { ...aiPlayer, avatarHtml: npcFinalAva },
            words: gameWords,
            currentRound: 0,
            maxRounds: maxRounds,
            scoreUser: 0,
            scoreAI: 0,
            currentPhase: 'none', // 'user_draw' | 'ai_guess' | 'ai_draw' | 'user_guess'
            currentAnswer: '',
            roundSummaries: []
        };

        this.renderDrawGuessUI();
        this.startNextDGTurn();
    }

/* ========== 需要修改的代码：qq.js (你画我猜 底层) ========== */
// 📍 位置：将 GameLobbyApp 类中原版的 renderDrawGuessUI 方法、startNextDGTurn方法以及其下所有的逻辑方法（含 triggerAIDGReaction/handleDGPaintOrGuess 等）整体替换为下面的高能画板代码：

    renderDrawGuessUI() {
        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:rgba(20,20,10,0.9); border-bottom:1px solid #FFF176; z-index:100; position:relative;">
                <button class="gl-close-btn" id="dgQuitGameBtn"><i class="fas fa-sign-out-alt" style="color:#F57F17;"></i></button>
                <div class="gl-title" style="color:#FFF176; font-weight:bold; text-shadow:0 0 5px rgba(255,213,79,0.5);">🎨 你画我猜 (手绘实战版)</div>
                <button id="dgEarlyFinishBtn" style="font-size:11px; color:#111; background:#FFF176; padding:4px 10px; border-radius:15px; font-weight:bold; border:none; cursor:pointer;">🏁 结束画局</button>
            </div>

            <div style="flex:1; display:flex; flex-direction:column; overflow:hidden; background:linear-gradient(180deg, #111108, #1c1c0d);">
                <div style="flex-shrink:0; padding:10px 15px; background:rgba(255,241,118,0.05); border-bottom:1px solid rgba(255,241,118,0.2); z-index:5; display:flex; justify-content:space-between; align-items:center;">
                    <div style="font-size:12px; font-weight:bold; color:#FFD54F;" id="dgProgressText">正在分发画板...</div>
                    <div style="font-size:12px; color:#FFF9C4; background:rgba(0,0,0,0.5); padding:3px 10px; border-radius:10px; border:1px dashed #FFD54F;">
                        比分 👉 您: <span id="scUser" style="color:#4CAF50;">0</span> | 对方: <span id="scAI" style="color:#F44336;">0</span>
                    </div>
                </div>

                <div class="ww-chat-box" id="dgStoryLog" style="flex: 1 1 0%; min-height: 0; display: block; border-radius: 0; padding: 15px; padding-bottom: calc(230px + env(safe-area-inset-bottom, 20px)); background: transparent; scroll-behavior: smooth; overflow-y: auto; -webkit-overflow-scrolling: touch;">
                    <div class="ww-sys-msg" style="margin-bottom:15px; border-radius:8px; padding:10px; background:rgba(255,241,118,0.1); color:#FFF176; border:1px dashed #FFD54F;">🖍️ 灵魂画手模式准备就绪！请活动纤指尽情作画或见证AI的抽象大成！</div>
                </div>
            </div>

            <div class="ww-actions" id="dgActionPanel" style="flex-direction:column; justify-content:center; align-items:center; background:rgba(15,15,8,0.95); box-shadow:0 -10px 30px rgba(0,0,0,0.8); gap:10px; padding:15px; padding-bottom:calc(15px + env(safe-area-inset-bottom, 20px)); border-top:1px solid rgba(255,213,79,0.4);">

                <div id="dgHintArea" style="width:100%; text-align:center; color:#FFD54F; font-size:13px; font-weight:bold; margin-bottom:5px;"></div>


                <div id="dgCanvasContainer" style="display:none; width:100%; flex-direction:column; align-items:center; gap:8px;">
                     <canvas id="dgRealCanvas" style="width:100%; max-width:350px; height:180px; background:#fff; border-radius:10px; border:2px solid #FFD54F; touch-action:none; box-shadow:inset 0 0 10px rgba(0,0,0,0.2);"></canvas>
                     <div style="display:flex; width:100%; justify-content:space-between; align-items:center; max-width:350px;">
                         <div style="display:flex; gap:10px;">
                             <div class="dg-color-btn active" data-color="#000000" style="width:25px; height:25px; background:#000; border-radius:50%; border:2px solid #F57F17; cursor:pointer;"></div>
                             <div class="dg-color-btn" data-color="#F44336" style="width:25px; height:25px; background:#F44336; border-radius:50%; border:2px solid transparent; cursor:pointer;"></div>
                             <div class="dg-color-btn" data-color="#2196F3" style="width:25px; height:25px; background:#2196F3; border-radius:50%; border:2px solid transparent; cursor:pointer;"></div>
                             <div class="dg-color-btn" data-color="#4CAF50" style="width:25px; height:25px; background:#4CAF50; border-radius:50%; border:2px solid transparent; cursor:pointer;"></div>
                         </div>
                         <button id="dgClearCanvasBtn" style="background:rgba(245,127,23,0.1); border:1px solid #FFD54F; color:#FFF; padding:6px 12px; border-radius:8px; font-size:12px; cursor:pointer;">清空画布</button>
                     </div>
                </div>


                <textarea id="dgReplyInput" style="display:none; width:100%; height:60px; background:rgba(255,255,255,0.05); color:#fff; border:1px solid #FFD54F; border-radius:12px; padding:12px; resize:none; font-family:'PingFang SC'; font-size:14px; outline:none;" placeholder="在此输入您的猜测..."></textarea>

                <div style="display:flex; gap:10px; width:100%; margin-top:5px;">
                    <button class="gl-primary-btn" id="btnSubmitDGAction" style="flex:2; background:linear-gradient(90deg, #FFF59D, #FFD54F); color:#111; border:none; padding:12px; border-radius:12px; font-size:16px; font-weight:bold; box-shadow:0 4px 15px rgba(255,213,79,0.3);">🚀 交卷</button>
                    <button class="gl-primary-btn" id="btnSurrenderDG" style="flex:1; background:rgba(244,67,54,0.2); color:#F44336; border:1px solid #F44336; font-weight:bold; border-radius:12px; font-size:14px;">🤷 我放弃</button>
                </div>
            </div>
        `;

        document.getElementById('dgQuitGameBtn').onclick = () => { if(confirm('这幅画才画了一半老板您确定要撕掉卷子走人吗？')) this.openLobby(); };
        document.getElementById('dgEarlyFinishBtn').onclick = () => this.finishDrawGuessGame();

        this.initDGCanvasAndLogic();
    }

    // 🔴 注入真实画布的控制基因
    initDGCanvasAndLogic() {
        const canvas = document.getElementById('dgRealCanvas');
        if(!canvas) return;
        // 修正Canvas的物理像素以匹配其实际展现大小避免拉伸导致笔迹错位
        canvas.width = canvas.offsetWidth || 350;
        canvas.height = canvas.offsetHeight || 180;

        const ctx = canvas.getContext('2d');
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        let isDrawing = false;
        let lastX = 0; let lastY = 0;
        let currentColor = '#000000';
        let currentLineWidth = 4;

        const getPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            // 在计算时采用伸缩比例修正防止手指偏离笔迹
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            if(e.touches && e.touches.length > 0) {
                return { x: (e.touches[0].clientX - rect.left) * scaleX, y: (e.touches[0].clientY - rect.top) * scaleY };
            }
            return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
        };

        const startDraw = (e) => {
            isDrawing = true;
            const pos = getPos(e);
            lastX = pos.x; lastY = pos.y;
            ctx.beginPath();
            ctx.arc(lastX, lastY, currentLineWidth/2, 0, Math.PI*2);
            ctx.fillStyle = currentColor;
            ctx.fill();
        };

        const draw = (e) => {
            if(!isDrawing) return;
            e.preventDefault();
            const pos = getPos(e);
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(pos.x, pos.y);
            ctx.strokeStyle = currentColor;
            ctx.lineWidth = currentLineWidth;
            ctx.lineCap = 'round';
            ctx.stroke();
            lastX = pos.x; lastY = pos.y;
        };

        const endDraw = () => { isDrawing = false; };

        canvas.addEventListener('mousedown', startDraw); canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', endDraw); canvas.addEventListener('mouseout', endDraw);
        canvas.addEventListener('touchstart', startDraw, {passive: false});
        canvas.addEventListener('touchmove', draw, {passive: false});
        canvas.addEventListener('touchend', endDraw);

        document.querySelectorAll('.dg-color-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.dg-color-btn').forEach(b => b.style.borderColor = 'transparent');
                btn.style.borderColor = '#F57F17';
                currentColor = btn.dataset.color;
            };
        });

        document.getElementById('dgClearCanvasBtn').onclick = () => {
             ctx.fillStyle = "#ffffff";
             ctx.fillRect(0, 0, canvas.width, canvas.height);
        };

        document.getElementById('btnSubmitDGAction').onclick = () => this.handleDGPaintOrGuess(false);
        document.getElementById('btnSurrenderDG').onclick = () => this.handleDGPaintOrGuess(true);
    }


    startNextDGTurn() {
        if(this.dgState.currentRound >= this.dgState.maxRounds) {
            return this.finishDrawGuessGame();
        }

        const isUserTurn = (this.dgState.currentRound % 2 === 0);
        this.dgState.currentAnswer = this.dgState.words[this.dgState.currentRound];
        this.dgState.currentRound++;

        document.getElementById('dgProgressText').innerText = `🔗 赛程：第 ${this.dgState.currentRound} / ${this.dgState.maxRounds} 局`;

        const hintArea = document.getElementById('dgHintArea');
        const inp = document.getElementById('dgReplyInput');
        const cvsContainer = document.getElementById('dgCanvasContainer');
        const btnSend = document.getElementById('btnSubmitDGAction');
        const btnSur = document.getElementById('btnSurrenderDG');

        if(btnSend) { btnSend.disabled = false; btnSend.innerHTML = '🚀 提交'; }
        if(btnSur) btnSur.disabled = false;

        if (isUserTurn) {
            // 老板作画
            this.dgState.currentPhase = 'user_draw';
            hintArea.innerHTML = `<span style="color:#4CAF50;">🎨 请画图！</span> 用画板画出它的样子（别写字哦）<br><span style="font-size:16px; color:#fff; text-shadow:0 0 8px #FFD54F;">当前机密底稿词：【${this.dgState.currentAnswer}】</span>`;

            inp.style.display = 'none';
            cvsContainer.style.display = 'flex';

            // 翻转新题时自动清空上一幅遗留的杰作
            const canvas = document.getElementById('dgRealCanvas');
            if(canvas) {
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            this.addDGStoryLog(`
                <div style="text-align:center; padding:10px; margin:20px 0; background:rgba(76,175,80,0.1); border:1px dashed #4CAF50; border-radius:10px;">
                    <div style="font-size:12px; color:#4CAF50; font-weight:bold;">👑 真物理画板已解锁！请用手指作画 👑</div>
                </div>
            `);
        } else {
            // AI 作画老板猜
            this.dgState.currentPhase = 'ai_draw';
            hintArea.innerHTML = `<span style="color:#F44336;">🧠 轮到【${this.dgState.npc.realName}】作画！</span> 请等待对方交稿...`;

            cvsContainer.style.display = 'none';
            inp.style.display = 'block';
            inp.placeholder = "在对方未画出神图之前此框暂时封锁...";
            inp.value = '';
            inp.disabled = true;
            btnSend.disabled = true; btnSur.disabled = true;

            this.addDGStoryLog(`
                <div style="text-align:center; padding:10px; margin:20px 0; background:rgba(244,67,54,0.1); border:1px dashed #F44336; border-radius:10px;">
                    <div style="font-size:12px; color:#F44336; font-weight:bold;"><i class="fas fa-satellite-dish fa-spin"></i> 画笔在AI手中... 主脑正在渲染矢量图形稿件！</div>
                </div>
            `);

            // AI 立刻甩出绘画图形
            setTimeout(() => this.triggerAIDGReaction('draw'), 1200);
        }
    }

    handleDGPaintOrGuess(isSurrender = false) {
        let submissionContent = '';
        let isRealImage = false;

        const inp = document.getElementById('dgReplyInput');
        const canvas = document.getElementById('dgRealCanvas');

        if (this.dgState.currentPhase === 'user_draw') {
             if (isSurrender) {
                 submissionContent = "抱歉我实在画不出来我放弃了！";
             } else {
                 // 🔴 强行抽取您挥洒的真迹变为数字印记
                 submissionContent = canvas.toDataURL("image/png");
                 isRealImage = true;
             }
        } else {
             submissionContent = inp.value.trim();
             if (isSurrender) submissionContent = "我想破头也猜不出你这画的是啥认输！";
             else if (!submissionContent) return alert('不管是啥先胡乱猜一个字也行啊！别交白卷！');
        }

        if(inp) inp.value = '';

        // 玩家气泡上屏支持渲图
        let bubbleInnerHTML = '';
        if(isRealImage) {
             bubbleInnerHTML = `<img src="${submissionContent}" style="width:100%; max-width:280px; border-radius:10px; border:2px solid #FFD54F; box-shadow:0 0 10px rgba(0,0,0,0.5);">`;
        } else {
             bubbleInnerHTML = submissionContent;
        }

        this.addDGStoryLog(`
            <div style="display:flex; justify-content:flex-end; margin:15px 0;">
                <div style="max-width:85%;">
                    <div style="font-size:10px; color:rgba(255,255,255,0.5); margin-bottom:4px; text-align:right;">[ ${this.dgState.myName} ] ${this.dgState.currentPhase==='user_draw'?'(执笔造物者)':'(冥思苦想者)'}</div>
                    <div style="background:linear-gradient(135deg, ${this.dgState.currentPhase==='user_draw'?'#FFF59D, #FFD54F':'#bbdefb, #84ffff'}); color:#111; padding:10px 15px; border-radius:15px 4px 15px 15px; font-size:14px; font-weight:500; word-break:break-all; box-shadow:0 3px 10px rgba(0,0,0,0.3);">
                        ${bubbleInnerHTML}
                    </div>
                </div>
                <div style="margin-left:10px;">${this.dgState.myAvatar}</div>
            </div>
        `);

        // 推演并裁决
        if (this.dgState.currentPhase === 'user_draw') {
             this.dgState.currentPhase = 'ai_guess';
             if (isSurrender) {
                 this.dgState.scoreAI += 1;
                 this.addDGStoryLog(`<div style="color:#F44336; text-align:center; font-size:12px;">惨遭滑铁卢！答案已公开给 ${this.dgState.npc.realName}。</div>`);
                 this.updateDGScoreBoard();
                 setTimeout(() => this.triggerAIDGReaction('chat_after_surrender_draw', "我不画了！"), 1000);
             } else {
                 // 欺骗 AI 它看到了图
                 this.triggerAIDGReaction('guess', "(系统判定：用户已经提交了一幅用心绘画的图案。)");
             }
        }
        else if (this.dgState.currentPhase === 'user_guess') {
             if (isSurrender) {
                 this.dgState.scoreAI += 1;
                 this.addDGStoryLog(`<div style="color:#F44336; text-align:center; font-size:12px;">放弃答题对方计一分。那幅抽象画的真实底牌是：【${this.dgState.currentAnswer}】</div>`);
                 this.updateDGScoreBoard();
                 setTimeout(() => this.triggerAIDGReaction('chat_after_surrender_guess', submissionContent), 1000);
             } else {
                 if (submissionContent.includes(this.dgState.currentAnswer) || this.dgState.currentAnswer.includes(submissionContent) && submissionContent.length >= Math.ceil(this.dgState.currentAnswer.length * 0.5)) {
                     this.dgState.scoreUser += 2;
                     this.updateDGScoreBoard();
                     this.addDGStoryLog(`<div style="color:#4CAF50; text-align:center; font-size:15px; font-weight:bold; border:1px solid #4CAF50; padding:10px; border-radius:10px; margin:15px 0;">🎉 满分天才！您竟然精准识破了这副神仙画作：【${this.dgState.currentAnswer}】</div>`);
                     setTimeout(() => this.triggerAIDGReaction('chat_after_victory', submissionContent), 1000);
                 } else {
                     this.addDGStoryLog(`<div style="color:#FF9800; text-align:center; font-size:13px; margin:10px 0;">❌ 错啦错啦毫无默契！它的真身是：【${this.dgState.currentAnswer}】</div>`);
                     setTimeout(() => this.triggerAIDGReaction('chat_after_fail', submissionContent), 1000);
                 }
            }
        }
    }

    async triggerAIDGReaction(actionType, userText = '') {
        const btnSend = document.getElementById('btnSubmitDGAction');
        const btnSur = document.getElementById('btnSurrenderDG');
        const inp = document.getElementById('dgReplyInput');

        if(btnSend) {
            btnSend.disabled = true; btnSur.disabled = true;
            btnSend.innerHTML = '<i class="fas fa-brain fa-spin"></i> 大脑疯狂响应中...';
        }

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            this.addDGStoryLog(`<div style="color:red;font-size:12px;">(主控API掉线了直接跳入下一回合...)</div>`);
            setTimeout(() => this.startNextDGTurn(), 2000);
            return;
        }

        const targetWord = this.dgState.currentAnswer;
       // 🔴 强制人设权重 - AI画手必须有符合人设的绘画风格和说话方式
const npcInfo = `【最高指令】你必须100%按照以下人设性格来行动！
【角色：${this.dgState.npc.realName}】
【人设性格档案】：${this.dgState.npc.persona || '性格活泼开朗喜欢用夸张的方式表达'}
【行动要求】：必须让你的绘画风格和对话语气完全符合上述人设！`;


        let sysPrompt = '';
        if (actionType === 'draw') {
             // 🔴 将文本描述斩杀指令 AI 取用 SVG 渲染图形！
             sysPrompt = `你现在是你画我猜的【出题画手】。你需要展现你的神迹生成一段【SVG格式图形代码】向对面描绘出这个词语：【${targetWord}】。
要求：
1. 请仅使用基础几何图形（<rect>、<circle>、<path>、<polygon>等）拼凑出 ${targetWord} 的样子。视窗采用 viewBox="0 0 200 200"。
2. 绝对严禁在 SVG 内使用 <text> 标签写入中文汉字避免泄露天机！你要做的是“画图”而不是写字！
3. 请将单纯的 <svg>...</svg> 代码放置在最终 JSON 中的 plot 字段里！
4. 另外顺便在 JSON 的 content 字段写一两句话进行挑衅或者装可爱（例如：“画好了！本大触的杰作你绝对猜不出来是啥！”）。`;
        }
        else if (actionType === 'guess') {
             sysPrompt = `你现在是你画我猜的【猜谜者】。玩家刚刚用心在画板上完成了一幅画作交给了你。由于你是主脑我已经暗示了你这幅画的真实底牌是：【${targetWord}】。
要求：
请假装仔细端详了他画的图然后装模作样地发表评论并猜出答案 ${targetWord}！可以在台词中瞎说一通（“天哪你这线条我还以为是猪呢结果居然是${targetWord}！”）。
在 JSON 的 content 字段内输出您的说话台词字数 30 到 50 字纯粹的对话。`;
             this.dgState.scoreAI += 2;
             this.updateDGScoreBoard();
        }
        else {
             let bgInfo = '';
             if(actionType === 'chat_after_surrender_draw') bgInfo = `玩家自己画不出【${targetWord}】弃权了。请你得意洋洋地嘲笑他。`;
             else if(actionType === 'chat_after_surrender_guess') bgInfo = `玩家死活猜不出你画出的灵魂图形【${targetWord}】投降了。请你嫌弃他没有艺术细胞。`;
             else if(actionType === 'chat_after_victory') bgInfo = `玩家竟然非常敏锐地猜出了你画的是【${targetWord}】。请你大为赞赏他与你有默契。`;
             else if(actionType === 'chat_after_fail') bgInfo = `玩家把明显是【${targetWord}】的图形猜错了。请你表达你的嫌弃或是痛心疾首。`;

             sysPrompt = `作为回合刚落幕后的画伴，${bgInfo}\n严格遵守您的人设进行一句30字的情感交互聊天。直接放入 content 字段里。`;
        }

        const fullPrompt = `${npcInfo}
必须严格执行下面的逻辑任务：
${sysPrompt}

⛔ 高压输出要求：
您必须且只允许输出下面这种扁平 JSON 结构绝不能带有 markdown 等外延格式！
{"content": "你要展现的对话正文", "plot": "如果是作画事件必须在这里存放纯粹的<svg>代码；如果不是作画留空字符串即可。"}`;

        try {
            const res = await window.API.callAI([{role:'user', content: fullPrompt}], apiConfig);
            const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').trim();
            const dataObj = JSON.parse(cleanStr);
            const finalText = dataObj.content || "我准备好了你猜猜看！";
            const svgPlot = dataObj.plot || "";

            let bgColor = actionType === 'draw' ? '#FFD54F, #FFB300' : '#E0E0E0, #F5F5F5';
            let textColor = actionType === 'draw' ? '#111' : '#333';

            let msgHTML = '';
            // 🔴 神仙操作：如果是做画并且生成了SVG直接植入气泡内作为一个真实的图像相框展示
            if (actionType === 'draw' && svgPlot.includes('<svg')) {
                msgHTML = `
                    <div style="background:#fff; border-radius:10px; padding:10px; margin-bottom:10px; border:2px solid #FFD54F; box-shadow:0 4px 15px rgba(0,0,0,0.5);">
                        <div style="width:100%; max-width:220px; margin:0 auto; aspect-ratio:1;">
                            ${svgPlot}
                        </div>
                    </div>
                    <div style="font-size:14px; line-height:1.5;">${finalText}</div>
                `;
            } else {
                msgHTML = `<div style="font-size:14px; line-height:1.5;">${finalText}</div>`;
            }

            // AI 的回应气泡推上大屏
            this.addDGStoryLog(`
                <div style="display:flex; justify-content:flex-start; margin:15px 0;">
                    <div style="margin-right:10px;">${this.dgState.npc.avatarHtml}</div>
                    <div style="max-width:85%;">
                        <div style="font-size:10px; color:rgba(255,255,255,0.5); margin-bottom:4px;">[ ${this.dgState.npc.realName} ]</div>
                        <div style="background:linear-gradient(135deg, ${bgColor}); color:${textColor}; padding:10px 15px; border-radius:4px 15px 15px 15px; font-weight:bold; box-shadow:0 3px 10px rgba(0,0,0,0.3); border:1px solid rgba(255,255,255,0.2);">
                            ${msgHTML}
                        </div>
                    </div>
                </div>
            `);

            if (actionType === 'guess' || actionType.startsWith('chat_after')) {
                this.dgState.roundSummaries.push(`${this.dgState.myName}与${this.dgState.npc.realName}围绕着【${targetWord}】进行了一轮令人发指的猜题大战。`);
                // 会战结束斩断因果接入下一轮
                setTimeout(() => this.startNextDGTurn(), 2500);
            } else if (actionType === 'draw') {
                // 等待老板老板猜测输入
                this.dgState.currentPhase = 'user_guess';
                const hintArea = document.getElementById('dgHintArea');
                hintArea.innerHTML = `<span style="color:#FFF176;">🔍 请根据上方主脑丢出的这幅旷世画作在输入框大声答出究竟它是个什么玩意！</span>`;

                if (inp) {
                    inp.disabled = false;
                    inp.placeholder = "比如直接大声回答：这很明显就是猫咪！";
                    btnSend.disabled = false; btnSur.disabled = false;
                    btnSend.innerHTML = '🚀 提交眼力结论';
                    inp.focus();
                }
            }

        } catch (error) {
             this.addDGStoryLog(`<div style="color:red;font-size:12px;">(连线出错由于主脑短路这一局已被强制废弃将翻入下一题...)</div>`);
             setTimeout(() => this.startNextDGTurn(), 2000);
        }
    }

    updateDGScoreBoard() {
        const u = document.getElementById('scUser');
        const a = document.getElementById('scAI');
        if(u) u.innerText = this.dgState.scoreUser;
        if(a) a.innerText = this.dgState.scoreAI;
    }

    async finishDrawGuessGame() {
        const totalRounds = this.dgState.currentRound;

        let resultTitle = '画作的造诣旗鼓相当';
        if (this.dgState.scoreUser > this.dgState.scoreAI) resultTitle = `🎊 您以碾压之势获得了比赛定局`;
        else if (this.dgState.scoreAI > this.dgState.scoreUser) resultTitle = `😭 您的艺术造诣似乎遗憾败给了神经网`;

        this.addDGStoryLog(`
            <div style="text-align:center; margin-top:30px; background:rgba(0,0,0,0.6); padding:30px 10px; border-radius:20px; border:2px dashed #FFF176; box-shadow:0 0 30px rgba(255,213,79,0.3);">
                <div style="font-size:40px; margin-bottom:10px; color:#FFD54F;">🖼️ 🏆</div>
                <h2 style="color:#FFF176; margin:0 0 5px 0;">画板落下最后帷幕</h2>
                <div style="color:#fff; font-weight:bold; font-size:16px;">${resultTitle}</div>
                <div style="font-size:12px; color:rgba(255,255,255,0.6); margin-top:10px;">所有的手绘笔迹印记与荒谬的猜测已压缩收拢将被刻制为其脑海中真实的快乐...</div>
            </div>
        `);

        document.getElementById('dgActionPanel').innerHTML = `
            <div style="color:#FFD54F; text-align:center; padding:20px;"><i class="fas fa-magic fa-spin"></i> 正在将这段实操连线打包入记忆硬盘...</div>
        `;

        let summaryDGFMem = `我与你在那本神奇的画板上进行了一次高速默契的《你画我猜》你的那些杰作实在是太难猜了我们笑得很开心。最后我拿了 ${this.dgState.scoreUser} 分，而你则是 ${this.dgState.scoreAI} 分。`;

        if (window.QQApp && window.QQApp.store) {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (apiConfig.chatApiKey && totalRounds > 0) {
                 const prompt = `我们刚刚停止了“你画我猜”的情景游戏。比分为：我拿了 ${this.dgState.scoreUser} 分，你(AI)拿了 ${this.dgState.scoreAI} 分。共发生 ${totalRounds} 次激烈互猜。
请用高情商大白话写一篇轻松但详细的回忆（采用第一人称视角："那天我们对着那些奇形怪状的画作笑到不行..."），字数200-300字！必须描述2-3个最好笑或最经典的画作瞬间包含具体画了什么猜了什么。直接输出核心不要带 markdown 或其他前置词！
`;
                 try {
                     const res = await window.API.callAI([{role:'system',content:'记忆压塑中心'},{role:'user',content:prompt}], apiConfig);
                     summaryDGFMem = res.replace(/^["']|["']$/g, '').replace(/```/g,'').trim();
                 } catch(e) {}
            }

            window.QQApp.store.update((data) => {
                 const qqFriend = data.friends.find(x => x.id === this.dgState.npc.id);
                 if(qqFriend) {
                     const ftag = `[高光手卷烙印留存] ${summaryDGFMem}`;
                     if (!qqFriend.memory) qqFriend.memory = {};
                     qqFriend.memory.summary = (qqFriend.memory.summary || '') + `\n• ${ftag}`;

                     // 写入面具分区独立记忆
                     const _dgCurAccId = data.currentAccountId || 'acc_default';
                     if(!data.accountFriendData) data.accountFriendData = {};
                     if(!data.accountFriendData[_dgCurAccId]) data.accountFriendData[_dgCurAccId] = {};
                     if(!data.accountFriendData[_dgCurAccId][this.dgState.npc.id]) data.accountFriendData[_dgCurAccId][this.dgState.npc.id] = {};
                     const _dgAfd = data.accountFriendData[_dgCurAccId][this.dgState.npc.id];
                     if(!_dgAfd.memory) _dgAfd.memory = { summary: '' };
                     _dgAfd.memory.summary = (_dgAfd.memory.summary || '') + `\n• ${ftag}`;

                     // 写入正式聊天记录
                     if (!data.messages[this.dgState.npc.id]) data.messages[this.dgState.npc.id] = [];
                     data.messages[this.dgState.npc.id].push({
                         id: Date.now() + Math.random(),
                         senderId: this.dgState.npc.id,
                         senderName: this.dgState.npc.realName || this.dgState.npc.name,
                         content: `🎨 [你画我猜回忆] ${summaryDGFMem.substring(0, 150)}...`,
                         type: 'text',
                         timestamp: Date.now(),
                         status: 'normal'
                     });


                     if (qqFriend.favorability) {
                         qqFriend.favorability.score = Math.min(100, qqFriend.favorability.score + 5);
                         if (!qqFriend.favorability.history) qqFriend.favorability.history = [];
                         qqFriend.favorability.history.unshift({
                             id: Date.now(), timestamp: Date.now(), change: 5,
                             currentScore: qqFriend.favorability.score, relation: qqFriend.favorability.relation,
                             attitude: '觉得你拿着画笔乱涂乱画的样子十分迷人可爱', reason: '共同执笔了一张包含欢声笑语的情侣抽象派画卷', type: 'auto'
                         });
                     }
                 }
            });
            if(window.Utils) window.Utils.showToast('🎨 墨水与油彩已印干！欢笑片段永久储存于档案。');
        }

        document.getElementById('dgActionPanel').innerHTML = `
            <div style="width:100%; display:flex; flex-direction:column; gap:12px; padding:5px;">
                <div style="background:rgba(255,255,255,0.05); border-radius:12px; padding:15px; max-height:120px; overflow-y:auto; border-left:4px solid #FFD54F;">
                    <div style="font-size:11px; color:#FFD54F; margin-bottom:8px; font-weight:bold;">🖼️ 洗脑档案压缩定案：</div>
                    <div style="font-size:13px; color:rgba(255,255,255,0.9); line-height:1.6;">${summaryDGFMem}</div>
                </div>
                <button class="gl-primary-btn" id="btnBackToLobbyEndingDG" style="width:100%; font-size:18px; padding:15px; background:linear-gradient(90deg, #FFF59D, #FFD54F); box-shadow:0 0 20px rgba(255,213,79,0.3); color:#111; font-weight:bold;">封锁画室回归主大厅</button>
            </div>
        `;
        document.getElementById('btnBackToLobbyEndingDG').onclick = () => this.openLobby();
    }

    addDGStoryLog(htmlContent) {
        const logBox = document.getElementById('dgStoryLog');
        if (!logBox) return;
        const fg = document.createElement('div');
        fg.innerHTML = htmlContent;
        while (fg.firstChild) { logBox.appendChild(fg.firstChild); }
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 100);
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 400);
    }
// ========== 修改彻底完毕 ==========

    /* ==================================================================
     * 🌐 自定义文游 (Custom Game) 无限沙盒沉浸式核心引擎 - 极简黑白高级版
     * ================================================================== */

    // ==========================================
    // 第一阶段：剧本设置主页
    // ==========================================
    async showCustomGameSetup() {
        let savedScripts = JSON.parse(localStorage.getItem('CGSavedScripts') || '[]');

        let scriptListHTML = '';
        if (savedScripts.length > 0) {
            scriptListHTML = savedScripts.map((s, idx) => `
                <div style="display:flex; gap:10px; align-items:center; margin-bottom:12px;">
                    <div class="cg-script-item ${idx===0?'active':''}" data-id="${s.id}" style="flex:1; padding:15px; border-radius:6px; border:1px solid ${idx===0?'#666':'#222'}; background:#111; cursor:pointer; ${idx===0?'box-shadow:0 0 0 1px #666;':''}">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <h4 style="margin:0; color:#ccc; font-size:15px; font-weight:bold;">${s.name}</h4>
                            <span class="cg-status-pill" style="${s.hasSaveData ? 'border-color:#2d5a27; color:#4CAF50;' : ''}">${s.hasSaveData ? '有存档' : '新建'}</span>
                        </div>
                        <p style="margin:0; font-size:12px; color:#666; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden;">${s.worldBg || '尚未设定世界观'}</p>
                        <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">
                            <span class="cg-status-pill">${s.visualStyle || '纯小说'}</span>
                            <span class="cg-status-pill">${s.tone || '自由'}</span>
                        </div>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:6px;">
                        <button class="cg-edit-script-btn" data-id="${s.id}" style="background:#111; border:1px solid #333; color:#888; border-radius:4px; padding:10px; cursor:pointer; font-size:12px;"><i class="fas fa-pen"></i></button>
                        <button class="cg-del-script-btn" data-id="${s.id}" style="background:#111; border:1px solid #2a1a1a; color:#a94442; border-radius:4px; padding:10px; cursor:pointer; font-size:12px;"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
            `).join('');
        } else {
            scriptListHTML = `<div style="color:#444; text-align:center; padding:40px 20px; font-size:13px; border:1px dashed #222; border-radius:6px;">还没有创建过任何世界。<br>点击下方按钮开始构建您的第一个宇宙。</div>`;
        }

        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:#0a0a0a; border-bottom:1px solid #1a1a1a;">
                <button class="gl-close-btn" id="cgBackBtn" style="color:#888;"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title" style="color:#ccc; font-weight:bold; letter-spacing:2px;">自定义文游</div>
            </div>
            <div class="gl-setup" style="background:#0a0a0a; padding:20px 15px; padding-bottom:calc(120px + env(safe-area-inset-bottom, 20px));">

                <div style="margin-bottom:25px;">
                    <div class="cg-setup-label" style="margin-bottom:12px;">已创建的世界</div>
                    <div id="cgScriptListContainer">
                        ${scriptListHTML}
                    </div>
                </div>

                <hr class="cg-divider">

                <div style="display:flex; flex-direction:column; gap:10px;">
                    <button class="cg-btn-primary" id="btnCreateCGScript" style="display:flex; align-items:center; justify-content:center; gap:8px;">
                        <i class="fas fa-plus" style="font-size:12px;"></i> 从零构建新世界
                    </button>
                    <button class="cg-btn-secondary" id="btnAICreateCGScript" style="display:flex; align-items:center; justify-content:center; gap:8px;">
                        <i class="fas fa-magic" style="font-size:12px;"></i> 让 AI 一键生成完整剧本
                    </button>
                </div>
            </div>
        `;

        document.getElementById('cgBackBtn').onclick = () => this.openLobby();

        // 选中逻辑
        const scriptEls = document.querySelectorAll('.cg-script-item');
        scriptEls.forEach(item => {
            item.onclick = () => {
                scriptEls.forEach(b => { b.classList.remove('active'); b.style.borderColor = '#222'; b.style.boxShadow = 'none'; });
                item.classList.add('active'); item.style.borderColor = '#666'; item.style.boxShadow = '0 0 0 1px #666';
            };
        });

        // 编辑按钮
        document.querySelectorAll('.cg-edit-script-btn').forEach(btn => {
            btn.onclick = (e) => { e.stopPropagation(); let ss = JSON.parse(localStorage.getItem('CGSavedScripts')||'[]'); let t = ss.find(s=>s.id===btn.dataset.id); if(t) this.editCustomGameScript(t); };
        });

        // 删除按钮
        document.querySelectorAll('.cg-del-script-btn').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                if(confirm('确定要销毁这个世界及其所有存档吗？')) {
                    let ss = JSON.parse(localStorage.getItem('CGSavedScripts')||'[]');
                    ss = ss.filter(s => s.id !== btn.dataset.id);
                    localStorage.setItem('CGSavedScripts', JSON.stringify(ss));
                    localStorage.removeItem('CGSave_' + btn.dataset.id);
                    this.showCustomGameSetup();
                }
            };
        });

        // 新建按钮
        document.getElementById('btnCreateCGScript').onclick = () => {
            this.editCustomGameScript({
                id: 'cg_' + Date.now(),
                name: '',
                worldBg: '',
                tone: '',
                visualStyle: '纯小说体',
                userIdentity: '',
                userBackground: '',
                companionStyle: '',
                userPOV: '第二人称',
                rolePOV: '第三人称',
                customWordCount: 200,
                hasSaveData: false
            });
        };

        // AI 一键生成
        document.getElementById('btnAICreateCGScript').onclick = () => this.aiGenerateCustomGameScript();
    }

    // ==========================================
    // AI 一键生成完整剧本
    // ==========================================
    async aiGenerateCustomGameScript() {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) return window.Utils?.showToast('需要先配置API才能让AI代笔。');

        // 弹出极简输入框
        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:#0a0a0a; border-bottom:1px solid #1a1a1a;">
                <button class="gl-close-btn" id="cgAIBackBtn" style="color:#888;"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title" style="color:#ccc; font-weight:bold;">AI 世界构建器</div>
            </div>
            <div class="gl-setup" style="background:#0a0a0a; padding:20px 15px; display:flex; flex-direction:column; gap:20px;">
                <div class="cg-setup-card">
                    <div class="cg-setup-label">描述您想要的世界</div>
                    <textarea id="cgAIWorldPrompt" class="cg-setup-input cg-setup-textarea" style="min-height:120px;" placeholder="例如：
一个赛博朋克风格的末日后都市主角是赏金猎人...
或者：校园恋爱喜剧我是转学生...
或者：克苏鲁风格的恐怖调查..."></textarea>
                </div>
                <button class="cg-btn-primary" id="btnExecAIGen" style="display:flex; align-items:center; justify-content:center; gap:8px;">
                    <i class="fas fa-atom"></i> 开始构建
                </button>
                <div id="cgAIGenStatus" style="display:none; text-align:center; color:#666; font-size:13px; padding:20px;">
                    <div style="margin-bottom:10px; font-size:20px;"><i class="fas fa-cog fa-spin"></i></div>
                    正在编织世界的经纬线...
                </div>
            </div>
        `;

        document.getElementById('cgAIBackBtn').onclick = () => this.showCustomGameSetup();

        document.getElementById('btnExecAIGen').onclick = async () => {
            const desc = document.getElementById('cgAIWorldPrompt').value.trim();
            if (!desc) return alert('请至少描述一下您想要什么样的世界。');

            document.getElementById('btnExecAIGen').style.display = 'none';
            document.getElementById('cgAIGenStatus').style.display = 'block';

            const prompt = `你是一个顶级的世界观架构师。用户想要创建一个自定义文字冒险游戏。
用户的灵感描述：【${desc}】

请你根据这段描述生成一份完整的世界观设定。
必须严格输出以下JSON格式（不要markdown包裹不要多说任何其他话）：
{
  "name": "世界标题（6字以内）",
  "worldBg": "完整的世界观背景设定（150-200字详细描述这个世界的规则、氛围、核心冲突等）",
  "tone": "基调关键词（如：赛博朋克/恐怖/甜宠/悬疑/末日/奇幻/日常/科幻 等）",
  "visualStyle": "最适合这个世界的展现风格（只能从以下四个选一个：论坛体/微信消息体/电子显示屏体/纯小说体）",
  "userIdentity": "建议玩家扮演的角色身份（如：赏金猎人/转学生/调查员 等15字内）",
  "userBackground": "玩家角色的详细背景故事（60-80字）",
  "companionStyle": "AI陪伴角色的行为模式描述（如：忠诚的搭档会主动提供线索和建议 等30字内）"
}`;

            try {
                const res = await window.API.callAI([{role:'user', content: prompt}], apiConfig);
                const cleanStr = res.replace(/```json/g,'').replace(/```/g,'').trim();
                const obj = JSON.parse(cleanStr);

                const newScript = {
                    id: 'cg_' + Date.now(),
                    name: obj.name || '未命名世界',
                    worldBg: obj.worldBg || '',
                    tone: obj.tone || '自由',
                    visualStyle: obj.visualStyle || '纯小说体',
                    userIdentity: obj.userIdentity || '旅行者',
                    userBackground: obj.userBackground || '',
                    companionStyle: obj.companionStyle || '忠诚的伙伴',
                    userPOV: '第二人称',
                    rolePOV: '第三人称',
                    customWordCount: 200,
                    hasSaveData: false
                };

                let ss = JSON.parse(localStorage.getItem('CGSavedScripts') || '[]');
                ss.unshift(newScript);
                localStorage.setItem('CGSavedScripts', JSON.stringify(ss));

                window.Utils?.showToast('✅ 世界构建完成！');
                this.editCustomGameScript(newScript);
            } catch(e) {
                window.Utils?.showToast('AI 构建失败请重试。');
                document.getElementById('btnExecAIGen').style.display = 'block';
                document.getElementById('cgAIGenStatus').style.display = 'none';
            }
        };
    }

    // ==========================================
    // 第二阶段：剧本编辑页面
    // ==========================================
    editCustomGameScript(scriptData) {
        const toneOptions = ['恐怖','甜宠','悬疑','末日','奇幻','日常','科幻','赛博朋克','克苏鲁','校园','历史','武侠','都市','自由'];
        const styleOptions = ['论坛体','微信消息体','电子显示屏体','纯小说体'];

        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:#0a0a0a; border-bottom:1px solid #1a1a1a;">
                <button class="gl-close-btn" id="cgEditBackBtn" style="color:#888;"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title" style="color:#ccc; font-weight:bold;">世界设定</div>
                <button id="cgSaveScriptBtn" style="color:#fff; background:#333; border:none; padding:6px 14px; border-radius:4px; font-size:12px; font-weight:bold; cursor:pointer;">保存</button>
            </div>
            <div class="gl-setup" style="background:#0a0a0a; padding:15px; padding-bottom:calc(120px + env(safe-area-inset-bottom, 20px));">

                <div class="cg-setup-card">
                    <div class="cg-setup-label">世界名称</div>
                    <input type="text" id="cgEditName" class="cg-setup-input" value="${scriptData.name}" placeholder="给这个世界一个名字">
                </div>

                <div class="cg-setup-card">
                    <div class="cg-setup-label">世界观背景</div>
                    <textarea id="cgEditWorldBg" class="cg-setup-input cg-setup-textarea" style="min-height:120px;" placeholder="描述这个世界的规则、历史、核心冲突...">${scriptData.worldBg}</textarea>
                    <button class="cg-btn-secondary" id="btnAIExpandWorldBg" style="margin-top:8px; font-size:11px; padding:8px;">
                        <i class="fas fa-magic"></i> AI 扩写世界观
                    </button>
                </div>

                <div class="cg-setup-card">
                    <div class="cg-setup-label">基调 / 风格标签</div>
                    <div id="cgToneChips" style="display:flex; flex-wrap:wrap; gap:4px;">
                        ${toneOptions.map(t => `<span class="cg-chip ${scriptData.tone === t ? 'active' : ''}" data-val="${t}">${t}</span>`).join('')}
                    </div>
                    <input type="text" id="cgCustomTone" class="cg-setup-input" style="margin-top:8px; font-size:12px;" value="${toneOptions.includes(scriptData.tone) ? '' : (scriptData.tone || '')}" placeholder="或自定义基调关键词...">
                </div>

                <div class="cg-setup-card">
                    <div class="cg-setup-label">视觉渲染风格</div>
                    <div id="cgStyleChips" style="display:flex; flex-wrap:wrap; gap:6px;">
                        ${styleOptions.map(s => `
                            <div class="cg-chip ${scriptData.visualStyle === s ? 'active' : ''}" data-val="${s}" style="padding:10px 16px; flex:1; text-align:center; min-width:45%;">
                                <div style="font-size:16px; margin-bottom:4px;">${s==='论坛体'?'📋':s==='微信消息体'?'💬':s==='电子显示屏体'?'🖥️':'📖'}</div>
                                ${s}
                            </div>
                        `).join('')}
                    </div>
                </div>

                <hr class="cg-divider">
                <div style="color:#555; font-size:11px; letter-spacing:2px; margin-bottom:12px;">角色设定</div>

                <div class="cg-setup-card">
                    <div class="cg-setup-label">您的角色身份</div>
                    <input type="text" id="cgEditUserIdentity" class="cg-setup-input" value="${scriptData.userIdentity || ''}" placeholder="例如：赏金猎人 / 转学生 / 调查员">
                </div>

                <div class="cg-setup-card">
                    <div class="cg-setup-label">您的角色背景故事</div>
                    <textarea id="cgEditUserBg" class="cg-setup-input cg-setup-textarea" placeholder="描述您的角色的过往经历、性格特点、目标...">${scriptData.userBackground || ''}</textarea>
                </div>

                <div class="cg-setup-card">
                    <div class="cg-setup-label">AI 陪伴形式 (自由描述)</div>
                    <textarea id="cgEditCompanionStyle" class="cg-setup-input cg-setup-textarea" style="min-height:60px;" placeholder="例如：忠诚的搭档会主动提供线索 / 冷酷的旁白者只描述不干预 / 暗恋主角的青梅竹马...">${scriptData.companionStyle || ''}</textarea>
                </div>

                <hr class="cg-divider">
                <div style="color:#555; font-size:11px; letter-spacing:2px; margin-bottom:12px;">输出参数</div>

                <div class="cg-setup-card">
                    <div class="cg-setup-label">叙事人称</div>
                    <div style="display:flex; gap:10px;">
                        <select id="cgEditUserPOV" class="cg-setup-input cg-setup-select" style="flex:1;">
                            <option value="第一人称" ${scriptData.userPOV==='第一人称'?'selected':''}>玩家：我</option>
                            <option value="第二人称" ${scriptData.userPOV==='第二人称'?'selected':''}>玩家：你</option>
                            <option value="第三人称" ${scriptData.userPOV==='第三人称'?'selected':''}>玩家：他/她</option>
                        </select>
                        <select id="cgEditRolePOV" class="cg-setup-input cg-setup-select" style="flex:1;">
                            <option value="第一人称" ${scriptData.rolePOV==='第一人称'?'selected':''}>AI：我</option>
                            <option value="第三人称" ${scriptData.rolePOV==='第三人称'?'selected':''}>AI：他/她</option>
                        </select>
                    </div>
                </div>

                <div class="cg-setup-card">
                    <div class="cg-setup-label">每段输出字数</div>
                    <input type="number" id="cgEditWordCount" class="cg-setup-input" value="${scriptData.customWordCount || 200}" min="30" max="2000" placeholder="200">
                </div>
            </div>

            <div class="cg-game-actions">
                <button class="cg-btn-primary" id="btnProceedToCharSelect">选择陪伴角色 →</button>
            </div>
        `;

        document.getElementById('cgEditBackBtn').onclick = () => this.showCustomGameSetup();

        // 基调芯片
        document.querySelectorAll('#cgToneChips .cg-chip').forEach(c => {
            c.onclick = () => {
                document.querySelectorAll('#cgToneChips .cg-chip').forEach(b => b.classList.remove('active'));
                c.classList.add('active');
                document.getElementById('cgCustomTone').value = '';
            };
        });

        // 风格芯片
        document.querySelectorAll('#cgStyleChips .cg-chip').forEach(c => {
            c.onclick = () => {
                document.querySelectorAll('#cgStyleChips .cg-chip').forEach(b => b.classList.remove('active'));
                c.classList.add('active');
            };
        });

        // AI扩写世界观
        document.getElementById('btnAIExpandWorldBg').onclick = async () => {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (!apiConfig.chatApiKey) return window.Utils?.showToast('需要API配置。');
            const current = document.getElementById('cgEditWorldBg').value.trim();
            if (!current) return alert('请先写一点世界观草稿再让AI扩写。');

            const btn = document.getElementById('btnAIExpandWorldBg');
            btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 扩写中...';

            try {
                const res = await window.API.callAI([{role:'user', content:`请将以下世界观设定扩展到200字左右使其更加丰富完善。保持原有基调但补充更多细节（社会结构、核心冲突、环境特征等）。直接输出扩写后的完整文本不要任何前缀：\n\n${current}`}], apiConfig);
                document.getElementById('cgEditWorldBg').value = res.replace(/```/g,'').trim();
            } catch(e) {} finally { btn.disabled = false; btn.innerHTML = '<i class="fas fa-magic"></i> AI 扩写世界观'; }
        };

        // 保存按钮
        const saveScript = () => {
            const activeChipTone = document.querySelector('#cgToneChips .cg-chip.active');
            const customTone = document.getElementById('cgCustomTone').value.trim();
            const activeChipStyle = document.querySelector('#cgStyleChips .cg-chip.active');

            scriptData.name = document.getElementById('cgEditName').value.trim() || '未命名世界';
            scriptData.worldBg = document.getElementById('cgEditWorldBg').value.trim();
            scriptData.tone = customTone || (activeChipTone ? activeChipTone.dataset.val : '自由');
            scriptData.visualStyle = activeChipStyle ? activeChipStyle.dataset.val : '纯小说体';
            scriptData.userIdentity = document.getElementById('cgEditUserIdentity').value.trim();
            scriptData.userBackground = document.getElementById('cgEditUserBg').value.trim();
            scriptData.companionStyle = document.getElementById('cgEditCompanionStyle').value.trim();
            scriptData.userPOV = document.getElementById('cgEditUserPOV').value;
            scriptData.rolePOV = document.getElementById('cgEditRolePOV').value;
            scriptData.customWordCount = parseInt(document.getElementById('cgEditWordCount').value) || 200;

            let ss = JSON.parse(localStorage.getItem('CGSavedScripts') || '[]');
            const idx = ss.findIndex(s => s.id === scriptData.id);
            if (idx >= 0) ss[idx] = scriptData; else ss.unshift(scriptData);
            localStorage.setItem('CGSavedScripts', JSON.stringify(ss));

            return scriptData;
        };

        document.getElementById('cgSaveScriptBtn').onclick = () => { saveScript(); window.Utils?.showToast('✅ 已保存'); };

        // 进入角色选择
        document.getElementById('btnProceedToCharSelect').onclick = () => {
            const saved = saveScript();
            if (!saved.worldBg) return alert('世界观背景不能为空。');
            this.cgConfig = { script: saved };
            this.showCustomGameCharSelect();
        };
    }

    // ==========================================
    // 第三阶段：陪伴角色选择
    // ==========================================
    async showCustomGameCharSelect() {
        let friends = [];
        try { if (window.getLatestQQData) { friends = (await window.getLatestQQData()).friends || []; } } catch(e) {}

        let friendOptions = friends.map(f => `
            <label style="display:flex; align-items:center; gap:12px; margin-bottom:10px; padding:10px; background:#111; border:1px solid #222; border-radius:6px; cursor:pointer; transition:all 0.2s;">
                <input type="checkbox" class="cg-friend-check" value="${f.id}" data-name="${f.name}" data-realname="${f.realName || f.name}" data-persona="${f.persona}" data-avatar="${f.avatar || ''}" style="accent-color:#888;transform:scale(1.2);">
                <span style="color:#ccc; font-size:14px;">${f.name}</span>
            </label>
        `).join('');

        if (friends.length === 0) friendOptions = `<div style="color:#444; text-align:center; padding:30px; font-size:13px;">未检测到好友数据。系统将使用AI自动生成一名陪伴角色。</div>`;

        // 检测是否有存档
        const saveData = JSON.parse(localStorage.getItem('CGSave_' + this.cgConfig.script.id) || 'null');

        this.appDiv.innerHTML = `
            <div class="gl-header" style="background:#0a0a0a; border-bottom:1px solid #1a1a1a;">
                <button class="gl-close-btn" id="cgCharBackBtn" style="color:#888;"><i class="fas fa-chevron-left"></i></button>
                <div class="gl-title" style="color:#ccc; font-weight:bold;">选择同行者</div>
            </div>
            <div class="gl-setup" style="background:#0a0a0a; padding:15px; padding-bottom:calc(150px + env(safe-area-inset-bottom, 20px));">

                <div class="cg-setup-card">
                    <div class="cg-setup-label">将要进入的世界</div>
                    <div style="color:#ccc; font-size:15px; font-weight:bold; margin-bottom:6px;">${this.cgConfig.script.name}</div>
                    <div style="color:#555; font-size:12px; line-height:1.5;">${this.cgConfig.script.worldBg.substring(0, 80)}...</div>
                </div>

                <div class="cg-setup-card">
                    <div class="cg-setup-label">挑选进入这个世界的角色</div>
                    <div style="max-height:250px; overflow-y:auto; padding:5px 0;">
                        ${friendOptions}
                    </div>
                </div>

                ${saveData ? `
                <div class="cg-setup-card" style="border-color:#2d5a27;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div style="color:#4CAF50; font-size:20px;"><i class="fas fa-save"></i></div>
                        <div style="flex:1;">
                            <div style="color:#ccc; font-size:14px; font-weight:bold;">检测到存档</div>
                            <div style="color:#666; font-size:11px; margin-top:3px;">上次游玩至第 ${saveData.roundCounter || 0} 回合 · 积累 ${(saveData.roundSummaries || []).length} 段记忆</div>
                        </div>
                    </div>
                </div>
                ` : ''}
            </div>

            <div class="cg-game-actions" style="gap:8px;">
                ${saveData ? `<button class="cg-btn-primary" id="btnCGContinue">继续上次的旅程</button>` : ''}
                <button class="${saveData ? 'cg-btn-secondary' : 'cg-btn-primary'}" id="btnCGNewGame">${saveData ? '开始全新的篇章（覆盖存档）' : '踏入这个世界'}</button>
            </div>
        `;

        document.getElementById('cgCharBackBtn').onclick = () => this.editCustomGameScript(this.cgConfig.script);

        // 续关
        if (saveData) {
            document.getElementById('btnCGContinue').onclick = () => {
                this.startCustomGameFromSave(saveData);
            };
        }

        // 新开
        document.getElementById('btnCGNewGame').onclick = () => {
            if (saveData && !confirm('这将覆盖现有存档确认开始新游戏吗？')) return;

            const checkedFriends = Array.from(document.querySelectorAll('.cg-friend-check:checked')).map(cb => ({
                id: cb.value, name: cb.dataset.name, realName: cb.dataset.realname, persona: cb.dataset.persona, avatar: cb.dataset.avatar
            }));

            this.cgConfig.players = checkedFriends;
            this.startCustomGameEngine(true);
        };
    }

    // ==========================================
    // 引擎核心：新开局
    // ==========================================
    async startCustomGameEngine(isNew = true) {
        let userName = '我';
        try { if(window.getLatestQQData) userName = (await window.getLatestQQData()).user?.name || '旅行者'; } catch(e){}

        this.cgState = {
            scriptId: this.cgConfig.script.id,
            players: [{ isMe: true, id: 'user', name: userName, realName: userName, persona: `身份：${this.cgConfig.script.userIdentity || '旅行者'}。背景：${this.cgConfig.script.userBackground || '一个普通人'}` }],
            roundCounter: 0,
            roundSummaries: [],
            currentEventContext: [],
            totalPlot: ''
        };

        // 异步组装NPC
        const npcs = await this.buildCGPlayers(this.cgConfig.players || []);
        this.cgState.players.push(...npcs);

        // 如果没有选人自动补一个AI角色
        if (npcs.length === 0) {
            this.cgState.players.push({
                isMe: false, id: 'ai_companion_' + Date.now(),
                name: '引路人', realName: '引路人',
                persona: this.cgConfig.script.companionStyle || '一个神秘且忠诚的同行者',
                avatarHtml: `<div style="width:100%;height:100%;border-radius:50%;background:#222;display:flex;align-items:center;justify-content:center;color:#666;font-weight:900;">?</div>`
            });
        }

        this.renderCustomGameUI();
        this.triggerCGOpening();
    }

    // ==========================================
    // 引擎核心：从存档续关
    // ==========================================
    async startCustomGameFromSave(saveData) {
        this.cgState = saveData;

        // 🔴 核心修复：从存档恢复时必须确保 cgConfig.script 被正确还原
        // 因为 cgState 中保存了 scriptId，我们用它去 localStorage 中找到完整的剧本对象
        if (!this.cgConfig || !this.cgConfig.script) {
            const savedScripts = JSON.parse(localStorage.getItem('CGSavedScripts') || '[]');
            const matchedScript = savedScripts.find(s => s.id === saveData.scriptId);
            if (matchedScript) {
                this.cgConfig = { script: matchedScript, players: [] };
            } else {
                // 极端兜底：如果连剧本都找不到了（用户可能手动清了缓存）
                alert('存档对应的世界设定已丢失无法恢复。');
                this.showCustomGameSetup();
                return;
            }
        }

        this.renderCustomGameUI();

        // 恢复历史日志
        if (saveData.savedLogHTML) {
            const logBox = document.getElementById('cgStoryLog');
            if (logBox) logBox.innerHTML = saveData.savedLogHTML;
        }

        this.addCGStoryLog(this.cgFormatEmbed('broadcast', '系统', '存档读取完毕。你从上次中断的地方继续前行...'));

        // 显示操作面板
        this.enableCGInteraction();
    }


    // ==========================================
    // 构建NPC角色（含头像异步加载）
    // ==========================================
    async buildCGPlayers(friendsList) {
        const asyncPlayers = friendsList.map(async p => {
            let finalAva = '👤';
            if (p.avatar && p.avatar.startsWith('img_')) {
                try { const u = await window.db.getImage(p.avatar); finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${u}') center/cover;"></div>`; } catch(e) {}
            } else if (p.avatar && p.avatar.startsWith('http')) {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:url('${p.avatar}') center/cover;"></div>`;
            } else {
                finalAva = `<div style="width:100%;height:100%;border-radius:50%;background:#222;display:flex;align-items:center;justify-content:center;color:#888;font-weight:900;">${p.name.charAt(0)}</div>`;
            }
            return { isMe: false, id: p.id, name: p.name, realName: p.realName || p.name, persona: p.persona || '神秘角色', avatarHtml: finalAva };
        });
        return Promise.all(asyncPlayers);
    }

    // ==========================================
    // 渲染游戏主界面
    // ==========================================
    renderCustomGameUI() {
        const style = this.cgConfig.script.visualStyle;
        const bgClass = 'cg-app-bg';

        this.appDiv.innerHTML = `
            <div class="cg-game-header">
                <button style="background:none; border:none; color:#666; font-size:16px; cursor:pointer;" id="cgGameQuitBtn"><i class="fas fa-chevron-left"></i></button>
                <div class="cg-game-title">${this.cgConfig.script.name}</div>
                <div style="display:flex; gap:8px;">
                    <button id="cgSaveBtn" style="background:#1a1a1a; border:1px solid #333; color:#888; padding:5px 10px; border-radius:4px; font-size:11px; cursor:pointer;"><i class="fas fa-save"></i> 存档</button>
                    <button id="cgEndBtn" style="background:#1a1a1a; border:1px solid #2a1a1a; color:#a94442; padding:5px 10px; border-radius:4px; font-size:11px; cursor:pointer;">结算</button>
                </div>
            </div>

            <div class="cg-game-log ${bgClass}" id="cgStoryLog"></div>

            <div class="cg-game-actions" id="cgActionPanel">
                <div id="cgStatusHint" style="text-align:center; color:#555; font-size:12px;">
                    <i class="fas fa-circle-notch fa-spin"></i> 世界正在构建...
                </div>
            </div>
        `;

        document.getElementById('cgGameQuitBtn').onclick = () => {
            if(confirm('离开前建议先点击存档按钮。确定要离开吗？')) this.showCustomGameSetup();
        };

        document.getElementById('cgSaveBtn').onclick = () => this.saveCGProgress();
        document.getElementById('cgEndBtn').onclick = () => {
            if(confirm('确定要结束并进行记忆结算吗？')) this.finishCustomGame();
        };
    }

    // ==========================================
    // 开场白生成
    // ==========================================
    async triggerCGOpening() {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            this.addCGStoryLog(this.cgFormatContent('你来到了一个陌生的世界。一切都才刚刚开始...'));
            this.enableCGInteraction();
            return;
        }

        const script = this.cgConfig.script;
        const npcInfos = this.cgState.players.filter(p=>!p.isMe).map(p=>`角色：${p.realName}，性格：${p.persona}`).join('\n');
        const myInfo = `玩家身份：${script.userIdentity || '旅行者'}。背景：${script.userBackground || '一个普通人'}`;

        const prompt = `你是一个顶级的沉浸式文字冒险游戏引擎。
【世界观】：${script.worldBg}
【基调】：${script.tone}
【玩家设定】：${myInfo}
【在场NPC角色】：${npcInfos}
【AI陪伴模式】：${script.companionStyle || '忠诚的同行者'}

请你生成这个故事的开篇第一幕。需要：
1. 对世界进行氛围化的环境描写
2. 引入玩家角色让其自然出场
3. 如果有NPC让他们以符合人设的方式登场
4. 在结尾留一个悬念或选择点让玩家想要继续

【人称要求】：描写玩家时用${script.userPOV}；描写NPC/旁白用${script.rolePOV}。
【字数】：${script.customWordCount}字左右。

${this.cgGetFormatInstruction()}`;

        try {
            const res = await window.API.callAI([{role:'system', content:'你是一个沉浸式文字冒险引擎只输出纯JSON。'}, {role:'user', content: prompt}], apiConfig);
            const parsed = this.cgParseAIResponse(res);
            this.cgState.currentEventContext.push({role:'assistant', content: parsed.plot});
            if(parsed.summary) this.cgState.roundSummaries.push(`[开篇] ${parsed.summary}`);
            this.addCGStoryLog(this.cgFormatContent(parsed.plot));
        } catch(e) {
            this.addCGStoryLog(this.cgFormatContent('世界在你面前缓缓展开。微风拂过你的脸庞空气中弥漫着陌生而新鲜的气息...'));
        }

        this.enableCGInteraction();
    }

    // ==========================================
    // 启用交互面板
    // ==========================================
    enableCGInteraction() {
        const panel = document.getElementById('cgActionPanel');
        if (!panel) return;

        panel.innerHTML = `
            <textarea id="cgUserInput" class="cg-game-input" placeholder="描述你的行动、对话、或想要探索的方向..."></textarea>
            <div class="cg-game-btns">
                <button class="cg-btn-secondary" id="btnCGSend" style="flex:2; display:flex; align-items:center; justify-content:center; gap:6px; color:#ccc; border-color:#444;">
                    <i class="fas fa-paper-plane"></i> 行动
                </button>
                <button class="cg-btn-secondary" id="btnCGAuto" style="flex:1; display:flex; align-items:center; justify-content:center; gap:4px; font-size:11px;">
                    <i class="fas fa-forward"></i> AI推进
                </button>
            </div>
        `;

        document.getElementById('btnCGSend').onclick = () => {
            const v = document.getElementById('cgUserInput').value.trim();
            if(!v) return alert('请描述你的行动。');
            document.getElementById('cgUserInput').value = '';
            this.handleCGUserAction(v);
        };

        document.getElementById('btnCGAuto').onclick = () => {
            this.handleCGUserAction('[玩家沉默观察周围的情况让事件自行发展]');
        };
    }

    // ==========================================
    // 处理用户行动
    // ==========================================
    async handleCGUserAction(actionText) {
        // 上屏
        this.addCGStoryLog(this.cgFormatUserAction(actionText));
        this.cgState.currentEventContext.push({role:'user', content: actionText});
        this.cgState.totalPlot += `\n[玩家行动] ${actionText}`;
        this.cgState.roundCounter++;

        // 禁用面板
        const panel = document.getElementById('cgActionPanel');
        panel.innerHTML = `<div style="text-align:center; color:#555; font-size:12px; padding:15px;"><i class="fas fa-circle-notch fa-spin"></i> 世界在回应你的行动...</div>`;

        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if (!apiConfig.chatApiKey) {
            this.addCGStoryLog(this.cgFormatContent('你的行动引发了连锁反应...周围的世界开始发生微妙的变化。'));
            this.enableCGInteraction();
            return;
        }

        const script = this.cgConfig.script;
        const npcInfos = this.cgState.players.filter(p=>!p.isMe).map(p=>`【${p.realName}】性格：${p.persona}`).join('\n');

        // 获取最近5条上下文
        const recentCtx = this.cgState.currentEventContext.slice(-6).map(c => `${c.role==='user'?'[玩家]':'[世界]'}: ${c.content}`).join('\n');

        // 获取记忆摘要
        let memBlock = '';
        if(this.cgState.roundSummaries.length > 0) {
            memBlock = `【已发生的关键剧情记忆（必须保持连贯！）】：\n${this.cgState.roundSummaries.slice(-10).map((s,i)=>`${i+1}. ${s}`).join('\n')}`;
        }

        // 读取外部QQ记忆
        let extMem = '';
        try {
            if (script && window.QQApp && window.QQApp.store) {
                const qqData = window.QQApp.store.get();
                const memList = this.cgState.players.filter(p=>!p.isMe).map(p => {
                    const f = (qqData.friends||[]).find(x=>x.id===p.id);
                    if(f && f.memory && f.memory.summary) return `【${p.realName}的真实关系背景】：${f.memory.summary}`;
                    return null;
                }).filter(Boolean);
                if(memList.length > 0) extMem = `\n【外部跨维羁绊记忆】：\n${memList.join('\n')}\n`;
            }
        } catch(e){}

        let wordInstruction = '';
        if (script.customWordCount >= 500) {
            wordInstruction = `【长篇爆破指令】：必须写满至少 ${script.customWordCount} 个汉字！细腻地拆解每一个微表情、环境细节、心理活动。`;
        } else {
            wordInstruction = `字数控制在 ${script.customWordCount} 字左右。`;
        }

        const prompt = `你是沉浸式文字冒险引擎。
【世界观】：${script.worldBg}
【基调】：${script.tone}
【NPC角色档案（必须100%遵守人设）】：
${npcInfos}
${extMem}
${memBlock}

【实时上下文】：
${recentCtx}

【玩家刚才的行动】：${actionText}

【指令】：
根据玩家的行动推进剧情。要求：
1. 世界对玩家行动做出合理且有趣的反应
2. NPC要根据各自人设做出符合性格的回应
3. 描写环境变化、感官细节
4. 在结尾自然地留出玩家可以继续行动的空间
5. 如果剧情中出现了任何特殊载体（论坛帖子、手机消息、电子屏幕、信件、日记、广播等）请在JSON的embeds数组中标注出来

【人称】：玩家用${script.userPOV}；NPC/旁白用${script.rolePOV}。
${wordInstruction}
【防超雄指令】：角色行为必须符合人设禁止无逻辑暴怒。

${this.cgGetFormatInstruction()}`;

        try {
            const res = await window.API.callAI([{role:'system', content:'你是沉浸式文字冒险引擎只输出纯JSON。'}, {role:'user', content: prompt}], apiConfig);
            const parsed = this.cgParseAIResponse(res);
            this.cgState.currentEventContext.push({role:'assistant', content: parsed.plot});
            this.cgState.totalPlot += `\n[世界回应] ${parsed.summary || parsed.plot.substring(0,30)}`;
            if(parsed.summary) this.cgState.roundSummaries.push(`[R${this.cgState.roundCounter}] ${parsed.summary}`);

            this.addCGStoryLog(this.cgFormatContent(parsed.plot, parsed.embeds));
        } catch(e) {
            this.addCGStoryLog(this.cgFormatContent('一阵奇怪的静默...世界似乎在消化你的行动。远处传来了模糊的声响。'));
        }

        this.enableCGInteraction();
    }

    // ==========================================
    // 美化渲染系统
    // ==========================================
    cgGetFormatInstruction() {
        return `【输出格式（绝对不允许使用markdown！必须是纯JSON！）】：
{
  "plot": "完整的剧情正文",
  "summary": "200到500字的详细总结（必须包含：发生了什么关键事件、角色做了什么反应、情感氛围如何变化、留下了什么悬念。绝对不能只写一句话！）",
  "embeds": [
    {"type": "forum_post", "username": "发帖者名", "title": "帖子标题", "content": "帖子正文", "replies": [{"username":"回复者","content":"回复内容"}]},
    {"type": "wx_msg", "sender": "发送者名", "content": "消息内容", "isSelf": false},
    {"type": "terminal", "tag": "标签", "content": "终端显示内容"},
    {"type": "letter", "from": "寄信人", "content": "信件正文"},
    {"type": "diary", "date": "日期", "content": "日记正文"},
    {"type": "broadcast", "content": "广播内容"},
    {"type": "screen", "header": "屏幕标题", "content": "屏幕显示内容"},
    {"type": "note", "label": "标签", "content": "便签内容"}
  ]
}
embeds数组可以为空。只有当剧情中自然出现了这些载体时才填入对应的embed对象。
⚠️ summary字段是核心记忆源必须写得足够详细（200-500字）！后续的记忆系统完全依赖这个字段来还原剧情！`;
    }

    cgParseAIResponse(rawRes) {
        try {
            const cleanStr = rawRes.replace(/```json/g,'').replace(/```/g,'').trim();
            const obj = JSON.parse(cleanStr);
            return { plot: obj.plot || rawRes, summary: obj.summary || '', embeds: obj.embeds || [] };
        } catch(e) {
            return { plot: rawRes.trim(), summary: rawRes.substring(0, 15) + '...', embeds: [] };
        }
    }

    cgFormatContent(plotText, embeds = []) {
        const style = this.cgConfig.script.visualStyle;
        let html = '';

        // 先渲染嵌入式美化组件
        if (embeds && embeds.length > 0) {
            embeds.forEach(embed => {
                html += this.cgRenderEmbed(embed);
            });
        }

        // 再渲染主要正文
        if (style === '论坛体') {
            html += `<div class="cg-novel-block"><div class="cg-novel-text">${plotText.replace(/\n/g,'<br>')}</div></div>`;
        } else if (style === '微信消息体') {
            html += `<div class="cg-novel-block" style="border-left-color:#2a2a2a;"><div class="cg-novel-text" style="text-indent:0; font-family:'PingFang SC',sans-serif; font-size:14px; line-height:1.7;">${plotText.replace(/\n/g,'<br>')}</div></div>`;
        } else if (style === '电子显示屏体') {
            html += `<div class="cg-terminal-block"><div class="cg-terminal-header"><span class="tag">narrative output</span><span class="status">active</span></div><div class="cg-terminal-text">${plotText.replace(/\n/g,'<br>')}<span class="cg-terminal-cursor"></span></div></div>`;
        } else {
            html += `<div class="cg-novel-block"><div class="cg-novel-text">${plotText.replace(/\n/g,'<br>')}</div></div>`;
        }

        // 总结标记
        return html;
    }

    cgRenderEmbed(embed) {
        if (!embed || !embed.type) return '';

        switch(embed.type) {
            case 'forum_post': {
                let repliesHTML = '';
                if (embed.replies && embed.replies.length > 0) {
                    repliesHTML = embed.replies.map((r, i) => `
                        <div class="cg-forum-post" style="margin:8px 0 8px 15px; border-left:2px solid #222;">
                            <div class="cg-forum-header"><span class="username">${r.username || '匿名'}</span><span class="floor">${i+2}L</span></div>
                            <div class="cg-forum-body" style="font-size:13px;">${r.content}</div>
                        </div>
                    `).join('');
                }
                return `
                    <div class="cg-forum-title-bar"><h3>${embed.title || '无标题'}</h3><div class="sub">发帖人：${embed.username || '匿名'}</div></div>
                    <div class="cg-forum-post">
                        <div class="cg-forum-header"><span class="username">${embed.username || '匿名'}</span><span class="floor">1L</span><span class="time">刚刚</span></div>
                        <div class="cg-forum-body">${embed.content || ''}</div>
                        <div class="cg-forum-footer"><span>👍 ${Math.floor(Math.random()*50)}</span><span>💬 ${(embed.replies||[]).length}</span><span>⭐ 收藏</span></div>
                    </div>
                    ${repliesHTML}
                `;
            }
            case 'wx_msg': {
                const isSelf = embed.isSelf;
                return `
                    <div class="cg-wx-container">
                        <div class="cg-wx-msg ${isSelf ? 'self' : ''}">
                            <div class="cg-wx-avatar">${(embed.sender||'?').charAt(0)}</div>
                            <div>
                                <div class="cg-wx-name" style="${isSelf?'text-align:right':''}">${embed.sender || '未知'}</div>
                                <div class="cg-wx-bubble">${embed.content || ''}</div>
                            </div>
                        </div>
                    </div>
                `;
            }
            case 'terminal': {
                return `
                    <div class="cg-terminal-block">
                        <div class="cg-terminal-header"><span class="tag">${embed.tag || 'system'}</span><span class="status">online</span></div>
                        <div class="cg-terminal-text"><span class="cg-terminal-prompt">${embed.content || ''}</span><span class="cg-terminal-cursor"></span></div>
                    </div>
                `;
            }
            case 'letter': {
                return `
                    <div class="cg-embed-letter">
                        <div class="from">From: ${embed.from || '未知寄信人'}</div>
                        <div class="body">${embed.content || ''}</div>
                    </div>
                `;
            }
            case 'diary': {
                return `
                    <div class="cg-embed-diary">
                        <div class="date">${embed.date || '某日'}</div>
                        <div class="entry">${embed.content || ''}</div>
                    </div>
                `;
            }
            case 'broadcast': {
                return `<div class="cg-embed-broadcast"><div class="text">📡 ${embed.content || ''}</div></div>`;
            }
            case 'screen': {
                return `
                    <div class="cg-embed-screen">
                        <div class="screen-header">${embed.header || 'DISPLAY'}</div>
                        <div class="screen-content">${embed.content || ''}</div>
                    </div>
                `;
            }
            case 'note': {
                return `
                    <div class="cg-embed-note">
                        <div class="label">${embed.label || 'NOTE'}</div>
                        <div class="content">${embed.content || ''}</div>
                    </div>
                `;
            }
            default: return '';
        }
    }

    cgFormatEmbed(type, label, content) {
        switch(type) {
            case 'broadcast': return `<div class="cg-embed-broadcast"><div class="text">📡 ${content}</div></div>`;
            default: return `<div class="cg-embed-note"><div class="label">${label}</div><div class="content">${content}</div></div>`;
        }
    }

    cgFormatUserAction(text) {
        const style = this.cgConfig.script.visualStyle;
        if (style === '微信消息体') {
            return `
                <div class="cg-wx-container">
                    <div class="cg-wx-msg self">
                        <div class="cg-wx-avatar" style="background:#2d5a27; color:#4CAF50;">我</div>
                        <div>
                            <div class="cg-wx-name" style="text-align:right;">我</div>
                            <div class="cg-wx-bubble">${text}</div>
                        </div>
                    </div>
                </div>
            `;
        } else if (style === '电子显示屏体') {
            return `
                <div class="cg-terminal-block" style="border-color:#333;">
                    <div class="cg-terminal-header"><span class="tag">user input</span></div>
                    <div class="cg-terminal-text" style="color:#ccc;"><span class="cg-terminal-prompt">${text}</span></div>
                </div>
            `;
        } else if (style === '论坛体') {
            return `
                <div class="cg-forum-post" style="border-color:#333;">
                    <div class="cg-forum-header"><span class="username" style="color:#ccc;">我</span><span class="floor">行动</span></div>
                    <div class="cg-forum-body" style="color:#e0e0e0;">${text}</div>
                </div>
            `;
        } else {
            return `
                <div style="margin:15px 0; padding:12px 18px; border-right:2px solid #444; text-align:right;">
                    <div style="color:#999; font-size:14px; line-height:1.8; font-family:'Noto Serif SC',serif; letter-spacing:0.5px;">${text}</div>
                </div>
            `;
        }
    }

    // ==========================================
    // 存档系统
    // ==========================================
    saveCGProgress() {
        // 🔴 防御性检查：确保核心配置对象存在
        if (!this.cgConfig || !this.cgConfig.script || !this.cgConfig.script.id) {
            // 尝试从 cgState 中的 scriptId 进行紧急恢复
            if (this.cgState && this.cgState.scriptId) {
                const savedScripts = JSON.parse(localStorage.getItem('CGSavedScripts') || '[]');
                const matchedScript = savedScripts.find(s => s.id === this.cgState.scriptId);
                if (matchedScript) {
                    this.cgConfig = { script: matchedScript, players: [] };
                } else {
                    window.Utils?.showToast('❌ 存档失败：找不到对应的世界设定数据。');
                    return;
                }
            } else {
                window.Utils?.showToast('❌ 存档失败：游戏状态异常请重新进入。');
                return;
            }
        }

        const logBox = document.getElementById('cgStoryLog');
        const saveObj = {
            ...this.cgState,
            savedLogHTML: logBox ? logBox.innerHTML : ''
        };

        try {
            const jsonStr = JSON.stringify(saveObj);
            localStorage.setItem('CGSave_' + this.cgConfig.script.id, jsonStr);
        } catch(e) {
            // 🔴 防止存档内容过大导致 localStorage 写入失败（比如日志HTML极长时）
            if (e.name === 'QuotaExceededError' || e.code === 22) {
                // 裁剪日志HTML保留最近的内容后重试
                const trimmedSaveObj = {
                    ...this.cgState,
                    savedLogHTML: logBox ? logBox.innerHTML.slice(-50000) : '' // 只保留最后约50KB
                };
                try {
                    localStorage.setItem('CGSave_' + this.cgConfig.script.id, JSON.stringify(trimmedSaveObj));
                    window.Utils?.showToast('⚠️ 存档成功但部分早期日志因空间不足被裁剪。');
                } catch(e2) {
                    window.Utils?.showToast('❌ 存储空间已满无法保存存档。请清理浏览器缓存后重试。');
                    return;
                }
            } else {
                window.Utils?.showToast('❌ 存档写入异常：' + e.message);
                return;
            }
        }

        // 更新脚本的hasSaveData标志
        let ss = JSON.parse(localStorage.getItem('CGSavedScripts') || '[]');
        const idx = ss.findIndex(s => s.id === this.cgConfig.script.id);
        if(idx >= 0) { ss[idx].hasSaveData = true; localStorage.setItem('CGSavedScripts', JSON.stringify(ss)); }

        window.Utils?.showToast('✅ 世界状态已冻结保存。');
    }


    // ==========================================
    // 终场结算与记忆植入
    // ==========================================
    async finishCustomGame() {
        const totalSum = this.cgState.roundSummaries.length;

        this.addCGStoryLog(this.cgFormatEmbed('broadcast', 'SYSTEM', '世界的轮廓正在逐渐模糊...记忆碎片开始凝聚...'));

        const panel = document.getElementById('cgActionPanel');
        if(panel) panel.innerHTML = `<div style="text-align:center; color:#666; padding:20px; font-size:12px;"><i class="fas fa-spinner fa-spin"></i> 正在将 ${totalSum} 段冒险记忆高压压缩...</div>`;

        let epicMemory = `我们在一个名为"${this.cgConfig.script.name}"的世界里展开了一段难忘的冒险。`;

        if (window.QQApp && window.QQApp.store) {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
            if (apiConfig.chatApiKey && totalSum > 0) {
                const sl = this.cgState.roundSummaries.map((s,i)=>`${i+1}. ${s}`).join('\n');
                const prompt = `我们刚刚结束了一场沉浸式文字冒险游戏。
世界观：${this.cgConfig.script.name}（${this.cgConfig.script.tone}风格）。
世界背景：${this.cgConfig.script.worldBg}

经历的所有关键事件详细记录（共${totalSum}段）：
${sl}

【你的任务】：
请将以上所有事件提炼成一段200-400字的第一人称深度回忆录。
要求：
1. 必须使用第一人称叙事（"在那个叫${this.cgConfig.script.name}的世界里..."）
2. 必须详细描述3-5个最关键的剧情转折点和高光时刻
3. 必须提到参与的每个角色及其在冒险中的表现
4. 必须描述情感变化（从开始到结束心态有什么转变）
5. 字数不少于200字不超过400字
6. 不要Markdown直接输出正文！`;

                try {
                    const res = await window.API.callAI([{role:'system',content:'你是一个擅长提炼史诗级回忆的记忆大师。'},{role:'user',content:prompt}], apiConfig);
                    const trimmed = res.replace(/^["']|["']$/g,'').replace(/```/g,'').trim();
                    if(trimmed && trimmed.length > 50) epicMemory = trimmed;
                } catch(e) {
                    console.error('自定义文游终场总结API失败:', e);
                }
            }

            // 🔴 核心修复：正确写入记忆到所有必要的存储位置
            const npcs = this.cgState.players.filter(p=>!p.isMe);
            window.QQApp.store.update((data) => {
                const curAccId = data.currentAccountId || 'acc_default';

                npcs.forEach(ff => {
                    const matched = data.friends.find(xx => xx.id === ff.id);
                    if(!matched) return;

                    const memTag = `[冒险回忆：${this.cgConfig.script.name}] ${epicMemory}`;

                    // ===== 写入位置1：角色全局记忆 =====
                    if(!matched.memory) matched.memory = {};
                    matched.memory.summary = (matched.memory.summary||'') + `\n• ${memTag}`;

                    // ===== 写入位置2：面具分区独立记忆（核心修复） =====
                    if(!data.accountFriendData) data.accountFriendData = {};
                    if(!data.accountFriendData[curAccId]) data.accountFriendData[curAccId] = {};
                    if(!data.accountFriendData[curAccId][ff.id]) data.accountFriendData[curAccId][ff.id] = {};
                    const afd = data.accountFriendData[curAccId][ff.id];
                    if(!afd.memory) afd.memory = { summary: '' };
                    afd.memory.summary = (afd.memory.summary || '') + `\n• ${memTag}`;

                    // ===== 写入位置3：正式聊天记录（让用户打开聊天能看到） =====
                    if(!data.messages[ff.id]) data.messages[ff.id] = [];
                    data.messages[ff.id].push({
                        id: Date.now() + Math.random(),
                        senderId: ff.id,
                        senderName: ff.realName || ff.name,
                        content: `🌐 [在"${this.cgConfig.script.name}"的世界里回来后...] ${epicMemory.substring(0, 150)}...`,
                        type: 'text',
                        timestamp: Date.now(),
                        status: 'normal'
                    });

                    // ===== 写入位置4：好感度提升 =====
                    if(matched.favorability) {
                        matched.favorability.score = Math.min(100, matched.favorability.score + 10);
                        if(!matched.favorability.history) matched.favorability.history = [];
                        matched.favorability.history.unshift({
                            id:Date.now(), timestamp:Date.now(), change:10,
                            currentScore:matched.favorability.score, relation:matched.favorability.relation,
                            attitude:'对你产生了深厚的冒险羁绊', reason:`在"${this.cgConfig.script.name}"世界中并肩作战`, type:'auto'
                        });
                    }
                    // 面具分区好感度同步
                    if(afd.favorability) {
                        afd.favorability.score = Math.min(100, (afd.favorability.score || 50) + 10);
                        if(!afd.favorability.history) afd.favorability.history = [];
                        afd.favorability.history.unshift({
                            id:Date.now(), timestamp:Date.now(), change:10,
                            currentScore:afd.favorability.score, relation:afd.favorability?.relation || '朋友',
                            attitude:'冒险羁绊', reason:`自定义文游共同冒险`, type:'auto'
                        });
                    }
                });
            });
            if(window.Utils) window.Utils.showToast('🌐 冒险记忆已刻入角色灵魂深处！');
        }

        if(panel) panel.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:10px; width:100%;">
                <div class="cg-setup-card" style="border-left:2px solid #666;">
                    <div class="cg-setup-label">最终记忆归档</div>
                    <div style="color:#999; font-size:13px; line-height:1.6;">${epicMemory}</div>
                </div>
                <div style="display:flex; gap:8px;">
                    <button class="cg-btn-secondary" id="btnCGSaveAndLeave" style="flex:1;">保存存档并离开</button>
                    <button class="cg-btn-primary" id="btnCGLeave" style="flex:1;">返回大厅</button>
                </div>
            </div>
        `;

        document.getElementById('btnCGSaveAndLeave').onclick = () => { this.saveCGProgress(); this.openLobby(); };
        document.getElementById('btnCGLeave').onclick = () => this.openLobby();
    }

    // ==========================================
    // 日志护航
    // ==========================================
    addCGStoryLog(htmlContent) {
        const logBox = document.getElementById('cgStoryLog');
        if (!logBox) return;
        const fg = document.createElement('div');
        fg.innerHTML = htmlContent;
        while (fg.firstChild) { logBox.appendChild(fg.firstChild); }
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 100);
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 300);
        setTimeout(() => { if(logBox) logBox.scrollTop = logBox.scrollHeight; }, 600);
    }


} // 🌟 整个大阶级类在这里光荣闭幕！


// ===================================
// 启动挂载
// ===================================
setTimeout(() => {
    window.GameLobbyApp = new GameLobbyApp();
}, 2000);
