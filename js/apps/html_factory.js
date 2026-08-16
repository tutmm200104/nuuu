(function() {
    window.HtmlFactory = {
        // ============================================================
        // 🎨 特效系统 (Effects System)
        // ============================================================
        
        playEffect: function(effectName) {
            console.log('✨ 播放特效:', effectName);
            const container = document.querySelector('.phone-container');
            if (!container) return;

            // 移除旧特效层
            const oldLayer = document.getElementById('effect-layer');
            if (oldLayer) oldLayer.remove();

            // 创建新特效层
            const layer = document.createElement('div');
            layer.id = 'effect-layer';
            layer.style.cssText = `
                position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                pointer-events: none; z-index: 99999; overflow: hidden;
            `;
            container.appendChild(layer);

            // 5秒后自动销毁
            setTimeout(() => {
                layer.style.transition = 'opacity 1s';
                layer.style.opacity = '0';
                setTimeout(() => layer.remove(), 1000);
            }, 5000);

            if (effectName === 'red_packet_rain') {
                this._startFallingItems(layer, '🧧', 30);
            } else if (effectName === 'heart_rain') {
                this._startFallingItems(layer, '💗', 30);
            } else if (effectName === 'fireworks') {
                this._startFireworks(layer);
            } else if (effectName === 'confetti') {
                this._startConfetti(layer);
            } else if (effectName === 'star_rain') {
                this._startFallingItems(layer, '⭐', 40);
            } else if (effectName === 'flower_rain') {
                this._startFallingItems(layer, '🌸', 30);
            } else if (effectName === 'bubble_rain') {
                this._startBubbleRain(layer);
            } else if (effectName === 'snow_rain') {
                this._startSnowRain(layer);
            } else if (effectName === 'meteor_shower') {
                this._startMeteorShower(layer);
            } else if (effectName === 'love_balloons') {
                this._startLoveBalloons(layer);
            } else if (effectName === 'birthday_party') {
                this._startConfetti(layer);
                this._startFallingItems(layer, '🎂', 15);
                this._startFallingItems(layer, '🎈', 15);
            } else if (effectName === 'cyber_glitch') {
                this._startCyberGlitch(layer);
            }
        },

        _startMeteorShower: function(layer) {
            // 简单的流星 CSS
            if (!document.getElementById('meteor-style')) {
                const s = document.createElement('style');
                s.id = 'meteor-style';
                s.textContent = `
                    .meteor {
                        position: absolute;
                        width: 2px;
                        height: 50px;
                        background: linear-gradient(to top, rgba(255,255,255,0), rgba(255,255,255,1));
                        opacity: 0;
                        transform: rotate(45deg);
                        animation: meteor-fall linear infinite;
                    }
                    @keyframes meteor-fall {
                        0% { opacity: 0; transform: translateY(-100px) translateX(0) rotate(45deg); }
                        10% { opacity: 1; }
                        100% { opacity: 0; transform: translateY(100vh) translateX(100vh) rotate(45deg); }
                    }
                `;
                document.head.appendChild(s);
            }
            for(let i=0; i<20; i++) {
                const m = document.createElement('div');
                m.className = 'meteor';
                m.style.left = Math.random() * 100 + '%';
                m.style.top = Math.random() * 50 + '%';
                m.style.animationDuration = (1 + Math.random()) + 's';
                m.style.animationDelay = (Math.random() * 3) + 's';
                layer.appendChild(m);
            }
        },

        _startLoveBalloons: function(layer) {
            const colors = ['#ff6b81', '#ff4d4f', '#ffadd2'];
            for(let i=0; i<15; i++) {
                const b = document.createElement('div');
                b.innerHTML = '🎈';
                b.style.cssText = `
                    position: absolute; bottom: -50px; left: ${Math.random()*100}%;
                    font-size: ${30 + Math.random()*20}px;
                    opacity: 0.8;
                    animation: floatUp ${4 + Math.random()*4}s linear infinite;
                    filter: hue-rotate(${Math.random()*30}deg);
                `;
                b.style.animationDelay = Math.random()*2 + 's';
                layer.appendChild(b);
            }
            if(!document.getElementById('float-anim')) {
                const s = document.createElement('style');
                s.id = 'float-anim';
                s.textContent = `@keyframes floatUp { to { transform: translateY(-120vh) rotate(${Math.random()*20-10}deg); opacity:0; } }`;
                document.head.appendChild(s);
            }
        },

        _startCyberGlitch: function(layer) {
            // 赛博朋克粒子效果
            for(let i=0; i<30; i++) {
                const p = document.createElement('div');
                p.style.cssText = `
                    position: absolute;
                    width: ${Math.random()*50+10}px; height: 2px;
                    background: ${Math.random()>0.5 ? '#0ff' : '#f0f'};
                    top: ${Math.random()*100}%; left: ${Math.random()*100}%;
                    opacity: 0;
                    box-shadow: 0 0 5px ${Math.random()>0.5 ? '#0ff' : '#f0f'};
                    animation: glitch-anim ${0.2+Math.random()*0.5}s infinite;
                `;
                p.style.animationDelay = Math.random()*2 + 's';
                layer.appendChild(p);
            }
            if(!document.getElementById('glitch-style')) {
                const s = document.createElement('style');
                s.id = 'glitch-style';
                s.textContent = `
                    @keyframes glitch-anim {
                        0% { opacity: 0; transform: translateX(0); }
                        50% { opacity: 1; transform: translateX(${Math.random()*20-10}px); }
                        100% { opacity: 0; transform: translateX(0); }
                    }
                `;
                document.head.appendChild(s);
            }
        },

        _startFallingItems: function(layer, emoji, count) {
            for (let i = 0; i < count; i++) {
                const item = document.createElement('div');
                item.innerText = emoji;
                item.style.cssText = `
                    position: absolute;
                    top: -50px;
                    left: ${Math.random() * 100}%;
                    font-size: ${20 + Math.random() * 20}px;
                    animation: fall ${2 + Math.random() * 3}s linear infinite;
                    opacity: ${0.5 + Math.random() * 0.5};
                `;
                
                // 随机延迟
                item.style.animationDelay = `${Math.random() * 2}s`;
                
                layer.appendChild(item);
            }

            // 注入动画样式
            if (!document.getElementById('effect-anim-style')) {
                const style = document.createElement('style');
                style.id = 'effect-anim-style';
                style.textContent = `
                    @keyframes fall {
                        to { transform: translateY(110vh) rotate(360deg); }
                    }
                `;
                document.head.appendChild(style);
            }
        },

        _startFireworks: function(layer) {
            // 简单的 CSS 烟花模拟
            for (let i = 0; i < 5; i++) {
                setTimeout(() => {
                    const x = 20 + Math.random() * 60;
                    const y = 20 + Math.random() * 40;
                    const firework = document.createElement('div');
                    firework.style.cssText = `
                        position: absolute; left: ${x}%; top: ${y}%;
                        width: 10px; height: 10px; border-radius: 50%;
                        box-shadow: 0 0 20px 10px #ffeb3b;
                        background: #ffeb3b;
                        animation: explode 0.5s ease-out forwards;
                    `;
                    layer.appendChild(firework);
                }, i * 800);
            }
            
            if (!document.getElementById('firework-anim-style')) {
                const style = document.createElement('style');
                style.id = 'firework-anim-style';
                style.textContent = `
                    @keyframes explode {
                        0% { transform: scale(1); opacity: 1; }
                        100% { transform: scale(20); opacity: 0; }
                    }
                `;
                document.head.appendChild(style);
            }
        },

        _startConfetti: function(layer) {
            const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4', '#009688', '#4caf50', '#8bc34a', '#cddc39', '#ffeb3b', '#ffc107', '#ff9800', '#ff5722'];
            
            for (let i = 0; i < 50; i++) {
                const conf = document.createElement('div');
                const bg = colors[Math.floor(Math.random() * colors.length)];
                conf.style.cssText = `
                    position: absolute; width: 10px; height: 10px; background: ${bg};
                    top: -10px; left: ${Math.random() * 100}%;
                    opacity: ${Math.random() + 0.5};
                    transform: skew(15deg) rotate(${Math.random() * 360}deg);
                    animation: fall ${2 + Math.random() * 2}s linear infinite;
                `;
                layer.appendChild(conf);
            }
        },

        _startBubbleRain: function(layer) {
            for (let i = 0; i < 20; i++) {
                const bubble = document.createElement('div');
                bubble.style.cssText = `
                    position: absolute; bottom: -50px; left: ${Math.random() * 100}%;
                    width: ${20 + Math.random() * 30}px; height: ${20 + Math.random() * 30}px;
                    border-radius: 50%; border: 1px solid rgba(255,255,255,0.5);
                    background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.1), rgba(255,255,255,0.05));
                    box-shadow: 0 0 10px rgba(255,255,255,0.2), inset 0 0 5px rgba(255,255,255,0.3);
                    animation: rise ${4 + Math.random() * 4}s ease-in infinite;
                    opacity: 0.6;
                `;
                bubble.style.animationDelay = `${Math.random() * 2}s`;
                layer.appendChild(bubble);
            }
            if (!document.getElementById('bubble-anim-style')) {
                const style = document.createElement('style');
                style.id = 'bubble-anim-style';
                style.textContent = `@keyframes rise { to { transform: translateY(-120vh) translateX(${Math.random()*50-25}px); opacity: 0; } }`;
                document.head.appendChild(style);
            }
        },

        _startSnowRain: function(layer) {
            for (let i = 0; i < 50; i++) {
                const snow = document.createElement('div');
                snow.style.cssText = `
                    position: absolute; top: -10px; left: ${Math.random() * 100}%;
                    width: ${3 + Math.random() * 5}px; height: ${3 + Math.random() * 5}px;
                    background: white; border-radius: 50%; filter: blur(1px);
                    opacity: ${0.5 + Math.random() * 0.5};
                    animation: fall ${5 + Math.random() * 5}s linear infinite;
                `;
                snow.style.animationDelay = `${Math.random() * 5}s`;
                layer.appendChild(snow);
            }
        },

        // ============================================================
        // 🖥️ HTML 渲染器 (HTML Viewer)
        // ============================================================

        openHtmlViewer: function(htmlContent, title = '礼物') {
            // 移除旧视图
            const old = document.getElementById('html-viewer-modal');
            if (old) old.remove();

            const modal = document.createElement('div');
            modal.id = 'html-viewer-modal';
            modal.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                z-index: 20000; background: #fff; display: flex; flex-direction: column;
                animation: slideInUp 0.3s ease;
            `;

            // 头部
            const header = document.createElement('div');
            header.style.cssText = `
                height: 50px; border-bottom: 1px solid #eee; display: flex;
                align-items: center; justify-content: space-between; padding: 0 15px;
                background: #f9f9f9; flex-shrink: 0;
            `;
            header.innerHTML = `
                <div style="font-weight:bold; color:#333;">${title}</div>
                <div style="cursor:pointer; padding:5px;" id="close-html-viewer">
                    <i class="fas fa-times" style="font-size:20px; color:#666;"></i>
                </div>
            `;

            // 内容容器 (使用 iframe 隔离样式)
            const iframeContainer = document.createElement('div');
            iframeContainer.style.cssText = 'flex: 1; width: 100%; position: relative;';
            
            const iframe = document.createElement('iframe');
            iframe.style.cssText = 'width: 100%; height: 100%; border: none;';
            
            iframeContainer.appendChild(iframe);
            modal.appendChild(header);
            modal.appendChild(iframeContainer);
            document.body.appendChild(modal);

            // 写入内容
            const doc = iframe.contentWindow.document;
            doc.open();
            
            // 注入高级基础样式，提升默认审美 (Glassmorphism + 动画)
            const baseStyle = `
                <style>
                    * { box-sizing: border-box; }
                    body { 
                        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                        margin: 0; padding: 20px;
                        display: flex; flex-direction: column; align-items: center; justify-content: center;
                        min-height: 100vh; text-align: center; color: #2d3748;
                        background: linear-gradient(120deg, #84fab0 0%, #8fd3f4 100%);
                        background-size: 400% 400%;
                        animation: gradientBG 15s ease infinite;
                    }
                    @keyframes gradientBG {
                        0% { background-position: 0% 50%; }
                        50% { background-position: 100% 50%; }
                        100% { background-position: 0% 50%; }
                    }
                    .card {
                        background: rgba(255, 255, 255, 0.75);
                        backdrop-filter: blur(16px);
                        -webkit-backdrop-filter: blur(16px);
                        border-radius: 24px;
                        padding: 40px;
                        box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.15);
                        border: 1px solid rgba(255, 255, 255, 0.4);
                        max-width: 90%;
                        width: 380px;
                        margin: auto;
                        transform: translateY(20px);
                        opacity: 0;
                        animation: cardEnter 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
                    }
                    @keyframes cardEnter {
                        to { transform: translateY(0); opacity: 1; }
                    }
                    h1 { 
                        font-size: 26px; margin-bottom: 12px; color: #1a202c; 
                        font-weight: 700; letter-spacing: -0.5px;
                    }
                    p { 
                        font-size: 16px; color: #4a5568; line-height: 1.7; margin-bottom: 20px;
                    }
                    button {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white; border: none; padding: 12px 28px;
                        border-radius: 50px; font-size: 16px; font-weight: 600; cursor: pointer;
                        margin-top: 10px; 
                        box-shadow: 0 4px 15px rgba(118, 75, 162, 0.3);
                        transition: all 0.3s ease;
                        position: relative; overflow: hidden;
                    }
                    button:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(118, 75, 162, 0.4); }
                    button:active { transform: scale(0.96); }
                    
                    /* 装饰性元素 */
                    .highlight { color: #667eea; font-weight: bold; }
                    .emoji-icon { font-size: 48px; margin-bottom: 15px; display: block; animation: bounce 2s infinite; }
                    
                    @keyframes bounce {
                        0%, 20%, 50%, 80%, 100% {transform: translateY(0);}
                        40% {transform: translateY(-10px);}
                        60% {transform: translateY(-5px);}
                    }
                    ::-webkit-scrollbar { width: 0px; background: transparent; }
                </style>
            `;
            
            // 如果 AI 没有包含 html/body 标签，我们帮它补全
            let finalHtml = htmlContent;
            if (!finalHtml.includes('<html') && !finalHtml.includes('<body')) {
                finalHtml = baseStyle + finalHtml;
            }

            doc.write(finalHtml);
            doc.close();

            // 绑定关闭事件
            document.getElementById('close-html-viewer').onclick = () => {
                modal.style.animation = 'slideOutDown 0.3s ease forwards';
                setTimeout(() => modal.remove(), 300);
            };

            // 注入动画样式
            if (!document.getElementById('viewer-anim-style')) {
                const s = document.createElement('style');
                s.id = 'viewer-anim-style';
                s.textContent = `
                    @keyframes slideInUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
                    @keyframes slideOutDown { from { transform: translateY(0); } to { transform: translateY(100%); } }
                `;
                document.head.appendChild(s);
            }
        },

        // ============================================================
        // 🧩 消息卡片渲染 (Message Card Renderer)
        // ============================================================
        
        renderHtmlCard: function(msg) {
            // 解析数据
            let title = '神秘礼物';
            let desc = '点击查看';
            let content = '';

            try {
                if (typeof msg.data === 'string' && msg.data.startsWith('{')) {
                    const d = JSON.parse(msg.data);
                    title = d.title || title;
                    desc = d.desc || desc;
                    content = d.html || '';
                } else if (typeof msg.data === 'object') {
                    title = msg.data.title || title;
                    desc = msg.data.desc || desc;
                    content = msg.data.html || '';
                }
            } catch(e) {
                console.error('HTML Card Parse Error', e);
            }

            // 如果内容为空，尝试从 content 字段读取（兼容纯指令模式）
            if (!content && msg.content && msg.content.includes('<')) {
                content = msg.content;
            }

            // 🔴 [修复] 兜底逻辑：如果HTML内容仍为空，生成一个默认页面防止报错
            if (!content) {
                content = `
                    <div class="card">
                        <div class="emoji-icon">🎁</div>
                        <h1>${title}</h1>
                        <p>${desc}</p>
                        <p style="font-size:12px;color:#999;margin-top:20px;">(这是一个神秘礼物)</p>
                    </div>
                `;
            }

            const encodedContent = encodeURIComponent(content).replace(/'/g, "%27");
            const encodedTitle = encodeURIComponent(title).replace(/'/g, "%27");

            return `
                <div class="msg-bubble" style="padding:0; background:transparent; box-shadow:none;">
                    <div onclick="window.HtmlFactory.openHtmlViewer(decodeURIComponent('${encodedContent}'), decodeURIComponent('${encodedTitle}'))" style="cursor:pointer;">
                        <div style="background:linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%); border-radius:12px; overflow:hidden; min-width:220px; box-shadow:0 4px 15px rgba(0,0,0,0.1); color:#fff;">
                            <div style="padding:15px; display:flex; align-items:center; gap:12px;">
                                <div style="width:40px; height:40px; background:rgba(255,255,255,0.2); border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:20px;">
                                    🎁
                                </div>
                                <div style="flex:1;">
                                    <div style="font-size:16px; font-weight:bold; margin-bottom:4px;">${title}</div>
                                    <div style="font-size:12px; opacity:0.9;">${desc}</div>
                                </div>
                                <i class="fas fa-chevron-right" style="opacity:0.7;"></i>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    };
})();
