class WorldbookStore {
    constructor() { this.init(); }
    init() {
        if (!window.getSharedData('worldbook_data')) {

            const initialData = {
                books: [],
                bindings: {}
            };
            window.setSharedData('worldbook_data', initialData);
        }
        // 兼容旧数据：给没有 mode / triggerMode 的补上默认值
        const data = this.get();
        let changed = false;
        data.books.forEach(b => {
            if (!b.mode) { b.mode = 'global'; changed = true; }
            b.entries.forEach(e => {
                if (!e.triggerMode) { e.triggerMode = 'keyword'; changed = true; }
            });
        });
        if (!data.bindings) { data.bindings = {}; changed = true; }
        if (changed) this.set(data);
    }
    get() { return (window.getSharedData('worldbook_data')); }
    set(data) { window.setSharedData('worldbook_data', data); }
    update(fn) { const data = this.get(); fn(data); this.set(data); }
}

class WorldbookApp {
    constructor() {
        this.store = new WorldbookStore();
        this.currentTab = 'books';
        this.currentBookId = null;
        this.initUI();
    }

    /* ========== 内部 ID 生成不依赖 window.Utils ========== */
    generateId(prefix = 'id') {
        return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
    }
    /* ========== HTML 转义 ========== */
    escapeHtml(text) {
        const el = document.createElement('div');
        el.textContent = text;
        return el.innerHTML;
    }

    /* ========== 初始化 UI ========== */
    initUI() {
        // 动态创建「新建世界书」弹窗
        this.createBookModal();
        // 动态给条目编辑器加触发模式选择
        this.addTriggerModeSelector();

        // Tabs
        document.querySelectorAll('.wb-tab').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.wb-tab').forEach(el => el.classList.remove('active'));
                btn.classList.add('active');
                this.currentTab = btn.dataset.tab;

                const booksPage = document.getElementById('wbBooksPage');
                const bindPage = document.getElementById('wbBindPage');
                if (booksPage) booksPage.style.display = this.currentTab === 'books' ? 'block' : 'none';
                if (bindPage) bindPage.style.display = this.currentTab === 'bind' ? 'block' : 'none';

                if (this.currentTab === 'books') this.renderBooks();
                if (this.currentTab === 'bind') this.renderBindings();
            };
        });

// FAB
const bindFab = () => {
    const fab = document.getElementById('wbFab');
    if (fab) {
        fab.onclick = () => {
            if (this.currentTab === 'books') {
                if (this.currentBookId) this.openEntryEditor();
                else this.openBookCreator();
            }
        };
    }
};
bindFab();
// 兜底：如果 DOM 尚未就绪延迟再绑一次
if (!document.getElementById('wbFab')) {
    setTimeout(bindFab, 500);
}


        // 返回
        const backBtn = document.getElementById('wbBackBtn');
        if (backBtn) {
            backBtn.onclick = () => {
                if (this.currentBookId) {
                    this.currentBookId = null;
                    this.renderBooks();
                    const title = document.getElementById('wbTitle');
                    if (title) title.innerText = '世界书';
                    backBtn.style.display = 'none';
                } else {
                    window.showPage('homeScreen');
                }
            };
        }

        // 条目编辑器关闭 / 保存
        const closeBtn = document.getElementById('closeWbEntry');
        if (closeBtn) closeBtn.onclick = () => {
            const modal = document.getElementById('wbEntryModal');
            if (modal) modal.style.display = 'none';
        };

        const saveBtn = document.getElementById('saveWbEntry');
        if (saveBtn) saveBtn.onclick = () => this.saveEntry();

        // 导入
        const importBtn = document.getElementById('wbImportBtn');
        const importInput = document.getElementById('wbImportInput');
        if (importBtn && importInput) {
            importBtn.onclick = () => importInput.click();
            importInput.onchange = (e) => {
                this.importBook(e.target.files[0]);
                e.target.value = '';
            };
        }

        // AI 补全按钮
        const editorContent = document.querySelector('#wbEntryModal .sub-content');
        if (editorContent && !document.getElementById('wbAiCompleteBtn')) {
            const btn = document.createElement('button');
            btn.id = 'wbAiCompleteBtn';
            btn.className = 'action-btn secondary';
            btn.style.marginTop = '10px';
            btn.innerText = 'AI 自动补全设定';
            btn.onclick = () => this.aiCompleteEntry();
            editorContent.appendChild(btn);
        }

        // HTML 预览按钮与区域
        if (editorContent && !document.getElementById('wbPreviewToggleBtn')) {
            const textarea = document.getElementById('wbEntryContent');
            if (textarea) {
                const previewArea = document.createElement('div');
                previewArea.id = 'wbPreviewArea';
                // 默认隐藏，跟 textarea 样式近似
                previewArea.style.cssText = 'display:none; width:100%; min-height:150px; max-height:400px; overflow-y:auto; background:#2a2a3e; border:1px solid #444; border-radius:8px; padding:10px; margin-top:10px; color:#fff; box-sizing:border-box; word-wrap:break-word;';

                const previewBtn = document.createElement('button');
                previewBtn.id = 'wbPreviewToggleBtn';
                previewBtn.className = 'action-btn secondary';
                previewBtn.style.marginTop = '10px';
                previewBtn.style.marginLeft = '10px';
                previewBtn.innerText = '👁 预览HTML';

                textarea.parentNode.insertBefore(previewArea, textarea.nextSibling);

                const aiBtn = document.getElementById('wbAiCompleteBtn');
                if (aiBtn) {
                    aiBtn.parentNode.insertBefore(previewBtn, aiBtn.nextSibling);
                } else {
                    editorContent.appendChild(previewBtn);
                }

                previewBtn.onclick = () => {
                    const isPreview = previewArea.style.display === 'block';
                    if (!isPreview) {
                        previewArea.innerHTML = textarea.value;
                        previewArea.style.display = 'block';
                        textarea.style.display = 'none';
                        previewBtn.innerText = '⌨️ 返回编辑';
                        if (aiBtn) aiBtn.style.display = 'none'; // 预览时隐藏AI按钮避免误触
                    } else {
                        previewArea.innerHTML = '';
                        previewArea.style.display = 'none';
                        textarea.style.display = 'block';
                        previewBtn.innerText = '👁 预览HTML';
                        if (aiBtn) aiBtn.style.display = 'inline-block';
                    }
                };
            }
        }

        this.renderBooks();
    }



    /* ========== 动态创建「新建世界书」弹窗 ========== */
    createBookModal() {
        if (document.getElementById('wbBookModal')) return;

        const modal = document.createElement('div');
        modal.id = 'wbBookModal';
        modal.style.cssText = 'display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:9999; justify-content:center; align-items:center;';
        modal.innerHTML = `
            <div style="background:#1e1e2e; border-radius:12px; padding:24px; width:90%; max-width:400px; color:#fff;">
                <h3 style="margin:0 0 16px 0; font-size:18px;">创建世界书</h3>

                <input id="wbNewBookName" type="text" placeholder="世界书名称"
                    style="width:100%; padding:10px; border:1px solid #444; border-radius:8px; background:#2a2a3e; color:#fff; font-size:14px; box-sizing:border-box; margin-bottom:14px;">

                <div style="font-size:14px; color:#aaa; margin-bottom:8px;">生效模式</div>
                <div id="wbBookModeGroup" style="display:flex; gap:10px; margin-bottom:20px;">
                    <label class="wb-mode-label wb-mode-active" data-value="global"
                        style="flex:1; display:flex; align-items:center; gap:6px; padding:10px; border:2px solid #1890ff; border-radius:8px; cursor:pointer; background:rgba(24,144,255,0.13);">
                        <input type="radio" name="wbBookMode" value="global" checked style="accent-color:#1890ff;">
                        <div>
                            <div style="font-size:14px; font-weight:bold;">全局</div>
                            <div style="font-size:11px; color:#aaa;">所有角色生效</div>
                        </div>
                    </label>
                    <label class="wb-mode-label" data-value="single"
                        style="flex:1; display:flex; align-items:center; gap:6px; padding:10px; border:2px solid #444; border-radius:8px; cursor:pointer; background:transparent;">
                        <input type="radio" name="wbBookMode" value="single" style="accent-color:#1890ff;">
                        <div>
                            <div style="font-size:14px; font-weight:bold;">单人</div>
                            <div style="font-size:11px; color:#aaa;">仅绑定角色生效</div>
                        </div>
                    </label>
                </div>

                <div style="display:flex; gap:10px; justify-content:flex-end;">
                    <button id="wbBookModalCancel" style="padding:8px 20px; border:1px solid #444; border-radius:8px; background:transparent; color:#fff; cursor:pointer;">取消</button>
                    <button id="wbBookModalConfirm" style="padding:8px 20px; border:none; border-radius:8px; background:#1890ff; color:#fff; cursor:pointer; font-weight:bold;">创建</button>
                </div>
            </div>
        `;
        const container = document.getElementById('worldbookApp') || document.body;
container.appendChild(modal);



        // 点遮罩关闭
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });

        // 单选高亮切换
        modal.querySelectorAll('input[name="wbBookMode"]').forEach(radio => {
            radio.onchange = () => {
                modal.querySelectorAll('.wb-mode-label').forEach(l => {
                    l.style.borderColor = '#444';
                    l.style.background = 'transparent';
                });
                const label = radio.closest('label');
                label.style.borderColor = '#1890ff';
                label.style.background = 'rgba(24,144,255,0.13)';
            };
        });

        document.getElementById('wbBookModalCancel').onclick = () => modal.style.display = 'none';
        document.getElementById('wbBookModalConfirm').onclick = () => this.confirmCreateBook();
    }

    openBookCreator() {
        const modal = document.getElementById('wbBookModal');
        document.getElementById('wbNewBookName').value = '';
        const globalRadio = modal.querySelector('input[value="global"]');
        globalRadio.checked = true;
        globalRadio.dispatchEvent(new Event('change'));
        modal.style.display = 'flex';
    }

    confirmCreateBook() {
        const name = document.getElementById('wbNewBookName').value.trim();
        if (!name) return alert('请输入世界书名称');
        const mode = document.querySelector('input[name="wbBookMode"]:checked').value;

        this.store.update(d => d.books.push({
            id: this.generateId('wb'),
            name,
            mode,
            entries: []
        }));

        document.getElementById('wbBookModal').style.display = 'none';
        this.renderBooks();
    }

    /* ========== 给条目编辑器加触发模式选择器 ========== */
    addTriggerModeSelector() {
        const contentArea = document.querySelector('#wbEntryModal .sub-content');
        if (!contentArea || document.getElementById('wbTriggerModeContainer')) return;

        const container = document.createElement('div');
        container.id = 'wbTriggerModeContainer';
        container.style.cssText = 'margin-bottom:14px;';
        container.innerHTML = `
            <div style="font-size:13px; color:#aaa; margin-bottom:6px;">触发模式</div>
            <div style="display:flex; gap:8px;">
                <button type="button" class="wb-trigger-btn" data-mode="keyword"
                    style="flex:1; padding:8px; border:2px solid #1890ff; border-radius:8px; background:rgba(24,144,255,0.13); color:#fff; cursor:pointer; font-size:13px;">
                    🔑 关键词触发
                </button>
                <button type="button" class="wb-trigger-btn" data-mode="global"
                    style="flex:1; padding:8px; border:2px solid #444; border-radius:8px; background:transparent; color:#fff; cursor:pointer; font-size:13px;">
                    🌐 全局永远触发
                </button>
            </div>
            <input type="hidden" id="wbTriggerMode" value="keyword">
        `;

        contentArea.insertBefore(container, contentArea.firstChild);

        container.querySelectorAll('.wb-trigger-btn').forEach(btn => {
            btn.onclick = () => {
                container.querySelectorAll('.wb-trigger-btn').forEach(b => {
                    b.style.borderColor = '#444';
                    b.style.background = 'transparent';
                });
                btn.style.borderColor = '#1890ff';
                btn.style.background = 'rgba(24,144,255,0.13)';
                document.getElementById('wbTriggerMode').value = btn.dataset.mode;

                const keysInput = document.getElementById('wbEntryKeys');
                if (btn.dataset.mode === 'global') {
                    keysInput.style.opacity = '0.4';
                    keysInput.placeholder = '全局模式无需关键词（可留空）';
                } else {
                    keysInput.style.opacity = '1';
                    keysInput.placeholder = '关键词（逗号分隔）';
                }
            };
        });
    }

    /* ========== 设置触发模式按钮高亮 ========== */
    setTriggerModeUI(mode) {
        const container = document.getElementById('wbTriggerModeContainer');
        if (!container) return;
        container.querySelectorAll('.wb-trigger-btn').forEach(b => {
            b.style.borderColor = '#444';
            b.style.background = 'transparent';
        });
        const activeBtn = container.querySelector(`.wb-trigger-btn[data-mode="${mode}"]`);
        if (activeBtn) {
            activeBtn.style.borderColor = '#1890ff';
            activeBtn.style.background = 'rgba(24,144,255,0.13)';
        }
        document.getElementById('wbTriggerMode').value = mode;

        const keysInput = document.getElementById('wbEntryKeys');
        if (mode === 'global') {
            keysInput.style.opacity = '0.4';
            keysInput.placeholder = '全局模式无需关键词（可留空）';
        } else {
            keysInput.style.opacity = '1';
            keysInput.placeholder = '关键词（逗号分隔）';
        }
    }

    /* ========== 渲染世界书 / 条目列表 ========== */
    renderBooks() {
        const list = document.getElementById('wbList');
        list.innerHTML = '';
        const data = this.store.get();

        if (this.currentBookId) {
            // ---- 条目列表 ----
            const book = data.books.find(b => b.id === this.currentBookId);
            if (!book) { this.currentBookId = null; return this.renderBooks(); }

            document.getElementById('wbTitle').innerText = book.name;
            document.getElementById('wbBackBtn').style.display = 'block';

            // 顶部：显示当前书的模式可点击切换
            const modeBar = document.createElement('div');
            modeBar.style.cssText = 'display:flex; align-items:center; justify-content:space-between; padding:10px 4px; margin-bottom:6px; border-bottom:1px solid #333;';
            const modeLabel = book.mode === 'global' ? '🌐 全局模式（所有角色生效）' : '👤 单人模式（仅绑定角色生效）';
            const modeColor = book.mode === 'global' ? '#1890ff' : '#faad14';
            modeBar.innerHTML = `
                <span style="font-size:13px; color:${modeColor};">${modeLabel}</span>
                <button id="wbToggleBookMode" style="padding:4px 12px; font-size:12px; border:1px solid #555; border-radius:6px; background:transparent; color:#ccc; cursor:pointer;">切换模式</button>
            `;
            list.appendChild(modeBar);

            modeBar.querySelector('#wbToggleBookMode').onclick = () => {
                this.store.update(d => {
                    const b = d.books.find(x => x.id === this.currentBookId);
                    if (b) b.mode = b.mode === 'global' ? 'single' : 'global';
                });
                this.renderBooks();
            };

            if (book.entries.length === 0) {
                const empty = document.createElement('div');
                empty.style.cssText = 'text-align:center; color:#999; margin-top:50px;';
                empty.innerText = '暂无条目点击右下角添加';
                list.appendChild(empty);
            }

            book.entries.forEach(e => {
              try {
                const div = document.createElement('div');
                div.className = 'wb-entry-item';


                // 触发模式标签
                const triggerTag = e.triggerMode === 'global'
                    ? '<span style="display:inline-block; font-size:11px; padding:1px 6px; border-radius:4px; background:#52c41a33; color:#52c41a; margin-right:6px;">全局</span>'
                    : '<span style="display:inline-block; font-size:11px; padding:1px 6px; border-radius:4px; background:#1890ff33; color:#1890ff; margin-right:6px;">关键词</span>';

                // 自动高亮互链
                let preview = this.escapeHtml(e.content);

                book.entries.forEach(other => {
                    if (other.id !== e.id && other.keys.length > 0) {
                        other.keys.forEach(key => {
                            if (key && preview.includes(key)) {
                                preview = preview.replace(new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'),
                                    `<span style="color:#1890ff;cursor:pointer;">${key}</span>`);
                            }
                        });
                    }
                });

                div.innerHTML = `
                    <div class="wb-entry-keys">${triggerTag}${e.keys.length > 0 ? e.keys.join(', ') : '<span style="color:#666;">（无关键词）</span>'}</div>
                    <div class="wb-entry-preview">${preview}</div>
                    <div class="wb-entry-actions">
                        <i class="fas fa-trash" style="color:#ff4d4f; cursor:pointer;"></i>
                    </div>
                `;

                div.onclick = (evt) => {
                    if (evt.target.classList.contains('fa-trash')) return;
                    this.openEntryEditor(e);
                };

                div.querySelector('.fa-trash').onclick = (evt) => {
                    evt.stopPropagation();
                    if (confirm('删除此条目？')) {
                        this.store.update(d => {
                            const b = d.books.find(x => x.id === this.currentBookId);
                            if (b) b.entries = b.entries.filter(x => x.id !== e.id);
                        });
                        this.renderBooks();
                    }
                };

                list.appendChild(div);
              } catch (err) {
                console.error('条目渲染出错:', err, e);
              }
            });


        } else {
            // ---- 世界书列表 ----
            document.getElementById('wbTitle').innerText = '世界书';
            document.getElementById('wbBackBtn').style.display = 'none';

            if (data.books.length === 0) {
                list.innerHTML = '<div style="text-align:center; color:#999; margin-top:50px;">暂无世界书点击右下角创建或右上角导入</div>';
            }

            data.books.forEach(b => {
                const div = document.createElement('div');
                div.className = 'wb-book-item';

                const modeTag = b.mode === 'global'
                    ? '<span style="display:inline-block; font-size:10px; padding:1px 5px; border-radius:3px; background:#1890ff33; color:#1890ff; margin-left:8px;">全局</span>'
                    : '<span style="display:inline-block; font-size:10px; padding:1px 5px; border-radius:3px; background:#faad1433; color:#faad14; margin-left:8px;">单人</span>';

                div.innerHTML = `
                    <div class="wb-book-icon"><i class="fas fa-book"></i></div>
                    <div class="wb-book-info">
                        <div class="wb-book-name">${b.name}${modeTag}</div>
                        <div class="wb-book-count">${b.entries.length} 条目</div>
                    </div>
                    <div class="wb-book-actions" style="margin-right:10px;">
                        <i class="fas fa-trash" style="color:#ff4d4f; cursor:pointer;"></i>
                    </div>
                    <i class="fas fa-chevron-right" style="color:#ccc;"></i>
                `;

                div.onclick = (evt) => {
                    if (evt.target.classList.contains('fa-trash')) return;
                    this.currentBookId = b.id;
                    this.renderBooks();
                };

                div.querySelector('.fa-trash').onclick = (evt) => {
                    evt.stopPropagation();
                    if (confirm(`删除世界书 "${b.name}"?`)) {
                        this.store.update(d => {
                            d.books = d.books.filter(x => x.id !== b.id);
                            // 同时清理绑定
                            Object.keys(d.bindings).forEach(cid => {
                                d.bindings[cid] = d.bindings[cid].filter(bid => bid !== b.id);
                            });
                        });
                        this.renderBooks();
                    }
                };

                list.appendChild(div);
            });
        }
    }
    /* ========== 打开条目编辑器 ========== */
    openEntryEditor(entry = null) {
        const modal = document.getElementById('wbEntryModal');
        modal.style.display = 'flex';

        if (entry) {
            document.getElementById('wbEntryKeys').value = entry.keys.join(',');
            document.getElementById('wbEntryContent').value = entry.content;
            modal.dataset.id = entry.id;
            this.setTriggerModeUI(entry.triggerMode || 'keyword');
        } else {
            document.getElementById('wbEntryKeys').value = '';
            document.getElementById('wbEntryContent').value = '';
            delete modal.dataset.id;
            this.setTriggerModeUI('keyword');
        }

        // 每次打开编辑器时重置回到源码编辑状态
        const previewArea = document.getElementById('wbPreviewArea');
        const textarea = document.getElementById('wbEntryContent');
        const previewBtn = document.getElementById('wbPreviewToggleBtn');
        const aiBtn = document.getElementById('wbAiCompleteBtn');
        if (previewArea && textarea && previewBtn) {
            previewArea.innerHTML = '';
            previewArea.style.display = 'none';
            textarea.style.display = 'block';
            previewBtn.innerText = '👁 预览HTML';
            if (aiBtn) aiBtn.style.display = 'inline-block';
        }
    }



    /* ========== 保存条目 ========== */
    saveEntry() {
        const keysStr = document.getElementById('wbEntryKeys').value;
        const content = document.getElementById('wbEntryContent').value;
        const triggerMode = document.getElementById('wbTriggerMode').value || 'keyword';
        const modal = document.getElementById('wbEntryModal');
        const id = modal.dataset.id;

        // 全局模式允许无关键词关键词模式必须有关键词
        if (triggerMode === 'keyword' && !keysStr.trim()) return alert('关键词触发模式下请填写关键词');
        if (!content.trim()) return alert('请填写条目内容');

        const keys = keysStr.split(/[,，]/).map(k => k.trim()).filter(k => k);

        this.store.update(d => {
            const book = d.books.find(b => b.id === this.currentBookId);
            if (book) {
                if (id) {
                    const entry = book.entries.find(e => e.id === id);
                    if (entry) {
                        entry.keys = keys;
                        entry.content = content;
                        entry.triggerMode = triggerMode;
                    }
                } else {
                    book.entries.push({
                        id: this.generateId('ent'),
                        keys,
                        content,
                        enabled: true,
                        triggerMode
                    });
                }
            }
        });

        modal.style.display = 'none';
        this.renderBooks();
    }

    /* ========== AI 自动补全 ========== */
    async aiCompleteEntry() {
        const keysStr = document.getElementById('wbEntryKeys').value;
        if (!keysStr) return alert('请先输入关键词');

        const apiConfig = window.API.getConfig();
        if (!apiConfig.chatApiKey) return alert('请先配置 API Key');

        const btn = document.getElementById('wbAiCompleteBtn');
        btn.innerText = '生成中...';

        const prompt = `请为世界书条目 "${keysStr}" 生成详细的设定内容。要求：内容丰富包含背景、特征、历史等。`;

        try {
            const content = await window.API.callAI([{ role: 'system', content: prompt }], apiConfig);
            document.getElementById('wbEntryContent').value = content;
        } catch (e) { alert('生成失败'); }
        finally { btn.innerText = 'AI 自动补全设定'; }
    }

    /* ========== 导入世界书 ========== */
// [上一行]     /* ========== AI 自动补全 ========== */
// [上一行]     async aiCompleteEntry() { ...（这里是原本此方法的结尾代码） }
// [上一行]

    /* ========== 导入世界书 ========== */
    async importBook(file) {
        if (!file) return;
        const fileName = file.name;
        // 获取去除后缀的文件名自动作为世界书名称
        const baseName = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
        const ext = fileName.split('.').pop().toLowerCase();

        if (ext === 'json') {
            const reader = new FileReader();
            reader.onload = (e) => this.parseJsonBook(e.target.result, baseName);
            reader.readAsText(file);
        } else if (ext === 'txt') {
            const reader = new FileReader();
            reader.onload = (e) => this.parseTextBook(e.target.result, baseName);
            reader.readAsText(file);
        } else if (ext === 'docx') {
            try {
                // 极简主义设计：动态无感加载解析库无需老板手动修改 HTML
                if (!window.mammoth) {
                    await new Promise((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.4.21/mammoth.browser.min.js';
                        script.onload = resolve;
                        script.onerror = () => reject(new Error('网络无法加载 DOCX 解析库'));
                        document.head.appendChild(script);
                    });
                }
                const arrayBuffer = await file.arrayBuffer();
                const result = await window.mammoth.extractRawText({ arrayBuffer });
                // 将提取出的 docx 纯文本丢给我们的 txt 解析器复用逻辑
                this.parseTextBook(result.value, baseName);
            } catch (err) {
                alert('DOCX 解析失败。请检查是否断网（初次解析需网络加载库）或文件内容损坏。');
                console.error(err);
            }
        } else {
            alert('导入失败：抱歉目前仅支持导入 JSON, TXT 和 DOCX 格式的文件。');
        }
    }

    /* ========== 解析 JSON 世界书 ========== */
    parseJsonBook(jsonString, name) {
        try {
            const json = JSON.parse(jsonString);
            let entries = [];

            if (json.entries) {
                // SillyTavern 格式兼容
                const entryValues = Array.isArray(json.entries) ? json.entries : Object.values(json.entries);
                entryValues.forEach(ent => {
                    let keys = [];
                    if (Array.isArray(ent.key)) { keys = ent.key.filter(k => k); }
                    else if (typeof ent.key === 'string' && ent.key.trim()) { keys = ent.key.split(/[,，]/).map(k => k.trim()).filter(k => k); }

                    if (ent.keysecondary) {
                        const sk = Array.isArray(ent.keysecondary) ? ent.keysecondary : [ent.keysecondary];
                        keys = keys.concat(sk.filter(k => k));
                    }
                    if (Array.isArray(ent.secondary_keys)) {
                        keys = keys.concat(ent.secondary_keys.filter(k => k));
                    }

                    entries.push({
                        id: this.generateId('ent'),
                        keys,
                        content: ent.content || '',
                        enabled: ent.enabled !== false && ent.disable !== true,
                        triggerMode: ent.constant ? 'global' : 'keyword'
                    });
                });
            } else if (Array.isArray(json)) {
                // 简单数组格式兼容
                json.forEach(ent => {
                    if (ent.content) {
                        let keys = [];
                        if (Array.isArray(ent.keys)) keys = ent.keys;
                        else if (typeof ent.keys === 'string') keys = ent.keys.split(/[,，]/).map(k => k.trim()).filter(k => k);
                        else if (Array.isArray(ent.key)) keys = ent.key;
                        else if (typeof ent.key === 'string') keys = ent.key.split(/[,，]/).map(k => k.trim()).filter(k => k);

                        entries.push({
                            id: this.generateId('ent'),
                            keys,
                            content: ent.content,
                            enabled: true,
                            triggerMode: ent.triggerMode || (ent.constant ? 'global' : 'keyword')
                        });
                    }
                });
            }

            this.finalizeImport(entries, name);
        } catch (err) {
            alert('文件格式错误：请确保是合法的格式。');
            console.error(err);
        }
    }

    /* ========== 解析纯文本类世界书 (TXT/DOCX) ========== */
    parseTextBook(text, name) {
        // 利用空行分割出每一段落防止多条目的设定产生粘连
        const blocks = text.split(/\n\s*\n/).map(b => b.trim()).filter(b => b);
        let entries = [];

        blocks.forEach(block => {
            // 扫描约定逻辑格式：前置关键词 + 冒号 + 设定内容
            const match = block.match(/^([^\n:：]+)[:：]([\s\S]*)$/);

            if (match) {
                const keysStr = match[1];
                const content = match[2].trim();
                const keys = keysStr.split(/[,，、]/).map(k => k.trim()).filter(k => k);

                if (keys.length > 0 && content) {
                    entries.push({
                        id: this.generateId('ent'),
                        keys,
                        content: content,
                        enabled: true,
                        triggerMode: 'keyword' // 带有冒号和关键词的格式自动识别为关键词触发
                    });
                    return; // 此段落匹配成功直接跳过处理下一段落
                }
            }
            // 如果某段落不存在冒号格式无条件认定为「全局模式」大事件背景
            if (block.length > 0) {
                entries.push({
                    id: this.generateId('ent'),
                    keys: [],
                    content: block,
                    enabled: true,
                    triggerMode: 'global'
                });
            }
        });

        this.finalizeImport(entries, name);
    }

    /* ========== 完成导入并写入存储 ========== */
    finalizeImport(entries, name) {
        if (entries.length > 0) {
            this.store.update(d => d.books.push({
                id: this.generateId('wb'),
                name,
                mode: 'global',
                entries
            }));
            alert(`成功为您导入 ${entries.length} 条目！`);
            this.renderBooks();
        } else {
            alert('未识别到有效的文件设定内容请检查文件是否为空。');
        }
    }

// [下一行]     /* ========== 渲染绑定页 ========== */
// [下一行]     async renderBindings() {


    /* ========== 渲染绑定页 ========== */
// [上一行] async renderBindings() {
    async renderBindings() {
        const list = document.getElementById('wbBindList');
        if (!list) return;
        list.innerHTML = '<div style="text-align:center;padding:20px;color:#999;"><i class="fas fa-spinner fa-spin"></i> 读取角色中...</div>';

        const data = this.store.get();
        const singleBooks = data.books.filter(b => b.mode === 'single');

        if (singleBooks.length === 0) {
            list.innerHTML = '<div style="text-align:center; color:#999; margin-top:50px;">暂无「单人模式」的世界书<br><span style="font-size:12px;">全局模式的世界书无需绑定自动对所有角色生效</span></div>';
            return;
        }

        // 🔴 核心修复：调用全局保镖函数替代 localStorage.getItem
        const qqData = await window.getLatestQQData();
        const friends = qqData.friends || [];

        if (friends.length === 0) {
            list.innerHTML = '<div style="text-align:center; color:#999; margin-top:50px;">暂无角色</div>';
            return;
        }

        list.innerHTML = ''; // 清除加载提示

        // 🟢 新增：显示群聊列表
        const groups = qqData.groups || [];
        if(groups.length > 0) {
            const groupTitle = document.createElement('div');
            groupTitle.style.cssText = 'font-size:14px;font-weight:bold;color:#faad14;padding:10px 0 8px;border-bottom:1px solid #333;margin-bottom:10px;';
            groupTitle.innerHTML = '<i class="fas fa-users"></i> 群聊';
            list.appendChild(groupTitle);

            for (const g of groups) {
                const div = document.createElement('div');
                div.className = 'wb-bind-item';

                let avatar = g.avatar;
                if (avatar && avatar.startsWith('img_')) {
                    try { avatar = await window.db.getImage(avatar); } catch (e) { avatar = ''; }
                }

                const boundBooks = data.bindings[g.id] || [];

                let booksHtml = '';
                singleBooks.forEach(b => {
                    const isSelected = boundBooks.includes(b.id);
                    booksHtml += `<div class="wb-chip ${isSelected ? 'selected' : ''}" data-bid="${b.id}">${b.name}</div>`;
                });

                div.innerHTML = `
                    <div class="wb-bind-header">
                        <div class="wb-bind-avatar" style="background-image:url('${avatar || ''}');background-color:#12b7f5;display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px;">
                            ${avatar ? '' : '<i class="fas fa-users"></i>'}
                        </div>
                        <span style="font-weight:bold;">${g.name}</span>
                        <span style="font-size:11px;color:#faad14;margin-left:6px;">群聊</span>
                    </div>
                    <div class="wb-bind-books">${booksHtml}</div>
                `;

                div.querySelectorAll('.wb-chip').forEach(chip => {
                    chip.onclick = () => {
                        const bid = chip.dataset.bid;
                        this.toggleBinding(g.id, bid);
                    };
                });

                list.appendChild(div);
            }
        }

        // 🟢 新增：好友标题分隔
        if(friends.length > 0) {
            const friendTitle = document.createElement('div');
            friendTitle.style.cssText = 'font-size:14px;font-weight:bold;color:#1890ff;padding:10px 0 8px;border-bottom:1px solid #333;margin-bottom:10px;margin-top:10px;';
            friendTitle.innerHTML = '<i class="fas fa-user"></i> 好友';
            list.appendChild(friendTitle);
        }

        for (const f of friends) {

            const div = document.createElement('div');
            div.className = 'wb-bind-item';

            let avatar = f.avatar;
            if (avatar && avatar.startsWith('img_')) {
                try { avatar = await window.db.getImage(avatar); } catch (e) { avatar = ''; }
            }

            const boundBooks = data.bindings[f.id] || [];

            let booksHtml = '';
            singleBooks.forEach(b => {
                const isSelected = boundBooks.includes(b.id);
                booksHtml += `<div class="wb-chip ${isSelected ? 'selected' : ''}" data-bid="${b.id}">${b.name}</div>`;
            });

            div.innerHTML = `
                <div class="wb-bind-header">
                    <div class="wb-bind-avatar" style="background-image:url('${avatar || ''}')"></div>
                    <span style="font-weight:bold;">${f.name}</span>
                </div>
                <div class="wb-bind-books">${booksHtml}</div>
            `;

            div.querySelectorAll('.wb-chip').forEach(chip => {
                chip.onclick = () => {
                    const bid = chip.dataset.bid;
                    this.toggleBinding(f.id, bid);
                };
            });

            list.appendChild(div);
        }
    }
// [下一行] toggleBinding(charId, bookId) {


    /* ========== 切换绑定 ========== */
    toggleBinding(charId, bookId) {
        this.store.update(d => {
            if (!d.bindings[charId]) d.bindings[charId] = [];
            const idx = d.bindings[charId].indexOf(bookId);
            if (idx >= 0) d.bindings[charId].splice(idx, 1);
            else d.bindings[charId].push(bookId);
        });
        this.renderBindings();
    }

    /* ========== 给外部调用：获取某角色当前生效的所有条目 ========== */
// [上一行] getActiveEntries(characterId, chatText = '') {
    getActiveEntries(characterId, chatText = '') {
        const data = this.store.get();
        const results = [];

        data.books.forEach(book => {
            let bookActive = false;
            if (book.mode === 'global') {
                bookActive = true;
            } else {
                // 🔴 这里保持同步读取绑定表因为 bindings 还在 localStorage，是安全的
                const bound = data.bindings[characterId] || [];
                bookActive = bound.includes(book.id);
            }
            if (!bookActive) return;

            book.entries.forEach(entry => {
                if (entry.enabled === false) return;
                if (entry.triggerMode === 'global') {
                    results.push(entry);
                } else {
                    if (entry.keys && entry.keys.length > 0) {
                        const matched = entry.keys.some(k => k && chatText.includes(k));
                        if (matched) results.push(entry);
                    }
                }
            });
        });
        return results;
    }
// [下一行] } (类结束)

}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.WorldbookApp = new WorldbookApp();
    });
} else {
    window.WorldbookApp = new WorldbookApp();
}

