// ==========================================
// ✦ INS 风格主题交互逻辑与组件渲染系统 (V2 极限修复加固版)
// js/theme-ins.js
// ==========================================
(function() {
    'use strict';

    // ==========================================
    // 1. 组件库 (HTML 原料)
    // ==========================================
    const COMPONENTS = {
        large: {
            p1: {
                name: '双人互动播放器',
                html: `
                <div class="ins-glass-card ins-p1">
                    <div class="ins-p1-duo">
                        <div class="ins-p1-person">
                            <div class="ins-p1-bubble" contenteditable="true">你在左边</div>
                            <div class="ins-p1-avatar ins-uploadable" style="background-image:url('https://placehold.co/100/eeeeee/aaaaaa?text=L')"></div>
                        </div>
                        <div class="ins-p1-person">
                            <div class="ins-p1-bubble" contenteditable="true">我紧靠右</div>
                            <div class="ins-p1-avatar ins-uploadable" style="background-image:url('https://placehold.co/100/eeeeee/aaaaaa?text=R')"></div>
                        </div>
                        <svg class="ins-p1-arc"><path d="M 0 30 Q 40 -10 80 30" /></svg>
                    </div>
                    <div class="ins-p1-mood" contenteditable="true">我会在每个见不到你的日子里保持想念...</div>
                    <div class="ins-p1-player">
                        <div class="ins-p1-song">
                            <span class="ins-p1-song-name" contenteditable="true">Pink Lavender</span>
                            <div class="ins-p1-eq"><span></span><span></span><span></span><span></span><span></span></div>
                        </div>
                        <div class="ins-p1-deco-line" contenteditable="true">*.× 🎧 ılıılıılılı.♪ ♥︎ ‧⁺</div>
                        <div class="ins-progress">
                            <span class="ins-progress-time" contenteditable="true">1:26</span>
                            <div class="ins-progress-track"><div class="ins-progress-fill"></div></div>
                            <span class="ins-progress-time" contenteditable="true">3:48</span>
                        </div>
                        <div class="ins-p1-controls">
                            <div class="ins-p1-ctrl-btn"><i class="far fa-star"></i></div>
                            <div class="ins-p1-ctrl-btn"><i class="fas fa-step-backward"></i></div>
                            <div class="ins-p1-ctrl-btn"><i class="fas fa-pause"></i></div>
                            <div class="ins-p1-ctrl-btn"><i class="fas fa-step-forward"></i></div>
                            <div class="ins-p1-ctrl-btn"><i class="far fa-heart"></i></div>
                        </div>
                    </div>
                </div>`
            },
            p2: {
                name: '拼图氛围卡片',
                html: `
                <div class="ins-glass-card ins-p2">
                    <div class="ins-p2-collage">
                        <div class="ins-p2-img ins-uploadable" style="background-image:url('https://placehold.co/200/eeeeee/aaaaaa?text=IMG1')"></div>
                        <div class="ins-p2-img ins-uploadable" style="background-image:url('https://placehold.co/200/dddddd/999999?text=IMG2')"></div>
                        <div class="ins-p2-float-icon ins-uploadable" style="background-image:url('https://placehold.co/100/cccccc/ffffff?text=App')"></div>
                    </div>
                    <div class="ins-p2-bottom">
                        <div class="ins-p2-send" contenteditable="true">🤍 发送开心</div>
                        <div class="ins-p2-lyric" contenteditable="true">人間の少女が誤って天使の国に入った</div>
                        <div class="ins-progress" style="margin-top:4px;">
                            <span class="ins-progress-time" contenteditable="true">0:00</span>
                            <div class="ins-progress-track" style="height:1px; background:#ccc;">
                                <div class="ins-progress-fill" style="width:0; position:relative;">
                                    <span style="position:absolute; right:-6px; top:-5px; font-size:12px; color:#999;">♥︎</span>
                                </div>
                            </div>
                            <span class="ins-progress-time" contenteditable="true">3:48</span>
                        </div>
                    </div>
                </div>`
            }
        },
        medium: {
            p3: {
                name: '环绕按钮面板',
                html: `
                <div class="ins-glass-card ins-p3">
                    <div class="ins-p3-side">
                        <div class="ins-p3-btn" contenteditable="true">Keep ◡̈</div>
                        <div class="ins-p3-btn" contenteditable="true">Twilights</div>
                    </div>
                    <div class="ins-p3-center">
                        <div class="ins-p3-avatar ins-uploadable" style="background-image:url('https://placehold.co/150/eeeeee/888888?text=Cute')"></div>
                        <div class="ins-p3-deco" contenteditable="true">♪✧♫●*‧**●.,.♪</div>
                    </div>
                    <div class="ins-p3-side">
                        <div class="ins-p3-btn" contenteditable="true">blooms•°</div>
                        <div class="ins-p3-btn" contenteditable="true">bling ໒꒱°</div>
                    </div>
                </div>`
            },
            p4: {
                name: '系统与生活状态',
                html: `
                <div class="ins-glass-card ins-p4">
                    <div class="ins-p4-top">
                        <div class="ins-p4-battery">
                            <div class="ins-p4-battery-num ins-sync-bat">75%</div>
                            <div class="ins-p4-battery-label" contenteditable="true">剩余电量</div>
                        </div>
                        <div class="ins-p4-ring-wrap">
                            <div class="ins-p4-ring"></div>
                        </div>
                    </div>
                    <div class="ins-p4-info">
                        <div class="ins-p4-info-avatar ins-uploadable" style="background-image:url('https://placehold.co/100/dddddd/ffffff?text=U')"></div>
                        <div class="ins-p4-info-text">
                            <div class="ins-p4-info-title" contenteditable="true">*. ⁺ ✞ Kitten Dreamland</div>
                            <div class="ins-p4-info-sub ins-sync-date">03/13 • Fri</div>
                        </div>
                        <div class="ins-p4-info-right">
                            <div class="ins-p4-info-time ins-sync-hm">20:07</div>
                            <div class="ins-p4-info-steps" contenteditable="true">步数 0</div>
                        </div>
                    </div>
                </div>`
            },
            p5: {
                name: '宽版胶囊音乐',
                html: `
                <div class="ins-p5">
                    <div class="ins-p5-big-avatar ins-uploadable" style="background-image:url('https://placehold.co/200/cccccc/ffffff?text=Rabbit')"></div>
                    <div class="ins-p5-capsule">
                        <div class="ins-p5-sm-avatar ins-uploadable" style="background-image:url('https://placehold.co/100/bbbbbb/ffffff?text=Vinyl')"></div>
                        <div class="ins-p5-mini-controls">
                            <div class="ins-p5-mini-btn"><i class="fas fa-step-backward"></i></div>
                            <div class="ins-p5-mini-btn"><i class="fas fa-pause"></i></div>
                            <div class="ins-p5-mini-btn"><i class="fas fa-step-forward"></i></div>
                        </div>
                        <div class="ins-p5-info">
                            <div class="ins-p5-notes" contenteditable="true">♪ ♬ ♩ ♭ ♪</div>
                            <div class="ins-p5-song-name" contenteditable="true">Just Like That</div>
                            <div class="ins-progress" style="gap:4px;">
                                <div class="ins-progress-track" style="height:1.5px;"><div class="ins-progress-fill" style="background:#555;"></div></div>
                            </div>
                            <div class="ins-p5-artist" contenteditable="true">Otis Galloway</div>
                        </div>
                    </div>
                </div>`
            },
            p6: {
                name: '对接气泡聊天',
                html: `
                <div class="ins-glass-card ins-p6">
                    <div class="ins-p6-bubble ins-p6-left">
                        <div class="ins-p6-avatar ins-uploadable" style="background-image:url('https://placehold.co/100')"></div>
                        <div class="ins-p6-text" contenteditable="true">* ☆ ⸝°☆. “乱七八糟的库存” 🩹 ⊹ ✡</div>
                    </div>
                    <div class="ins-p6-bubble ins-p6-right">
                        <div class="ins-p6-avatar ins-uploadable" style="background-image:url('https://placehold.co/100/dddddd')"></div>
                        <div class="ins-p6-text" contenteditable="true" style="text-align:right;">* °ロマンスは告白に残る.⁺° ♥ ₊ 〇</div>
                    </div>
                </div>`
            }
        },
        small: {
            p7: {
                name: '多层标签列',
                html: `
                <div class="ins-glass-card ins-p7">
                    <div class="ins-p7-title">
                        <span class="ins-p7-title-left" contenteditable="true">🦴</span>
                        <span class="ins-p7-title-center" contenteditable="true">yummy₊⁺</span>
                        <span class="ins-p7-title-right" contenteditable="true">★</span>
                    </div>
                    <div class="ins-p7-capsule" style="margin-left:auto; width:85%;">
                        <div class="ins-p7-capsule-avatar ins-uploadable" style="background-image:url('https://placehold.co/100')"></div>
                        <div class="ins-p7-capsule-text" contenteditable="true">🍙 ＝• ◡ •＝ 🍙 ♡ ⠂</div>
                    </div>
                    <div class="ins-p7-capsule" style="margin-right:auto; width:90%;">
                        <div class="ins-p7-capsule-text" contenteditable="true" style="text-align:right;">☆ ꒰ ✿´ ◡ \` ✿ ꒱.☆</div>
                        <span style="font-size:12px;" contenteditable="true">🥛</span>
                        <div class="ins-p7-capsule-avatar ins-uploadable" style="background-image:url('https://placehold.co/100/ccc')"></div>
                    </div>
                </div>`
            },
            p8: {
                name: '日期代办清单',
                html: `
                <div class="ins-glass-card ins-p8">
                    <div class="ins-p8-top">
                        <div class="ins-p8-avatar ins-uploadable" style="background-image:url('https://placehold.co/100')"></div>
                        <div class="ins-p8-date-num ins-sync-dd">13</div>
                    </div>
                    <div class="ins-p8-list">
                        <div class="ins-p8-item" contenteditable="true">◌✦ coffee time • ☕</div>
                        <div class="ins-p8-item" contenteditable="true">*🐾🧂°★♡☆₊⁺★</div>
                        <div class="ins-p8-item" contenteditable="true">☆ ໒ ウサギの診断書 ✢ 3</div>
                    </div>
                </div>`
            },
            p9: {
                name: '波浪异形相框',
                html: `
                <div class="ins-glass-card ins-p9">
                    <div class="ins-p9-title" contenteditable="true">⁺ ⸜ ♡ キャラメル布蕾 ♡ ⸝° ₊</div>
                    <div class="ins-p9-frame ins-uploadable" style="background-image:url('https://placehold.co/200/ddd/fff?text=Bear')"></div>
                </div>`
            },
            p10: {
                name: '正方形悬浮播放',
                html: `
                <div class="ins-p10">
                    <div class="ins-p10-avatar ins-uploadable" style="background-image:url('https://placehold.co/200')"></div>
                    <div class="ins-p10-bar">
                        <div class="ins-p10-bar-avatar ins-uploadable" style="background-image:url('https://placehold.co/100/eee')"></div>
                        <div class="ins-p5-mini-controls" style="gap:2px;">
                            <div class="ins-p5-mini-btn" style="width:14px; font-size:8px;"><i class="fas fa-backward"></i></div>
                            <div class="ins-p5-mini-btn" style="width:14px; font-size:8px;"><i class="fas fa-pause"></i></div>
                            <div class="ins-p5-mini-btn" style="width:14px; font-size:8px;"><i class="fas fa-forward"></i></div>
                        </div>
                        <div class="ins-p10-bar-info">
                            <div style="font-size:6px; color:#aaa;" contenteditable="true">♪ ♬ ♩</div>
                            <div class="ins-p10-bar-name" contenteditable="true">Just Like That</div>
                            <div class="ins-progress-track" style="height:1px; margin: 2px 0;"><div class="ins-progress-fill" style="background:#666;"></div></div>
                            <div class="ins-p10-bar-artist" contenteditable="true">Otis Galloway</div>
                        </div>
                    </div>
                </div>`
            }
        }
    };

    const DEFAULT_SLOTS = {
        'ins_s_1_1': { type: 'large', key: 'p1' },
        'ins_s_1_2': { type: 'small', key: 'p7' },
        'ins_s_2_top_left': { type: 'small', key: 'p7' },
        'ins_s_2_mid_full': { type: 'medium', key: 'p4' },
        'ins_s_2_bottom_right': { type: 'small', key: 'p8' }
    };

    // ==========================================
    // 2. 状态变量与初始化
    // ==========================================
    let slider = null, dots = null, prevBtn = null, nextBtn = null;
    let currentPage = 0, totalPages = 2;
    let startX = 0, startY = 0, isDragging = false, startTranslate = 0, hasMoved = false;
    let isInitialized = false;

    function init() {
        if (isInitialized) return;
        slider = document.getElementById('insSlider');
        dots = document.querySelectorAll('.ins-dot');
        prevBtn = document.getElementById('insPrevPage');
        nextBtn = document.getElementById('insNextPage');

        if (!slider) { setTimeout(init, 500); return; }

        slider.addEventListener('touchstart', onTouchStart, { passive: true });
        slider.addEventListener('touchmove', onTouchMove, { passive: false });
        slider.addEventListener('touchend', onTouchEnd);
        slider.addEventListener('mousedown', onMouseDown);

        dots.forEach((dot) => { dot.addEventListener('click', function() { goToPage(parseInt(this.dataset.page)); }); });
        if (prevBtn) prevBtn.addEventListener('click', () => goToPage(currentPage - 1));
        if (nextBtn) nextBtn.addEventListener('click', () => goToPage(currentPage + 1));

        mountAllSlots();
        initSwapPanel();
        bindInteractiveIcons();
        bindUploadAreas();
        setupObserver();
        bindTextPersistence();

        updateSystemInfo();
        // 定时刷新改由 UnifiedTimer 统一管理，在 watchThemeChange 中按需注册/注销
        if (isInsTheme()) {
            window.UnifiedTimer.register('insSystemInfo', updateSystemInfo, 120000);
        }


        initDoubleClick();

        isInitialized = true;
        console.log('✅ [INS] 组件化毛玻璃主题已全面修复初始化');
    }

    function isInsTheme() {
        return document.documentElement.dataset.theme === 'ins';
    }

    // ==========================================
    // 3. 完美真神修复：图标长按精准防抖 + 无隐身白墙动画穿越机制
    // ==========================================
    function bindInteractiveIcons() {
        const icons = document.querySelectorAll('.ins-app-icon');
        icons.forEach((icon, index) => {
            const box = icon.querySelector('.ins-icon-box');
            const triggerId = icon.dataset.trigger;
            if (!box || icon.dataset.bound === 'true') return;
            icon.dataset.bound = 'true';

            // 1. 本地照片图标恢复（优先 IndexedDB，其次旧 localStorage，最后从 system.js 同步）
            const savedImgId = localStorage.getItem('ins_app_icon_imgid_' + index);
            const savedImgLegacy = localStorage.getItem('ins_app_icon_img_' + index);
            if (savedImgId) {
                // 从 IndexedDB 异步恢复
                restoreIconImage(box, index);
            } else if (savedImgLegacy) {
                // 兼容旧数据：从 localStorage 读取后迁移到 IndexedDB
                box.style.backgroundImage = `url(${savedImgLegacy})`;
                (async () => {
                    try {
                        const newId = await window.db.saveImage(savedImgLegacy);
                        localStorage.setItem('ins_app_icon_imgid_' + index, newId);
                        localStorage.removeItem('ins_app_icon_img_' + index);
                    } catch (e) {}
                })();
            } else {

                // 尝试从 system.js 的图标管理同步：根据 data-trigger 找到对应的 default-layout 图标
                const triggerId = icon.dataset.trigger;
                if (triggerId) {
                    try {
                        // 在 default-layout 中找到对应的按钮元素
                        const defaultBtn = document.getElementById(triggerId);
                        if (defaultBtn) {
                            // 找到 default-layout 中同一个 app 的 .app-icon-inner
                            let defaultInner = null;
                            // 情况1：按钮本身就是 .app-icon
                            if (defaultBtn.classList.contains('app-icon')) {
                                defaultInner = defaultBtn.querySelector('.app-icon-inner');
                            }
                            // 情况2：按钮在 skAppTriggers 隐藏区域需要找 default-layout 里对应 data-app 的图标
                            if (!defaultInner) {
                                const dataApp = defaultBtn.dataset.app;
                                if (dataApp) {
                                    const defaultIcon = document.querySelector('.default-layout .app-icon[data-app="' + dataApp + '"] .app-icon-inner');
                                    if (defaultIcon) defaultInner = defaultIcon;
                                }
                            }
                            // 情况3：直接从 dock-bar 查找
                            if (!defaultInner) {
                                const dockIcon = document.querySelector('.dock-bar #' + triggerId);
                                if (dockIcon) {
                                    defaultInner = dockIcon.querySelector('.app-icon-inner');
                                }
                            }

                            if (defaultInner) {
                                const img = defaultInner.querySelector('img');
                                if (img && img.src && !img.src.includes('placehold.co')) {
                                    // default-layout 的图标已经被用户自定义过了同步到 ins 主题
                                    box.style.backgroundImage = `url(${img.src})`;
                                }
                            }
                        }
                    } catch (syncErr) {
                        console.warn('[INS] 图标同步失败:', syncErr);
                    }
                }
            }


            // 2. 长按触碰容错判断机制
            let pressTimer = null;
            let startTouchX = 0, startTouchY = 0;

            const startPress = (e) => {
                if (!isInsTheme() || e.target.hasAttribute('contenteditable')) return;

                // 采集锚点坐标
                if(e.touches) {
                    startTouchX = e.touches[0].clientX;
                    startTouchY = e.touches[0].clientY;
                } else {
                    startTouchX = e.clientX;
                    startTouchY = e.clientY;
                }

                icon.dataset.held = 'false';
                pressTimer = setTimeout(() => {
                    icon.dataset.held = 'true';
                    box.classList.add('ins-held');
                    triggerIconUpload(box, index);
                }, 600); // 严格长按600ms
            };

            const cancelPress = () => {
                clearTimeout(pressTimer);
                pressTimer = null;
                box.classList.remove('ins-held');
            };

            const movePress = (e) => {
                if(!pressTimer) return;
                let currentX = 0, currentY = 0;
                if(e.touches) {
                    currentX = e.touches[0].clientX;
                    currentY = e.touches[0].clientY;
                } else {
                    currentX = e.clientX;
                    currentY = e.clientY;
                }
                // 加入 10 像素级别的宽容度这样手抖也不会导致断触和换不了图
                if (Math.abs(currentX - startTouchX) > 10 || Math.abs(currentY - startTouchY) > 10) {
                    cancelPress();
                }
            };

            icon.addEventListener('mousedown', startPress);
            icon.addEventListener('mousemove', movePress);
            icon.addEventListener('touchstart', startPress, { passive: true });
            icon.addEventListener('touchmove', movePress, { passive: true });
            icon.addEventListener('mouseup', cancelPress);
            icon.addEventListener('mouseleave', cancelPress);
            icon.addEventListener('touchend', cancelPress);
            icon.addEventListener('touchcancel', cancelPress);

            // 3. 点击逻辑穿梭接引机制 (解决白屏/背景图锁底BUG)
            icon.addEventListener('click', (e) => {
                cancelPress();
                if (e.target.hasAttribute('contenteditable')) return;

                if (icon.dataset.held === 'true' || box.classList.contains('ins-held')) {
                    icon.dataset.held = 'false';
                    box.classList.remove('ins-held');
                    e.preventDefault(); e.stopPropagation();
                    return;
                }

                if (!isInsTheme() || !triggerId) return;
                e.preventDefault(); e.stopPropagation();

                if (triggerId === 'settingsApp') {
                    if (typeof window.openSettingsModal === 'function') {
                        window.openSettingsModal();
                    } else {
                        const btn = document.getElementById('settingsApp');
                        if (btn) btn.click();
                    }
                } else {
                    const btn = document.getElementById(triggerId);
                    if (btn) {
                        try {
                            // 【白屏修复核心】：如果原系统尝试通过 DOM 中的被点击元素获取位置去播放跳跃动画，
                            // 位于 default 框架的按钮因为被 `display: none` 获取到的尺寸势必为 [0, 0]
                            // 给其附加你现在的视觉坐标完美解决底层应用加载全屏透明的问题！
                            let rect = icon.getBoundingClientRect();
                            let memoDisplay = btn.style.display;
                            let memoPosition = btn.style.position;
                            let memoLeft = btn.style.left;
                            let memoTop = btn.style.top;
                            let memoWidth = btn.style.width;
                            let memoHeight = btn.style.height;
                            let memoOpacity = btn.style.opacity;
                            let memoZ = btn.style.zIndex;

                            btn.style.setProperty('display', 'block', 'important');
                            btn.style.setProperty('position', 'absolute', 'important');
                            btn.style.setProperty('left', rect.left + 'px', 'important');
                            btn.style.setProperty('top', rect.top + 'px', 'important');
                            btn.style.setProperty('width', rect.width + 'px', 'important');
                            btn.style.setProperty('height', rect.height + 'px', 'important');
                            btn.style.setProperty('opacity', '0.01', 'important');
                            btn.style.setProperty('z-index', '-999', 'important');

                            const event = new MouseEvent('click', { bubbles: true, cancelable: true });
                            btn.dispatchEvent(event);

                            // 即刻还原本体并深藏功与名
                            setTimeout(() => {
                                btn.style.display = memoDisplay;
                                btn.style.position = memoPosition;
                                btn.style.left = memoLeft;
                                btn.style.top = memoTop;
                                btn.style.width = memoWidth;
                                btn.style.height = memoHeight;
                                btn.style.opacity = memoOpacity;
                                btn.style.zIndex = memoZ;
                            }, 350);

                        } catch (err) {
                            btn.click();
                        }
                    }
                }
            });
        });
    }

    function triggerIconUpload(box, index) {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.style.display = 'none';

        input.addEventListener('change', function() {
            const file = this.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(ev) {
                const img = new Image();
                img.onload = function() {
                    const canvas = document.createElement('canvas');
                    let w = img.width, h = img.height;
                    const max = 200;
                    if (w > h && w > max) { h = (h * max) / w; w = max; }
                    else if (h > max) { w = (w * max) / h; h = max; }
                    canvas.width = w; canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    const b64 = canvas.toDataURL('image/jpeg', 0.85);

                    box.style.backgroundImage = `url(${b64})`;

                    // ★ 存入 IndexedDB 替代 localStorage
                    (async () => {
                        try {
                            // 删除旧图片（如有）
                            const oldId = localStorage.getItem('ins_app_icon_imgid_' + index);
                            if (oldId) {
                                window.db.deleteImage(oldId).catch(() => {});
                            }
                            // 保存新图片
                            const newId = await window.db.saveImage(b64);
                            localStorage.setItem('ins_app_icon_imgid_' + index, newId);
                            // 清理旧的 base64 存储（如有）
                            localStorage.removeItem('ins_app_icon_img_' + index);
                        } catch (e) {
                            // 回退：如果 IndexedDB 失败仍然存 localStorage
                            try { localStorage.setItem('ins_app_icon_img_' + index, b64); } catch (e2) {}
                        }
                    })();
                };
                img.src = ev.target.result;
            };

            reader.readAsDataURL(file);
        });

        document.body.appendChild(input);
        input.click();

        setTimeout(() => {
            input.remove();
            box.classList.remove('ins-held');
        }, 3000);
    }

    // ==========================================
    // 3.5 孤岛文本固化系统保存编辑
    // ==========================================
    function bindTextPersistence() {
        document.querySelectorAll('.ins-icon-label').forEach((label, index) => {
            const saved = localStorage.getItem('ins_app_label_' + index);
            if (saved) label.textContent = saved;
            label.addEventListener('blur', function() {
                localStorage.setItem('ins_app_label_' + index, this.textContent);
            });
        });
    }

    // ==========================================
    // 4. 组件挂载装配站
    // ==========================================
    function mountAllSlots() {
        if (!isInsTheme()) return;
        const slots = document.querySelectorAll('.ins-component-slot');
        slots.forEach(slot => {
            const slotId = slot.dataset.slotId;
            const slotType = slot.dataset.slotType;
            if (!slotId || !slotType) return;

            const savedHtml = localStorage.getItem(`ins_comp_${slotId}`);
            if (savedHtml) {
                slot.innerHTML = savedHtml;
            } else {
                const def = DEFAULT_SLOTS[slotId];
                if (def && COMPONENTS[def.type][def.key]) {
                    slot.innerHTML = COMPONENTS[def.type][def.key].html;
                }
            }
            // ★ 从 IndexedDB 恢复该 slot 内所有已上传的图片
            restoreSlotImages(slot);
        });
    }


    function saveSlotState(slot) {
        const slotId = slot.dataset.slotId;
        if (!slotId) return;
        try { localStorage.setItem(`ins_comp_${slotId}`, slot.innerHTML); } catch (e) {}
    }
    /**
     * 恢复 slot 内所有 .ins-uploadable 元素的图片
     * 读取 IndexedDB 中的 Blob 图片并还原到 background-image
     */
    async function restoreSlotImages(slot) {
        if (!slot) return;
        const uploadables = slot.querySelectorAll('.ins-uploadable[data-img-id]');
        for (const el of uploadables) {
            const imgId = el.dataset.imgId;
            if (!imgId) continue;
            try {
                const base64 = await window.db.getImage(imgId);
                if (base64) {
                    el.style.backgroundImage = `url(${base64})`;
                }
            } catch (e) {
                console.warn('[INS] 恢复图片失败:', imgId, e);
            }
        }
    }

    /**
     * 恢复 APP 图标的图片（从 IndexedDB）
     */
    async function restoreIconImage(box, index) {
        const imgId = localStorage.getItem('ins_app_icon_imgid_' + index);
        if (!imgId) return false;
        try {
            const base64 = await window.db.getImage(imgId);
            if (base64) {
                box.style.backgroundImage = `url(${base64})`;
                return true;
            }
        } catch (e) {
            console.warn('[INS] 恢复图标图片失败:', imgId, e);
        }
        return false;
    }

    function setupObserver() {
        document.addEventListener('focusout', (e) => {
            if (!isInsTheme()) return;
            if (e.target.hasAttribute && e.target.hasAttribute('contenteditable')) {
                const slot = e.target.closest('.ins-component-slot');
                if (slot) saveSlotState(slot);
            }
        });

        document.addEventListener('change', (e) => {
            if (!isInsTheme()) return;
            if (e.target.type === 'file') {
                const targetSlot = e.target.closest('.ins-component-slot');
                if (targetSlot) {
                    setTimeout(() => { saveSlotState(targetSlot); }, 1000);
                }
            }
        });
    }



    // ==========================================
    // 5. 图片上传交互绑定
    // ==========================================
    function bindUploadAreas() {
        document.addEventListener('click', function(e) {
            if (!isInsTheme()) return;
            const el = e.target.closest('.ins-uploadable');
            if (!el) return;
            e.stopPropagation();

            const input = document.createElement('input');
            input.type = 'file'; input.accept = 'image/*'; input.style.display = 'none';
            input.addEventListener('change', function() {
                const file = this.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = function(ev) {
                    const img = new Image();
                    img.onload = function() {
                        const canvas = document.createElement('canvas');
                        let max = 300, w = img.width, h = img.height;
                        if (w > h && w > max) { h = (h * max) / w; w = max; }
                        else if (h > max) { w = (w * max) / h; h = max; }
                        canvas.width = w; canvas.height = h;
                        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                        const b64 = canvas.toDataURL('image/jpeg', 0.8);
                        el.style.backgroundImage = `url(${b64})`;
                        el.innerHTML = '';

                        // ★ 存入 IndexedDB 并在元素上标记 ID
                        (async () => {
                            try {
                                // 删除旧图片（如有）
                                const oldId = el.dataset.imgId;
                                if (oldId) {
                                    window.db.deleteImage(oldId).catch(() => {});
                                }
                                // 保存新图片到 IndexedDB
                                const newId = await window.db.saveImage(b64);
                                el.dataset.imgId = newId;
                                // 保存所属 slot 的 HTML 快照（含 data-img-id 标记）
                                const parentSlot = el.closest('.ins-component-slot');
                                if (parentSlot) {
                                    saveSlotState(parentSlot);
                                }
                            } catch (e) {
                                console.warn('[INS] 图片存入 IndexedDB 失败:', e);
                            }
                        })();
                    };
                    img.src = ev.target.result;
                };

                reader.readAsDataURL(file);
            });
            document.body.appendChild(input);
            input.click();
            setTimeout(() => input.remove(), 5000);
        });
    }

    // ==========================================
    // 6. 双击呼出替换面板
    // ==========================================
    let activeSlot = null;
    let swapPanelOverlay = null;

    function initDoubleClick() {
        let lastTap = 0;
        document.body.addEventListener('touchend', (e) => {
            if (!isInsTheme()) return;
            if (e.target.closest('.ins-app-icon')) return;

            const currentTime = new Date().getTime();
            const tapLength = currentTime - lastTap;
            if (tapLength > 0 && tapLength < 350) {
                if (!e.target.closest('.ins-uploadable') && !e.target.hasAttribute('contenteditable')) {
                    const slot = e.target.closest('.ins-component-slot');
                    if (slot) { e.preventDefault(); openSwapPanel(slot); }
                }
            }
            lastTap = currentTime;
        }, { passive: false });

        document.body.addEventListener('dblclick', (e) => {
            if (!isInsTheme()) return;
            if (e.target.closest('.ins-app-icon')) return;

            if (!e.target.closest('.ins-uploadable') && !e.target.hasAttribute('contenteditable')) {
                const slot = e.target.closest('.ins-component-slot');
                if (slot) { e.preventDefault(); openSwapPanel(slot); }
            }
        });
    }

    function initSwapPanel() {
        if (document.getElementById('insSwapOverlay')) return;
        swapPanelOverlay = document.createElement('div');
        swapPanelOverlay.id = 'insSwapOverlay';
        swapPanelOverlay.className = 'ins-swap-overlay';
        swapPanelOverlay.style.display = 'none';
        swapPanelOverlay.innerHTML = `
            <div class="ins-swap-panel">
                <div class="ins-swap-handle"></div>
                <div class="ins-swap-title">选择要替换的组件</div>
                <div class="ins-swap-grid" id="insSwapGrid"></div>
            </div>
        `;
        document.body.appendChild(swapPanelOverlay);
        swapPanelOverlay.addEventListener('click', (e) => {
            // 修复2：阻断拦截！只有在面板打开超过 400 毫秒之后背景遮罩的点击关闭才生效
            const openTime = parseInt(swapPanelOverlay.dataset.openTime || '0', 10);
            if (e.target === swapPanelOverlay && (Date.now() - openTime > 400)) {
                closeSwapPanel();
            }
        });

    }

    function openSwapPanel(slot) {
        activeSlot = slot;
        const type = slot.dataset.slotType;
        if (!type || !COMPONENTS[type]) return;

        const grid = document.getElementById('insSwapGrid');
        grid.innerHTML = '';

        Object.keys(COMPONENTS[type]).forEach(key => {
            const comp = COMPONENTS[type][key];
            const opt = document.createElement('div');
            opt.className = 'ins-swap-option';
            opt.innerHTML = `<div class="ins-swap-option-preview">✦</div><div class="ins-swap-option-name">${comp.name}</div>`;
            opt.onclick = () => {
                // 修复3：定格快照当前的组件！保护变量不被后续外部过早清空引发空指针报错
                const targetSlot = activeSlot;
                targetSlot.innerHTML = comp.html;
                targetSlot.classList.remove('ins-slot-hint');
                void targetSlot.offsetWidth;
                targetSlot.classList.add('ins-slot-hint');
                setTimeout(() => {
                    if (targetSlot) targetSlot.classList.remove('ins-slot-hint');
                }, 2000);
                closeSwapPanel();
                updateSystemInfo();
            };

            grid.appendChild(opt);
        });
        swapPanelOverlay.dataset.openTime = Date.now(); // 记录开启的真实时间配合上面的修复拦截幽灵
        swapPanelOverlay.style.display = 'flex';
    }

    function closeSwapPanel() {
        if (swapPanelOverlay) {
            swapPanelOverlay.style.animation = 'none';
            swapPanelOverlay.querySelector('.ins-swap-panel').classList.add('page-exit');
            setTimeout(() => { swapPanelOverlay.style.display = 'none'; activeSlot = null; }, 200);
        }
    }

    // ==========================================
    // 7. 时间机器轮询
    // ==========================================
    // ★★★ 性能修复：缓存所有查询结果 + 缓存电池对象 + 防重复写入 ★★★
    let _insLastTimeStr = '';
    let _insLastDateStr = '';
    let _insBatteryObj = null;
    let _insBatteryInitialized = false;
    let _insSyncHmEls = null;
    let _insSyncDdEls = null;
    let _insSyncDateEls = null;
    let _insSyncBatEls = null;
    let _insElCacheTime = 0;

    function updateSystemInfo() {
        if (!isInsTheme()) return;

        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const h = String(now.getHours()).padStart(2, '0');
        const min = String(now.getMinutes()).padStart(2, '0');
        const wDays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        const w = wDays[now.getDay()];

        const timeStr = `${h}:${min}`;
        const dateStr = `${y}/${m}/${d}`;

        // 每 2 分钟刷新一次元素缓存
        const nowTs = Date.now();
        if (!_insSyncHmEls || nowTs - _insElCacheTime > 120000) {
            _insSyncHmEls = document.querySelectorAll('.ins-sync-hm');
            _insSyncDdEls = document.querySelectorAll('.ins-sync-dd');
            _insSyncDateEls = document.querySelectorAll('.ins-sync-date');
            _insSyncBatEls = document.querySelectorAll('.ins-sync-bat');
            _insElCacheTime = nowTs;
        }

        // 只在时间变化时更新
        if (timeStr !== _insLastTimeStr) {
            _insLastTimeStr = timeStr;
            const clockEl = document.getElementById('insClock');
            if (clockEl) clockEl.textContent = timeStr;
            _insSyncHmEls.forEach(el => el.textContent = timeStr);
        }

        // 只在日期变化时更新
        if (dateStr !== _insLastDateStr) {
            _insLastDateStr = dateStr;
            const dateEl = document.getElementById('insDate');
            if (dateEl) dateEl.textContent = dateStr;
            _insSyncDdEls.forEach(el => el.textContent = d);
            _insSyncDateEls.forEach(el => el.textContent = `${m}/${d} • ${w}`);
        }

        // 电池：只获取一次对象后续复用不再每次创建 Promise
        if (!_insBatteryInitialized && navigator.getBattery) {
            _insBatteryInitialized = true;
            navigator.getBattery().then(bat => {
                _insBatteryObj = bat;
                // 立即更新一次
                const v = Math.round(bat.level * 100) + '%';
                _insSyncBatEls.forEach(el => el.textContent = v);
                // 监听变化事件而非轮询
                bat.addEventListener('levelchange', () => {
                    const v2 = Math.round(bat.level * 100) + '%';
                    if (_insSyncBatEls) _insSyncBatEls.forEach(el => el.textContent = v2);
                });
            });
        }
    }

    // ==========================================
    // 8. 双轨滑动系统
    // ==========================================
    function onTouchStart(e) {
        if (!isInsTheme() || e.target.closest('.ins-swap-panel, .ins-component-slot') || e.target.closest('.ins-app-icon')) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isDragging = true; hasMoved = false;
        startTranslate = currentPage * -50;
        slider.style.transition = 'none';
    }
    function onTouchMove(e) {
        if (!isDragging || !isInsTheme()) return;
        const dx = e.touches[0].clientX - startX;
        const dy = e.touches[0].clientY - startY;
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
            hasMoved = true;
            e.preventDefault();
            const pct = (dx / slider.offsetWidth) * 100;
            const t = Math.max(-50, Math.min(0, startTranslate + pct));
            slider.style.transform = `translateX(${t}%)`;
        }
    }
    function onTouchEnd(e) {
        if (!isDragging || !isInsTheme()) return;
        isDragging = false;
        slider.style.transition = '';
        if (!hasMoved) return;
        const diff = e.changedTouches[0].clientX - startX;
        const threshold = slider.offsetWidth * 0.15;
        if (diff > threshold && currentPage > 0) goToPage(currentPage - 1);
        else if (diff < -threshold && currentPage < totalPages - 1) goToPage(currentPage + 1);
        else goToPage(currentPage);
    }
    function onMouseDown(e) {
        if (!isInsTheme() || e.target.closest('.ins-app-icon, .ins-uploadable, [contenteditable], .ins-component-slot')) return;
        startX = e.clientX; isDragging = true; hasMoved = false;
        startTranslate = currentPage * -50;
        slider.style.transition = 'none';
        slider.style.cursor = 'grabbing';
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        e.preventDefault();
    }
    function onMouseMove(e) {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 5) hasMoved = true;
        const pct = (dx / slider.offsetWidth) * 100;
        const t = Math.max(-50, Math.min(0, startTranslate + pct));
        slider.style.transform = `translateX(${t}%)`;
    }
    function onMouseUp(e) {
        if (!isDragging) return;
        isDragging = false;
        slider.style.transition = '';
        slider.style.cursor = '';
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        if (!hasMoved) return;
        const diff = e.clientX - startX;
        const threshold = slider.offsetWidth * 0.15;
        if (diff > threshold && currentPage > 0) goToPage(currentPage - 1);
        else if (diff < -threshold && currentPage < totalPages - 1) goToPage(currentPage + 1);
        else goToPage(currentPage);
    }

    function goToPage(page) {
        if (page < 0 || page >= totalPages) return;
        currentPage = page;
        slider.classList.remove('page-1');
        if (page === 1) slider.classList.add('page-1');
        slider.style.transform = '';
        dots.forEach((d, i) => d.classList.toggle('active', i === page));
        if (prevBtn) prevBtn.classList.toggle('disabled', currentPage === 0);
        if (nextBtn) nextBtn.classList.toggle('disabled', currentPage === totalPages - 1);
    }

    let lastTheme = null;
    function watchThemeChange() {
        window.ThemeEventBus.subscribe(function(newTheme) {
            if (newTheme === lastTheme) return;
            lastTheme = newTheme;

            if (newTheme === 'ins') {
                // 注册 INS 时间同步到统一定时器
                window.UnifiedTimer.register('insSystemInfo', updateSystemInfo, 120000);
                setTimeout(function() {
                    mountAllSlots();
                    bindInteractiveIcons();
                    bindTextPersistence();
                    updateSystemInfo();
                }, 200);
            } else {
                // 非 INS 主题时注销定时器
                window.UnifiedTimer.unregister('insSystemInfo');
            }
        });
    }


    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { init(); watchThemeChange(); });
    } else {
        init(); watchThemeChange();
    }

})();
