// ==========================================
// 🛡️ ThermalGuard 全局热控引擎（独立模块一键防发热）
// ==========================================
window.ThermalGuard = (function() {
    'use strict';

    let _enabled = false;
    let _cpuScore = 0;
    let _frameTimestamps = [];
    let _longTaskCount = 0;
    let _throttleLevel = 0; // 0=正常 1=轻度 2=中度 3=重度
    let _monitorRAF = null;
    let _monitorInterval = null;
    let _originalSetInterval = null;
    let _originalSetTimeout = null;
    let _originalRAF = null;
    let _originalAddEventListener = null;
    let _activeTimers = new Map();
    let _timerIdCounter = 900000;
    let _eventThrottleMap = new Map();
    let _frozenCompletely = false;
    let _pendingMicrotasks = [];
    let _batchRAF = null;
    let _domWriteQueue = [];
    let _domReadQueue = [];
    let _apiCallTimestamps = [];
    let _maxApiPerMinute = 8;
    let _gcInterval = null;
    let _lastGC = 0;
    let _observer = null;
    let _resizeThrottleTimer = null;
    let _scrollThrottleTimer = null;
    let _inputThrottleTimers = new Map();
    let _freezeOnHiddenBound = false;
    let _perfEntryObserver = null;
    let _statsElement = null;
    let _statsVisible = false;
    let _heatScore = 0;
    let _heatHistory = [];
    let _coolingActive = false;

    // ===== 热量评分系统 =====
    function calculateHeatScore() {
        let score = 0;

        // 1. 帧率下降 = 热
        if (_frameTimestamps.length >= 2) {
            const recent = _frameTimestamps.slice(-30);
            if (recent.length >= 2) {
                const duration = recent[recent.length - 1] - recent[0];
                const fps = (recent.length - 1) / (duration / 1000);
                if (fps < 50) score += 15;
                if (fps < 35) score += 25;
                if (fps < 20) score += 35;
            }
        }

        // 2. 长任务数量
        score += Math.min(_longTaskCount * 10, 40);

        // 3. 活跃定时器数量
        const timerCount = _activeTimers.size;
        if (timerCount > 10) score += 10;
        if (timerCount > 25) score += 15;
        if (timerCount > 50) score += 20;

        // 4. API 调用频率
        const now = Date.now();
        const recentApi = _apiCallTimestamps.filter(t => now - t < 60000);
        if (recentApi.length > 3) score += 10;
        if (recentApi.length > 6) score += 15;

        // 5. DOM 写入队列积压
        if (_domWriteQueue.length > 5) score += 10;
        if (_domWriteQueue.length > 15) score += 15;

        // 6. 内存压力（如果可用）
        if (performance.memory) {
            const usage = performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit;
            if (usage > 0.7) score += 15;
            if (usage > 0.85) score += 25;
        }

        _heatScore = Math.min(score, 100);
        _heatHistory.push({ time: now, score: _heatScore });
        if (_heatHistory.length > 120) _heatHistory.splice(0, _heatHistory.length - 120);

        // 根据热量评分确定节流等级
        if (_heatScore >= 75) _throttleLevel = 3;
        else if (_heatScore >= 50) _throttleLevel = 2;
        else if (_heatScore >= 25) _throttleLevel = 1;
        else _throttleLevel = 0;

        return _heatScore;
    }

    // ===== FPS 监控 =====
    function startFPSMonitor() {
        function tick(ts) {
            if (!_enabled) return;
            _frameTimestamps.push(ts);
            // 只保留最近 2 秒的帧数据
            const cutoff = ts - 2000;
            while (_frameTimestamps.length > 0 && _frameTimestamps[0] < cutoff) {
                _frameTimestamps.shift();
            }
            _monitorRAF = requestAnimationFrame(tick);
        }
        _monitorRAF = requestAnimationFrame(tick);
    }

    function stopFPSMonitor() {
        if (_monitorRAF) {
            cancelAnimationFrame(_monitorRAF);
            _monitorRAF = null;
        }
    }

    // ===== 长任务监控 =====
    function startLongTaskObserver() {
        if (!window.PerformanceObserver) return;
        try {
            _perfEntryObserver = new PerformanceObserver(list => {
                _longTaskCount += list.getEntries().length;
            });
            _perfEntryObserver.observe({ type: 'longtask', buffered: false });
        } catch (e) {
            // 不支持 longtask 类型忽略
        }
    }

    function stopLongTaskObserver() {
        if (_perfEntryObserver) {
            _perfEntryObserver.disconnect();
            _perfEntryObserver = null;
        }
    }

    // ===== 定时器拦截与自动降频 =====
    function installTimerInterceptors() {
        if (_originalSetInterval) return; // 已安装

        _originalSetInterval = window.setInterval.bind(window);
        _originalSetTimeout = window.setTimeout.bind(window);

        window.setInterval = function(fn, delay, ...args) {
            if (!_enabled) return _originalSetInterval(fn, delay, ...args);

            const adjustedDelay = applyThrottleToDelay(delay);
            const wrappedFn = function() {
                if (_frozenCompletely) return;
                if (document.visibilityState === 'hidden' && adjustedDelay < 30000) return;
                try { fn.apply(this, args); } catch(e) { console.error('[ThermalGuard] timer error:', e); }
            };

            const id = _originalSetInterval(wrappedFn, adjustedDelay);
            _activeTimers.set(id, { type: 'interval', originalDelay: delay, adjustedDelay, fn });
            return id;
        };

        window.setTimeout = function(fn, delay, ...args) {
            if (!_enabled) return _originalSetTimeout(fn, delay, ...args);

            const adjustedDelay = applyThrottleToDelay(delay);
            const wrappedFn = function() {
                _activeTimers.delete(this._tgId);
                if (_frozenCompletely) return;
                try { fn.apply(this, args); } catch(e) { console.error('[ThermalGuard] timeout error:', e); }
            };

            const id = _originalSetTimeout(wrappedFn, adjustedDelay);
            _activeTimers.set(id, { type: 'timeout', originalDelay: delay, adjustedDelay });
            wrappedFn._tgId = id;
            return id;
        };
    }

    function uninstallTimerInterceptors() {
        if (_originalSetInterval) {
            window.setInterval = _originalSetInterval;
            _originalSetInterval = null;
        }
        if (_originalSetTimeout) {
            window.setTimeout = _originalSetTimeout;
            _originalSetTimeout = null;
        }
    }

    function applyThrottleToDelay(delay) {
        if (!_enabled || _throttleLevel === 0) return delay;
        const multipliers = [1, 1.5, 2.5, 4];
        const m = multipliers[_throttleLevel] || 1;
        // 短延迟（<100ms 的动画类）不降频避免卡顿
        if (delay < 100) return delay;
        return Math.round(delay * m);
    }

    // ===== 高频事件全局节流 =====
    function installEventThrottlers() {
        // resize 节流
        window.addEventListener('resize', throttledResize, true);
        // scroll 节流
        window.addEventListener('scroll', throttledScroll, true);
        // input/change 节流
        document.addEventListener('input', throttledInput, true);
    }

    function uninstallEventThrottlers() {
        window.removeEventListener('resize', throttledResize, true);
        window.removeEventListener('scroll', throttledScroll, true);
        document.removeEventListener('input', throttledInput, true);
    }

    function throttledResize(e) {
        if (!_enabled) return;
        if (_throttleLevel < 2) return;
        if (_resizeThrottleTimer) {
            e.stopImmediatePropagation();
            return;
        }
        _resizeThrottleTimer = (_originalSetTimeout || setTimeout)(() => {
            _resizeThrottleTimer = null;
        }, _throttleLevel >= 3 ? 3000 : 1500);
    }

    function throttledScroll(e) {
        if (!_enabled) return;
        if (_throttleLevel < 1) return;
        if (_scrollThrottleTimer) return;
        _scrollThrottleTimer = (_originalSetTimeout || setTimeout)(() => {
            _scrollThrottleTimer = null;
        }, _throttleLevel >= 3 ? 500 : 200);
    }

    function throttledInput(e) {
        if (!_enabled) return;
        if (_throttleLevel < 2) return;
        const target = e.target;
        if (!target) return;
        // 只节流滑块（range）频率极高的 input 事件
        if (target.type !== 'range') return;
        const key = target.id || target.name || 'anon';
        if (_inputThrottleTimers.has(key)) {
            e.stopImmediatePropagation();
            return;
        }
        _inputThrottleTimers.set(key, (_originalSetTimeout || setTimeout)(() => {
            _inputThrottleTimers.delete(key);
        }, 80));
    }

    // ===== DOM 批处理引擎 =====
    function scheduleDOM(readFn, writeFn) {
        if (!_enabled) {
            if (readFn) readFn();
            if (writeFn) writeFn();
            return;
        }
        if (readFn) _domReadQueue.push(readFn);
        if (writeFn) _domWriteQueue.push(writeFn);
        if (!_batchRAF) {
            _batchRAF = requestAnimationFrame(flushDOM);
        }
    }

    function flushDOM() {
        _batchRAF = null;
        // 先执行所有读操作
        const reads = _domReadQueue.splice(0);
        reads.forEach(fn => { try { fn(); } catch(e) {} });
        // 再执行所有写操作
        const writes = _domWriteQueue.splice(0);
        writes.forEach(fn => { try { fn(); } catch(e) {} });
    }

    // ===== API 调用限速 =====
    function canCallAPI() {
        if (!_enabled) return true;
        const now = Date.now();
        _apiCallTimestamps = _apiCallTimestamps.filter(t => now - t < 60000);
        const limit = _throttleLevel >= 3 ? 3 : _throttleLevel >= 2 ? 5 : _maxApiPerMinute;
        if (_apiCallTimestamps.length >= limit) {
            console.warn('[ThermalGuard] API 调用限速中当前每分钟已调用:', _apiCallTimestamps.length);
            return false;
        }
        return true;
    }

    function recordAPICall() {
        _apiCallTimestamps.push(Date.now());
    }

    // ===== 页面可见性冻结 =====
    function onVisibilityChange() {
        if (!_enabled) return;
        if (document.visibilityState === 'hidden') {
            _frozenCompletely = true;
            // 暂停 FPS 监控节省 rAF 开销
            stopFPSMonitor();
            console.log('[ThermalGuard] 🧊 页面不可见 → 完全冻结');
        } else {
            _frozenCompletely = false;
            startFPSMonitor();
            // 恢复后重置长任务计数避免恢复瞬间误判高热
            _longTaskCount = 0;
            console.log('[ThermalGuard] ☀️ 页面恢复 → 解冻');
        }
    }

    // ===== 内存垃圾回收建议 =====
    function startGCHints() {
        _gcInterval = (_originalSetInterval || setInterval)(() => {
            if (!_enabled) return;
            const now = Date.now();
            if (now - _lastGC < 30000) return;
            _lastGC = now;

            // 清理帧时间戳
            if (_frameTimestamps.length > 120) {
                _frameTimestamps.splice(0, _frameTimestamps.length - 60);
            }

            // 清理 API 时间戳
            _apiCallTimestamps = _apiCallTimestamps.filter(t => now - t < 120000);

            // 清理热量历史
            if (_heatHistory.length > 60) {
                _heatHistory.splice(0, _heatHistory.length - 30);
            }

            // 清理已完成的定时器引用
            _activeTimers.forEach((val, key) => {
                if (val.type === 'timeout') {
                    _activeTimers.delete(key);
                }
            });

            // 重置长任务计数（滚动窗口）
            _longTaskCount = Math.max(0, _longTaskCount - 2);

        }, 30000);
    }

    function stopGCHints() {
        if (_gcInterval) {
            (_originalSetInterval ? clearInterval : window.clearInterval)(_gcInterval);
            _gcInterval = null;
        }
    }

    // ===== 主监控循环 =====
    function startMonitor() {
        _monitorInterval = (_originalSetInterval || setInterval)(() => {
            if (!_enabled || _frozenCompletely) return;

            const score = calculateHeatScore();

            // 主动降温策略
            if (score >= 70 && !_coolingActive) {
                _coolingActive = true;
                activeCooling();
            } else if (score < 30) {
                _coolingActive = false;
            }

            // 更新统计面板
            if (_statsVisible) updateStats();

        }, 5000);
    }

    function stopMonitor() {
        if (_monitorInterval) {
            clearInterval(_monitorInterval);
            _monitorInterval = null;
        }
    }

    // ===== 主动降温措施 =====
    function activeCooling() {
        if (!_enabled) return;
        console.warn('[ThermalGuard] 🔥 高温检测启动主动降温 Level:', _throttleLevel);

        // 1. 暂停所有非关键动画
        document.querySelectorAll('.page-enter, .page-exit, [class*="animate"], [class*="transition"]').forEach(el => {
            el.style.animationPlayState = 'paused';
            el.style.transitionDuration = '0s';
        });

        // 2. 减少 box-shadow / filter（GPU 杀手）
        if (_throttleLevel >= 3) {
            if (!document.getElementById('thermal-guard-emergency-css')) {
                const style = document.createElement('style');
                style.id = 'thermal-guard-emergency-css';
                style.textContent = `
                    .thermal-guard-active * {
                        box-shadow: none !important;
                        text-shadow: none !important;
                        filter: none !important;
                        backdrop-filter: none !important;
                        -webkit-backdrop-filter: none !important;
                    }
                    .thermal-guard-active *::before,
                    .thermal-guard-active *::after {
                        animation: none !important;
                    }
                `;
                document.head.appendChild(style);
            }
            document.body.classList.add('thermal-guard-active');
        }

        // 3. 降低 UnifiedTimer 频率
        if (window.UnifiedTimer && _throttleLevel >= 2) {
            const newTick = _throttleLevel >= 3 ? 180000 : 120000;
            if (window.UnifiedTimer.TICK_INTERVAL < newTick) {
                window.UnifiedTimer.stop();
                window.UnifiedTimer.TICK_INTERVAL = newTick;
                window.UnifiedTimer.start();
                console.log('[ThermalGuard] UnifiedTimer 降频至', newTick / 1000, '秒');
            }
        }

        // 4. 5秒后恢复动画（如果温度下降）
        (_originalSetTimeout || setTimeout)(() => {
            if (_heatScore < 50) {
                document.querySelectorAll('[style*="animation-play-state: paused"]').forEach(el => {
                    el.style.animationPlayState = '';
                    el.style.transitionDuration = '';
                });
                document.body.classList.remove('thermal-guard-active');
                const emergCss = document.getElementById('thermal-guard-emergency-css');
                if (emergCss) emergCss.remove();

                // 恢复 UnifiedTimer
                if (window.UnifiedTimer) {
                    window.UnifiedTimer.stop();
                    window.UnifiedTimer.TICK_INTERVAL = 60000;
                    window.UnifiedTimer.start();
                }
                _coolingActive = false;
            }
        }, 5000);
    }

    // ===== API 拦截 =====
    function installAPIInterceptor() {
        if (!window.API || !window.API.callAI) return;
        const originalCallAI = window.API.callAI.bind(window.API);
        window.API.callAI = async function(...args) {
            if (_enabled) {
                if (!canCallAPI()) {
                    console.warn('[ThermalGuard] API 调用被限速请等待冷却');
                    throw new Error('ThermalGuard: API 调用限速中请稍后再试');
                }
                recordAPICall();
            }
            return originalCallAI(...args);
        };
        window.API._tg_original_callAI = originalCallAI;
    }

    function uninstallAPIInterceptor() {
        if (window.API && window.API._tg_original_callAI) {
            window.API.callAI = window.API._tg_original_callAI;
            delete window.API._tg_original_callAI;
        }
    }

    // ===== 统计面板 =====
    function createStatsPanel() {
        if (_statsElement) return;
        _statsElement = document.createElement('div');
        _statsElement.id = 'thermal-guard-stats';
        _statsElement.style.cssText = `
            position: fixed;
            bottom: 80px;
            right: 10px;
            width: 180px;
            background: rgba(0,0,0,0.85);
            color: #0f0;
            font-family: 'Courier New', monospace;
            font-size: 11px;
            padding: 10px;
            border-radius: 10px;
            z-index: 999999;
            pointer-events: none;
            line-height: 1.6;
            backdrop-filter: blur(5px);
            border: 1px solid rgba(0,255,0,0.3);
            display: none;
        `;
        document.body.appendChild(_statsElement);
    }

    function updateStats() {
        if (!_statsElement) return;

        const fps = _frameTimestamps.length >= 2
            ? Math.round((_frameTimestamps.length - 1) / ((_frameTimestamps[_frameTimestamps.length - 1] - _frameTimestamps[0]) / 1000))
            : '--';

        const heatBar = '█'.repeat(Math.round(_heatScore / 10)) + '░'.repeat(10 - Math.round(_heatScore / 10));
        const heatColor = _heatScore >= 70 ? '#ff4444' : _heatScore >= 40 ? '#ffaa00' : '#00ff00';
        const levelNames = ['🟢 正常', '🟡 轻度', '🟠 中度', '🔴 重度'];

        _statsElement.innerHTML = `
            <div style="font-weight:bold;font-size:12px;margin-bottom:4px;">🛡️ ThermalGuard</div>
            <div>FPS: <span style="color:#0ff">${fps}</span></div>
            <div>热量: <span style="color:${heatColor}">${_heatScore}</span>/100</div>
            <div style="color:${heatColor}">${heatBar}</div>
            <div>节流: ${levelNames[_throttleLevel]}</div>
            <div>定时器: ${_activeTimers.size}</div>
            <div>长任务: ${_longTaskCount}</div>
            <div>冻结: ${_frozenCompletely ? '🧊 是' : '否'}</div>
            ${_coolingActive ? '<div style="color:#ff4444;font-weight:bold;">⚡ 主动降温中</div>' : ''}
        `;
    }

    function showStats() {
        createStatsPanel();
        _statsElement.style.display = 'block';
        _statsVisible = true;
    }

    function hideStats() {
        if (_statsElement) _statsElement.style.display = 'none';
        _statsVisible = false;
    }

    // ===== 公共 API =====
    return {
        get enabled() { return _enabled; },
        get heatScore() { return _heatScore; },
        get throttleLevel() { return _throttleLevel; },

        enable: function() {
            if (_enabled) return;
            _enabled = true;
            _frozenCompletely = false;
            _longTaskCount = 0;
            _heatScore = 0;
            _throttleLevel = 0;
            _coolingActive = false;
            _frameTimestamps = [];
            _apiCallTimestamps = [];

            installTimerInterceptors();
            installEventThrottlers();
            startFPSMonitor();
            startLongTaskObserver();
            startGCHints();
            startMonitor();

            // 延迟安装 API 拦截（等 window.API 就绪）
            (_originalSetTimeout || setTimeout)(() => {
                installAPIInterceptor();
            }, 2000);

            if (!_freezeOnHiddenBound) {
                document.addEventListener('visibilitychange', onVisibilityChange);
                _freezeOnHiddenBound = true;
            }

            localStorage.setItem('thermalGuardEnabled', 'true');
            console.log('%c[ThermalGuard] 🛡️ 热控引擎已启动', 'color:#0f0;font-weight:bold;font-size:14px;');
        },

        disable: function() {
            if (!_enabled) return;
            _enabled = false;
            _frozenCompletely = false;
            _coolingActive = false;

            stopFPSMonitor();
            stopLongTaskObserver();
            stopGCHints();
            stopMonitor();
            uninstallTimerInterceptors();
            uninstallEventThrottlers();
            uninstallAPIInterceptor();

            // 清理降温 CSS
            document.body.classList.remove('thermal-guard-active');
            const emergCss = document.getElementById('thermal-guard-emergency-css');
            if (emergCss) emergCss.remove();

            // 恢复 UnifiedTimer
            if (window.UnifiedTimer) {
                window.UnifiedTimer.stop();
                window.UnifiedTimer.TICK_INTERVAL = 60000;
                window.UnifiedTimer.start();
            }

            hideStats();
            localStorage.setItem('thermalGuardEnabled', 'false');
            console.log('%c[ThermalGuard] 🛡️ 热控引擎已关闭', 'color:#f00;font-weight:bold;font-size:14px;');
        },

        toggle: function() {
            if (_enabled) this.disable();
            else this.enable();
            return _enabled;
        },

        toggleStats: function() {
            if (_statsVisible) hideStats();
            else showStats();
            return _statsVisible;
        },

        // 供外部使用的 DOM 批处理
        scheduleDOM: scheduleDOM,

        // 供外部检查是否可以调 API
        canCallAPI: canCallAPI,
        recordAPICall: recordAPICall,

        // 获取当前状态快照
        getStatus: function() {
            return {
                enabled: _enabled,
                heatScore: _heatScore,
                throttleLevel: _throttleLevel,
                fps: _frameTimestamps.length >= 2
                    ? Math.round((_frameTimestamps.length - 1) / ((_frameTimestamps[_frameTimestamps.length - 1] - _frameTimestamps[0]) / 1000))
                    : 0,
                activeTimers: _activeTimers.size,
                longTasks: _longTaskCount,
                frozen: _frozenCompletely,
                cooling: _coolingActive
            };
        }
    };

})();

// ===== 自动恢复上次的开关状态 =====
if (localStorage.getItem('thermalGuardEnabled') === 'true') {
    window.ThermalGuard.enable();
}

// ==========================================
// 🔥 全局统一定时器（合并所有周期性任务减少 CPU 唤醒次数）
// ==========================================
window.UnifiedTimer = {
    _intervalId: null,
    _tickCount: 0,
    _tasks: new Map(), // key -> { fn, everyNTicks, lastRun }
    _running: false,
    TICK_INTERVAL: 60000, // 基础心跳：60秒

    register(key, fn, intervalMs) {
        const everyNTicks = Math.max(1, Math.round(intervalMs / this.TICK_INTERVAL));
        this._tasks.set(key, { fn, everyNTicks, lastRun: 0 });
    },

    unregister(key) {
        this._tasks.delete(key);
    },

    start() {
        if (this._running) return;
        this._running = true;
        this._intervalId = setInterval(() => this._tick(), this.TICK_INTERVAL);
        console.log('[UnifiedTimer] 已启动注册任务数:', this._tasks.size);
    },

    stop() {
        if (!this._running) return;
        this._running = false;
        if (this._intervalId) { clearInterval(this._intervalId); this._intervalId = null; }
        console.log('[UnifiedTimer] 已停止');
    },

    _tick() {
        if (document.visibilityState === 'hidden') return;
        this._tickCount++;
        this._tasks.forEach((task, key) => {
            if (this._tickCount - task.lastRun >= task.everyNTicks) {
                task.lastRun = this._tickCount;
                try { task.fn(); } catch (e) { console.error('[UnifiedTimer] 任务执行失败:', key, e); }
            }
        });
    },

    // 页面恢复可见时立即执行一轮
    forceTickOnce() {
        this._tasks.forEach((task, key) => {
            task.lastRun = this._tickCount; // 重置计数防止恢复后连续触发
            try { task.fn(); } catch (e) { console.error('[UnifiedTimer] forceTickOnce 失败:', key, e); }
        });
    }
};

// ==========================================
// 🔥 主题事件总线（替代链式 _onThemeChanged 覆盖）
// ==========================================
window.ThemeEventBus = {
    _listeners: [],

    subscribe(fn) {
        if (typeof fn === 'function' && !this._listeners.includes(fn)) {
            this._listeners.push(fn);
        }
    },

    unsubscribe(fn) {
        this._listeners = this._listeners.filter(f => f !== fn);
    },

    emit(newTheme) {
        this._listeners.forEach(fn => {
            try { fn(newTheme); } catch (e) { console.error('[ThemeEventBus] 监听器错误:', e); }
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const __systemPerf = {
        domCache: new Map(),
        selectorCache: new Map(),
        idleTaskHandles: new Map(),
        currentPageId: 'homeScreen',
        currentVisibleApp: null,
        pageSwitchTimer: null,
        settingsLoadedOnce: false,
        appListDirty: true,
        appOpenState: {},
        offlineTrackingBound: false,
        offlineCatchUpRan: false,
        activityFrequencyMinutes: null
    };

    function getCachedEl(id) {
        if (!id) return null;
        if (!__systemPerf.domCache.has(id)) {
            __systemPerf.domCache.set(id, document.getElementById(id));
        }
        return __systemPerf.domCache.get(id);
    }

    function queryCached(selector) {
        if (!selector) return null;
        if (!__systemPerf.selectorCache.has(selector)) {
            __systemPerf.selectorCache.set(selector, document.querySelector(selector));
        }
        return __systemPerf.selectorCache.get(selector);
    }

    function runIdleTask(key, fn, timeout = 250) {
        if (__systemPerf.idleTaskHandles.has(key)) return;
        const runner = () => {
            __systemPerf.idleTaskHandles.delete(key);
            try { fn(); } catch (err) { console.error('[system.js] idle task error:', err); }
        };
        const handle = window.requestIdleCallback
            ? window.requestIdleCallback(runner, { timeout })
            : setTimeout(runner, 32);
        __systemPerf.idleTaskHandles.set(key, handle);
    }

    function applySafeAreaInsets() {
        const root = document.documentElement;
        if (!root) return;

        const computedStyle = getComputedStyle(root);
        const envTop = parseFloat(computedStyle.getPropertyValue('--safe-area-top')) || 0;
        const envBottom = parseFloat(computedStyle.getPropertyValue('--safe-area-bottom')) || 0;
        const nativeTop = parseFloat(computedStyle.getPropertyValue('--native-safe-area-top')) || 0;
        const nativeBottom = parseFloat(computedStyle.getPropertyValue('--native-safe-area-bottom')) || 0;
        const nativeKeyboardInset = parseFloat(computedStyle.getPropertyValue('--app-keyboard-inset')) || 0;

        const ua = navigator.userAgent || '';
        const isAndroid = /Android/i.test(ua);
        const isIOS = /iPhone|iPad|iPod/i.test(ua);

        let topInset = Math.max(envTop, nativeTop);
        let bottomInset = Math.max(envBottom, nativeBottom);
        let keyboardInset = nativeKeyboardInset;

        if (window.visualViewport) {
            const viewportGap = Math.max(
                0,
                Math.round(window.innerHeight - window.visualViewport.height - window.visualViewport.offsetTop)
            );

            if (viewportGap > bottomInset + 40) {
                keyboardInset = Math.max(keyboardInset, viewportGap - bottomInset);
            }
        }

        if (isAndroid && topInset < 20) {
            topInset = Math.max(topInset, 28);
        }

        if (isIOS && topInset < 20 && window.screen && window.screen.height >= 780) {
            topInset = 44;
        }

        const newTop = Math.round(topInset);
        const newBottom = Math.round(bottomInset);
        const newKeyboard = Math.round(Math.max(0, keyboardInset));
        const newKbOpen = keyboardInset > 0 ? 'true' : 'false';

        // 缓存检查：只在值变化时才写入 CSS 变量（避免无意义的样式重算）
        if (applySafeAreaInsets._lastTop !== newTop) {
            root.style.setProperty('--app-safe-top', newTop + 'px');
            applySafeAreaInsets._lastTop = newTop;
        }
        if (applySafeAreaInsets._lastBottom !== newBottom) {
            root.style.setProperty('--app-safe-bottom', newBottom + 'px');
            applySafeAreaInsets._lastBottom = newBottom;
        }
        if (applySafeAreaInsets._lastKeyboard !== newKeyboard) {
            root.style.setProperty('--app-keyboard-inset', newKeyboard + 'px');
            applySafeAreaInsets._lastKeyboard = newKeyboard;
        }
        if (root.dataset.keyboardOpen !== newKbOpen) {
            root.dataset.keyboardOpen = newKbOpen;
        }
    }


    applySafeAreaInsets();

     // ★★★ 极致节能版：resize 用 2 秒节流，visualViewport 用 3 秒节流 ★★★
    // visualViewport.resize 在软键盘弹出/收起时会每帧触发是发热大户
    let _safeAreaThrottleTimer = null;
    let _vpThrottleTimer = null;

    function throttledSafeArea() {
        if (_safeAreaThrottleTimer) return;
        if (document.visibilityState === 'hidden') return;
        _safeAreaThrottleTimer = setTimeout(() => {
            _safeAreaThrottleTimer = null;
            if (document.visibilityState === 'hidden') return;
            applySafeAreaInsets();
        }, 2000);
    }

    function throttledVPSafeArea() {
        if (_vpThrottleTimer) return;
        if (document.visibilityState === 'hidden') return;
        _vpThrottleTimer = setTimeout(() => {
            _vpThrottleTimer = null;
            if (document.visibilityState === 'hidden') return;
            applySafeAreaInsets();
        }, 3000);
    }

    window.addEventListener('resize', throttledSafeArea);
    window.addEventListener('orientationchange', throttledSafeArea);
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', throttledVPSafeArea);
    }


    function ensureSettingsContentFresh() {
        try {
            loadSettings(); // 内部已有防重复锁
            if (__systemPerf.appListDirty) {
                renderAppList();
                __systemPerf.appListDirty = false;
            }
            __systemPerf.settingsLoadedOnce = true;
        } catch (err) {
            console.error('设置加载错误:', err);
        }
    }


    function scheduleAppOpen(pageId, renderFn) {
        const state = __systemPerf.appOpenState[pageId] || (__systemPerf.appOpenState[pageId] = {
            opened: false,
            scheduled: false
        });
        if (state.scheduled) return;
        state.scheduled = true;

        requestAnimationFrame(() => {
            state.scheduled = false;
            try {
                if (typeof renderFn === 'function') renderFn(state.opened);
            } catch (err) {
                console.error(`[system.js] 打开 ${pageId} 时渲染失败:`, err);
            } finally {
                state.opened = true;
            }
        });
    }
    // 自定义模型输入框显示逻辑
const imageModelSelect = document.getElementById('imageModelSelect');
const imageModelCustom = document.getElementById('imageModelCustom');
if (imageModelSelect && imageModelCustom) {
    imageModelSelect.addEventListener('change', (e) => {
        imageModelCustom.style.display = e.target.value === 'custom' ? 'block' : 'none';
    });
}

// Steps 滑块实时显示
const imageStepsSlider = document.getElementById('imageSteps');
const stepsValueDisplay = document.getElementById('stepsValue');
if (imageStepsSlider && stepsValueDisplay) {
    imageStepsSlider.addEventListener('input', (e) => {
        stepsValueDisplay.textContent = e.target.value;
    });
}

// CFG 滑块实时显示
const imageCfgSlider = document.getElementById('imageCfg');
const cfgValueDisplay = document.getElementById('cfgValue');
if (imageCfgSlider && cfgValueDisplay) {
    imageCfgSlider.addEventListener('input', (e) => {
        cfgValueDisplay.textContent = e.target.value;
    });
}
// MiniMax 语音预设选择 - 自定义输入框切换
const minimaxVoicePreset = document.getElementById('minimaxVoicePreset');
const minimaxVoiceCustom = document.getElementById('minimaxVoiceCustom');
if (minimaxVoicePreset && minimaxVoiceCustom) {
    minimaxVoicePreset.addEventListener('change', (e) => {
        minimaxVoiceCustom.style.display = e.target.value === 'custom' ? 'block' : 'none';
    });
}

// MiniMax Speed 滑块实时显示
const minimaxSpeedSlider = document.getElementById('minimaxSpeed');
const minimaxSpeedValue = document.getElementById('minimaxSpeedValue');
if (minimaxSpeedSlider && minimaxSpeedValue) {
    minimaxSpeedSlider.addEventListener('input', (e) => {
        minimaxSpeedValue.textContent = e.target.value;
    });
}

// MiniMax Vol 滑块实时显示
const minimaxVolSlider = document.getElementById('minimaxVol');
const minimaxVolValue = document.getElementById('minimaxVolValue');
if (minimaxVolSlider && minimaxVolValue) {
    minimaxVolSlider.addEventListener('input', (e) => {
        minimaxVolValue.textContent = e.target.value;
    });
}

// MiniMax Pitch 滑块实时显示
const minimaxPitchSlider = document.getElementById('minimaxPitch');
const minimaxPitchValue = document.getElementById('minimaxPitchValue');
if (minimaxPitchSlider && minimaxPitchValue) {
    minimaxPitchSlider.addEventListener('input', (e) => {
        minimaxPitchValue.textContent = e.target.value;
    });
}

        // ★★★ 全局模态框状态清理 ★★★
window.cleanupModals = () => {
    const modalIds = ['settingsModal', 'historyModal', 'actionSheet'];

    modalIds.forEach(id => {
        const modal = document.getElementById(id);
        if (modal) {
            modal.style.display = 'none';
            modal.classList.remove('active', 'show', 'open');
            modal.style.pointerEvents = '';
        }
    });

    document.body.style.overflow = '';
    document.body.classList.remove('modal-open');
};







    // 监听返回手势/悬浮球（如果有全局事件）
    window.addEventListener('popstate', window.cleanupModals);

    // ==========================================
    // System Features & Desktop Logic
    // ==========================================
    // 温度滑块实时显示数值
const apiTemperatureSlider = document.getElementById('apiTemperature');
const temperatureValueDisplay = document.getElementById('temperatureValue');
if (apiTemperatureSlider && temperatureValueDisplay) {
    apiTemperatureSlider.addEventListener('input', (e) => {
        temperatureValueDisplay.textContent = e.target.value;
    });
}

    // 1. Clock
    // ★★★ 缓存时钟元素避免每次 querySelectorAll 遍历整个 DOM ★★★
    let _cachedSyncClocks = null;
    let _cachedSyncBatteries = null;
    let _lastClockCacheTime = 0;
    let _lastBatteryCacheTime = 0;
    const CACHE_REFRESH_INTERVAL = 60000; // 每60秒刷新一次缓存

    let _lastClockStr = '';

    function updateClock() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const timeStr = `${hours}:${minutes}`;

        // ★★★ 如果时间字符串没变化完全跳过 DOM 操作 ★★★
        if (timeStr === _lastClockStr) return;
        _lastClockStr = timeStr;

        const clockEl = document.getElementById('clock');
        if (clockEl) clockEl.textContent = timeStr;

        // 定期刷新缓存防止 DOM 变化后缓存失效
        const nowTs = Date.now();
        if (!_cachedSyncClocks || nowTs - _lastClockCacheTime > CACHE_REFRESH_INTERVAL) {
            _cachedSyncClocks = document.querySelectorAll('.sync-clock');
            _lastClockCacheTime = nowTs;
        }
        if (_cachedSyncClocks) {
            _cachedSyncClocks.forEach(el => el.textContent = timeStr);
        }
    }



    // 智能时钟：降低刷新频率，页面不可见时暂停更新节省 CPU
    const CLOCK_UPDATE_INTERVAL = 60000;

    updateClock();
    window.UnifiedTimer.register('clock', updateClock, 60000);




    // 2. Battery
    let currentBattery = { level: 1, charging: false };

    if ('getBattery' in navigator) {
        navigator.getBattery().then(battery => {
            currentBattery = battery;
            updateBattery();
            battery.addEventListener('levelchange', () => updateBattery());
            battery.addEventListener('chargingchange', () => updateBattery());
        }).catch(e => console.log('Battery API error:', e));
    }

    let _lastBatteryText = '';

    function updateBattery() {
        const level = Math.round(currentBattery.level * 100);
        const text = `${level}%${currentBattery.charging ? ' ⚡' : ''}`;
        const color = level <= 20 ? '#ff4d4f' : 'inherit';

        // ★★★ 防重复：电池文本没变化就不操作 DOM ★★★
        if (text === _lastBatteryText) return;
        _lastBatteryText = text;

        const batteryEl = document.querySelector('.battery-level');
        if (batteryEl) {
            batteryEl.textContent = text;
            batteryEl.style.color = color;
        }

        const nowTs = Date.now();
        if (!_cachedSyncBatteries || nowTs - _lastBatteryCacheTime > CACHE_REFRESH_INTERVAL) {
            _cachedSyncBatteries = document.querySelectorAll('.sync-battery');
            _lastBatteryCacheTime = nowTs;
        }

        if (_cachedSyncBatteries) {
            _cachedSyncBatteries.forEach(el => {
                el.textContent = text;
                el.style.color = color;
            });
        }
    }

    
    // Expose for manual update if needed
    window.updateSystemStatus = () => {
        updateClock();
        updateBattery();
    };

    // 3. Todo
    const todoList = document.getElementById('todoList');
    const addTodoBtn = document.getElementById('addTodoBtn');
    const historyBtn = document.getElementById('historyBtn');
    const historyModal = document.getElementById('historyModal');
    const closeHistory = document.getElementById('closeHistory');
    const historyList = document.getElementById('historyList');
    
    let todos = [];
    let todoHistory = [];

    try {
        const storedTodos = localStorage.getItem('todos');
        if (storedTodos) todos = JSON.parse(storedTodos);
        const storedHistory = localStorage.getItem('todoHistory');
        if (storedHistory) todoHistory = JSON.parse(storedHistory);
    } catch (e) { console.error('Data load error', e); }

    if (!Array.isArray(todos) || (todos.length === 0 && !localStorage.getItem('todos'))) {
        todos = [
            { text: '买牛奶', completed: false, createdAt: Date.now() },
            { text: '看书', completed: false, createdAt: Date.now() },
            { text: '发呆', completed: true, createdAt: Date.now(), completedAt: Date.now() }
        ];
    }

    function checkAndArchiveTodos() {
        const now = new Date();
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);
        let archiveThreshold = todayStart;
        let hasChanges = false;
        for (let i = todos.length - 1; i >= 0; i--) {
            const todo = todos[i];
            if (todo.completed && todo.completedAt) {
                if (new Date(todo.completedAt) < archiveThreshold) {
                    todoHistory.push(todo);
                    todos.splice(i, 1);
                    hasChanges = true;
                }
            }
        }
        if (hasChanges) { saveTodos(); saveHistory(); }
    }

    let todoArchiveTimer = null;
    function startTodoArchiveTimer() {
        window.UnifiedTimer.register('todoArchive', checkAndArchiveTodos, 300000);
    }

    function stopTodoArchiveTimer() {
        window.UnifiedTimer.unregister('todoArchive');
    }


    checkAndArchiveTodos();
    if (document.visibilityState === 'visible') {
        startTodoArchiveTimer();
    }



    function renderTodos() {
        if (!todoList) return;
        todoList.innerHTML = '';
        todos.forEach((todo, index) => {
            const li = document.createElement('li');
            if (todo.completed) li.classList.add('completed');
            li.innerHTML = `<span class="check"></span><span>${todo.text}</span>`;
            li.addEventListener('click', () => {
                todos[index].completed = !todos[index].completed;
                if (todos[index].completed) todos[index].completedAt = Date.now();
                else delete todos[index].completedAt;
                saveTodos(); renderTodos();
            });
            let pressTimer;
            const startDelete = () => { pressTimer = setTimeout(() => { if(confirm('删除这条待办吗？')) { todos.splice(index, 1); saveTodos(); renderTodos(); } }, 800); };
            const endDelete = () => clearTimeout(pressTimer);
            li.addEventListener('mousedown', startDelete);
            li.addEventListener('mouseup', endDelete);
            li.addEventListener('mouseleave', endDelete);
            li.addEventListener('touchstart', startDelete);
            li.addEventListener('touchend', endDelete);
            todoList.appendChild(li);
        });
    }

    function renderHistory() {
        if (!historyList) return;
        historyList.innerHTML = '';
        if (todoHistory.length === 0) { historyList.innerHTML = '<div style="text-align:center; color:#999;">暂无历史记录</div>'; return; }
        const groups = {};
        todoHistory.forEach(todo => {
            const date = new Date(todo.completedAt || todo.createdAt || Date.now());
            const dateStr = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
            if (!groups[dateStr]) groups[dateStr] = [];
            groups[dateStr].push(todo);
        });
        const sortedDates = Object.keys(groups).sort((a, b) => b.localeCompare(a));
        sortedDates.forEach(date => {
            const groupDiv = document.createElement('div');
            groupDiv.className = 'history-group';
            const h4 = document.createElement('h4');
            h4.textContent = date;
            groupDiv.appendChild(h4);
            const ul = document.createElement('ul');
            groups[date].forEach(todo => {
                const li = document.createElement('li');
                li.className = 'completed';
                li.innerHTML = `<i class="fas fa-check-circle status-icon"></i><span>${todo.text}</span>`;
                ul.appendChild(li);
            });
            groupDiv.appendChild(ul);
            historyList.appendChild(groupDiv);
        });
    }

    function saveTodos() { localStorage.setItem('todos', JSON.stringify(todos)); }
    function saveHistory() { localStorage.setItem('todoHistory', JSON.stringify(todoHistory)); }

    if (addTodoBtn) addTodoBtn.addEventListener('click', (e) => { e.stopPropagation(); const text = prompt('添加新待办:'); if (text && text.trim()) { todos.push({ text: text.trim(), completed: false, createdAt: Date.now() }); saveTodos(); renderTodos(); } });
    if (historyBtn) historyBtn.addEventListener('click', (e) => { e.stopPropagation(); historyModal.style.display = 'flex'; renderHistory(); });
    if (closeHistory) closeHistory.addEventListener('click', () => historyModal.style.display = 'none');
    renderTodos();

    // Todo Widget Background
    const todoWidget = document.getElementById('todoWidget');
    const todoUpload = document.getElementById('todoUpload');
    if (todoWidget && todoUpload) {
        todoWidget.addEventListener('click', (e) => {
            if (e.target.closest('.todo-list') || e.target.closest('.add-btn') || e.target.closest('.icon-btn')) return;
            todoUpload.click();
        });
        todoUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = async (e) => {
                    // 使用 DB 存储大图
                    const id = await window.db.saveImage(e.target.result);
                    await window.db.saveData('todoBgId', id);
                    todoWidget.style.backgroundImage = `url(${e.target.result})`;
                    todoWidget.style.boxShadow = 'inset 0 0 0 200px rgba(255,255,255,0.5), 5px 5px 0px #000';
                };
                reader.readAsDataURL(file);
            }
        });
        // Load saved bg
        window.db.getData('todoBgId').then(async id => {
            if(id) {
                const data = await window.db.getImage(id);
                if(data) {
                    todoWidget.style.backgroundImage = `url(${data})`;
                    todoWidget.style.boxShadow = 'inset 0 0 0 200px rgba(255,255,255,0.5), 5px 5px 0px #000';
                }
            }
        });
    }

    // 4. Squeeze Widget
    const squeezeWidget = document.getElementById('squeezeWidget');
    const squeezeUpload = document.getElementById('squeezeUpload');
    const squeezeText = document.getElementById('squeezeText');
    const squeezeImg = document.getElementById('squeezeImg');
    const squeezePhrases = ['( > 3 < )', '( ^ o ^ )', '( T _ T )', '( O . O )', '( = w = )'];
    let phraseIndex = 0;

    if (squeezeWidget) {
        squeezeWidget.onclick = () => {
            if (navigator.vibrate) navigator.vibrate(50);
            
            if (window.QQApp && window.QQApp.showActionSheet) {
                window.QQApp.showActionSheet([
                    {
                        text: '切换表情',
                        handler: () => {
                            phraseIndex = (phraseIndex + 1) % squeezePhrases.length;
                            if(squeezeText) squeezeText.textContent = squeezePhrases[phraseIndex];
                        }
                    },
                    {
                        text: '更换图片',
                        handler: () => {
                            if(squeezeUpload) squeezeUpload.click();
                        }
                    }
                ]);
            } else {
                phraseIndex = (phraseIndex + 1) % squeezePhrases.length;
                if(squeezeText) squeezeText.textContent = squeezePhrases[phraseIndex];
            }
        };
    }

    if (squeezeUpload) {
        squeezeUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = async (e) => {
                    const compressed = await window.Utils.compressImage(e.target.result);
                    if (squeezeImg) { squeezeImg.src = compressed; squeezeImg.style.display = 'block'; }
                    if (squeezeText) squeezeText.style.display = 'none';
                    if (squeezeWidget) { squeezeWidget.style.backgroundColor = 'transparent'; }
                    
                    const id = await window.db.saveImage(compressed);
                    await window.db.saveData('squeezeImgId', id);
                };
                reader.readAsDataURL(file);
            }
        });
        
        window.db.getData('squeezeImgId').then(async id => {
            if(id) {
                const data = await window.db.getImage(id);
                if(data && squeezeImg) {
                    squeezeImg.src = data;
                    squeezeImg.style.display = 'block';
                    if(squeezeText) squeezeText.style.display = 'none';
                    if(squeezeWidget) { squeezeWidget.style.backgroundColor = 'transparent'; }
                }
            }
        });
    }

// ==========================================
// Settings Modal Logic (修复版)
// ==========================================
const settingsApp = document.getElementById('settingsApp');
const settingsModal = document.getElementById('settingsModal');
const closeSettings = document.getElementById('closeSettings');

// 打开设置
// ★★★ 设置模态框打开函数（全局函数修复版） ★★★
window.openSettingsModal = function() {
    const modal = document.getElementById('settingsModal');
    if (!modal) {
        console.error('[设置] 找不到模态框元素');
        return;
    }

    // 清除之前可能残留的内联样式
    modal.removeAttribute('style');

    const modalContent = modal.querySelector('.modal-content');
    if (modalContent) modalContent.removeAttribute('style');

    const modalHeader = modal.querySelector('.modal-header');
    if (modalHeader) modalHeader.removeAttribute('style');

    const modalBody = modal.querySelector('.modal-body');
    if (modalBody) modalBody.removeAttribute('style');

    // 强制重排
    modal.offsetHeight;

    // 显示模态框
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
        background: rgba(0,0,0,0.6) !important;
        align-items: center !important;
        justify-content: center !important;
        pointer-events: auto !important;
        visibility: visible !important;
        opacity: 1 !important;
    `;

if (modalContent) {
    modalContent.style.cssText = `
        display: flex !important;
        flex-direction: column !important;
        visibility: visible !important;
        opacity: 1 !important;
        pointer-events: auto !important;
        background: #fff !important;
        border-radius: 20px !important;
        width: 92% !important;
        max-width: 460px !important;
        max-height: auto !important;
        overflow: hidden !important;
        box-shadow: 0 10px 40px rgba(0,0,0,0.3) !important;
        border: 2px solid #222 !important;
    `;
}


    if (modalHeader) {
        modalHeader.style.cssText = `
            display: flex !important;
            visibility: visible !important;
            opacity: 1 !important;
            justify-content: space-between !important;
            align-items: center !important;
            padding: 16px 20px !important;
            border-bottom: 2px solid #eee !important;
            background: #fafafa !important;
            flex-shrink: 0 !important;
            border-radius: 20px 20px 0 0 !important;
        `;
    }

    if (modalBody) {
        modalBody.style.cssText = `
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
            flex: 1 !important;
            overflow-y: auto !important;
            overflow-x: hidden !important;
            padding: 16px !important;
            background: #f5f5f5 !important;
        `;
    }

    // 延迟加载设置（保留功能，但改为按帧/空闲调度，避免点击设置时主线程瞬时阻塞）
    requestAnimationFrame(() => {
        ensureSettingsContentFresh();
        runIdleTask('settings-post-open-refresh', () => {
            try {
                loadSettings();
            } catch (err) {
                console.error('设置二次刷新错误:', err);
            }
        }, 300);
    });

    console.log('[设置] 模态框已打开');
};




// 绑定默认布局的设置按钮
if (settingsApp) {
    settingsApp.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSettingsModal();
    });
}



// 关闭设置 - 点击X按钮
if (closeSettings) {
    closeSettings.addEventListener('click', (e) => {
        e.stopPropagation();
        if (settingsModal) {
            settingsModal.style.cssText = 'display: none;';
        }
    });
}

// 关闭设置 - 点击背景遮罩
if (settingsModal) {
    settingsModal.addEventListener('click', (e) => {
        // 只有点击遮罩层本身才关闭点击内容区域不关闭
        if (e.target === settingsModal) {
            settingsModal.style.cssText = 'display: none;';
        }
    });
}


    // ==========================================
    // God Mode 事件绑定（HTML 已在模态框中）
    // ==========================================
    const godEditQQ = document.getElementById('godEditQQ');
    const godEditTwitter = document.getElementById('godEditTwitter');
    const godEditIns = document.getElementById('godEditIns');
    const godEditCouple = document.getElementById('godEditCouple');
    const godSaveWorld = document.getElementById('godSaveWorld');

    if (godEditQQ) {
        godEditQQ.onclick = () => {
            const data = (window.getSharedData('qq_data') || JSON.parse('{}'));
            if (!data.wallet) data.wallet = { balance: 0, history: [] };
            const newBalance = prompt('修改钱包余额:', data.wallet.balance);
            if (newBalance !== null) {
                data.wallet.balance = newBalance;
                window.setSharedData('qq_data', data);
                alert('修改成功');
            }
        };
    }

    if (godEditTwitter) {
        godEditTwitter.onclick = () => {
            const data = (window.getSharedData('twitter_data') || JSON.parse('{}'));
            if (data.accounts && data.currentAccountId) {
                const account = data.accounts.find(a => a.id === data.currentAccountId);
                if (account) {
                    const newFollowers = prompt('修改粉丝数:', account.followers);
                    if (newFollowers !== null) {
                        account.followers = newFollowers;
                        window.setSharedData('twitter_data', data);
                        alert('修改成功');
                    }
                }
            } else {
                alert('暂无 Twitter 数据');
            }
        };
    }

    if (godEditIns) {
        godEditIns.onclick = () => {
            const data = (window.getSharedData('instagram_data') || JSON.parse('{}'));
            if (data.profile) {
                const newFollowers = prompt('修改粉丝数:', data.profile.followers);
                if (newFollowers !== null) {
                    data.profile.followers = newFollowers;
                    window.setSharedData('instagram_data', data);
                    alert('修改成功');
                }
            } else {
                alert('暂无 Instagram 数据');
            }
        };
    }

    if (godEditCouple) {
        godEditCouple.onclick = () => {
            const data = (window.getSharedData('couple_data') || JSON.parse('{}'));
            const currentDate = data.startDate ? new Date(data.startDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
            const newDate = prompt('修改在一起的开始日期 (YYYY-MM-DD):', currentDate);
            if (newDate) {
                data.startDate = new Date(newDate).getTime();
                window.setSharedData('couple_data', data);
                alert('修改成功');
            }
        };
    }

    if (godSaveWorld) {
        godSaveWorld.onclick = () => {
            const setting = document.getElementById('godWorldSetting').value;
            localStorage.setItem('world_setting', setting);
            alert('世界观已保存所有 AI 将遵循此设定。');
        };
    }



let _loadSettingsLastRun = 0;
function loadSettings() {
    // 防止短时间内重复执行（至少间隔2秒）
    const now = Date.now();
    if (now - _loadSettingsLastRun < 2000) {
        console.log('[loadSettings] 2秒内已执行过跳过');
        return;
    }
    _loadSettingsLastRun = now;

    try {
    // 1. 安全加载 API 配置


        const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');

        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el && val !== undefined && val !== null) el.value = val;
        };

        // 对话 API
        setVal('chatApiUrl', apiConfig.chatApiUrl);
        setVal('chatApiKey', apiConfig.chatApiKey);
        setVal('customBreakLimit', apiConfig.customBreakLimit);

        // 温度
        const tempSlider = document.getElementById('apiTemperature');
        const tempDisplay = document.getElementById('temperatureValue');
        if (tempSlider && tempDisplay) {
            const temp = apiConfig.temperature !== undefined ? apiConfig.temperature : 0.8;
            tempSlider.value = temp;
            tempDisplay.textContent = temp;
        }

        // 聊天模型
        if (apiConfig.chatModel) {
            const chatModelSelect = document.getElementById('chatModelSelect');
            if (chatModelSelect) {
                if (!Array.from(chatModelSelect.options).some(opt => opt.value === apiConfig.chatModel)) {
                    const opt = document.createElement('option');
                    opt.value = apiConfig.chatModel;
                    opt.textContent = apiConfig.chatModel;
                    chatModelSelect.appendChild(opt);
                }
                chatModelSelect.value = apiConfig.chatModel;
            }
        }

        // 绘画 API（地址已硬编码不再加载）
        setVal('imageApiKey', apiConfig.imageApiKey);
        setVal('imageSizeSelect', apiConfig.imageSize);
        setVal('imagePromptTemplate', apiConfig.imagePromptTemplate);
        setVal('imageNegativePrompt', apiConfig.imageNegativePrompt);
        setVal('imageSampler', apiConfig.imageSampler);
        setVal('imageNoiseSchedule', apiConfig.imageNoiseSchedule);
        setVal('imageSmea', apiConfig.imageSmea);
        setVal('imageSeed', apiConfig.imageSeed);

        // 绘画模型选择
        if (apiConfig.imageModel) {
            const imageModelSelect = document.getElementById('imageModelSelect');
            const imageModelCustom = document.getElementById('imageModelCustom');
            if (imageModelSelect) {
                const existingOption = Array.from(imageModelSelect.options).find(opt => opt.value === apiConfig.imageModel);
                if (existingOption) {
                    imageModelSelect.value = apiConfig.imageModel;
                } else {
                    imageModelSelect.value = 'custom';
                    if (imageModelCustom) {
                        imageModelCustom.value = apiConfig.imageModel;
                        imageModelCustom.style.display = 'block';
                    }
                }
            }
        }

        // Steps 滑块
        const imageStepsSlider = document.getElementById('imageSteps');
        const stepsValueDisplay = document.getElementById('stepsValue');
        if (imageStepsSlider && stepsValueDisplay) {
            const steps = apiConfig.imageSteps || 28;
            imageStepsSlider.value = steps;
            stepsValueDisplay.textContent = steps;
        }

        // CFG 滑块
        const imageCfgSlider = document.getElementById('imageCfg');
        const cfgValueDisplay = document.getElementById('cfgValue');
        if (imageCfgSlider && cfgValueDisplay) {
            const cfg = apiConfig.imageCfg || 5;
            imageCfgSlider.value = cfg;
            cfgValueDisplay.textContent = cfg;
        }

        // ========== MiniMax 语音配置加载 ==========
        setVal('minimaxApiKey', apiConfig.minimaxApiKey);
        setVal('minimaxGroupId', apiConfig.minimaxGroupId);
        setVal('minimaxProxyUrl', apiConfig.minimaxProxyUrl);

        setVal('minimaxModel', apiConfig.minimaxModel);
        setVal('minimaxFormat', apiConfig.minimaxFormat);
        setVal('minimaxSampleRate', apiConfig.minimaxSampleRate);

        // MiniMax 音色
        if (apiConfig.minimaxVoiceId) {
            const voicePreset = document.getElementById('minimaxVoicePreset');
            const voiceCustom = document.getElementById('minimaxVoiceCustom');
            if (voicePreset) {
                const existingOpt = Array.from(voicePreset.options).find(opt => opt.value === apiConfig.minimaxVoiceId);
                if (existingOpt) {
                    voicePreset.value = apiConfig.minimaxVoiceId;
                } else {
                    voicePreset.value = 'custom';
                    if (voiceCustom) {
                        voiceCustom.value = apiConfig.minimaxVoiceId;
                        voiceCustom.style.display = 'block';
                    }
                }
            }
        }

        // MiniMax Speed 滑块
        const speedSlider = document.getElementById('minimaxSpeed');
        const speedValue = document.getElementById('minimaxSpeedValue');
        if (speedSlider && speedValue) {
            const speed = apiConfig.minimaxSpeed !== undefined ? apiConfig.minimaxSpeed : 1.0;
            speedSlider.value = speed;
            speedValue.textContent = speed;
        }

        // MiniMax Vol 滑块
        const volSlider = document.getElementById('minimaxVol');
        const volValue = document.getElementById('minimaxVolValue');
        if (volSlider && volValue) {
            const vol = apiConfig.minimaxVol !== undefined ? apiConfig.minimaxVol : 1.0;
            volSlider.value = vol;
            volValue.textContent = vol;
        }

        // MiniMax Pitch 滑块
        const pitchSlider = document.getElementById('minimaxPitch');
        const pitchValue = document.getElementById('minimaxPitchValue');
        if (pitchSlider && pitchValue) {
            const pitch = apiConfig.minimaxPitch !== undefined ? apiConfig.minimaxPitch : 0;
            pitchSlider.value = pitch;
            pitchValue.textContent = pitch;
        }

    } catch (e) {
        console.error('API配置加载失败:', e);
    }

    // 2. 捏捏样式
    try {
        const style = localStorage.getItem('squeezeStyle') || 'default';
        applySqueezeStyle(style);
        document.querySelectorAll('.style-option').forEach(opt => {
            opt.classList.toggle('active', opt.dataset.style === style);
        });
    } catch (e) {
        console.error('样式加载失败:', e);
    }

    // 3. 活动频率
    try {
        const freq = localStorage.getItem('activityFrequency') || '0';
        const activityFrequency = document.getElementById('activityFrequency');
        if (activityFrequency) activityFrequency.value = freq;
        setupActivityTimer(freq);
    } catch (e) {
        console.error('活动频率加载失败:', e);
    }

    // 4. 通知开关
    try {
        const notifEnabled = localStorage.getItem('notificationsEnabled') === 'true';
        const notificationToggle = document.getElementById('notificationToggle');
        if (notificationToggle) notificationToggle.checked = notifEnabled;
    } catch (e) {
        console.error('通知设置加载失败:', e);
    }

    // 5. 壁纸加载（延迟避免阻塞）
    setTimeout(async () => {
        try {
            if (window.db && typeof window.db.ready !== 'undefined') {
                await Promise.race([
                    window.db.ready,
                    new Promise((_, reject) => setTimeout(() => reject('timeout'), 3000))
                ]);
                const wallpaperId = await window.db.getData('wallpaperId');
                if (wallpaperId) {
                    const data = await window.db.getImage(wallpaperId);
                    if (data) applyWallpaper(data);
                }
            }
        } catch (e) {
            console.warn('壁纸加载跳过:', e);
        }
    }, 100);

    // 6. 自定义 CSS
    try {
        const customCss = localStorage.getItem('customCss');
        if (customCss) {
            const customCssInput = document.getElementById('customCssInput');
            if (customCssInput) customCssInput.value = customCss;
            let customStyleTag = document.getElementById('custom-css-style');
            if (!customStyleTag) {
                customStyleTag = document.createElement('style');
                customStyleTag.id = 'custom-css-style';
                document.head.appendChild(customStyleTag);
            }
            customStyleTag.textContent = customCss;
        }
    } catch (e) {
        console.error('CSS加载失败:', e);
    }
    // 6.5. 自定义字体加载
    try {
        // 优先加载本地上传的字体
        window.db.getData('customFontData').then(fontData => {
            if (fontData) {
                applyCustomFont(fontData, 'CustomUploadedFont');
                const fontFileNameSpan = document.getElementById('fontFileName');
                if (fontFileNameSpan) fontFileNameSpan.textContent = '已加载本地字体';
                if (fontPreview) {
                    fontPreview.style.display = 'block';
                    fontPreview.style.fontFamily = `'CustomUploadedFont', sans-serif`;
                }
            } else {
                // 回退到 URL 字体
                const savedFontUrl = localStorage.getItem('customFontUrl');
                const savedFontName = localStorage.getItem('customFontName');
                if (savedFontUrl && savedFontName) {
                    applyCustomFont(savedFontUrl, savedFontName);
                    const fontUrlInput = document.getElementById('customFontUrl');
                    const fontNameInput = document.getElementById('customFontName');
                    if (fontUrlInput) fontUrlInput.value = savedFontUrl;
                    if (fontNameInput) fontNameInput.value = savedFontName;
                    if (fontPreview) {
                        fontPreview.style.display = 'block';
                        fontPreview.style.fontFamily = `'${savedFontName}', sans-serif`;
                    }
                }
            }
        });
    } catch (e) {
        console.error('字体加载失败:', e);
    }

    // 6.6. 加载默认主题自定义设置
    try {
        const appearance = JSON.parse(localStorage.getItem('appearanceSettings') || '{}');
        
        // 字体大小
        const fontSize = appearance.fontSize || 16;
        document.documentElement.style.setProperty('--base-font-size', fontSize + 'px');
        const fontSizeSlider = document.getElementById('fontSizeSlider');
        const fontSizeValue = document.getElementById('fontSizeValue');
        if(fontSizeSlider) fontSizeSlider.value = fontSize;
        if(fontSizeValue) fontSizeValue.textContent = fontSize + 'px';

        // 线条粗细
        const borderWidth = appearance.borderWidth || 3;
        document.documentElement.style.setProperty('--global-border-width', borderWidth + 'px');
        const borderWidthSlider = document.getElementById('borderWidthSlider');
        const borderWidthValue = document.getElementById('borderWidthValue');
        if(borderWidthSlider) borderWidthSlider.value = borderWidth;
        if(borderWidthValue) borderWidthValue.textContent = borderWidth + 'px';

        // 捏捏透明度
        const squeezeOpacity = appearance.squeezeOpacity !== undefined ? appearance.squeezeOpacity : 1;
        document.documentElement.style.setProperty('--squeeze-opacity', squeezeOpacity);
        const squeezeOpacitySlider = document.getElementById('squeezeOpacitySlider');
        const squeezeOpacityValue = document.getElementById('squeezeOpacityValue');
        if(squeezeOpacitySlider) squeezeOpacitySlider.value = squeezeOpacity;
        if(squeezeOpacityValue) squeezeOpacityValue.textContent = Math.round(squeezeOpacity * 100) + '%';

        // 备忘录透明度
        const todoOpacity = appearance.todoOpacity !== undefined ? appearance.todoOpacity : 1;
        document.documentElement.style.setProperty('--todo-opacity', todoOpacity);
        const todoOpacitySlider = document.getElementById('todoOpacitySlider');
        const todoOpacityValue = document.getElementById('todoOpacityValue');
        if(todoOpacitySlider) todoOpacitySlider.value = todoOpacity;
        if(todoOpacityValue) todoOpacityValue.textContent = Math.round(todoOpacity * 100) + '%';

        // 线条不透明度
        const borderOpacity = appearance.borderOpacity !== undefined ? appearance.borderOpacity : 1;
        document.documentElement.style.setProperty('--border-opacity', borderOpacity);
        const borderOpacitySlider = document.getElementById('borderOpacitySlider');
        const borderOpacityValue = document.getElementById('borderOpacityValue');
        if(borderOpacitySlider) borderOpacitySlider.value = borderOpacity;
        if(borderOpacityValue) borderOpacityValue.textContent = Math.round(borderOpacity * 100) + '%';

    } catch (e) {
        console.error('外观设置加载失败:', e);
    }

    // 7. 图标状态
    try {
        loadIconStates();
    } catch (e) {
        console.error('图标状态加载失败:', e);
    }
    // 7.5 聊天间距加载
    try {
        const savedGap = localStorage.getItem('chatGapSize');
        if (savedGap !== null) {
            document.documentElement.style.setProperty('--chat-gap', savedGap + 'px');
        }
    } catch (e) {
        console.error('聊天间距加载失败:', e);
    }

    // 7.6 气泡风格加载
    try {
        const savedBubble = localStorage.getItem('insBubbleStyle') || 'default';
        if (typeof applyBubbleStyle === 'function') applyBubbleStyle(savedBubble);
    } catch (e) {
        console.error('气泡风格加载失败:', e);
    }

    // 8. 主题加载
    try {
        const savedTheme = localStorage.getItem('uiTheme') || 'default';
        applyTheme(savedTheme);
        document.querySelectorAll('.theme-option').forEach(opt => {
            opt.classList.toggle('active', opt.dataset.theme === savedTheme);
        });
    } catch (e) {
        console.error('主题加载失败:', e);
    }

    // 9. 上帝模式 - 世界观加载
    try {
        const savedWorld = localStorage.getItem('world_setting');
        if (savedWorld) {
            const worldInput = document.getElementById('godWorldSetting');
            if (worldInput) worldInput.value = savedWorld;
        }
    } catch (e) {
        console.error('世界观加载失败:', e);
    }
    // 10. ThermalGuard 热控开关
    try {
        const tgEnabled = localStorage.getItem('thermalGuardEnabled') === 'true';

        // 动态注入开关 UI（只注入一次）
        if (!document.getElementById('thermalGuardSection')) {
            const modalBody = document.querySelector('#settingsModal .modal-body');
            if (modalBody) {
                const section = document.createElement('div');
                section.id = 'thermalGuardSection';
                section.style.cssText = `
                    margin: 16px 0;
                    padding: 16px;
                    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
                    border-radius: 16px;
                    border: 2px solid #0f3460;
                    color: #fff;
                `;
                section.innerHTML = `
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span style="font-size:22px;">🛡️</span>
                            <div>
                                <div style="font-weight:bold; font-size:15px;">ThermalGuard 热控引擎</div>
                                <div style="font-size:11px; color:#8899aa; margin-top:2px;">一键解决所有发热问题</div>
                            </div>
                        </div>
                        <label style="position:relative; display:inline-block; width:52px; height:28px; cursor:pointer;">
                            <input type="checkbox" id="thermalGuardToggle" ${tgEnabled ? 'checked' : ''}
                                style="opacity:0; width:0; height:0; position:absolute;">
                            <span id="thermalGuardSlider" style="
                                position:absolute; top:0; left:0; right:0; bottom:0;
                                background: ${tgEnabled ? '#00c853' : '#444'};
                                border-radius:28px; transition:0.3s;
                            "></span>
                            <span id="thermalGuardKnob" style="
                                position:absolute; top:2px; ${tgEnabled ? 'left:26px' : 'left:2px'};
                                width:24px; height:24px; background:#fff;
                                border-radius:50%; transition:0.3s;
                                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                            "></span>
                        </label>
                    </div>

                    <div id="thermalGuardStatusBar" style="
                        background: rgba(255,255,255,0.08);
                        border-radius: 10px;
                        padding: 10px 12px;
                        margin-bottom: 12px;
                        font-size: 12px;
                        line-height: 1.8;
                        display: ${tgEnabled ? 'block' : 'none'};
                    ">
                        <div>状态: <span id="tgStatusText" style="color:#0f0;">运行中</span></div>
                        <div>热量评分: <span id="tgHeatText">0</span>/100</div>
                        <div>节流等级: <span id="tgLevelText">🟢 正常</span></div>
                        <div style="margin-top:6px;">
                            <div style="background:rgba(255,255,255,0.1); border-radius:4px; height:8px; overflow:hidden;">
                                <div id="tgHeatBar" style="height:100%; width:0%; background:#00c853; border-radius:4px; transition:width 0.5s, background 0.5s;"></div>
                            </div>
                        </div>
                    </div>

                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button id="tgShowStatsBtn" style="
                            flex:1; padding:8px 12px; border-radius:10px;
                            border:1.5px solid #0f3460; background:rgba(15,52,96,0.5);
                            color:#4fc3f7; font-size:12px; cursor:pointer;
                            font-weight:bold; min-width:100px;
                        ">📊 实时面板</button>
                        <button id="tgForceCooolBtn" style="
                            flex:1; padding:8px 12px; border-radius:10px;
                            border:1.5px solid #0f3460; background:rgba(15,52,96,0.5);
                            color:#4fc3f7; font-size:12px; cursor:pointer;
                            font-weight:bold; min-width:100px;
                        ">❄️ 强制降温</button>
                    </div>

                    <div style="margin-top:10px; font-size:10px; color:#556677; line-height:1.6;">
                        ✅ 自动监控 CPU 负载与帧率<br>
                        ✅ 智能降频所有定时器与事件<br>
                        ✅ 页面不可见时完全冻结零功耗<br>
                        ✅ API 调用自动限速防过热<br>
                        ✅ 高温时自动关闭 CSS 特效<br>
                        ✅ 开关状态自动记忆
                    </div>
                `;

                // 插到模态框 body 最前面
                modalBody.insertBefore(section, modalBody.firstChild);

                // 绑定事件
                const toggle = document.getElementById('thermalGuardToggle');
                const slider = document.getElementById('thermalGuardSlider');
                const knob = document.getElementById('thermalGuardKnob');
                const statusBar = document.getElementById('thermalGuardStatusBar');

                toggle.addEventListener('change', (e) => {
                    const on = e.target.checked;
                    slider.style.background = on ? '#00c853' : '#444';
                    knob.style.left = on ? '26px' : '2px';
                    statusBar.style.display = on ? 'block' : 'none';

                    if (on) {
                        window.ThermalGuard.enable();
                    } else {
                        window.ThermalGuard.disable();
                    }
                });

                document.getElementById('tgShowStatsBtn').addEventListener('click', () => {
                    window.ThermalGuard.toggleStats();
                });

                document.getElementById('tgForceCooolBtn').addEventListener('click', () => {
                    if (!window.ThermalGuard.enabled) {
                        alert('请先开启 ThermalGuard');
                        return;
                    }
                    // 强制触发最高级降温
                    window.ThermalGuard.enable();
                    alert('❄️ 强制降温已执行！\n\n已暂停所有动画、关闭 CSS 特效、降频定时器。5秒后如果温度正常会自动恢复。');
                });
            }
        }

        // 更新状态显示
        if (tgEnabled && window.ThermalGuard.enabled) {
            const status = window.ThermalGuard.getStatus();
            const heatText = document.getElementById('tgHeatText');
            const levelText = document.getElementById('tgLevelText');
            const heatBar = document.getElementById('tgHeatBar');
            const statusText = document.getElementById('tgStatusText');

            if (heatText) heatText.textContent = status.heatScore;
            if (statusText) {
                statusText.textContent = status.frozen ? '🧊 已冻结' : (status.cooling ? '❄️ 降温中' : '运行中');
                statusText.style.color = status.cooling ? '#ff4444' : '#0f0';
            }

            const levelNames = ['🟢 正常', '🟡 轻度', '🟠 中度', '🔴 重度'];
            if (levelText) levelText.textContent = levelNames[status.throttleLevel] || '🟢 正常';

            if (heatBar) {
                heatBar.style.width = status.heatScore + '%';
                heatBar.style.background = status.heatScore >= 70 ? '#ff4444' : status.heatScore >= 40 ? '#ffaa00' : '#00c853';
            }
        }
    } catch (e) {
        console.error('ThermalGuard 设置加载失败:', e);
    }

}


// ==========================================
// 主题切换系统（修复版）
// ==========================================
let currentAppliedTheme = null; // ★★★ 防重复标记 ★★★

function applyTheme(themeName) {
    // ★★★ 防止重复应用同一主题 ★★★
    if (currentAppliedTheme === themeName) {
        return;
    }

    currentAppliedTheme = themeName;

    // 🔥 使用统一广播避免 Observer 连锁
    if (typeof window.broadcastThemeChange === 'function') {
        window.broadcastThemeChange(themeName, 'applyTheme');
    } else {
        // 降级：直接设置
        document.documentElement.setAttribute('data-theme', themeName);
        document.body.setAttribute('data-theme', themeName);
        var pc = document.querySelector('.phone-container');
        if (pc) pc.setAttribute('data-theme', themeName);
    }

    console.log('[主题] 已应用:', themeName);
}
    // 🔥 主题 MutationObserver（兜底仅监听 documentElement）
    (function() {
        var _themeObserverDebounce = null;
        new MutationObserver(function(mutations) {
            if (window.__themeChangeInProgress) return;
            if (_themeObserverDebounce) return;
            _themeObserverDebounce = setTimeout(function() {
                _themeObserverDebounce = null;
                var t = document.documentElement.dataset.theme || '';
                if (t && t !== window.__lastBroadcastTheme) {
                    window.broadcastThemeChange(t, 'observer-fallback');
                }
            }, 500); // 加大去抖到500ms减少误触发
        }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    })();



    // 主题选择器事件绑定
    const themeSelector = document.getElementById('themeSelector');
    if (themeSelector) {
        themeSelector.addEventListener('click', (e) => {
            const option = e.target.closest('.theme-option');
            if (!option) return;

            const theme = option.dataset.theme;
            if (!theme) return;

            // 更新选中状态
            document.querySelectorAll('.theme-option').forEach(opt => {
                opt.classList.remove('active');
            });
            option.classList.add('active');

            // 保存并应用主题
            localStorage.setItem('uiTheme', theme);
            applyTheme(theme);

            // 显示提示
            if (window.QQApp && window.QQApp.showToast) {
                window.QQApp.showToast('主题已切换 ✨');
            } else {
                console.log('主题已切换:', theme);
            }
        });
    }

    // 页面加载时应用已保存的主题
    const savedTheme = localStorage.getItem('uiTheme') || 'default';
    applyTheme(savedTheme);


if (closeSettings) {
    closeSettings.addEventListener('click', (e) => {
        e.stopPropagation();
        const modal = document.getElementById('settingsModal');
        if (modal) modal.style.cssText = 'display: none;';
    });
}

// 关闭设置 - 点击背景遮罩
if (settingsModal) {
    settingsModal.addEventListener('click', (e) => {
        // 只有点击遮罩层本身才关闭
        if (e.target === settingsModal) {
            settingsModal.style.cssText = 'display: none;';
        }
    });
}





if (closeSettings) {
    closeSettings.addEventListener('click', (e) => {
        e.stopPropagation();
        // ★★★ 完全重置模态框状态 ★★★
        settingsModal.style.cssText = 'display: none;';
    });
}







    const saveApiBtn = document.getElementById('saveApiBtn');
    const fetchModelsBtn = document.getElementById('fetchModelsBtn');
    const chatModelSelect = document.getElementById('chatModelSelect');

    if (fetchModelsBtn) {
        fetchModelsBtn.addEventListener('click', async () => {
            const apiUrl = document.getElementById('chatApiUrl').value;
            const apiKey = document.getElementById('chatApiKey').value;
            if (!apiUrl || !apiKey) return alert('请先填写 API 地址和 Key');
            fetchModelsBtn.textContent = '获取中...';
            try {
                let url = apiUrl;
                if (!url.endsWith('/models')) url = url.endsWith('/') ? `${url}models` : `${url}/models`;
                const response = await fetch(url, { headers: { 'Authorization': `Bearer ${apiKey}` } });
                if (!response.ok) throw new Error('API 请求失败');
                const data = await response.json();
                const models = data.data || [];
                chatModelSelect.innerHTML = '<option value="">请选择模型</option>';
                models.forEach(model => {
                    const option = document.createElement('option');
                    option.value = model.id;
                    option.textContent = model.id;
                    chatModelSelect.appendChild(option);
                });
                alert(`成功获取 ${models.length} 个模型`);
            } catch (e) {
                console.error(e);
                const manualModel = prompt('自动获取失败。请输入模型名称 (例如 gpt-3.5-turbo):');
                if (manualModel) chatModelSelect.innerHTML = `<option value="${manualModel}" selected>${manualModel}</option>`;
            } finally { fetchModelsBtn.textContent = '获取模型列表'; }
        });
    }

if (saveApiBtn) {
    saveApiBtn.addEventListener('click', () => {
        try {
            const getVal = (id) => {
                const el = document.getElementById(id);
                return el ? el.value : '';
            };

            // 处理绘画自定义模型
            let imageModel = getVal('imageModelSelect');
            if (imageModel === 'custom') {
                imageModel = getVal('imageModelCustom') || 'nai-diffusion-4-curated-preview';
            }

            // 处理 MiniMax 自定义音色
            let minimaxVoiceId = getVal('minimaxVoicePreset');
            if (minimaxVoiceId === 'custom') {
                minimaxVoiceId = getVal('minimaxVoiceCustom') || 'female-shaonv';
            }

            const config = {
                // ===== 对话 API =====
                chatApiUrl: getVal('chatApiUrl'),
                chatApiKey: getVal('chatApiKey'),
                chatModel: getVal('chatModelSelect'),
                customBreakLimit: getVal('customBreakLimit'),
                temperature: parseFloat(getVal('apiTemperature')) || 0.8,

                // ===== 绘画 API（地址硬编码） =====
                imageApiUrl: 'https://image.novelai.net/ai/generate-image',
                imageApiKey: getVal('imageApiKey'),
                imageModel: imageModel,
                imageSize: getVal('imageSizeSelect'),
                imagePromptTemplate: getVal('imagePromptTemplate'),
                imageNegativePrompt: getVal('imageNegativePrompt'),
                imageSampler: getVal('imageSampler'),
                imageSteps: parseInt(getVal('imageSteps')) || 28,
                imageCfg: parseFloat(getVal('imageCfg')) || 5,
                imageNoiseSchedule: getVal('imageNoiseSchedule'),
                imageSmea: getVal('imageSmea'),
                imageSeed: getVal('imageSeed') ? parseInt(getVal('imageSeed')) : null,

                // ===== MiniMax 语音 API =====
                minimaxApiKey: getVal('minimaxApiKey'),
                minimaxGroupId: getVal('minimaxGroupId'),
                minimaxProxyUrl: getVal('minimaxProxyUrl'),

                minimaxModel: getVal('minimaxModel') || 'speech-02-hd',
                minimaxVoiceId: minimaxVoiceId,
                minimaxSpeed: parseFloat(getVal('minimaxSpeed')) || 1.0,
                minimaxVol: parseFloat(getVal('minimaxVol')) || 1.0,
                minimaxPitch: parseInt(getVal('minimaxPitch')) || 0,
                minimaxFormat: getVal('minimaxFormat') || 'mp3',
                minimaxSampleRate: parseInt(getVal('minimaxSampleRate')) || 32000
            };

            localStorage.setItem('apiConfig', JSON.stringify(config));
            alert('所有配置已保存！');
        } catch (err) {
            console.error('[保存配置] 错误:', err);
            alert('保存失败：' + err.message);
        }
    });
}


// ==========================================
// 对话 API 预设管理
// ==========================================
function initApiPresets() {
    const saveApiBtn = document.getElementById('saveApiBtn');
    if (!saveApiBtn) return;

    const presetSection = document.createElement('div');
    presetSection.style.cssText = `
        margin: 16px 0;
        padding: 14px;
        background: #fff;
        border-radius: 14px;
        border: 2px solid #e0e0e0;
    `;

    presetSection.innerHTML = `
        <div style="font-weight:bold; margin-bottom:12px; font-size:15px; display:flex; align-items:center; gap:6px;">
            <span>📦</span><span>对话 API 预设</span>
        </div>
        <div style="display:flex; gap:8px; margin-bottom:10px; align-items:center; flex-wrap:wrap;">
            <select id="apiPresetSelect" style="
                flex:1; min-width:140px; padding:10px 12px; border-radius:10px;
                border:2px solid #ddd; font-size:13px; background:#fafafa;
                appearance:auto; cursor:pointer;
            ">
                <option value="">-- 选择已保存的预设 --</option>
            </select>
            <button id="loadPresetBtn" style="
                padding:10px 16px; border-radius:10px; border:2px solid #222;
                background:#222; color:#fff; font-size:12px; cursor:pointer;
                white-space:nowrap; font-weight:bold;
            ">📥 加载</button>
            <button id="deletePresetBtn" style="
                padding:10px 16px; border-radius:10px; border:2px solid #ff4d4f;
                background:#fff0f0; color:#ff4d4f; font-size:12px; cursor:pointer;
                white-space:nowrap; font-weight:bold;
            ">🗑️ 删除</button>
        </div>
        <div style="height:1px; background:#eee; margin:12px 0;"></div>
        <div style="font-size:12px; color:#888; margin-bottom:8px;">将当前对话 API 配置保存为预设：</div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <input id="presetNameInput" type="text" placeholder="给这套配置起个名字..." style="
                flex:1; min-width:140px; padding:10px 12px; border-radius:10px;
                border:2px solid #ddd; font-size:13px; background:#fafafa;
            ">
            <button id="savePresetBtn" style="
                padding:10px 16px; border-radius:10px; border:2px solid #4CAF50;
                background:#4CAF50; color:#fff; font-size:12px; cursor:pointer;
                white-space:nowrap; font-weight:bold;
            ">💾 保存为预设</button>
        </div>
    `;

    saveApiBtn.parentElement.insertBefore(presetSection, saveApiBtn);

    const presetSelect = document.getElementById('apiPresetSelect');
    const loadPresetBtn = document.getElementById('loadPresetBtn');
    const deletePresetBtn = document.getElementById('deletePresetBtn');
    const presetNameInput = document.getElementById('presetNameInput');
    const savePresetBtn = document.getElementById('savePresetBtn');

    function refreshPresetList() {
        const presets = JSON.parse(localStorage.getItem('chatApiPresets') || '[]');
        presetSelect.innerHTML = '<option value="">-- 选择已保存的预设 --</option>';
        presets.forEach((preset, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = preset.name;
            presetSelect.appendChild(option);
        });
    }

    savePresetBtn.addEventListener('click', () => {
        const name = presetNameInput.value.trim();
        if (!name) {
            alert('请输入预设名称！');
            presetNameInput.focus();
            return;
        }

        const chatConfig = {
            chatApiUrl: document.getElementById('chatApiUrl').value,
            chatApiKey: document.getElementById('chatApiKey').value,
            chatModel: document.getElementById('chatModelSelect').value,
            customBreakLimit: document.getElementById('customBreakLimit').value,
            temperature: parseFloat(document.getElementById('apiTemperature').value) || 0.8
        };

        const presets = JSON.parse(localStorage.getItem('chatApiPresets') || '[]');
        const existingIndex = presets.findIndex(p => p.name === name);
        if (existingIndex !== -1) {
            if (!confirm(`预设「${name}」已存在是否覆盖？`)) return;
            presets[existingIndex] = { name: name, config: chatConfig };
        } else {
            presets.push({ name: name, config: chatConfig });
        }

        localStorage.setItem('chatApiPresets', JSON.stringify(presets));
        refreshPresetList();
        presetNameInput.value = '';

        const savedIndex = presets.findIndex(p => p.name === name);
        if (savedIndex !== -1) presetSelect.value = savedIndex;

        alert(`预设「${name}」已保存！✅`);
    });

    loadPresetBtn.addEventListener('click', () => {
        const index = presetSelect.value;
        if (index === '') {
            alert('请先从下拉菜单选择一个预设');
            return;
        }

        const presets = JSON.parse(localStorage.getItem('chatApiPresets') || '[]');
        const preset = presets[parseInt(index)];
        if (!preset) {
            alert('预设数据异常请重试');
            return;
        }

        const c = preset.config;
        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el && val !== undefined && val !== null) el.value = val;
        };

        setVal('chatApiUrl', c.chatApiUrl);
        setVal('chatApiKey', c.chatApiKey);
        setVal('customBreakLimit', c.customBreakLimit);

        // 温度滑块
        const tempSlider = document.getElementById('apiTemperature');
        const tempDisplay = document.getElementById('temperatureValue');
        if (tempSlider && tempDisplay) {
            const temp = c.temperature !== undefined ? c.temperature : 0.8;
            tempSlider.value = temp;
            tempDisplay.textContent = temp;
        }

        // 聊天模型
        if (c.chatModel) {
            const chatModelSelect = document.getElementById('chatModelSelect');
            if (chatModelSelect) {
                if (!Array.from(chatModelSelect.options).some(opt => opt.value === c.chatModel)) {
                    const opt = document.createElement('option');
                    opt.value = c.chatModel;
                    opt.textContent = c.chatModel;
                    chatModelSelect.appendChild(opt);
                }
                chatModelSelect.value = c.chatModel;
            }
        }

        alert(`已加载预设「${preset.name}」！\n对话 API 字段已自动填充。✅`);
    });

    deletePresetBtn.addEventListener('click', () => {
        const index = presetSelect.value;
        if (index === '') {
            alert('请先选择一个要删除的预设');
            return;
        }

        const presets = JSON.parse(localStorage.getItem('chatApiPresets') || '[]');
        const preset = presets[parseInt(index)];
        if (!preset) return;

        if (!confirm(`确定要删除预设「${preset.name}」吗？`)) return;

        presets.splice(parseInt(index), 1);
        localStorage.setItem('chatApiPresets', JSON.stringify(presets));
        refreshPresetList();

        alert(`预设「${preset.name}」已删除 🗑️`);
    });

    refreshPresetList();
}

initApiPresets();
// 因为你提供的代码过长我将重点修改系统设置部分（system.js的 loadSettings 函数附近 或 UI 初始化部分）。
// 以下是将代码插入到 initApiPresets() 后面或者放在字体/CSS设置相关代码附近的位置。

// 插入位置: system.js 的 loadSettings() 函数之后，和 initApiPresets() 类似的地方。
// 找准位置: 在 initApiPresets(); 之后

    // ==========================================
    // 美化预设管理 (CSS, 字体, 图标)
    // ==========================================
    function initThemePresets() {
        const applyCssBtn = document.getElementById('applyCssBtn');
        if (!applyCssBtn) return;

        let cssContainer = applyCssBtn.closest('.capsule-body')
            || applyCssBtn.closest('.setting-section')
            || applyCssBtn.closest('.settings-group')
            || applyCssBtn.closest('[class*="setting"]')
            || applyCssBtn.parentElement;

        if (!cssContainer) {
            cssContainer = document.querySelector('#settingsModal .modal-body');
        }
        if (!cssContainer) {
            console.warn('[美化预设] 找不到任何可用容器跳过初始化');
            return;
        }

        const presetSection = document.createElement('div');
        presetSection.style.cssText = `
            margin: 16px 0;
            padding: 14px;
            background: #fff;
            border-radius: 14px;
            border: 2px solid #e0e0e0;
        `;

        presetSection.innerHTML = `
            <div style="font-weight:bold; margin-bottom:12px; font-size:15px; display:flex; align-items:center; gap:6px;">
                <span>🎨</span><span>美化配置预设</span>
            </div>
            <div style="display:flex; gap:8px; margin-bottom:10px; align-items:center; flex-wrap:wrap;">
                <select id="themePresetSelect" style="
                    flex:1; min-width:140px; padding:10px 12px; border-radius:10px;
                    border:2px solid #ddd; font-size:13px; background:#fafafa;
                    appearance:auto; cursor:pointer;
                ">
                    <option value="">-- 选择已保存的美化预设 --</option>
                </select>
                <button id="loadThemePresetBtn" class="action-btn" style="flex:unset; width:auto; padding:10px 16px; margin:0;">📥 加载</button>
                <button id="deleteThemePresetBtn" class="action-btn secondary" style="flex:unset; width:auto; padding:10px 16px; margin:0; color:#ff4d4f; border-color:#ff4d4f;">🗑️ 删除</button>
            </div>
            <div style="display:flex; gap:8px; margin-bottom:10px; align-items:center;">
                <button id="exportThemePresetBtn" class="action-btn" style="flex:1; margin:0; background:#007AFF; border-color:#007AFF;">📤 导出预设</button>
                <button id="importThemePresetBtn" class="action-btn" style="flex:1; margin:0; background:#34C759; border-color:#34C759;">📥 导入预设</button>
                <input type="file" id="importThemeFile" accept=".json" style="display:none;">
            </div>
            <div style="height:1px; background:#eee; margin:12px 0;"></div>
            <div style="font-size:12px; color:#888; margin-bottom:8px;">将当前美化配置(CSS/字体/外观/图标)保存为预设：</div>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <input id="themePresetNameInput" type="text" placeholder="给这套美化起个名字..." style="
                    flex:1; min-width:140px; padding:10px 12px; border-radius:10px;
                    border:2px solid #ddd; font-size:13px; background:#fafafa;
                ">
                <button id="saveThemePresetBtn" class="action-btn" style="flex:unset; width:auto; padding:10px 16px; margin:0; background:#4CAF50; border-color:#4CAF50;">💾 保存</button>
            </div>
        `;

        cssContainer.insertBefore(presetSection, cssContainer.firstChild);

        const presetSelect = document.getElementById('themePresetSelect');
        const loadPresetBtn = document.getElementById('loadThemePresetBtn');
        const deletePresetBtn = document.getElementById('deleteThemePresetBtn');
        const exportPresetBtn = document.getElementById('exportThemePresetBtn');
        const importPresetBtn = document.getElementById('importThemePresetBtn');
        const importFile = document.getElementById('importThemeFile');
        const savePresetBtn = document.getElementById('saveThemePresetBtn');
        const nameInput = document.getElementById('themePresetNameInput');

        // ★★★ 辅助函数：从 IndexedDB 读写美化预设列表 ★★★
        async function getThemePresetsFromDB() {
            try {
                const data = await window.db.getData('themePresets');
                if (data && Array.isArray(data)) return data;
                // 兼容：如果 IndexedDB 没有尝试从 localStorage 迁移
                const legacy = localStorage.getItem('themePresets');
                if (legacy) {
                    const parsed = JSON.parse(legacy);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        await window.db.saveData('themePresets', parsed);
                        localStorage.removeItem('themePresets');
                        console.log('[美化预设] 已从 localStorage 迁移到 IndexedDB');
                        return parsed;
                    }
                }
            } catch (e) {
                console.warn('[美化预设] 读取 IndexedDB 失败:', e);
            }
            return [];
        }

        async function saveThemePresetsToDB(presets) {
            try {
                await window.db.saveData('themePresets', presets);
                // 清理 localStorage 中的残留（防止旧数据占空间）
                localStorage.removeItem('themePresets');
            } catch (e) {
                console.error('[美化预设] 写入 IndexedDB 失败:', e);
                throw e;
            }
        }

        async function refreshThemePresetList() {
            const presets = await getThemePresetsFromDB();
            presetSelect.innerHTML = '<option value="">-- 选择已保存的美化预设 --</option>';
            presets.forEach((preset, index) => {
                const option = document.createElement('option');
                option.value = index;
                option.textContent = preset.name;
                presetSelect.appendChild(option);
            });
        }

        async function getCurrentThemeConfig(includeIcons, includeFont, includeCss) {
            let config = {};
            try {
                if (includeCss) {
                    config.customCss = localStorage.getItem('customCss') || '';
                    config.appearanceSettings = JSON.parse(localStorage.getItem('appearanceSettings') || '{}');
                }
                if (includeFont) {
                    config.customFontUrl = localStorage.getItem('customFontUrl') || '';
                    config.customFontName = localStorage.getItem('customFontName') || '';
                    try {
                        if (window.db && typeof window.db.getData === 'function') {
                            config.customFontData = await window.db.getData('customFontData');
                        }
                    } catch (fontErr) {
                        console.warn('[美化预设] 字体数据读取失败:', fontErr);
                        config.customFontData = null;
                    }
                }
                if (includeIcons) {
                    config.iconStates = {};
                    try {
                        const localIcons = JSON.parse(localStorage.getItem('iconStates') || '{}');
                        if (window.db && typeof window.db.getImage === 'function') {
                            for (const key of Object.keys(localIcons)) {
                                try {
                                    config.iconStates[key] = await window.db.getImage(localIcons[key]);
                                } catch (iconErr) {
                                    console.warn('[美化预设] 图标读取失败:', key, iconErr);
                                }
                            }
                        }
                    } catch (iconsErr) {
                        console.warn('[美化预设] 图标状态读取失败:', iconsErr);
                    }
                }
            } catch (err) {
                console.error('[美化预设] getCurrentThemeConfig 错误:', err);
            }
            return config;
        }

        savePresetBtn.addEventListener('click', async () => {
            try {
                const name = nameInput.value.trim();
                if (!name) return alert('请输入预设名称！');

                savePresetBtn.disabled = true;
                savePresetBtn.textContent = '保存中...';

                const config = await getCurrentThemeConfig(true, true, true);
                const presets = await getThemePresetsFromDB();

                const existingIndex = presets.findIndex(p => p.name === name);
                if (existingIndex !== -1) {
                    if (!confirm(`预设「${name}」已存在是否覆盖？`)) {
                        savePresetBtn.disabled = false;
                        savePresetBtn.textContent = '💾 保存';
                        return;
                    }
                    presets[existingIndex] = { name, config };
                } else {
                    presets.push({ name, config });
                }

                await saveThemePresetsToDB(presets);
                await refreshThemePresetList();
                nameInput.value = '';
                alert(`预设「${name}」已保存！✅`);
            } catch (err) {
                console.error('[美化预设] 保存失败:', err);
                alert('保存失败：' + err.message);
            } finally {
                savePresetBtn.disabled = false;
                savePresetBtn.textContent = '💾 保存';
            }
        });

        loadPresetBtn.addEventListener('click', async () => {
            try {
                const index = presetSelect.value;
                if (index === '') return alert('请先选择一个预设');

                const presets = await getThemePresetsFromDB();
                const preset = presets[parseInt(index)];
                if (!preset || !preset.config) return alert('预设数据异常');

                if (!confirm(`确定要加载预设「${preset.name}」吗？当前的未保存设置将被覆盖。`)) return;

                await applyThemeConfig(preset.config);
                alert(`已加载美化预设「${preset.name}」！页面将刷新以应用全部样式。✅`);
                location.reload();
            } catch (err) {
                console.error('[美化预设] 加载失败:', err);
                alert('加载失败：' + err.message);
            }
        });

        deletePresetBtn.addEventListener('click', async () => {
            try {
                const index = presetSelect.value;
                if (index === '') return alert('请先选择一个要删除的预设');
                const presets = await getThemePresetsFromDB();
                const preset = presets[parseInt(index)];
                if (!preset) return;
                if (!confirm(`确定要删除预设「${preset.name}」吗？`)) return;
                presets.splice(parseInt(index), 1);
                await saveThemePresetsToDB(presets);
                await refreshThemePresetList();
                alert(`预设「${preset.name}」已删除 🗑️`);
            } catch (err) {
                console.error('[美化预设] 删除失败:', err);
                alert('删除失败：' + err.message);
            }
        });

        // ================= 导出逻辑 =================
        exportPresetBtn.addEventListener('click', () => {
            const dialog = document.createElement('div');
            dialog.className = 'custom-dialog-overlay';
            dialog.innerHTML = `
                <div class="custom-dialog">
                    <h3>导出美化预设</h3>
                    <p>请选择要导出的内容：</p>
                    <div style="display:flex; flex-direction:column; gap:10px; text-align:left; font-size:14px; margin:10px 0;">
                        <label><input type="checkbox" id="expCss" checked> 自定义 CSS与外观滑动条</label>
                        <label><input type="checkbox" id="expFont" checked> 字体设置 (含本地上传字体)</label>
                        <label><input type="checkbox" id="expIcon" checked> 自定义应用图标</label>
                    </div>
                    <input type="text" id="expFileName" placeholder="导出文件名 (默认: my-theme)" value="my-theme">
                    <div class="custom-dialog-buttons">
                        <button class="custom-dialog-btn cancel" id="cancelExp">取消</button>
                        <button class="custom-dialog-btn confirm" id="confirmExp">导出</button>
                    </div>
                </div>
            `;
            document.body.appendChild(dialog);

            document.getElementById('cancelExp').onclick = () => dialog.remove();
            document.getElementById('confirmExp').onclick = async () => {
                try {
                    const incCss = document.getElementById('expCss').checked;
                    const incFont = document.getElementById('expFont').checked;
                    const incIcon = document.getElementById('expIcon').checked;
                    let fileName = document.getElementById('expFileName').value.trim() || 'my-theme';

                    exportPresetBtn.textContent = '打包中...';
                    const config = await getCurrentThemeConfig(incIcon, incFont, incCss);

                    const exportData = {
                        version: 1,
                        type: 'theme-preset',
                        name: fileName,
                        config: config
                    };

                    const blob = new Blob([JSON.stringify(exportData)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${fileName}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                } catch (err) {
                    console.error('[美化预设] 导出失败:', err);
                    alert('导出失败：' + err.message);
                } finally {
                    exportPresetBtn.textContent = '📤 导出预设';
                    dialog.remove();
                }
            };
        });

        // ================= 导入逻辑 =================
        importPresetBtn.addEventListener('click', () => importFile.click());
        importFile.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    if (data.type !== 'theme-preset' || !data.config) {
                        return alert('无效的美化预设文件格式！');
                    }
                    if (!confirm(`确定导入美化预设「${data.name}」吗？它将覆盖当前的设置。`)) return;

                    importPresetBtn.textContent = '导入中...';
                    await applyThemeConfig(data.config);
                    alert(`导入成功！页面将刷新以应用全部样式。`);
                    location.reload();
                } catch(err) {
                    console.error('[美化预设] 导入失败:', err);
                    alert('导入失败: ' + err.message);
                } finally {
                    importPresetBtn.textContent = '📥 导入预设';
                    importFile.value = '';
                }
            };
            reader.readAsText(file);
        });

        // 统一应用逻辑
        async function applyThemeConfig(config) {
            try {
                // CSS & Appearance
                if (config.customCss !== undefined) localStorage.setItem('customCss', config.customCss);
                if (config.appearanceSettings) localStorage.setItem('appearanceSettings', JSON.stringify(config.appearanceSettings));

                // Fonts
                if (config.customFontData && window.db && typeof window.db.saveData === 'function') {
                    await window.db.saveData('customFontData', config.customFontData);
                    localStorage.removeItem('customFontUrl');
                    localStorage.removeItem('customFontName');
                } else if (config.customFontUrl && config.customFontName) {
                    localStorage.setItem('customFontUrl', config.customFontUrl);
                    localStorage.setItem('customFontName', config.customFontName);
                    if (window.db && typeof window.db.deleteData === 'function') {
                        await window.db.deleteData('customFontData');
                    }
                }

                // Icons
                if (config.iconStates && window.db && typeof window.db.saveImage === 'function') {
                    let currentIconStates = {};
                    for (const key of Object.keys(config.iconStates)) {
                        if (config.iconStates[key]) {
                            try {
                                const id = await window.db.saveImage(config.iconStates[key]);
                                currentIconStates[key] = id;
                            } catch (iconErr) {
                                console.warn('[美化预设] 图标恢复失败:', key, iconErr);
                            }
                        }
                    }
                    localStorage.setItem('iconStates', JSON.stringify(currentIconStates));
                }
            } catch (err) {
                console.error('[美化预设] applyThemeConfig 错误:', err);
                throw err;
            }
        }

        refreshThemePresetList();
    }


    // 执行初始化 (接在initApiPresets之后)
    initThemePresets();
    // ==========================================
    // 聊天间距滑块 (全主题通用)
    // ==========================================
    function initChatGapSlider() {
        const themeSelector = document.getElementById('themeSelector');
        if (!themeSelector) return;
        if (document.getElementById('chatGapSection')) return;

        const container = themeSelector.parentElement;
        if (!container) return;

        const section = document.createElement('div');
        section.id = 'chatGapSection';
        section.style.cssText = `
            margin: 16px 0;
            padding: 14px;
            background: #fff;
            border-radius: 14px;
            border: 2px solid #e0e0e0;
        `;

        section.innerHTML = `
            <div style="font-weight:bold; font-size:15px; margin-bottom:12px; display:flex; align-items:center; gap:6px;">
                <span>💬</span><span>聊天气泡间距</span>
                <span style="font-size:10px; color:#999; font-weight:normal; margin-left:auto;">所有主题通用</span>
            </div>
            <div style="display:flex; align-items:center; gap:12px;">
                <span style="font-size:11px; color:#999; flex-shrink:0;">紧凑</span>
                <input type="range" id="chatGapSlider" min="0" max="24" step="1" value="15"
                    style="flex:1; accent-color:#333;">
                <span style="font-size:11px; color:#999; flex-shrink:0;">宽松</span>
                <span id="chatGapValue" style="font-size:13px; font-weight:bold; color:#333; min-width:36px; text-align:right;">15px</span>
            </div>
            <div class="chat-gap-preview" id="chatGapPreview" style="margin-top:10px;">
                <div class="cgp-row left">
                    <div class="cgp-avatar"></div>
                    <div class="cgp-bubble">你好呀 ☺️</div>
                </div>
                <div class="cgp-row right">
                    <div class="cgp-avatar" style="background:#ccc;"></div>
                    <div class="cgp-bubble">嗯嗯！在呢</div>
                </div>
                <div class="cgp-row left">
                    <div class="cgp-avatar"></div>
                    <div class="cgp-bubble">今天天气真好~</div>
                </div>
            </div>
        `;

        // 插到主题选择器后面
        themeSelector.parentElement.insertBefore(section, themeSelector.nextSibling);

        const slider = document.getElementById('chatGapSlider');
        const valueDisplay = document.getElementById('chatGapValue');
        const preview = document.getElementById('chatGapPreview');

        // 读取保存值
        const saved = localStorage.getItem('chatGapSize');
        if (saved !== null) {
            const val = parseInt(saved);
            slider.value = val;
            valueDisplay.textContent = val + 'px';
            document.documentElement.style.setProperty('--chat-gap', val + 'px');
            if (preview) preview.style.gap = val + 'px';
        }

        slider.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            valueDisplay.textContent = val + 'px';
            document.documentElement.style.setProperty('--chat-gap', val + 'px');
            if (preview) preview.style.gap = val + 'px';
        });

        slider.addEventListener('change', (e) => {
            localStorage.setItem('chatGapSize', e.target.value);
        });
    }

    initChatGapSlider();

    // ==========================================
    // 气泡风格选择器 (INS 主题专属)
    // ==========================================
    function initBubbleStyleSelector() {
        const chatGapSection = document.getElementById('chatGapSection');
        if (!chatGapSection) return;
        if (document.getElementById('bubbleStyleSection')) return;

        const section = document.createElement('div');
        section.id = 'bubbleStyleSection';
        section.style.cssText = `
            margin: 16px 0;
            padding: 14px;
            background: #fff;
            border-radius: 14px;
            border: 2px solid #e0e0e0;
        `;

        section.innerHTML = `
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
                <div style="font-weight:bold; font-size:15px; display:flex; align-items:center; gap:6px;">
                    <span>✨</span><span>气泡风格</span>
                </div>
                <span class="bubble-style-ins-only">INS 主题专属</span>
            </div>
            <div style="font-size:12px; color:#888; margin-bottom:12px; line-height:1.5;">
                仅在 INS 主题下生效切换聊天气泡视觉风格。
            </div>
            <div class="bubble-style-grid" id="bubbleStyleGrid">
                <div class="bubble-style-option" data-bs="default">
                    <div class="bubble-style-preview">
                        <div class="bsp-left">你好呀 ☺️</div>
                        <div class="bsp-right">嗯嗯！</div>
                    </div>
                    <div class="bubble-style-name">默认</div>
                    <div class="bubble-style-desc">经典圆润风格</div>
                </div>
                <div class="bubble-style-option" data-bs="wechat">
                    <div class="bubble-style-preview">
                        <div class="bsp-left">在吗？</div>
                        <div class="bsp-right">在的~</div>
                    </div>
                    <div class="bubble-style-name">微信</div>
                    <div class="bubble-style-desc">紧凑方角·无昵称</div>
                </div>
                <div class="bubble-style-option" data-bs="imessage">
                    <div class="bubble-style-preview">
                        <div class="bsp-left">嘿！</div>
                        <div class="bsp-right">Hi~</div>
                    </div>
                    <div class="bubble-style-name">iMessage</div>
                    <div class="bubble-style-desc">无头像·深色渐变</div>
                </div>
                <div class="bubble-style-option" data-bs="telegram">
                    <div class="bubble-style-preview">
                        <div class="bsp-left">收到了</div>
                        <div class="bsp-right">好的 👌</div>
                    </div>
                    <div class="bubble-style-name">电报</div>
                    <div class="bubble-style-desc">小气泡·连续合并</div>
                </div>
            </div>
        `;

        // 插到间距设置后面
        chatGapSection.parentElement.insertBefore(section, chatGapSection.nextSibling);

        // 读取并应用已保存的气泡风格
        const savedBubble = localStorage.getItem('insBubbleStyle') || 'default';
        applyBubbleStyle(savedBubble);

        const grid = document.getElementById('bubbleStyleGrid');
        if (grid) {
            grid.addEventListener('click', (e) => {
                const option = e.target.closest('.bubble-style-option');
                if (!option) return;
                const style = option.dataset.bs;
                if (!style) return;

                grid.querySelectorAll('.bubble-style-option').forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');

                localStorage.setItem('insBubbleStyle', style);
                applyBubbleStyle(style);
            });
        }
    }

    function applyBubbleStyle(style) {
        document.documentElement.removeAttribute('data-bubble');
        if (style && style !== 'default') {
            document.documentElement.setAttribute('data-bubble', style);
        }
        const grid = document.getElementById('bubbleStyleGrid');
        if (grid) {
            grid.querySelectorAll('.bubble-style-option').forEach(opt => {
                opt.classList.toggle('active', opt.dataset.bs === style);
            });
        }
    }

    initBubbleStyleSelector();



    const wallpaperBtn = document.getElementById('wallpaperBtn');
    const wallpaperInput = document.getElementById('wallpaperInput');
    const resetWallpaperBtn = document.getElementById('resetWallpaperBtn');
    const phoneContainer = document.querySelector('.phone-container');

if (wallpaperBtn && wallpaperInput) {
    wallpaperBtn.addEventListener('click', () => wallpaperInput.click());

    wallpaperInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // 显示加载提示
        wallpaperBtn.textContent = '上传中...';
        wallpaperBtn.disabled = true;

        try {
            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    // 压缩图片
                    const bgUrl = await window.Utils.compressImage(e.target.result, 1080, 0.85);

                    // 保存到 IndexedDB
                    const id = await window.db.saveImage(bgUrl);
                    await window.db.saveData('wallpaperId', id);

                    // 应用壁纸
                    applyWallpaper(bgUrl);

                    alert('壁纸设置成功！');
                } catch (err) {
                    alert('壁纸保存失败：' + err.message);
                    console.error('壁纸保存错误:', err);
                } finally {
                    wallpaperBtn.textContent = '更换壁纸';
                    wallpaperBtn.disabled = false;
                }
            };

            reader.onerror = () => {
                alert('文件读取失败');
                wallpaperBtn.textContent = '更换壁纸';
                wallpaperBtn.disabled = false;
            };

            reader.readAsDataURL(file);
        } catch (err) {
            alert('上传失败：' + err.message);
            console.error(err);
            wallpaperBtn.textContent = '更换壁纸';
            wallpaperBtn.disabled = false;
        }
    });
}

    if (resetWallpaperBtn) resetWallpaperBtn.addEventListener('click', async () => { 
        await window.db.deleteData('wallpaperId');
        phoneContainer.style.backgroundImage = ''; 
    });
function applyWallpaper(url) {
    if (!url) return;

    const phoneContainer = document.querySelector('.phone-container');
    if (!phoneContainer) {
        console.error('找不到 .phone-container 元素');
        return;
    }

    phoneContainer.style.backgroundImage = `url(${url})`;
    phoneContainer.style.backgroundSize = 'cover';
    phoneContainer.style.backgroundPosition = 'center';
    phoneContainer.style.backgroundRepeat = 'no-repeat';

    console.log('壁纸已应用');
}


    const styleOptions = document.querySelectorAll('.style-option');
    styleOptions.forEach(option => {
        option.addEventListener('click', () => {
            styleOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            const style = option.dataset.style;
            localStorage.setItem('squeezeStyle', style);
            applySqueezeStyle(style);
        });
    });
    function applySqueezeStyle(style) {
        if (!squeezeWidget) return;
        squeezeWidget.classList.remove('rabbit', 'cat', 'box');
        if (style !== 'default') squeezeWidget.classList.add(style);
    }

    const customCssInput = document.getElementById('customCssInput');
    const applyCssBtn = document.getElementById('applyCssBtn');
    if (applyCssBtn) {
        applyCssBtn.addEventListener('click', () => {
            const css = customCssInput.value;
            localStorage.setItem('customCss', css);
            let customStyleTag = document.getElementById('custom-css-style');
            if (!customStyleTag) {
                customStyleTag = document.createElement('style');
                customStyleTag.id = 'custom-css-style';
                document.head.appendChild(customStyleTag);
            }
            customStyleTag.textContent = css;
            alert('CSS 已应用');
        });
    }
    // ==========================================
    // 字体设置
    // ==========================================
    const applyFontBtn = document.getElementById('applyFontBtn');
    const resetFontBtn = document.getElementById('resetFontBtn');
    const fontPreview = document.getElementById('fontPreview');

    function applyCustomFont(fontUrl, fontName) {
        // 移除之前的自定义字体元素
        const oldLink = document.getElementById('custom-font-link');
        if (oldLink) oldLink.remove();
        const oldFace = document.getElementById('custom-font-face');
        if (oldFace) oldFace.remove();
        const oldApply = document.getElementById('custom-font-apply');
        if (oldApply) oldApply.remove();

        if (!fontUrl || !fontName) return;

        // 判断是 CSS 链接还是字体文件直链
        const isCssLink = fontUrl.includes('.css') ||
                          fontUrl.includes('fonts.googleapis.com') ||
                          fontUrl.includes('fonts.font.im') ||
                          fontUrl.includes('fonts.loli.net');

        if (isCssLink) {
            // CSS 链接方式（如 Google Fonts）
            const link = document.createElement('link');
            link.id = 'custom-font-link';
            link.rel = 'stylesheet';
            link.href = fontUrl;
            document.head.appendChild(link);
        } else {
            // 字体文件直链方式（.woff2 / .ttf / .otf 等）
            const faceStyle = document.createElement('style');
            faceStyle.id = 'custom-font-face';
            faceStyle.textContent = `
                @font-face {
                    font-family: '${fontName}';
                    src: url('${fontUrl}');
                    font-display: swap;
                }
            `;
            document.head.appendChild(faceStyle);
        }

        // 全局应用字体（排除图标字体）
        const applyStyle = document.createElement('style');
        applyStyle.id = 'custom-font-apply';
        applyStyle.textContent = `
            *:not(.fa):not(.fas):not(.far):not(.fab):not(.fal):not(.fad):not(.material-icons):not([class*="icon"]):not([class*="Icon"]),
            *:not(.fa):not(.fas):not(.far):not(.fab):not(.fal):not(.fad):not(.material-icons):not([class*="icon"]):not([class*="Icon"])::before,
            *:not(.fa):not(.fas):not(.far):not(.fab):not(.fal):not(.fad):not(.material-icons):not([class*="icon"]):not([class*="Icon"])::after {
                font-family: '${fontName}', sans-serif !important;
            }
        `;
        document.head.appendChild(applyStyle);

    }

    if (applyFontBtn) {
        applyFontBtn.addEventListener('click', () => {
            const fontUrl = document.getElementById('customFontUrl').value.trim();
            const fontName = document.getElementById('customFontName').value.trim();

            if (!fontUrl) {
                alert('请输入字体 URL');
                return;
            }
            if (!fontName) {
                alert('请输入字体名称（font-family）');
                return;
            }

            // 清除本地文件字体
            window.db.deleteData('customFontData').then(() => {
                const fontFileNameSpan = document.getElementById('fontFileName');
                if (fontFileNameSpan) fontFileNameSpan.textContent = '';
                
                // 保存 URL 配置
                localStorage.setItem('customFontUrl', fontUrl);
                localStorage.setItem('customFontName', fontName);

                // 应用字体
                applyCustomFont(fontUrl, fontName);

                // 显示预览
                if (fontPreview) {
                    fontPreview.style.display = 'block';
                    fontPreview.style.fontFamily = `'${fontName}', sans-serif`;
                }

                alert('字体已应用！');
            });
        });
    }

    // 字体文件上传处理
    const fontFileBtn = document.getElementById('fontFileBtn');
    const fontFileInput = document.getElementById('fontFileInput');
    const fontFileNameSpan = document.getElementById('fontFileName');

    if (fontFileBtn && fontFileInput) {
        fontFileBtn.addEventListener('click', () => fontFileInput.click());
        fontFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            if (file.size > 10 * 1024 * 1024) { // 10MB limit
                alert('字体文件过大，请使用小于 10MB 的文件');
                return;
            }

            const reader = new FileReader();
            reader.onload = async (event) => {
                const fontData = event.target.result;
                try {
                    // 保存到 IndexedDB
                    await window.db.saveData('customFontData', fontData);
                    
                    // 清除 URL 配置，优先使用本地文件
                    localStorage.removeItem('customFontUrl');
                    localStorage.removeItem('customFontName');
                    const urlInput = document.getElementById('customFontUrl');
                    const nameInput = document.getElementById('customFontName');
                    if (urlInput) urlInput.value = '';
                    if (nameInput) nameInput.value = '';

                    // 应用字体
                    applyCustomFont(fontData, 'CustomUploadedFont');
                    
                    if (fontFileNameSpan) fontFileNameSpan.textContent = file.name;
                    if (fontPreview) {
                        fontPreview.style.display = 'block';
                        fontPreview.style.fontFamily = `'CustomUploadedFont', sans-serif`;
                    }
                    
                    alert('本地字体已应用！');
                } catch (err) {
                    console.error('字体保存失败:', err);
                    alert('字体应用失败，请重试');
                }
            };
            reader.readAsDataURL(file);
        });
    }

    if (resetFontBtn) {
        resetFontBtn.addEventListener('click', async () => {
            localStorage.removeItem('customFontUrl');
            localStorage.removeItem('customFontName');
            await window.db.deleteData('customFontData');

            // 移除自定义字体元素
            const oldLink = document.getElementById('custom-font-link');
            if (oldLink) oldLink.remove();
            const oldFace = document.getElementById('custom-font-face');
            if (oldFace) oldFace.remove();
            const oldApply = document.getElementById('custom-font-apply');
            if (oldApply) oldApply.remove();

            // 清空输入框
            const urlInput = document.getElementById('customFontUrl');
            const nameInput = document.getElementById('customFontName');
            if (urlInput) urlInput.value = '';
            if (nameInput) nameInput.value = '';
            if (fontFileNameSpan) fontFileNameSpan.textContent = '';

            // 隐藏预览
            if (fontPreview) fontPreview.style.display = 'none';

            alert('已恢复默认字体');
        });
    }

    // 监听外观滑块变化
    const sliders = [
        { id: 'fontSizeSlider', var: '--base-font-size', unit: 'px', key: 'fontSize' },
        { id: 'borderWidthSlider', var: '--global-border-width', unit: 'px', key: 'borderWidth' },
        { id: 'squeezeOpacitySlider', var: '--squeeze-opacity', unit: '', key: 'squeezeOpacity', format: v => Math.round(v*100) + '%' },
        { id: 'todoOpacitySlider', var: '--todo-opacity', unit: '', key: 'todoOpacity', format: v => Math.round(v*100) + '%' },
        { id: 'borderOpacitySlider', var: '--border-opacity', unit: '', key: 'borderOpacity', format: v => Math.round(v*100) + '%' }
    ];

    sliders.forEach(item => {
        const slider = document.getElementById(item.id);
        const valueDisplay = document.getElementById(item.id.replace('Slider', 'Value'));
        
        if (slider) {
            slider.addEventListener('input', (e) => {
                const val = e.target.value;
                document.documentElement.style.setProperty(item.var, val + item.unit);
                if (valueDisplay) {
                    valueDisplay.textContent = item.format ? item.format(val) : (val + item.unit);
                }
            });

            slider.addEventListener('change', (e) => {
                const currentSettings = JSON.parse(localStorage.getItem('appearanceSettings') || '{}');
                currentSettings[item.key] = parseFloat(e.target.value);
                localStorage.setItem('appearanceSettings', JSON.stringify(currentSettings));
            });
        }
    });

    // ==========================================
    // 清除全部数据
    // ==========================================
    const clearAllDataBtn = document.getElementById('clearAllDataBtn');
    if (clearAllDataBtn) {
        clearAllDataBtn.addEventListener('click', async () => {
            if (!confirm('⚠️ 确定要清除所有数据吗？\n\n这将删除：\n• 所有聊天记录和好友\n• 所有应用数据（QQ / Twitter / Ins 等）\n• 所有图片、头像、壁纸\n• 所有设置和 API 配置\n• 所有备份和缓存\n\n此操作不可撤销！')) return;
            if (!confirm('再次确认：真的要永久删除全部数据吗？\n\n删除后无法恢复！')) return;

            try {
                     // 1. 清除 localStorage（保留激活码）
                const activationBackup = localStorage.getItem('site_activation_status');
                const deviceIdBackup = localStorage.getItem('site_device_id');
                localStorage.clear();
                if (activationBackup) localStorage.setItem('site_activation_status', activationBackup);
                if (deviceIdBackup) localStorage.setItem('site_device_id', deviceIdBackup);


                // 2. 清除 IndexedDB
                try {
                    // 先关闭当前连接
                    if (window.db && window.db.db) {
                        window.db.db.close();
                    }

                    if (indexedDB.databases) {
                        // 现代浏览器：枚举并删除所有数据库
                        const databases = await indexedDB.databases();
                        for (const dbInfo of databases) {
                            indexedDB.deleteDatabase(dbInfo.name);
                            console.log('已删除数据库:', dbInfo.name);
                        }
                    } else {
                        // 兼容方案：删除已知的数据库名
                        indexedDB.deleteDatabase('AIPhoneDB');
                        indexedDB.deleteDatabase('ai-phone-db');
                    }
                } catch (dbErr) {
                    console.warn('IndexedDB 清除部分失败:', dbErr);
                }

                // 3. 清除 sessionStorage
                sessionStorage.clear();

                alert('所有数据已清除页面将刷新。');
                location.reload();

            } catch (err) {
                alert('清除失败：' + err.message);
                console.error('清除数据错误:', err);
            }
        });
    }

    const appListContainer = document.getElementById('appList');
    const iconInput = document.getElementById('iconInput');
    let currentEditingIcon = null;
function renderAppList() {
    __systemPerf.appListDirty = false;
    if (!appListContainer) return;
    appListContainer.innerHTML = '';

    // ★★★ 固定高度 + 强制滚动解决图标显示不全 ★★★
    appListContainer.setAttribute('style', `
        max-height: 260px !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch !important;
        display: flex !important;
        flex-wrap: wrap !important;
        gap: 10px !important;
        padding: 8px 4px !important;
        border: 1px solid #eee !important;
        border-radius: 12px !important;
        background: #fafafa !important;
    `);

    const allApps = document.querySelectorAll('.app-icon .app-icon-inner');
    allApps.forEach((inner, index) => {
        let name = 'App ' + (index + 1);
        const parent = inner.parentElement;
        const span = parent.querySelector('span');
        if (span) name = span.textContent;
        else if (inner.closest('.dock-bar')) name = 'Dock App ' + (index + 1);

        const div = document.createElement('div');
        div.className = 'app-item-setting';
        div.setAttribute('style', `
            display: flex !important;
            align-items: center !important;
            gap: 10px !important;
            padding: 8px 10px !important;
            background: #fff !important;
            border-radius: 10px !important;
            border: 1.5px solid #e0e0e0 !important;
            cursor: pointer !important;
            width: 100% !important;
            box-sizing: border-box !important;
            flex-shrink: 0 !important;
        `);

        const img = inner.querySelector('img');
        let preview = '';
        if(img) preview = `<img src="${img.src}" style="width:40px;height:40px;object-fit:cover;border-radius:10px;flex-shrink:0;">`;

        div.innerHTML = `${preview}<span style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${name}</span>`;
        div.addEventListener('click', () => { currentEditingIcon = inner; iconInput.click(); });
        appListContainer.appendChild(div);
    });
}


    if (iconInput) {
        iconInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file && currentEditingIcon) {
                const reader = new FileReader();
                reader.onload = async (e) => {
                    try {
                        const compressed = await window.Utils.compressImage(e.target.result, 200, 0.8);
                        // Update img src directly
                        const img = currentEditingIcon.querySelector('img');
                        if(img) img.src = compressed;
                        else currentEditingIcon.innerHTML = `<img src="${compressed}">`;
                        
                        saveIconState(currentEditingIcon, compressed);
                        __systemPerf.appListDirty = true;
                        renderAppList();
                                                // ★ 同步到 INS 主题图标
                        if (document.documentElement.dataset.theme === 'ins') {
                            const allDefaultApps = Array.from(document.querySelectorAll('.app-icon .app-icon-inner'));
                            const changedIndex = allDefaultApps.indexOf(currentEditingIcon);
                            if (changedIndex !== -1) {
                                // 找到这个 default 图标对应的 app id
                                const parentIcon = currentEditingIcon.closest('.app-icon');
                                if (parentIcon) {
                                    const appId = parentIcon.id || parentIcon.dataset.app;
                                    if (appId) {
                                        // 在 ins 图标中找到 data-trigger 匹配的图标
                                        document.querySelectorAll('.ins-app-icon').forEach(insIcon => {
                                            const trigger = insIcon.dataset.trigger;
                                            if (trigger === appId || trigger === parentIcon.id) {
                                                const insBox = insIcon.querySelector('.ins-icon-box');
                                                if (insBox) {
                                                    insBox.style.backgroundImage = `url(${compressed})`;
                                                }
                                            }
                                        });
                                    }
                                }
                            }
                        }

                    } catch (err) {
                        console.error('Icon save failed', err);
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }
    async function saveIconState(innerElement, src) {
        const allApps = Array.from(document.querySelectorAll('.app-icon .app-icon-inner'));
        const index = allApps.indexOf(innerElement);
        if (index !== -1) {
            const id = await window.db.saveImage(src);
            const iconStates = JSON.parse(localStorage.getItem('iconStates') || '{}');
            iconStates[index] = id;
            localStorage.setItem('iconStates', JSON.stringify(iconStates));
        }
    }

    // ▼▼▼ 请将原本的代码替换成以下增强后的加载函数 ▼▼▼
    async function loadIconStates() {
        // 第一步：严谨地等待本地IndexedDB数据库启动完毕防止异步拉取落空
        if (window.db && typeof window.db.ready !== 'undefined') {
            try {
                await Promise.race([
                    window.db.ready,
                    new Promise((_, reject) => setTimeout(() => reject('timeout'), 3000))
                ]);
            } catch (e) {
                console.warn('数据库准备超时跳过加载拦截。');
            }
        }

        const iconStates = JSON.parse(localStorage.getItem('iconStates') || '{}');
        const allApps = document.querySelectorAll('.app-icon .app-icon-inner');
        const keys = Object.keys(iconStates);

        // 串行加载避免并发 IndexedDB 读取导致 CPU 峰值
        for (let i = 0; i < keys.length; i++) {
            const index = keys[i];
            if (!allApps[index]) continue;

            try {
                const data = await window.db.getImage(iconStates[index]);
                if (!data) continue;

                // 第二步：恢复默认主题的应用图标
                const img = allApps[index].querySelector('img');
                if (img) {
                    img.src = data;
                } else {
                    allApps[index].innerHTML = `<img src="${data}">`;
                }

                // 第三步：强制覆盖并同步到诸如 INS 等需要背景图展现的其他主题
                const parentIcon = allApps[index].closest('.app-icon');
                if (parentIcon) {
                    const appId = parentIcon.id || parentIcon.dataset.app;
                    if (appId) {
                        document.querySelectorAll('.ins-app-icon').forEach(insIcon => {
                            const trigger = insIcon.dataset.trigger;
                            if (trigger === appId || trigger === parentIcon.id) {
                                const insBox = insIcon.querySelector('.ins-icon-box');
                                if (insBox) {
                                    insBox.style.backgroundImage = `url(${data})`;
                                }
                            }
                        });
                    }
                }
            } catch (err) {
                console.warn('[loadIconStates] 图标加载失败:', index, err);
            }
        }

    }
    // ▲▲▲ 替换到上方此行为止 ▲▲▲



    const activityFrequency = document.getElementById('activityFrequency');
    if (activityFrequency) {
        activityFrequency.addEventListener('change', (e) => {
            const val = parseInt(e.target.value);
            localStorage.setItem('activityFrequency', val);
            setupActivityTimer(val);
            // 同步更新离线追踪（频率为0时停止所有后台任务）
            if (typeof startOfflineTracking === 'function') startOfflineTracking();
        });
    }




let activityWorker = null;


if (window.PerformanceManager && typeof window.PerformanceManager.init === 'function') {
    window.PerformanceManager.init();
}


let notificationProcessTimer = null;

function startNotificationProcessor() {
    const activityFrequency = parseInt(localStorage.getItem('activityFrequency') || '0');
    const notificationsEnabled = localStorage.getItem('notificationsEnabled') === 'true';
    if (activityFrequency > 0 || notificationsEnabled) {
        window.UnifiedTimer.register('notifications', window.System.processNotifications, 180000);
    }
}

function stopNotificationProcessor() {
    window.UnifiedTimer.unregister('notifications');
}



// 3. Web Worker 独立线程定时器 (老板专属防挂起防罢工底层线程)
// ==========================================
// Web Worker 按需创建（频率为0时不创建不耗电）
// ==========================================


function createActivityWorker() {
    if (activityWorker) return activityWorker;

    const workerCode = `
        let timer = null;
        self.onmessage = function(e) {
            if (e.data.action === 'start') {
                if (timer) clearInterval(timer);
                timer = setInterval(() => { self.postMessage('trigger'); }, e.data.interval);
            } else if (e.data.action === 'stop') {
                if (timer) { clearInterval(timer); timer = null; }
            }
        };
    `;
    const workerBlob = new Blob([workerCode], { type: 'application/javascript' });
    activityWorker = new Worker(URL.createObjectURL(workerBlob));

    activityWorker.onmessage = function(e) {
        if (e.data === 'trigger' && typeof triggerRandomActivity === 'function') {
            console.log('[后台活动] Worker 线程触发活动');
            triggerRandomActivity();
        }
    };

    console.log('[后台活动] Worker 线程已创建');
    return activityWorker;
}

function destroyActivityWorker() {
    if (activityWorker) {
        activityWorker.postMessage({ action: 'stop' });
        activityWorker.terminate();
        activityWorker = null;
        console.log('[后台活动] Worker 线程已销毁释放资源');
    }
}

function setupActivityTimer(minutes) {
    const mins = parseInt(minutes);
    if (mins <= 0) {
        __systemPerf.activityFrequencyMinutes = 0;
        console.log('活动频率为 0，不创建后台线程零耗电');
        destroyActivityWorker();
        return;
    }
    if (__systemPerf.activityFrequencyMinutes === mins && activityWorker) {
        console.log(`活动线程频率未变化，继续保持每 ${mins} 分钟一次`);
        return;
    }
    __systemPerf.activityFrequencyMinutes = mins;
    const worker = createActivityWorker();
    console.log(`启动后台活动线程：每 ${mins} 分钟生成一次事件`);
    worker.postMessage({ action: 'start', interval: mins * 60 * 1000 });
}


    
async function triggerRandomActivity() {
    // 检查活动频率设置
    const activityFrequency = parseInt(localStorage.getItem('activityFrequency') || '0');

    // 如果频率为 0，不生成任何活动
    if (activityFrequency === 0) {
        console.log('活动频率为 0，跳过活动生成');
        return;
    }

    // 随机选择一个应用触发活动
    const apps = ['qq', 'twitter', 'instagram', 'couple', 'forum', 'cw'];
    const app = apps[Math.floor(Math.random() * apps.length)];

    console.log(`[活动生成] 触发 ${app} 的后台活动（频率：${activityFrequency} 分钟）`);

    try {
        if (app === 'qq' && window.QQApp) {
            await window.QQApp.triggerRandomActivity();
        } else if (app === 'twitter' && window.TwitterApp) {
            await window.TwitterApp.generateActivity();
        } else if (app === 'instagram' && window.InstagramApp) {
            await window.InstagramApp.generateActivity();
        } else if (app === 'couple' && window.CoupleApp) {
            await window.CoupleApp.triggerRandomActivity();
        } else if (app === 'forum' && window.ForumApp) {
            await window.ForumApp.generateActivity();
        } else if (app === 'cw' && window.CWApp) {
            await window.CWApp.generateActivity();
        }
    } catch (e) {
        console.error('[活动生成] 错误:', e);
    }
}


// ==========================================
// World Catch-up System (Offline Simulation)
// ==========================================
let _catchUpWorldRunning = false;
async function catchUpWorld() {
    // 执行锁防止重复调用
    if (_catchUpWorldRunning) {
        console.log('[catchUpWorld] 已在执行中跳过');
        return;
    }
    _catchUpWorldRunning = true;

    try {
    // 检查活动频率设置
    const activityFrequency = parseInt(localStorage.getItem('activityFrequency') || '0');


    // 如果频率为 0，完全禁用离线推演
    if (activityFrequency === 0) {
        console.log('活动频率为 0，跳过离线推演');
        localStorage.setItem('lastActiveTime', Date.now());
        return;
    }

    const lastActive = parseInt(localStorage.getItem('lastActiveTime') || Date.now());
    const now = Date.now();
    const diffMinutes = Math.floor((now - lastActive) / 60000);

    // 更新最后活跃时间
    localStorage.setItem('lastActiveTime', now);

    // 根据活动频率计算是否需要推演
    // 例如：如果设置 10 分钟只有离线超过 10 分钟才推演
    const minOfflineTime = Math.max(activityFrequency, 5); // 最少 5 分钟

    if (diffMinutes < minOfflineTime) {
        console.log(`离线时间 ${diffMinutes} 分钟未达到推演阈值 ${minOfflineTime} 分钟`);
        return;
    }

    const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');
    if (!apiConfig.chatApiKey) {
        console.log('未配置 API，跳过离线推演');
        return;
    }

    console.log(`开始离线推演：离线 ${diffMinutes} 分钟活动频率设置 ${activityFrequency} 分钟`);

    // 显示通知
    window.System.showNotification('系统', '正在同步离线消息...', null);

    const qqData = (window.getSharedData('qq_data') || JSON.parse('{"friends":[]}'));
    const friends = qqData.friends;
    if (friends.length === 0) {
        console.log('没有好友数据跳过推演');
        return;
    }

    // 获取全局上下文
    const globalContext = window.MemoryManager.getGlobalContext();
    const charStatus = globalContext.characterStatus;

    // 根据活动频率调整活跃好友数量
    // 频率越高生成的事件越多
    const maxActiveFriends = Math.min(Math.ceil(activityFrequency / 10), 5);

    const activeFriends = friends.filter(f => {
        // 随机选择活跃的好友
        return Math.random() > 0.5;
    }).slice(0, maxActiveFriends);

    if (activeFriends.length === 0) {
        console.log('没有活跃好友跳过推演');
        return;
    }

    const friendsDesc = activeFriends.map(f => {
        const status = charStatus[f.id] ? charStatus[f.id].status : '未知';
        return `${f.name} (人设:${f.persona}, 状态:${status})`;
    }).join('\n');

    // 根据离线时间和活动频率计算事件数量
    const eventCount = Math.min(
        Math.ceil(diffMinutes / activityFrequency), // 根据频率计算
        10 // 最多 10 个事件
    );

    const prompt = `用户离线了 ${diffMinutes} 分钟。
当前时间: ${new Date().toLocaleString()}
活跃角色:\n${friendsDesc}

根据用户设置的活动频率 ${activityFrequency} 分钟推演这段时间内发生的事情。

要求：
1. 基于角色人设和状态生成真实的社交活动。
2. 生成 ${eventCount} 个左右的事件（不要太多也不要太少）。
3. 事件类型：
   - QQ消息 (type: "qq_msg", from: "角色名", content: "内容")
   - 未接来电 (type: "missed_call", from: "角色名")
   - 推特/Ins动态 (type: "post", platform: "twitter/instagram", from: "角色名", content: "内容")
   - 朋友圈点赞/评论 (type: "interaction", platform: "qq_moment", from: "角色名", content: "点赞/评论内容")

返回 JSON 数组:
[
    {"type": "qq_msg", "from": "角色A", "content": "你在干嘛？"},
    {"type": "missed_call", "from": "角色B"},
    {"type": "post", "platform": "twitter", "from": "角色C", "content": "今天天气真好"}
]`;

    try {
        const res = await window.API.callAI(prompt, apiConfig);
        let events = window.Utils.safeParseJSON(res) || [];

        console.log(`生成了 ${events.length} 个离线事件`);

        if (events.length > 0) {
            for (const evt of events) {
                const friend = friends.find(f => f.name === evt.from);
                if (!friend) continue;

                // 计算事件时间（分散在离线时间段内）
                const eventTime = Date.now() - Math.floor(Math.random() * diffMinutes * 60000);

                if (evt.type === 'qq_msg') {
                    if (window.QQApp) {
                        window.QQApp.store.update(d => {
                            if (!d.messages[friend.id]) d.messages[friend.id] = [];
                            d.messages[friend.id].push({
                                id: Date.now() + Math.random(),
                                senderId: friend.id,
                                senderName: friend.name,
                                content: evt.content,
                                type: 'text',
                                timestamp: eventTime,
                                status: 'normal'
                            });
                        });
                        window.System.showNotification(friend.name, evt.content, friend.avatar, `chat:${friend.id}`);
                    }
                } else if (evt.type === 'missed_call') {
                    if (window.QQApp) {
                        window.QQApp.store.update(d => {
                            if (!d.messages[friend.id]) d.messages[friend.id] = [];
                            d.messages[friend.id].push({
                                id: Date.now() + Math.random(),
                                senderId: friend.id,
                                senderName: friend.name,
                                content: '未接来电',
                                type: 'system_card',
                                subType: 'call',
                                timestamp: eventTime,
                                status: 'normal'
                            });
                        });
                        window.System.showNotification(friend.name, '未接来电', friend.avatar, `chat:${friend.id}`);
                    }
                } else if (evt.type === 'post') {
                    if (evt.platform === 'twitter' && window.TwitterApp) {
                        window.TwitterApp.store.update(d => {
                            d.tweets.unshift({
                                id: window.Utils.generateId('tweet'),
                                accountId: 'ai_generated',
                                isAI: true,
                                aiName: friend.name,
                                aiHandle: '@' + friend.id,
                                aiAvatar: friend.avatar,
                                text: evt.content,
                                time: eventTime,
                                likes: 0, retweets: 0, replies: 0, comments: []
                            });
                        });
                        window.System.showNotification('Twitter', `${friend.name} 发布了新推文`, null, 'twitterApp');
                    } else if (evt.platform === 'instagram' && window.InstagramApp) {
                        window.InstagramApp.store.update(d => {
                            d.posts.push({
                                id: window.Utils.generateId('ig'),
                                userId: 'ai_generated',
                                username: friend.name,
                                avatar: friend.avatar,
                                image: window.Utils.generateDefaultImage(evt.content),
                                caption: evt.content,
                                likes: 0,
                                time: eventTime,
                                comments: [],
                                filter: 'none'
                            });
                        });
                        window.System.showNotification('Instagram', `${friend.name} 发布了新帖子`, null, 'instagramApp');
                    }
                } else if (evt.type === 'interaction' && evt.platform === 'qq_moment') {
                    if (window.QQApp) {
                        const qqData = window.QQApp.store.get();
                        const userMoments = qqData.moments.filter(m => m.userId === 'user');
                        if (userMoments.length > 0) {
                            const m = userMoments[0];
                            window.QQApp.store.update(d => {
                                const moment = d.moments.find(x => x.id === m.id);
                                if (moment) {
                                    if (evt.content.includes('点赞')) {
                                        if (!moment.likes) moment.likes = [];
                                        if (!moment.likes.find(l => l.name === friend.name)) {
                                            moment.likes.push({name: friend.name});
                                        }
                                    } else {
                                        if (!moment.comments) moment.comments = [];
                                        moment.comments.push({name: friend.name, content: evt.content});
                                    }
                                }
                            });
                            window.System.showNotification(friend.name, evt.content, friend.avatar, 'qqApp');
                        }
                    }
                }
            }

            // 刷新 UI
            if (window.QQApp && document.getElementById('qqApp').style.display !== 'none') {
                window.QQApp.renderChatList();
                if(document.getElementById('tab-moments')?.classList.contains('active')) {
                    window.QQApp.renderMoments();
                }
            }

            // 显示完成通知
            setTimeout(() => {
                window.System.showNotification('系统', `已同步 ${events.length} 条离线消息`, null);
            }, 1000);
        } else {
            console.log('AI 未生成任何事件');
        }
    } catch (e) {
        console.error('离线推演失败:', e);
    }

    } finally {
        _catchUpWorldRunning = false;
    }
}


    // Track visibility and activity（仅在活动频率>0时启用否则零开销）
    let lastActiveTimer = null;

    let _offlineTrackingInitialized = false;

    function startOfflineTracking() {
        const freq = parseInt(localStorage.getItem('activityFrequency') || '0');
        if (freq <= 0) {
            console.log('[离线推演] 活动频率为0，不启用离线追踪');
            if (lastActiveTimer) { clearInterval(lastActiveTimer); lastActiveTimer = null; }
            return;
        }

        // visibilitychange 已合并到统一监听器中此处不再单独绑定
        __systemPerf.offlineTrackingBound = true;


        // Initial check：只在首次启用时立即推演，避免每次改设置都重复跑一遍
        if (!__systemPerf.offlineCatchUpRan) {
            __systemPerf.offlineCatchUpRan = true;
            catchUpWorld();
        }

        // Save time periodically
        window.UnifiedTimer.register('offlineTracking', () => {
            localStorage.setItem('lastActiveTime', Date.now());
        }, 300000);

    }

    startOfflineTracking();

    // ★★★ 统一 visibilitychange 监听器（合并所有分散逻辑减少事件处理开销） ★★★
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            // === 页面不可见：停止统一定时器 ===
            window.UnifiedTimer.stop();
            destroyActivityWorker();

            if (__systemPerf._visTimer1) { clearTimeout(__systemPerf._visTimer1); __systemPerf._visTimer1 = null; }
            if (__systemPerf._visTimer2) { clearTimeout(__systemPerf._visTimer2); __systemPerf._visTimer2 = null; }
            if (__systemPerf._visTimer3) { clearTimeout(__systemPerf._visTimer3); __systemPerf._visTimer3 = null; }
            localStorage.setItem('lastActiveTime', Date.now());

        } else {
            // === 页面恢复可见 ===
            updateClock();
            document.body.style.overflow = '';
            document.body.classList.remove('modal-open');

            if (__systemPerf._visTimer1) clearTimeout(__systemPerf._visTimer1);
            if (__systemPerf._visTimer2) clearTimeout(__systemPerf._visTimer2);
            if (__systemPerf._visTimer3) clearTimeout(__systemPerf._visTimer3);

            // 立即重启统一定时器
            window.UnifiedTimer.start();

            // 延迟 1 秒：中等负载
            __systemPerf._visTimer1 = setTimeout(() => {
                __systemPerf._visTimer1 = null;
                if (document.visibilityState !== 'visible') return;
                checkAndArchiveTodos();
            }, 1000);

            // 延迟 2.5 秒：Worker
            __systemPerf._visTimer2 = setTimeout(() => {
                __systemPerf._visTimer2 = null;
                if (document.visibilityState !== 'visible') return;
                const freq = parseInt(localStorage.getItem('activityFrequency') || '0');
                if (freq > 0) setupActivityTimer(freq);
            }, 2500);

            // 延迟 4 秒：离线推演
            __systemPerf._visTimer3 = setTimeout(() => {
                __systemPerf._visTimer3 = null;
                if (document.visibilityState !== 'visible') return;
                catchUpWorld();
            }, 4000);
        }
    });




    const notificationToggle = document.getElementById('notificationToggle');
    if (notificationToggle) {
        notificationToggle.addEventListener('change', (e) => {
            if (e.target.checked) {
                Notification.requestPermission().then(permission => {
                    if (permission !== 'granted') { e.target.checked = false; alert('需要允许通知权限才能开启此功能'); }
                    else localStorage.setItem('notificationsEnabled', 'true');
                });
            } else localStorage.setItem('notificationsEnabled', 'false');
        });
    }

    const backupBtn = document.getElementById('backupBtn');
    const restoreBtn = document.getElementById('restoreBtn');
    const restoreInput = document.getElementById('restoreInput');
    if (backupBtn) {
        backupBtn.addEventListener('click', async () => {
            const progressDiv = document.getElementById('backupProgress');
            const progressText = document.getElementById('backupProgressText');
            if (progressDiv) progressDiv.style.display = 'block';
            if (progressText) progressText.textContent = '正在收集 localStorage 数据...';
            backupBtn.disabled = true;

            try {
                // ===== 1. 导出所有 localStorage =====
                const localStorageData = {};
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    localStorageData[key] = localStorage.getItem(key);
                }

                // ===== 2. 导出所有 IndexedDB 数据（头像、壁纸等） =====
                if (progressText) progressText.textContent = '正在导出图片和媒体数据...';
                let indexedDBData = {};

                try {
                    if (window.db && window.db.db) {
                        // 直接访问 db 实例
                        const idb = window.db.db;
                        const storeNames = Array.from(idb.objectStoreNames);

                        for (const storeName of storeNames) {
                            const entries = await new Promise((resolve, reject) => {
                                const tx = idb.transaction(storeName, 'readonly');
                                const store = tx.objectStore(storeName);
                                const items = [];
                                const req = store.openCursor();
                                req.onsuccess = (e) => {
                                    const cursor = e.target.result;
                                    if (cursor) {
                                        items.push({ key: cursor.key, value: cursor.value });
                                        cursor.continue();
                                    } else {
                                        resolve(items);
                                    }
                                };
                                req.onerror = () => reject(req.error);
                            });
                                                       // ★★★ 处理 Blob 对象转为 base64 以便 JSON 序列化 ★★★
                            for (const entry of entries) {
                                if (entry.value) {
                                    for (const prop of Object.keys(entry.value)) {
                                        if (entry.value[prop] instanceof Blob) {
                                            const base64 = await new Promise((resolve, reject) => {
                                                const reader = new FileReader();
                                                reader.onloadend = () => resolve(reader.result);
                                                reader.onerror = reject;
                                                reader.readAsDataURL(entry.value[prop]);
                                            });
                                            entry.value[prop] = base64;
                                            entry.value._blobFields = entry.value._blobFields || [];
                                            entry.value._blobFields.push(prop);
                                        }
                                    }
                                }
                            }
                            indexedDBData[storeName] = entries;

                        }
                    } else if (indexedDB.databases) {
                        // 通过 databases() API 枚举
                        const databases = await indexedDB.databases();
                        for (const dbInfo of databases) {
                            const db = await new Promise((resolve, reject) => {
                                const req = indexedDB.open(dbInfo.name, dbInfo.version);
                                req.onsuccess = () => resolve(req.result);
                                req.onerror = () => reject(req.error);
                            });

                            const dbExport = {};
                            const storeNames = Array.from(db.objectStoreNames);

                            for (const storeName of storeNames) {
                                const entries = await new Promise((resolve, reject) => {
                                    const tx = db.transaction(storeName, 'readonly');
                                    const store = tx.objectStore(storeName);
                                    const items = [];
                                    const req = store.openCursor();
                                    req.onsuccess = (e) => {
                                        const cursor = e.target.result;
                                        if (cursor) {
                                            items.push({ key: cursor.key, value: cursor.value });
                                            cursor.continue();
                                        } else {
                                            resolve(items);
                                        }
                                    };
                                    req.onerror = () => reject(req.error);
                                });
                                dbExport[storeName] = entries;
                            }

                            indexedDBData[dbInfo.name] = dbExport;
                            db.close();
                        }
                    }
                } catch (dbErr) {
                    console.warn('IndexedDB 导出部分失败:', dbErr);
                }

                // ===== 3. 组装完整备份数据 =====
                if (progressText) progressText.textContent = '正在打包文件...';

                const fullBackup = {
                    version: 2,
                    timestamp: Date.now(),
                    date: new Date().toISOString(),
                    localStorage: localStorageData,
                    indexedDB: indexedDBData
                };

                const jsonStr = JSON.stringify(fullBackup);
                const blob = new Blob([jsonStr], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `ai-phone-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);

                const sizeMB = (jsonStr.length / (1024 * 1024)).toFixed(2);
                if (progressText) progressText.textContent = `导出完成！文件大小: ${sizeMB} MB`;
                setTimeout(() => {
                    if (progressDiv) progressDiv.style.display = 'none';
                }, 3000);

            } catch (err) {
                alert('备份导出失败：' + err.message);
                console.error('备份错误:', err);
                if (progressDiv) progressDiv.style.display = 'none';
            } finally {
                backupBtn.disabled = false;
            }
        });
    }

    if (restoreBtn && restoreInput) {
        restoreBtn.addEventListener('click', () => restoreInput.click());
        restoreInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            if (!confirm('导入备份将覆盖当前所有数据确定继续？')) return;

            const progressDiv = document.getElementById('backupProgress');
            const progressText = document.getElementById('backupProgressText');
            if (progressDiv) progressDiv.style.display = 'block';
            if (progressText) progressText.textContent = '正在读取备份文件...';

            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    const data = JSON.parse(e.target.result);

                    // ===== 判断备份版本 =====
                    if (data.version === 2 && data.localStorage) {
                        // ★★★ 新版完整备份 ★★★
                        if (progressText) progressText.textContent = '正在恢复 localStorage...';

                        // 恢复 localStorage (增加防爆处理防止 The quota has been exceeded)
                        localStorage.clear();
                        let isQuotaExceeded = false;
                        for (const [key, value] of Object.entries(data.localStorage)) {
                            try {
                                localStorage.setItem(key, value);
                            } catch (setItemErr) {
                                if (setItemErr.name === 'QuotaExceededError' || setItemErr.message.toLowerCase().includes('quota')) {
                                    isQuotaExceeded = true;
                                    console.error(`[恢复警告] 数据块【${key}】太大了超出了浏览器 5MB 限制！`);
                                } else {
                                    console.error(`[恢复报错] 写入【${key}】时发生未知错误:`, setItemErr);
                                }
                            }
                        }

                        if (isQuotaExceeded) {
                             alert('⚠️ 警告：您的备份文中包含了体积超大的数据（通常是积攒过多的聊天记录或内置了超大图片），超出了浏览器的存储上限。\n\n系统已为您尽力恢复但超限的部分（如部分聊天历史）可能已丢失。建议以后将大图片上传或清理过旧记录。');
                        }

                        // 恢复 IndexedDB (紧接其后)
                        if (data.indexedDB) {
                            if (progressText) progressText.textContent = '正在恢复图片和媒体数据...';

                            try {
                                if (window.db && window.db.db) {
                                    const idb = window.db.db;
                                    let stores = data.indexedDB;

                                    // 检测格式：如果第一个 value 是数组说明是 {storeName: entries} 格式
                                    const firstKey = Object.keys(stores)[0];
                                    let storeMap = {};

                                    if (firstKey && Array.isArray(stores[firstKey])) {
                                        // 直接是 {storeName: entries} 格式
                                        storeMap = stores;
                                    } else {
                                        // {dbName: {storeName: entries}} 格式合并所有 db 的 store
                                        for (const [dbName, dbStores] of Object.entries(stores)) {
                                            if (typeof dbStores === 'object' && !Array.isArray(dbStores)) {
                                                for (const [storeName, entries] of Object.entries(dbStores)) {
                                                    if (Array.isArray(entries)) {
                                                        storeMap[storeName] = entries;
                                                    }
                                                }
                                            }
                                        }
                                    }

                                    // 逐个 store 恢复
                                    for (const [storeName, entries] of Object.entries(storeMap)) {
                                        if (!idb.objectStoreNames.contains(storeName)) {
                                            console.warn('[恢复] 跳过不存在的 store:', storeName);
                                            continue;
                                        }
                                        if (!Array.isArray(entries) || entries.length === 0) continue;

                                        try {
                                            // 在一个事务里完成 clear + 全部 put
                                            await new Promise((resolve, reject) => {
                                                const tx = idb.transaction(storeName, 'readwrite');
                                                const store = tx.objectStore(storeName);
                                                const hasKeyPath = store.keyPath !== null && store.keyPath !== undefined;

                                                // 先清空
                                                store.clear();

                                                // 批量写入
                                                for (const entry of entries) {
                                                    try {
                                                        // 还原 Blob 数据
                                                        if (entry.value && entry.value._blobFields) {
                                                            for (const field of entry.value._blobFields) {
                                                                if (typeof entry.value[field] === 'string' && entry.value[field].startsWith('data:')) {
                                                                    if (window.db._base64ToBlob) {
                                                                        const converted = window.db._base64ToBlob(entry.value[field]);
                                                                        if (converted) entry.value[field] = converted;
                                                                    }
                                                                }
                                                            }
                                                            delete entry.value._blobFields;
                                                        }

                                                        // 有 keyPath 的 store 不能传第二个参数
                                                        if (hasKeyPath) {
                                                            store.put(entry.value);
                                                        } else {
                                                            store.put(entry.value, entry.key);
                                                        }
                                                    } catch (putErr) {
                                                        console.warn('[恢复] 单条写入失败:', storeName, putErr.message);
                                                    }
                                                }

                                                tx.oncomplete = () => {
                                                    console.log(`[恢复] ${storeName}: ${entries.length} 条数据已恢复`);
                                                    resolve();
                                                };
                                                tx.onerror = (e) => {
                                                    console.warn(`[恢复] ${storeName} 事务失败:`, e.target.error);
                                                    resolve(); // 不 reject，继续恢复其他 store
                                                };
                                                tx.onabort = (e) => {
                                                    console.warn(`[恢复] ${storeName} 事务中止:`, e.target.error);
                                                    resolve();
                                                };
                                            });
                                        } catch (storeErr) {
                                            console.warn('[恢复] store 级别错误:', storeName, storeErr);
                                        }
                                    }
                                }
                            } catch (dbErr) {
                                console.warn('IndexedDB 恢复部分失败:', dbErr);
                            }
                        }

                        alert('完整备份恢复成功！页面马上为您刷新。');
                        location.reload();

                    } else {
                        // ★★★ 兼容旧版备份格式加入防爆处理 ★★★
                        let isV1QuotaExceeded = false;
                        const safeSetItem = (key, val) => {
                            if (!val) return;
                            try {
                                localStorage.setItem(key, val);
                            } catch (e) {
                                if (e.name === 'QuotaExceededError' || e.message.toLowerCase().includes('quota')) {
                                    isV1QuotaExceeded = true;
                                    console.error(`[恢复警告] 旧版本数据【${key}】超出浏览器存储上限！`);
                                }
                            }
                        };

                        safeSetItem('todos', data.todos ? JSON.stringify(data.todos) : null);
                        safeSetItem('todoHistory', data.todoHistory ? JSON.stringify(data.todoHistory) : null);
                        safeSetItem('apiConfig', data.apiConfig ? JSON.stringify(data.apiConfig) : null);
                        safeSetItem('squeezeStyle', data.squeezeStyle);
                        safeSetItem('activityFrequency', data.activityFrequency);
                        safeSetItem('notificationsEnabled', data.notificationsEnabled);
                        safeSetItem('customCss', data.customCss);
                        safeSetItem('iconStates', data.iconStates ? JSON.stringify(data.iconStates) : null);
                        safeSetItem('qq_data', data.qq_data ? JSON.stringify(data.qq_data) : null);

                        if (isV1QuotaExceeded) {
                             alert('⚠️ 警告：旧版备份中的聊天记录等数据过大超出了浏览器容量限制。系统已尽力恢复但过大的部分可能已被忽略。');
                        } else {
                             alert('旧版备份恢复成功！页面将刷新。');
                        }

                        location.reload();
                    }

                } catch (err) {

                    alert('备份文件格式错误：' + err.message);
                    console.error('恢复错误:', err);
                    if (progressDiv) progressDiv.style.display = 'none';
                }
            };
            reader.readAsText(file);
        });
    }


    // Add Emergency Reset Button Logic
    const resetDataBtn = document.createElement('button');
    resetDataBtn.className = 'action-btn secondary';
    resetDataBtn.style.marginTop = '10px';
    resetDataBtn.style.background = '#ff4d4f';
    resetDataBtn.style.color = 'white';
    resetDataBtn.textContent = '紧急重置所有数据';
    resetDataBtn.onclick = () => window.System.emergencyReset();
    
    const backupSection = document.querySelector('.setting-section:last-child .button-row');
    if(backupSection) {
        backupSection.parentElement.appendChild(resetDataBtn);
    }

    // App Switching Logic
const showPage = (id) => {
    if (!id) return;
    const next = getCachedEl(id);
    if (!next) return;

    const samePageVisible =
        __systemPerf.currentPageId === id &&
        ((id === 'homeScreen' && next.style.display !== 'none') ||
         (id !== 'homeScreen' && next.style.display === 'flex'));

    if (samePageVisible) return;

    // ★★★ 简化清理逻辑只关闭模态框，同时避免重复查询 DOM ★★★
    ['settingsModal', 'historyModal', 'actionSheet'].forEach(modalId => {
        const modal = getCachedEl(modalId);
        if (modal) {
            modal.style.display = 'none';
            modal.classList.remove('active', 'show', 'open');
        }
    });
    document.body.style.overflow = '';
    document.body.classList.remove('modal-open');

    // ★★★ 缓存主页布局元素，减少切页时反复 querySelector ★★★
    const homeLayoutElements = [
        '.angel-nav-arrows',
        '.sk-nav-arrows',
        '.angel-page-dots',
        '.sk-page-dots',
        '.default-layout',
        '.angel-layout',
        '.sketchbook-layout'
    ];

    homeLayoutElements.forEach(selector => {
        const el = queryCached(selector);
        if (el) el.style.visibility = id === 'homeScreen' ? 'visible' : 'hidden';
    });

    const current =
        __systemPerf.currentVisibleApp && __systemPerf.currentVisibleApp.style.display === 'flex'
            ? __systemPerf.currentVisibleApp
            : document.querySelector('.app-container[style*="display: flex"]');

    if (__systemPerf.pageSwitchTimer) {
        clearTimeout(__systemPerf.pageSwitchTimer);
        __systemPerf.pageSwitchTimer = null;
    }

    if (current && current !== next) {
        current.classList.add('page-exit');
        __systemPerf.pageSwitchTimer = setTimeout(() => {
            current.style.display = 'none';
            current.classList.remove('page-exit');
        }, 300);
    }

    const homeScreen = getCachedEl('homeScreen');
    if (homeScreen) {
        if (id === 'homeScreen') {
            homeScreen.style.display = 'flex';
        } else {
            homeScreen.style.display = 'none';
        }
    }

    requestAnimationFrame(() => {
        next.style.display = 'flex';
        next.classList.add('page-enter');
        setTimeout(() => next.classList.remove('page-enter'), 300);
    });

    __systemPerf.currentPageId = id;
    __systemPerf.currentVisibleApp = id === 'homeScreen' ? null : next;
};




    
    // Expose showPage globally
    window.showPage = showPage;

    // Global Home Indicator Click
    document.querySelectorAll('.home-indicator-area').forEach(el => {
        el.onclick = (e) => {
            e.stopPropagation();
            showPage('homeScreen');
        };
    });

    // Default Layout Pagination
    const defaultPages = document.getElementById('defaultPages');
    const dDots = Array.from(document.querySelectorAll('.d-dot'));
    
    if (defaultPages && dDots.length > 0) {
        let currentDefaultPage = Math.max(
            0,
            dDots.findIndex(dot => dot.classList.contains('active'))
        );
        if (currentDefaultPage < 0) currentDefaultPage = 0;

        const maxDefaultPage = dDots.length - 1;

        const updateDefaultDots = (activeIndex) => {
            dDots.forEach((d, index) => {
                const isActive = index === activeIndex;
                d.classList.toggle('active', isActive);
                d.style.opacity = isActive ? '0.8' : '0.3';
            });
        };

        const goToDefaultPage = (pageIndex) => {
            const safeIndex = Math.min(Math.max(pageIndex, 0), maxDefaultPage);

            currentDefaultPage = safeIndex;
            defaultPages.style.transform = `translateX(-${safeIndex * 100}%)`;
            updateDefaultDots(safeIndex);
        };

        dDots.forEach((dot, index) => {
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                goToDefaultPage(index);
            });
        });

        // Simple Swipe for Default Layout
        let dStartX = 0;
        defaultPages.addEventListener('touchstart', e => {
            dStartX = e.changedTouches[0].screenX;
        });

        defaultPages.addEventListener('touchend', e => {
            const dEndX = e.changedTouches[0].screenX;
            const deltaX = dStartX - dEndX;

            if (deltaX > 50) { // Swipe Left -> Next Page
                goToDefaultPage(currentDefaultPage + 1);
            } else if (deltaX < -50) { // Swipe Right -> Prev Page
                goToDefaultPage(currentDefaultPage - 1);
            }
        });

        goToDefaultPage(currentDefaultPage);
    }

    // Dock Buttons
    const openQQBtn = document.getElementById('openQQBtn');
    if(openQQBtn) openQQBtn.onclick = () => {
        showPage('qqApp');
        scheduleAppOpen('qqApp', () => {
            if(window.QQApp) window.QQApp.renderChatList();
        });
    };

    // Couple App Button
    const openCoupleBtn = document.getElementById('openCoupleBtn');
    if(openCoupleBtn) openCoupleBtn.onclick = () => {
        showPage('coupleApp');
        scheduleAppOpen('coupleApp', () => {
            if(window.CoupleApp) window.CoupleApp.render();
        });
    };

    // Birthday App Button
    const openBirthdayBtn = document.getElementById('openBirthdayBtn');
    if(openBirthdayBtn) openBirthdayBtn.onclick = () => {
        showPage('birthdayApp');
        scheduleAppOpen('birthdayApp', () => {
            if(window.BirthdayApp) window.BirthdayApp.checkBirthday();
        });
    };

    // Twitter App Button
    const openTwitterBtn = document.getElementById('openTwitterBtn');
    if(openTwitterBtn) openTwitterBtn.onclick = () => {
        showPage('twitterApp');
        scheduleAppOpen('twitterApp', () => {
            if(window.TwitterApp) window.TwitterApp.renderHome();
        });
    };

    // Instagram App Button
    const openInstagramBtn = document.getElementById('openInstagramBtn');
    if(openInstagramBtn) openInstagramBtn.onclick = () => {
        showPage('instagramApp');
        scheduleAppOpen('instagramApp', () => {
            if(window.InstagramApp) window.InstagramApp.renderHome();
        });
    };

    // Fanfic App Button
    const openFanficBtn = document.getElementById('openFanficBtn');
    if(openFanficBtn) openFanficBtn.onclick = () => {
        showPage('fanficApp');
        scheduleAppOpen('fanficApp', () => {
            if(window.FanficApp) window.FanficApp.renderList();
        });
    };

    // Worldbook App Button
    const openWorldbookBtn = document.getElementById('openWorldbookBtn');
    if(openWorldbookBtn) openWorldbookBtn.onclick = () => {
        showPage('worldbookApp');
        scheduleAppOpen('worldbookApp', () => {
            if(window.WorldbookApp) window.WorldbookApp.renderBooks();
        });
    };

    // Shop App Button
    const openShopBtn = document.getElementById('openShopBtn');
    if(openShopBtn) openShopBtn.onclick = () => {
        showPage('shopApp');
        scheduleAppOpen('shopApp', () => {
            if(window.ShopApp) window.ShopApp.renderHome();
        });
    };

    // Forum App Button
    const openForumBtn = document.getElementById('openForumBtn');
    if(openForumBtn) openForumBtn.onclick = () => {
        showPage('forumApp');
        scheduleAppOpen('forumApp', () => {
            if(window.ForumApp) window.ForumApp.renderHome();
        });
    };

    // Phone Check App Button
    const openPhoneCheckBtn = document.getElementById('openPhoneCheckBtn');
    if(openPhoneCheckBtn) openPhoneCheckBtn.onclick = () => {
        // Ensure container exists
        if(!document.getElementById('phoneCheckApp')) {
            const div = document.createElement('div');
            div.id = 'phoneCheckApp';
            div.className = 'app-container phone-check-app';
            div.style.display = 'none';
            div.innerHTML = `<div class="pc-header">选择角色查看手机</div><div id="pcList" class="pc-list"></div><div id="pcLoading" class="pc-loading" style="display:none;"><i class="fas fa-spinner"></i><span>正在破解系统...</span></div>`;
            document.querySelector('.phone-container').appendChild(div);
            __systemPerf.domCache.set('phoneCheckApp', div);
        }
        showPage('phoneCheckApp');
        scheduleAppOpen('phoneCheckApp', () => {
            if(window.PhoneCheckApp) window.PhoneCheckApp.render();
        });
    };

    // Pomodoro App Button
    const openPomodoroBtn = document.getElementById('openPomodoroBtn');
    if(openPomodoroBtn) openPomodoroBtn.onclick = () => {
        showPage('pomodoroApp');
        scheduleAppOpen('pomodoroApp', () => {
            if(window.PomodoroApp) window.PomodoroApp.init();
        });
    };

    // CW App Button
    const openCwBtn = document.getElementById('openCwBtn');
    if(openCwBtn) openCwBtn.onclick = () => {
        showPage('cwApp');
        scheduleAppOpen('cwApp', () => {
            if(window.CWApp) window.CWApp.renderHome();
        });
    };

    // Music Button (Simple Player)
    const openMusicBtn = document.getElementById('openMusicBtn');
    if(openMusicBtn) openMusicBtn.onclick = () => {
        alert('音乐播放器开发中... 🎵');
    };

    // Action Sheet Global
    if (!document.getElementById('actionSheet')) {
        const sheet = document.createElement('div');
        sheet.id = 'actionSheet';
        sheet.className = 'action-sheet-overlay';
        sheet.style.display = 'none';
        sheet.innerHTML = '<div class="action-sheet-content"></div>';
        document.body.appendChild(sheet);
        sheet.onclick = (e) => { if (e.target === sheet) sheet.style.display = 'none'; };
    }
// ★★★ 仅处理默认布局的 data-trigger（天使核由 theme-angelcore.js 处理）★★★
document.querySelectorAll('.default-layout [data-trigger]').forEach(el => {
    // 跳过已被天使核绑定的元素
    if (el.dataset.angelBound === 'true') return;
    if (el.dataset.triggerBound === 'true') return;
    el.dataset.triggerBound = 'true';

    el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const triggerId = el.dataset.trigger;
        console.log('[system.js] 默认布局触发:', triggerId);

        if (triggerId === 'settingsApp') {
            if (typeof openSettingsModal === 'function') {
                openSettingsModal();
            }
            return;
        }

        const targetEl = document.getElementById(triggerId);
        if (targetEl) {
            targetEl.click();
        }
    });
});


    // 避免首屏同步加载整套设置内容，改为轻量主题恢复 + 空闲预热
    try {
        const startupTheme = localStorage.getItem('uiTheme') || 'default';
        applyTheme(startupTheme);
    } catch (e) {
        console.error('启动主题加载失败:', e);
    }

    runIdleTask('settings-idle-preload', () => {
        if (__systemPerf.settingsLoadedOnce) return;
        ensureSettingsContentFresh();
    }, 1200);

// 强制移除所有图标的灰度滤镜
document.querySelectorAll('.app-icon-inner img').forEach(img => {
    img.style.filter = 'none';
    img.style.opacity = '1';
});




    // ==========================================
    // Memory Manager (Cross-App Memory)
    // ==========================================
    window.MemoryManager = {
        getGlobalContext: () => {
            const context = {
                recentChats: [],
                recentPosts: [],
                characterStatus: {}
            };

            try {
                // 1. QQ Moments & Chats
                const qqData = (window.getSharedData('qq_data') || JSON.parse('{}'));
                if(qqData.moments) {
                    qqData.moments.slice(0, 5).forEach(m => {
                        context.recentPosts.push(`[朋友圈] ${m.name}: ${m.text} (${new Date(m.timestamp).toLocaleString()})`);
                    });
                }
                // Extract recent chat summaries if available
                if(qqData.friends) {
                    qqData.friends.forEach(f => {
                        if(f.memory && f.memory.summary) {
                            context.recentChats.push(`[与 ${f.name} 的回忆]: ${f.memory.summary}`);
                        }
                        // Update status
                        context.characterStatus[f.id] = { status: f.status || '未知', name: f.name };
                    });
                }

                // 2. Twitter Tweets
                const twData = (window.getSharedData('twitter_data') || JSON.parse('{}'));
                if(twData.tweets) {
                    twData.tweets.slice(0, 5).forEach(t => {
                        context.recentPosts.push(`[推特] ${t.aiName || '用户'}: ${t.text} (${new Date(t.time).toLocaleString()})`);
                    });
                }

                // 3. Instagram Posts
                const igData = (window.getSharedData('instagram_data') || JSON.parse('{}'));
                if(igData.posts) {
                    igData.posts.slice(0, 5).forEach(p => {
                        context.recentPosts.push(`[Ins] ${p.username}: ${p.caption} (${new Date(p.time).toLocaleString()})`);
                    });
                }

                // 4. Couple Diary
                const cpData = (window.getSharedData('couple_data') || JSON.parse('{}'));
                if(cpData.diaries) {
                    cpData.diaries.slice(0, 3).forEach(d => {
                        context.recentPosts.push(`[情侣日记] ${d.date}: ${d.content}`);
                    });
                }
                if(cpData.notes) {
                    cpData.notes.slice(0, 3).forEach(n => {
                        context.recentPosts.push(`[情侣碎碎念]: ${n.content}`);
                    });
                }

            } catch(e) { console.error('Memory gather error', e); }

            return context;
        }
    };

    // Global System Object for Context Switching
    window.System = {
        apps: {},
        registerApp: (appId, config) => {
            window.System.apps[appId] = config;
            console.log('[System] App registered:', appId);
        },
        originalContext: null,
        isPhoneCheckMode: false,
        currentCheckedFriend: null,
        
        switchContext: (friend) => {
            window.System.isPhoneCheckMode = true;
            window.System.currentCheckedFriend = friend;
            localStorage.setItem('is_phone_check_mode', 'true');

            // Check for existing backup first to prevent dirty backup
            const existingBackup = localStorage.getItem('system_backup');
            if (existingBackup) {
                try {
                    window.System.originalContext = JSON.parse(existingBackup);
                } catch(e) { console.error('Failed to parse existing backup', e); }
            }

            if(!window.System.originalContext) {
                const context = {
                    qq: JSON.stringify(window.getSharedData('qq_data') || {}),
                    twitter: JSON.stringify(window.getSharedData('twitter_data') || {}),
                    instagram: JSON.stringify(window.getSharedData('instagram_data') || {}),
                    fanfic: JSON.stringify(window.getSharedData('fanfic_data') || {}),
                    birthday: localStorage.getItem('birthday_date'),
                    shop: JSON.stringify(window.getSharedData('shop_data') || {}),
                    forum: JSON.stringify(window.getSharedData('forum_data') || {}),
                    couple: JSON.stringify(window.getSharedData('couple_data') || {}),
                    worldbook: JSON.stringify(window.getSharedData('worldbook_data') || {})
                };
                window.System.originalContext = context;
                // Persist backup to handle page reloads
                localStorage.setItem('system_backup', JSON.stringify(context));
            }
            
            // Mock Friend's Data
            const mockQQ = {
                user: { name: friend.name, avatar: friend.avatar, qq: '123456', signature: friend.persona.substring(0, 20) },
                friends: [], // Empty or mock
                messages: {},
                moments: [],
                wallet: { balance: (Math.random() * 5000).toFixed(2), history: [] },
                favorites: [],
                emojis: [],
                settings: {}
            };
            
            window.setSharedData('qq_data', mockQQ);
            
            window.setSharedData('fanfic_data', { posts: [], settings: {} }); // Clear for Diary
            localStorage.removeItem('birthday_date'); // Clear for App Usage

            // Mock Twitter Data
            const mockTwitter = {
                currentAccountId: 'char_main',
                accounts: [
                    { id: 'char_main', name: friend.name, handle: '@' + (friend.id || 'user'), avatar: friend.avatar, bio: friend.persona.substring(0, 50), following: Math.floor(Math.random()*200), followers: Math.floor(Math.random()*200), verified: false }
                ],
                tweets: [],
                dms: [],
                settings: { worldSetting: '现代社会' }
            };
            window.setSharedData('twitter_data', mockTwitter);

            // Mock Instagram Data
            const mockInstagram = {
                profile: { name: friend.name, username: (friend.id || 'user'), bio: friend.persona.substring(0, 50), posts: 0, followers: Math.floor(Math.random()*200), following: Math.floor(Math.random()*200), avatar: friend.avatar, pronouns: '', gender: '' },
                posts: []
            };
            window.setSharedData('instagram_data', mockInstagram);

            // Trigger UI updates
            if(window.QQApp) { window.QQApp.store.init(); window.QQApp.initUI(); }
            if(window.TwitterApp) window.TwitterApp.store.init();
            if(window.InstagramApp) window.InstagramApp.store.init();
            if(window.FanficApp) window.FanficApp.store.init();
            if(window.BirthdayApp) window.BirthdayApp.initUI(); // Re-init to update UI for App Usage
            if(window.CoupleApp) window.CoupleApp.store.init();

            // Update App Icons/Names for Phone Check Mode
            const fanficIcon = document.getElementById('openFanficBtn');
            if(fanficIcon) {
                fanficIcon.querySelector('span').textContent = '日记';
                fanficIcon.querySelector('i').className = 'fas fa-book-medical'; // Change icon
            }
            const birthdayIcon = document.getElementById('openBirthdayBtn');
            if(birthdayIcon) {
                birthdayIcon.querySelector('span').textContent = 'APP记录';
                birthdayIcon.querySelector('i').className = 'fas fa-chart-bar'; // Change icon
            }
            
            // Notify all apps to refresh if they have a refresh method
            document.querySelectorAll('.app-container').forEach(el => {
                // Force re-render if visible
                if(el.style.display !== 'none') {
                    // This is a bit hacky, better to rely on showPage
                }
            });
        },
        resetContext: () => {
            window.System.isPhoneCheckMode = false;
            window.System.currentCheckedFriend = null;
            localStorage.removeItem('is_phone_check_mode');

            let context = window.System.originalContext;
            
            // Try to load from localStorage if memory is empty
            if (!context) {
                const backup = localStorage.getItem('system_backup');
                if (backup) {
                    try {
                        context = JSON.parse(backup);
                    } catch (e) { console.error('Backup parse error', e); }
                }
            }

            if(context) {
                const restore = (key, val) => {
                    if(val !== null && val !== undefined) localStorage.setItem(key, val);
                    else localStorage.removeItem(key);
                };

                restore('qq_data', context.qq);
                restore('twitter_data', context.twitter);
                restore('instagram_data', context.instagram);
                restore('fanfic_data', context.fanfic);
                restore('birthday_date', context.birthday);
                restore('shop_data', context.shop);
                restore('forum_data', context.forum);
                restore('couple_data', context.couple);
                restore('worldbook_data', context.worldbook);

                window.System.originalContext = null;
                localStorage.removeItem('system_backup'); // Clear backup
                
                // Force full reload to ensure clean state
                location.reload();
            }
        },
        emergencyReset: () => {
            if(confirm('确定要重置所有数据吗？这将清除所有应用数据并恢复到初始状态。此操作不可撤销。')) {
                localStorage.removeItem('qq_data');
                localStorage.removeItem('twitter_data');
                localStorage.removeItem('instagram_data');
                localStorage.removeItem('fanfic_data');
                localStorage.removeItem('birthday_date');
                localStorage.removeItem('shop_data');
                localStorage.removeItem('forum_data');
                localStorage.removeItem('couple_data');
                localStorage.removeItem('worldbook_data');
                localStorage.removeItem('system_backup');
                alert('数据已重置，页面将刷新。');
                location.reload();
            }
        },
        showNotification: (title, body, icon) => {
            if(Notification.permission === 'granted') {
                new Notification(title, { body, icon });
            } else {
                // In-app notification fallback
            const notif = document.createElement('div');
            notif.className = 'in-app-notification';
            notif.style.cssText = 'position:absolute; top:10px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.8); color:white; padding:10px 20px; border-radius:20px; z-index:10000; display:flex; align-items:center; gap:10px; box-shadow:0 4px 10px rgba(0,0,0,0.2); animation: slideDown 0.5s ease; width: 90%;';
            notif.innerHTML = `<div style="width:30px;height:30px;background:url('${icon||''}');background-size:cover;border-radius:50%;"></div><div><div style="font-weight:bold;font-size:12px;">${title}</div><div style="font-size:10px;">${body}</div></div>`;
            document.querySelector('.phone-container').appendChild(notif);
                setTimeout(() => {
                    notif.style.opacity = '0';
                    setTimeout(() => notif.remove(), 500);
                }, 3000);
            }
        }
    };
    
    // Auto-restore logic
    const backup = localStorage.getItem('system_backup');
    const isPhoneCheck = localStorage.getItem('is_phone_check_mode') === 'true';
    
    if (backup) {
        if (isPhoneCheck) {
            console.log('Restoring Phone Check Mode...');
            try {
                window.System.originalContext = JSON.parse(backup);
                window.System.isPhoneCheckMode = true;
                // Wait for PhoneCheckApp to be ready and show exit button
                setTimeout(() => {
                    if(window.PhoneCheckApp) window.PhoneCheckApp.showExitButton();
                }, 1000);
            } catch(e) { console.error(e); }
        } else {
            console.log('Found system backup (crash recovery), restoring context...');
            setTimeout(() => {
                if(window.System && window.System.resetContext) {
                    window.System.resetContext();
                    alert('检测到上次异常退出，已自动恢复您的数据。');
                }
            }, 500);
        }
    }

    // Background Activity Simulation & Notification Center
    window.System.notificationQueue = [];
    
    window.System.processNotifications = () => {
        if(window.System.notificationQueue.length > 0) {
            const notif = window.System.notificationQueue.shift();
            window.System.showNotification(notif.title, notif.body, notif.icon, notif.appId);
        }
    };
    if (parseInt(localStorage.getItem('activityFrequency') || '0') > 0 || localStorage.getItem('notificationsEnabled') === 'true') {
        startNotificationProcessor();
    } // 仅在存在活动或通知需求时启动通知轮询




    // Override showNotification to handle click and app opening
    window.System.showNotification = (title, body, icon, appId) => {
        // Play sound (optional)
        // const audio = new Audio('assets/notification.mp3'); audio.play().catch(()=>{});

        // Always try to show browser notification if permitted
        if(Notification.permission === 'granted') {
            const n = new Notification(title, { body, icon, tag: appId });
            n.onclick = () => {
                window.focus();
                if(appId) {
                    if(appId.startsWith('chat:')) {
                        const chatId = appId.split(':')[1];
                        window.showPage('qqApp');
                        if(window.QQApp) {
                            window.QQApp.currentChatId = chatId;
                            // Determine type
                            const qqData = window.QQApp.store.get();
                            let type = 'friend';
                            let target = qqData.friends.find(f=>f.id===chatId);
                            if(!target) {
                                target = qqData.groups.find(g=>g.id===chatId);
                                type = 'group';
                            }
                            
                            if(target) {
                                window.QQApp.currentChatType = type;
                                document.getElementById('chatTitle').textContent = target.name;
                                document.getElementById('chatWindow').style.display = 'flex';
                                window.QQApp.renderMessages();
                            }
                        }
                    } else {
                        window.showPage(appId);
                    }
                }
                n.close();
            };
        }
        
        // Also show in-app notification if the app is not currently focused or if browser notifications are disabled
        // But to ensure "even if background cleared" (simulated), we always show in-app notification if the user is looking at the screen
        // unless we are already in that chat.
        
        let shouldShowInApp = true;
        if(appId && appId.startsWith('chat:')) {
            const chatId = appId.split(':')[1];
            if(window.QQApp && window.QQApp.currentChatId === chatId && document.getElementById('chatWindow').style.display !== 'none' && document.getElementById('qqApp').style.display !== 'none') {
                shouldShowInApp = false;
            }
        }

        if(shouldShowInApp) {
            const notif = document.createElement('div');
            notif.className = 'in-app-notification';
            // Styles are now in css/global.css
            
            let iconHtml = '';
            if(icon && (icon.startsWith('data:') || icon.startsWith('blob:') || icon.startsWith('http'))) {
                iconHtml = `<div style="width:36px;height:36px;background:url('${icon}') center/cover;border-radius:50%;"></div>`;
            } else {
                iconHtml = `<div style="width:36px;height:36px;background:#eee;border-radius:50%;display:flex;align-items:center;justify-content:center;"><i class="fas fa-bell" style="color:#666;"></i></div>`;
            }

            notif.innerHTML = `
                ${iconHtml}
                <div style="flex:1; overflow:hidden;">
                    <div style="font-weight:bold;font-size:14px;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${title}</div>
                    <div style="font-size:12px;color:#666;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${body}</div>
                </div>
                <div style="font-size:10px;color:#999;flex-shrink:0;">刚刚</div>
            `;
            
            notif.onclick = () => {
                if(appId) {
                    if(appId.startsWith('chat:')) {
                        const chatId = appId.split(':')[1];
                        window.showPage('qqApp');
                        if(window.QQApp) {
                            window.QQApp.currentChatId = chatId;
                            // Determine type
                            const qqData = window.QQApp.store.get();
                            let type = 'friend';
                            let target = qqData.friends.find(f=>f.id===chatId);
                            if(!target) {
                                target = qqData.groups.find(g=>g.id===chatId);
                                type = 'group';
                            }
                            
                            if(target) {
                                window.QQApp.currentChatType = type;
                                document.getElementById('chatTitle').textContent = target.name;
                                document.getElementById('chatWindow').style.display = 'flex';
                                window.QQApp.renderMessages();
                            }
                        }
                    } else {
                        window.showPage(appId);
                    }
                }
                notif.style.opacity = '0';
                setTimeout(() => notif.remove(), 300);
            };

            // Ensure notification is appended to phone container, even if hidden
            const container = document.querySelector('.phone-container');
            if(container) {
                container.appendChild(notif);
                // Force display if container is hidden (simulated background)
                // Note: In this specific project structure, phone-container is always visible, 
                // but apps inside might be hidden. The notification is a direct child of phone-container,
                // so it will overlay on top of whatever app (or home screen) is showing.
            }
            
            // Auto dismiss
            setTimeout(() => {
                if(document.body.contains(notif)) {
                    notif.style.opacity = '0';
                    setTimeout(() => notif.remove(), 500);
                }
            }, 5000);


        }
    };
        // ==========================================
    // 🔥 启动统一定时器
    // ==========================================
    window.UnifiedTimer.start();

        // ==========================================
    // 🔥 性能修复：统一主题变更广播器（消除 Observer 连锁反应）
    // ==========================================
    window.__themeChangeInProgress = false;
    window.__lastBroadcastTheme = null;

    window.broadcastThemeChange = function(newTheme, source) {
        if (window.__themeChangeInProgress) return;
        if (window.__lastBroadcastTheme === newTheme) return;

        window.__themeChangeInProgress = true;
        window.__lastBroadcastTheme = newTheme;

        console.log('[统一主题广播] 主题变更:', newTheme, '来源:', source);

        var containers = [
            document.documentElement,
            document.body,
            document.querySelector('.phone-container')
        ];
        containers.forEach(function(el) {
            if (el && el.dataset.theme !== newTheme) {
                el.dataset.theme = newTheme;
            }
        });

        // 🔥 改用事件总线广播不再依赖 window._onThemeChanged 链式调用
        window.ThemeEventBus.emit(newTheme);

        setTimeout(function() {
            window.__themeChangeInProgress = false;
        }, 100);
    };


    // ==========================================
    // MiniMax TTS 全局调用接口
    // ==========================================
    window.MiniMaxTTS = {
        /**
         * 调用 MiniMax T2A v2 接口合成语音
         * @param {string} text - 要转换的文本
         * @param {object} overrides - 可选参数覆盖
         * @returns {Promise<string>} 音频的 base64 data URL
         */
        speak: async function(text, overrides = {}) {
            const apiConfig = JSON.parse(localStorage.getItem('apiConfig') || '{}');

            const apiKey = overrides.apiKey || apiConfig.minimaxApiKey;
            const groupId = overrides.groupId || apiConfig.minimaxGroupId;
            const model = overrides.model || apiConfig.minimaxModel || 'speech-02-hd';
            const voiceId = overrides.voiceId || apiConfig.minimaxVoiceId || 'female-shaonv';
            const speed = overrides.speed !== undefined ? overrides.speed : (apiConfig.minimaxSpeed || 1.0);
            const vol = overrides.vol !== undefined ? overrides.vol : (apiConfig.minimaxVol || 1.0);
            const pitch = overrides.pitch !== undefined ? overrides.pitch : (apiConfig.minimaxPitch || 0);
            const format = overrides.format || apiConfig.minimaxFormat || 'mp3';
            const sampleRate = overrides.sampleRate || apiConfig.minimaxSampleRate || 32000;

            if (!apiKey) throw new Error('未配置 MiniMax API Key');
            if (!groupId) throw new Error('未配置 MiniMax Group ID');

// CORS 代理：从配置读取留空则直连
const proxyUrl = apiConfig.minimaxProxyUrl ? apiConfig.minimaxProxyUrl.replace(/\/+$/, '') + '/' : '';

const url = `${proxyUrl}https://api.minimaxi.com/v1/t2a_v2?GroupId=${groupId}`;



            const body = {
                model: model,
                text: text,
                stream: false,
                voice_setting: {
                    voice_id: voiceId,
                    speed: parseFloat(speed),
                    vol: parseFloat(vol),
                    pitch: parseInt(pitch)
                },
audio_setting: {
    sample_rate: parseInt(sampleRate),
    bitrate: 128000,
    format: format,
    channel: 1
}

            };

            console.log('[MiniMax TTS] 发送请求:', { model, voiceId, textLength: text.length });

            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(body)
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`MiniMax API 错误 ${response.status}: ${errText}`);
            }

            const result = await response.json();

            if (result.base_resp && result.base_resp.status_code !== 0) {
                throw new Error(`MiniMax 业务错误: ${result.base_resp.status_msg}`);
            }

            if (!result.data || !result.data.audio) {
                // 兼容不同的返回格式
                if (result.audio_file) {
                    return `data:audio/${format};base64,${result.audio_file}`;
                }
                if (result.data && result.data.audio_file) {
                    return `data:audio/${format};base64,${result.data.audio_file}`;
                }
                throw new Error('MiniMax 返回数据中没有音频');
            }

const rawAudio = result.data.audio;
const mimeType = format === 'wav' ? 'audio/wav' : format === 'flac' ? 'audio/flac' : 'audio/mpeg';

// MiniMax T2A v2 返回 Hex 字符串需要转换为 Base64
let audioBase64;
if (/^[0-9a-fA-F]+$/.test(rawAudio) && rawAudio.length > 100) {
    const bytes = new Uint8Array(rawAudio.match(/.{1,2}/g).map(b => parseInt(b, 16)));
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    audioBase64 = btoa(binary);
    console.log('[MiniMax TTS] Hex → Base64 转换完成');
} else {
    audioBase64 = rawAudio;
}

return `data:${mimeType};base64,${audioBase64}`;

        },

        /**
         * 合成语音并直接播放
         * @param {string} text - 要转换的文本
         * @param {object} overrides - 可选参数覆盖
         */
        playSpeak: async function(text, overrides = {}) {
            try {
                const audioUrl = await this.speak(text, overrides);
                const audio = new Audio(audioUrl);
                audio.play();
                return audio;
            } catch (err) {
                console.error('[MiniMax TTS] 播放失败:', err);
                throw err;
            }
        }
    };

});
