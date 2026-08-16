// ==========================================
// ✚ 水色天堂 / 天使界隈 主题交互逻辑
// js/theme-tenshi.js
// ==========================================
(function() {
    'use strict';

    var slider = null;
    var dots = null;
    var prevBtn = null;
    var nextBtn = null;
    var currentPage = 0;
    var totalPages = 2;
    var startX = 0, startY = 0, isDragging = false, startTranslate = 0, hasMoved = false;
    var isInitialized = false;

    // ========== 初始化 ==========
    function init() {
        if (isInitialized) return;

        slider = document.getElementById('tenshiSlider');
        dots = document.querySelectorAll('.tenshi-dot');
        prevBtn = document.getElementById('tenshiPrevPage');
        nextBtn = document.getElementById('tenshiNextPage');

        if (!slider) { setTimeout(init, 500); return; }

        slider.addEventListener('touchstart', onTouchStart, { passive: true });
        slider.addEventListener('touchmove', onTouchMove, { passive: false });
        slider.addEventListener('touchend', onTouchEnd);
        slider.addEventListener('mousedown', onMouseDown);

        dots.forEach(function(dot) {
            dot.addEventListener('click', function() { goToPage(parseInt(this.dataset.page)); });
        });
        if (prevBtn) prevBtn.addEventListener('click', function() { goToPage(currentPage - 1); });
        if (nextBtn) nextBtn.addEventListener('click', function() { goToPage(currentPage + 1); });

        document.addEventListener('keydown', function(e) {
            if (!isTenshiTheme()) return;
            if (e.key === 'ArrowLeft') goToPage(currentPage - 1);
            if (e.key === 'ArrowRight') goToPage(currentPage + 1);
        });

        updateArrows();
        ensureThemeSync();
        bindTenshiIcons();
        bindUploadAreas();
        patchShowPage();
        updateDatetime();
        if (isTenshiTheme()) {
            window.UnifiedTimer.register('tenshiDatetime', updateDatetime, 60000);
        }



        isInitialized = true;
        console.log('✅ [Tenshi] 水色天堂主题已初始化');
    }

    // ========== 日期时间同步 ==========
    function updateDatetime() {
        var now = new Date();
        var dateEl = document.getElementById('tenshiDate');
        var clockEl = document.getElementById('tenshiClock');
        if (dateEl) {
            var y = now.getFullYear();
            var m = String(now.getMonth() + 1).padStart(2, '0');
            var d = String(now.getDate()).padStart(2, '0');
            dateEl.textContent = y + '/' + m + '/' + d;
        }
        if (clockEl) {
            clockEl.textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        }
    }

    // ========== 触摸事件 ==========
    function onTouchStart(e) {
        if (!isTenshiTheme()) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isDragging = true; hasMoved = false;
        startTranslate = currentPage * -50;
        slider.style.transition = 'none';
    }
    function onTouchMove(e) {
        if (!isDragging || !isTenshiTheme()) return;
        var dx = e.touches[0].clientX - startX;
        var dy = e.touches[0].clientY - startY;
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
            hasMoved = true;
            e.preventDefault();
            var pct = (dx / slider.offsetWidth) * 100;
            var t = Math.max(-50, Math.min(0, startTranslate + pct));
            slider.style.transform = 'translateX(' + t + '%)';
        }
    }
    function onTouchEnd(e) {
        if (!isDragging || !isTenshiTheme()) return;
        isDragging = false;
        slider.style.transition = '';
        if (!hasMoved) return;
        var diff = e.changedTouches[0].clientX - startX;
        var threshold = slider.offsetWidth * 0.15;
        if (diff > threshold && currentPage > 0) goToPage(currentPage - 1);
        else if (diff < -threshold && currentPage < totalPages - 1) goToPage(currentPage + 1);
        else goToPage(currentPage);
    }

    // ========== 鼠标事件 ==========
    function onMouseDown(e) {
        if (!isTenshiTheme()) return;
        if (e.target.closest('.tenshi-app-icon, .tenshi-uploadable, button, input')) return;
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
        var dx = e.clientX - startX;
        if (Math.abs(dx) > 5) hasMoved = true;
        var pct = (dx / slider.offsetWidth) * 100;
        var t = Math.max(-50, Math.min(0, startTranslate + pct));
        slider.style.transform = 'translateX(' + t + '%)';
    }
    function onMouseUp(e) {
        if (!isDragging) return;
        isDragging = false;
        slider.style.transition = '';
        slider.style.cursor = '';
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        if (!hasMoved) return;
        var diff = e.clientX - startX;
        var threshold = slider.offsetWidth * 0.15;
        if (diff > threshold && currentPage > 0) goToPage(currentPage - 1);
        else if (diff < -threshold && currentPage < totalPages - 1) goToPage(currentPage + 1);
        else goToPage(currentPage);
    }

    // ========== 翻页 ==========
    function goToPage(page) {
        if (page < 0 || page >= totalPages) return;
        currentPage = page;
        slider.classList.remove('page-1');
        if (page === 1) slider.classList.add('page-1');
        slider.style.transform = '';
        dots.forEach(function(d, i) { d.classList.toggle('active', i === page); });
        updateArrows();
    }
    function updateArrows() {
        if (prevBtn) prevBtn.classList.toggle('disabled', currentPage === 0);
        if (nextBtn) nextBtn.classList.toggle('disabled', currentPage === totalPages - 1);
    }
    function isTenshiTheme() {
        return document.documentElement.dataset.theme === 'tenshi';
    }

    // ========== 图标绑定 ==========
    function bindTenshiIcons() {
        document.querySelectorAll('.tenshi-app-icon').forEach(function(icon) {
            if (icon.dataset.tenshiBound === 'true') return;
            icon.dataset.tenshiBound = 'true';
            var triggerId = icon.dataset.trigger;
            if (!triggerId) return;

            icon.addEventListener('click', function(e) {
                e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
                if (triggerId === 'settingsApp') {
                    if (typeof window.openSettingsModal === 'function') window.openSettingsModal();
                    return;
                }
                var btn = document.getElementById(triggerId);
                if (btn) btn.click();
            });
        });
    }

    // ========== 上传区域 ==========
    function bindUploadAreas() {
        var areas = [
            { el: '#tenshiPanel1', key: 'tenshi-panel-1' },
            { el: '#tenshiPanel2', key: 'tenshi-panel-2' },
            { el: '#tenshiPanel3', key: 'tenshi-panel-3' },
            { el: '#tenshiCameraScreen', key: 'tenshi-camera' },
            { el: '#tenshiHeart', key: 'tenshi-heart' },
            { el: '#tenshiVerticalImg', key: 'tenshi-vertical' }
        ];
        areas.forEach(function(item) {
            var el = document.querySelector(item.el);
            if (!el) return;
            var saved = localStorage.getItem(item.key);
            if (saved) {
                el.style.backgroundImage = 'url(' + saved + ')';
                el.style.backgroundSize = 'cover';
                el.style.backgroundPosition = 'center';
                var ph = el.querySelector('.tenshi-panel-placeholder, .tenshi-heart-shape, .tenshi-vt-placeholder');
                if (ph) ph.style.display = 'none';
            }
            if (el.dataset.uploadBound === 'true') return;
            el.dataset.uploadBound = 'true';
            el.addEventListener('click', function(e) {
                e.stopPropagation();
                var input = document.createElement('input');
                input.type = 'file'; input.accept = 'image/*'; input.style.display = 'none';
                input.addEventListener('change', function() {
                    var file = this.files[0];
                    if (!file) return;
                    var reader = new FileReader();
                    reader.onload = function(ev) {
                        var img = new Image();
                        img.onload = function() {
                            var canvas = document.createElement('canvas');
                            var max = 400, w = img.width, h = img.height;
                            if (w > h && w > max) { h = (h * max) / w; w = max; }
                            else if (h > max) { w = (w * max) / h; h = max; }
                            canvas.width = w; canvas.height = h;
                            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                            var dataUrl = canvas.toDataURL('image/jpeg', 0.7);
                            el.style.backgroundImage = 'url(' + dataUrl + ')';
                            el.style.backgroundSize = 'cover';
                            el.style.backgroundPosition = 'center';
                            var ph2 = el.querySelector('.tenshi-panel-placeholder, .tenshi-heart-shape, .tenshi-vt-placeholder');
                            if (ph2) ph2.style.display = 'none';
                            try { localStorage.setItem(item.key, dataUrl); } catch (err) { }
                        };
                        img.src = ev.target.result;
                    };
                    reader.readAsDataURL(file);
                });
                document.body.appendChild(input);
                input.click();
                setTimeout(function() { input.remove(); }, 5000);
            });
        });
    }

    // ========== 主题同步 ==========
    function ensureThemeSync() {
        var theme = document.documentElement.dataset.theme || document.body.dataset.theme || '';
        if (theme) {
            document.documentElement.dataset.theme = theme;
            document.body.dataset.theme = theme;
            var pc = document.querySelector('.phone-container');
            if (pc) pc.dataset.theme = theme;
        }
        applyDockTheme(theme);
    }

    var _lastTenshiDockTheme = null;

    function applyDockTheme(theme) {
        if (_lastTenshiDockTheme === theme) return;
        _lastTenshiDockTheme = theme;

        var dock = document.querySelector('.dock-bar');
        if (!dock) return;

        dock.classList.remove('angel-dock', 'angel-dock-active', 'tenshi-dock');

        if (theme === 'tenshi') {
            dock.classList.add('tenshi-dock');
        } else if (theme === 'angelcore') {
            dock.classList.add('angel-dock', 'angel-dock-active');
        }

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


    // ========== 补丁 showPage ==========
    function patchShowPage() {
        var orig = window.showPage;
        if (!orig || window._tenshiPatched) return;
        window._tenshiPatched = true;
        window.showPage = function(id) {
            orig(id);
            ['.tenshi-nav-arrows', '.tenshi-page-dots'].forEach(function(sel) {
                var el = document.querySelector(sel);
                if (el) el.style.visibility = (id === 'homeScreen') ? 'visible' : 'hidden';
            });
        };
    }

    // ========== 监听主题切换 ==========
    var lastTheme = null;
    function watchThemeChange() {
        window.ThemeEventBus.subscribe(function(newTheme) {
            if (newTheme === lastTheme) return;
            lastTheme = newTheme;

            currentPage = 0;
            if (slider) { slider.classList.remove('page-1'); slider.style.transform = ''; }
            if (dots) dots.forEach(function(d, i) { d.classList.toggle('active', i === 0); });
            updateArrows();
            applyDockTheme(newTheme);

            if (newTheme === 'tenshi') {
                window.UnifiedTimer.register('tenshiDatetime', updateDatetime, 60000);
                setTimeout(function() {
                    bindTenshiIcons();
                    bindUploadAreas();
                    updateDatetime();
                }, 200);
            } else {
                window.UnifiedTimer.unregister('tenshiDatetime');
            }
        });
    }



    // ========== 启动 ==========
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() { init(); watchThemeChange(); });
    } else {
        init(); watchThemeChange();
    }

    window.TenshiTheme = {
        goToPage: goToPage,
        refresh: function() { ensureThemeSync(); bindTenshiIcons(); bindUploadAreas(); }
    };
})();
