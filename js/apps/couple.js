/* ============================================
   COUPLE APP - 完整重写 v2
   8000+字生成 / iCity照片墙 / 日记本UI / AI宠物 / 双模式贴贴
   ============================================ */
// ===== 美观弹窗（替代原生alert） =====
function cpModal(title, content, onClose) {
    const existing = document.querySelector('.cp-modal-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'cp-modal-overlay';
    overlay.innerHTML = `
        <div class="cp-modal-box">
            <div class="cp-modal-title">${title}</div>
            <div class="cp-modal-content">${content}</div>
            <button class="cp-modal-btn">好的</button>
        </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('.cp-modal-btn').onclick = () => {
        overlay.remove();
        if (onClose) onClose();
    };
    overlay.onclick = (e) => {
        if (e.target === overlay) {
            overlay.remove();
            if (onClose) onClose();
        }
    };
}

function cpConfirm(title, content) {
    return new Promise(resolve => {
        const existing = document.querySelector('.cp-modal-overlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.className = 'cp-modal-overlay';
        overlay.innerHTML = `
            <div class="cp-modal-box">
                <div class="cp-modal-title">${title}</div>
                <div class="cp-modal-content">${content}</div>
                <div class="cp-modal-btns">
                    <button class="cp-modal-btn cp-modal-cancel">取消</button>
                    <button class="cp-modal-btn cp-modal-confirm">确定</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        overlay.querySelector('.cp-modal-cancel').onclick = () => { overlay.remove(); resolve(false); };
        overlay.querySelector('.cp-modal-confirm').onclick = () => { overlay.remove(); resolve(true); };
    });
}

// ===== 宠物预设反应（无API时fallback） =====
const PET_DEFAULTS = {
    cat: {
        emoji: '🐱',
        reactions: {
            head: ['喵~眯起了眼睛发出呼噜声小脑袋不自觉地往你掌心蹭了蹭耳朵微微颤动着尾巴尖轻轻卷起整只猫像是一团融化的奶油慢慢瘫在你手边。', '歪头蹭了蹭你的手掌喉咙里滚出细碎的呼噜声前爪轻轻搭上你的手腕像是在说别走。', '耳朵微微抖动很舒服的样子慢慢把脑袋的重量全都交给了你的掌心呼噜声从小变大。'],
            chin: ['仰起小脑袋呼噜声变大了整个下巴的重量都压在你指尖上眼睛眯成两条细缝前爪在空气里轻轻揉搓。', '满足地闭上眼享受脑袋微微侧转帮你找到最舒服的角度嘴角似乎在微笑。', '把下巴送过来要你继续喉咙深处发出绵长的震动尾巴慵懒地在身后画着圈。'],
            belly: ['翻身挠了你一下！不许摸！后腿蹬蹬蹬踢了你好几下但又没有真的用力眼睛里满是纠结——想被摸但又不想承认。', '警觉地看了你一眼...不太情愿地没有翻身但肚子上的毛炸了起来尾巴紧张地拍打着地面。', '炸毛了！但还是翻了个身四只爪子悬在空中微微抖动用那种又想拒绝又舍不得的眼神看着你。'],
            tail: ['尾巴甩了甩有点不开心回头用那种"你在干嘛"的眼神盯着你看了三秒然后尾巴末端不情不愿地卷了卷。', '回头瞪了你一眼尾巴像弹簧一样弹开整只猫挪了挪屁股拉开一点距离表示抗议。', '尾巴炸毛了！蹭地一下跳起来转过身用屁股对着你以示不满但过了几秒又偷偷回头看你有没有在看它。'],
            back: ['弓起身子蹭了蹭你脊背在你掌心下柔软地起伏然后整只猫像面条一样舒展开来。', '舒服地伸了个懒腰前爪使劲往前够后背拱成一座小桥然后又塌下去发出满足的叹息。', '呼噜呼噜~满足地趴下把四只爪子收到身体下面变成一个完美的面包猫偶尔抬起眼皮确认你还在。']
        },
        feed: ['开心地吃了起来尾巴翘得高高的小脑袋埋在碗里发出咔嚓咔嚓的声音吃到好吃的还会甩甩耳朵。', '嗅了嗅然后大口吃掉吃的时候偶尔抬头看你一眼像是在说这个不错然后又低头猛吃。', '吃完舔了舔嘴巴意犹未尽地围着碗转了两圈然后坐到你脚边开始洗脸胡须上还沾着碎渣。'],
        bath: ['疯狂挣扎！喵喵叫着不要洗澡！前爪紧紧扒住浴缸边缘后腿蹬出一片水花用那种被全世界抛弃的眼神看着你。', '委屈地缩成一团眼巴巴看着你全身的毛贴在身上露出瘦小的身体不停地发出细小的呜咽。', '洗完后甩了你一脸水然后气鼓鼓地跑了躲在角落里疯狂舔毛时不时回头瞪你一眼——这笔账先记着！'],
        events: ['猫咪把桌上的杯子推了下去！碎了...它蹲在桌边低头看了看碎片然后面无表情地转身走了——完全没有负罪感。', '猫咪钻进了纸箱死活不出来了只露出两只发光的眼睛和一截甩来甩去的尾巴你一伸手就被轻轻拍了一下。', '猫咪给你叼来了一只袜子骄傲地放在你面前然后退后两步尾巴翘得像旗杆一样等你夸奖。', '猫咪趴在键盘上打了一串乱码屏幕上出现了一堆无意义的符号它心满意足地翻了个身继续躺着。']
    },
    dog: {
        emoji: '🐶',
        reactions: {
            head: ['汪！尾巴疯狂摇摆！整个屁股都跟着一起扭舌头伸出来呼哧呼哧喘着气眼睛亮晶晶地盯着你像是看到了全世界最好的人。', '开心地舔了舔你的手然后又舔了舔口水糊了你一手但你看它那个开心的样子完全生不起气来。', '闭上眼哼哼~好舒服把脑袋的全部重量都靠在你掌心上尾巴在身后缓缓摆动像是给幸福打着节拍。'],
            chin: ['安静地趴下来享受前爪交叠把下巴搁上去偶尔长长叹一口气表示满足耳朵耷拉下来整个狗都软了。', '舒服地叹了口气翻出肚皮引导你往下摸用那种"来嘛再往下一点"的眼神看着你。', '把头搁在你手上一脸满足尾巴轻轻拍着地面鼻头湿润温热地蹭着你的手腕。'],
            belly: ['四脚朝天要你继续摸！后腿不自觉地开始蹬空气嘴角上扬露出牙齿那个表情只能用"狗生巅峰"来形容。', '尾巴拍打着地面好开心肚皮在你手下起伏四只爪子悬在空中偶尔抖一抖整只狗像通了电一样。', '幸福地眯起了眼嘴角上扬你摸到某个位置时后腿疯狂蹬了起来好像有个隐形的开关被你找到了。'],
            tail: ['回头看着你尾巴摇得更欢了整个后半身都在跟着甩站都站不稳差点把自己甩倒。', '开心地转了一圈又一圈追着自己的尾巴转了三圈才停下来晕乎乎地撞到了墙上。', '汪汪汪！停不下来！尾巴像装了马达一样疯转兴奋得前爪离地蹦了好几下。'],
            back: ['舒服地摇着尾巴身体慢慢下沉最后整个摊在地上变成一张毛茸茸的地毯。', '趴下来享受你的抚摸脊背在你手下微微拱起又落下发出满足的鼻音。', '开心地蹦了一下然后转身用鼻子拱你的手——意思是别停继续摸！']
        },
        feed: ['狼吞虎咽吃完了！碗都舔干净了还在舔整个碗被舌头推着在地上转圈一粒都不剩。', '摇着尾巴开心地吃吃两口就抬头看你一眼再吃两口再看你一眼好像怕你趁它吃饭偷偷溜走。', '吃完还眼巴巴地看着你还想要...坐在碗旁边用那种"我是不是还可以再吃一点点"的眼神施展攻势。'],
        bath: ['在浴缸里开心地玩水溅你一身前爪拍着水面哗啦哗啦完全忘记这是在洗澡以为是在游泳。', '甩了你一身水还冲你笑你刚擦完脸它又甩一次来来回回你也全湿了。', '洗完香喷喷的~ 到处跑着炫耀在沙发上滚了两圈在床上蹭了三下在地毯上打了个滚。'],
        events: ['狗子叼来了你的拖鞋骄傲地摇尾巴放在你面前虽然另一只鞋不知去向了但它觉得自己功德圆满。', '狗子在阳台上挖花盆的土鼻子上全是泥巴被发现后心虚地摇了两下尾巴——那个表情分明在说"不是我干的"。', '狗子追着自己尾巴转了20圈，最后晕得一头撞上了沙发腿躺在地上傻乎乎地吐着舌头。', '狗子趴在门口等你你一出现就像一颗毛茸茸的炮弹扑过来前爪搭在你身上使劲嗅你。']
    },
    custom: {
        emoji: '🐾',
        reactions: {
            head: ['开心地蹭了蹭你~耳朵微微抖动发出舒服的声音身体放松地靠过来享受你的抚摸。', '眯起眼享受全身的毛发在你指尖下柔软地起伏信任地把自己交给了你。', '发出满足的声音脑袋往你掌心蹭了蹭找到最舒服的角度不想让你停下来。'],
            chin: ['舒服地仰起头喉咙里发出细碎的满足声享受着你的每一次触碰。', '安静地享受慢慢闭上了眼睛把全部重量交给你的手掌。', '靠过来还想要用鼻子轻轻拱你的手暗示你继续。'],
            belly: ['翻了个身~有点紧张但还是信任地露出了柔软的肚皮偶尔偷看你一眼。', '有点害羞地扭了一下但没有躲开反而慢慢放松下来。', '信任地露出肚皮四肢在空气中微微舒展表情柔软又满足。'],
            tail: ['甩了甩尾巴看了你一眼表情有点复杂——不太喜欢但也没有真的生气。', '微微摆动有些敏感地缩了一下然后又伸开犹豫不决。', '表示有点不太喜欢身体微微侧转拉开了一点距离但还是没走远。'],
            back: ['舒服地伸展身体脊背在你手下柔软地起伏发出惬意的声音。', '靠近了你一点蹭了蹭你的腿表示亲近和信任。', '感觉很放松地趴着偶尔翻个身变换姿势呼吸变得均匀而安稳。']
        },
        feed: ['开心地吃起来~小口小口的但吃得很认真偶尔抬头看你一眼又低头继续。', '吃得很满足嘴角沾了一点碎渣也顾不上把碗里的食物一点点消灭干净。', '吃完看着你好像在说谢谢走过来蹭了蹭你的腿表达感谢。'],
        bath: ['安静地洗了个澡虽然有点紧张但是很乖偶尔抖一下身上的水珠。', '有点抗拒但还是接受了全程用那种"你欠我的"的眼神盯着你。', '洗完干干净净精神多了~毛发蓬松柔软还带着沐浴露的香味到处走。'],
        events: ['宠物在角落里打盹睡得很香偶尔翻个身爪子在空中微微抓动好像在做梦。', '宠物跟着你到处走寸步不离你去哪它去哪像个毛茸茸的小尾巴。', '宠物在玩自己的玩具咬了扔扔了追追了咬自己把自己玩得开心极了。']
    }
};

// ===== 便利贴颜色 =====
const STICKY_COLORS = ['#fff9c4', '#f8bbd0', '#c8e6c9', '#bbdefb', '#e1bee7', '#ffe0b2', '#b2dfdb', '#d1c4e9'];

// ===== 贴贴预设动作（扩展版） =====
const CUDDLE_ACTIONS = [
    { key: 'pat', label: '摸头', icon: '🫳', desc: '轻轻摸了摸TA的头' },
    { key: 'hold_hands', label: '牵手', icon: '🤝', desc: '牵起了TA的手' },
    { key: 'kiss_forehead', label: '额头吻', icon: '💋', desc: '在TA额头上轻轻落下一个吻' },
    { key: 'kiss', label: '亲亲', icon: '😘', desc: '亲了TA一下' },
    { key: 'cuddle', label: '靠靠', icon: '🥰', desc: '靠在了TA身上' },
    { key: 'hug', label: '抱抱', icon: '🤗', desc: '紧紧抱住了TA' },
    { key: 'back_hug', label: '背后抱', icon: '🫂', desc: '从背后轻轻环住了TA' },
    { key: 'pinch_cheek', label: '捏脸', icon: '😊', desc: '轻轻捏了捏TA的脸颊' },
    { key: 'tickle', label: '挠痒', icon: '🤭', desc: '悄悄伸手挠了TA的痒' },
    { key: 'interlock', label: '十指紧扣', icon: '💑', desc: '和TA十指紧扣在一起' },
    { key: 'lean', label: '头靠肩', icon: '😌', desc: '把头靠在了TA肩膀上' },
    { key: 'nose_boop', label: '碰鼻', icon: '👃', desc: '和TA鼻尖碰鼻尖' },
];

// ===== 天气选项 =====
const WEATHER_OPTIONS = ['☀️ 晴', '⛅ 多云', '🌧️ 雨', '❄️ 雪', '🌙 夜晚', '🌸 春风', '🍂 秋凉'];

// ===== 心情选项 =====
const MOOD_OPTIONS = ['😊 开心', '🥰 甜蜜', '😢 难过', '😤 生气', '🤔 思考', '😴 困困', '🥺 想你', '✨ 期待'];

/* ============================================
   CoupleStore - 数据保镖适配版
   ============================================ */
class CoupleStore {
    constructor() {
        this._cache = null;
        this.init();
    }

    async init() {
        // 初始化检查交给父类或入口这里确保 localStorage 有个骨架即可
        if (!localStorage.getItem('couple_data')) {
            localStorage.setItem('couple_data', JSON.stringify({
                currentPartnerId: null,
                relationships: {}
            }));
        }
    }

    // 🔴 核心修改：同步获取最新数据（包含QQ的基础数据）
    get() {
        return JSON.parse(localStorage.getItem('couple_data'));
    }

    // 🔴 核心修改：保存时触发影子同步
    set(data) {
        localStorage.setItem('couple_data', JSON.stringify(data));
        // 如果有 QQApp 实例通知其刷新（可选）
        if (window.QQApp) console.log('💕 情侣空间数据已同步');
    }

    update(fn) {
        const data = this.get();
        fn(data);
        this.set(data);
    }

    // 🔴 关键：获取 QQ 的好友和用户数据必须走保镖函数
    async getSystemData() {
        if (window.getLatestQQData) {
            return await window.getLatestQQData();
        }
        return JSON.parse(localStorage.getItem('qq_data') || '{"friends":[],"user":{}}');
    }
    // 🟢 多账号互通：获取当前QQ面具ID
    _getAccountId() {
        if (window.QQApp && window.QQApp.store && window.QQApp.store.getCurrentAccountId) {
            return window.QQApp.store.getCurrentAccountId();
        }
        return 'acc_default';
    }

    // 🟢 多账号互通：获取当前面具绑定的情侣ID
    getCurrentPartnerId() {
        const data = this.get();
        if (!data) return null;
        const accId = this._getAccountId();

        // 优先从按面具分区中读取
        if (data.currentPartnerByAccount && data.currentPartnerByAccount[accId]) {
            return data.currentPartnerByAccount[accId];
        }

        // 兜底：读取旧的全局字段（兼容未迁移的数据）
        return data.currentPartnerId || null;
    }

    // 🟢 多账号互通：设置当前面具绑定的情侣ID
    setCurrentPartnerId(partnerId) {
        this.update(d => {
            const accId = this._getAccountId();
            if (!d.currentPartnerByAccount) d.currentPartnerByAccount = {};
            d.currentPartnerByAccount[accId] = partnerId;
            // 同时更新旧字段保持向下兼容
            d.currentPartnerId = partnerId;
        });
    }

    getRel() {
        const data = this.get();
        const partnerId = this.getCurrentPartnerId();
        if (!partnerId) return null;
        return data.relationships[partnerId] || null;
    }


    updateRel(fn) {
        this.update(d => {
            const partnerId = this.getCurrentPartnerId();
            if (!partnerId) return;
            const r = d.relationships[partnerId];
            if (r) fn(r, d);
        });
    }


    createRelationship() {
        return {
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
            pronouns: { partner: '我', user: '你', novelChar: 'first', novelUser: 'second' },
            photos: []
        };
    }
}


// ===== 主应用 =====
class CoupleApp {
    constructor() {
        this.store = new CoupleStore();
        this._initDone = false;
        this._manageMode = {}; // {pageId: boolean}
    }

    // ========== 初始化 ==========
    _ensureInit() {
        if (this._initDone) return;
        this._initDone = true;
        this._injectStyles();
        this._ensureHTMLElements();
        this.initUI();
    }

    // ========== 注入CSS样式 ==========
    _injectStyles() {
        if (document.getElementById('cp-injected-styles')) return;
        const style = document.createElement('style');
        style.id = 'cp-injected-styles';
        style.textContent = `
            /* ========== 日记本样式 ========== */
            .cp-diary-book {
                background: linear-gradient(135deg, #fdf6e3 0%, #fef9ef 50%, #fdf6e3 100%);
                border: 1px solid #e8dcc8;
                border-radius: 12px;
                padding: 20px 24px 20px 36px;
                margin-bottom: 16px;
                position: relative;
                box-shadow: 2px 3px 12px rgba(139,119,90,0.10), inset 0 0 30px rgba(255,248,230,0.3);
                font-family: 'Noto Serif SC', 'STSong', 'SimSun', serif;
                overflow: hidden;
            }
            .cp-diary-book::before {
                content: '';
                position: absolute;
                left: 24px;
                top: 0;
                bottom: 0;
                width: 2px;
                background: #e74c3c;
                opacity: 0.35;
            }
            .cp-diary-book::after {
                content: '';
                position: absolute;
                left: 0;
                top: 0;
                bottom: 0;
                width: 24px;
                background: linear-gradient(90deg, #f0e6d2 0%, transparent 100%);
                border-radius: 12px 0 0 12px;
            }
            .cp-diary-book .diary-date-stamp {
                display: inline-block;
                background: #e74c3c;
                color: #fff;
                padding: 3px 10px;
                border-radius: 4px;
                font-size: 11px;
                margin-bottom: 8px;
                font-family: 'Arial', sans-serif;
                letter-spacing: 1px;
            }
            .cp-diary-book .diary-weather-mood {
                display: flex;
                gap: 8px;
                margin-bottom: 10px;
                font-size: 13px;
                color: #8b7b6a;
            }
            .cp-diary-book .diary-author-line {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-bottom: 12px;
            }
            .cp-diary-book .diary-author-av {
                width: 28px;
                height: 28px;
                border-radius: 50%;
                background-size: cover;
                background-position: center;
                border: 2px solid #e8dcc8;
            }
            .cp-diary-book .diary-author-name {
                font-size: 13px;
                color: #6b5b4a;
                font-weight: 600;
            }
            .cp-diary-book .diary-text {
                font-size: 14.5px;
                line-height: 2;
                color: #3a3028;
                white-space: pre-wrap;
                word-break: break-word;
                background-image: repeating-linear-gradient(transparent, transparent 31px, #e8dcc8 31px, #e8dcc8 32px);
                background-size: 100% 32px;
                padding-top: 2px;
                min-height: 128px;
            }
            .cp-diary-book .diary-comments-section {
                margin-top: 16px;
                padding-top: 12px;
                border-top: 1px dashed #d4c5b0;
            }
            .cp-diary-book .diary-comment-item {
                font-size: 12.5px;
                color: #6b5b4a;
                margin-bottom: 6px;
                padding-left: 8px;
                border-left: 2px solid #e8dcc8;
            }
            .cp-diary-book .diary-comment-input-row {
                display: flex;
                gap: 6px;
                margin-top: 8px;
            }
            .cp-diary-book .diary-comment-input-row input {
                flex: 1;
                border: 1px solid #d4c5b0;
                border-radius: 6px;
                padding: 6px 10px;
                font-size: 12px;
                background: rgba(255,255,255,0.5);
                outline: none;
            }
            .cp-diary-book .diary-comment-input-row button {
                padding: 6px 12px;
                border: none;
                border-radius: 6px;
                background: #e74c3c;
                color: #fff;
                font-size: 12px;
                cursor: pointer;
            }
            .cp-diary-lock {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 40px 20px;
                cursor: pointer;
                transition: all 0.3s;
            }
            .cp-diary-lock:hover { transform: scale(1.02); }
            .cp-diary-lock .lock-icon {
                font-size: 32px;
                margin-bottom: 10px;
                animation: cp-lock-wiggle 2s ease-in-out infinite;
            }
            @keyframes cp-lock-wiggle {
                0%,100% { transform: rotate(0deg); }
                25% { transform: rotate(-5deg); }
                75% { transform: rotate(5deg); }
            }
            .cp-diary-lock .lock-text {
                font-size: 13px;
                color: #a0937e;
                font-style: italic;
            }
            .cp-diary-actions-bar {
                display: flex;
                justify-content: flex-end;
                gap: 6px;
                margin-top: 10px;
            }
            .cp-diary-actions-bar button {
                padding: 4px 10px;
                border: 1px solid #d4c5b0;
                border-radius: 6px;
                background: transparent;
                color: #8b7b6a;
                font-size: 11px;
                cursor: pointer;
            }

            /* ========== 日记编辑器 ========== */
            .cp-diary-editor-overlay {
                position: fixed;
                inset: 0;
                background: rgba(0,0,0,0.5);
                z-index: 9999;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }
            .cp-diary-editor {
                background: linear-gradient(135deg, #fdf6e3, #fef9ef);
                border-radius: 16px;
                padding: 24px;
                width: 100%;
                max-width: 500px;
                max-height: auto;
                overflow-y: auto;
                box-shadow: 0 10px 40px rgba(0,0,0,0.3);
                position: relative;
            }
            .cp-diary-editor h3 {
                margin: 0 0 16px;
                color: #3a3028;
                font-family: 'Noto Serif SC', serif;
                text-align: center;
            }
            .cp-diary-editor-close {
                position: absolute;
                top: 12px;
                right: 16px;
                background: none;
                border: none;
                font-size: 20px;
                color: #999;
                cursor: pointer;
            }
            .cp-diary-editor .editor-row {
                display: flex;
                gap: 8px;
                margin-bottom: 12px;
                flex-wrap: wrap;
            }
            .cp-diary-editor .editor-row label {
                font-size: 13px;
                color: #6b5b4a;
                min-width: 50px;
                padding-top: 6px;
            }
            .cp-diary-editor .editor-chips {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
            }
            .cp-diary-editor .editor-chip {
                padding: 4px 10px;
                border: 1px solid #d4c5b0;
                border-radius: 20px;
                font-size: 12px;
                cursor: pointer;
                background: rgba(255,255,255,0.6);
                transition: all 0.2s;
            }
            .cp-diary-editor .editor-chip.active {
                background: #e74c3c;
                color: #fff;
                border-color: #e74c3c;
            }
            .cp-diary-editor textarea {
                width: 100%;
                min-height: 250px;
                border: 1px solid #d4c5b0;
                border-radius: 10px;
                padding: 14px;
                font-size: 14px;
                line-height: 2;
                background: rgba(255,255,255,0.5);
                background-image: repeating-linear-gradient(transparent, transparent 31px, #e8dcc8 31px, #e8dcc8 32px);
                resize: vertical;
                outline: none;
                font-family: 'Noto Serif SC', serif;
                color: #3a3028;
                box-sizing: border-box;
            }
            .cp-diary-editor .editor-submit {
                width: 100%;
                padding: 12px;
                border: none;
                border-radius: 10px;
                background: linear-gradient(135deg, #e74c3c, #e85d50);
                color: #fff;
                font-size: 15px;
                cursor: pointer;
                margin-top: 12px;
            }

            /* ========== iCity照片墙 ========== */
            .cp-feed-card {
                background: #fff;
                border-radius: 14px;
                margin-bottom: 14px;
                overflow: hidden;
                box-shadow: 0 2px 10px rgba(0,0,0,0.06);
            }
            .cp-feed-header {
                display: flex;
                align-items: center;
                padding: 12px 14px;
                gap: 10px;
            }
            .cp-feed-avatar {
                width: 36px;
                height: 36px;
                border-radius: 50%;
                background-size: cover;
                background-position: center;
                background-color: #eee;
                flex-shrink: 0;
            }
            .cp-feed-info {
                flex: 1;
            }
            .cp-feed-name {
                font-size: 13px;
                font-weight: 600;
                color: #333;
            }
            .cp-feed-time {
                font-size: 11px;
                color: #aaa;
                margin-top: 2px;
            }
            .cp-feed-img {
                width: 100%;
                aspect-ratio: 1;
                object-fit: cover;
                display: block;
            }
            .cp-feed-text-envelope {
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 200px;
                background: linear-gradient(135deg, #fdf6e3, #fff5e5);
                cursor: pointer;
                transition: all 0.3s;
                position: relative;
            }
            .cp-feed-text-envelope .envelope-icon {
                font-size: 48px;
                transition: all 0.4s;
            }
            .cp-feed-text-envelope .envelope-hint {
                position: absolute;
                bottom: 16px;
                font-size: 12px;
                color: #bfa;
                color: #b8a88a;
            }
            .cp-feed-text-envelope.opened {
                align-items: flex-start;
                padding: 20px;
                min-height: 120px;
            }
            .cp-feed-text-envelope.opened .envelope-icon,
            .cp-feed-text-envelope.opened .envelope-hint {
                display: none;
            }
            .cp-feed-text-content {
                display: none;
                font-size: 14px;
                line-height: 1.8;
                color: #3a3028;
                white-space: pre-wrap;
                word-break: break-word;
            }
            .cp-feed-text-envelope.opened .cp-feed-text-content {
                display: block;
            }
            .cp-feed-caption {
                padding: 10px 14px;
                font-size: 13px;
                color: #444;
                line-height: 1.6;
                white-space: pre-wrap;
            }
            .cp-feed-actions-row {
                display: flex;
                justify-content: flex-end;
                padding: 6px 14px 10px;
                gap: 8px;
            }
            .cp-feed-act-btn {
                padding: 4px 10px;
                border: 1px solid #eee;
                border-radius: 6px;
                font-size: 11px;
                background: transparent;
                color: #999;
                cursor: pointer;
            }
            .cp-feed-manage-check {
                display: none;
                position: absolute;
                top: 12px;
                right: 12px;
                width: 22px;
                height: 22px;
                border: 2px solid #e74c3c;
                border-radius: 50%;
                background: #fff;
                cursor: pointer;
                z-index: 2;
            }
            .cp-feed-manage-check.checked {
                background: #e74c3c;
            }
            .cp-feed-manage-check.checked::after {
                content: '✓';
                color: #fff;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 13px;
                height: 100%;
            }

            /* ========== 照片墙发帖弹窗 ========== */
            .cp-post-composer {
                position: fixed;
                inset: 0;
                background: rgba(0,0,0,0.5);
                z-index: 9999;
                display: flex;
                align-items: flex-end;
                justify-content: center;
            }
            .cp-post-composer-inner {
                background: #fff;
                border-radius: 16px 16px 0 0;
                width: 100%;
                max-width: 500px;
                padding: 20px;
                max-height: auto;
                overflow-y: auto;
            }
            .cp-post-composer-inner h4 {
                margin: 0 0 16px;
                text-align: center;
                color: #333;
            }
            .cp-post-composer-inner .post-type-tabs {
                display: flex;
                gap: 8px;
                margin-bottom: 14px;
            }
            .cp-post-composer-inner .post-type-tab {
                flex: 1;
                padding: 8px;
                text-align: center;
                border: 1px solid #eee;
                border-radius: 8px;
                font-size: 13px;
                cursor: pointer;
                transition: all 0.2s;
            }
            .cp-post-composer-inner .post-type-tab.active {
                background: #e74c3c;
                color: #fff;
                border-color: #e74c3c;
            }
            .cp-post-composer-inner textarea {
                width: 100%;
                min-height: 100px;
                border: 1px solid #eee;
                border-radius: 10px;
                padding: 12px;
                font-size: 14px;
                resize: vertical;
                outline: none;
                box-sizing: border-box;
                margin-bottom: 10px;
            }
            .cp-post-composer-inner .post-image-preview {
                width: 100%;
                max-height: 200px;
                object-fit: cover;
                border-radius: 10px;
                margin-bottom: 10px;
                display: none;
            }
            .cp-post-composer-inner .post-submit-btn {
                width: 100%;
                padding: 12px;
                border: none;
                border-radius: 10px;
                background: #e74c3c;
                color: #fff;
                font-size: 15px;
                cursor: pointer;
            }

            /* ========== 贴贴 - 图片区域模式 ========== */
            .cp-cuddle-room {
                position: relative;
                width: 100%;
                aspect-ratio: 16/10;
                background-size: cover;
                background-position: center;
                border-radius: 14px;
                overflow: hidden;
                margin-bottom: 14px;
            }
            .cp-cuddle-char-img {
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                height: 90%;
                object-fit: contain;
                cursor: pointer;
            }
            .cp-cuddle-region-overlay {
                position: absolute;
                cursor: pointer;
                transition: background 0.2s;
                border-radius: 8px;
            }
            .cp-cuddle-region-overlay:hover {
                background: rgba(255,200,200,0.25);
            }
            .cp-cuddle-region-label {
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                font-size: 10px;
                color: #fff;
                background: rgba(0,0,0,0.4);
                padding: 1px 6px;
                border-radius: 4px;
                white-space: nowrap;
                opacity: 0;
                transition: opacity 0.2s;
            }
            .cp-cuddle-region-overlay:hover .cp-cuddle-region-label {
                opacity: 1;
            }
            .cp-cuddle-upload-btns {
                display: flex;
                gap: 8px;
                margin-bottom: 14px;
            }
            .cp-cuddle-upload-btn {
                flex: 1;
                padding: 10px;
                border: 2px dashed #ddd;
                border-radius: 10px;
                text-align: center;
                font-size: 12px;
                color: #999;
                cursor: pointer;
                transition: all 0.2s;
            }
            .cp-cuddle-upload-btn:hover {
                border-color: #e74c3c;
                color: #e74c3c;
            }

            /* ========== 贴贴 - 扩展按钮网格 ========== */
            .cp-cuddle-grid {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 8px;
                margin-bottom: 14px;
            }
            .cp-cuddle-grid-btn {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
                padding: 12px 6px;
                border: 1px solid #f0e8e0;
                border-radius: 12px;
                background: rgba(255,255,255,0.8);
                cursor: pointer;
                transition: all 0.2s;
                font-size: 11px;
                color: #666;
            }
            .cp-cuddle-grid-btn:hover {
                background: #fff0ed;
                border-color: #e74c3c;
                transform: translateY(-2px);
            }
            .cp-cuddle-grid-btn .grid-icon {
                font-size: 22px;
            }

            /* ========== 贴贴反应文本框 ========== */
            .cp-cuddle-response-box {
                background: linear-gradient(135deg, #fdf6e3, #fff5f5);
                border-radius: 14px;
                padding: 18px;
                margin-bottom: 14px;
                font-size: 14px;
                line-height: 1.9;
                color: #3a3028;
                white-space: pre-wrap;
                word-break: break-word;
                max-height: 400px;
                overflow-y: auto;
                border: 1px solid #f0e0d0;
                box-shadow: inset 0 1px 8px rgba(139,119,90,0.06);
            }

            /* ========== 管理模式底栏 ========== */
            .cp-manage-bar {
                position: fixed;
                bottom: 0;
                left: 0;
                right: 0;
                background: #fff;
                padding: 12px 16px;
                display: flex;
                justify-content: space-between;
                align-items: center;
                box-shadow: 0 -2px 10px rgba(0,0,0,0.1);
                z-index: 9998;
            }
            .cp-manage-bar button {
                padding: 8px 20px;
                border: none;
                border-radius: 8px;
                font-size: 13px;
                cursor: pointer;
            }
            .cp-manage-bar .manage-select-all {
                background: #f5f5f5;
                color: #666;
            }
            .cp-manage-bar .manage-delete {
                background: #e74c3c;
                color: #fff;
            }

            /* ========== 宠物反馈大文本 ========== */
            .cp-pet-response-box {
                background: linear-gradient(135deg, #e8f5e9, #f1f8e9);
                border-radius: 14px;
                padding: 16px;
                margin: 12px 0;
                font-size: 14px;
                line-height: 1.8;
                color: #2e4a2e;
                white-space: pre-wrap;
                max-height: 300px;
                overflow-y: auto;
                border: 1px solid #c8e6c9;
            }
            .cp-pet-char-comment-box {
                background: linear-gradient(135deg, #fff3e0, #fff8e1);
                border-radius: 14px;
                padding: 14px;
                margin: 8px 0;
                font-size: 13px;
                line-height: 1.7;
                color: #5d4037;
                border: 1px solid #ffe0b2;
                white-space: pre-wrap;
            }

            /* ========== Loading优化 ========== */
            .cp-loading-overlay {
                position: fixed;
                inset: 0;
                background: rgba(0,0,0,0.45);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                z-index: 99999;
            }
            .cp-loading-spinner {
                width: 36px;
                height: 36px;
                border: 3px solid rgba(255,255,255,0.3);
                border-top-color: #fff;
                border-radius: 50%;
                animation: cp-spin 0.7s linear infinite;
            }
            @keyframes cp-spin { to { transform: rotate(360deg); } }
            .cp-loading-text {
                color: #fff;
                margin-top: 12px;
                font-size: 14px;
            }

            /* ========== Toast ========== */
            .cp-toast {
                position: fixed;
                bottom: 80px;
                left: 50%;
                transform: translateX(-50%);
                background: rgba(0,0,0,0.75);
                color: #fff;
                padding: 10px 20px;
                border-radius: 20px;
                font-size: 13px;
                z-index: 99999;
                animation: cp-toast-in 0.3s;
            }
            @keyframes cp-toast-in {
                from { opacity: 0; transform: translateX(-50%) translateY(10px); }
                to { opacity: 1; transform: translateX(-50%) translateY(0); }
            }
        `;
        document.head.appendChild(style);
    }

    // ========== 确保HTML元素存在 ==========
    _ensureHTMLElements() {
        // 这个方法确保动态功能所需的隐藏input等存在
        // 贴贴 - 房间和角色图上传
        if (!document.getElementById('cuddleRoomInput')) {
            const inp1 = document.createElement('input');
            inp1.type = 'file';
            inp1.id = 'cuddleRoomInput';
            inp1.accept = 'image/*';
            inp1.style.display = 'none';
            document.body.appendChild(inp1);
        }
        if (!document.getElementById('cuddleCharInput')) {
            const inp2 = document.createElement('input');
            inp2.type = 'file';
            inp2.id = 'cuddleCharInput';
            inp2.accept = 'image/*';
            inp2.style.display = 'none';
            document.body.appendChild(inp2);
        }
        // 照片墙图片上传
        if (!document.getElementById('feedPhotoInput')) {
            const inp3 = document.createElement('input');
            inp3.type = 'file';
            inp3.id = 'feedPhotoInput';
            inp3.accept = 'image/*';
            inp3.style.display = 'none';
            document.body.appendChild(inp3);
        }
    }

    // ========== UI 事件绑定 ==========
    initUI() {
        // 返回主屏
        const closeCoupleApp = document.getElementById('closeCoupleApp');
        if (closeCoupleApp) closeCoupleApp.onclick = () => window.showPage('homeScreen');

        // 首页
        document.getElementById('cpHomeBack').onclick = () => window.showPage('homeScreen');
        document.getElementById('cpSwitchBtn').onclick = () => {
            this.store.setCurrentPartnerId(null);
            this.renderBindPage();
        };


        // 首页菜单
        document.getElementById('btnPhotoWall').onclick = () => { this.renderPhotoFeed(); this.showPage('cpPhotoPage'); };
        document.getElementById('btnNoteBoard').onclick = () => { this.renderNotes(); this.showPage('cpNotePage'); };
        document.getElementById('btnLoveDiary').onclick = () => { this.renderLoveDiaries(); this.showPage('cpLoveDiaryPage'); };
        document.getElementById('btnWishTree').onclick = () => { this.renderWishTree(); this.showPage('cpWishTreePage'); };
        document.getElementById('btnPet').onclick = () => this.openPet();
        document.getElementById('btnCuddle').onclick = () => { this.openCuddle(); this.showPage('cpCuddlePage'); };
        document.getElementById('btnAnniversary').onclick = () => { this.renderAnniversaries(); this.showPage('cpAnniversaryPage'); };
        document.getElementById('btnTask').onclick = () => { this.renderTasks(); this.showPage('cpTaskPage'); };

        // 子页返回
        ['closePhotoWall', 'closeNoteBoard', 'closeLoveDiary', 'closeWishTree', 'closePetSelect', 'closePet', 'closeCuddle', 'closeAnniversary', 'closeTask'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.onclick = () => this.showPage('coupleHome');
        });

        // 照片墙 - 重写为发帖按钮
        document.getElementById('addPhotoBtn').onclick = () => this._openPostComposer();
        const photoInput = document.getElementById('photoInput');
        if (photoInput) photoInput.onchange = (e) => { /* 兼容保留但不用了 */ };

        // 照片墙管理
        const photoManageBtn = document.getElementById('photoManageBtn');
        if (photoManageBtn) photoManageBtn.onclick = () => this._toggleManageMode('photo');

        // 照片预览
        const modalClose = document.getElementById('cpPhotoModalClose');
        if (modalClose) modalClose.onclick = () => { document.getElementById('cpPhotoModal').style.display = 'none'; };

        // 碎碎念
        document.getElementById('sendNoteBtn').onclick = () => this.sendNote();
        document.getElementById('noteInput').onkeydown = (e) => { if (e.key === 'Enter') this.sendNote(); };

        // 恋爱日记 - 改为打开编辑器
        document.getElementById('writeLoveDiaryBtn').onclick = () => this._openDiaryEditor();

        // 日记管理
        const diaryManageBtn = document.getElementById('diaryManageBtn');
        if (diaryManageBtn) diaryManageBtn.onclick = () => this._toggleManageMode('diary');

        // 许愿树
        document.getElementById('waterTreeBtn').onclick = () => this.waterTree();
        document.getElementById('addWishBtn').onclick = () => this.addUserWish();
        const viewLogBtn = document.getElementById('viewWaterLogBtn');
        if (viewLogBtn) viewLogBtn.onclick = () => {
            const sec = document.getElementById('waterLogSection');
            sec.style.display = sec.style.display === 'none' ? 'block' : 'none';
        };
        const treeGenBtn = document.getElementById('wishTreeGenBtn');
        if (treeGenBtn) treeGenBtn.onclick = () => this.generateWishTreeActivity();

        // 宠物选择
        document.querySelectorAll('.cp-pet-option').forEach(el => {
            el.onclick = () => this.selectPet(el.dataset.type);
        });

        // 宠物互动
        document.querySelectorAll('.cp-pet-act').forEach(el => {
            el.onclick = () => this.touchPet(el.dataset.part);
        });
        document.querySelectorAll('.cp-pet-region').forEach(el => {
            el.onclick = () => this.touchPet(el.dataset.part);
        });
        const feedBtn = document.getElementById('petFeedBtn');
        if (feedBtn) feedBtn.onclick = () => this.feedPet();
        const bathBtn = document.getElementById('petBathBtn');
        if (bathBtn) bathBtn.onclick = () => this.bathePet();
        const petUploadBtn = document.getElementById('petUploadPhotoBtn');
        if (petUploadBtn) petUploadBtn.onclick = () => document.getElementById('petPhotoInput').click();
        const petPhotoInput = document.getElementById('petPhotoInput');
        if (petPhotoInput) petPhotoInput.onchange = (e) => { this.uploadPetPhoto(e.target.files[0]); e.target.value = ''; };
        const petGenBtn = document.getElementById('petGenBtn');
        if (petGenBtn) petGenBtn.onclick = () => this.generatePetEvent();

        // 贴贴 - 将在openCuddle中动态绑定
        const cuddleSendBtn = document.getElementById('cuddleSendBtn');
        if (cuddleSendBtn) cuddleSendBtn.onclick = () => this.cuddleChat();
        const cuddleChatInput = document.getElementById('cuddleChatInput');
        if (cuddleChatInput) cuddleChatInput.onkeydown = (e) => { if (e.key === 'Enter') this.cuddleChat(); };
        const cuddleCustomBtn = document.getElementById('cuddleCustomBtn');
        if (cuddleCustomBtn) cuddleCustomBtn.onclick = () => this.cuddleCustom();
        const cuddleGenBtn = document.getElementById('cuddleGenBtn');
        if (cuddleGenBtn) cuddleGenBtn.onclick = () => this.generateCuddleScene();

        // 贴贴 - 上传房间和角色图
        document.getElementById('cuddleRoomInput').onchange = (e) => { this._uploadCuddleImage('room', e.target.files[0]); e.target.value = ''; };
        document.getElementById('cuddleCharInput').onchange = (e) => { this._uploadCuddleImage('character', e.target.files[0]); e.target.value = ''; };

        // 纪念日
        document.getElementById('addAnniversaryBtn').onclick = () => this.addAnniversary();

        // 打卡
        document.getElementById('addTaskBtn').onclick = () => this.addTask();

        // 首页 FAB
        document.getElementById('cpHomeFab').onclick = () => this.generateHomeActivity();
    }

    // ========== 页面切换 ==========
    showPage(id) {
        document.querySelectorAll('#coupleApp .cp-page').forEach(el => el.style.display = 'none');
        const target = document.getElementById(id);
        if (target) target.style.display = 'flex';
    }

    // ========== 入口 ==========
    render() {
        this._ensureInit();
        const partnerId = this.store.getCurrentPartnerId();
        if (!partnerId) {
            this.renderBindPage();
        } else {
            this.renderHome();
        }
    }


    // ========== Toast / Loading ==========
    toast(msg) {
        const t = document.createElement('div');
        t.className = 'cp-toast';
        t.textContent = msg;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 2500);
    }

    showLoading(text = '生成中...') {
        if (document.getElementById('cpLoadingOverlay')) return;
        const overlay = document.createElement('div');
        overlay.id = 'cpLoadingOverlay';
        overlay.className = 'cp-loading-overlay';
        overlay.innerHTML = `<div class="cp-loading-spinner"></div><div class="cp-loading-text">${text}</div>`;
        document.body.appendChild(overlay);
    }
    hideLoading() {
        const el = document.getElementById('cpLoadingOverlay');
        if (el) el.remove();
    }

    // ========== 工具方法 ==========
// [上一行] // ========== 工具方法 ==========
    async _getQQData() {
        // 🔴 核心修复：不再直接读本地改为问保镖要
        if (window.getLatestQQData) {
            return await window.getLatestQQData();
        }
        try { return JSON.parse(localStorage.getItem('qq_data') || '{"friends":[],"user":{}}'); }
        catch (e) { return { friends: [], user: {} }; }
    }

// [上一行] // ========== 工具方法 ==========
    // 📍 这里的代码位于 _resolveAvatar 之后，renderHome 之前
    async _getPartner() {
        const data = this.store.get();
        if (!data || !data.currentPartnerId) return null;

        // 🔴 核心修复：调用保镖函数获取最新 QQ 数据
        const qqData = await this.store.getSystemData();
        if (!qqData || !qqData.friends) return null;

        const partnerId = String(data.currentPartnerId);
        // 🔴 修复：强制用字符串对比防止 ID 匹配失败
        const partner = qqData.friends.find(f => String(f.id) === partnerId);

        if (partner) {
            // 🔴 修复：防止名字是空的显示 undefined
            partner.name = partner.name || partner.realName || "亲爱的";
            return partner;
        }
        return null;
    }


    async _getUser() {
        const qq = await this._getQQData();
        return qq.user || {};
    }

    _getApiConfig() {
        try { return JSON.parse(localStorage.getItem('apiConfig') || '{}'); }
        catch (e) { return {}; }
    }
    _hasApi() { return !!this._getApiConfig().chatApiKey; }
    _hasImageApi() { return !!this._getApiConfig().imageApiKey; }
    _formatTime(ts) {
        if (window.Utils && window.Utils.formatTime) return window.Utils.formatTime(ts);
        const d = new Date(ts);
        const pad = n => String(n).padStart(2, '0');
        return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    _formatDate(ts) {
        const d = new Date(ts);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    async _resolveAvatar(avatar, name) {
        if (!avatar) return window.Utils ? window.Utils.generateDefaultAvatar(name || '?') : '';
        if (avatar.startsWith('img_') && window.db) return await window.db.getImage(avatar);
        return avatar;
    }
    _randomPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    // ========== 扩展API调用（高max_tokens） ==========
    async _callAIExtended(systemPrompt, maxTokens = 8192) {
        const cfg = this._getApiConfig();
        if (!cfg.chatApiKey) throw new Error('No API key');

        let url = cfg.chatApiUrl;
        if (!url.endsWith('/chat/completions')) url = url.endsWith('/') ? `${url}chat/completions` : `${url}/chat/completions`;
        if (url && !url.startsWith('http')) url = 'https://' + url;

        const messages = [{ role: 'system', content: systemPrompt }];

        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${cfg.chatApiKey}`
            },
            body: JSON.stringify({
                model: cfg.chatModel || 'gpt-3.5-turbo',
                messages: messages,
                temperature: cfg.temperature !== undefined ? cfg.temperature : 0.85,
                max_tokens: maxTokens
            })
        });

        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`API Error (${res.status}): ${errText}`);
        }
        const json = await res.json();
        if (!json.choices || !json.choices[0]) throw new Error('Invalid response');
        let content = json.choices[0].message.content;
        content = content.replace(/<think>[\s\S]*?<\/think>/gi, '');
        // 清理markdown代码块
        if (content.trim().startsWith('```')) {
            content = content.replace(/^```(json|JSON)?\s*/i, '').replace(/\s*```\s*$/, '');
        }
        return content.trim();
    }

// [上一行] _safeParseJSON(str) {
    _safeParseJSON(str) {
        if (!str || typeof str !== 'string') return null;
        let cleaned = str.trim().replace(/<think>[\s\S]*?<\/think>/gi, '');
        // 移除可能的 Markdown 包裹
        cleaned = cleaned.replace(/^```+(?:json|JSON)?\s*/i, '').replace(/\s*```+$/gm, '');

        // 尝试直接解析
        try { return JSON.parse(cleaned); } catch (e) {}

        // 暴力修复：处理因超长导致的截断
        let attempt = cleaned;
        const openBraces = (attempt.match(/\{/g) || []).length;
        const closeBraces = (attempt.match(/\}/g) || []).length;
        if (openBraces > closeBraces) {
            // 补齐缺失的闭合
            attempt = attempt.replace(/,?\s*$/, ''); // 去掉末尾可能的逗号
            // 如果最后落在了字符串里补个引号
            const lastQuote = attempt.lastIndexOf('"');
            if (lastQuote !== -1 && (attempt.substring(0, lastQuote).match(/"/g) || []).length % 2 !== 0) {
                attempt += '"';
            }
            attempt += '}'.repeat(openBraces - closeBraces);
        }

        try {
            // 再次尝试解析并清理掉对象末尾合法的逗号
            return JSON.parse(attempt.replace(/,(\s*[}\]])/g, '$1'));
        } catch (e) {
            console.error("无法自动修复JSON，尝试正则降级提取...");
            return this._extractKeyValues(attempt); // 使用您代码中已有的正则提取器
        }
    }
// [下一行] _fixNewlinesInJSON(str) {

/* [下一行] _fixNewlinesInJSON(str) { */


    // 修复JSON字符串内的未转义换行符
    _fixNewlinesInJSON(str) {
        let result = '';
        let inString = false;
        let escaped = false;

        for (let i = 0; i < str.length; i++) {
            const char = str[i];

            if (escaped) {
                result += char;
                escaped = false;
                continue;
            }

            if (char === '\\') {
                escaped = true;
                result += char;
                continue;
            }

            if (char === '"') {
                inString = !inString;
                result += char;
                continue;
            }

            if (inString) {
                if (char === '\n') { result += '\\n'; continue; }
                if (char === '\r') { result += '\\r'; continue; }
                if (char === '\t') { result += '\\t'; continue; }
            }

            result += char;
        }

        return result;
    }

    // 从JSON数组中逐个提取对象
    _extractJSONItems(str) {
        const items = [];
        let depth = 0;
        let start = -1;

        for (let i = 0; i < str.length; i++) {
            const c = str[i];
            if (c === '"') {
                // 跳过字符串内容
                i++;
                while (i < str.length) {
                    if (str[i] === '\\') { i++; }
                    else if (str[i] === '"') break;
                    i++;
                }
                continue;
            }
            if (c === '{') {
                if (depth === 0) start = i;
                depth++;
            } else if (c === '}') {
                depth--;
                if (depth === 0 && start !== -1) {
                    let itemStr = str.substring(start, i + 1);
                    try {
                        items.push(JSON.parse(itemStr));
                    } catch (e) {
                        // 尝试修复后再解析
                        itemStr = this._fixNewlinesInJSON(itemStr);
                        itemStr = itemStr.replace(/,\s*}/g, '}');
                        try { items.push(JSON.parse(itemStr)); } catch (e2) {}
                    }
                    start = -1;
                }
            }
        }
        return items.length > 0 ? items : null;
    }

    // 用正则从文本中提取键值对
    _extractKeyValues(str) {
        const result = {};

        // 匹配 "key": "value" 模式
        const stringPattern = /"(\w+)"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
        let match;
        while ((match = stringPattern.exec(str)) !== null) {
            result[match[1]] = match[2].replace(/\\n/g, '\n').replace(/\\"/g, '"');
        }

        // 匹配 "key": number 模式
        const numPattern = /"(\w+)"\s*:\s*(-?\d+\.?\d*)/g;
        while ((match = numPattern.exec(str)) !== null) {
            if (!result[match[1]]) result[match[1]] = Number(match[2]);
        }

        // 匹配 "key": null/true/false
        const boolPattern = /"(\w+)"\s*:\s*(null|true|false)/g;
        while ((match = boolPattern.exec(str)) !== null) {
            if (!result[match[1]]) result[match[1]] = JSON.parse(match[2]);
        }

        // 尝试匹配 "key": [...] 数组
        const arrayPattern = /"(\w+)"\s*:\s*\[/g;
        while ((match = arrayPattern.exec(str)) !== null) {
            if (result[match[1]]) continue;
            const arrStart = match.index + match[0].length - 1;
            let depth = 0;
            let arrEnd = -1;
            for (let i = arrStart; i < str.length; i++) {
                if (str[i] === '[') depth++;
                else if (str[i] === ']') { depth--; if (depth === 0) { arrEnd = i; break; } }
            }
            if (arrEnd !== -1) {
                let arrStr = str.substring(arrStart, arrEnd + 1);
                try {
                    result[match[1]] = JSON.parse(arrStr);
                } catch (e) {
                    arrStr = this._fixNewlinesInJSON(arrStr);
                    arrStr = arrStr.replace(/,\s*]/g, ']');
                    try { result[match[1]] = JSON.parse(arrStr); } catch (e2) {
                        // 尝试提取数组中的字符串
                        const strItems = [];
                        const itemRegex = /"((?:[^"\\]|\\.)*)"/g;
                        let m2;
                        while ((m2 = itemRegex.exec(arrStr)) !== null) {
                            strItems.push(m2[1].replace(/\\n/g, '\n').replace(/\\"/g, '"'));
                        }
                        if (strItems.length > 0) result[match[1]] = strItems;
                    }
                }
            }
        }

        // 尝试匹配 "key": {...} 对象
        const objPattern = /"(\w+)"\s*:\s*\{/g;
        while ((match = objPattern.exec(str)) !== null) {
            if (result[match[1]]) continue;
            const objStart = match.index + match[0].length - 1;
            let depth = 0;
            let objEnd = -1;
            for (let i = objStart; i < str.length; i++) {
                if (str[i] === '{') depth++;
                else if (str[i] === '}') { depth--; if (depth === 0) { objEnd = i; break; } }
            }
            if (objEnd !== -1) {
                let objStr = str.substring(objStart, objEnd + 1);
                try {
                    result[match[1]] = JSON.parse(objStr);
                } catch (e) {
                    objStr = this._fixNewlinesInJSON(objStr);
                    objStr = objStr.replace(/,\s*}/g, '}');
                    try { result[match[1]] = JSON.parse(objStr); } catch (e2) {
                        // 递归提取
                        const inner = this._extractKeyValues(objStr);
                        if (inner && Object.keys(inner).length > 0) result[match[1]] = inner;
                    }
                }
            }
        }

        return result;
    }

    // 带重试的JSON解析（解析失败时让AI修复）
    async _parseJSONWithRetry(rawStr, retryCount = 1) {
        // 第一次尝试
        const result = this._safeParseJSON(rawStr);
        if (result) return result;

        // 如果有API且允许重试，让AI修复
        if (retryCount > 0 && this._hasApi()) {
            console.warn('[_parseJSONWithRetry] 首次解析失败请求AI修复JSON...');
            try {
                const fixPrompt = `下面的文本应该是JSON格式但解析失败了。请修复它只输出修复后的纯JSON不要加任何解释文字或markdown标记。

原始文本：
${rawStr.substring(0, 8000)}`;

                const fixed = await this._callAIExtended(fixPrompt, 8192);
                const result2 = this._safeParseJSON(fixed);
                if (result2) {
                    console.log('[_parseJSONWithRetry] AI修复成功');
                    return result2;
                }
            } catch (e) {
                console.error('[_parseJSONWithRetry] AI修复也失败:', e);
            }
        }

        return null;
    }


    // ========== 获取人称指令 ==========
    _getPronounInstructions(isNovelMode = false) {
        const rel = this.store.getRel();
        const partner = this._getPartner();
        const user = this._getUser();
        if (!rel || !partner) return '';

        const p = rel.pronouns || { partner: '我', user: '你', novelChar: 'first', novelUser: 'second' };
        const charName = partner.name;
        const userName = (user && user.name) ? user.name : '用户';

        let instruction = '\n【人称与视角铁律 - 必须严格遵守】\n';

        if (isNovelMode) {
            // 小说模式 (贴贴/宠物)
            instruction += `当前场景为：小说/剧情描写模式。\n`;
            
            // 角色视角
            if (p.novelChar === 'third') {
                instruction += `1. 对自己的描写：必须使用**第三人称**。用"${charName}"指代自己，严禁使用"我"。\n   例："${charName}轻轻叹了口气..." (✅ 正确) / "我轻轻叹了口气..." (❌ 错误)\n`;
            } else {
                instruction += `1. 对自己的描写：必须使用**第一人称**。用"我"指代自己。\n   例："我轻轻叹了口气..." (✅ 正确)\n`;
            }

            // 用户视角
            if (p.novelUser === 'third') {
                instruction += `2. 对用户的描写：必须使用**第三人称**。用"${userName}"指代用户，严禁使用"你"。\n   例："看着${userName}走过来..." (✅ 正确) / "看着你走过来..." (❌ 错误)\n`;
            } else {
                instruction += `2. 对用户的描写：必须使用**第二人称**。用"你"指代用户。\n   例："看着你走过来..." (✅ 正确)\n`;
            }
        } else {
            // 日常模式 (聊天/日记/碎碎念)
            instruction += `当前场景为：日常交流模式。\n`;
            instruction += `1. 你的自称必须是："${p.partner}"。\n`;
            instruction += `2. 你对用户的称呼必须是："${p.user}"。\n`;
            instruction += `3. 严禁混淆人称，保持口语化交流。\n`;
        }

        return instruction;
    }

    // ========== 设置页面 ==========
    renderSettings() {
        const rel = this.store.getRel();
        if (!rel) return;
        const p = rel.pronouns || { partner: '我', user: '你', novelChar: 'first', novelUser: 'second' };

        const overlay = document.createElement('div');
        overlay.className = 'cp-modal-overlay';
        overlay.innerHTML = `
            <div class="cp-modal-box" style="text-align:left;">
                <div class="cp-modal-title" style="text-align:center;">情侣空间设置</div>
                <div class="cp-modal-content" style="max-height:60vh;overflow-y:auto;">
                    
                    <h4 style="margin:10px 0 5px;color:#333;">🗣️ 日常称呼设置</h4>
                    <div style="font-size:12px;color:#999;margin-bottom:10px;">用于碎碎念、日记、许愿树等日常功能</div>
                    
                    <div style="margin-bottom:10px;">
                        <label style="font-size:13px;color:#666;">角色自称</label>
                        <input type="text" id="setPartnerPronoun" value="${p.partner}" style="width:100%;padding:8px;border:1px solid #eee;border-radius:6px;margin-top:4px;">
                    </div>
                    <div style="margin-bottom:15px;">
                        <label style="font-size:13px;color:#666;">称呼用户</label>
                        <input type="text" id="setUserPronoun" value="${p.user}" style="width:100%;padding:8px;border:1px solid #eee;border-radius:6px;margin-top:4px;">
                    </div>

                    <div style="height:1px;background:#eee;margin:15px 0;"></div>

                    <h4 style="margin:10px 0 5px;color:#333;">📖 小说模式视角</h4>
                    <div style="font-size:12px;color:#999;margin-bottom:10px;">用于贴贴、宠物互动等剧情描写功能</div>

                    <div style="margin-bottom:10px;">
                        <label style="font-size:13px;color:#666;">角色叙述视角</label>
                        <select id="setNovelChar" style="width:100%;padding:8px;border:1px solid #eee;border-radius:6px;margin-top:4px;">
                            <option value="first" ${p.novelChar === 'first' ? 'selected' : ''}>第一人称 (我...)</option>
                            <option value="third" ${p.novelChar === 'third' ? 'selected' : ''}>第三人称 (角色名...)</option>
                        </select>
                    </div>
                    <div style="margin-bottom:10px;">
                        <label style="font-size:13px;color:#666;">用户叙述视角</label>
                        <select id="setNovelUser" style="width:100%;padding:8px;border:1px solid #eee;border-radius:6px;margin-top:4px;">
                            <option value="second" ${p.novelUser === 'second' ? 'selected' : ''}>第二人称 (你...)</option>
                            <option value="third" ${p.novelUser === 'third' ? 'selected' : ''}>第三人称 (用户名...)</option>
                        </select>
                    </div>

                </div>
                <div class="cp-modal-btns">
                    <button class="cp-modal-btn cp-modal-cancel">取消</button>
                    <button class="cp-modal-btn cp-modal-confirm">保存</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        overlay.querySelector('.cp-modal-cancel').onclick = () => overlay.remove();
        overlay.querySelector('.cp-modal-confirm').onclick = () => {
            const newP = {
                partner: document.getElementById('setPartnerPronoun').value.trim() || '我',
                user: document.getElementById('setUserPronoun').value.trim() || '你',
                novelChar: document.getElementById('setNovelChar').value,
                novelUser: document.getElementById('setNovelUser').value
            };
            
            this.store.updateRel(r => { r.pronouns = newP; });
            this.toast('设置已保存');
            overlay.remove();
        };
    }

    // ========== 构建角色记忆上下文 ==========
// [修改点] 将此方法声明为 async，并在内部异步读取
    async _buildMemoryContext() {
        const rel = this.store.getRel();
        if (!rel) return '';
        const partner = await this._getPartner(); // 🔴 异步读取
        const user = await this._getUser();       // 🔴 异步读取
// ... (后续字符串拼接代码保持不变)

        let ctx = '';

        // ★ 核心身份信息（修复人设读取） ★
        ctx += '【身份信息】\n';
        if (user && user.name) ctx += `用户名字: ${user.name}\n`;
        if (partner) {
            ctx += `你的名字: ${partner.name}\n`;
            if (partner.relationship) {
                const relType = typeof partner.relationship === 'object'
                    ? (partner.relationship.type || partner.relationship.label || '')
                    : partner.relationship;
                if (relType) ctx += `你们的关系: ${relType}\n`;
            }
            if (partner.persona) {
                ctx += `【你的完整人设】\n${partner.persona}\n`;
            }
        }

        // 尝试读取长期记忆摘要
        if (partner && window.MemoryManager) {
            try {
                if (window.MemoryManager.getMemorySummary) {
                    const summary = window.MemoryManager.getMemorySummary(partner.id);
                    if (summary) ctx += `【长期记忆摘要】\n${summary}\n`;
                }
                if (window.MemoryManager.getFriendMemory) {
                    const fMem = window.MemoryManager.getFriendMemory(partner.id);
                    if (fMem && fMem.summary) ctx += `【记忆】${fMem.summary}\n`;
                }
            } catch (e) { /* 静默处理 */ }
        }

        ctx += '【情侣空间记忆】\n';

        const recentNotes = (rel.notes || []).slice(0, 8);
        if (recentNotes.length > 0) {
            ctx += '最近碎碎念:\n';
            recentNotes.forEach(n => {
                const who = n.senderId === 'user' ? (user?.name || '用户') : (partner ? partner.name : 'TA');
                ctx += `  ${who}: ${n.content}\n`;
            });
        }

        const mem = (rel.characterMemory || []).slice(-15);
        if (mem.length > 0) {
            ctx += '角色记忆:\n';
            mem.forEach(m => { ctx += `  [${m.type}] ${m.content}\n`; });
        }

        const recentDiaries = (rel.loveDiaries || []).slice(0, 3);
        if (recentDiaries.length > 0) {
            ctx += '最近恋爱日记摘要:\n';
            recentDiaries.forEach(d => {
                const who = d.senderId === 'user' ? (user?.name || '用户') : (partner ? partner.name : 'TA');
                ctx += `  ${who}: ${d.content.substring(0, 100)}...\n`;
                if (d.comments && d.comments.length > 0) {
                    d.comments.forEach(c => {
                        const cWho = c.senderId === 'user' ? (user?.name || '用户') : (partner ? partner.name : 'TA');
                        ctx += `    评语(${cWho}): ${c.content}\n`;
                    });
                }
            });
        }

        const recentFeeds = (rel.photoFeed || []).slice(0, 5);
        if (recentFeeds.length > 0) {
            ctx += '最近照片墙动态:\n';
            recentFeeds.forEach(f => {
                const who = f.senderId === 'user' ? (user?.name || '用户') : (partner ? partner.name : 'TA');
                const type = f.type === 'image' ? '[图片]' : '[文字]';
                ctx += `  ${who} ${type} ${f.caption || f.content || ''}\n`;
            });
        }

        if (rel.pet && rel.pet.type) {
            ctx += `共同宠物: ${rel.pet.name}(${rel.pet.type === 'cat' ? '猫咪' : rel.pet.type === 'dog' ? '狗狗' : '宠物'}) 心情:${rel.pet.mood} 饥饿:${rel.pet.hunger}\n`;
        }

        const anniversaries = (rel.anniversaries || []).slice(0, 5);
        if (anniversaries.length > 0) {
            ctx += '纪念日:\n';
            anniversaries.forEach(a => { ctx += `  ${a.title} ${a.date}\n`; });
        }

        const wishes = (rel.wishTree?.wishes || []).slice(0, 5);
        if (wishes.length > 0) {
            ctx += '许愿树心愿:\n';
            wishes.forEach(w => {
                const who = w.senderId === 'user' ? (user?.name || '用户') : (partner ? partner.name : 'TA');
                ctx += `  ${who}: ${w.content}\n`;
            });
        }

        if (window.MemoryManager && window.MemoryManager.getGlobalContext) {
            const gc = window.MemoryManager.getGlobalContext();
            if (gc && gc.recentChats && gc.recentChats.length > 0) {
                ctx += '最近聊天记录:\n' + gc.recentChats.slice(0, 5).join('\n') + '\n';
            }
        }

        return ctx;
    }


    _addMemory(type, content) {
        this.store.updateRel(r => {
            if (!r.characterMemory) r.characterMemory = [];
            r.characterMemory.push({ type, content, time: Date.now() });
            if (r.characterMemory.length > 80) r.characterMemory = r.characterMemory.slice(-80);
        });
    }

    // ========================================
    // 绑定页面
    // ========================================
// [修改点] 声明为 async
    async renderBindPage() {
        this.showPage('coupleBindPage');
        const list = document.getElementById('bindList');
        list.innerHTML = '';

        const qq = await this._getQQData(); // 🔴 异步读取
// ... (后续循环 friends 的代码保持不变)

        const friends = qq.friends || [];

        if (friends.length === 0) {
            list.innerHTML = '<div style="text-align:center;padding:30px;color:#bbb;font-size:13px;">暂无好友请先在QQ中添加好友</div>';
            return;
        }

        const data = this.store.get();
        const existingIds = Object.keys(data.relationships);

        if (existingIds.length > 0) {
            const label = document.createElement('div');
            label.className = 'cp-bind-switch-label';
            label.textContent = '切换对象';
            list.appendChild(label);

            existingIds.forEach(pid => {
                const f = friends.find(x => x.id === pid);
                if (!f) return;
                const item = document.createElement('div');
                item.className = 'cp-bind-item';
                item.innerHTML = `<div class="cp-bind-avatar" style="background-image:url('${f.avatar || ''}')"></div><span class="cp-bind-name">${f.name}</span>`;
                item.onclick = () => {
                    this.store.setCurrentPartnerId(pid);
                    this.renderHome();
                };

                list.appendChild(item);
            });

            const divider = document.createElement('div');
            divider.className = 'cp-bind-divider';
            list.appendChild(divider);

            const label2 = document.createElement('div');
            label2.className = 'cp-bind-switch-label';
            label2.textContent = '绑定新对象';
            list.appendChild(label2);
        }

        friends.forEach(f => {
            if (data.relationships[f.id]) return;
            const item = document.createElement('div');
            item.className = 'cp-bind-item';
            item.innerHTML = `<div class="cp-bind-avatar" style="background-image:url('${f.avatar || ''}')"></div><span class="cp-bind-name">${f.name}</span>`;
item.onclick = () => {
    const overlay = document.createElement('div');
    overlay.className = 'cp-modal-overlay';
    overlay.innerHTML = `
        <div class="cp-modal-box">
            <div class="cp-modal-title">开启情侣空间 💕</div>
            <div class="cp-modal-content">
                <div style="margin-bottom:12px;font-size:13px;color:#666;">和 <b>${f.name}</b> 在一起的日期</div>
                <input type="date" id="cpStartDateInput" style="width:100%;padding:10px;border:1px solid #eee;border-radius:8px;font-size:14px;box-sizing:border-box;" value="${new Date().toISOString().slice(0,10)}">
                <div style="margin-top:8px;font-size:11px;color:#bbb;">不确定可以保持默认（今天）</div>
            </div>
            <div class="cp-modal-btns">
                <button class="cp-modal-btn cp-modal-cancel">取消</button>
                <button class="cp-modal-btn cp-modal-confirm">确定</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('.cp-modal-cancel').onclick = () => overlay.remove();
    overlay.querySelector('.cp-modal-confirm').onclick = () => {
        const dateVal = document.getElementById('cpStartDateInput').value;
        const startTs = dateVal ? new Date(dateVal).getTime() : Date.now();
        this.store.update(d => {
            if (!d.relationships[f.id]) {
                const rel = this.store.createRelationship();
                rel.startDate = startTs;
                d.relationships[f.id] = rel;
            }
        });
        this.store.setCurrentPartnerId(f.id);

        overlay.remove();
        this.renderHome();
    };
};

            list.appendChild(item);
        });
    }

    // ========================================
    // 首页
    // ========================================
// [上一行] // 首页
// [上一行] // ========================================
    async renderHome() {
        this.showPage('coupleHome');
        const data = this.store.get();
        const rel = data.relationships[data.currentPartnerId];

        if (!rel) {
            this.store.update(d => d.currentPartnerId = null);
            return this.renderBindPage();
        }

        // 🟢 核心修复 1：获取最新的 QQ 数据和 Partner 数据
        const qqData = await this._getQQData();
        const user = qqData.user || {};
        const partner = await this._getPartner();

        // 🔴 核心修复 2：安全渲染检查 - 确保 DOM 元素存在再操作
        // 处理设置按钮
        const header = document.querySelector('#coupleHome .cp-home-header');
        if (header && !document.getElementById('cpSettingsBtn')) {
            const btn = document.createElement('button');
            btn.className = 'cp-nav-btn cp-home-settings';
            btn.id = 'cpSettingsBtn';
            btn.innerHTML = '<i class="fas fa-cog"></i>';
            btn.style.right = '50px';
            btn.onclick = () => this.renderSettings();
            header.appendChild(btn);
        }

        // 渲染用户头像
        const uAvEl = document.getElementById('cUserAvatar');
        if (uAvEl) {
            const uAv = await this._resolveAvatar(user.avatar, user.name);
            uAvEl.style.backgroundImage = `url('${uAv}')`;
        }

        // 处理伴侣名字和头像
// [上一行] // 处理伴侣名字和头像
        if (partner) {
            const pNameEl = document.getElementById('cPartnerName');
            if (pNameEl) {
                // 🔴 修复点：增加兜底文字确保不显示 undefined
                pNameEl.innerText = partner.name || '亲爱的';
            }

            const pAvEl = document.getElementById('cPartnerAvatar');
            if (pAvEl) {
                const pAv = await this._resolveAvatar(partner.avatar, partner.name);
                pAvEl.style.backgroundImage = `url('${pAv}')`;
            }
        } else {
            // 如果没找到 partner，隐藏或者显示默认
            const pNameEl = document.getElementById('cPartnerName');
            if (pNameEl) pNameEl.innerText = '加载中...';
        }
// [下一行] // 渲染天数


// 渲染天数
const daysEl = document.getElementById('daysCount');
const days = Math.floor((Date.now() - rel.startDate) / (1000 * 60 * 60 * 24)) + 1;
if (daysEl) {
    daysEl.innerText = days;
    daysEl.style.cursor = 'pointer';
    daysEl.title = '点击修改日期';
    daysEl.onclick = () => {
        const overlay = document.createElement('div');
        overlay.className = 'cp-modal-overlay';
        const currentDate = new Date(rel.startDate).toISOString().slice(0, 10);
        overlay.innerHTML = `
            <div class="cp-modal-box">
                <div class="cp-modal-title">修改在一起日期 📅</div>
                <div class="cp-modal-content">
                    <input type="date" id="cpEditStartDate" style="width:100%;padding:10px;border:1px solid #eee;border-radius:8px;font-size:14px;box-sizing:border-box;" value="${currentDate}">
                </div>
                <div class="cp-modal-btns">
                    <button class="cp-modal-btn cp-modal-cancel">取消</button>
                    <button class="cp-modal-btn cp-modal-confirm">保存</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        overlay.querySelector('.cp-modal-cancel').onclick = () => overlay.remove();
        overlay.querySelector('.cp-modal-confirm').onclick = () => {
            const dateVal = document.getElementById('cpEditStartDate').value;
            if (!dateVal) return;
            const newTs = new Date(dateVal).getTime();
            if (newTs > Date.now()) return this.toast('日期不能超过今天');
            this.store.updateRel(r => { r.startDate = newTs; });
            overlay.remove();
            this.renderHome();
            this.toast('日期已更新 💕');
        };
    };
}


        // 纪念日检测
        if (partner && (days % 100 === 0 || days === 365 || days === 520)) {
            this._checkAnniversaryTrigger(partner, days);
        }

        this._updateTreeHealth();
        this._renderDilemmas();
    }
// [下一行] async _checkAnniversaryTrigger(partner, days) {

// [下一行] async _checkAnniversaryTrigger(partner, days) {

    async _checkAnniversaryTrigger(partner, days) {
        if (!partner) return;
        const key = `anniversary_${partner.id}_${days}`;
        if (localStorage.getItem(key)) return;

        if (this._hasApi()) {
            try {
                const prompt = `今天是你们在一起的第${days}天纪念日。你扮演${partner.name}。\n人设:${partner.persona || '温柔体贴'}\n请写一段感人的纪念日寄语(100字以上)。要有真情实感有细节有回忆。`;
                const msg = await window.API.callAI([{ role: 'system', content: prompt }], this._getApiConfig());
                this.toast(`🎉 第${days}天纪念日！`);
                setTimeout(() => cpModal(`🎉 第${days}天纪念日`, `${partner.name}:\n\n${msg}`), 500);

                this._addMemory('anniversary', `第${days}天纪念日 ${partner.name}说了: ${msg}`);
                localStorage.setItem(key, 'true');
            } catch (e) { console.error(e); }
        } else {
            this.toast(`🎉 今天是在一起第${days}天！`);
            localStorage.setItem(key, 'true');
        }
    }

    _updateTreeHealth() {
        const rel = this.store.getRel();
        if (!rel || !rel.wishTree) return;
        const now = Date.now();
        const hoursSinceWater = (now - (rel.wishTree.lastWatered || now)) / (1000 * 60 * 60);
        const daysSinceWater = Math.floor(hoursSinceWater / 24);
        if (daysSinceWater > 0) {
            this.store.updateRel(r => {
                r.wishTree.health = Math.max(0, r.wishTree.health - daysSinceWater * 5);
            });
        }
    }

    _renderDilemmas() {
        const rel = this.store.getRel();
        const dilemmas = (rel && Array.isArray(rel.dilemmas)) ? rel.dilemmas : [];
        const section = document.getElementById('dilemmaSection');
        const list = document.getElementById('dilemmaList');

        if (dilemmas.length === 0) {
            if (section) section.style.display = 'none';
            return;
        }

        if (section) section.style.display = 'block';
        if (!list) return;
        list.innerHTML = '';
        dilemmas.slice(0, 8).forEach((d, i) => {
            const card = document.createElement('div');
            card.className = 'cp-dilemma-card';
            card.style.background = STICKY_COLORS[i % STICKY_COLORS.length];
            card.textContent = d.content;
            list.appendChild(card);
        });
    }

    // ========================================
    // 照片墙（iCity风格动态流）
    // ========================================
// [示例：在 renderPhotoFeed 开头处理]
    async renderPhotoFeed() {
        const partner = await this._getPartner();
        const titleEl = document.querySelector('#cpPhotoPage .cp-sub-title');
        if (titleEl && partner) {
            titleEl.innerText = `${partner.name}的照片墙`;
        }
        // ... 原有逻辑

        const list = document.getElementById('photoList');
        list.innerHTML = '';
        list.style.display = 'block';

        const rel = this.store.getRel();
        const feed = (rel && Array.isArray(rel.photoFeed)) ? rel.photoFeed : [];

        const user = this._getUser();

        if (feed.length === 0) {
            list.innerHTML = '<div style="text-align:center;padding:40px;color:#ccc;font-size:13px;">还没有动态点右上角+发一条吧~<br>或者在首页点✨生成角色的动态</div>';
            return;
        }

        for (const post of feed) {
            const isMe = post.senderId === 'user';
            const name = isMe ? (user.name || '我') : (partner ? partner.name : 'TA');
            let avatar = isMe ? (user.avatar || '') : (partner ? partner.avatar : '');
            avatar = await this._resolveAvatar(avatar, name);

            const card = document.createElement('div');
            card.className = 'cp-feed-card';
            card.style.position = 'relative';

            // Header
            let html = `
                <div class="cp-feed-header">
                    <div class="cp-feed-avatar" style="background-image:url('${avatar}')"></div>
                    <div class="cp-feed-info">
                        <div class="cp-feed-name">${name}</div>
                        <div class="cp-feed-time">${this._formatTime(post.time)}</div>
                    </div>
                </div>
            `;

            // Content
            if (post.type === 'image' && post.imageId) {
                let imgUrl = '';
                if (window.db) imgUrl = await window.db.getImage(post.imageId);
                html += `<img class="cp-feed-img" src="${imgUrl}" alt="动态图片" onclick="document.getElementById('cpPhotoModalImg').src='${imgUrl}';document.getElementById('cpPhotoModal').style.display='flex';">`;
            } else if (post.type === 'text' && post.content) {
                html += `
                    <div class="cp-feed-text-envelope" onclick="this.classList.add('opened')">
                        <span class="envelope-icon">✉️</span>
                        <span class="envelope-hint">点击打开</span>
                        <div class="cp-feed-text-content">${post.content}</div>
                    </div>
                `;
            }

            // Caption
            if (post.caption) {
                html += `<div class="cp-feed-caption">${post.caption}</div>`;
            }

            // Actions
            html += `
                <div class="cp-feed-actions-row">
                    <button class="cp-feed-act-btn feed-edit-btn">编辑</button>
                    <button class="cp-feed-act-btn feed-del-btn">删除</button>
                </div>
            `;

            // 管理模式复选框
            html += `<div class="cp-feed-manage-check" data-id="${post.id}"></div>`;

            card.innerHTML = html;

            // 删除
            card.querySelector('.feed-del-btn').onclick = () => {
                if (confirm('删除这条动态？')) {
                    this.store.updateRel(r => { r.photoFeed = (r.photoFeed || []).filter(p => p.id !== post.id); });
                    this.renderPhotoFeed();
                    this.toast('已删除');
                }
            };

            // 编辑配文
            card.querySelector('.feed-edit-btn').onclick = () => {
                const newCaption = prompt('编辑配文:', post.caption || '');
                if (newCaption !== null) {
                    this.store.updateRel(r => {
                        const p = (r.photoFeed || []).find(x => x.id === post.id);
                        if (p) p.caption = newCaption.trim();
                    });
                    this.renderPhotoFeed();
                    this.toast('已修改');
                }
            };

            list.appendChild(card);
        }
    }

    // 打开发帖弹窗
    _openPostComposer() {
        const existing = document.querySelector('.cp-post-composer');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.className = 'cp-post-composer';

        let postType = 'image';
        let selectedFile = null;

        overlay.innerHTML = `
            <div class="cp-post-composer-inner">
                <h4>发布动态</h4>
                <div class="post-type-tabs">
                    <div class="post-type-tab active" data-type="image">📷 图片</div>
                    <div class="post-type-tab" data-type="text">✏️ 文字</div>
                </div>
                <div id="postImageSection">
                    <div class="cp-cuddle-upload-btn" id="postPickImage" style="margin-bottom:10px;">点击选择图片</div>
                    <img class="post-image-preview" id="postPreviewImg">
                </div>
                <div id="postTextSection" style="display:none;">
                    <textarea id="postTextContent" placeholder="写下你想说的..."></textarea>
                </div>
                <textarea id="postCaption" placeholder="配文（可选）" style="min-height:60px;"></textarea>
                <button class="post-submit-btn">发布</button>
            </div>
        `;

        document.body.appendChild(overlay);

        // 关闭
        overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

        // 类型切换
        overlay.querySelectorAll('.post-type-tab').forEach(tab => {
            tab.onclick = () => {
                overlay.querySelectorAll('.post-type-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                postType = tab.dataset.type;
                document.getElementById('postImageSection').style.display = postType === 'image' ? 'block' : 'none';
                document.getElementById('postTextSection').style.display = postType === 'text' ? 'block' : 'none';
            };
        });

        // 选择图片
        document.getElementById('postPickImage').onclick = () => {
            document.getElementById('feedPhotoInput').onclick = null;
            document.getElementById('feedPhotoInput').onchange = (e) => {
                selectedFile = e.target.files[0];
                if (selectedFile) {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                        const preview = document.getElementById('postPreviewImg');
                        preview.src = ev.target.result;
                        preview.style.display = 'block';
                    };
                    reader.readAsDataURL(selectedFile);
                }
                e.target.value = '';
            };
            document.getElementById('feedPhotoInput').click();
        };

        // 发布
        overlay.querySelector('.post-submit-btn').onclick = async () => {
            const caption = document.getElementById('postCaption').value.trim();

            if (postType === 'image') {
                if (!selectedFile) return this.toast('请选择一张图片');
                if (!window.db) return this.toast('数据库未就绪');
                const imgId = await window.db.saveImage(selectedFile);
                this.store.updateRel(r => {
                    if (!r.photoFeed) r.photoFeed = [];
                    r.photoFeed.unshift({
                        id: Date.now(),
                        senderId: 'user',
                        type: 'image',
                        imageId: imgId,
                        content: null,
                        caption: caption || null,
                        time: Date.now()
                    });
                });
                this._addMemory('photo', `用户发了一张照片${caption ? ' 配文:' + caption : ''}`);
            } else {
                const content = document.getElementById('postTextContent').value.trim();
                if (!content) return this.toast('请输入内容');
                this.store.updateRel(r => {
                    if (!r.photoFeed) r.photoFeed = [];
                    r.photoFeed.unshift({
                        id: Date.now(),
                        senderId: 'user',
                        type: 'text',
                        imageId: null,
                        content: content,
                        caption: caption || null,
                        time: Date.now()
                    });
                });
                this._addMemory('photo_text', `用户发了文字动态: ${content.substring(0, 60)}`);
            }

            overlay.remove();
            this.renderPhotoFeed();
            this.toast('发布成功！');
        };
    }

    // ========================================
    // 碎碎念
    // ========================================
    async renderNotes() {
        const list = document.getElementById('noteList');
        list.innerHTML = '';
// [上一行] async renderNotes() {
// ...
        const rel = this.store.getRel();
        const notes = (rel && Array.isArray(rel.notes)) ? rel.notes : [];
        const partner = await this._getPartner(); // 🔴 必须加 await
        const user = await this._getQQData().then(d => d.user || {}); // 🔴 必须同步获取
// ...


        for (const n of notes) {
            const isMe = n.senderId === 'user';
            const name = isMe ? (user.name || '我') : (partner ? partner.name : 'TA');
            let avatar = isMe ? (user.avatar || '') : (partner ? partner.avatar : '');
            avatar = await this._resolveAvatar(avatar, name);

            const card = document.createElement('div');
            card.className = 'cp-note-card';
            card.innerHTML = `
                <div class="cp-note-head">
                    <div class="cp-note-av" style="background-image:url('${avatar}')"></div>
                    <span class="cp-note-name">${name}</span>
                    <span class="cp-note-time">${this._formatTime(n.time)}</span>
                </div>
                <div class="cp-note-body">${n.content}</div>
                <div class="cp-note-actions">
                    <button class="cp-note-act-btn cp-note-edit-btn">编辑</button>
                    <button class="cp-note-act-btn cp-note-del-btn">删除</button>
                </div>
            `;
            card.querySelector('.cp-note-del-btn').onclick = () => {
                if (confirm('删除这条碎碎念？')) {
                    this.store.updateRel(r => { r.notes = r.notes.filter(x => x.id !== n.id); });
                    this.renderNotes();
                    this.toast('已删除');
                }
            };
            card.querySelector('.cp-note-edit-btn').onclick = () => {
                const newText = prompt('编辑内容:', n.content);
                if (newText !== null && newText.trim()) {
                    this.store.updateRel(r => {
                        const item = r.notes.find(x => x.id === n.id);
                        if (item) item.content = newText.trim();
                    });
                    this.renderNotes();
                    this.toast('已修改');
                }
            };
            list.appendChild(card);
        }

        if (notes.length === 0) {
            list.innerHTML = '<div style="text-align:center;padding:40px;color:#ccc;font-size:13px;">还没有碎碎念说点什么吧~</div>';
        }
    }

    async sendNote() {
        const input = document.getElementById('noteInput');
        const text = input.value.trim();
        if (!text) return;

        this.store.updateRel(r => {
            if (!r.notes) r.notes = [];
            r.notes.unshift({ id: Date.now(), senderId: 'user', content: text, time: Date.now() });
        });
        input.value = '';
        this.renderNotes();

        if (this._hasApi()) {
            const partner = await this._getPartner();
            if (!partner) return;

            const ctx = await this._buildMemoryContext();
            const pronouns = this._getPronounInstructions(false);
            const prompt = `你扮演${partner.name}。\n${ctx}\n${pronouns}\n用户在情侣空间发了碎碎念:"${text}"\n请回复一条碎碎念(100-150字)。要有语气词有情感有口语感。直接回复内容不要加前缀。不要扮演用户。`;
            try {
                this.showLoading('思考中...');
                const reply = await window.API.callAI([{ role: 'system', content: prompt }], this._getApiConfig());
                this.store.updateRel(r => {
                    r.notes.unshift({ id: Date.now(), senderId: partner.id, content: reply, time: Date.now() });
                });
                this._addMemory('note', `用户说"${text}" ${partner.name}回复"${reply}"`);
                this.renderNotes();
            } catch (e) { console.error(e); }
            finally { this.hideLoading(); }
        }
    }

    // ========================================
    // 恋爱日记（完整系统）
    // ========================================
    async renderLoveDiaries() {
        const list = document.getElementById('loveDiaryList');
        list.innerHTML = '';
        const rel = this.store.getRel();
        const diaries = (rel && Array.isArray(rel.loveDiaries)) ? rel.loveDiaries : [];
// [上一行] const diaries = (rel && Array.isArray(rel.loveDiaries)) ? rel.loveDiaries : [];
        const partner = await this._getPartner(); // 确保这里带 await
        const qqData = await this._getQQData();   // 这里的名字也要拿最新的
        const user = qqData.user || { name: '我' };
// [下一行] if (diaries.length === 0) {


        if (diaries.length === 0) {
            list.innerHTML = '<div style="text-align:center;padding:40px;color:#ccc;font-size:13px;">还没有日记点右上角✏️写一篇<br>或在首页点✨生成角色的日记</div>';
            return;
        }

        for (const d of diaries) {
            const isMe = d.senderId === 'user';
            const name = isMe ? (user.name || '我') : (partner ? partner.name : 'TA');
            let avatar = isMe ? (user.avatar || '') : (partner ? partner.avatar : '');
            avatar = await this._resolveAvatar(avatar, name);

            const card = document.createElement('div');
            card.className = 'cp-diary-book';

            // 角色日记且未打开 → 显示锁
            if (!isMe && d._hidden !== false) {
                card.innerHTML = `
                    <div class="cp-diary-lock diary-lock-toggle">
                        <div class="lock-icon">📔🔒</div>
                        <div class="lock-text">${name}的日记 · 点击偷看</div>
                    </div>
                    <div class="diary-hidden-body" style="display:none;"></div>
                `;
                const lockEl = card.querySelector('.diary-lock-toggle');
                lockEl.onclick = () => {
                    lockEl.style.display = 'none';
                    const body = card.querySelector('.diary-hidden-body');
                    body.style.display = 'block';
                    body.innerHTML = this._buildDiaryInner(d, name, avatar, isMe, user, partner);
                    this._bindDiaryEvents(card, d, isMe, name, user, partner);
                };
            } else {
                card.innerHTML = this._buildDiaryInner(d, name, avatar, isMe, user, partner);
                this._bindDiaryEvents(card, d, isMe, name, user, partner);
            }

            list.appendChild(card);
        }
    }

    _buildDiaryInner(d, name, avatar, isMe, user, partner) {
        const weather = d.weather || '';
        const mood = d.mood || '';
        const comments = (d.comments && Array.isArray(d.comments)) ? d.comments : [];

        let commentsHTML = '';
        comments.forEach(c => {
            const cName = c.senderId === 'user' ? (user.name || '我') : (partner ? partner.name : 'TA');
            commentsHTML += `<div class="diary-comment-item"><b>${cName}:</b> ${c.content}</div>`;
        });

        return `
            <div class="diary-date-stamp">${this._formatDate(d.time)}</div>
            ${(weather || mood) ? `<div class="diary-weather-mood">${weather ? `<span>${weather}</span>` : ''}${mood ? `<span>${mood}</span>` : ''}</div>` : ''}
            <div class="diary-author-line">
                <div class="diary-author-av" style="background-image:url('${avatar}')"></div>
                <span class="diary-author-name">${name}的日记</span>
            </div>
            <div class="diary-text">${d.content}</div>
            <div class="diary-comments-section">
                ${commentsHTML}
                <div class="diary-comment-input-row">
                    <input type="text" placeholder="写评语..." class="diary-ci">
                    <button class="diary-cs">发送</button>
                </div>
            </div>
            <div class="cp-diary-actions-bar">
                 ${isMe ? '<button class="diary-edit-btn">编辑</button>' : '<button class="diary-reroll-btn">🔄 重写</button>'}


                <button class="diary-del-btn">删除</button>
            </div>
        `;
    }

    _bindDiaryEvents(card, d, isMe, name, user, partner) {
        const delBtn = card.querySelector('.diary-del-btn');
        if (delBtn) delBtn.onclick = () => {
            if (confirm('删除这篇日记？')) {
                this.store.updateRel(r => { r.loveDiaries = r.loveDiaries.filter(x => x.id !== d.id); });
                this.renderLoveDiaries();
                this.toast('已删除');
            }
        };

        const editBtn = card.querySelector('.diary-edit-btn');
        if (editBtn) editBtn.onclick = () => {
            this._openDiaryEditor(d);
        };
        const rerollBtn = card.querySelector('.diary-reroll-btn');
        if (rerollBtn) rerollBtn.onclick = async () => {
            if (!this._hasApi()) return this.toast('请先配置API Key');
            if (confirm('确定要让TA重新写这篇日记吗？')) {
                this._rerollDiary(d, partner);
            }
        };

        const sendBtn = card.querySelector('.diary-cs');
        if (sendBtn) sendBtn.onclick = async () => {
            const inp = card.querySelector('.diary-ci');
            const txt = inp.value.trim();
            if (!txt) return;
            this.store.updateRel(r => {
                const item = r.loveDiaries.find(x => x.id === d.id);
                if (item) {
                    if (!item.comments) item.comments = [];
                    item.comments.push({ id: Date.now(), senderId: 'user', content: txt, time: Date.now() });
                }
            });
            this._addMemory('diary_comment', `用户给${isMe ? '自己' : name}的日记写了评语:"${txt}"`);
            inp.value = '';
            this.renderLoveDiaries();
            this.toast('评语已发送');

            // 角色回复评语
            if (!isMe && this._hasApi()) {
                const p = this._getPartner();
                if (!p) return;
                const ctx = await this._buildMemoryContext();
                const pronouns = this._getPronounInstructions(false);
                const prompt = `你扮演${p.name}。\n${ctx}\n${pronouns}\n用户给你的日记写了评语:"${txt}"\n你的日记内容是:"${d.content.substring(0, 200)}"\n请写一句评语回复(40-60字，有情感)。直接写内容。`;
                try {
                    const reply = await window.API.callAI([{ role: 'system', content: prompt }], this._getApiConfig());
                    this.store.updateRel(r => {
                        const item = r.loveDiaries.find(x => x.id === d.id);
                        if (item) {
                            if (!item.comments) item.comments = [];
                            item.comments.push({ id: Date.now(), senderId: p.id, content: reply, time: Date.now() });
                        }
                    });
                    this._addMemory('diary_reply', `${p.name}看到评语"${txt}"后回复:"${reply}"`);
                    this.renderLoveDiaries();
                } catch (e) { console.error(e); }
            }
        };
    }
    async _rerollDiary(diary, partner) {
        if (!partner) return;
        this.showLoading('角色正在重写日记...');
        try {
            const ctx = await this._buildMemoryContext();
            const pronouns = this._getPronounInstructions(false);
            const prompt = `你扮演${partner.name}。\n${ctx}\n${pronouns}\n刚才你写了一篇日记但感觉不够好。请你重新写一篇恋爱日记(500-800字)。\n要求：第一人称情感真挚，有细节。换一个角度或强调不同的内容不要和之前完全一样。直接写内容不要加前缀。`;
            const newContent = await this._callAIExtended(prompt, 4096);
            if (newContent) {
                this.store.updateRel(r => {
                    const d = r.loveDiaries.find(x => x.id === diary.id);
                    if (d) {
                        d.content = newContent;
                        d.weather = this._randomPick(WEATHER_OPTIONS);
                        d.mood = this._randomPick(MOOD_OPTIONS);
                    }
                });
                this._addMemory('diary_reroll', `用户让${partner.name}重写了日记`);
                this.renderLoveDiaries();
                this.toast('重写成功！');
            }
        } catch (e) {
            console.error(e);
            this.toast('重写失败');
        } finally {
            this.hideLoading();
        }
    }

    // 打开日记编辑器
    _openDiaryEditor(existingDiary = null) {
        const existing = document.querySelector('.cp-diary-editor-overlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.className = 'cp-diary-editor-overlay';

        let selectedWeather = existingDiary?.weather || '';
        let selectedMood = existingDiary?.mood || '';

        let weatherChips = WEATHER_OPTIONS.map(w =>
            `<div class="editor-chip ${selectedWeather === w ? 'active' : ''}" data-weather="${w}">${w}</div>`
        ).join('');

        let moodChips = MOOD_OPTIONS.map(m =>
            `<div class="editor-chip ${selectedMood === m ? 'active' : ''}" data-mood="${m}">${m}</div>`
        ).join('');

        overlay.innerHTML = `
            <div class="cp-diary-editor">
                <button class="cp-diary-editor-close">×</button>
                <h3>${existingDiary ? '编辑日记' : '📖 写日记'}</h3>
                <div class="editor-row">
                    <label>天气</label>
                    <div class="editor-chips weather-chips">${weatherChips}</div>
                </div>
                <div class="editor-row">
                    <label>心情</label>
                    <div class="editor-chips mood-chips">${moodChips}</div>
                </div>
                <textarea id="diaryEditorContent" placeholder="今天想写点什么...">${existingDiary ? existingDiary.content : ''}</textarea>
                <button class="editor-submit">${existingDiary ? '保存修改' : '保存日记'}</button>
            </div>
        `;

        document.body.appendChild(overlay);

        // 关闭
        overlay.querySelector('.cp-diary-editor-close').onclick = () => overlay.remove();
        overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

        // 天气选择
        overlay.querySelectorAll('.weather-chips .editor-chip').forEach(chip => {
            chip.onclick = () => {
                overlay.querySelectorAll('.weather-chips .editor-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                selectedWeather = chip.dataset.weather;
            };
        });

        // 心情选择
        overlay.querySelectorAll('.mood-chips .editor-chip').forEach(chip => {
            chip.onclick = () => {
                overlay.querySelectorAll('.mood-chips .editor-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                selectedMood = chip.dataset.mood;
            };
        });

        // 提交
        overlay.querySelector('.editor-submit').onclick = () => {
            const content = document.getElementById('diaryEditorContent').value.trim();
            if (!content) return this.toast('日记内容不能为空');

            if (existingDiary) {
                this.store.updateRel(r => {
                    const d = r.loveDiaries.find(x => x.id === existingDiary.id);
                    if (d) {
                        d.content = content;
                        d.weather = selectedWeather;
                        d.mood = selectedMood;
                    }
                });
                this.toast('已保存修改');
            } else {
                this.store.updateRel(r => {
                    if (!r.loveDiaries) r.loveDiaries = [];
                    r.loveDiaries.unshift({
                        id: Date.now(),
                        senderId: 'user',
                        content: content,
                        weather: selectedWeather,
                        mood: selectedMood,
                        comments: [],
                        time: Date.now(),
                        _hidden: false
                    });
                });
                this._addMemory('user_diary', `用户写了日记:"${content.substring(0, 80)}"`);
                this.toast('日记已保存 📖');
            }

            overlay.remove();
            this.renderLoveDiaries();
        };
    }

    // ========================================
    // 许愿树
    // ========================================
    
async renderWishTree(
) {
        const rel = this.store.getRel
();
        if (!rel) return
;
        const tree = rel.wishTree || { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };

        const healthFill = document.getElementById('treeHealthFill');
        const healthText = document.getElementById('treeHealthText');
        if (healthFill) {
            healthFill.style.width = tree.health + '%';
            healthFill.style.background = tree.health > 50 ? '#4caf50' : tree.health > 20 ? '#ffc107' : '#f44336';
        }
        if (healthText) healthText.textContent = `健康度 ${tree.health}%`;

        const visual = document.getElementById('treeVisual');
        if (visual) {
            if (tree.health >= 80) visual.textContent = '🌳';
            else if (tree.health >= 50) visual.textContent = '🌿';
            else if (tree.health >= 20) visual.textContent = '🌱';
            else visual.textContent = '🥀';
        }

        
const wishList = document.getElementById('wishList'
);
        if (!wishList) return
;
        wishList.
innerHTML = ''
;
        const wishes = (Array.isArray(tree.wishes)) ? tree.wishes
 : [];
        const partner = await this._getPartner(); // 🔴 核心修复：异步获取
        const qqData = await this._getQQData
();
        const userName = qqData.user?.name || '我'
;

        if (wishes.length === 0) {
            wishList.innerHTML = '<div style="text-align:center;padding:20px;color:#ccc;font-size:13px;">树上还没有许愿牌~</div>';
        } else {
            wishes.forEach(w => {
                const isMe = w.senderId === 'user';
                const name = isMe ? '我' : (partner ? partner.name : 'TA');
                const card = document.createElement('div');
                card.className = 'cp-wish-card';
                card.innerHTML = `
                    <div class="cp-wish-sender">${name}</div>
                    <div class="cp-wish-text">${w.content}</div>
                    <div class="cp-wish-time">${this._formatTime(w.time)}</div>
                `;
                wishList.appendChild(card);
            });
        }

        const waterList = document.getElementById('waterLogList');
        if (!waterList) return;
        waterList.innerHTML = '';
        const logs = (Array.isArray(tree.waterLogs)) ? tree.waterLogs : [];

        if (logs.length === 0) {
            waterList.innerHTML = '<div style="text-align:center;padding:16px;color:#ccc;font-size:13px;">还没有浇水记录</div>';
        } else {
            logs.slice(0, 20).forEach(l => {
                const isMe = l.senderId === 'user';
                const name = isMe ? userName : (partner ? partner.name : 'TA'
);
                const item = document.createElement('div');
                item.className = 'cp-water-log-item';
                item.innerHTML = `
                    <div class="cp-water-log-icon">💧</div>
                    <div class="cp-water-log-info">
                        <div class="cp-water-log-name">${name}</div>
                        <div class="cp-water-log-msg">${l.message || '浇了水~'}</div>
                        <div class="cp-water-log-time">${this._formatTime(l.time)}</div>
                    </div>
                `;
                waterList.appendChild(item);
            });
        }
    }

    async waterTree() {

        this.store.updateRel(r => {
            if (!r.wishTree) r.wishTree = { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };
            r.wishTree.health = Math.min(100, r.wishTree.health + 15);
            r.wishTree.lastWatered = Date.now();
            if (!r.wishTree.waterLogs) r.wishTree.waterLogs = [];
            r.wishTree.waterLogs.unshift({
                id: Date.now(),
                senderId: 'user',
                message: '给树浇了水 🌊',
                time: Date.now()
            });
        });
        this.toast('浇水成功！💧');
        this.renderWishTree();

        const rel = this.store.getRel();
        const charWishes = (rel.wishTree.wishes || []).filter(w => w.senderId !== 'user' && !w.seen);
        if (charWishes.length > 0 && Math.random() > 0.3) {
            const w = this._randomPick(charWishes);
                        const partner = await this._getPartner();

            setTimeout(() => {
                cpModal('💫 发现了一个许愿牌', `${partner ? partner.name : 'TA'}:\n\n"${w.content}"`, () => {
                    this.store.updateRel(r => {
                        const wish = r.wishTree.wishes.find(x => x.id === w.id);
                        if (wish) wish.seen = true;
                    });
                });
            }, 500);

        }
    }

    addUserWish() {
        const content = prompt('写下你的愿望...');
        if (content && content.trim()) {
            this.store.updateRel(r => {
                if (!r.wishTree) r.wishTree = { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };
                if (!r.wishTree.wishes) r.wishTree.wishes = [];
                r.wishTree.wishes.unshift({
                    id: Date.now(),
                    senderId: 'user',
                    content: content.trim(),
                    time: Date.now(),
                    seen: true
                });
            });
            this._addMemory('wish', `用户挂了许愿牌:"${content.trim()}"`);
            this.renderWishTree();
            this.toast('许愿牌已挂上 🏷️');
        }
    }

    async generateWishTreeActivity() {
        if (!this._hasApi()) return this.toast('请先配置API Key');
        const partner = await this._getPartner();
        if (!partner) return;


        this.showLoading('角色正在许愿和浇水...');
        const ctx = await this._buildMemoryContext();
        const pronouns = this._getPronounInstructions(false);

        try {
            const prompt = `你扮演${partner.name}。\n${ctx}\n${pronouns}\n请完成以下两件事：
1. 在许愿树上写一个许愿牌表达对用户真挚的心愿(50-80字)。
2. 给树浇水时说一句碎碎念(30字)。

用这个格式回复不要加别的：
许愿：（你的心愿）
浇水：（你的碎碎念）`;
            const raw = await window.API.callAI([{ role: 'system', content: prompt }], this._getApiConfig());

            let wishContent = '';
            let waterMsg = '';
            const wishMatch = raw.match(/许愿[：:](.+?)(?=浇水|$)/s);
            const waterMatch = raw.match(/浇水[：:](.+)/s);
            if (wishMatch) wishContent = wishMatch[1].trim();
            if (waterMatch) waterMsg = waterMatch[1].trim();
            if (!wishContent) wishContent = raw.substring(0, 80);
            if (!waterMsg) waterMsg = '浇了水~';

            this.store.updateRel(r => {
                if (!r.wishTree) r.wishTree = { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };
                r.wishTree.wishes.unshift({ id: Date.now(), senderId: partner.id, content: wishContent, time: Date.now(), seen: false });
                r.wishTree.health = Math.min(100, r.wishTree.health + 10);
                r.wishTree.lastWatered = Date.now();
                r.wishTree.waterLogs.unshift({ id: Date.now(), senderId: partner.id, message: waterMsg, time: Date.now() });
            });
            this._addMemory('wish_tree', `${partner.name}挂了许愿牌:"${wishContent}" 浇水时说:"${waterMsg}"`);
            this.renderWishTree();
            this.toast(`${partner.name}挂了许愿牌并浇了水~`);
        } catch (e) {
            console.error(e);
            this.toast('生成失败');
        } finally {
            this.hideLoading();
        }
    }

    // ========================================
    // 宠物（AI驱动）
    // ========================================
    openPet() {
        const rel = this.store.getRel();
        if (rel && rel.pet && rel.pet.type) {
            this.renderPetPage();
            this.showPage('cpPetPage');
        } else {
            this.showPage('cpPetSelectPage');
        }
    }

    selectPet(type) {
        let name = '';
        if (type === 'custom') {
            name = prompt('给你的宠物取个名字:') || '小宝';
        } else {
            name = prompt(`给你的${type === 'cat' ? '猫咪' : '狗狗'}取个名字:`) || (type === 'cat' ? '咪咪' : '旺旺');
        }

        this.store.updateRel(r => {
            r.pet = {
                type: type,
                name: name,
                photo: null,
                mood: 100,
                hunger: 100,
                clean: 100,
                lastFed: Date.now(),
                lastBathed: Date.now(),
                logs: []
            };
        });
        this._addMemory('pet', `用户和${this._getPartner()?.name || 'TA'}一起养了一只${type === 'cat' ? '猫咪' : type === 'dog' ? '狗狗' : '宠物'}叫${name}`);
        this.renderPetPage();
        this.showPage('cpPetPage');
        this.toast(`${name} 来到了你们的家！`);
    }

    async renderPetPage() {
// [上一行] async renderPetPage() {
        const rel = this.store.getRel();
        if (!rel || !rel.pet) return;

        // 🔴 核心修复：在养宠页也必须找保镖要到 partner 信息否则名字会丢
        const partner = await this._getPartner();
        const pet = rel.pet;
// [下一行] const defaults = PET_DEFAULTS[pet.type] || PET_DEFAULTS.custom;

        const defaults = PET_DEFAULTS[pet.type] || PET_DEFAULTS.custom;

        // [上一行]        const defaults = PET_DEFAULTS[pet.type] || PET_DEFAULTS.custom;
// [被替换的代码] document.getElementById('petPageTitle').textContent = pet.name || '我的宠物';

const titleEl = document.getElementById('petPageTitle');
if (titleEl) {
    titleEl.innerHTML = `${pet.name || '我的宠物'} <span class="cp-pet-rename-btn" style="font-size:12px;color:#999;cursor:pointer;margin-left:8px;padding:2px 6px;border:1px solid #ddd;border-radius:8px;background:#fff;">✏️ 改名</span><span class="cp-pet-abandon-btn" style="font-size:12px;color:#e74c3c;cursor:pointer;margin-left:6px;padding:2px 6px;border:1px solid #f5c6c6;border-radius:8px;background:#fff;">🚪 放弃</span>`;
    const renameBtn = titleEl.querySelector('.cp-pet-rename-btn');
    if (renameBtn) renameBtn.onclick = () => this.renamePet();
    const abandonBtn = titleEl.querySelector('.cp-pet-abandon-btn');
    if (abandonBtn) abandonBtn.onclick = () => this.abandonPet();
}


// [下一行]        // 状态衰减


        // 状态衰减
        const now = Date.now();
        const hoursSinceFed = (now - (pet.lastFed || now)) / (1000 * 60 * 60);
        const hoursSinceBath = (now - (pet.lastBathed || now)) / (1000 * 60 * 60);
        let hunger = Math.max(0, 100 - Math.floor(hoursSinceFed * 3));
        let clean = Math.max(0, 100 - Math.floor(hoursSinceBath * 2));
        let mood = Math.max(0, Math.min(100, Math.floor((hunger + clean) / 2)));
        this.store.updateRel(r => {
            r.pet.hunger = hunger;
            r.pet.clean = clean;
            r.pet.mood = mood;
        });

        document.getElementById('petMoodBar').style.width = mood + '%';
        document.getElementById('petMoodVal').textContent = mood;
        document.getElementById('petHungerBar').style.width = hunger + '%';
        document.getElementById('petHungerVal').textContent = hunger;
        document.getElementById('petCleanBar').style.width = clean + '%';
        document.getElementById('petCleanVal').textContent = clean;

        if (pet.photo && window.db) {
            const url = await window.db.getImage(pet.photo);
            document.getElementById('petEmojiDisplay').style.display = 'none';
            document.getElementById('petImgDisplay').style.display = 'block';
            document.getElementById('petTouchBtns').style.display = 'none';
            document.getElementById('petPhoto').src = url;
        } else {
            document.getElementById('petEmojiDisplay').style.display = 'block';
            document.getElementById('petEmojiDisplay').textContent = defaults.emoji;
            document.getElementById('petImgDisplay').style.display = 'none';
            document.getElementById('petTouchBtns').style.display = 'flex';
        }

        this._renderPetLog();
    }

    _renderPetLog() {
        const rel = this.store.getRel();
        const logs = (rel && rel.pet && Array.isArray(rel.pet.logs)) ? rel.pet.logs : [];
        const logEl = document.getElementById('petLog');
        if (!logEl) return;
        logEl.innerHTML = '';
        if (logs.length === 0) {
            logEl.innerHTML = '<div style="text-align:center;padding:16px;color:#ccc;font-size:12px;">还没有互动记录</div>';
            return;
        }
        logs.slice(0, 20).forEach(l => {
            const item = document.createElement('div');
            item.className = 'cp-pet-log-item';
            let text = l.action;
            if (l.petReaction) text += ` → ${l.petReaction.substring(0, 40)}...`;
            if (l.characterComment) text += ` 💬 ${l.characterComment.substring(0, 30)}...`;
            item.innerHTML = `${text} <span>${this._formatTime(l.time)}</span>`;
            logEl.appendChild(item);
        });
    }
// [上一行]        });
// [上一行]    }

    renamePet() {
        const rel = this.store.getRel();
        if (!rel || !rel.pet) return;
        const oldName = rel.pet.name;
        const newName = prompt('给宠物换个新名字吧:', oldName);
        if (newName && newName.trim() && newName.trim() !== oldName) {
            this.store.updateRel(r => {
                if (r.pet) r.pet.name = newName.trim();
            });
            this.renderPetPage();
            this.toast('宠物改名成功！');
            this._addMemory('pet_rename', `用户给宠物改名了，将"${oldName}"改为了"${newName.trim()}"`);
        }
    }

// [下一行]    async touchPet(part) {
// [下一行]        const rel = this.store.getRel();
async abandonPet() {
    const rel = this.store.getRel();
    if (!rel || !rel.pet) return;
    const petName = rel.pet.name;
    const confirmed = await cpConfirm('放弃宠物 🐾', `确定要和 "${petName}" 说再见吗？\n这个操作无法撤销。`);
    if (!confirmed) return;
    this.store.updateRel(r => { r.pet = null; });
    this._addMemory('pet_abandon', `用户放弃了宠物"${petName}"`);
    this.toast(`${petName} 去了新的家 🏡`);
    this.showPage('coupleHome');
}

    async touchPet(part) {
        const rel = this.store.getRel();
        if (!rel || !rel.pet) return;
        const pet = rel.pet;
        const defaults = PET_DEFAULTS[pet.type] || PET_DEFAULTS.custom;
        const partNames = { head: '摸头', chin: '摸下巴', belly: '摸肚子', tail: '摸尾巴', back: '摸背' };
        const actionText = partNames[part] || '互动';

        let reaction = '';
        let charComment = '';

        // ★ 优先从缓存读取不调API ★
        const cached = pet._cached;
        if (cached && cached.reactions && cached.reactions[part] && cached.reactions[part].length > 0) {
            const item = cached.reactions[part].shift();
            reaction = item.r || item.reaction || '';
            charComment = item.c || item.comment || '';
            // 保存消耗后的缓存
            this.store.updateRel(r => { r.pet._cached = cached; });
        } else {
            // 缓存用完了使用本地预设fallback
            const fallbackReactions = defaults.reactions[part] || defaults.reactions.head;
            reaction = this._randomPick(fallbackReactions);
        }

// [上一行] reaction = this._randomPick(fallbackReactions);
// [删除/替换以下内容]
// [上一行] reaction = this._randomPick(fallbackReactions);
        // 显示反馈
        const feedbackEl = document.getElementById('petFeedback');
        if (feedbackEl) {
            feedbackEl.innerHTML = `<div class="cp-pet-response-box">${reaction}</div>`;
            feedbackEl.style.display = 'block';
        }

        // 🔴 核心修复：必须 await 异步获取伴侣对象并增加兜底名字
        const partner = await this._getPartner();
        const pName = partner ? (partner.name || partner.realName) : 'TA';

        if (charComment) {
            const commentEl = document.getElementById('petCharComment');
            if (commentEl) {
                // 将原有的 this._getPartner()?.name 彻底存为 pName 变量使用
                commentEl.innerHTML = `<div class="cp-pet-char-comment-box">💬 ${pName}: ${charComment}</div>`;
                commentEl.style.display = 'block';
            }
        } else {
            const commentEl = document.getElementById('petCharComment');
            if (commentEl) commentEl.style.display = 'none';
        }
// [下一行] // 记录


        // 记录
        this.store.updateRel(r => {
            r.pet.mood = Math.min(100, r.pet.mood + 3);
            if (!r.pet.logs) r.pet.logs = [];
            r.pet.logs.unshift({
                id: Date.now(),
                action: actionText,
                petReaction: reaction,
                characterComment: charComment || null,
                time: Date.now()
            });
        });

        if (charComment) this._addMemory('pet_interact', `用户${actionText}宠物 角色评论:"${charComment}"`);
        this._renderPetLog();

        const updatedRel = this.store.getRel();
        document.getElementById('petMoodBar').style.width = updatedRel.pet.mood + '%';
        document.getElementById('petMoodVal').textContent = updatedRel.pet.mood;
    }


    async feedPet() {
        const rel = this.store.getRel();
        if (!rel || !rel.pet) return;
        const pet = rel.pet;
        const defaults = PET_DEFAULTS[pet.type] || PET_DEFAULTS.custom;

        let reaction = '';
        let charComment = '';

        // ★ 优先从缓存读取 ★
        const cached = pet._cached;
        if (cached && cached.feed && cached.feed.length > 0) {
            const item = cached.feed.shift();
            reaction = item.r || item.reaction || '';
            charComment = item.c || item.comment || '';
            this.store.updateRel(r => { r.pet._cached = cached; });
        } else {
            reaction = this._randomPick(defaults.feed);
        }

// 以 feedPet 为例，bathePet 逻辑相同
// [找到 charComment 赋值后]
        const feedbackEl = document.getElementById('petFeedback');
        if (feedbackEl) {
            feedbackEl.innerHTML = `<div class="cp-pet-response-box">🍖 ${reaction}</div>`;
            feedbackEl.style.display = 'block';
        }

        // 🔴 核心修复：异步获取最新伴侣名
        const partner = await this._getPartner();
        const pName = partner ? (partner.name || partner.realName) : 'TA';

        if (charComment) {
            const commentEl = document.getElementById('petCharComment');
            if (commentEl) {
                commentEl.innerHTML = `<div class="cp-pet-char-comment-box">💬 ${pName}: ${charComment}</div>`;
                commentEl.style.display = 'block';
            }
        
        } else {
            const commentEl = document.getElementById('petCharComment');
            if (commentEl) commentEl.style.display = 'none';
        }

        this.store.updateRel(r => {
            r.pet.hunger = 100;
            r.pet.lastFed = Date.now();
            r.pet.mood = Math.min(100, r.pet.mood + 10);
            if (!r.pet.logs) r.pet.logs = [];
            r.pet.logs.unshift({ id: Date.now(), action: '喂食 🍖', petReaction: reaction, characterComment: charComment || null, time: Date.now() });
        });
        this.renderPetPage();
        this.toast('喂食成功！');
    }


    async bathePet() {
        const rel = this.store.getRel();
        if (!rel || !rel.pet) return;
        const pet = rel.pet;
        const defaults = PET_DEFAULTS[pet.type] || PET_DEFAULTS.custom;

        let reaction = '';
        let charComment = '';

        // ★ 优先从缓存读取 ★
        const cached = pet._cached;
        if (cached && cached.bath && cached.bath.length > 0) {
            const item = cached.bath.shift();
            reaction = item.r || item.reaction || '';
            charComment = item.c || item.comment || '';
            this.store.updateRel(r => { r.pet._cached = cached; });
        } else {
            reaction = this._randomPick(defaults.bath);
        }

        const feedbackEl = document.getElementById('petFeedback');
        if (feedbackEl) {
            feedbackEl.innerHTML = `<div class="cp-pet-response-box">🛁 ${reaction}</div>`;
            feedbackEl.style.display = 'block';
        }
        const partnerBath = await this._getPartner();
        const bathName = partnerBath ? (partnerBath.name || partnerBath.realName) : 'TA';

        if (charComment) {
            const commentEl = document.getElementById('petCharComment');
            if (commentEl) {
                commentEl.innerHTML = `<div class="cp-pet-char-comment-box">💬 ${bathName}: ${charComment}</div>`;
                commentEl.style.display = 'block';
            }
        } else {
            const commentEl = document.getElementById('petCharComment');
            if (commentEl) commentEl.style.display = 'none';
        }


        this.store.updateRel(r => {
            r.pet.clean = 100;
            r.pet.lastBathed = Date.now();
            if (!r.pet.logs) r.pet.logs = [];
            r.pet.logs.unshift({ id: Date.now(), action: '洗澡 🛁', petReaction: reaction, characterComment: charComment || null, time: Date.now() });
        });
        this.renderPetPage();
        this.toast('洗澡完成！');
    }


    async uploadPetPhoto(file) {
        if (!file || !window.db) return;
        const id = await window.db.saveImage(file);
        this.store.updateRel(r => { if (r.pet) r.pet.photo = id; });
        this.renderPetPage();
        this.toast('宠物照片已上传！');
    }

async generatePetEvent() {
    const rel = this.store.getRel();
    if (!rel || !rel.pet) return;
    const partner = await this._getPartner();
    if (!partner) return;

    const charName = partner.name || partner.realName || "亲爱的";

    // 如果缓存里还有随机事件优先消耗一个展示
    if (rel.pet._cached && rel.pet._cached.events && rel.pet._cached.events.length > 0) {
        this._showNextPetEvent();
        return;
    }

    if (!this._hasApi()) return this.toast('请先配置API Key');

    this.showLoading(`正在为 ${charName} 生成互动剧情...`);
    const ctx = await this._buildMemoryContext();
    const pronouns = this._getPronounInstructions(true);
    const petType = rel.pet.type === 'cat' ? '猫咪' : rel.pet.type === 'dog' ? '狗狗' : '宠物';
    const petName = rel.pet.name;

    try {
        const prompt = `你扮演${charName}，你们养了一只${petType}叫${petName}。
${ctx}
${pronouns}

请用纯文本格式生成宠物互动库每条之间用 --- 分隔。
每条格式为：类型|反应描写|${charName}的评论
类型只能是：head、chin、belly、tail、back、feed、bath、event

要求：
- head/chin/belly/tail/back 各写2条（摸头/摸下巴/摸肚子/摸尾巴/摸背的宠物反应）
- feed 写2条（喂食反应）
- bath 写2条（洗澡反应）
- event 写5条（随机日常事件每条80-150字）
- 每条的反应描写要生动有趣有细节
- ${charName}的评论是角色看到宠物这个反应后说的话，30-60字
- 严禁出现 undefined

直接开始写不要加任何说明文字：

head|宠物反应描写|${charName}的评论
---
chin|宠物反应描写|${charName}的评论
---
（以此类推）`;

        const raw = await this._callAIExtended(prompt, 4096);

        const extracted = {
            reactions: { head: [], chin: [], belly: [], tail: [], back: [] },
            feed: [], bath: [], events: []
        };

        // 用 --- 分割每条记录
        const blocks = raw.split(/---+/).map(b => b.trim()).filter(b => b.length > 0);

        blocks.forEach(block => {
            // 取第一行作为数据行（忽略可能的多余换行）
            const firstLine = block.split('\n')[0].trim();
            // 宽容匹配：允许竖线、冒号、中文冒号作为分隔符
            const parts = firstLine.split(/\|/).map(s => s.trim());

            if (parts.length >= 2) {
                const type = parts[0].toLowerCase().replace(/[^a-z_]/g, '');
                const r = parts[1] || '';
                const c = parts[2] || '';

                if (!r) return;

                // 如果反应描写太短可能分隔符搞错了尝试把整个block当内容
                const reaction = r.length > 5 ? r : block.replace(/^[a-z_]+\s*\|?\s*/i, '');

                if (extracted.reactions[type]) {
                    extracted.reactions[type].push({ r: reaction, c });
                } else if (type === 'feed') {
                    extracted.feed.push({ r: reaction, c });
                } else if (type === 'bath') {
                    extracted.bath.push({ r: reaction, c });
                } else if (type === 'event') {
                    extracted.events.push({ r: reaction, c });
                }
            }
        });

        // 统计成功提取的条数
        const totalReactions = Object.values(extracted.reactions).reduce((acc, arr) => acc + arr.length, 0);
        const totalAll = totalReactions + extracted.feed.length + extracted.bath.length + extracted.events.length;

        if (totalAll === 0) {
            throw new Error('未能提取到任何有效互动内容');
        }

        // 逐条存储：生成出一条就存一条
        this.store.updateRel(r => {
            if (!r.pet._cached) {
                r.pet._cached = { reactions: { head: [], chin: [], belly: [], tail: [], back: [] }, feed: [], bath: [], events: [] };
            }
            for (let k in extracted.reactions) {
                if (extracted.reactions[k].length > 0) {
                    r.pet._cached.reactions[k].push(...extracted.reactions[k]);
                }
            }
            if (extracted.feed.length > 0) r.pet._cached.feed.push(...extracted.feed);
            if (extracted.bath.length > 0) r.pet._cached.bath.push(...extracted.bath);
            if (extracted.events.length > 0) r.pet._cached.events.push(...extracted.events);
        });

        this._addMemory('pet_batch', `批量生成了宠物互动：${totalAll} 条有效记录`);
        this._showNextPetEvent();
        this.toast(`✅ 成功生成 ${totalAll} 条互动！之后点击不消耗API~`);

    } catch (e) {
        console.error('宠物剧情生成失败:', e);
        this.toast('生成失败请再试一次');
    } finally {
        this.hideLoading();
    }
}



    async _showNextPetEvent() {

        const rel = this.store.getRel();
        if (!rel?.pet?._cached?.events?.length) {
            return this.toast('所有随机事件都看完了~再点一次重新生成！');
        }

        const cached = rel.pet._cached;
        const event = cached.events.shift();
        const reaction = event.r || event.reaction || '';
        const charComment = event.c || event.comment || '';

        // 保存消耗后的缓存
        this.store.updateRel(r => { r.pet._cached = cached; });

        // 显示
        const feedbackEl = document.getElementById('petFeedback');
        if (feedbackEl) {
            feedbackEl.innerHTML = `<div class="cp-pet-response-box">🎲 ${reaction}</div>`;
            feedbackEl.style.display = 'block';
        }
        if (charComment) {
            const partner = await this._getPartner();
            const pName = partner ? (partner.name || partner.realName) : 'TA';
            const commentEl = document.getElementById('petCharComment');
            if (commentEl) {
                commentEl.innerHTML = `<div class="cp-pet-char-comment-box">💬 ${pName}: ${charComment}</div>`;
                commentEl.style.display = 'block';
            }
        }


        const remaining = cached.events.length;
        this.toast(`🎲 随机事件！(剩余${remaining}个)`);

        // 记录日志
        this.store.updateRel(r => {
            if (!r.pet.logs) r.pet.logs = [];
            r.pet.logs.unshift({
                id: Date.now(),
                action: '🎲 随机事件',
                petReaction: reaction,
                characterComment: charComment || null,
                time: Date.now()
            });
        });
        this._renderPetLog();
    }

    // ========================================
    // 贴贴（双模式）
    // ========================================
    async openCuddle() {
// [上一行] async openCuddle() {
        const partner = await this._getPartner();
        const rel = this.store.getRel();

        // 🔴 核心修复：如果数据还没准备好显示“加载中”而不是 undefined
        const titleEl = document.getElementById('cuddleTitle');
        if (titleEl) {
            const displayName = partner ? (partner.name || partner.realName || "亲爱的") : "加载中...";
            titleEl.textContent = `${displayName}的房间`;
        }
// [下一行] // 检查是否有房间/角色图片


        // 检查是否有房间/角色图片
        const cuddle = rel ? (rel.cuddle || { logs: [] }) : { logs: [] };
        const hasRoomImg = cuddle.roomImage;
        const hasCharImg = cuddle.characterImage;

        // 动态构建贴贴内容区域
        const contentArea = document.getElementById('cuddleContent');
        if (!contentArea) return;

        let html = '';

        // 上传按钮区
        html += `
            <div class="cp-cuddle-upload-btns">
                <div class="cp-cuddle-upload-btn" id="cuddleUploadRoom">
                    ${hasRoomImg ? '✅ 更换房间图' : '🏠 上传房间图'}
                </div>
                <div class="cp-cuddle-upload-btn" id="cuddleUploadChar">
                    ${hasCharImg ? '✅ 更换角色图' : '👤 上传角色图'}
                </div>
            </div>
        `;

        if (hasRoomImg || hasCharImg) {
            // 有图片模式
            let roomUrl = '';
            let charUrl = '';
            if (hasRoomImg && window.db) roomUrl = await window.db.getImage(cuddle.roomImage);
            if (hasCharImg && window.db) charUrl = await window.db.getImage(cuddle.characterImage);

            if (hasRoomImg && hasCharImg) {
                // 双图 - 房间+角色叠加+区域点击
                html += `
                    <div class="cp-cuddle-room" id="cuddleRoomView" style="background-image:url('${roomUrl}')">
                        <img class="cp-cuddle-char-img" id="cuddleCharView" src="${charUrl}">
                        <div class="cp-cuddle-region-overlay" style="top:0;left:30%;width:40%;height:25%;" data-region="head">
                            <span class="cp-cuddle-region-label">头部</span>
                        </div>
                        <div class="cp-cuddle-region-overlay" style="top:25%;left:25%;width:50%;height:15%;" data-region="face">
                            <span class="cp-cuddle-region-label">脸</span>
                        </div>
                        <div class="cp-cuddle-region-overlay" style="top:40%;left:20%;width:25%;height:20%;" data-region="hand_left">
                            <span class="cp-cuddle-region-label">左手</span>
                        </div>
                        <div class="cp-cuddle-region-overlay" style="top:40%;left:55%;width:25%;height:20%;" data-region="hand_right">
                            <span class="cp-cuddle-region-label">右手</span>
                        </div>
                        <div class="cp-cuddle-region-overlay" style="top:40%;left:30%;width:40%;height:25%;" data-region="chest">
                            <span class="cp-cuddle-region-label">胸口</span>
                        </div>
                        <div class="cp-cuddle-region-overlay" style="top:65%;left:25%;width:50%;height:15%;" data-region="waist">
                            <span class="cp-cuddle-region-label">腰</span>
                        </div>
                        <div class="cp-cuddle-region-overlay" style="top:80%;left:25%;width:50%;height:20%;" data-region="leg">
                            <span class="cp-cuddle-region-label">腿</span>
                        </div>
                    </div>
                `;
            } else if (hasRoomImg) {
                // 只有房间图
                html += `
                    <div class="cp-cuddle-single-room-bg" style="background-image:url('${roomUrl}')">
                        <span class="room-label">🏠 ${partner ? partner.name + '的房间' : '房间'}</span>
                    </div>
                `;
            } else if (hasCharImg) {
                // 只有角色图
                html += `
                    <div class="cp-cuddle-single-img-box">
                        <img src="${charUrl}" alt="角色">
                    </div>
                `;
            }
            // 有图模式下也显示按钮网格（方便操作）
            html += '<div class="cp-cuddle-grid" id="cuddleGrid">';
            CUDDLE_ACTIONS.forEach(a => {
                html += `<div class="cp-cuddle-grid-btn" data-action="${a.key}"><span class="grid-icon">${a.icon}</span>${a.label}</div>`;
            });
            html += '</div>';
        } else {

            // 文字按钮模式
            html += '<div class="cp-cuddle-grid" id="cuddleGrid">';
            CUDDLE_ACTIONS.forEach(a => {
                html += `<div class="cp-cuddle-grid-btn" data-action="${a.key}"><span class="grid-icon">${a.icon}</span>${a.label}</div>`;
            });
            html += '</div>';
        }

        // 场景描述
        html += `<div id="cuddleSceneBox" class="cp-cuddle-response-box" style="display:none;"></div>`;

        // 反应文本 (及修改按钮)
        html += `
            <div id="cuddleResponseContainer" style="display:none;">
                <div id="cuddleResponseBox" class="cp-cuddle-response-box"></div>
                <div style="text-align:right;margin-bottom:10px;">
                    <button id="cuddleEditBtn" style="padding:4px 10px;font-size:12px;background:transparent;border:1px solid #ddd;color:#666;border-radius:4px;cursor:pointer;">
                        ✏️ 修改剧情
                    </button>
                </div>
            </div>
        `;

        // 自定义动作
        html += `
            <div style="display:flex;gap:8px;margin-bottom:10px;">
                <input type="text" id="cuddleCustomInput2" placeholder="自定义动作..." style="flex:1;padding:10px;border:1px solid #eee;border-radius:10px;font-size:13px;outline:none;">
                <button id="cuddleCustomBtn2" style="padding:10px 16px;border:none;border-radius:10px;background:#e74c3c;color:#fff;font-size:13px;cursor:pointer;">执行</button>
            </div>
        `;

        // 对话
        html += `
            <div style="display:flex;gap:8px;margin-bottom:14px;">
                <input type="text" id="cuddleChatInput2" placeholder="说点什么..." style="flex:1;padding:10px;border:1px solid #eee;border-radius:10px;font-size:13px;outline:none;">
                <button id="cuddleChatSendBtn2" style="padding:10px 16px;border:none;border-radius:10px;background:#e74c3c;color:#fff;font-size:13px;cursor:pointer;">说</button>
            </div>
        `;

        // 互动记录
        html += `<div id="cuddleLog2" style="margin-top:10px;"></div>`;

        contentArea.innerHTML = html;

        // 绑定事件
        document.getElementById('cuddleUploadRoom').onclick = () => document.getElementById('cuddleRoomInput').click();
        document.getElementById('cuddleUploadChar').onclick = () => document.getElementById('cuddleCharInput').click();

        // 文字按钮模式
        contentArea.querySelectorAll('.cp-cuddle-grid-btn').forEach(btn => {
            btn.onclick = () => {
                const action = CUDDLE_ACTIONS.find(a => a.key === btn.dataset.action);
                if (action) this._cuddleInteract(action.desc, action.label);
            };
        });

        // 图片区域模式
        contentArea.querySelectorAll('.cp-cuddle-region-overlay').forEach(region => {
            region.onclick = () => {
                const regionNames = { head: '摸了摸TA的头', face: '捧起TA的脸', hand_left: '握住TA的左手', hand_right: '握住TA的右手', chest: '靠在TA胸口', waist: '搂住TA的腰', leg: '靠在TA腿上' };
                const desc = regionNames[region.dataset.region] || '触碰了TA';
                this._cuddleInteract(desc, region.dataset.region);
            };
        });

        // 自定义
        document.getElementById('cuddleCustomBtn2').onclick = () => {
            const inp = document.getElementById('cuddleCustomInput2');
            const text = inp.value.trim();
            if (!text) return;
            inp.value = '';
            this._cuddleInteract(text, '自定义', true);
        };

        // 对话
        document.getElementById('cuddleChatSendBtn2').onclick = () => this._cuddleChatNew();
        document.getElementById('cuddleChatInput2').onkeydown = (e) => { if (e.key === 'Enter') this._cuddleChatNew(); };

        // 修改当前剧情按钮
        document.getElementById('cuddleEditBtn').onclick = () => {
            const box = document.getElementById('cuddleResponseBox');
            const currentText = box.textContent;
            
            const overlay = document.createElement('div');
            overlay.className = 'cp-modal-overlay';
            overlay.innerHTML = `
                <div class="cp-modal-box">
                    <div class="cp-modal-title">修改剧情</div>
                    <textarea id="cuddleEditText" style="width:100%;height:200px;border:1px solid #ddd;padding:10px;border-radius:8px;resize:vertical;">${currentText}</textarea>
                    <div class="cp-modal-btns">
                        <button class="cp-modal-btn cp-modal-cancel">取消</button>
                        <button class="cp-modal-btn cp-modal-confirm">保存</button>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);
            
            overlay.querySelector('.cp-modal-cancel').onclick = () => overlay.remove();
            overlay.querySelector('.cp-modal-confirm').onclick = () => {
                const newText = document.getElementById('cuddleEditText').value;
                if(newText) {
                    box.textContent = newText;
                    // 更新最近的一条日志
                    this.store.updateRel(r => {
                        if(r.cuddle && r.cuddle.logs && r.cuddle.logs.length > 0) {
                            r.cuddle.logs[0].response = newText;
                        }
                    });
                    this._renderCuddleLog2(); // 刷新日志列表
                    this.toast('剧情已更新');
                }
                overlay.remove();
            };
        };

        this._renderCuddleLog2();
    }

    async _cuddleInteract(actionDesc, label, isCustom = false) {
        const partner = await this._getPartner();
        if (!partner) return;

        const rel = this.store.getRel();

        let response = '';

        if (!isCustom) {
            // ★ 标准动作：优先从缓存读取 ★
            const actionKey = CUDDLE_ACTIONS.find(a => a.desc === actionDesc || a.label === label)?.key;
            const cachedActions = rel?.cuddle?._cachedActions;

            if (actionKey && cachedActions && cachedActions[actionKey]) {
                response = cachedActions[actionKey];
                // 使用后不删除（可以重复查看），但标记已读
            } else {
                // 没有缓存 → 尝试调API（兜底）
                if (!this._hasApi()) {
                    return this.toast('请先点右上角 ✨ 按钮一次性生成所有互动内容');
                }

                // 单次API调用兜底
                this.showLoading('...');
                const ctx = await this._buildMemoryContext();
                const pronouns = this._getPronounInstructions(true);
                const prompt = `你扮演${partner.name}。
${ctx}
${pronouns}
你们正在你的房间里。用户${actionDesc}。
请描写这个互动场景(300-500字)。视角遵守【人称与视角铁律】。包含环境细节、动作反应、内心独白、你说的话(用「」包裹)。完全符合人设。不要扮演用户。直接写内容。`;
                try {
                    response = await this._callAIExtended(prompt, 4096);
                } catch (e) {
                    console.error(e);
                    this.hideLoading();
                    return this.toast('生成失败');
                } finally {
                    this.hideLoading();
                }
            }
        } else {
            // ★ 自定义动作：必须调API ★
            if (!this._hasApi()) return this.toast('自定义动作需要API支持');
            this.showLoading('...');
            const ctx = await this._buildMemoryContext();
            const pronouns = this._getPronounInstructions(true);
            const prompt = `你扮演${partner.name}。
${ctx}
${pronouns}
你们正在你的房间里。用户${actionDesc}。
请描写这个互动场景(500-800字)。视角遵守【人称与视角铁律】。包含环境细节、动作反应、内心独白、你说的话(用「」包裹)。完全符合人设。不要扮演用户。直接写内容。`;
            try {
                response = await this._callAIExtended(prompt, 4096);
            } catch (e) {
                console.error(e);
                this.hideLoading();
                return this.toast('生成失败');
            } finally {
                this.hideLoading();
            }
        }

        // 显示反应
        const responseBox = document.getElementById('cuddleResponseBox');
        const responseContainer = document.getElementById('cuddleResponseContainer');
        if (responseBox) {
            responseBox.textContent = response;
            if(responseContainer) responseContainer.style.display = 'block';
            else responseBox.style.display = 'block';
        }

        // 记录日志
        this.store.updateRel(r => {
            if (!r.cuddle) r.cuddle = { logs: [], roomImage: null, characterImage: null, regions: [] };
            if (!r.cuddle.logs) r.cuddle.logs = [];
            r.cuddle.logs.unshift({
                id: Date.now(),
                action: actionDesc,
                response: response,
                time: Date.now()
            });
        });
        this._addMemory('cuddle', `用户${actionDesc} ${partner.name}的反应:${response.substring(0, 100)}...`);
        this._renderCuddleLog2();
    }


    async _cuddleChatNew() {
        const input = document.getElementById('cuddleChatInput2');
        const text = input.value.trim();
        if (!text) return;
        if (!this._hasApi()) return this.toast('请先配置API Key');
               const partner = await this._getPartner();

        if (!partner) return;

        input.value = '';
        this.showLoading('...');
        const ctx = await this._buildMemoryContext();
        const pronouns = this._getPronounInstructions(true);
        const prompt = `你扮演${partner.name}。\n人设: ${partner.persona || '温柔体贴'}\n${ctx}\n${pronouns}\n你们正在你的房间里。用户对你说:"${text}"\n\n请描写你的反应(200-400字)。包含你的表情动作变化、内心活动、以及你说的话。用「」包裹对话。视角遵守【人称与视角铁律】。不要扮演用户。直接写内容。`;

        try {
            const response = await window.API.callAI([{ role: 'system', content: prompt }], this._getApiConfig());
            const responseBox = document.getElementById('cuddleResponseBox');
            const responseContainer = document.getElementById('cuddleResponseContainer');
            if (responseBox) {
                responseBox.textContent = response;
                if(responseContainer) responseContainer.style.display = 'block';
                else responseBox.style.display = 'block';
            }

            this.store.updateRel(r => {
                if (!r.cuddle) r.cuddle = { logs: [], roomImage: null, characterImage: null, regions: [] };
                if (!r.cuddle.logs) r.cuddle.logs = [];
                r.cuddle.logs.unshift({ id: Date.now(), action: `说:"${text}"`, response, time: Date.now() });
            });
            this._addMemory('cuddle_chat', `用户说"${text}" ${partner.name}:${response.substring(0, 80)}`);
            this._renderCuddleLog2();
        } catch (e) {
            console.error(e);
            this.toast('生成失败');
        } finally {
            this.hideLoading();
        }
    }

async generateCuddleScene() {
        if (!this._hasApi()) return this.toast('请先配置API Key');

        // 🔴 核心修复：锁定名字防止异步延迟导致 AI 拿到 undefined
        const partner = await this._getPartner();
        if (!partner) return this.toast('请先绑定情侣关系');

        const charName = partner.name || partner.realName || "我";

        this.showLoading(`正在为 ${charName} 生成海量互动剧情...`);

        const ctx = await this._buildMemoryContext();
        const pronouns = this._getPronounInstructions(true);

        // [修改点]：在 Prompt 中明确定义角色名字变量
        const actionList = CUDDLE_ACTIONS.map(a => `"${a.key}": 用户${a.desc}`).join('\n');

        try {
            const prompt = `你扮演${charName}。
${ctx}
${pronouns}

【🚨 角色命名铁律 - 必须遵守 🚨】
1. 你的名字是："${charName}"。
2. 严禁在任何描写中使用 "undefined" 这个词。
3. 如果需要提到自己请使用 "${charName}" 或者符合人称设定的代词。




你们正在你的房间里请一次性完成以下所有内容严格JSON格式输出：
要求：
- 角色在描写自己的动作时必须使用名字 "
${charName}
" 或者人称代词严禁出现 "undefined"。
1. scene: 此刻房间的场景描写(300-500字)。详细描写环境(摆设/光线/气味/温度/声音)、你正在做什么、你看到用户走进来时的反应和说的话(用「」包裹对话)。视角遵守【人称与视角铁律】。

2. actions: 对以下每个动作写一段互动描写(每段300-500字)。视角遵守【人称与视角铁律】。要求：
- 包含环境细节(光线/气味/声音)
- 包含你的动作反应(身体语言/微表情)
- 包含你的内心独白和情感
- 包含你说的话(用「」包裹)
- 完全符合你的人设性格
- 每段风格和情感基调要有区别不要重复

动作列表：
${actionList}

严格JSON格式输出(不要加任何其他文字)：
{
  "scene": "场景描写全文",
  "actions": {
    "pat": "摸头的完整互动描写",
    "hold_hands": "牵手的完整互动描写",
    "kiss_forehead": "额头吻的完整互动描写",
    "kiss": "亲亲的完整互动描写",
    "cuddle": "靠靠的完整互动描写",
    "hug": "抱抱的完整互动描写",
    "back_hug": "背后抱的完整互动描写",
    "pinch_cheek": "捏脸的完整互动描写",
    "tickle": "挠痒的完整互动描写",
    "interlock": "十指紧扣的完整互动描写",
    "lean": "头靠肩的完整互动描写",
    "nose_boop": "碰鼻的完整互动描写"
  }
}`;

            const raw = await this._callAIExtended(prompt, 16384);
// [上一行]             const raw = await this._callAIExtended(prompt, 16384);
            const data = await this._parseJSONWithRetry(raw);

            let resolvedActions = {};
            let resolvedScene = "";

            if (data && data.actions && Object.keys(data.actions).length > 0) {
                // 正常解析成功
                resolvedActions = data.actions;
                resolvedScene = data.scene || "";
            } else {
                // JSON解析彻底失败启用正则兜底硬捞机制生成出一条是一条
                console.warn('贴贴 JSON 解析失败开始正则暴力提取...');

                // 捞场景
                const sceneMatch = raw.match(/"scene"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/i);
                if (sceneMatch) {
                    resolvedScene = sceneMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
                }

                // 捞各个动作
                CUDDLE_ACTIONS.forEach(a => {
                    const reg = new RegExp(`"${a.key}"\\s*:\\s*"([^"\\\\]*(?:\\\\.[^"\\\\]*)*)"`, 'i');
                    const m = raw.match(reg);
                    if (m) {
                        resolvedActions[a.key] = m[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
                    }
                });
            }

            const validCount = Object.keys(resolvedActions).length;
            if (validCount === 0 && !resolvedScene) {
                throw new Error('解析完全失败连一条有效剧情都没捞到');
            }

            // 存入缓存 (增量更新防止把之前现存的洗掉)
            this.store.updateRel(r => {
                if (!r.cuddle) r.cuddle = { logs: [], roomImage: null, characterImage: null, regions: [] };
                if (!r.cuddle._cachedActions) r.cuddle._cachedActions = {};

                Object.assign(r.cuddle._cachedActions, resolvedActions);
                if (resolvedScene) r.cuddle._cachedScene = resolvedScene;
            });

            this._addMemory('cuddle_batch', `批量生成了 ${validCount} 个贴贴互动描写`);

            // 立刻显示场景描写
            if (resolvedScene) {
                const sceneBox = document.getElementById('cuddleSceneBox');
                if (sceneBox) {
                    sceneBox.textContent = resolvedScene;
                    sceneBox.style.display = 'block';
                }
            }

            this.toast(`✅ 成功抢救出 ${validCount} 条贴贴互动！现在点按钮不消耗API~`);

// [下一行]         } catch (e) {


        } catch (e) {
            console.error('贴贴批量生成失败:', e);
            this.toast('生成失败请重试');
        } finally {
            this.hideLoading();
        }
    }


    async _uploadCuddleImage(type, file) {
        if (!file || !window.db) return;
        this.showLoading('上传中...');
        try {
            const id = await window.db.saveImage(file);
            this.store.updateRel(r => {
                if (!r.cuddle) r.cuddle = { logs: [], roomImage: null, characterImage: null, regions: [] };
                if (type === 'room') r.cuddle.roomImage = id;
                else r.cuddle.characterImage = id;
            });
            this.toast(`${type === 'room' ? '房间' : '角色'}图片已上传！`);
            // 重新渲染贴贴页面内容
            await this.openCuddle();
        } catch (e) {
            console.error(e);
            this.toast('上传失败');
        } finally {
            this.hideLoading();
        }
    }


// [修改前] _renderCuddleLog2() {
// [修改后]
       // [上一行] // [修改后]
    async _renderCuddleLog2() {
        const rel = this.store.getRel();
        const logs = (rel && rel.cuddle && Array.isArray(rel.cuddle.logs)) ? rel.cuddle.logs : [];
        const logEl = document.getElementById('cuddleLog2');
        if (!logEl) return;
        logEl.innerHTML = '';

        // 🔴 核心修复：必须先拿到 partner 数据
        const partner = await this._getPartner();
        const pName = partner ? partner.name : "TA";

        if (logs.length === 0) {
            logEl.innerHTML = '<div style="text-align:center;padding:16px;color:#ccc;font-size:12px;">还没有互动回忆~</div>';
            return;
        }

logs.slice(0, 15).forEach(l => {
            const item = document.createElement('div');
            item.className = 'cp-cuddle-log-item';
            item.style.cssText = 'padding:10px;border-bottom:1px solid #f0f0f0;font-size:12px;position:relative;';

            // 🔴 核心修复：使用已经在外部 await 拿到的 pName 变量
            item.innerHTML = `
                <div style="color:#666;margin-bottom:4px;">你 ${l.action}</div>
                <div style="color:#999;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;padding-right:30px;">
                    ${pName}: ${l.response ? l.response.substring(0, 60) : ''}...
                </div>
                <div style="color:#ccc;font-size:10px;margin-top:2px;">${this._formatTime(l.time)}</div>
                <button class="cp-cuddle-edit-history" style="position:absolute;right:0;top:10px;border:none;background:none;color:#667eea;font-size:12px;cursor:pointer;">修改</button>
            `;
// [下一行] // 点击展开完整内容




            // 点击展开完整内容
            item.onclick = (e) => {
                // 如果点击的是修改按钮不展开
                if(e.target.classList.contains('cp-cuddle-edit-history')) return;

                const responseBox = document.getElementById('cuddleResponseBox');
                const responseContainer = document.getElementById('cuddleResponseContainer');
                if (responseBox) {
                    responseBox.textContent = l.response;
                    if(responseContainer) responseContainer.style.display = 'block';
                    else responseBox.style.display = 'block';
                    responseBox.scrollIntoView({ behavior: 'smooth' });
                }
            };

            // 绑定历史记录修改按钮
            item.querySelector('.cp-cuddle-edit-history').onclick = () => {
                const overlay = document.createElement('div');
                overlay.className = 'cp-modal-overlay';
                overlay.innerHTML = `
                    <div class="cp-modal-box">
                        <div class="cp-modal-title">修改剧情</div>
                        <textarea id="cuddleEditHistoryText" style="width:100%;height:200px;border:1px solid #ddd;padding:10px;border-radius:8px;resize:vertical;">${l.response}</textarea>
                        <div class="cp-modal-btns">
                            <button class="cp-modal-btn cp-modal-cancel">取消</button>
                            <button class="cp-modal-btn cp-modal-confirm">保存</button>
                        </div>
                    </div>
                `;
                document.body.appendChild(overlay);
                
                overlay.querySelector('.cp-modal-cancel').onclick = () => overlay.remove();
                overlay.querySelector('.cp-modal-confirm').onclick = () => {
                    const newText = document.getElementById('cuddleEditHistoryText').value;
                    if(newText) {
                        this.store.updateRel(r => {
                            const targetLog = r.cuddle.logs.find(x => x.id === l.id);
                            if(targetLog) targetLog.response = newText;
                        });
                        this._renderCuddleLog2();
                        this.toast('剧情已更新');
                        
                        // 如果当前展示框里正好是这一条，也同步更新
                        const responseBox = document.getElementById('cuddleResponseBox');
                        if (responseBox && responseBox.textContent === l.response) {
                            responseBox.textContent = newText;
                        }
                    }
                    overlay.remove();
                };
            };

            logEl.appendChild(item);
        });
    }

    // ========================================
    // 纪念日
    // ========================================
// [修改前] renderAnniversaries() {
// [修改后]
    async renderAnniversaries() {
        const list = document.getElementById('anniversaryList');
        list.innerHTML = '';
        const rel = this.store.getRel();
        const anniversaries = (rel && Array.isArray(rel.anniversaries)) ? rel.anniversaries : [];
        const partner = await this._getPartner(); // 🔴 核心修复
// [下一行] if (anniversaries.length === 0) {


        if (anniversaries.length === 0) {
            list.innerHTML = '<div style="text-align:center;padding:40px;color:#ccc;font-size:13px;">还没有纪念日点右上角+添加</div>';
            return;
        }

        const sorted = [...anniversaries].sort((a, b) => {
            const aNext = this._nextOccurrence(a.date);
            const bNext = this._nextOccurrence(b.date);
            return aNext - bNext;
        });

        sorted.forEach(a => {
            const addedByName = a.addedBy === 'user' ? '我' : (partner ? partner.name : 'TA');
            const daysLeft = this._daysUntil(a.date);
            let countdownText = '';
            if (daysLeft === 0) countdownText = '🎉 就是今天！';
            else countdownText = `还有 ${daysLeft} 天`;

            const card = document.createElement('div');
            card.className = 'cp-anniv-card';
            card.innerHTML = `
                <div class="cp-anniv-icon">🎀</div>
                <div class="cp-anniv-info">
                    <div class="cp-anniv-title">${a.title}</div>
                    <div class="cp-anniv-date">${a.date}</div>
                    <div class="cp-anniv-countdown">${countdownText}</div>
                    <div class="cp-anniv-added-by">${addedByName} 添加</div>
                </div>
                <button class="cp-anniv-del"><i class="fas fa-times"></i></button>
            `;
            card.querySelector('.cp-anniv-del').onclick = () => {
                if (confirm('删除这个纪念日？')) {
                    this.store.updateRel(r => { r.anniversaries = r.anniversaries.filter(x => x.id !== a.id); });
                    this.renderAnniversaries();
                    this.toast('已删除');
                }
            };
            list.appendChild(card);
        });
    }

    _nextOccurrence(dateStr) {
        const parts = dateStr.split('-').map(Number);
        if (parts.length < 3) return Date.now();
        const [y, m, d] = parts;
        const now = new Date();
        let next = new Date(now.getFullYear(), m - 1, d);
        if (next < now) next = new Date(now.getFullYear() + 1, m - 1, d);
        return next.getTime();
    }

    _daysUntil(dateStr) {
        const next = this._nextOccurrence(dateStr);
        return Math.ceil((next - Date.now()) / (1000 * 60 * 60 * 24));
    }

    addAnniversary() {
        const title = prompt('纪念日名称（如：在一起纪念日）');
        if (!title || !title.trim()) return;
        const dateStr = prompt('日期（格式 YYYY-MM-DD）');
        if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            return this.toast('日期格式不正确');
        }

        this.store.updateRel(r => {
            if (!r.anniversaries) r.anniversaries = [];
            r.anniversaries.push({ id: Date.now(), title: title.trim(), date: dateStr, addedBy: 'user', time: Date.now() });
        });
        this._addMemory('anniversary_add', `用户添加了纪念日:"${title.trim()}" 日期:${dateStr}`);
        this.renderAnniversaries();
        this.toast('纪念日已添加 🎀');
    }

    // ========================================
    // 甜蜜打卡
    // ========================================
    renderTasks() {
        const list = document.getElementById('taskList');
        list.innerHTML = '';
        const rel = this.store.getRel();
        const tasks = (rel && Array.isArray(rel.tasks)) ? rel.tasks : [];

        if (tasks.length === 0) {
            list.innerHTML = '<div style="text-align:center;padding:40px;color:#ccc;font-size:13px;">还没有打卡任务点右上角+添加</div>';
            return;
        }

        tasks.forEach(t => {
            const item = document.createElement('div');
            item.className = 'cp-task-item';
            item.innerHTML = `
                <div class="cp-task-check ${t.completed ? 'done' : ''}"><i class="fas fa-check"></i></div>
                <span class="cp-task-text ${t.completed ? 'done' : ''}">${t.text}</span>
                <button class="cp-task-del"><i class="fas fa-times"></i></button>
            `;
            item.querySelector('.cp-task-check').onclick = () => {
                this.store.updateRel(r => {
                    const task = r.tasks.find(x => x.id === t.id);
                    if (task) task.completed = !task.completed;
                });
                this.renderTasks();
            };
            item.querySelector('.cp-task-del').onclick = (e) => {
                e.stopPropagation();
                if (confirm('删除这个任务？')) {
                    this.store.updateRel(r => { r.tasks = r.tasks.filter(x => x.id !== t.id); });
                    this.renderTasks();
                }
            };
            list.appendChild(item);
        });
    }

    addTask() {
        const text = prompt('输入新任务:');
        if (text && text.trim()) {
            this.store.updateRel(r => {
                if (!r.tasks) r.tasks = [];
                r.tasks.push({ id: Date.now(), text: text.trim(), completed: false });
            });
            this.renderTasks();
            this.toast('任务已添加');
        }
    }

    // ========================================
    // 管理模式（批量删除）
    // ========================================
    _toggleManageMode(pageType) {
        const isActive = this._manageMode[pageType];
        this._manageMode[pageType] = !isActive;

        if (!isActive) {
            // 进入管理模式 — 显示底栏
            this._selectedIds = new Set();
            const bar = document.createElement('div');
            bar.className = 'cp-manage-bar';
            bar.id = 'cpManageBar';
            bar.innerHTML = `
                <button class="manage-select-all">全选</button>
                <span id="cpManageCount">已选 0 项</span>
                <button class="manage-delete">删除选中</button>
            `;
            document.body.appendChild(bar);

            bar.querySelector('.manage-select-all').onclick = () => {
                const checks = document.querySelectorAll('.cp-feed-manage-check');
                const allSelected = this._selectedIds.size === checks.length;
                checks.forEach(c => {
                    if (allSelected) {
                        c.classList.remove('checked');
                        this._selectedIds.delete(c.dataset.id);
                    } else {
                        c.classList.add('checked');
                        this._selectedIds.add(c.dataset.id);
                    }
                });
                document.getElementById('cpManageCount').textContent = `已选 ${this._selectedIds.size} 项`;
            };

            bar.querySelector('.manage-delete').onclick = () => {
                if (this._selectedIds.size === 0) return this.toast('请先选择要删除的项');
                if (!confirm(`确定删除选中的 ${this._selectedIds.size} 项？`)) return;
                const ids = [...this._selectedIds].map(id => Number(id) || id);
                if (pageType === 'photo') {
                    this.store.updateRel(r => {
                        r.photoFeed = (r.photoFeed || []).filter(p => !ids.includes(p.id));
                    });
                    this.renderPhotoFeed();
                } else if (pageType === 'diary') {
                    this.store.updateRel(r => {
                        r.loveDiaries = (r.loveDiaries || []).filter(d => !ids.includes(d.id));
                    });
                    this.renderLoveDiaries();
                }
                this._toggleManageMode(pageType); // 退出管理模式
                this.toast('已删除');
            };

            // 显示复选框
            document.querySelectorAll('.cp-feed-manage-check').forEach(c => {
                c.style.display = 'block';
                c.onclick = (e) => {
                    e.stopPropagation();
                    c.classList.toggle('checked');
                    if (c.classList.contains('checked')) {
                        this._selectedIds.add(c.dataset.id);
                    } else {
                        this._selectedIds.delete(c.dataset.id);
                    }
                    document.getElementById('cpManageCount').textContent = `已选 ${this._selectedIds.size} 项`;
                };
            });
        } else {
            // 退出管理模式
            const bar = document.getElementById('cpManageBar');
            if (bar) bar.remove();
            document.querySelectorAll('.cp-feed-manage-check').forEach(c => {
                c.style.display = 'none';
                c.classList.remove('checked');
            });
            this._selectedIds = new Set();
        }
    }

    // ========================================
    // ★★★ 首页生成按钮（核心 - 8000+字） ★★★
    // ========================================
    async generateHomeActivity() {
        if (!this._hasApi()) return this.toast('请先配置 API Key');
        const partner = await this._getPartner();
        if (!partner) return this.toast('请先绑定情侣关系');


        this.showLoading('正在生成丰富内容...\n这可能需要一点时间~');
        const ctx = await this._buildMemoryContext();
        const pronouns = this._getPronounInstructions(false); // 日常模式
        const apiConfig = this._getApiConfig();
        const rel = this.store.getRel();
        const user = await this._getUser();

        const petName = rel?.pet?.name || null;
        const petType = rel?.pet?.type === 'cat' ? '猫咪' : rel?.pet?.type === 'dog' ? '狗狗' : (rel?.pet?.type ? '宠物' : null);

        // 找用户未被评论的日记
        const userDiariesNoComment = (rel?.loveDiaries || []).filter(d =>
            d.senderId === 'user' && (!d.comments || !d.comments.find(c => c.senderId !== 'user'))
        ).slice(0, 2);

        let userDiaryContext = '';
        if (userDiariesNoComment.length > 0) {
            userDiaryContext = userDiariesNoComment.map(d => `用户写的日记(id:${d.id}): "${d.content.substring(0, 150)}"`).join('\n');
        }

        try {
            // ========== 第一次调用：日记 + 小纠结 + 碎碎念 + 日记评语 ==========
            const prompt1 = `你扮演${partner.name}。\n人设: ${partner.persona || '温柔体贴的恋人'}\n${ctx}\n${pronouns}\n请你以${partner.name}的身份一次性完成以下所有内容严格按JSON格式输出。

要求：
1. diaries: 写3篇恋爱日记。每篇800-1000字。第一人称。要有真实的日常细节、细腻的情感、对用户的思念和爱意、具体的场景回忆。不要空洞抒情要有故事性。每篇要有不同的主题和情感基调。
2. dilemmas: 写4条"小纠结"。每条20-30字。是你日常中关于用户的小矛盾小心思碎碎念。要有趣要符合人设。
3. note: 写1条碎碎念(100-150字)。此刻你想对用户说的话或者你正在做的事。有口语感有情感。
4. diary_comments: 如果下面有用户写的日记就给每篇写一条评语(60-100字)。没有就写空数组。

${userDiaryContext ? '\n用户的日记（请写评语）:\n' + userDiaryContext : '\n用户暂时没有未评论的日记。'}

严格按以下JSON格式输出不要加任何其他文字：
{
  "diaries": ["日记1全文", "日记2全文", "日记3全文"],
  "dilemmas": ["纠结1", "纠结2", "纠结3", "纠结4"],
  "note": "碎碎念内容",
  "diary_comments": [{"diary_id": 数字, "comment": "评语内容"}]
}`;

            const raw1 = await this._callAIExtended(prompt1, 16384);
            const data1 = await this._parseJSONWithRetry(raw1);


            if (data1) {
                // 存储日记
                if (data1.diaries && Array.isArray(data1.diaries)) {
                    this.store.updateRel(r => {
                        if (!r.loveDiaries) r.loveDiaries = [];
                        data1.diaries.forEach((content, idx) => {
                            r.loveDiaries.unshift({
                                id: Date.now() + idx + Math.random(),
                                senderId: partner.id,
                                content: content,
                                weather: this._randomPick(WEATHER_OPTIONS),
                                mood: this._randomPick(MOOD_OPTIONS),
                                comments: [],
                                time: Date.now() - (2 - idx) * 3600000,
                                _hidden: true
                            });
                        });
                    });
                }

                // 存储小纠结
                if (data1.dilemmas && Array.isArray(data1.dilemmas)) {
                    this.store.updateRel(r => {
                        r.dilemmas = data1.dilemmas.map((content, idx) => ({
                            id: Date.now() + idx,
                            content,
                            time: Date.now()
                        }));
                    });
                }

                // 存储碎碎念
                if (data1.note) {
                    this.store.updateRel(r => {
                        if (!r.notes) r.notes = [];
                        r.notes.unshift({ id: Date.now(), senderId: partner.id, content: data1.note, time: Date.now() });
                    });
                }

                // 存储日记评语
                if (data1.diary_comments && Array.isArray(data1.diary_comments)) {
                    data1.diary_comments.forEach(dc => {
                        if (dc.diary_id && dc.comment) {
                            this.store.updateRel(r => {
                                const d = r.loveDiaries.find(x => x.id === dc.diary_id || x.id === Number(dc.diary_id));
                                if (d) {
                                    if (!d.comments) d.comments = [];
                                    d.comments.push({ id: Date.now() + Math.random(), senderId: partner.id, content: dc.comment, time: Date.now() });
                                }
                            });
                            this._addMemory('diary_comment_char', `${partner.name}给用户日记写了评语:"${dc.comment}"`);
                        }
                    });
                }
            }

            // ========== 第二次调用：许愿树 + 纪念日 + 宠物 + 照片墙 + 贴贴场景 ==========
            const prompt2 = `你扮演${partner.name}。\n人设: ${partner.persona || '温柔体贴的恋人'}\n${ctx}\n${pronouns}\n继续以${partner.name}的身份完成以下内容严格JSON格式：

1. wish: 在许愿树上写一个心愿(50-80字)。真挚深情。
2. water_message: 给许愿树浇水时的碎碎念(30-50字)。
3. anniversary: 你想添加的纪念日。如果你觉得有值得纪念的日子就填没有就null。格式{"title":"名称","date":"YYYY-MM-DD"}。
4. photo_post: 你想在照片墙发的一条文字动态。content是正文(100-200字)，caption是配文(50字)。
5. cuddle_scene: 此刻你房间的场景描写(300-500字)。要有环境细节、你在做什么、光影氛围。(小说模式人称)
${petName ? `6. pet_story: 你和宠物<q>"${petName}"</q>(${petType})今天的互动故事(300-500字)。有趣有细节有对话。(小说模式人称)\n7. pet_comment: 你对宠物此刻状态的评论(80-120字)。(日常人称)` : ''}

注意：cuddle_scene 和 pet_story 请使用小说模式视角：
${this._getPronounInstructions(true)}

其他内容使用日常人称。

JSON格式输出不要加其他文字：
{
  "wish": "心愿内容",
  "water_message": "浇水碎碎念",
  "anniversary": null 或 {"title":"xxx","date":"YYYY-MM-DD"},
  "photo_post": {"content": "正文", "caption": "配文"},
  "cuddle_scene": "场景描写"${petName ? ',\n  "pet_story": "宠物故事",\n  "pet_comment": "宠物评论"' : ''}
}`;

            const raw2 = await this._callAIExtended(prompt2, 8192);
            const data2 = await this._parseJSONWithRetry(raw2);


            if (data2) {
                // 许愿树
                if (data2.wish) {
                    this.store.updateRel(r => {
                        if (!r.wishTree) r.wishTree = { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };
                        r.wishTree.wishes.unshift({ id: Date.now(), senderId: partner.id, content: data2.wish, time: Date.now(), seen: false });
                        r.wishTree.health = Math.min(100, r.wishTree.health + 10);
                        r.wishTree.lastWatered = Date.now();
                        r.wishTree.waterLogs.unshift({ id: Date.now(), senderId: partner.id, message: data2.water_message || '浇了水~', time: Date.now() });
                    });
                    this._addMemory('wish_tree', `${partner.name}许愿:"${data2.wish}" 浇水说:"${data2.water_message || ''}"`);
                }

                // 纪念日
                if (data2.anniversary && data2.anniversary.title && data2.anniversary.date) {
                    if (/^\d{4}-\d{2}-\d{2}$/.test(data2.anniversary.date)) {
                        this.store.updateRel(r => {
                            if (!r.anniversaries) r.anniversaries = [];
                            r.anniversaries.push({ id: Date.now(), title: data2.anniversary.title, date: data2.anniversary.date, addedBy: partner.id, time: Date.now() });
                        });
                        this._addMemory('anniversary_char', `${partner.name}添加了纪念日:"${data2.anniversary.title}" ${data2.anniversary.date}`);
                    }
                }

                // 照片墙文字动态
                if (data2.photo_post && data2.photo_post.content) {
                    this.store.updateRel(r => {
                        if (!r.photoFeed) r.photoFeed = [];
                        r.photoFeed.unshift({
                            id: Date.now(),
                            senderId: partner.id,
                            type: 'text',
                            imageId: null,
                            content: data2.photo_post.content,
                            caption: data2.photo_post.caption || null,
                            time: Date.now()
                        });
                    });
                    this._addMemory('photo_char', `${partner.name}发了文字动态:"${(data2.photo_post.content || '').substring(0, 50)}"`);
                }

                // 宠物
                if (petName && data2.pet_story) {
                    this.store.updateRel(r => {
                        if (r.pet && r.pet.logs) {
                            r.pet.logs.unshift({
                                id: Date.now(),
                                action: `${partner.name}和${petName}的日常`,
                                petReaction: data2.pet_story,
                                characterComment: data2.pet_comment || null,
                                time: Date.now()
                            });
                            r.pet.mood = Math.min(100, r.pet.mood + 8);
                        }
                    });
                    this._addMemory('pet_gen', `${partner.name}和宠物互动:${(data2.pet_story || '').substring(0, 80)}`);
                }

                // 贴贴场景（缓存到rel里供下次打开时显示）
                if (data2.cuddle_scene) {
                    this.store.updateRel(r => {
                        if (!r.cuddle) r.cuddle = { logs: [], roomImage: null, characterImage: null, regions: [] };
                        r.cuddle._cachedScene = data2.cuddle_scene;
                    });
                }
            }

            // ========== 第三次调用（可选）：AI生图 ==========
            if (this._hasImageApi()) {
                try {
                    const imgPrompt = `你是一个Stable Diffusion提示词专家。请根据以下角色信息生成一个适合发到照片墙的图片提示词(英文描述角色的日常生活场景)。\n角色: ${partner.name}\n人设: ${partner.persona || ''}\n\n只输出英文提示词用逗号分隔。不要中文。`;
                    const sdPrompt = await window.API.callAI([{ role: 'system', content: imgPrompt }], apiConfig);

                    const imageData = await window.API.generateImage(sdPrompt, apiConfig);
                    if (imageData && window.db) {
                        const blob = await fetch(imageData).then(r => r.blob());
                        const imgId = await window.db.saveImage(blob);
                        this.store.updateRel(r => {
                            if (!r.photoFeed) r.photoFeed = [];
                            r.photoFeed.unshift({
                                id: Date.now() + 1,
                                senderId: partner.id,
                                type: 'image',
                                imageId: imgId,
                                content: null,
                                caption: data2?.photo_post?.caption || `${partner.name}的日常`,
                                time: Date.now()
                            });
                        });
                        this._addMemory('photo_ai', `${partner.name}发了一张AI生成的照片`);
                    }
                } catch (imgErr) {
                    console.warn('AI生图失败（不影响其他内容）:', imgErr);
                }
            }

            // 刷新首页
            this.renderHome();
            this.toast('✨ 生成完成！内容已更新到各个板块~');

        } catch (e) {
            console.error(e);
            this.toast('生成失败请稍后重试');
        } finally {
            this.hideLoading();
        }
    }

    // ========================================
    // 外部生成（情侣空间外调用）
    // ========================================
    async generateExternalActivity() {
        const data = this.store.get();
        if (!data.currentPartnerId) return;
        if (!this._hasApi()) return;

        const partner = await this._getPartner();

        if (!partner) return;
        const apiConfig = this._getApiConfig();
        const ctx = await this._buildMemoryContext();
        const rel = this.store.getRel();

        try {
            const prompt = `你扮演${partner.name}。\n人设: ${partner.persona || '温柔体贴'}\n${ctx}\n\n请完成以下内容，JSON格式输出：
1. wish: 许愿树心愿(50字)
2. water_message: 浇水碎碎念(20字)
3. note: 碎碎念(80-120字)
${rel?.pet?.name ? `4. pet_log: 和宠物<q>"${rel.pet.name}"</q>的互动(80字)` : ''}

JSON格式：
{
  "wish": "心愿",
  "water_message": "碎碎念",
  "note": "碎碎念内容"${rel?.pet?.name ? ',\n  "pet_log": "互动描述"' : ''}
}`;

            const raw = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);
            const parsed = this._safeParseJSON(raw);

            if (parsed) {
                if (parsed.wish) {
                    this.store.updateRel(r => {
                        if (!r.wishTree) r.wishTree = { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };
                        r.wishTree.wishes.unshift({ id: Date.now(), senderId: partner.id, content: parsed.wish, time: Date.now(), seen: false });
                        r.wishTree.health = Math.min(100, r.wishTree.health + 10);
                        r.wishTree.lastWatered = Date.now();
                        r.wishTree.waterLogs.unshift({ id: Date.now(), senderId: partner.id, message: parsed.water_message || '浇了水~', time: Date.now() });
                    });
                }

                if (parsed.note) {
                    this.store.updateRel(r => {
                        if (!r.notes) r.notes = [];
                        r.notes.unshift({ id: Date.now(), senderId: partner.id, content: parsed.note, time: Date.now() });
                    });
                }

                if (parsed.pet_log && rel?.pet) {
                    this.store.updateRel(r => {
                        if (r.pet && r.pet.logs) {
                            r.pet.logs.unshift({ id: Date.now(), action: `${partner.name}和${r.pet.name}互动`, petReaction: parsed.pet_log, characterComment: null, time: Date.now() });
                            r.pet.mood = Math.min(100, r.pet.mood + 5);
                        }
                    });
                }

                this._addMemory('external', `${partner.name}在情侣空间外活动了 许愿/碎碎念/宠物互动`);
            }

            if (Notification.permission === 'granted') {
                new Notification(partner.name, { body: '在情侣空间有了新动态 💕' });
            }
        } catch (e) {
            console.error('External couple activity error', e);

        }
    }

    // ========================================
    // 随机自动活动（定时器调用）
    // ========================================
    async triggerRandomActivity() {
        const data = this.store.get();
        if (!data.currentPartnerId) return;
        if (!this._hasApi()) return;

        const partner = await this._getPartner();

        if (!partner) return;
        const apiConfig = this._getApiConfig();
        const ctx = await this._buildMemoryContext();
        const rel = this.store.getRel();

        const action = Math.floor(Math.random() * 4); // 0=碎碎念 1=日记 2=许愿树 3=照片墙

        try {
            if (action === 0) {
                const prompt = `你扮演${partner.name}。\n人设: ${partner.persona || '温柔体贴'}\n${ctx}\n请在情侣空间的碎碎念板上写一段话表达此刻的心情(100-150字)。有口语感有情感有停顿。直接写内容不要加前缀。不要扮演用户。`;
                const content = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);
                if (content) {
                    this.store.updateRel(r => {
                        if (!r.notes) r.notes = [];
                        r.notes.unshift({ id: Date.now(), senderId: partner.id, content, time: Date.now() });
                    });
                    this._addMemory('note_auto', `${partner.name}自动发碎碎念:"${content.substring(0, 60)}"`);
                    if (Notification.permission === 'granted') {
                        new Notification(partner.name, { body: '发了一条碎碎念' });
                    }
                }
            } else if (action === 1) {
                const prompt = `你扮演${partner.name}。\n人设: ${partner.persona || '温柔体贴'}\n${ctx}\n请写一篇恋爱日记(500-800字)。第一人称情感真挚。要有日常细节、对用户的思念、具体的场景描写。不要空洞抒情要有故事性。直接写内容不要加前缀。不要扮演用户。`;
                const content = await this._callAIExtended(prompt, 4096);
                if (content) {
                    this.store.updateRel(r => {
                        if (!r.loveDiaries) r.loveDiaries = [];
                        r.loveDiaries.unshift({
                            id: Date.now(),
                            senderId: partner.id,
                            content,
                            weather: this._randomPick(WEATHER_OPTIONS),
                            mood: this._randomPick(MOOD_OPTIONS),
                            comments: [],
                            time: Date.now(),
                            _hidden: true
                        });
                    });
                    this._addMemory('diary_auto', `${partner.name}写了日记:"${content.substring(0, 60)}"`);
                    if (Notification.permission === 'granted') {
                        new Notification(partner.name, { body: '写了一篇新日记 (快去偷看!)' });
                    }
                }
            } else if (action === 2) {
                if (rel && rel.wishTree) {
                    const prompt = `你扮演${partner.name}。\n人设: ${partner.persona || '温柔体贴'}\n${ctx}\n请完成两件事：
1. 在许愿树上写一个心愿(50-80字)。
2. 浇水时说一句碎碎念(20-30字)。

格式：
许愿：（心愿）
浇水：（碎碎念）`;
                    const raw = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);
                    const wishMatch = raw.match(/许愿[：:](.+?)(?=浇水|$)/s);
                    const waterMatch = raw.match(/浇水[：:](.+)/s);
                    const wish = wishMatch ? wishMatch[1].trim() : raw.substring(0, 80);
                    const water = waterMatch ? waterMatch[1].trim() : '顺便浇了水~';

                    this.store.updateRel(r => {
                        if (!r.wishTree) r.wishTree = { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };
                        r.wishTree.wishes.unshift({ id: Date.now(), senderId: partner.id, content: wish, time: Date.now(), seen: false });
                        r.wishTree.health = Math.min(100, r.wishTree.health + 5);
                        r.wishTree.lastWatered = Date.now();
                        r.wishTree.waterLogs.unshift({ id: Date.now(), senderId: partner.id, message: water, time: Date.now() });
                    });
                    this._addMemory('tree_auto', `${partner.name}挂了许愿牌:"${wish}"`);
                    if (Notification.permission === 'granted') {
                        new Notification(partner.name, { body: '在许愿树上挂了一个新愿望 🌳' });
                    }
                }
            } else {
                // 照片墙文字动态
                const prompt = `你扮演${partner.name}。\n人设: ${partner.persona || '温柔体贴'}\n${ctx}\n请在照片墙发一条文字动态(100-200字)。就像朋友圈一样分享此刻的心情或发生的小事。再写一句配文(30字)。

格式：
内容：（正文）
配文：（配文）`;
                const raw = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);
                const contentMatch = raw.match(/内容[：:](.+?)(?=配文|$)/s);
                const captionMatch = raw.match(/配文[：:](.+)/s);
                const content = contentMatch ? contentMatch[1].trim() : raw;
                const caption = captionMatch ? captionMatch[1].trim() : '';

                if (content) {
                    this.store.updateRel(r => {
                        if (!r.photoFeed) r.photoFeed = [];
                        r.photoFeed.unshift({
                            id: Date.now(),
                            senderId: partner.id,
                            type: 'text',
                            imageId: null,
                            content: content,
                            caption: caption || null,
                            time: Date.now()
                        });
                    });
                    this._addMemory('photo_auto', `${partner.name}发了文字动态:"${content.substring(0, 50)}"`);
                    if (Notification.permission === 'granted') {
                        new Notification(partner.name, { body: '发了一条新动态 📝' });
                    }
                }
            }
        } catch (e) {
            console.error('Couple random activity error', e);
        }
    }

    // ========================================
    // Phone Check Mode 生成（兼容旧接口）
    // ========================================
    async generateActivity() {
        const apiConfig = this._getApiConfig();
        if (!apiConfig.chatApiKey) return this.toast('请先配置 API Key');

        let char = null;
        if (window.System && window.System.currentCheckedFriend) {
            char = window.System.currentCheckedFriend;
        }
        if (!char) char = await this._getPartner();

        if (!char) return this.toast('请先绑定情侣关系');

        this.showLoading('生成中...');
        const ctx = await this._buildMemoryContext();

        // 随机类型 0=碎碎念 1=日记 2=照片墙文字
        const action = Math.floor(Math.random() * 3);

        try {
            if (action === 0) {
                const prompt = `你扮演${char.name}。\n人设:${char.persona || ''}\n${ctx}\n请在情侣空间的碎碎念板上写一段话(100-150字)。有口语感有情感。直接写内容。`;
                const content = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);
                const data = this.store.get();
                if (data.currentPartnerId) {
                    this.store.updateRel(r => {
                        if (!r.notes) r.notes = [];
                        r.notes.unshift({ id: Date.now(), senderId: char.id, content, time: Date.now() });
                    });
                    this._addMemory('note_gen', `${char.name}发碎碎念:"${content.substring(0, 50)}"`);
                    this.toast('已发布碎碎念');
                }
            } else if (action === 1) {
                const prompt = `你扮演${char.name}。\n人设:${char.persona || ''}\n${ctx}\n请写一篇恋爱日记(500-800字)。第一人称情感真挚要有细节。直接写内容。`;
                const content = await this._callAIExtended(prompt, 4096);
                const data = this.store.get();
                if (data.currentPartnerId) {
                    this.store.updateRel(r => {
                        if (!r.loveDiaries) r.loveDiaries = [];
                        r.loveDiaries.unshift({
                            id: Date.now(),
                            senderId: char.id,
                            content,
                            weather: this._randomPick(WEATHER_OPTIONS),
                            mood: this._randomPick(MOOD_OPTIONS),
                            comments: [],
                            time: Date.now(),
                            _hidden: true
                        });
                    });
                    this._addMemory('diary_gen', `${char.name}写了日记:"${content.substring(0, 50)}"`);
                    this.toast('已发布日记');
                }
            } else {
                const prompt = `你扮演${char.name}。\n人设:${char.persona || ''}\n${ctx}\n请在照片墙发一条文字动态(100-200字)分享心情。直接写内容。`;
                const content = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);
                const data = this.store.get();
                if (data.currentPartnerId) {
                    this.store.updateRel(r => {
                        if (!r.photoFeed) r.photoFeed = [];
                        r.photoFeed.unshift({
                            id: Date.now(),
                            senderId: char.id,
                            type: 'text',
                            imageId: null,
                            content: content,
                            caption: null,
                            time: Date.now()
                        });
                    });
                    this._addMemory('photo_gen', `${char.name}发了动态:"${content.substring(0, 50)}"`);
                    this.toast('已发布动态');
                }
            }

            if (Math.random() > 0.5 && Notification.permission === 'granted') {
                new Notification(char.name, { body: '在情侣空间有了新动态' });
            }
        } catch (e) {
            console.error(e);
            this.toast('生成失败');
        } finally {
            this.hideLoading();
        }
    }

    // ========================================
    // 兼容旧方法（防止外部调用报错）
    // ========================================
    async cuddleAction(action) {
        const act = CUDDLE_ACTIONS.find(a => a.key === action);
        if (act) return this._cuddleInteract(act.desc, act.label);
    }

    async cuddleChat() {
        return this._cuddleChatNew();
    }

    async cuddleCustom() {
        const input = document.getElementById('cuddleCustomInput');
        if (!input) return;
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        return this._cuddleInteract(text, '自定义', true);
    }

    // 兼容旧照片墙方法
    async renderPhotoWall() {
        return this.renderPhotoFeed();
    }

    async uploadPhoto(file) {
        if (!file || !window.db) return;
        const id = await window.db.saveImage(file);
        this.store.updateRel(r => {
            if (!r.photoFeed) r.photoFeed = [];
            r.photoFeed.unshift({
                id: Date.now(),
                senderId: 'user',
                type: 'image',
                imageId: id,
                content: null,
                caption: null,
                time: Date.now()
            });
        });
        this.renderPhotoFeed();
        this.toast('已添加');
    }
    // ========================================
    // 供QQ聊天注入的情侣空间上下文
    // ========================================
    
async getCoupleContextForChat(partnerId
) {
        const data = this.store.get
();
        if (!data || !data.relationships) return ''
;

        // 找到对应关系
        let rel = null;
        if (partnerId && data.relationships[partnerId]) {
            rel = data.relationships[partnerId];
        } else if (data.currentPartnerId && data.relationships[data.currentPartnerId]) {
            // 如果传入的partnerId没有绑定情侣关系检查是否是当前绑定对象
            if (partnerId === data.currentPartnerId) {
                rel = data.relationships[data.currentPartnerId];
            }
        }

        if (!rel) return '';

        
const qq = await this._getQQData
();
        const user = qq.user || {};
        const partner = (qq.friends || []).find(f => f.id === (partnerId || data.currentPartnerId));
        const partnerName = partner ? partner.name : 'TA';
        const userName = user.name || '用户';

        let ctx = `\n[情侣空间共同记忆 - 你和${userName}的专属空间里发生过的事]\n`;

        // 在一起天数
        const days = Math.floor((Date.now() - rel.startDate) / (1000 * 60 * 60 * 24)) + 1;
        ctx += `你们在一起已经 ${days} 天了。\n`;

        // 碎碎念
        const notes = (rel.notes || []).slice(0, 5);
        if (notes.length > 0) {
            ctx += '情侣空间碎碎念板:\n';
            notes.forEach(n => {
                const who = n.senderId === 'user' ? userName : '你';
                ctx += `  ${who}: ${n.content.substring(0, 80)}\n`;
            });
        }

        // 恋爱日记（只展示摘要）
        const myDiaries = (rel.loveDiaries || []).filter(d => d.senderId !== 'user').slice(0, 2);
        if (myDiaries.length > 0) {
            ctx += '你最近在情侣空间写的日记摘要:\n';
            myDiaries.forEach(d => {
                ctx += `  ${d.content.substring(0, 100)}...\n`;
                if (d.comments && d.comments.length > 0) {
                    d.comments.slice(0, 2).forEach(c => {
                        const cWho = c.senderId === 'user' ? userName : '你';
                        ctx += `    评语(${cWho}): ${c.content.substring(0, 50)}\n`;
                    });
                }
            });
        }

        const userDiaries = (rel.loveDiaries || []).filter(d => d.senderId === 'user').slice(0, 2);
        if (userDiaries.length > 0) {
            ctx += `${userName}最近在情侣空间写的日记摘要:\n`;
            userDiaries.forEach(d => {
                ctx += `  ${d.content.substring(0, 100)}...\n`;
            });
        }

        // 宠物
        if (rel.pet && rel.pet.type) {
            const petType = rel.pet.type === 'cat' ? '猫咪' : rel.pet.type === 'dog' ? '狗狗' : '宠物';
            ctx += `你们一起养了一只${petType}叫"${rel.pet.name}"，心情:${rel.pet.mood}/100，饥饿:${rel.pet.hunger}/100\n`;
            const petLogs = (rel.pet.logs || []).slice(0, 2);
            if (petLogs.length > 0) {
                ctx += '宠物最近互动:\n';
                petLogs.forEach(l => {
                    ctx += `  ${l.action}: ${(l.petReaction || '').substring(0, 60)}...\n`;
                });
            }
        }

        // 许愿树
        const wishes = (rel.wishTree?.wishes || []).slice(0, 3);
        if (wishes.length > 0) {
            ctx += '许愿树上的心愿:\n';
            wishes.forEach(w => {
                const who = w.senderId === 'user' ? userName : '你';
                ctx += `  ${who}: ${w.content}\n`;
            });
        }

        // 纪念日
        const annis = (rel.anniversaries || []).slice(0, 3);
        if (annis.length > 0) {
            ctx += '你们的纪念日:\n';
            annis.forEach(a => { ctx += `  ${a.title} ${a.date}\n`; });
        }

        // 贴贴记录
        const cuddleLogs = (rel.cuddle?.logs || []).slice(0, 3);
        if (cuddleLogs.length > 0) {
            ctx += '贴贴互动最近记录:\n';
            cuddleLogs.forEach(l => {
                ctx += `  ${userName}${l.action} → 你的反应: ${l.response.substring(0, 60)}...\n`;
            });
        }

        // 照片墙动态
        const feeds = (rel.photoFeed || []).slice(0, 3);
        if (feeds.length > 0) {
            ctx += '照片墙最近动态:\n';
            feeds.forEach(f => {
                const who = f.senderId === 'user' ? userName : '你';
                const type = f.type === 'image' ? '[图片]' : '[文字]';
                ctx += `  ${who}发了${type} ${(f.caption || f.content || '').substring(0, 40)}\n`;
            });
        }

        // 小纠结
        const dilemmas = (rel.dilemmas || []).slice(0, 3);
        if (dilemmas.length > 0) {
            ctx += '你内心的小纠结:\n';
            dilemmas.forEach(d => { ctx += `  ${d.content}\n`; });
        }

        ctx += `提示：你可以在聊天中自然提起这些共同记忆（比如宠物近况、日记里的心情、许愿树的心愿等），但不要每次都提保持自然。\n`;

        return ctx;
    }

    // ========================================
    // 数据迁移（兼容旧数据结构）
    // ========================================
    migrateData() {
        const data = this.store.get();
                // 🟢 多账号迁移：将旧的全局 currentPartnerId 迁移到按面具分区
        if (data && data.currentPartnerId && !data.currentPartnerByAccount) {
            data.currentPartnerByAccount = {};
            // 将旧的全局绑定复制到默认面具下
            data.currentPartnerByAccount['acc_default'] = data.currentPartnerId;
            // 如果当前QQ面具不是默认面具也给当前面具复制一份（确保切换后不丢）
            const currentAccId = this.store._getAccountId();
            if (currentAccId !== 'acc_default') {
                data.currentPartnerByAccount[currentAccId] = data.currentPartnerId;
            }
            this.store.set(data);
            console.log('🟢 情侣空间数据已迁移到多账号模式');
        }

        if (!data || !data.relationships) return;

        Object.keys(data.relationships).forEach(pid => {
            const rel = data.relationships[pid];

            // 旧 diaries -> loveDiaries
            if (rel.diaries && !rel.loveDiaries) {
                rel.loveDiaries = rel.diaries.map(d => ({
                    ...d,
                    weather: '',
                    mood: '',
                    comments: d.comments || [],
                    _hidden: d.senderId !== 'user'
                }));
                delete rel.diaries;
            }

            // 旧 photos -> photoFeed
            if (rel.photos && Array.isArray(rel.photos) && rel.photos.length > 0 && (!rel.photoFeed || rel.photoFeed.length === 0)) {
                rel.photoFeed = rel.photos.map(p => ({
                    id: p.id || Date.now() + Math.random(),
                    senderId: 'user',
                    type: 'image',
                    imageId: p.url_id || p.imageId,
                    content: null,
                    caption: null,
                    time: p.time || Date.now()
                }));
            }

            // 确保新字段存在
            if (!rel.loveDiaries) rel.loveDiaries = [];
            if (!rel.photoFeed) rel.photoFeed = [];
            if (!rel.wishTree) rel.wishTree = { health: 100, lastWatered: Date.now(), wishes: [], waterLogs: [] };
            if (!rel.pet) rel.pet = null;
            if (!rel.cuddle) rel.cuddle = { logs: [], roomImage: null, characterImage: null, regions: [] };
            if (!rel.anniversaries) rel.anniversaries = [];
            if (!rel.dilemmas) rel.dilemmas = [];
            if (!rel.tasks) rel.tasks = [
                { id: 1, text: '一起看一次日出', completed: false },
                { id: 2, text: '互换头像一天', completed: false },
                { id: 3, text: '为对方写一首诗', completed: false }
            ];
            if (!rel.characterMemory) rel.characterMemory = [];
            if (!rel.notes) rel.notes = [];
        });

        this.store.set(data);
    }
}

// ===== 初始化 =====

const coupleApp = new CoupleApp();

// 🔴 修改点：迁移逻辑也可能涉及 QQ 数据比对改为异步或确保在加载后执行
async function initCouple() {
    await coupleApp.store.init(); // 确保 Store 里的 localStorage 先就绪
    coupleApp.migrateData();
    window.CoupleApp = coupleApp;
}

initCouple();


