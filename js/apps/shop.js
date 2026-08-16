class ShopStore {
    constructor() {
        this._cache = null;
        this._ready = false;
        this.init();
    }

    async init() {
        if(this._ready) return;
        console.log('🔄 初始化 ShopStore (IndexedDB)...');

        let dataToLoad = await window.getLatestSharedData('shop_data');

        const defaultData = {
            cart: [],
            orders: [],
            chats: [],
            user: { addresses: [], coupons: [], points: 0 }
        };

        if (!dataToLoad || Object.keys(dataToLoad).length === 0 || !dataToLoad.cart) {
            dataToLoad = defaultData;
            await this.set(dataToLoad);
        } else {
            // 安全合并字段
            Object.keys(defaultData).forEach(key => {
                if (dataToLoad[key] === undefined) dataToLoad[key] = defaultData[key];
            });
        }

        this._cache = dataToLoad;
        this._ready = true;
        console.log('✅ ShopStore 就绪');
    }

    get() {
        // 1. 优先返回内存缓存（这是最快且最新的副本）
        if (this._cache) {
            return JSON.parse(JSON.stringify(this._cache));
        }
        const data = window.getSharedData('shop_data');
        if (data) {
            this._cache = data;
            return JSON.parse(JSON.stringify(data));
        }
        // 2. 兜底返回空结构防止 .cart.forEach 等操作报错
        return { cart: [], orders: [], chats: [], user: { addresses: [] } };
    }

    async set(data) {
        if(!data) return;
        // 1. 同步内存缓存
        this._cache = JSON.parse(JSON.stringify(data));

        // 2. 核心修复：切断与 setSharedData 的回调，直接持久化
        if (this._ready && window.db) {
            try {
                await window.db.saveData('shop_data', this._cache);
            } catch(e) {
                console.error("❌ ShopStore IndexedDB 保存失败:", e);
            }
        }
        
        try {
            const str = JSON.stringify(this._cache);
            if (str.length < 4000000) {
                localStorage.setItem('shop_data', str);
            } else {
                const skeleton = { ...this._cache };
                skeleton.orders = [];
                skeleton.chats = [];
                localStorage.setItem('shop_data', JSON.stringify(skeleton));
            }
        } catch (e) {
            console.warn('Shop localStorage sync failed', e);
        }
    }


    async update(fn) {
        // 1. 获取当前最新数据
        const data = this.get();
        // 2. 执行您的逻辑（支持传入异步函数）
        await fn(data);
        // 3. 彻底保存
        await this.set(data);
    }
// [下一行] } class ShopApp {

}


class ShopApp {
    constructor() {
        this.store = new ShopStore();
        this.currentTab = 'home'; // home, cart, chat, me
        this.currentMode = 'shopping'; // shopping, takeout
        this.targetReceiverId = null; // For takeout
            this.isGenerating = false;

        this.initUI();
    }

    initUI() {
        // Update Header with Gen Button
        const headerIcons = document.querySelector('.shop-header-icons');
        // Use SVG for icons
        const svgPlus = `<svg viewBox="0 0 24 24" width="20" height="20" fill="#333"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>`;
        const svgCart = `<svg viewBox="0 0 24 24" width="20" height="20" fill="#333"><path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"/></svg>`;
        const svgChat = `<svg viewBox="0 0 24 24" width="20" height="20" fill="#333"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>`;
        const svgSearch = `<svg viewBox="0 0 24 24" width="16" height="16" fill="#999"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`;

        headerIcons.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;">
                <div id="shopGenBtn" style="cursor:pointer;display:flex;" title="生成商品">${svgPlus}</div>
                <div onclick="window.ShopApp.currentTab='cart';window.ShopApp.render()" style="cursor:pointer;display:flex;">${svgCart}</div>
                <div onclick="window.ShopApp.currentTab='chat';window.ShopApp.render()" style="cursor:pointer;display:flex;">${svgChat}</div>
            </div>
        `;
        document.getElementById('shopGenBtn').onclick = () => this.generateItems();

        // Update Search Bar with SVG
        const searchBar = document.querySelector('.shop-search-bar');
        if(searchBar) {
            searchBar.innerHTML = `
                <div id="shopSearchBtn" style="cursor:pointer;display:flex;margin-right:5px;">${svgSearch}</div>
                <input type="text" id="shopSearchInput" placeholder="搜索商品" style="border:none;background:transparent;outline:none;width:100%;">
            `;
        }

        document.querySelectorAll('.shop-nav-item').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.shop-nav-item').forEach(el => el.classList.remove('active'));
                btn.classList.add('active');
                this.currentTab = btn.dataset.tab;
                this.render();
            };
        });

        document.querySelectorAll('.shop-tab').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.shop-tab').forEach(el => el.classList.remove('active'));
                btn.classList.add('active');
                this.currentMode = btn.dataset.mode;
                this.renderHome();
            };
        });

        const searchInput = document.getElementById('shopSearchInput');
        const searchBtn = document.getElementById('shopSearchBtn');
        
        const doSearch = () => this.generateItems(false, searchInput.value);

        if(searchInput) {
            searchInput.onkeydown = (e) => {
                if(e.key === 'Enter') doSearch();
            };
        }
        if(searchBtn) {
            searchBtn.onclick = doSearch;
        }
    }

    switchToTakeout(receiverId) {
        this.currentMode = 'takeout';
        this.targetReceiverId = receiverId;
        this.currentTab = 'home';
        
        document.querySelectorAll('.shop-nav-item').forEach(el => el.classList.remove('active'));
        document.querySelector('.shop-nav-item[data-tab="home"]').classList.add('active');
        
        document.querySelectorAll('.shop-tab').forEach(el => el.classList.remove('active'));
        document.querySelector('.shop-tab[data-mode="takeout"]').classList.add('active');
        
        this.render();
        alert(`已切换到外卖模式，正在为 ${receiverId ? '好友' : '自己'} 点餐`);
    }

    render() {
        document.querySelectorAll('.shop-page').forEach(el => el.style.display = 'none');
        document.getElementById(`shop-${this.currentTab}`).style.display = 'block';

        if(this.currentTab === 'home') this.renderHome();
        if(this.currentTab === 'cart') this.renderCart();
        if(this.currentTab === 'chat') this.renderChatList();
        if(this.currentTab === 'me') this.renderMe();
    }

async renderHome() {
    const grid = document.getElementById('shopGrid');
    // 添加空值检查
    if(!grid) {
        console.error('shopGrid element not found');
        return;
    }

    // Don't clear if already has items, unless mode changed or forced
    if(grid.children.length === 0 || grid.dataset.mode !== this.currentMode) {
        grid.dataset.mode = this.currentMode;
        try {
            await this.generateItems(true);
        } catch(error) {
            console.error('生成商品失败:', error);
            // 显示友好的错误提示
            grid.innerHTML = '<div style="text-align:center;padding:20px;color:#999;">暂无商品请点击右上角生成按钮</div>';
        }
    }
}

async generateItems(isInit = false, query = '') {
        if(this.isGenerating) return;
    this.isGenerating = true;

    // 1. 首先获取并检查 grid 元素

    const grid = document.getElementById('shopGrid');
    if(!grid) {
        console.error('shopGrid 元素未找到');
        return;
    }

    // 2. 然后进行其他检查
    const apiConfig = window.API.getConfig();

    const btn = document.getElementById('shopGenBtn');
    if(btn) btn.style.opacity = '0.5';

    // 3. 显示加载骨架屏
    this.showLoadingSkeleton();


    const type = this.currentMode === 'shopping' ? '商品' : '外卖美食';
console.log('当前模式:', this.currentMode, '生成类型:', type);

    // ... 其余代码保持不变

        
        // Inject Global Memory
        const globalContext = window.MemoryManager.getGlobalContext();
        const memoryPrompt = `\n[最近发生的事]:\n${globalContext.recentChats.join('\n')}\n`;

        const systemPrompt = `你是一个商品数据生成器。你只输出纯JSON数组不要输出任何其他文字、解释、markdown代码块。
规则：
- 直接以 [ 开头，以 ] 结尾
- 生成6个${type}
- 每个对象包含: title(名称), price(数字), seller(店铺名), desc(10-20字描述), comments(2-3条评价数组)
- comments中每条: user(买家名), content(评价), score(1-5整数)
- 字符串用双引号不要尾逗号

输出示例：
[{"title":"蓝牙耳机","price":199.9,"seller":"数码旗舰店","desc":"高音质低延迟","comments":[{"user":"小明","content":"音质很棒","score":5},{"user":"阿花","content":"性价比高","score":4}]},{"title":"抱枕","price":45.0,"seller":"家居馆","desc":"柔软舒适好入眠","comments":[{"user":"用户A","content":"很软很舒服","score":5}]}]`;

        let userPrompt = `请根据以下信息推荐相关${type}：${memoryPrompt}`;
        if(query) userPrompt += `搜索关键词："${query}"。`;
        userPrompt += `\n现在请直接输出6个${type}的JSON数组：`;

        const messages = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];



            try {
    let items = [];
    if(apiConfig.chatApiKey) {
        const res = await window.API.callAI(messages, apiConfig);

        items = this.cleanAndParseJSON(res);
        if(!items) {
            console.log('所有解析方式失败使用备用数据');
            items = this.getFallbackItems(query);
        }


        // 验证数据结构
        if(!Array.isArray(items) || items.length === 0) {
            console.log('数据格式不正确使用备用数据');
            items = this.getFallbackItems(query);
        }

    } else {
        items = this.getFallbackItems(query);
    }


            grid.innerHTML = '';
            for(const item of items) {
                let imgUrl = window.Utils.generateDefaultImage(item.title);
                
                const div = document.createElement('div');
                div.className = 'shop-item';
                div.innerHTML = `
                    <div class="shop-item-img" style="background-image:url('${imgUrl}')"></div>
                    <div class="shop-item-info">
                        <div class="shop-item-title">${item.title}</div>
                        <div class="shop-item-price">¥${item.price}</div>
                        <div style="font-size:10px;color:#999;">${item.seller}</div>
                        <div class="shop-item-actions">
                            ${this.currentMode === 'shopping' ? `<button class="shop-btn cart">加入购物车</button>` : ''}
                            <button class="shop-btn buy">${this.currentMode === 'shopping' ? '购买' : '立即下单'}</button>
                        </div>
                    </div>
                `;
                
                // Bind click to open detail
                div.querySelector('.shop-item-img').onclick = () => this.openProductDetail({...item, image: imgUrl});
                div.querySelector('.shop-item-title').onclick = () => this.openProductDetail({...item, image: imgUrl});

                if(this.currentMode === 'shopping') {
                    div.querySelector('.cart').onclick = (e) => { e.stopPropagation(); this.addToCart(item, imgUrl); };
                }
                div.querySelector('.buy').onclick = (e) => { e.stopPropagation(); this.buyNow(item); };
                
                const chatBtn = document.createElement('button');
                chatBtn.className = 'shop-btn';
                chatBtn.style.background = '#333';
                chatBtn.style.marginTop = '5px';
                chatBtn.innerText = '私聊';
                chatBtn.onclick = (e) => { e.stopPropagation(); this.startChatWithSeller(item.seller || '官方旗舰店'); };
                div.querySelector('.shop-item-actions').appendChild(chatBtn);
                
                grid.appendChild(div);
            }

        } catch(e) {
            console.error(e);
            grid.innerHTML = '生成失败: ' + e.message;
        } finally {
            if(btn) btn.style.opacity = '1';
                        this.isGenerating = false;

        }
    }

        // ========== 🟢 新增：加入购物车方法 ==========
    addToCart(item, imgUrl) {
        this.store.update(d => {
            if (!d.cart) d.cart = [];

            // 检查是否已在购物车中（按 title + seller 判重）
            const existing = d.cart.find(c => c.title === item.title && c.seller === item.seller);
            if (existing) {
                existing.quantity = (existing.quantity || 1) + 1;
                window.Utils.showToast(`"${item.title}" 数量 +1（共${existing.quantity}件）`);
            } else {
                d.cart.push({
                    id: Date.now() + Math.random(),
                    title: item.title,
                    price: item.price,
                    seller: item.seller,
                    desc: item.desc || '',
                    image: imgUrl || '',
                    quantity: 1,
                    addedAt: Date.now()
                });
                window.Utils.showToast(`"${item.title}" 已加入购物车 🛒`);
            }
        });
    }

    // ========== 🟢 新增：立即购买方法 ==========
    async buyNow(item) {
        const price = parseFloat(item.price);
        if (isNaN(price) || price <= 0) {
            window.Utils.showToast('❌ 商品价格异常');
            return;
        }

        // 🔴 核心修复：一次性读取所有支付数据在同一个弹窗中展示所有支付选项
        const qqData = await window.getLatestQQData();
        if (!qqData.wallet) qqData.wallet = { balance: '0.00', history: [] };

        const friends = (qqData.friends || []);
        const walletBalance = parseFloat(qqData.wallet.balance || 0);
        const familyCards = qqData.familyCards || [];

        const isTakeout = this.currentMode === 'takeout';

        // ========== 构建支付方式按钮列表 ==========
        let buttons = [];

        // 1. 钱包支付（始终显示）
        buttons.push({
            text: `💰 钱包支付 (余额 ¥${walletBalance.toFixed(2)})${walletBalance < price ? ' - 余额不足' : ''}`,
            class: walletBalance >= price ? 'confirm' : 'secondary',
            value: 'wallet'
        });

        // 2. 亲属卡支付（如果有的话逐张列出）
        if (familyCards.length > 0) {
            familyCards.forEach((card, index) => {
                const remaining = (card.limit - card.used).toFixed(2);
                const isAvailable = parseFloat(remaining) >= price;
                buttons.push({
                    text: `💳 ${card.fromName}的亲属卡 (剩余 ¥${remaining})${!isAvailable ? ' - 余额不足' : ''}`,
                    class: isAvailable ? 'secondary' : 'secondary',
                    value: `card_${index}`
                });
            });
        }

        // 3. 寄给好友（如果有好友的话）
        if (friends.length > 0) {
            buttons.push({
                text: '🎁 寄给好友',
                class: 'secondary',
                value: 'send_to_friend'
            });
        }

        // 4. 取消按钮
        buttons.push({ text: '取消', class: 'cancel', value: false });

        // ========== 弹出统一的支付选择弹窗 ==========
        window.Utils.showCustomDialog({
            title: isTakeout ? '外卖下单' : '购买商品',
            content: `
                <div style="text-align:center;padding:15px 0;">
                    <div style="font-size:14px;color:#666;margin-bottom:10px;">${item.title}</div>
                    <div style="font-size:28px;font-weight:bold;color:#ff5000;">¥${price.toFixed(2)}</div>
                    <div style="font-size:12px;color:#999;margin-top:5px;">店铺：${item.seller || '未知'}</div>
                    <div style="font-size:12px;color:#999;margin-top:3px;">钱包余额：¥${walletBalance.toFixed(2)}${familyCards.length > 0 ? ` · 亲属卡 ${familyCards.length} 张` : ''}</div>
                </div>
            `,
            buttons: buttons
        }).then(async res => {
            if (!res.action) return;

            if (res.action === 'wallet') {
                // 钱包支付
                if (walletBalance < price) {
                    return window.Utils.showToast('❌ 钱包余额不足');
                }
                await this.payWithWallet(item, isTakeout ? 'takeout' : 'buy');
            }
            else if (res.action.startsWith('card_')) {
                // 亲属卡支付
                const cardIndex = parseInt(res.action.split('_')[1]);
                const card = familyCards[cardIndex];
                if (!card) return window.Utils.showToast('亲属卡不存在');

                const remaining = card.limit - card.used;
                if (remaining < price) {
                    return window.Utils.showToast('❌ 该亲属卡余额不足');
                }
                await this.payWithFamilyCard(item, cardIndex);
            }
            else if (res.action === 'send_to_friend') {
                // 寄给好友
                this._showFriendSelectorForGift(item);
            }
        });
    }


    // 🟢 新增：展示好友选择列表
    _showFriendSelectorForGift(item) {
        const qqData = (window.getSharedData('qq_data') || JSON.parse('{}'));
        const friends = (qqData.friends || []);

        if (friends.length === 0) {
            return window.Utils.showToast('暂无好友');
        }

        const options = friends.map(f => `<option value="${f.id}">${f.name}</option>`).join('');

        // 临时变量捕获用户选择
        let tempSelectedFriend = friends[0].id;
        let tempMessage = '';

        window.Utils.showCustomDialog({
            title: '🎁 寄给谁？',
            content: `
                <div style="text-align:left;padding:5px 0;">
                    <div style="margin-bottom:12px;">
                        <label style="display:block;font-size:13px;font-weight:bold;color:#333;margin-bottom:6px;">选择好友</label>
                        <select id="giftFriendSelect" style="width:100%;padding:10px;border:1px solid #eee;border-radius:8px;font-size:14px;outline:none;background:#fff;">
                            ${options}
                        </select>
                    </div>
                    <div style="background:#f9f9f9;padding:12px;border-radius:8px;display:flex;gap:10px;align-items:center;margin-bottom:12px;">
                        <div style="width:50px;height:50px;background:#f0f0f0;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                            <i class="fas fa-shopping-bag" style="font-size:20px;color:#ff5000;"></i>
                        </div>
                        <div style="flex:1;min-width:0;">
                            <div style="font-weight:bold;font-size:14px;color:#333;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${item.title}</div>
                            <div style="color:#ff5000;font-weight:bold;font-size:15px;">¥${item.price}</div>
                        </div>
                    </div>
                    <div>
                        <label style="display:block;font-size:13px;font-weight:bold;color:#333;margin-bottom:6px;">附言（可选）</label>
                        <textarea id="giftMessageInput" placeholder="送给你的礼物~" style="width:100%;padding:10px;border:1px solid #eee;border-radius:8px;font-size:14px;resize:none;height:50px;outline:none;"></textarea>
                    </div>
                </div>
            `,
            buttons: [
                { text: '取消', class: 'cancel', value: false },
                { text: '💝 确认寄送', class: 'confirm', value: true }
            ]
        }).then(async res => {
            if (res.action) {
                await this.buyAndSendToFriend(item, tempSelectedFriend, tempMessage);
            }
        });

        // 绑定实时监听
        setTimeout(() => {
            const selectEl = document.getElementById('giftFriendSelect');
            const msgEl = document.getElementById('giftMessageInput');
            if (selectEl) selectEl.onchange = () => { tempSelectedFriend = selectEl.value; };
            if (msgEl) msgEl.oninput = () => { tempMessage = msgEl.value; };
        }, 100);
    }

    // 🟢 新增：购买并寄送给好友的核心逻辑
    async buyAndSendToFriend(item, friendId, message) {
        const price = parseFloat(item.price);
        const qqData = await window.getLatestQQData();

        if (!qqData.wallet) qqData.wallet = { balance: '0.00', history: [] };

        const friend = (qqData.friends || []).find(f => f.id === friendId);
        if (!friend) return window.Utils.showToast('好友不存在');

        const walletBalance = parseFloat(qqData.wallet.balance);
        const familyCards = qqData.familyCards || [];

        // ========== 构建支付方式按钮 ==========
        let payButtons = [];

        payButtons.push({
            text: `💰 钱包支付 (¥${walletBalance.toFixed(2)})${walletBalance < price ? ' - 不足' : ''}`,
            class: walletBalance >= price ? 'confirm' : 'secondary',
            value: 'wallet'
        });

        if (familyCards.length > 0) {
            familyCards.forEach((card, index) => {
                const remaining = (card.limit - card.used).toFixed(2);
                const isAvailable = parseFloat(remaining) >= price;
                payButtons.push({
                    text: `💳 ${card.fromName}的卡 (¥${remaining})${!isAvailable ? ' - 不足' : ''}`,
                    class: isAvailable ? 'secondary' : 'secondary',
                    value: `card_${index}`
                });
            });
        }

        payButtons.push({ text: '取消', class: 'cancel', value: false });

        // ========== 弹出支付选择 ==========
        const payRes = await window.Utils.showCustomDialog({
            title: `寄给 ${friend.name} - 选择支付方式`,
            content: `
                <div style="text-align:center;padding:10px 0;">
                    <div style="font-size:14px;color:#666;">${item.title}</div>
                    <div style="font-size:24px;font-weight:bold;color:#ff5000;margin-top:5px;">¥${price.toFixed(2)}</div>
                </div>
            `,
            buttons: payButtons
        });

        if (!payRes.action) return;

        // ========== 根据支付方式执行扣款 ==========
        // 重新获取最新数据（防止弹窗期间数据变化）
        const freshData = await window.getLatestQQData();
        if (!freshData.wallet) freshData.wallet = { balance: '0.00', history: [] };

        const freshFriend = (freshData.friends || []).find(f => f.id === friendId);
        if (!freshFriend) return window.Utils.showToast('好友不存在');

        let payMethodDesc = '钱包';

        if (payRes.action === 'wallet') {
            // ===== 钱包扣款 =====
            if (parseFloat(freshData.wallet.balance) < price) {
                return window.Utils.showToast('❌ 钱包余额不足');
            }
            freshData.wallet.balance = (parseFloat(freshData.wallet.balance) - price).toFixed(2);
            if (!freshData.wallet.history) freshData.wallet.history = [];
            freshData.wallet.history.unshift({
                date: new Date().toLocaleString(),
                amount: `-${price.toFixed(2)}`,
                reason: `商城购物寄给${freshFriend.name}：${item.title}`
            });
            payMethodDesc = '钱包';

        } else if (payRes.action.startsWith('card_')) {
            // ===== 亲属卡扣款 =====
            const cardIndex = parseInt(payRes.action.split('_')[1]);
            const freshCards = freshData.familyCards || [];
            const card = freshCards[cardIndex];

            if (!card) return window.Utils.showToast('亲属卡不存在');

            const remaining = card.limit - card.used;
            if (remaining < price) return window.Utils.showToast('❌ 亲属卡余额不足');

            // 扣亲属卡额度
            card.used = parseFloat((card.used + price).toFixed(2));
            if (!card.history) card.history = [];
            card.history.unshift({
                date: new Date().toLocaleString(),
                amount: `-${price.toFixed(2)}`,
                reason: `商城购物寄给${freshFriend.name}：${item.title}`
            });

            // 同时扣角色钱包
            const cardOwner = freshData.friends.find(f => f.id === card.fromId);
            if (cardOwner?.wallet?.enabled && cardOwner?.wallet?.initialized) {
                cardOwner.wallet.balance = (parseFloat(cardOwner.wallet.balance) - price).toFixed(2);
                cardOwner.wallet.history.unshift({
                    date: new Date().toLocaleString(),
                    amount: `-${price.toFixed(2)}`,
                    reason: `亲属卡被使用：商城购物寄给${freshFriend.name} - ${item.title}`
                });
            }

            // 通知亲属卡所有者
            if (card.fromId) {
                if (!freshData.messages[card.fromId]) freshData.messages[card.fromId] = [];
                freshData.messages[card.fromId].push({
                    id: Date.now() + Math.random(),
                    senderId: 'system',
                    senderName: '系统',
                    content: `${freshData.user?.name || '用户'} 使用你的亲属卡在商城购买了「${item.title}」寄给了${freshFriend.name}，消费 ¥${price.toFixed(2)}`,
                    type: 'system',
                    timestamp: Date.now(),
                    status: 'normal'
                });
            }

            payMethodDesc = `${card.fromName}的亲属卡`;
        }

        // ========== 向好友聊天窗口插入礼物消息 ==========
        if (!freshData.messages) freshData.messages = {};
        if (!freshData.messages[friendId]) freshData.messages[friendId] = [];

        if (message && message.trim()) {
            freshData.messages[friendId].push({
                id: Date.now() - 1,
                senderId: 'user',
                senderName: freshData.user?.name || '我',
                content: message.trim(),
                type: 'text',
                timestamp: Date.now() - 1000,
                status: 'normal'
            });
        }

        freshData.messages[friendId].push({
            id: Date.now() + Math.random(),
            senderId: 'user',
            senderName: freshData.user?.name || '我',
            content: `送给你: ${item.title}`,
            type: 'system_card',
            subType: 'gift_receive',
            shareData: {
                giftName: item.title,
                giftDesc: message || (item.desc || '这是我在商城给你挑选的礼物~'),
                giftEmoji: '🎁',
                giftRarity: price >= 500 ? 'epic' : (price >= 100 ? 'rare' : 'common'),
                giftPrice: price.toFixed(2),
                giftSeller: item.seller || '商城'
            },
            timestamp: Date.now(),
            status: 'normal'
        });

        // ========== 保存数据 ==========
        await window.saveLatestQQData(freshData);

        // 同步 QQApp 内存缓存
        if (window.QQApp && window.QQApp.store) {
            const latestData = await window.getLatestQQData();
            window.QQApp.store._cache = latestData;

            if (window.QQApp.currentChatId === friendId && typeof window.QQApp.renderMessages === 'function') {
                window.QQApp.renderMessages('force');
            }

            setTimeout(() => {
                if (window.QQApp.currentChatId === friendId) {
                    window.QQApp.handleAIResponse();
                }
            }, 500);
        }

        // 通知
        if (window.System && window.System.showNotification) {
            window.System.showNotification(
                '商城',
                `已将「${item.title}」寄送给 ${freshFriend.name}（${payMethodDesc}支付）`,
                '',
                `chat:${friendId}`
            );
        }

        window.Utils.showToast(`✅ 已将「${item.title}」寄送给 ${freshFriend.name}！（${payMethodDesc}支付）`);
    }


    // 🟢 新增：抽离原有自购逻辑为独立方法
_executeSelfBuy(item) {
        // 🔴 核心修复：调用支付方式选择器让用户可以选择钱包或亲属卡
        this.showPaymentMethodDialog(item);
    }

    // 🔴 新增：原来的 _executeSelfBuy 逻辑重命名为 _executeWalletBuy，由 payWithWallet 内部调用
    // 注意：这个方法现在不再被直接调用它的逻辑已经被 payWithWallet 完全覆盖
    _executeSelfBuyLegacy(item) {
        const price = parseFloat(item.price);

        // 读取用户钱包
        const qqData = (window.getSharedData('qq_data') || JSON.parse('{}'));

        const walletBalance = parseFloat(qqData.wallet?.balance || 0);

        if (walletBalance < price) {
            window.Utils.showToast(`❌ 余额不足（需 ¥${price.toFixed(2)}，当前 ¥${walletBalance.toFixed(2)}）`);
            return;
        }

        const isTakeout = this.currentMode === 'takeout';
        const actionText = isTakeout ? '下单' : '购买';

        if (!confirm(`确认${actionText} "${item.title}"？\n价格：¥${price.toFixed(2)}\n\n当前余额：¥${walletBalance.toFixed(2)}`)) return;

        // ========== 1. 扣款 ==========
        const newBalance = (walletBalance - price).toFixed(2);

        const freshData = (window.getSharedData('qq_data') || JSON.parse('{}'));
        if (!freshData.wallet) freshData.wallet = { balance: '0.00', history: [] };
        freshData.wallet.balance = newBalance;
        if (!freshData.wallet.history) freshData.wallet.history = [];
        freshData.wallet.history.unshift({
            date: new Date().toLocaleString(),
            amount: `-${price.toFixed(2)}`,
            reason: isTakeout ? `外卖：${item.title}（${item.seller}）` : `购买：${item.title}（${item.seller}）`
        });

        // ========== 2. 生成订单 ==========
        const orderId = 'ORD' + Date.now();
        if (!freshData.orders) freshData.orders = [];
        freshData.orders.unshift({
            id: orderId,
            title: item.title,
            price: price,
            seller: item.seller || '未知店铺',
            desc: item.desc || '',
            type: isTakeout ? 'takeout' : 'shopping',
            status: isTakeout ? '骑手配送中' : '已付款',
            timestamp: Date.now()
        });

        // ========== 3. 向当前聊天窗口插入回执消息 ==========
        const currentChatId = freshData.currentChatId || null;

        let receiptContent = '';
        if (isTakeout) {
            receiptContent = `🛵 外卖订单\n━━━━━━━━━━━━━━━\n🍽️ ${item.title}\n💰 ¥${price.toFixed(2)}\n🏪 ${item.seller || '未知店铺'}\n📦 订单号：${orderId}\n🕐 预计30分钟内送达\n━━━━━━━━━━━━━━━\n💳 余额：¥${newBalance}`;
        } else {
            receiptContent = `🛍️ 购买成功\n━━━━━━━━━━━━━━━\n📦 ${item.title}\n💰 ¥${price.toFixed(2)}\n🏪 ${item.seller || '未知店铺'}\n📋 订单号：${orderId}\n━━━━━━━━━━━━━━━\n💳 余额：¥${newBalance}`;
        }

        if (currentChatId) {
            if (!freshData.messages) freshData.messages = {};
            if (!freshData.messages[currentChatId]) freshData.messages[currentChatId] = [];
            if (isTakeout) {
                freshData.messages[currentChatId].push({
                    id: Date.now() + Math.random(),
                    senderId: 'user',
                    senderName: freshData.user?.name || '我',
                    content: `${item.title}（${item.seller || '外卖店铺'}）`,
                    data: price.toFixed(2),
                    type: 'system_receipt',
                    subType: 'food_order',
                    timestamp: Date.now(),
                    status: 'normal'
                });
            } else {
                freshData.messages[currentChatId].push({
                    id: Date.now() + Math.random(),
                    senderId: 'system',
                    senderName: '系统',
                    content: receiptContent,
                    type: 'system',
                    timestamp: Date.now(),
                    status: 'normal'
                });
            }
        }

        // ========== 4. 保存数据 ==========
        window.setSharedData('qq_data', freshData);

        if (window.QQApp && window.QQApp.store) {
            window.QQApp.store.update(d => {
                if (!d.wallet) d.wallet = { balance: '0.00', history: [] };
                d.wallet.balance = newBalance;
                if (!d.wallet.history) d.wallet.history = [];
                d.wallet.history.unshift({
                    date: new Date().toLocaleString(),
                    amount: `-${price.toFixed(2)}`,
                    reason: isTakeout ? `外卖：${item.title}（${item.seller}）` : `购买：${item.title}（${item.seller}）`
                });

                if (currentChatId) {
                    if (!d.messages) d.messages = {};
                    if (!d.messages[currentChatId]) d.messages[currentChatId] = [];
                    d.messages[currentChatId].push({
                        id: Date.now() + Math.random(),
                        senderId: 'system',
                        senderName: '系统',
                        content: receiptContent,
                        type: 'system',
                        timestamp: Date.now(),
                        status: 'normal'
                    });
                }
            });

            if (typeof window.QQApp.renderMessages === 'function') {
                window.QQApp.renderMessages();
            }
        }

        // ========== 5. 用户反馈 ==========
        window.Utils.showToast(`✅ ${isTakeout ? '下单' : '购买'}成功！已扣款 ¥${price.toFixed(2)}`);

        if (isTakeout && window.System && window.System.showNotification) {
            window.System.showNotification(
                '外卖订单',
                `${item.title} ¥${price.toFixed(2)} - 骑手配送中`,
                '',
                'qqApp'
            );
        }
    }


    // generateItems 方法结束的大括号后面
        showLoadingSkeleton() {
        const grid = document.getElementById('shopGrid');
        if(!grid) return;

        // 注入骨架屏动画样式（只注入一次）
        if(!document.getElementById('shop-skeleton-style')) {
            const style = document.createElement('style');
            style.id = 'shop-skeleton-style';
            style.textContent = `
                @keyframes shopShimmer {
                    0% { background-position: -400px 0; }
                    100% { background-position: 400px 0; }
                }
                @keyframes shopBlink {
                    0%, 100% { opacity: 0.4; }
                    50% { opacity: 1; }
                }
                .shop-skeleton-card {
                    background: #fff;
                    border-radius: 8px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.06);
                }
                .shop-skeleton-block {
                    background: linear-gradient(90deg, #f2f2f2 25%, #e6e6e6 50%, #f2f2f2 75%);
                    background-size: 800px 100%;
                    animation: shopShimmer 1.5s ease-in-out infinite;
                    border-radius: 4px;
                }
                .shop-loading-text {
                    animation: shopBlink 1.4s ease-in-out infinite;
                }
            `;
            document.head.appendChild(style);
        }

        let cardsHtml = '';
        for(let i = 0; i < 6; i++) {
            cardsHtml += `
                <div class="shop-skeleton-card shop-item">
                    <div class="shop-skeleton-block" style="width:100%;height:140px;border-radius:0;"></div>
                    <div style="padding:10px;">
                        <div class="shop-skeleton-block" style="width:75%;height:14px;margin-bottom:10px;"></div>
                        <div class="shop-skeleton-block" style="width:35%;height:20px;margin-bottom:10px;"></div>
                        <div class="shop-skeleton-block" style="width:50%;height:12px;margin-bottom:10px;"></div>
                        <div style="display:flex;gap:6px;margin-top:8px;">
                            <div class="shop-skeleton-block" style="width:50%;height:28px;border-radius:14px;"></div>
                            <div class="shop-skeleton-block" style="width:50%;height:28px;border-radius:14px;"></div>
                        </div>
                    </div>
                </div>
            `;
        }

        grid.innerHTML = `
            <div style="width:100%;text-align:center;padding:15px 0;">
                <div class="shop-loading-text" style="color:#999;font-size:13px;">✨ 正在为您挑选好物...</div>
            </div>
            ${cardsHtml}
        `;
    }

    cleanAndParseJSON(raw) {
        if(!raw || typeof raw !== 'string') return null;

        // 第1步：去除 markdown 代码块包裹
        let cleaned = raw.replace(/```(?:json)?\s*/gi, '').replace(/```\s*/g, '');

        // 第2步：提取最外层的 JSON 数组
        const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
        if(!arrayMatch) {
            console.log('未找到JSON数组结构');
            return null;
        }
        cleaned = arrayMatch[0];

        // 第3步：修复常见格式问题
        // 修复尾逗号：,] 或 ,}
        cleaned = cleaned.replace(/,\s*]/g, ']').replace(/,\s*}/g, '}');
        // 修复单引号
        cleaned = cleaned.replace(/'/g, '"');
        // 修复没有引号的key: word: → "word":
        cleaned = cleaned.replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":');
        // 移除控制字符
        cleaned = cleaned.replace(/[\x00-\x1F\x7F]/g, (c) => c === '\n' || c === '\t' ? ' ' : '');

        // 第4步：尝试直接解析
        try {
            const result = JSON.parse(cleaned);
            if(Array.isArray(result) && result.length > 0) {
                console.log('JSON解析成功，共', result.length, '条');
                return result;
            }
        } catch(e) {
            console.log('清洗后仍解析失败尝试逐条提取...', e.message);
        }

        // 第5步：逐条提取对象作为兜底
        try {
            const items = [];
            const objRegex = /\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g;
            const matches = cleaned.match(objRegex);
            if(matches) {
                for(const m of matches) {
                    try {
                        let fixed = m.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
                        const obj = JSON.parse(fixed);
                        if(obj.title && obj.price !== undefined) {
                            // 确保 comments 是数组
                            if(!Array.isArray(obj.comments)) obj.comments = [];
                            items.push(obj);
                        }
                    } catch(e2) { /* 跳过无法解析的单个对象 */ }
                }
            }
            if(items.length > 0) {
                console.log('逐条提取成功，共', items.length, '条');
                return items;
            }
        } catch(e) {
            console.log('逐条提取也失败', e);
        }

        return null;
    }

    getFallbackItems(query = '') {
        const basePrice = Math.floor(Math.random() * 100) + 10;

        if(query) {
            return [
                {title: `${query} (推荐)`, price: basePrice, imagePrompt: query, seller: '搜索推荐', desc: '热销好物', comments: []},
                {title: `高级${query}`, price: basePrice * 1.5, imagePrompt: query, seller: '品牌店', desc: '品质保证', comments: []},
                {title: `${query}套装`, price: basePrice * 2, imagePrompt: query, seller: '优选店', desc: '超值组合', comments: []},
                {title: `特价${query}`, price: basePrice * 0.8, imagePrompt: query, seller: '折扣店', desc: '限时特惠', comments: []}
            ];
        }

        if(this.currentMode === 'shopping') {
            return [
                {title: '可爱抱枕', price: 45.0, imagePrompt: 'cute pillow', seller: '家居生活馆', desc: '柔软舒适', comments: []},
                {title: '复古台灯', price: 128.0, imagePrompt: 'retro lamp', seller: '光影艺术', desc: '氛围感拉满', comments: []},
                {title: '手账本套装', price: 68.0, imagePrompt: 'notebook set', seller: '文具控', desc: '记录美好生活', comments: []},
                {title: '蓝牙耳机', price: 299.0, imagePrompt: 'bluetooth headphones', seller: '数码科技', desc: '沉浸式体验', comments: []}
            ];
        } else {
            return [
                {title: '炸鸡套餐', price: 35.0, imagePrompt: 'fried chicken', seller: '肯德基', desc: '酥脆多汁', comments: []},
                {title: '麻辣烫', price: 28.0, imagePrompt: 'spicy hot pot', seller: '杨国福', desc: '鲜香麻辣', comments: []},
                {title: '珍珠奶茶', price: 18.0, imagePrompt: 'bubble tea', seller: '蜜雪冰城', desc: '甜蜜滋味', comments: []},
                {title: '寿司拼盘', price: 88.0, imagePrompt: 'sushi platter', seller: '争鲜', desc: '新鲜食材', comments: []}
            ];
        }
    }


    async openProductDetail(item) {
        const modal = document.createElement('div');
        modal.className = 'sub-page';
        modal.style.display = 'flex';
        modal.style.zIndex = '2000';
        modal.style.background = '#f5f5f5';
        
        const commentsHtml = (item.comments || []).map(c => `
            <div style="border-bottom:1px solid #eee;padding:10px 0;">
                <div style="display:flex;justify-content:space-between;font-size:12px;color:#999;">
                    <span>${c.user}</span>
                    <span>${'★'.repeat(c.score || 5)}</span>
                </div>
                <div style="margin-top:5px;font-size:13px;">${c.content}</div>
            </div>
        `).join('');

        modal.innerHTML = `
            <div class="sub-header">
                <button class="back-btn" id="closeProductDetail"><i class="fas fa-chevron-left"></i></button>
                <span class="sub-title">商品详情</span>
                <div style="display:flex;gap:15px;">
                    <i class="far fa-star" id="favProductBtn" style="cursor:pointer;"></i>
                    <i class="fas fa-share-alt" id="shareProductBtn" style="cursor:pointer;"></i>
                </div>
            </div>
            <div class="sub-content" style="padding:0;background:#fff;">
                <div style="width:100%;height:300px;background-image:url('${item.image}');background-size:cover;background-position:center;"></div>
                <div style="padding:15px;">
                    <div style="color:#ff5000;font-size:24px;font-weight:bold;">¥${item.price}</div>
                    <div style="font-size:18px;font-weight:bold;margin:10px 0;">${item.title}</div>
                    <div style="display:flex;justify-content:space-between;color:#999;font-size:12px;margin-bottom:15px;align-items:center;">
                        <span>快递: 免运费</span>
                        <span>月销 1000+</span>
                        <span style="display:flex;align-items:center;gap:5px;">
                            ${item.seller} 
                            <button id="followStoreBtn" style="border:1px solid #ff5000;color:#ff5000;background:none;border-radius:10px;padding:2px 8px;font-size:10px;">关注</button>
                        </span>
                    </div>
                    <div style="border-top:10px solid #f5f5f5;margin:0 -15px;padding:15px;">
                        <div style="font-weight:bold;margin-bottom:10px;">商品详情</div>
                        <div style="color:#666;line-height:1.6;" id="productDetailDesc">
                            ${item.desc || '正在加载详细描述...'}
                        </div>
                    </div>
                    <div style="border-top:10px solid #f5f5f5;margin:0 -15px;padding:15px;">
                        <div style="font-weight:bold;margin-bottom:10px;">商品评价 (${(item.comments||[]).length})</div>
                        <div id="productComments">${commentsHtml || '暂无评价'}</div>
                    </div>
                </div>
            </div>
            <div style="padding:10px;background:#fff;border-top:1px solid #eee;display:flex;gap:10px;align-items:center;">
                <div style="display:flex;flex-direction:column;align-items:center;font-size:10px;color:#666;cursor:pointer;" id="detailChatBtn">
                    <i class="fas fa-comment-dots" style="font-size:20px;color:#999;"></i>
                    客服
                </div>
                <div style="display:flex;flex-direction:column;align-items:center;font-size:10px;color:#666;cursor:pointer;margin-right:10px;" id="detailStoreBtn">
                    <i class="fas fa-store" style="font-size:20px;color:#999;"></i>
                    店铺
                </div>
                ${this.currentMode === 'shopping' ? `<button class="shop-btn cart" id="detailCartBtn" style="flex:1;background:#ff9500;">加入购物车</button>` : ''}
                <button class="shop-btn buy" id="detailBuyBtn" style="flex:1;">${this.currentMode === 'shopping' ? '立即购买' : '立即下单'}</button>
            </div>
        `;
        document.getElementById('shopApp').appendChild(modal);
        // [上一行] document.getElementById('shopApp').appendChild(modal);
        document.getElementById('shopApp').classList.add('sub-page-mode'); // [新增] 进入子页面模式

        // Lazy Load Detail & Comments if missing
        const apiConfig = window.API.getConfig();
        if(apiConfig.chatApiKey) {
            if(!item.desc || item.desc.length < 20) {
                const prompt = `请为商品"${item.title}"生成一段详细的商品描述（约100字），包括卖点、材质、适用场景等。`;
                window.API.callAI([{role:'system', content:prompt}], apiConfig).then(desc => {
                    const el = document.getElementById('productDetailDesc');
                    if(el) el.innerText = desc;
                }).catch(e => {});
            }
            
            if(!item.comments || item.comments.length === 0) {
                const prompt = `请为商品"${item.title}"生成 2 条买家评价。返回JSON数组: [{"user": "买家名", "content": "评价内容", "score": 5}]`;
                window.API.callAI([{role:'system', content:prompt}], apiConfig).then(res => {
                    try {
                        const comments = JSON.parse(res);
                        item.comments = comments;
                        const html = comments.map(c => `
                            <div style="border-bottom:1px solid #eee;padding:10px 0;">
                                <div style="display:flex;justify-content:space-between;font-size:12px;color:#999;">
                                    <span>${c.user}</span>
                                    <span>${'★'.repeat(c.score || 5)}</span>
                                </div>
                                <div style="margin-top:5px;font-size:13px;">${c.content}</div>
                            </div>
                        `).join('');
                        const el = document.getElementById('productComments');
                        if(el) el.innerHTML = html;
                    } catch(e) {}
                }).catch(e => {});
            }
        }

               // [原代码] modal.querySelector('#closeProductDetail').onclick = () => modal.remove();

        // [替换为新代码]
        modal.querySelector('#closeProductDetail').onclick = () => {
            modal.remove();
            document.getElementById('shopApp').classList.remove('sub-page-mode'); // 退出子页面模式
        };

        
        modal.querySelector('#shareProductBtn').onclick = () => this.shareProduct(item);
        
        modal.querySelector('#favProductBtn').onclick = function() {
            this.classList.toggle('fas');
            this.classList.toggle('far');
            this.style.color = this.classList.contains('fas') ? '#ff5000' : 'inherit';
            alert(this.classList.contains('fas') ? '已收藏' : '已取消收藏');
        };

        modal.querySelector('#followStoreBtn').onclick = function() {
            const isFollowed = this.innerText === '已关注';
            this.innerText = isFollowed ? '关注' : '已关注';
            this.style.background = isFollowed ? 'none' : '#ff5000';
            this.style.color = isFollowed ? '#ff5000' : '#fff';
        };

        modal.querySelector('#detailChatBtn').onclick = () => this.startChatWithSeller(item.seller);
        modal.querySelector('#detailStoreBtn').onclick = () => this.openStorePage(item.seller, item);

        
        if(this.currentMode === 'shopping') {
            modal.querySelector('#detailCartBtn').onclick = () => this.addToCart(item, item.image);
        }
        
        modal.querySelector('#detailBuyBtn').onclick = () => this.buyNow(item);
    }

    async shareProduct(item) {
        // 先获取最新的 QQ 数据
        const qqData = await window.getLatestQQData();
        const friends = qqData.friends || [];

        // 构建好友选项
        let friendOptions = friends.length > 0 ? friends.map(f => `<option value="${f.id}">${f.name}</option>`).join('') : '';

        // 步骤1：我们先准备一个“小本本”（临时变量），用于实时记录您的选择
        let tempShareData = {
            shareType: 'friend', // 默认分享给好友
            targetFriend: friends.length > 0 ? friends[0].id : null, // 默认选中第一个好友
            shareText: '发现了一个不错的商品快来看看！' // 默认附言
        };

        // 弹出分享对话框
        window.Utils.showCustomDialog({
            title: '分享发现',
            content: `
                <div style="background:#f9f9f9; padding:12px; border-radius:8px; display:flex; gap:12px; align-items:center; margin-bottom:15px; border:1px solid #eee;">
                    <div style="width:60px; height:60px; background:url('${item.image}') center/cover; border-radius:6px; flex-shrink:0;"></div>
                    <div style="flex:1; min-width:0; text-align:left;">
                        <div style="font-weight:bold; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#333;">${item.title}</div>
                        <div style="color:#ff5000; font-size:15px; margin-top:5px; font-weight:bold;">¥${item.price}</div>
                        <div style="font-size:12px; color:#999; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.seller || '商城精选'}</div>
                    </div>
                </div>

                <div style="text-align:left; margin-bottom:15px;">
                    <label style="display:block; font-size:13px; font-weight:bold; color:#333; margin-bottom:6px;">分享至</label>
                    <select id="shareTypeSelect" style="width:100%; padding:10px; border:1px solid #eee; border-radius:8px; background:#fff; font-size:14px; outline:none; cursor:pointer;">
                        <option value="friend">💬 发送给好友 (QQ私聊)</option>
                        <option value="moment">⭕ 分享到朋友圈</option>
                        <option value="twitter">🐦 发布到 Twitter</option>
                    </select>
                </div>

                <div id="targetFriendDiv" style="text-align:left; margin-bottom:15px;">
                    <label style="display:block; font-size:13px; font-weight:bold; color:#333; margin-bottom:6px;">选择联系人</label>
                    <select id="targetFriendSelect" style="width:100%; padding:10px; border:1px solid #eee; border-radius:8px; background:#fff; font-size:14px; outline:none; cursor:pointer;">
                        ${friendOptions || '<option value="" disabled>暂无好友可分享</option>'}
                    </select>
                </div>

                <div style="text-align:left;">
                    <label style="display:block; font-size:13px; font-weight:bold; color:#333; margin-bottom:6px;">附言 (可选)</label>
                    <textarea id="shareTextarea" placeholder="给朋友安利一下吧..." style="width:100%; padding:10px; border:1px solid #eee; border-radius:8px; background:#fcfcfc; font-size:14px; resize:none; outline:none; height:60px;">发现了一个不错的商品快来看看！</textarea>
                </div>
            `,
            buttons: [
                { text: '取消', class: 'cancel', value: false },
                { text: '分享', class: 'confirm', value: true }
            ]
        }).then(async res => {
            if (res.action) {
                // 步骤3：当您点击“分享”后，我们直接从“小本本”里读取数据而不是从已消失的弹窗里读取
                const shareType = tempShareData.shareType;
                const shareText = tempShareData.shareText;

                if (shareType === 'friend') {
                    const friendId = tempShareData.targetFriend;
                    if (!friendId) return window.Utils.showToast('请先选择想要分享的好友');
                    await this.sendShareMessage(friendId, item, shareText);
                }
                else if (shareType === 'moment') {
                    const qqd = await window.getLatestQQData();
                    if (!qqd.moments) qqd.moments = [];

                    const newMomentId = Date.now();
                    const finalMomentText = shareText + `\n\n[商城好物] ${item.title} / 惊爆价 ¥${item.price}`;

                    const momentObj = {
                        id: newMomentId,
                        userId: 'user',
                        name: qqd.user?.name || '我',
                        avatar: qqd.user?.avatar || '',
                        text: finalMomentText,
                        image: item.image,
                        imageType: 'real',
                        timestamp: Date.now(),
                        comments: [],
                        likes: [],
                        visibility: []
                    };

                    qqd.moments.unshift(momentObj);

                    await window.saveLatestQQData(qqd);
                    window.Utils.showToast('✅ 成功发布到朋友圈');

                    if(window.QQApp && typeof window.QQApp.triggerMomentInteractionMark === 'function') {
                        window.QQApp.triggerMomentInteractionMark(newMomentId);
                    }
                }
                else if (shareType === 'twitter') {
                    const tData = (window.getSharedData('twitter_data') || JSON.parse('{"tweets":[],"accounts":[]}'));
                    const currentAccountId = tData.currentAccountId || 'main';

                    let account = (tData.accounts || []).find(a => a.id === currentAccountId) || { name: '我', handle: '@me', avatar: '' };

                    if (!tData.tweets) tData.tweets = [];
                    tData.tweets.unshift({
                        id: 'tw_' + Date.now(),
                        accountId: currentAccountId,
                        name: account.name,
                        handle: account.handle,
                        avatar: account.avatar || '',
                        text: `${shareText}\n\n🛍️ #${item.seller || '好物种草'} ${item.title} - ¥${item.price}`,
                        time: Date.now(),
                        likes: 0,
                        retweets: 0,
                        replies: 0,
                        views: Math.floor(Math.random()*100),
                        images: [item.image],
                        comments: []
                    });
                    window.setSharedData('twitter_data', tData);
                    window.Utils.showToast('✅ 推文发送成功');
                }
            }
        });

        // 步骤2：当弹窗显示后我们给里面的选项绑定“实时记录”事件
        setTimeout(() => {
            const shareTypeSel = document.getElementById('shareTypeSelect');
            const targetFriendDiv = document.getElementById('targetFriendDiv');
            const targetFriendSel = document.getElementById('targetFriendSelect');
            const shareTextarea = document.getElementById('shareTextarea');

            if (shareTypeSel && targetFriendDiv && targetFriendSel && shareTextarea) {
                // 监听分享类型变化
                shareTypeSel.onchange = () => {
                    const type = shareTypeSel.value;
                    tempShareData.shareType = type; // 实时记录
                    targetFriendDiv.style.display = type === 'friend' ? 'block' : 'none';
                    if (type === 'moment' && shareTextarea.value === '发现了一个不错的商品快来看看！') {
                        shareTextarea.value = '今天种草了这个宝贝~ 推荐！';
                        tempShareData.shareText = shareTextarea.value; // 实时记录
                    }
                };

                // 监听好友选择变化
                targetFriendSel.onchange = () => {
                    tempShareData.targetFriend = targetFriendSel.value; // 实时记录
                };

                // 监听输入框变化
                shareTextarea.oninput = () => {
                    tempShareData.shareText = shareTextarea.value; // 实时记录
                };
            }
        }, 100);
    }




/*
   📍 位置：ShopApp 类中的 sendShareMessage 方法（代码最底部附近）
   🛠️ 操作：完全替换该方法
   💡 作用：取消分享后的 AI 自动霸屏回复；将商品【简介】同步注入美化卡片 UI 和 AI 的记忆底层它不说话但它全看见了。
*/
// ========== 替换前 ==========
// [上一行]         // 联动事件：改变分享目标时隐藏不需要的UI
// [上一行]         setTimeout(() => { ... });
// [上一行]     }

    async sendShareMessage(friendId, item, shareText) {
        const qqData = await window.getLatestQQData();

        if (!qqData.messages) qqData.messages = {};
        if (!qqData.messages[friendId]) qqData.messages[friendId] = [];

        const now = Date.now();

        // 1. 如果有附言且不是默认的话先发一条文字消息给对方
        if (shareText && shareText !== "发现了一个不错的商品快来看看！" && shareText.trim() !== "") {
             qqData.messages[friendId].push({
                 id: now - 1,   // 保证排序始终在卡片上方
                 senderId: 'user',
                 senderName: qqData.user?.name || '我',
                 content: shareText,
                 type: 'text',
                 timestamp: now - 1000,
                 status: 'normal'
             });
        }

        // 2. 发送精美的商品卡片
        // 🔴 核心：在 raw content 中完整包裹商品参数，让 AI 读取记忆时对简介和价格一览无余
        const msg = {
            id: now,
            senderId: 'user',
            senderName: qqData.user?.name || '我',
            content: `[向你分享了商城好物] 📦 商品名: ${item.title} | 💰 价格: ¥${item.price} | 📝 简介: ${item.desc || '店长推荐商品'}`,
            type: 'share_card',
            shareData: {
                type: 'market',
                itemId: item.id || Date.now().toString(),
                title: item.title,
                price: item.price,
                content: item.desc || '精选好物点击查看详情', // 渲染在精美分享卡片下方的灰色小字简介
                image: item.image || ''
            },
            timestamp: now,
            status: 'normal'
        };

        qqData.messages[friendId].push(msg);
        await window.saveLatestQQData(qqData);

        // 如果用户正在聊天界面立即渲染卡片刷新屏幕
        if (window.QQApp && typeof window.QQApp.renderMessages === 'function') {
             if (window.QQApp.currentChatId === friendId) {
                 window.QQApp.renderMessages('force');
                 // 🛑 已严格移除自动触发 AI 聊天的代码。分享动作完全静默完成。
             }
        }

        window.Utils.showToast('✅ 成功发送给角色（不会打扰TA）');
    }

// [下一行]     addToCart(item, imgUrl) {





    addToCart(item, imgUrl) {
        this.store.update(d => d.cart.push({...item, image: imgUrl, id: Date.now()}));
        alert('已加入购物车');
    }

// ========== 替换前 ==========
// [上一行]     addToCart(item, imgUrl) { ... }
// [上一行]     async buyNow(item) {
// [上一行]         const price = parseFloat(item.price);
// ... 一直到 payWithWallet 方法的结尾大括号

// ========== 替换后 ==========
// [上一行]     addToCart(item, imgUrl) {
// [上一行]         this.store.update(d => d.cart.push({...item, image: imgUrl, id: Date.now()}));
// [上一行]         alert('已加入购物车');
// [上一行]     }



    // 🔴 修复：转为异步方法支持主库读取
    async showPaymentMethodDialog(item) {
        const qqData = await window.getLatestQQData();
        if(!qqData.wallet) qqData.wallet = { balance: '0.00' };

        const familyCards = qqData.familyCards || [];
        const walletBalance = parseFloat(qqData.wallet.balance);

        // 构建支付选项
        let buttons = [
            {
                text: `💰 钱包支付 (余额 ¥${walletBalance.toFixed(2)})`,
                class: walletBalance >= item.price ? 'confirm' : 'secondary',
                value: 'wallet'
            }
        ];

        if(familyCards.length > 0) {
            familyCards.forEach((card, index) => {
                const remaining = (card.limit - card.used).toFixed(2);
                const isAvailable = parseFloat(remaining) >= item.price;
                buttons.push({
                    text: `💳 ${card.fromName}的亲属卡 (剩余 ¥${remaining})${!isAvailable ? ' - 余额不足' : ''}`,
                    class: isAvailable ? 'secondary' : 'cancel',
                    value: `card_${index}`
                });
            });
        }

        buttons.push({ text: '取消', class: 'cancel', value: false });

        window.Utils.showCustomDialog({
            title: '选择支付方式',
            content: `
                <div style="text-align:center;padding:15px 0;">
                    <div style="font-size:14px;color:#666;margin-bottom:10px;">商品：${item.title}</div>
                    <div style="font-size:24px;font-weight:bold;color:#ff5000;">¥${item.price}</div>
                </div>
            `,
            buttons: buttons
        }).then(async res => {
            if(!res.action) return;

            if(res.action === 'wallet') {
                if(walletBalance < item.price) {
                    return window.Utils.showToast('钱包余额不足');
                }
                await this.payWithWallet(item, 'buy');
            } else if(res.action.startsWith('card_')) {
                const cardIndex = parseInt(res.action.split('_')[1]);
                const card = familyCards[cardIndex];
                const remaining = card.limit - card.used;

                if(remaining < item.price) {
                    return window.Utils.showToast('该亲属卡余额不足');
                }

                await this.payWithFamilyCard(item, cardIndex);
            }
        });
    }

// ========== 替换前 ==========
// [上一行]     // 🔴 修复：安全扣除亲属卡并且写回真库
// [上一行]     async payWithFamilyCard(item, cardIndex) {
// ... 中间的代码有很多一直到 payWithWallet 结束的括号 ...
// [上一行]         if (window.QQApp && typeof window.QQApp.renderMessages === 'function') window.QQApp.renderMessages();
// [上一行]     }


// ========== 替换后 ==========
// [上一行]     // 🔴 修复：安全扣除亲属卡并且写回真库
    async payWithFamilyCard(item, cardIndex) {
        const qqData = await window.getLatestQQData();
        const card = qqData.familyCards[cardIndex];

        if(!card) {
            return window.Utils.showToast('亲属卡不存在');
        }

        const remaining = card.limit - card.used;
        if(remaining < item.price) {
            return window.Utils.showToast('亲属卡余额不足');
        }

        // 执行扣款
        card.used = parseFloat((card.used + item.price).toFixed(2));
        if(!card.history) card.history = [];
        card.history.unshift({
            date: new Date().toLocaleString(),
            amount: `-${item.price.toFixed(2)}`,
            reason: `商城购物：${item.title}`
        });

        // 同时扣除角色钱包（如果有）
        const cardOwner = qqData.friends.find(f => f.id === card.fromId);
        if(cardOwner?.wallet?.enabled && cardOwner?.wallet?.initialized) {
            cardOwner.wallet.balance = (parseFloat(cardOwner.wallet.balance) - item.price).toFixed(2);
            cardOwner.wallet.history.unshift({
                date: new Date().toLocaleString(),
                amount: `-${item.price.toFixed(2)}`,
                reason: `亲属卡被使用：商城购物 - ${item.title}`
            });
        }

        // 统一接口保存数据
        await window.saveLatestQQData(qqData);

        // 创建订单
        const orderId = Date.now();
        this.store.update(d => d.orders.push({
            id: orderId,
            items: [item],
            total: item.price,
            status: 'unshipped',
            time: Date.now(),
            type: 'buy',
            payMethod: 'familycard',
            cardOwner: card.fromName
        }));

        // 发送通知给亲属卡所有者
        if(card.fromId && qqData.messages) {
            if(!qqData.messages[card.fromId]) qqData.messages[card.fromId] = [];
            qqData.messages[card.fromId].push({
                id: Date.now(),
                senderId: 'system',
                senderName: '系统',
                content: `${qqData.user.name} 使用了你的亲属卡在商城购买了「${item.title}」，消费 ¥${item.price.toFixed(2)}`,
                type: 'system',
                timestamp: Date.now(),
                status: 'normal'
            });
            await window.saveLatestQQData(qqData);
            if (window.QQApp && typeof window.QQApp.renderMessages === 'function') window.QQApp.renderMessages();
        }

        // ⚠️ 执行完后如果身上背着外卖收件人标记果断卸下，防止污染下次正常的私人点餐
        this.targetReceiverId = null;
        localStorage.removeItem('takeout_chat_id');

        window.Utils.showToast(`✅ 已用${card.fromName}的亲属卡支付 ¥${item.price}`);

        window.System?.showNotification?.(
            '商城购物',
            `使用${card.fromName}的亲属卡支付了 ¥${item.price}`,
            '',
            'shopApp'
        );

        setTimeout(() => {
            this.store.update(d => {
                const o = d.orders.find(x => x.id === orderId);
                if(o) o.status = 'shipped';
            });
            if(Notification.permission === 'granted') {
                new Notification('商城', {body: `您的订单 ${item.title} 已发货`});
            }
        }, 10000);
    }

    // 🔴 修复：安全扣除钱包余额写入真库并杜绝给自己点外卖却发给角色的逆天BUG
    async payWithWallet(item, type) {
        const qqData = await window.getLatestQQData();
        if (!qqData.wallet) qqData.wallet = { balance: '0.00', history: [] };
        const price = parseFloat(item.price);

        if(parseFloat(qqData.wallet.balance) < price) {
            return window.Utils.showToast('余额不足');
        }

        if(!confirm(`确认支付 ¥${price.toFixed(2)} 购买 ${item.title} 吗？`)) return;

        const newBalance = (parseFloat(qqData.wallet.balance) - price).toFixed(2);
        qqData.wallet.balance = newBalance;
        if (!qqData.wallet.history) qqData.wallet.history = [];
        qqData.wallet.history.unshift({
            date: new Date().toLocaleString(),
            amount: `-${price.toFixed(2)}`,
            reason: type === 'takeout' ? `外卖: ${item.title}` : `商城购物: ${item.title}`
        });

        // 🔴 核心拦截：彻底抛弃泛用的 qqData.currentChatId！只认定实锤的收件人
        let targetChatId = null;
        if (type === 'takeout') {
            targetChatId = this.targetReceiverId || localStorage.getItem('takeout_chat_id');
        }

        if(targetChatId) {
            if(!qqData.messages) qqData.messages = {};
            if(!qqData.messages[targetChatId]) qqData.messages[targetChatId] = [];

            qqData.messages[targetChatId].push({
                id: Date.now() + Math.random(),
                senderId: 'user',
                senderName: qqData.user?.name || '我',
                content: `${item.title} (${item.seller || '外卖店铺'})`,
                data: price.toFixed(2),
                type: 'system_receipt',
                subType: 'food_order',
                timestamp: Date.now(),
                status: 'normal'
            });

            // ⚠️ 外卖给朋友点完后立刻把标记销毁净身出户！下次自己吃绝不再发错人！
            this.targetReceiverId = null;
            localStorage.removeItem('takeout_chat_id');
        }

        // 统一接口保存数据
        await window.saveLatestQQData(qqData);

        const orderId = Date.now();
        await this.store.update(d => {
            if(!d.orders) d.orders = [];
            d.orders.push({
                id: orderId,
                items: [item],
                total: price.toFixed(2),
                status: 'unshipped',
                time: Date.now(),
                type: type,
                payMethod: 'wallet'
            });
        });

        window.Utils.showToast('✅ 支付成功');
        if (type === 'takeout') this.simulateDelivery(item.title, orderId);

        // 🔴 修复：只有当确实向某个聊天窗口插入了消息时才刷新聊天界面
        // 防止用户在商城自购时因 currentChatId 为空触发 renderMessages 的自动关窗逻辑
        if (targetChatId && window.QQApp && window.QQApp.currentChatId === targetChatId && typeof window.QQApp.renderMessages === 'function') {
            window.QQApp.renderMessages();
        }

    }








    renderCart() {
        const list = document.getElementById('shopCartList');
        list.innerHTML = '';
        const data = this.store.get();
        
        if(data.cart.length === 0) {
            list.innerHTML = '<div style="text-align:center;padding:20px;color:#999;">购物车空空如也</div>';
            return;
        }

        let total = 0;
        data.cart.forEach((item, index) => {
            total += parseFloat(item.price);
            const div = document.createElement('div');
            div.className = 'cart-item';
            div.innerHTML = `
                <div class="cart-item-img" style="background-image:url('${item.image}')"></div>
                <div class="cart-item-info">
                    <div>${item.title}</div>
                    <div style="color:#ff5000;font-weight:bold;">¥${item.price}</div>
                </div>
                <button class="shop-btn" style="background:#ccc;">删除</button>
            `;
            div.querySelector('button').onclick = () => {
                this.store.update(d => d.cart.splice(index, 1));
                this.renderCart();
            };
            list.appendChild(div);
        });

        document.getElementById('cartTotal').innerText = total.toFixed(2);
        
// ========== 替换前 ==========
// [上一行]         document.getElementById('cartTotal').innerText = total.toFixed(2);
// [上一行]
// [上一行]         document.getElementById('btnCartPay').onclick = () => {
// [上一行]             const qqData = (window.getSharedData('qq_data'));
// ... 直到 btnCartPayForMe 逻辑结束 ...
// [上一行]                 window.Utils.showToast(`已发送代付请求给 ${friend.name}`);
// [上一行]             }
// [上一行]         };
// [上一行]     }


// ========== 替换后 ==========
// [上一行]         document.getElementById('cartTotal').innerText = total.toFixed(2);

        document.getElementById('btnCartPay').onclick = async () => {
            const qqData = await window.getLatestQQData();
            if(parseFloat(qqData.wallet.balance) < total) return alert('余额不足');

            if(confirm(`确认支付 ¥${total.toFixed(2)}?`)) {
                qqData.wallet.balance = (parseFloat(qqData.wallet.balance) - total).toFixed(2);
                qqData.wallet.history.unshift({date: new Date().toLocaleString(), amount: `-${total.toFixed(2)}`, reason: `商城购物`});
                await window.saveLatestQQData(qqData);

                const orderId = Date.now();
                this.store.update(d => {
                    d.orders.push({
                        id: orderId,
                        items: [...d.cart],
                        total: total.toFixed(2),
                        status: 'unshipped',
                        time: Date.now(),
                        type: 'buy'
                    });
                    d.cart = [];
                });
                this.renderCart();
                alert('支付成功');

                setTimeout(() => {
                    this.store.update(d => {
                        const o = d.orders.find(x => x.id === orderId);
                        if(o) o.status = 'shipped';
                    });
                    if(Notification.permission === 'granted') new Notification('商城', {body: `您的购物车订单已发货`});
                }, 10000);
            }
        };

        document.getElementById('btnCartPayForMe').onclick = async () => {
            const qqData = await window.getLatestQQData();
            if(!qqData.friends || qqData.friends.length === 0) return window.Utils.showToast('没有好友可以代付');

            const names = qqData.friends.map((f, i) => `${i+1}. ${f.name}`).join('\n');
            const choice = prompt(`找谁代付？(输入序号)\n${names}`);
            const idx = parseInt(choice) - 1;

            if(idx >= 0 && idx < qqData.friends.length) {
                const friend = qqData.friends[idx];
                const amountStr = total.toFixed(2);

                const msg = {
                    id: Date.now(),
                    senderId: 'user',
                    senderName: qqData.user?.name || '我',
                    content: `请帮我清空购物车总计 ¥${amountStr}`,
                    type: 'system_card',
                    subType: 'payforme',
                    data: amountStr,
                    timestamp: Date.now(),
                    status: 'normal',
                    claimed: false
                };

                if(!qqData.messages) qqData.messages = {};
                if(!qqData.messages[friend.id]) qqData.messages[friend.id] = [];
                qqData.messages[friend.id].push(msg);
                await window.saveLatestQQData(qqData);

                if(window.QQApp && typeof window.QQApp.renderMessages === 'function') {
                    window.QQApp.renderMessages();
                }

                window.Utils.showToast(`已发送代付请求给 ${friend.name}`);
            }
        };
    }

        

    renderChatList() {
        const list = document.getElementById('shopChatList');
        list.innerHTML = '';
        const data = this.store.get();
        
        if(data.chats.length === 0) {
            list.innerHTML = '<div style="padding:20px;text-align:center;color:#999;">暂无商家消息</div>';
            return;
        }

        data.chats.forEach(chat => {
            const div = document.createElement('div');
            div.className = 'chat-item';
            div.innerHTML = `
                <div class="chat-avatar" style="background:#ff5000;color:#fff;display:flex;justify-content:center;align-items:center;"><i class="fas fa-store"></i></div>
                <div class="chat-info">
                    <div class="chat-top"><span class="chat-name">${chat.sellerName}</span></div>
                    <div class="chat-msg">${chat.messages[chat.messages.length-1]?.content || ''}</div>
                </div>
            `;
            div.onclick = () => this.openChat(chat);
            list.appendChild(div);
        });
    }

    openChat(chat) {
        const modal = document.createElement('div');
        modal.className = 'sub-page';
        modal.style.display = 'flex';
        modal.style.zIndex = '100';
        modal.innerHTML = `
            <div class="sub-header">
                <button class="back-btn" id="closeShopChat"><i class="fas fa-chevron-left"></i></button>
                <span class="sub-title">${chat.sellerName}</span>
            </div>
            <div class="chat-messages" id="shopChatMessages" style="flex:1;overflow-y:auto;padding:10px;"></div>
            <div class="chat-input-area">
                <input id="shopChatInput" placeholder="联系商家...">
                <button class="send-btn" id="shopChatSend">发送</button>
                <button class="chat-reply-btn" id="shopChatReply" style="margin-left:5px;">回复</button>
            </div>
        `;
        document.getElementById('shopApp').appendChild(modal);
        // [上一行] document.getElementById('shopApp').appendChild(modal);
        document.getElementById('shopApp').classList.add('sub-page-mode'); // [新增]

        const renderMsgs = () => {
            const container = modal.querySelector('#shopChatMessages');
            container.innerHTML = '';
            chat.messages.forEach(m => {
                const div = document.createElement('div');
                div.className = `message-row ${m.sender === 'user' ? 'self' : ''}`;
                div.innerHTML = `<div class="msg-content"><div class="msg-bubble">${m.content}</div></div>`;
                container.appendChild(div);
            });
            container.scrollTop = container.scrollHeight;
        };
        renderMsgs();

                // [替换为新代码]
        modal.querySelector('#closeShopChat').onclick = () => {
            modal.remove();
            document.getElementById('shopApp').classList.remove('sub-page-mode');
        };

        
        const sendMsg = async (isReply = false) => {
            const input = modal.querySelector('#shopChatInput');
            const text = input.value.trim();
            if(!text && !isReply) return;
            
            if(!isReply) {
                chat.messages.push({sender: 'user', content: text, time: Date.now()});
                this.store.set(this.store.get()); // Save
                renderMsgs();
                input.value = '';
            }

            // AI Reply
            if(isReply || !isReply) {
                if(isReply) {
                     const apiConfig = window.API.getConfig();
                     if(apiConfig.chatApiKey) {
                         const prompt = `你扮演淘宝商家 "${chat.sellerName}"。\n用户说: "${chat.messages[chat.messages.length-1].content}"。\n请回复用户，语气要亲切客气（亲~）。`;
                         try {
                             const reply = await window.API.callAI([{role:'system', content:prompt}], apiConfig);
                             chat.messages.push({sender: 'seller', content: reply, time: Date.now()});
                             this.store.set(this.store.get());
                             renderMsgs();
                         } catch(e) { alert('生成失败'); }
                     }
                }
            }
        };

        modal.querySelector('#shopChatSend').onclick = () => sendMsg(false);
        modal.querySelector('#shopChatReply').onclick = () => sendMsg(true);
    }

    startChatWithSeller(sellerName) {
        const data = this.store.get();
        let chat = data.chats.find(c => c.sellerName === sellerName);
        if(!chat) {
            chat = { sellerName, messages: [] };
            data.chats.push(chat);
            this.store.set(data);
        }
        this.openChat(chat);
    }

// [上一行]     startChatWithSeller(sellerName) { ... } 中间代码... this.openChat(chat); }

// ========== 替换前 ==========
// [上一行]     async renderMe() {
// [上一行]         // 🔴 核心大修复：加固防御防止您的崭新浏览器里找不到头像和余额而卡死白屏！
// [上一行]         const rawQQData = JSON.stringify(window.getSharedData('qq_data') || {});
// [上一行]         const qqData = rawQQData ? JSON.parse(rawQQData) : {};
// ...中间代码省略...
// [上一行]         container.appendChild(header);

// ========== 替换后 ==========
// [上一行]     startChatWithSeller(sellerName) { ... } 中间代码... this.openChat(chat); }

    async renderMe() {
        // 🔴 跨应用数据互通核心修复：改用全局卫兵获取真实数据无视容量限制死锁
        const qqData = await window.getLatestQQData();
        if (!qqData.user) qqData.user = { name: '我', avatar: '' };
        if (!qqData.wallet) qqData.wallet = { balance: '0.00' };

        const data = this.store.get();
        if (!data.user) data.user = { addresses: [], coupons: [], points: 0 };
        if (!data.user.coupons) data.user.coupons = [];
        if (!data.orders) data.orders = [];

        const container = document.getElementById('shop-me');
        container.innerHTML = '';

        // Header
        const header = document.createElement('div');
        header.style.cssText = 'background:#333;color:#fff;padding:30px 20px;display:flex;align-items:center;gap:15px;';

        let avatarUrl = qqData.user.avatar || '';
        if(avatarUrl.startsWith('img_')) {
            const blob = await window.db.getImage(avatarUrl);
            if(blob) avatarUrl = blob;
        }

        header.innerHTML = `
            <div style="width:60px;height:60px;background:#fff;border-radius:50%;background-image:url('${avatarUrl}');background-size:cover;"></div>
            <div>
                <h2 style="margin:0;">${qqData.user.name}</h2>
                <div style="font-size:12px;opacity:0.8;">会员等级: 黄金会员</div>
            </div>
        `;
        container.appendChild(header);

        // Assets
        const assets = document.createElement('div');
        assets.style.cssText = 'display:flex;justify-content:space-around;padding:15px;background:#fff;margin-bottom:10px;';
        assets.innerHTML = `
            <div style="text-align:center;"><div style="font-weight:bold;">${qqData.wallet.balance}</div><div style="font-size:12px;color:#999;">余额</div></div>
            <div style="text-align:center;"><div style="font-weight:bold;">${data.user.coupons.length}</div><div style="font-size:12px;color:#999;">优惠券</div></div>
            <div style="text-align:center;"><div style="font-weight:bold;">${data.user.points}</div><div style="font-size:12px;color:#999;">积分</div></div>
        `;
        container.appendChild(assets);

        // Orders
        const ordersDiv = document.createElement('div');
        ordersDiv.style.background = '#fff';
        ordersDiv.style.padding = '15px';
        ordersDiv.style.marginBottom = '10px';
        ordersDiv.innerHTML = `
            <div style="display:flex;justify-content:space-between;margin-bottom:15px;">
                <span style="font-weight:bold;">我的订单</span>
                <span style="font-size:12px;color:#999;">全部订单 ></span>
            </div>
            <div style="display:flex;justify-content:space-around;">
                <div style="text-align:center;font-size:12px;color:#666;"><i class="fas fa-wallet" style="font-size:20px;margin-bottom:5px;"></i><br>待付款</div>
                <div style="text-align:center;font-size:12px;color:#666;"><i class="fas fa-box" style="font-size:20px;margin-bottom:5px;"></i><br>待发货</div>
                <div style="text-align:center;font-size:12px;color:#666;"><i class="fas fa-truck" style="font-size:20px;margin-bottom:5px;"></i><br>待收货</div>
                <div style="text-align:center;font-size:12px;color:#666;"><i class="fas fa-comment-alt" style="font-size:20px;margin-bottom:5px;"></i><br>待评价</div>
            </div>
        `;
        container.appendChild(ordersDiv);

        // Order List (Simplified)
        const orderList = document.createElement('div');
        orderList.style.padding = '10px';
        data.orders.slice().reverse().forEach(o => {
            const div = document.createElement('div');
            div.style.cssText = 'background:#fff;padding:10px;margin-bottom:10px;border-radius:5px;';
            
            let actionBtn = '';
            if(o.status === 'shipped') {
                actionBtn = `<button class="shop-btn" style="padding:5px 10px;font-size:12px;">确认收货</button>`;
            } else if(o.status === 'completed' && !o.review) {
                actionBtn = `<button class="shop-btn" style="padding:5px 10px;font-size:12px;background:#ff9500;">评价</button>`;
            }

            div.innerHTML = `
                <div style="display:flex;justify-content:space-between;font-size:12px;color:#999;margin-bottom:5px;">
                    <span>${new Date(o.time).toLocaleDateString()}</span>
                    <span>${o.status}</span>
                </div>
                <div style="display:flex;gap:10px;">
                    <div style="width:50px;height:50px;background:#eee;background-image:url('${o.items[0].image}');background-size:cover;"></div>
                    <div style="flex:1;">
                        <div>${o.items[0].title} 等${o.items.length}件</div>
                        <div style="font-weight:bold;">¥${o.total}</div>
                    </div>
                    <div style="display:flex;align-items:center;">${actionBtn}</div>
                </div>
                ${o.review ? `<div style="margin-top:5px;font-size:12px;color:#666;background:#f9f9f9;padding:5px;">评价: ${o.review}</div>` : ''}
            `;
            
            const btn = div.querySelector('button');
            if(btn) {
                btn.onclick = async () => {
                    if(o.status === 'shipped') {
                        if(confirm('确认收货吗？')) {
                            this.store.update(d => {
                                const order = d.orders.find(x => x.id === o.id);
                                if(order) order.status = 'completed';
                            });
                            this.renderMe();
                        }
                    } else if(o.status === 'completed') {
                        const apiConfig = window.API.getConfig();
                        if(apiConfig.chatApiKey) {
                            btn.innerText = '生成中...';
                            const prompt = `用户购买了 "${o.items[0].title}"。请生成一条简短的商品评价（好评）。`;
                            try {
                                const review = await window.API.callAI([{role:'system', content:prompt}], apiConfig);
                                this.store.update(d => {
                                    const order = d.orders.find(x => x.id === o.id);
                                    if(order) order.review = review;
                                });
                                this.renderMe();
                            } catch(e) { alert('生成失败'); }
                        } else {
                            const review = prompt('请输入评价:');
                            if(review) {
                                this.store.update(d => {
                                    const order = d.orders.find(x => x.id === o.id);
                                    if(order) order.review = review;
                                });
                                this.renderMe();
                            }
                        }
                    }
                };
            }

            orderList.appendChild(div);
        });
        container.appendChild(orderList);

        // More Menu
        const menuDiv = document.createElement('div');
        menuDiv.style.marginTop = '10px';
        
        const items = [
            {text: '收货地址管理', action: () => this.manageAddress()},
            {text: '我的评价', action: () => alert('暂无评价')},
            {text: '浏览足迹', action: () => alert('暂无足迹')},
            {text: '关注店铺', action: () => alert('暂无关注')}
                        // [新增] 发布商品功能入口
            , {text: '🚀 发布商品 (卖家中心)', action: () => this.createNewProduct()}

        ];
        
        items.forEach(item => {
            const div = document.createElement('div');
            div.style.cssText = 'background:#fff;padding:15px;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center;cursor:pointer;';
            div.innerHTML = `<span>${item.text}</span><i class="fas fa-chevron-right" style="color:#ccc;"></i>`;
            div.onclick = item.action;
            menuDiv.appendChild(div);
        });
        container.appendChild(menuDiv);
    }

    manageAddress() {
        const data = this.store.get();
        const modal = document.createElement('div');
        modal.className = 'sub-page';
        modal.style.display = 'flex';
        modal.style.background = '#f5f5f5';
        
        const renderList = () => {
            const list = modal.querySelector('#addrList');
            list.innerHTML = '';
            data.user.addresses.forEach((addr, idx) => {
                const div = document.createElement('div');
                div.style.cssText = 'background:#fff;padding:15px;margin-bottom:10px;';
                div.innerHTML = `
                    <div style="font-weight:bold;">${addr.name} ${addr.phone}</div>
                    <div style="color:#666;font-size:12px;margin-top:5px;">${addr.address}</div>
                    <div style="text-align:right;margin-top:10px;">
                        <button class="shop-btn" style="background:#ccc;padding:2px 10px;font-size:12px;" onclick="window.ShopApp.deleteAddress(${idx})">删除</button>
                    </div>
                `;
                list.appendChild(div);
            });
        };

        modal.innerHTML = `
            <div class="sub-header">
                <button class="back-btn" onclick="this.closest('.sub-page').remove(); document.getElementById('shopApp').classList.remove('sub-page-mode');"><i class="fas fa-chevron-left"></i></button>
                <span class="sub-title">收货地址</span>
                <i class="fas fa-plus" id="addAddrBtn" style="cursor:pointer;"></i>
            </div>
            <div id="addrList" style="padding:10px;flex:1;overflow-y:auto;"></div>
        `;
        document.getElementById('shopApp').appendChild(modal);
        // [上一行] document.getElementById('shopApp').appendChild(modal);
        document.getElementById('shopApp').classList.add('sub-page-mode'); // [新增]


        renderList();
        
        modal.querySelector('#addAddrBtn').onclick = () => {
            const name = prompt('收货人:');
            const phone = prompt('手机号:');
            const address = prompt('详细地址:');
            if(name && phone && address) {
                this.store.update(d => d.user.addresses.push({name, phone, address}));
                renderList();
            }
        };
        
        // Expose delete for inline onclick
        window.ShopApp.deleteAddress = (idx) => {
            if(confirm('删除地址?')) {
                this.store.update(d => d.user.addresses.splice(idx, 1));
                renderList();
            }
        };
    }
    /**
     * 新增：打开店铺主页
     * @param {string} storeName - 店铺名称
     * @param {object} relatedItem - 用户从哪个商品点进来的用于生成相关推荐
     */
    async openStorePage(storeName, relatedItem = null) {
        // 创建一个新的子页面作为店铺的容器
        const modal = document.createElement('div');
        modal.className = 'sub-page';
        modal.style.display = 'flex';
        modal.style.zIndex = '2100'; // z-index需要比商品详情页更高确保能覆盖在上面
        modal.style.background = '#f5f5f5';

        // 设置店铺页面的基本结构包括标题栏和商品网格区域
        modal.innerHTML = `
            <div class="sub-header">
                <button class="back-btn"><i class="fas fa-chevron-left"></i></button>
                <span class="sub-title">${storeName || '店铺主页'}</span>
                <div></div>
            </div>
            <div class="sub-content" id="storePageGrid" style="overflow-y: auto;">

            </div>
        `;

        document.getElementById('shopApp').appendChild(modal);
        document.getElementById('shopApp').classList.add('sub-page-mode');

        // 绑定返回按钮的点击事件
        modal.querySelector('.back-btn').onclick = () => {
            modal.remove();
            // 检查是否还有其他子页面打开如果没有了，才退出子页面模式
            if (document.querySelectorAll('.sub-page').length === 0) {
                document.getElementById('shopApp').classList.remove('sub-page-mode');
            }
        };

        const grid = modal.querySelector('#storePageGrid');

        // 显示“加载中”的提示提升用户体验
        this.showLoadingSkeleton(grid);

        try {
            const apiConfig = window.API.getConfig();
            let items = [];

            // 如果配置了AI的API Key，则调用AI生成商品
            if (apiConfig.chatApiKey) {
                let contextPrompt = `当前店铺是 "${storeName}".`;
                if (relatedItem) {
                    contextPrompt += ` 用户刚看过的商品是 "${relatedItem.title}"。请围绕这个商品生成相关或同类型的商品。`;
                }

                const systemPrompt = `你是一个商品数据生成器为虚拟店铺生成商品。你只输出纯JSON数组不要包含任何其他文字、解释或markdown代码块。
规则:
- 直接以 [ 开头，以 ] 结尾。
- 为店铺 "${storeName}" 生成6个商品。
- ${contextPrompt}
- 每个商品对象必须包含: title(名称), price(数字), seller(值必须是"${storeName}"), desc(10-20字描述), comments(包含2-3条评价的数组)。
- comments数组中的每个评价对象包含: user(买家名), content(评价内容), score(1-5的整数)。
- 所有字符串使用双引号包裹对象末尾不要有多余的逗号。`;

                const messages = [{ role: 'system', content: systemPrompt }];
                const res = await window.API.callAI(messages, apiConfig);
                items = this.cleanAndParseJSON(res);
            }

            // 如果AI调用失败或没有返回有效数据则使用备用数据
            if (!items || items.length === 0) {
                const fallbackQuery = relatedItem ? relatedItem.title : storeName;
                items = this.getFallbackItems(fallbackQuery).map(item => ({...item, seller: storeName}));
            }

            // 清空网格准备渲染商品
            grid.innerHTML = '';
            grid.style.padding = '5px';
            grid.style.display = 'grid';
            grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
            grid.style.gap = '5px';

            // 遍历生成的商品数据创建并显示每一个商品卡片
            for (const item of items) {
                item.seller = storeName; // 确保店铺名称正确
                let imgUrl = window.Utils.generateDefaultImage(item.title);

                const div = document.createElement('div');
                div.className = 'shop-item'; // 复用现有的商品卡片样式
                div.innerHTML = `
                    <div class="shop-item-img" style="background-image:url('${imgUrl}')"></div>
                    <div class="shop-item-info">
                        <div class="shop-item-title">${item.title}</div>
                        <div class="shop-item-price">¥${item.price}</div>
                        <div class="shop-item-actions">
                            ${this.currentMode === 'shopping' ? `<button class="shop-btn cart">加入购物车</button>` : ''}
                            <button class="shop-btn buy">${this.currentMode === 'shopping' ? '购买' : '立即下单'}</button>
                        </div>
                    </div>
                `;

                // 核心：让店铺里的每个商品都能被点击并打开它自己的详情页
                div.querySelector('.shop-item-img').onclick = () => this.openProductDetail({...item, image: imgUrl});
                div.querySelector('.shop-item-title').onclick = () => this.openProductDetail({...item, image: imgUrl});

                if(this.currentMode === 'shopping') {
                    div.querySelector('.cart').onclick = (e) => { e.stopPropagation(); this.addToCart(item, imgUrl); };
                }
                div.querySelector('.buy').onclick = (e) => { e.stopPropagation(); this.buyNow(item); };

                grid.appendChild(div);
            }

        } catch (e) {
            console.error("生成店铺商品失败:", e);
            grid.innerHTML = `<div style="text-align:center; padding:20px; color:#999;">加载店铺商品失败: ${e.message}</div>`;
        }
    }

    simulateDelivery(itemName, orderId) {
        const steps = [
            { msg: '商家已接单', delay: 2000 },
            { msg: '骑手已接单，正赶往商家', delay: 5000 },
            { msg: '骑手已取餐', delay: 10000 },
            { msg: '骑手距离您还有 500米', delay: 15000 },
            { msg: `您的外卖(${itemName})已送达，祝您用餐愉快`, delay: 20000 }
        ];
        
        steps.forEach(step => {
            setTimeout(() => {
                if(Notification.permission === 'granted') {
                    new Notification('外卖进度', { body: step.msg });
                } else {
                    console.log(step.msg);
                }
                
                if(step.msg.includes('已送达')) {
                    this.store.update(d => {
                        const o = d.orders.find(x => x.id === orderId);
                        if(o) o.status = 'completed';
                    });
                    if(document.getElementById('shop-me').style.display !== 'none') this.renderMe();
                }
            }, step.delay);
        });
    }

    async generateActivity() {
        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
        if(!apiConfig.chatApiKey) return alert('请先配置 API Key');

        const char = window.System.currentCheckedFriend;
        if(!char) return;

        const isTakeoutForUser = Math.random() > 0.7;

        if(isTakeoutForUser) {
            const prompt = `你扮演 ${char.name}。\n人设: ${char.persona}\n你想给用户点一份外卖（奶茶、甜点或正餐）。\n请生成外卖名称和价格。\n返回 JSON: {"item": "外卖名", "price": 25.5}`;
            try {
                const res = await window.API.callAI([{role:'system', content:prompt}], apiConfig);
                const order = JSON.parse(res);
                
                alert(`(模拟) ${char.name} 给用户点了外卖: ${order.item}`);
                
                if(Notification.permission === 'granted') {
                    new Notification(char.name, { body: `给你点了外卖: ${order.item}` });
                }

            } catch(e) { console.error(e); }
        } else {
            const prompt = `你扮演 ${char.name}。\n人设: ${char.persona}\n请生成一个你在商城上的活动。\n可以是浏览商品、加入购物车或购买商品。\n返回 JSON: {"action": "browse/cart/buy", "item": "商品名", "price": 99.9}`;

            try {
                const res = await window.API.callAI([{role:'system', content:prompt}], apiConfig);
                const activity = JSON.parse(res);
                
                if(activity.action === 'cart' || activity.action === 'buy') {
                    const item = {
                        title: activity.item,
                        price: activity.price,
                        image: window.Utils.generateDefaultImage(activity.item),
                        id: Date.now()
                    };
                    
                    if(activity.action === 'cart') {
                        this.store.update(d => d.cart.push(item));
                        alert(`已将 ${activity.item} 加入购物车`);
                        if(this.currentTab === 'cart') this.renderCart();
                    } else {
                        this.store.update(d => d.orders.push({
                            id: Date.now(),
                            items: [item],
                            total: activity.price,
                            status: 'paid',
                            time: Date.now(),
                            type: 'buy'
                        }));
                        alert(`已购买 ${activity.item}`);
                    }
                } else {
                    alert(`正在浏览 ${activity.item}`);
                }
                
                if(Math.random() > 0.5) {
                    if(Notification.permission === 'granted') {
                        new Notification(char.name, { body: '在商城有了新动态' });
                    }
                }

            } catch(e) {
                console.error(e);
                alert('生成失败');
            }
        }
    }
        /**
     * 🟢 新增功能：用户自主发布商品
     * 作用：弹出一个精美的对话框让老板您可以像商家一样上架新宝贝。
     */
    createNewProduct() {
        // 步骤1：提前准备临时变量在弹窗关闭后依然能读到用户填写的内容
        let tempProductData = {
            title: '',
            price: '',
            seller: '',
            desc: ''
        };

        window.Utils.showCustomDialog({
            title: '发布新商品',
            content: `
                <div style="text-align:left; padding:10px;">
                    <div style="margin-bottom:12px;">
                        <label style="display:block; font-size:12px; color:#666; margin-bottom:5px;">商品名称</label>
                        <input id="newP_title" placeholder="例如：限量版机械键盘" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; outline:none;">
                    </div>
                    <div style="margin-bottom:12px; display:flex; gap:10px;">
                        <div style="flex:1;">
                            <label style="display:block; font-size:12px; color:#666; margin-bottom:5px;">价格 (元)</label>
                            <input id="newP_price" type="number" placeholder="99.00" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; outline:none;">
                        </div>
                        <div style="flex:1;">
                            <label style="display:block; font-size:12px; color:#666; margin-bottom:5px;">店铺名</label>
                            <input id="newP_seller" placeholder="我的小店" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; outline:none;">
                        </div>
                    </div>
                    <div>
                        <label style="display:block; font-size:12px; color:#666; margin-bottom:5px;">商品描述</label>
                        <textarea id="newP_desc" placeholder="介绍一下你的宝贝吧..." style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; outline:none; height:60px; resize:none;"></textarea>
                    </div>
                </div>
            `,
            buttons: [
                { text: '取消', class: 'cancel', value: false },
                { text: '立即发布', class: 'confirm', value: true }
            ]
        }).then(res => {
            if (res.action) {
                // 步骤3：从临时变量读取数据弹窗已消失但数据还在
                const title = tempProductData.title.trim();
                const price = parseFloat(tempProductData.price);
                const seller = tempProductData.seller.trim() || '个人卖家';
                const desc = tempProductData.desc.trim();

                if (!title || isNaN(price) || price <= 0) {
                    return window.Utils.showToast('⚠️ 请填写完整的名称和有效的价格');
                }

                const newProduct = {
                    title: title,
                    price: price,
                    seller: seller,
                    desc: desc,
                    comments: [{ user: "系统消息", content: "商品刚刚发布期待您的评价！", score: 5 }],
                    isUserCreated: true
                };

                window.Utils.showToast('✅ 商品发布成功！正在为您刷新市场...');

                this.currentTab = 'home';
                this.render();

                setTimeout(() => {
                    const grid = document.getElementById('shopGrid');
                    if (grid) {
                        const imgUrl = window.Utils.generateDefaultImage(title);
                        const div = document.createElement('div');
                        div.className = 'shop-item';
                        div.style.border = '1px solid #ff500022';
                        div.innerHTML = `
                            <div class="shop-item-img" style="background-image:url('${imgUrl}')"></div>
                            <div class="shop-item-info">
                                <div class="shop-item-title"><span style="color:#ff5000; font-size:10px; border:1px solid #ff5000; padding:0 2px; border-radius:3px; margin-right:4px;">新品</span>${title}</div>
                                <div class="shop-item-price">¥${price.toFixed(2)}</div>
                                <div style="font-size:10px;color:#999;">${seller}</div>
                                <div class="shop-item-actions">
                                    <button class="shop-btn cart">加入购物车</button>
                                    <button class="shop-btn buy">购买</button>
                                </div>
                            </div>
                        `;

                        div.querySelector('.shop-item-img').onclick = () => this.openProductDetail({ ...newProduct, image: imgUrl });
                        div.querySelector('.shop-item-title').onclick = () => this.openProductDetail({ ...newProduct, image: imgUrl });
                        div.querySelector('.cart').onclick = (e) => { e.stopPropagation(); this.addToCart(newProduct, imgUrl); };
                        div.querySelector('.buy').onclick = (e) => { e.stopPropagation(); this.buyNow(newProduct); };

                        grid.prepend(div);
                    }
                }, 500);
            }
        });

        // 步骤2：弹窗渲染完成后绑定实时监听每次输入都同步到临时变量
        setTimeout(() => {
            const tTitle = document.getElementById('newP_title');
            const tPrice = document.getElementById('newP_price');
            const tSeller = document.getElementById('newP_seller');
            const tDesc = document.getElementById('newP_desc');

            if (tTitle) tTitle.oninput = () => { tempProductData.title = tTitle.value; };
            if (tPrice) tPrice.oninput = () => { tempProductData.price = tPrice.value; };
            if (tSeller) tSeller.oninput = () => { tempProductData.seller = tSeller.value; };
            if (tDesc) tDesc.oninput = () => { tempProductData.desc = tDesc.value; };
        }, 100);
    }


}

window.ShopApp = new ShopApp();
