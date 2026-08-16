// ==========================================
// Angelcore 主题交互逻辑
// 文件：js/theme-angelcore.js
// ==========================================
// ==========================================
// Angelcore 主题交互逻辑
// 文件：js/theme-angelcore.js
// ==========================================
(function() {
    'use strict';

    // ========== 状态变量 ==========
    let slider = null;
    let dots = null;
    let prevBtn = null;
    let nextBtn = null;
    let currentPage = 0;
    const totalPages = 2;

    // 触摸相关
    let startX = 0;
    let startY = 0;
    let isDragging = false;
    let startTranslate = 0;
    let hasMoved = false;

    // ★★★ 防重复标记 ★★★
    let isInitialized = false;
    let bindingInProgress = false;

    // ========== 初始化入口 ==========
    function init() {
        // ★★★ 防止重复初始化 ★★★
        if (isInitialized) {
            console.log('[Angelcore] 已初始化跳过');
            return;
        }

        console.log('[Angelcore] 正在初始化...');

        slider = document.getElementById('angelSlider');
        dots = document.querySelectorAll('.angel-dot');
        prevBtn = document.getElementById('angelPrevPage');
        nextBtn = document.getElementById('angelNextPage');

        if (!slider) {
            console.log('[Angelcore] 未找到 slider 元素延迟重试');
            setTimeout(init, 500);
            return;
        }

        // 触摸事件
        slider.addEventListener('touchstart', onTouchStart, { passive: true });
        slider.addEventListener('touchmove', onTouchMove, { passive: false });
        slider.addEventListener('touchend', onTouchEnd);

        // 鼠标拖拽
        slider.addEventListener('mousedown', onMouseDown);

        // 点击指示器
        dots.forEach(dot => {
            dot.addEventListener('click', function() {
                goToPage(parseInt(this.dataset.page));
            });
        });

        // 箭头按钮
        if (prevBtn) {
            prevBtn.addEventListener('click', () => goToPage(currentPage - 1));
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', () => goToPage(currentPage + 1));
        }

        // 键盘左右键
        document.addEventListener('keydown', function(e) {
            if (!isAngelcoreTheme()) return;
            if (e.key === 'ArrowLeft') goToPage(currentPage - 1);
            if (e.key === 'ArrowRight') goToPage(currentPage + 1);
        });

        // 鼠标滚轮（横向滚动）
        slider.addEventListener('wheel', function(e) {
            if (!isAngelcoreTheme()) return;
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
                e.preventDefault();
                if (e.deltaX > 30) goToPage(currentPage + 1);
                if (e.deltaX < -30) goToPage(currentPage - 1);
            }
        }, { passive: false });

        updateArrows();
                ensureThemeSync();
        bindIconChange();
        restoreAllIcons();

        bindAngelIcons();
        bindUploadAreas();

        isInitialized = true;
        console.log('✅ [Angelcore] 滑动翻页已初始化');
    }

    // ========== 触摸事件 ==========
    function onTouchStart(e) {
        if (!isAngelcoreTheme()) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isDragging = true;
        hasMoved = false;
        startTranslate = currentPage * -50;
        slider.style.transition = 'none';
    }

    function onTouchMove(e) {
        if (!isDragging || !isAngelcoreTheme()) return;

        const currentX = e.touches[0].clientX;
        const currentY = e.touches[0].clientY;
        const diffX = currentX - startX;
        const diffY = currentY - startY;

        if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 10) {
            hasMoved = true;
            e.preventDefault();
            const percent = (diffX / slider.offsetWidth) * 100;
            const newTranslate = startTranslate + percent;
            const clampedTranslate = Math.max(-50, Math.min(0, newTranslate));
            slider.style.transform = `translateX(${clampedTranslate}%)`;
        }
    }

    function onTouchEnd(e) {
        if (!isDragging || !isAngelcoreTheme()) return;
        isDragging = false;
        slider.style.transition = '';

        if (!hasMoved) return;

        const endX = e.changedTouches[0].clientX;
        const diff = endX - startX;
        const threshold = slider.offsetWidth * 0.15;

        if (diff > threshold && currentPage > 0) {
            goToPage(currentPage - 1);
        } else if (diff < -threshold && currentPage < totalPages - 1) {
            goToPage(currentPage + 1);
        } else {
            goToPage(currentPage);
        }
    }

    // ========== 鼠标事件 ==========
    function onMouseDown(e) {
        if (!isAngelcoreTheme()) return;
        if (e.target.closest('.angel-app-icon, .angel-mini-polaroid, .angel-search-capsule, button, input, .angel-uploadable')) {
            return;
        }

        startX = e.clientX;
        isDragging = true;
        hasMoved = false;
        startTranslate = currentPage * -50;
        slider.style.transition = 'none';
        slider.style.cursor = 'grabbing';

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        e.preventDefault();
    }

    function onMouseMove(e) {
        if (!isDragging) return;
        const diffX = e.clientX - startX;
        if (Math.abs(diffX) > 5) hasMoved = true;
        const percent = (diffX / slider.offsetWidth) * 100;
        const newTranslate = startTranslate + percent;
        const clampedTranslate = Math.max(-50, Math.min(0, newTranslate));
        slider.style.transform = `translateX(${clampedTranslate}%)`;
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

        if (diff > threshold && currentPage > 0) {
            goToPage(currentPage - 1);
        } else if (diff < -threshold && currentPage < totalPages - 1) {
            goToPage(currentPage + 1);
        } else {
            goToPage(currentPage);
        }
    }

    // ========== 翻页控制 ==========
    function goToPage(page) {
        if (page < 0 || page >= totalPages) return;
        currentPage = page;

        slider.classList.remove('page-1');
        if (page === 1) {
            slider.classList.add('page-1');
        }
        slider.style.transform = '';

        dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === page);
        });

        updateArrows();
        console.log('[Angelcore] 切换到页面:', page);
    }

    function updateArrows() {
        if (prevBtn) prevBtn.classList.toggle('disabled', currentPage === 0);
        if (nextBtn) nextBtn.classList.toggle('disabled', currentPage === totalPages - 1);
    }

    // ========== 工具函数 ==========
    function isAngelcoreTheme() {
        return document.documentElement.dataset.theme === 'angelcore';
    }

    // ========== 绑定天使核图标点击（修复版）==========
    function bindAngelIcons() {
        // ★★★ 防止重复绑定 ★★★
        if (bindingInProgress) return;
        bindingInProgress = true;

        const angelIcons = document.querySelectorAll('.angel-app-icon, .angel-mini-polaroid, .angel-polaroid-card');
        let boundCount = 0;

        angelIcons.forEach(icon => {
            // ★★★ 检查是否已绑定 ★★★
            if (icon.dataset.angelBound === 'true') return;
            icon.dataset.angelBound = 'true';

            const triggerId = icon.dataset.trigger;
            if (!triggerId) return;

            icon.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation(); // ★★★ 阻止其他监听器 ★★★

                console.log('[Angelcore] 触发按钮:', triggerId);

                // ★★★ 特殊处理设置按钮 ★★★
if (triggerId === 'settingsApp') {
    console.log('[Angelcore] 尝试打开设置');

    if (typeof window.openSettingsModal === 'function') {
        window.openSettingsModal();
    } else {
        console.log('[Angelcore] openSettingsModal 不存在使用降级方案');

        // 降级：直接操作模态框
        const modal = document.getElementById('settingsModal');
        if (modal) {
            const modalContent = modal.querySelector('.modal-content');

            modal.style.cssText = `
                display: flex !important;
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                bottom: 0 !important;
                width: 100% !important;
                height: 100% !important;
                z-index: 99999 !important;
                background: rgba(0,0,0,0.5) !important;
                align-items: center !important;
                justify-content: center !important;
            `;

            // ★★★ 关键：也要设置内容区域 ★★★
            if (modalContent) {
                modalContent.style.cssText = `
                    display: block !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                    background: white !important;
                    border-radius: 16px !important;
                    padding: 20px !important;
                    width: 90% !important;
                    max-width: 500px !important;
                    max-height: auto !important;
                    overflow-y: auto !important;
                `;
            }

            // 尝试加载设置
            setTimeout(() => {
                if (typeof loadSettings === 'function') loadSettings();
            }, 100);

            console.log('[Angelcore] 降级方案：设置已打开');
        }
    }
    return;
}


                // 其他按钮：触发原始元素
                const originalBtn = document.getElementById(triggerId);
                if (originalBtn) {
                    originalBtn.click();
                }
            });

            boundCount++;
        });

        bindingInProgress = false;
        if (boundCount > 0) {
            console.log('[Angelcore] 新绑定', boundCount, '个图标');
        }
    }

    // ========== 图片上传区域绑定（修复版）==========
    function bindUploadAreas() {
        const uploadableAreas = [
            { el: '#angelCoverAvatar', key: 'angel-avatar' },
            { el: '#angelMainFigure', key: 'angel-main-figure' },
            { el: '#angelPolaroid1 .polaroid-photo', key: 'angel-polaroid-1' },
            { el: '#angelPolaroid2 .polaroid-photo', key: 'angel-polaroid-2' },
            { el: '#angelTopCircle .angel-circle-img', key: 'angel-top-circle' },
            { el: '#angelVerticalWidget .angel-vertical-img', key: 'angel-vertical' },
            { el: '#angelPola1 .angel-polaroid-img', key: 'angel-pola-1' },
            { el: '#angelPola2 .angel-polaroid-img', key: 'angel-pola-2' },
            { el: '#angelPola3 .angel-polaroid-img', key: 'angel-pola-3' },
        ];

        let boundCount = 0;

        uploadableAreas.forEach(item => {
            const el = document.querySelector(item.el);
            if (!el) return;

            // 恢复已保存的图片
            const saved = localStorage.getItem(item.key);
            if (saved) {
                el.style.backgroundImage = `url(${saved})`;
                el.style.backgroundSize = 'cover';
                el.style.backgroundPosition = 'center';
                const placeholder = el.querySelector('.angel-placeholder-icon');
                if (placeholder) placeholder.style.display = 'none';
            }

            // ★★★ 检查是否已绑定 ★★★
            if (el.dataset.uploadBound === 'true') return;
            el.dataset.uploadBound = 'true';

            el.addEventListener('click', function(e) {
                e.stopPropagation();
                e.stopImmediatePropagation();
                createUploadInput(el, item.key);
            });

            boundCount++;
        });

        if (boundCount > 0) {
            console.log('[Angelcore] 新绑定', boundCount, '个上传区域');
        }
    }

    function createUploadInput(targetEl, storageKey) {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.style.display = 'none';

        input.addEventListener('change', function() {
            const file = this.files[0];
            if (!file) return;

            const maxSize = 500 * 1024;

            if (file.size > maxSize) {
                compressImage(file, function(compressedDataUrl) {
                    applyImage(targetEl, storageKey, compressedDataUrl);
                });
            } else {
                const reader = new FileReader();
                reader.onload = function(e) {
                    applyImage(targetEl, storageKey, e.target.result);
                };
                reader.readAsDataURL(file);
            }
        });

        document.body.appendChild(input);
        input.click();
        setTimeout(() => input.remove(), 1000);
    }

    function applyImage(targetEl, storageKey, dataUrl) {
        targetEl.style.backgroundImage = `url(${dataUrl})`;
        targetEl.style.backgroundSize = 'cover';
        targetEl.style.backgroundPosition = 'center';

        const placeholder = targetEl.querySelector('.angel-placeholder-icon');
        if (placeholder) placeholder.style.display = 'none';

        try {
            localStorage.setItem(storageKey, dataUrl);
            console.log('[Angelcore] 图片已保存:', storageKey);
        } catch (err) {
            console.warn('[Angelcore] 存储空间不足图片未保存');
        }
    }
    // ========== 主题属性同步（解决Dock不生效）==========
    function ensureThemeSync() {
        var theme = document.documentElement.dataset.theme;
        if (!theme) {
            theme = document.body.dataset.theme;
        }
        if (!theme) {
            var pc = document.querySelector('.phone-container');
            if (pc && pc.dataset.theme) theme = pc.dataset.theme;
        }
        if (theme) {
            document.documentElement.dataset.theme = theme;
            document.body.dataset.theme = theme;
            var pc = document.querySelector('.phone-container');
            if (pc) pc.dataset.theme = theme;
            console.log('[Angelcore] 主题已同步到所有容器:', theme);
        }

        // ★★★ 新增：强制同步 Dock 栏样式 ★★★
        applyDockTheme(theme);
    }

    // ★★★ 新增函数：主动给 Dock 栏添加/移除 class ★★★
    // ★★★ 缓存标记防止重复写入内联样式 ★★★
    var _lastAppliedDockTheme = null;

    var _lastAppliedDockTheme = null;

    function applyDockTheme(theme) {
        if (_lastAppliedDockTheme === theme) return;
        _lastAppliedDockTheme = theme;

        var dock = document.querySelector('.dock-bar');
        if (!dock) return;

        // 清除所有主题专属 class
        dock.classList.remove('angel-dock', 'angel-dock-active', 'tenshi-dock');

        if (theme === 'angelcore') {
            dock.classList.add('angel-dock', 'angel-dock-active');
        } else if (theme === 'tenshi') {
            dock.classList.add('tenshi-dock');
        }

        // 清除之前主题写入的内联样式
        dock.removeAttribute('style');
        dock.querySelectorAll('.app-icon').forEach(function(icon) {
            var inner = icon.querySelector('.app-icon-inner');
            if (inner) inner.removeAttribute('style');
            var img = icon.querySelector('.app-icon-inner img');
            if (img) img.removeAttribute('style');
            var span = icon.querySelector('span');
            if (span) span.removeAttribute('style');
        });
    }




    // ========== 图标长按更换功能 ==========
    var longPressedIcon = false;

    function bindIconChange() {
        var allIcons = document.querySelectorAll('.default-layout .app-icon, .dock-bar .app-icon');

        allIcons.forEach(function(icon, index) {
            if (icon.dataset.iconChangeBound === 'true') return;
            if (icon.closest('#skAppTriggers')) return;
            icon.dataset.iconChangeBound = 'true';

            var key = getIconKey(icon, index);
            if (!key) return;

            var pressTimer = null;
            var isPressing = false;

            // --- 触屏长按 ---
            icon.addEventListener('touchstart', function(e) {
                isPressing = true;
                longPressedIcon = false;
                icon.classList.add('icon-long-pressing');
                pressTimer = setTimeout(function() {
                    if (isPressing) {
                        longPressedIcon = true;
                        icon.classList.remove('icon-long-pressing');
                        triggerIconChange(icon, key);
                    }
                }, 800);
            }, { passive: true });

            icon.addEventListener('touchend', function(e) {
                isPressing = false;
                icon.classList.remove('icon-long-pressing');
                clearTimeout(pressTimer);
                if (longPressedIcon) {
                    e.preventDefault();
                    longPressedIcon = false;
                }
            });

            icon.addEventListener('touchmove', function() {
                isPressing = false;
                icon.classList.remove('icon-long-pressing');
                clearTimeout(pressTimer);
            });

            // --- 鼠标长按 ---
            icon.addEventListener('mousedown', function(e) {
                if (e.button !== 0) return;
                isPressing = true;
                longPressedIcon = false;
                icon.classList.add('icon-long-pressing');
                pressTimer = setTimeout(function() {
                    if (isPressing) {
                        longPressedIcon = true;
                        icon.classList.remove('icon-long-pressing');
                        triggerIconChange(icon, key);
                    }
                }, 800);
            });

            icon.addEventListener('mouseup', function() {
                isPressing = false;
                icon.classList.remove('icon-long-pressing');
                clearTimeout(pressTimer);
            });

            icon.addEventListener('mouseleave', function() {
                isPressing = false;
                icon.classList.remove('icon-long-pressing');
                clearTimeout(pressTimer);
            });

            // --- 右键也可触发 ---
            icon.addEventListener('contextmenu', function(e) {
                e.preventDefault();
                triggerIconChange(icon, key);
            });

            // --- 拦截长按后的click ---
            icon.addEventListener('click', function(e) {
                if (longPressedIcon) {
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    longPressedIcon = false;
                    return false;
                }
            }, true);
        });

        console.log('[Angelcore] 图标长按更换已绑定');
    }

    function getIconKey(icon, fallbackIndex) {
        if (icon.id) return 'app-icon-' + icon.id;
        var parent = icon.closest('.dock-bar');
        if (parent) {
            var siblings = parent.querySelectorAll('.app-icon');
            for (var i = 0; i < siblings.length; i++) {
                if (siblings[i] === icon) return 'app-icon-dock-' + i;
            }
        }
        if (icon.dataset.app) return 'app-icon-app-' + icon.dataset.app;
        return 'app-icon-idx-' + fallbackIndex;
    }

    function triggerIconChange(iconEl, storageKey) {
        var input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.style.display = 'none';

        input.addEventListener('change', function() {
            var file = this.files[0];
            if (!file) return;

            var reader = new FileReader();
            reader.onload = function(e) {
                var img = new Image();
                img.onload = function() {
                    var canvas = document.createElement('canvas');
                    var maxDim = 200;
                    var w = img.width;
                    var h = img.height;
                    if (w > maxDim || h > maxDim) {
                        if (w > h) { h = (h * maxDim) / w; w = maxDim; }
                        else { w = (w * maxDim) / h; h = maxDim; }
                    }
                    canvas.width = w;
                    canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    var dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                    applyIconImage(iconEl, storageKey, dataUrl);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });

        document.body.appendChild(input);
        input.click();
        setTimeout(function() { input.remove(); }, 5000);
    }

    function applyIconImage(iconEl, storageKey, dataUrl) {
        var imgEl = iconEl.querySelector('.app-icon-inner img');
        if (imgEl) {
            imgEl.src = dataUrl;
        } else {
            var inner = iconEl.querySelector('.app-icon-inner');
            if (inner) {
                inner.style.backgroundImage = 'url(' + dataUrl + ')';
                inner.style.backgroundSize = 'cover';
                inner.style.backgroundPosition = 'center';
            }
        }

        try {
            localStorage.setItem(storageKey, dataUrl);
            console.log('[Angelcore] 图标已保存:', storageKey);
        } catch (e) {
            console.warn('[Angelcore] 存储空间不足图标未保存');
        }

        syncIconAcrossLayouts(iconEl, dataUrl);
    }

    function syncIconAcrossLayouts(changedIcon, dataUrl) {
        var appName = changedIcon.dataset.app;
        var iconId = changedIcon.id;

        if (appName) {
            var sameAppIcons = document.querySelectorAll('.app-icon[data-app="' + appName + '"]');
            sameAppIcons.forEach(function(icon) {
                if (icon === changedIcon) return;
                if (icon.closest('#skAppTriggers')) return;
                var img = icon.querySelector('.app-icon-inner img');
                if (img) img.src = dataUrl;
            });
        }

        var triggerId = iconId || null;
        if (triggerId) {
            var angelIcons = document.querySelectorAll('.angel-app-icon[data-trigger="' + triggerId + '"]');
            angelIcons.forEach(function(ai) {
                var minimal = ai.querySelector('.angel-icon-minimal');
                if (minimal) {
                    minimal.style.backgroundImage = 'url(' + dataUrl + ')';
                    minimal.style.backgroundSize = 'cover';
                    minimal.style.backgroundPosition = 'center';
                    minimal.style.borderRadius = '12px';
                    var faIcon = minimal.querySelector('i');
                    if (faIcon) faIcon.style.display = 'none';
                }
            });
        }
    }

    function restoreAllIcons() {
        var allIcons = document.querySelectorAll('.default-layout .app-icon, .dock-bar .app-icon');
        allIcons.forEach(function(icon, index) {
            if (icon.closest('#skAppTriggers')) return;
            var key = getIconKey(icon, index);
            if (!key) return;

            var saved = localStorage.getItem(key);
            if (saved) {
                var img = icon.querySelector('.app-icon-inner img');
                if (img) {
                    img.src = saved;
                }
                syncIconAcrossLayouts(icon, saved);
            }
        });
        console.log('[Angelcore] 已恢复保存的图标');
    }

    function compressImage(file, callback) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                const maxDim = 400;
                let width = img.width;
                let height = img.height;

                if (width > height && width > maxDim) {
                    height = (height * maxDim) / width;
                    width = maxDim;
                } else if (height > maxDim) {
                    width = (width * maxDim) / height;
                    height = maxDim;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                callback(canvas.toDataURL('image/jpeg', 0.7));
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    // ========== 监听主题切换（修复版）==========
    let lastTheme = null;

    function watchThemeChange() {
        window.ThemeEventBus.subscribe(function(newTheme) {
            if (newTheme === lastTheme) return;
            lastTheme = newTheme;

            console.log('[Angelcore] 收到主题广播:', newTheme);

            currentPage = 0;
            if (slider) {
                slider.classList.remove('page-1');
                slider.style.transform = '';
            }
            if (dots) {
                dots.forEach(function(dot, i) { dot.classList.toggle('active', i === 0); });
            }
            updateArrows();
            applyDockTheme(newTheme);

            if (newTheme === 'angelcore') {
                setTimeout(function() {
                    bindAngelIcons();
                    bindUploadAreas();
                    bindIconChange();
                    restoreAllIcons();
                }, 300);
            } else {
                setTimeout(function() {
                    bindIconChange();
                    restoreAllIcons();
                }, 200);
            }
        });
    }




    // ========== 启动 ==========
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            init();
            watchThemeChange();
        });
    } else {
        init();
        watchThemeChange();
    }

    window.AngelcoreTheme = {
        goToPage: goToPage,
        refresh: function() {
            ensureThemeSync();
            bindAngelIcons();
            bindUploadAreas();
            bindIconChange();
            restoreAllIcons();
        },
        resetIcon: function(iconId) {
            var key = 'app-icon-' + iconId;
            localStorage.removeItem(key);
            var icon = document.getElementById(iconId);
            if (icon) {
                var img = icon.querySelector('.app-icon-inner img');
                if (img) location.reload();
            }
        },
        resetAllIcons: function() {
            var keys = [];
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && k.startsWith('app-icon-')) keys.push(k);
            }
            keys.forEach(function(k) { localStorage.removeItem(k); });
            location.reload();
        }
    };

})();

