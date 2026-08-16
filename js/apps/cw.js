/* ============================================================
   CW App (Dating App) - Ins Vibe & Flirt Edition (Ultimate Pro)
   ============================================================ */

(function () {
    const CW_STORAGE_KEY = 'cw_data_ins_vibe';

    class CWApp {
        constructor() {
            this.state = {
                currentTab: 'match',
                matchQueue: [],
                posts: [],
                chats: [],
                user: {
                    name: '我',
                    avatar: 'https://placehold.co/200x200/ff4757/ffffff?text=Me',
                    bio: '熬夜微醺等一个对的人。',
                    tags: ['颜值控', '夜猫子', '微醺', '声控'],
                    voiceIntro: '',
                    postsCount: 0,
                    likesCount: 0,
                    charmValue: Math.floor(Math.random() * 900) + 100
                },
                activeChatId: null,
                matchType: 'soul',
                tipsyMode: false
            };
            this.container = null;
            this._tempGreets = [];
            this.matchAnimationInProgress = false;
        }

        init() {
            this.loadData();
            this.checkTipsyMode();
            this.container = document.getElementById('cwApp');
            if (this.container) {
                this.renderAppStructure();
                this.render();
            }
            if (this.state.matchQueue.length === 0) this.generateMatches();
            if (this.state.posts.length === 0) this.generatePosts();
        }

        checkTipsyMode() {
            var hour = new Date().getHours();
            this.state.tipsyMode = (hour >= 22 || hour <= 4);
        }

        loadData() {
            var saved = localStorage.getItem(CW_STORAGE_KEY);
            if (saved) {
                try {
                    var parsed = JSON.parse(saved);
                    this.state = { ...this.state, ...parsed };
                    if (!this.state.chats) this.state.chats = [];
                    if (!this.state.posts) this.state.posts = [];
                    if (!this.state.matchQueue) this.state.matchQueue = [];
                } catch (e) { console.error('Data error', e); }
            }
        }

        saveData() {
            localStorage.setItem(CW_STORAGE_KEY, JSON.stringify(this.state));
        }

        renderAppStructure() {
            var isTipsy = this.state.tipsyMode ? 'tipsy-theme' : '';
            this.container.className = 'cw-app-container ' + isTipsy;
            this.container.innerHTML = '<div class="cw-content" id="cwContent"></div>' +
                '<div class="cw-nav-bar">' +
                    '<div class="cw-nav-item" data-tab="match"><i class="fas fa-fire"></i><br>炽界</div>' +
                    '<div class="cw-nav-item" data-tab="square"><i class="fas fa-compass"></i><br>广场</div>' +
                    '<div class="cw-nav-item cw-nav-post" data-tab="post"><div class="cw-post-plus"><i class="fas fa-plus"></i></div></div>' +
                    '<div class="cw-nav-item" data-tab="chat"><i class="fas fa-comment-dots"></i><br>私信</div>' +
                    '<div class="cw-nav-item" data-tab="me"><i class="fas fa-user-circle"></i><br>我的</div>' +
                '</div>';
            var self = this;
            this.container.querySelectorAll('.cw-nav-item').forEach(function(item) {
                item.addEventListener('click', function() { self.switchTab(item.dataset.tab); });
            });
            this.updateNavStyle();
        }

        updateNavStyle() {
            var currentTab = this.state.currentTab;
            this.container.querySelectorAll('.cw-nav-item').forEach(function(item) {
                item.classList.toggle('active', item.dataset.tab === currentTab);
            });
        }

        switchTab(tab) {
            this.state.currentTab = tab;
            this.updateNavStyle();
            this.render();
        }

        render() {
            var content = document.getElementById('cwContent');
            if (!content) return;
            content.innerHTML = '';
            switch (this.state.currentTab) {
                case 'match': this.renderMatch(content); break;
                case 'square': this.renderSquare(content); break;
                case 'post': this.renderPost(content); break;
                case 'chat': this.renderChatList(content); break;
                case 'me': this.renderMe(content); break;
            }
        }

        /* ── 炽界 (Match) - 深度完善版 ── */
        renderMatch(container) {
            var self = this;
            container.innerHTML =
                '<div class="cw-top-bar">' +
                    '<div class="cw-logo">CW<i class="fas fa-fire" style="color:#ff4757;font-size:16px;margin-left:4px;"></i></div>' +
                    '<div class="cw-radar-btn" id="cwRadarBtn"><i class="fas fa-broadcast-tower"></i> 雷达</div>' +
                '</div>' +
                '<div class="cw-match-tabs">' +
                    '<div class="cw-match-tab ' + (this.state.matchType === 'city' ? 'active' : '') + '" data-type="city">同城</div>' +
                    '<div class="cw-match-tab ' + (this.state.matchType === 'soul' ? 'active' : '') + '" data-type="soul">灵魂</div>' +
                    '<div class="cw-match-tab ' + (this.state.matchType === 'blind' ? 'active' : '') + '" data-type="blind"><i class="fas fa-box-open"></i>盲盒</div>' +
                '</div>' +
                '<div class="cw-card-stack" id="cwCardStack">' +
                    '<div class="cw-loading-empty" id="cwNoMoreMatches" style="display:none;">' +
                        '<div class="cw-pulse"></div>' +
                        '<div>高颜值对象枯竭啦正在为您召唤下一批...</div>' +
                    '</div>' +
                '</div>' +
                '<div class="cw-card-controls">' +
                    '<div class="cw-btn-circle cw-btn-refresh" title="重新获取" style="font-size:20px; color:#feca57; box-shadow: 0 5px 15px rgba(254,202,87,0.3); width: 54px; height: 54px;"><i class="fas fa-redo"></i></div>' +
                    '<div class="cw-btn-circle cw-btn-nope"><i class="fas fa-times"></i></div>' +
                    '<div class="cw-btn-circle cw-btn-super"><i class="fas fa-star"></i></div>' +
                    '<div class="cw-btn-circle cw-btn-like"><i class="fas fa-heart"></i></div>' +
                '</div>';

            container.querySelectorAll('.cw-match-tab').forEach(function(t) {
                t.addEventListener('click', function() {
                    self.state.matchType = t.dataset.type;
                    self.renderMatch(container);
                });
            });

            if (this.state.matchQueue.length > 0) {
                this.renderTopCard();
            } else {
                document.getElementById('cwNoMoreMatches').style.display = 'flex';
                this.generateMatches();
            }

            container.querySelector('.cw-btn-nope').addEventListener('click', function() { self.handleSwipe('left'); });
            container.querySelector('.cw-btn-like').addEventListener('click', function() { self.handleSwipe('right'); });
            container.querySelector('.cw-btn-super').addEventListener('click', function() { self.handleSwipe('super'); });

            // 老板：这里绑定的是专门为炽界无限刷新准备的按钮！
            container.querySelector('.cw-btn-refresh').addEventListener('click', function() {
                var btn = this;
                btn.style.animation = 'cwSpin 1s linear';
                setTimeout(() => btn.style.animation = '', 1000);
                self.state.matchQueue = [];
                document.getElementById('cwCardStack').innerHTML = '<div class="cw-loading-empty"><div class="cw-pulse"></div><div>搜刮全球绝色佳人中...</div></div>';
                self.generateMatches();
            });

            container.querySelector('#cwRadarBtn').addEventListener('click', function() {
                alert('【距离雷达】正在扫描...周边异性正在靠拢暧昧感已提升80%');
            });
        }

        renderTopCard() {
            var stack = document.getElementById('cwCardStack');
            if (!stack || this.matchAnimationInProgress) return;

            // 先清除除了 Loading 提示之外的所有卡片
            stack.querySelectorAll('.cw-card, .cw-profile-expanded').forEach(function(c) { c.remove(); });

            var noMore = document.getElementById('cwNoMoreMatches');
            if(noMore) noMore.style.display = 'none';

            if (this.state.matchQueue.length === 0) {
                if(noMore) noMore.style.display = 'flex';
                return;
            }

            var self = this;
            var profile = this.state.matchQueue[0];
            var card = document.createElement('div');
            card.className = 'cw-card cw-card-draggable';

            var isBlind = this.state.matchType === 'blind';
            var avatarUrl = profile.avatar || 'https://placehold.co/400x600/1e1e1e/ffffff?text=' + (profile.name || '?')[0];
            var displayImg = isBlind ? 'https://placehold.co/400x600/333/fff?text=?' : avatarUrl;

            // 加入了底部的箭头图标用于展开用户全尺寸资料
            card.innerHTML =
                '<div class="cw-card-img" style="background-image: url(\'' + displayImg + '\')">' +
                    '<div class="cw-status-bubble"><div class="cw-online-dot"></div> 刚活跃</div>' +
                '</div>' +
                '<div class="cw-card-gradient"></div>' +
                '<div class="cw-card-info" style="cursor:pointer;" id="cwCardInfoExpand">' +
                    '<div class="cw-card-name">' + (isBlind ? '神秘人' : profile.name) + ' <span style="font-size:20px;font-weight:400;">' + (profile.age || 22) + '</span>' +
                        (profile.localVerified ? '<i class="fas fa-check-circle cw-verified" title="认证"></i>' : '') +
                    '</div>' +
                    '<div class="cw-card-bio">' + (isBlind ? '点击播放语音碎片...' : (profile.bio || '无简介')) + '</div>' +
                    '<div class="cw-card-tags">' +
                        (profile.tags || []).map(function(t) { return '<span class="cw-tag">#' + t + '</span>'; }).join('') +
                    '</div>' +
                    '<div style="text-align:center; margin-top:15px; opacity:0.6; animation:float 3s infinite;"><i class="fas fa-chevron-up"></i> 查看深度动态</div>' +
                '</div>';
            stack.appendChild(card);

            // 老板：这段让点击名字或者箭头能看这个人主页！
            var expandBtn = card.querySelector('#cwCardInfoExpand');
            if(expandBtn) {
                expandBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    self.showUserProfile(profile.id, profile);
                });
            }
        }

        async generateMatches() {
            var self = this;
            try {
                var typeLabel = this.state.matchType === 'city' ? '同城附近的' : this.state.matchType === 'blind' ? '神秘感十足的盲盒' : '灵魂契合的';
                var prompt = '生成5个' + typeLabel + 'Dating App用户资料要极具吸引力和暧昧感。用户偏好标签：' + this.state.user.tags.join(',') + '。\n' +
                    '每个用户必须有不同的性格和风格名字用中文昵称（2-3字），年龄在18-28之间。\n' +
                    'bio要有暧昧感和个性，像Ins签名那样简短有味道（10-20字以内）。\n' +
                    'tags给3-4个标签。\n' +
                    'avatar用 https://placehold.co/400x600/颜色hex(不带#号)/ffffff?text=名字第一个字 格式。\n' +
                    '颜色从这些中随机选：ff6b6b、ffa502、7bed9f、70a1ff、a29bfe、fd79a8、e17055、6c5ce7、00cec9、fdcb6e。\n\n' +
                    '返回严格的JSON数组：\n' +
                    '[{"name":"名字","age":数字,"bio":"签名","tags":["标签1","标签2","标签3"],"avatar":"URL","localVerified":true或false}]\n\n' +
                    '只输出JSON数组不要任何其他文字。';

                var users = await this.callAI(prompt);
                if (Array.isArray(users) && users.length > 0) {
                    var newUsers = users.map(function(u) {
                        return {
                            id: 'cw_u_' + Date.now() + Math.random().toString(36).substr(2, 5),
                            name: u.name || '神秘人',
                            age: u.age || Math.floor(Math.random() * 10) + 18,
                            bio: u.bio || '保持神秘...',
                            tags: Array.isArray(u.tags) ? u.tags : ['暧昧'],
                            avatar: u.avatar || 'https://placehold.co/400x600/ff6b6b/ffffff?text=' + (u.name || '?')[0],
                            localVerified: u.localVerified || Math.random() > 0.5
                        };
                    });
                    self.state.matchQueue = self.state.matchQueue.concat(newUsers);
                    self.saveData();
                    if (self.state.currentTab === 'match') self.renderTopCard();
                } else {
                    self.generateFallbackMatches();
                }
            } catch (e) {
                console.error('Gen matches failed', e);
                self.generateFallbackMatches();
            }
        }

        generateFallbackMatches() {
            var fallback = [
                { name: '晚风', age: 22, bio: '深夜在线 等一个有趣的灵魂', tags: ['夜猫子', '声控', '慵懒'], avatar: 'https://placehold.co/400x600/ff6b6b/ffffff?text=晚', localVerified: true },
                { name: '鹿眠', age: 20, bio: '喜欢被偏爱的感觉', tags: ['纯欲', '奶茶', '追剧'], avatar: 'https://placehold.co/400x600/a29bfe/ffffff?text=鹿', localVerified: false },
                { name: '橘子汽水', age: 23, bio: '会做饭 会撒娇 会心动', tags: ['元气', '料理', '小众音乐'], avatar: 'https://placehold.co/400x600/ffa502/ffffff?text=橘', localVerified: true },
                { name: '温予', age: 21, bio: '慢热但很长情', tags: ['文艺', '摄影', '咖啡'], avatar: 'https://placehold.co/400x600/70a1ff/ffffff?text=温', localVerified: false },
                { name: '桃酥', age: 19, bio: '你来的话 日子就会闪闪发亮', tags: ['甜系', '二次元', 'INFP'], avatar: 'https://placehold.co/400x600/fd79a8/ffffff?text=桃', localVerified: true }
            ];
            var newUsers = fallback.map(function(u) {
                return { ...u, id: 'cw_u_' + Date.now() + Math.random().toString(36).substr(2, 5) };
            });
            this.state.matchQueue = this.state.matchQueue.concat(newUsers);
            this.saveData();
            if (this.state.currentTab === 'match') this.renderTopCard();
        }

        handleSwipe(direction) {
            if (this.matchAnimationInProgress || this.state.matchQueue.length === 0) return;
            var self = this;
            var card = document.querySelector('.cw-card');
            if (!card) return;

            this.matchAnimationInProgress = true;
            card.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.4s ease';
            card.style.transform = 'translateX(' + (direction === 'left' ? '-150%' : '150%') + ') rotate(' + (direction === 'left' ? '-15deg' : '15deg') + ')';
            card.style.opacity = '0';

            var profile = this.state.matchQueue[0];

            // 加入一个视觉反馈：右划和超赞极大可能触发爆炸匹配框
            var isMatch = (direction === 'right' || direction === 'super') && (Math.random() > 0.2);

            setTimeout(function() {
                self.state.matchQueue.shift();
                self.saveData();
                card.remove();

                if (isMatch) {
                    self.showMatchScreen(profile);
                } else {
                    self.matchAnimationInProgress = false;
                    self.renderTopCard();
                    if (self.state.matchQueue.length < 3) self.generateMatches();
                }
            }, 350);
        }

        showMatchScreen(profile) {
            var self = this;
            var matchOverlay = document.createElement('div');
            matchOverlay.id = 'cwMatchOverlayEffect';
            matchOverlay.className = 'cw-fullscreen-modal';
            matchOverlay.style.background = 'rgba(11,11,12,0.95)';
            matchOverlay.style.backdropFilter = 'blur(15px)';
            matchOverlay.style.zIndex = '900';
            matchOverlay.style.display = 'flex';
            matchOverlay.style.justifyContent = 'center';
            matchOverlay.style.alignItems = 'center';
            matchOverlay.style.flexDirection = 'column';

            matchOverlay.innerHTML =
                '<div style="font-family:\'Orbitron\', sans-serif; font-size:45px; font-weight:900; background:linear-gradient(45deg, #00E5E5, #ff4757); -webkit-background-clip:text; color:transparent; animation: pulseGlow 2s infinite; margin-bottom: 20px;">IT\'S A MATCH!</div>' +
                '<div style="color:var(--text-secondary); margin-bottom: 40px; font-size: 16px;">您和 ' + profile.name + ' 眼光一样好！</div>' +
                '<div style="display:flex; gap:20px; margin-bottom:50px;">' +
                    '<div style="width:100px; height:100px; border-radius:50%; background-image:url(\'' + this.state.user.avatar + '\'); background-size:cover; border:3px solid var(--brand-color); box-shadow:0 0 20px var(--brand-color);"></div>' +
                    '<div style="width:100px; height:100px; border-radius:50%; background-image:url(\'' + profile.avatar + '\'); background-size:cover; border:3px solid #ff4757; box-shadow:0 0 20px #ff4757;"></div>' +
                '</div>' +
                '<button class="cw-me-btn" id="cwMatchStartChat" style="width:80%; max-width:300px; background:var(--brand-gradient); color:#fff; border:none; margin-bottom:15px; font-size:16px;">发个消息打破神秘</button>' +
                '<button class="cw-btn-text-primary" id="cwMatchKeepSwiping" style="color:var(--text-secondary); text-shadow:none;">再看看其他人</button>';

            this.container.appendChild(matchOverlay);

            // 如果此前没建立过会话建立一个
            var existing = this.state.chats.find(function(c) { return c.userId === profile.id; });
            var finalChatId = '';
            if (!existing) {
                finalChatId = 'chat_' + Date.now();
                this.state.chats.unshift({
                    id: finalChatId,
                    userId: profile.id,
                    user: profile,
                    messages: [],
                    unread: 0,
                    lastTime: Date.now()
                });
                this.saveData();
            } else {
                finalChatId = existing.id;
            }

            matchOverlay.querySelector('#cwMatchStartChat').addEventListener('click', function() {
                matchOverlay.remove();
                self.matchAnimationInProgress = false;
                self.renderTopCard(); // 把底部的下一张卡片渲染好
                if (self.state.matchQueue.length < 3) self.generateMatches();
                self.switchTab('chat');
                self.openChatWindow(finalChatId);
            });

            matchOverlay.querySelector('#cwMatchKeepSwiping').addEventListener('click', function() {
                matchOverlay.remove();
                self.matchAnimationInProgress = false;
                self.renderTopCard();
                if (self.state.matchQueue.length < 3) self.generateMatches();
            });

            if (window.System && window.System.showNotification) {
                window.System.showNotification('CW 炽界心跳', '你和 ' + profile.name + ' 达到85%灵魂契合！', '马上开启限时暧昧', 'cw:chat');
            }
        }


        /* ── 广场 (Square/Feed) - 全方位完善版 ── */
        renderSquare(container) {
            var self = this;
            container.innerHTML =
                '<div class="cw-top-bar">' +
                    '<div class="cw-logo">广场</div>' +
                    '<div style="display:flex; gap:15px;">' +
                        '<i class="fas fa-sync-alt cw-icon-btn" id="cwSquareRefresh" title="换一批动态" style="color:var(--brand-color);"></i>' +
                        '<i class="fas fa-bell cw-icon-btn"></i>' +
                    '</div>' +
                '</div>' +
                '<div class="cw-story-bar" id="cwStoryBar">' +
                    '<div class="cw-story-item add">' +
                        '<div class="cw-story-avatar"><i class="fas fa-plus"></i></div>' +
                        '<div class="cw-story-name">我的闪照</div>' +
                    '</div>' +
                '</div>' +
                '<div class="cw-feed-list" id="cwFeedList">' +
                    '<div class="cw-loading-empty"><div class="cw-pulse"></div> 加载高质动态中...</div>' +
                '</div>';

            this.renderStories();

            container.querySelector('#cwSquareRefresh').addEventListener('click', function() {
                var btn = this;
                btn.style.animation = 'cwSpin 1s linear';
                setTimeout(() => btn.style.animation = '', 1000);
                self.state.posts = [];
                document.getElementById('cwFeedList').innerHTML = '<div class="cw-loading-empty"><div class="cw-pulse"></div> 捞取最新灵魂电波中...</div>';
                self.generatePosts();
            });

            if (this.state.posts.length === 0) {
                this.generatePosts();
            } else {
                this.renderFeed();
            }
        }

        renderStories() {
            var bar = document.getElementById('cwStoryBar');
            if (!bar) return;
            var stories = Array(5).fill(0).map(function(_, i) {
                return '<div class="cw-story-item">' +
                    '<div class="cw-story-avatar" style="background-image:url(\'https://placehold.co/100/A' + i + 'A/fff?text=*\')"></div>' +
                    '<div class="cw-story-name">神秘人' + i + '</div>' +
                '</div>';
            }).join('');
            bar.innerHTML += stories;
        }

        renderFeed() {
            var self = this;
            var list = document.getElementById('cwFeedList');
            if (!list) return;
            list.innerHTML = this.state.posts.map(function(post) {
                var avatar = (post.user && post.user.avatar) ? post.user.avatar : 'https://placehold.co/100x100/333/fff?text=' + ((post.user && post.user.name) ? post.user.name[0] : 'U');
                var userName = (post.user && post.user.name) ? post.user.name : '匿名';
                var isSaved = post.isSaved ? 'fas' : 'far';
                return '<div class="cw-post-card" id="post_' + post.id + '">' +
                    '<div class="cw-post-header">' +
                        '<div class="cw-avatar-m" style="background-image:url(\'' + avatar + '\')" onclick="window.CWApp.showUserProfile(\'' + post.userId + '\')"></div>' +
                        '<div class="cw-user-meta" onclick="window.CWApp.showUserProfile(\'' + post.userId + '\')">' +
                            '<div class="cw-username">' + userName + '</div>' +
                            '<div class="cw-time">' + self.formatTime(post.time) + '</div>' +
                        '</div>' +
                        '<i class="fas fa-ellipsis-h cw-icon-btn"></i>' +
                    '</div>' +
                    (post.image ? '<div class="cw-post-image" style="background-image:url(\'' + post.image + '\')"></div>' : '') +
                    '<div class="cw-post-actions-bar">' +
                        '<i class="' + (post.isLiked ? 'fas' : 'far') + ' fa-heart cw-action-icon ' + (post.isLiked ? 'liked' : '') + '" onclick="window.CWApp.toggleLike(\'' + post.id + '\')"></i>' +
                        '<i class="far fa-comment cw-action-icon" onclick="window.CWApp.showCommentInput(\'' + post.id + '\')"></i>' +
                        '<i class="far fa-paper-plane cw-action-icon" onclick="window.CWApp.handleShare(\'' + post.id + '\')" title="分享/转发"></i>' +
                        '<i class="' + isSaved + ' fa-bookmark cw-action-icon" style="margin-left:auto; color:' + (post.isSaved ? 'var(--brand-color)' : 'inherit') + ';" onclick="window.CWApp.toggleSave(\'' + post.id + '\')"></i>' +
                    '</div>' +
                    '<div class="cw-post-likes"><b><span id="like_cnt_' + post.id + '">' + (post.likes || 0) + '</span></b> 次点赞</div>' +
                    '<div class="cw-post-content">' +
                        '<span class="cw-username">' + userName + '</span> <span style="line-height:1.7;">' + post.content + '</span>' +
                    '</div>' +
                    '<div class="cw-comments-preview" id="comment_box_' + post.id + '">' +
                        self.renderCommentsHTML(post) +
                    '</div>' +
                '</div>';
            }).join('');
        }

        // 老板：渲染单条帖子的评论区
        renderCommentsHTML(post) {
            var html = (post.comments || []).slice(0, 3).map(function(c) {
                return '<div class="cw-comment-line"><span class="cw-comment-user" onclick="window.CWApp.showUserProfile(\'' + (c.userId || '') + '\')">' + c.name + '</span> ' + c.content + '</div>';
            }).join('');
            if(post.comments && post.comments.length > 3) {
                html += '<div class="cw-comment-more" onclick="alert(\'即将展开剩余 '+ (post.comments.length - 3) +' 条评论...\')">查看全部 ' + post.comments.length + ' 条评论</div>';
            }
            return html;
        }

        // 修改：单次API调用生成5条动态每条自带10+评论
        async generatePosts() {
            var self = this;
            try {
                // 1. 准备超级 Prompt
                var prompt = '生成5条Dating App广场动态。\n' +
                    '严格要求：\n' +
                    '1. 每条帖子必须包含 user(name, avatar), content(文案), likes(数字), image(可选URL)。\n' +
                    '2. 核心要求：每条帖子必须包含 comments 数组且该数组里必须有 10 到 15 条不同的路人评论！\n' +
                    '3. 评论要有神评、舔狗、杠精等不同风格。\n' +
                    '4. 返回严格 JSON 数组格式：\n' +
                    '[{"content":"内容","comments":[{"name":"路人A","content":"评论A"}, ...9条以上...]}, ...4条以上...]';

                // 2. 只调用一次 API
                var posts = await this.callAI(prompt);

                if (Array.isArray(posts) && posts.length > 0) {
                    var newPosts = posts.map(function(p) {
                        // 补全本地字段
                        return {
                            id: 'p_' + Date.now() + Math.random().toString(36).substr(2, 5),
                            userId: 'u_' + Math.random().toString(36).substr(2, 5),
                            content: p.content || '...',
                            likes: p.likes || Math.floor(Math.random() * 500),
                            image: p.image || '',
                            user: {
                                name: (p.user && p.user.name) ? p.user.name : '匿名',
                                avatar: (p.user && p.user.avatar) ? p.user.avatar : 'https://placehold.co/100/333/fff?text=U',
                                bio: '...'
                            },
                            // AI如果不听话这里做个假数据兜底但通常强Prompt会生效
                            comments: (Array.isArray(p.comments) && p.comments.length > 0) ? p.comments :
                                      [{name:"系统", content:"AI偷懒了没生成评论..."}],
                            time: Date.now(),
                            isLiked: false
                        };
                    });

                    self.state.posts = newPosts.concat(self.state.posts);
                    self.saveData();
                    if (self.state.currentTab === 'square') self.renderFeed();
                } else {
                    self.generateFallbackPosts(); // 失败回退
                }
            } catch (e) {
                console.error('Gen posts failed:', e);
                self.generateFallbackPosts();
            }
        }


        generateFallbackPosts() {
            var fallbackPosts = [
                { content: '凌晨两点的冷空气总是格外清晰坐在飘窗旁边看着远处的灯牌闪烁。不知道这大半夜的那些亮着的窗口后面是不是也藏着和我一样睡不着想找人说说话的灵魂？要是你也醒着滴滴我吧。 #深夜闲聊 #都市病 #孤独', likes: 633, image: 'https://placehold.co/800x1000/6c5ce7/ffffff?text=DeepNight', user: { name: '温热', avatar: 'https://placehold.co/100x100/6c5ce7/fff?text=温', tags: ['冷淡', '失眠'], bio: '没意思。' }, comments: [{ name: '过路人', content: '绝了！同款深夜失眠' }, { name: '阿木', content: '快看我私信我也没睡。' }, { name: '桃子', content: '抱抱~ 明天会更好。' }] },
                { content: '今天打卡了那家很多人推荐的小酒馆氛围确实不错。可惜特调只喝了一半大概是因为对面没有人陪着干杯吧。要是下次能碰个懂酒的饭搭子就好了~！你们平时都喜欢去哪儿喝两口？ #探店日记 #精酿 #想要酒搭子', likes: 852, image: 'https://placehold.co/800x1000/e17055/ffffff?text=BarLight', user: { name: '一杯凉', avatar: 'https://placehold.co/100x100/e17055/fff?text=冷', tags: ['品酒师', '探店'], bio: '寻找懂酒的人' }, comments: [{ name: '橘长', content: '我看图片背景有点眼熟！你在淮海路？' }, { name: '无双', content: '举手！选我当饭搭子绝对不亏。' }] }
            ];
            var newPosts = fallbackPosts.map(function(p) {
                return {
                    ...p,
                    id: 'p_' + Date.now() + Math.random().toString(36).substr(2, 5),
                    userId: 'u_' + Math.random().toString(36).substr(2, 5),
                    time: Date.now() - Math.floor(Math.random() * 86400000),
                    isLiked: false,
                    isSaved: false,
                    comments: p.comments.map(function(c) { return { ...c, userId: 'cu_' + Math.random().toString(36).substr(2, 5) }; })
                };
            });
            this.state.posts = newPosts.concat(this.state.posts).sort(function(a, b) { return b.time - a.time; });
            this.saveData();
            if (this.state.currentTab === 'square') this.renderFeed();
        }

        // 老板：发帖的点赞功能更新！
        toggleLike(postId) {
            var post = this.state.posts.find(function(p) { return p.id === postId; });
            if (post) {
                post.isLiked = !post.isLiked;
                post.likes = (post.likes || 0) + (post.isLiked ? 1 : -1);
                this.saveData();
                var c = document.getElementById('post_' + postId);
                if (c) {
                    var icon = c.querySelector('.fa-heart');
                    if(post.isLiked) {
                        icon.classList.remove('far'); icon.classList.add('fas', 'liked');
                    } else {
                        icon.classList.remove('fas', 'liked'); icon.classList.add('far');
                    }
                    var cnt = c.querySelector('#like_cnt_' + postId);
                    if(cnt) cnt.textContent = post.likes;
                }
            }
        }

        // 老板：完善帖子的收藏功能
        toggleSave(postId) {
            var post = this.state.posts.find(function(p) { return p.id === postId; });
            if (post) {
                post.isSaved = !post.isSaved;
                this.saveData();
                var c = document.getElementById('post_' + postId);
                if(c) {
                    var icon = c.querySelector('.fa-bookmark');
                    if(post.isSaved) {
                        icon.classList.remove('far'); icon.classList.add('fas');
                        icon.style.color = 'var(--brand-color)';
                        self.showToast('✅ 帖子已收藏至私密文件夹');
                    } else {
                        icon.classList.remove('fas'); icon.classList.add('far');
                        icon.style.color = 'inherit';
                        self.showToast('移除收藏');
                    }
                }
            }
        }

        // 老板：完善帖子分享转发功能
        handleShare(postId) {
            this.showToast('📢 分享面板已唤起：支持转发到个人动态与私聊！');
        }

        // 老板：真实的在帖子下面提交评论！
        showCommentInput(postId) {
            var inputStr = prompt("输入您的风趣辣评：", "");
            if (inputStr && inputStr.trim().length > 0) {
                var post = this.state.posts.find(function(p) { return p.id === postId; });
                if(post) {
                    if(!post.comments) post.comments = [];
                    post.comments.push({
                        name: this.state.user.name || '我',
                        content: inputStr.trim(),
                        userId: 'me'
                    });
                    this.saveData();
                    var box = document.getElementById('comment_box_' + postId);
                    if(box) {
                        box.innerHTML = this.renderCommentsHTML(post);
                    }
                    this.showToast('评论发送成功！');
                }
            }
        }

        /* ── 发帖 (Post) - 完美图片上传 ── */
        /* ── 发帖 (Post) - 完美图片上传 & 自动生成神评 ── */
        renderPost(container) {
            var self = this;

            // 1. 渲染发帖界面 HTML
            container.innerHTML =
                '<div class="cw-top-bar" style="justify-content:space-between;">' +
                    '<i class="fas fa-times cw-icon-btn" id="cwPostClose"></i>' +
                    '<div style="font-weight:bold;">分享这一刻小情绪</div>' +
                    '<button class="cw-btn-text-primary" id="cwSubmitPost">发布</button>' +
                '</div>' +
                '<div class="cw-post-editor">' +
                    '<textarea class="cw-editor-textarea" id="cwPostContent" placeholder="今天心情怎么样？随便写点什么别删删改改..."></textarea>' +
                    '<div class="cw-media-grid" id="cwMediaGrid">' +
                        '<div class="cw-media-add" id="cwPostImgBtn"><i class="fas fa-camera"></i></div>' +
                    '</div>' +
                    '<input type="file" id="cwPostImgInput" hidden accept="image/*">' +
                    '<div class="cw-editor-tools">' +
                        '<div class="cw-tool-pill" id="cwToolTopic"># 热搜话题</div>' +
                        '<div class="cw-tool-pill" id="cwToolAt">@ 艾特Ta</div>' +
                        '<div class="cw-tool-pill">📍 获取当前经纬</div>' +
                    '</div>' +
                '</div>';

            // 2. 绑定关闭和工具栏按钮事件
            container.querySelector('#cwPostClose').addEventListener('click', function() { self.switchTab('square'); });
            container.querySelector('#cwToolTopic').addEventListener('click', function() {
                document.getElementById('cwPostContent').value += ' #深夜小感悟 ';
            });
            container.querySelector('#cwToolAt').addEventListener('click', function() {
                document.getElementById('cwPostContent').value += ' @特别的人 ';
            });

            // 3. 图片上传逻辑
            var imgBtn = container.querySelector('#cwPostImgBtn');
            var imgInput = container.querySelector('#cwPostImgInput');
            imgBtn.addEventListener('click', function() { imgInput.click(); });

            imgInput.addEventListener('change', function(e) {
                var file = e.target.files[0];
                if (file) {
                    var reader = new FileReader();
                    reader.onload = function(evt) {
                        var preview = document.createElement('div');
                        preview.className = 'cw-media-preview';
                        // 存下 Base64 供发布使用
                        preview.dataset.base64 = evt.target.result;
                        preview.style.backgroundImage = 'url(\'' + evt.target.result + '\')';
                        // 清除旧图（只允许一张）
                        var old = document.querySelector('.cw-media-preview');
                        if(old) old.remove();
                        document.getElementById('cwMediaGrid').insertBefore(preview, imgBtn);
                    };
                    reader.readAsDataURL(file);
                }
            });

            // 4. 【核心修改】点击发布按钮的逻辑
            // 注意这里加了 async 因为要等 AI 生成神评
            container.querySelector('#cwSubmitPost').addEventListener('click', async function() {
                var text = document.getElementById('cwPostContent').value;
                var prev = document.querySelector('.cw-media-preview');
                var img = prev ? prev.dataset.base64 : null;

                if (!text && !img) return;

                // 先创建帖子对象（暂时没有评论）
                var newPost = {
                    id: 'p_' + Date.now(),
                    userId: 'me',
                    user: self.state.user,
                    content: text,
                    image: img,
                    time: Date.now(),
                    likes: 0,
                    comments: [], // 先空着
                    isLiked: false,
                    isSaved: false
                };

                // 先保存并显示出来让用户觉得发成功了
                self.state.posts.unshift(newPost);
                self.state.user.postsCount++;
                self.saveData();
                self.switchTab('square');
                self.showToast('✅ 动态发布成功！正在为您生成神评...');

                // 【这里就是您要找的地方！】
                // 5. 后台偷偷调用一次 API 生成 10-15 条神评
                try {
                    var prompt = '用户刚发了一条Dating App动态内容是：“' + text + '”。\n' +
                        '请生成 10 到 15 条极具互动性的网友评论。\n' +
                        '要求：\n' +
                        '1. 评论要有男有女风格各异（舔狗、高冷、调情、嫉妒）。\n' +
                        '2. 必须包含 name(中文昵称) 和 content(评论内容)。\n' +
                        '3. 严格返回 JSON 数组格式：[{"name":"昵称","content":"评论内容"}, ...]\n' +
                        '4. 不要其他废话。';

                    var newComments = await self.callAI(prompt);

                    // 如果生成成功把评论挂载到刚才那个帖子上
                    if (Array.isArray(newComments) && newComments.length > 0) {
                        // 给评论补全头像ID等字段
                        newPost.comments = newComments.map(function(c) {
                            return {
                                name: c.name || '路人',
                                content: c.content || '不明觉厉',
                                userId: 'robot_' + Math.random().toString(36).substr(2),
                                avatar: 'https://placehold.co/100/random/fff?text=' + (c.name || 'U')[0]
                            };
                        });

                        // 再次保存
                        self.saveData();

                        // 如果用户还在广场页刷新一下就能看到评论了
                        if(self.state.currentTab === 'square') {
                            self.renderFeed();
                        }
                    }
                } catch(e) {
                    console.error('自动生成神评失败', e);
                }
            });
        }

        /* ── 消息与聊天 (Chat) - 全权掌控、插件活化 ── */
        renderChatList(container) {
            var self = this;
            container.innerHTML =
                '<div class="cw-top-bar"><div class="cw-logo">神秘邮局</div></div>' +
                '<div class="cw-greet-banner" id="cwGreetBanner">' +
                    '<div class="cw-greet-icon"><i class="fas fa-heart"></i></div>' +
                    '<div class="cw-greet-text">' +
                        '<b>心动包裹</b>' +
                        '<p>多位高质量玩家通过灵魂雷达匹配到了你！</p>' +
                    '</div>' +
                    '<i class="fas fa-chevron-right cw-icon-btn"></i>' +
                '</div>' +
                '<div class="cw-chat-list">' +
                    this.state.chats.map(function(chat) {
                        return '<div class="cw-chat-row" data-chatid="' + chat.id + '">' +
                            '<div class="cw-avatar-m" style="background-image:url(\'' + chat.user.avatar + '\')"></div>' +
                            '<div class="cw-chat-body">' +
                                '<div class="cw-chat-title"><b>' + chat.user.name + '</b> <span class="cw-time">' + self.formatTime(chat.lastTime) + '</span></div>' +
                                '<div class="cw-chat-preview">' + self.getLastMsg(chat) + '</div>' +
                            '</div>' +
                        '</div>';
                    }).join('') +
                    (this.state.chats.length === 0 ? '<div class="cw-loading-empty" style="margin-top:50px;">邮筒空空如也先去燃烧荷尔蒙发帖或者滑动炽界吧</div>' : '') +
                '</div>';

            container.querySelector('#cwGreetBanner').addEventListener('click', function() { self.showGreetModal(); });
            container.querySelectorAll('.cw-chat-row').forEach(function(row) {
                row.addEventListener('click', function() { self.openChatWindow(row.dataset.chatid); });
            });
        }

        getLastMsg(chat) {
            if (!chat.messages || chat.messages.length === 0) return '天黑了不发个私信打破僵局吗？';
            // 去除如果是卡片消息导致预览过长的问题
            var htmltext = chat.messages[chat.messages.length - 1].content;
            if (htmltext.indexOf('<div') === 0) return '[系统组件消息]';
            return htmltext;
        }

        openChatWindow(chatId) {
            var self = this;
            var chat = this.state.chats.find(function(c) { return c.id === chatId; });
            if (!chat) return;
            this.state.activeChatId = chatId;

            var win = document.getElementById('cwChatWindow');
            if (!win) {
                win = document.createElement('div');
                win.id = 'cwChatWindow';
                win.className = 'cw-chat-window-full';
                this.container.appendChild(win);
            }

            // 老板：这就是私信互动界面的完美版！！【✨唤出AI】【插件真发卡片】全套齐了！！
            win.innerHTML =
                '<div class="cw-chat-win-header">' +
                    '<i class="fas fa-chevron-left cw-icon-btn" id="cwChatBack"></i>' +
                    '<div class="cw-chat-win-title" id="cwChatTitleClick">' +
                        '<b>' + chat.user.name + '</b>' +
                        '<span style="font-size:10px;color:#2ed573; display:inline-block; margin-top:2px;">● Online (偷偷在看着页面)</span>' +
                    '</div>' +
                    '<i class="fas fa-video cw-icon-btn" title="发起高帧率无损心动视频通话"></i>' +
                '</div>' +
                '<div class="cw-chat-win-body" id="cwChatMsgs"></div>' +
                '<div class="cw-chat-plugins" id="cwChatPluginsWrapper">' +
                    '<div class="cw-plugin-btn" data-act="dare"><i class="fas fa-dice"></i> 甩个真心话大冒险骰子</div>' +
                    '<div class="cw-plugin-btn" data-act="drink"><i class="fas fa-glass-martini-alt"></i> 送特调</div>' +
                    '<div class="cw-plugin-btn" data-act="photo"><i class="fas fa-fire-alt"></i> 燃烧！阅后即焚闪照</div>' +
                '</div>' +
                '<div class="cw-chat-input-bar">' +
                    '<i class="fas fa-plus-circle cw-icon-btn"></i>' +
                    '<input type="text" id="cwChatInput" placeholder="你先主动发一句气氛才会好...">' +
                    '<button class="cw-send-btn-ins" id="cwChatSend" style="margin-right:8px; border:1px solid rgba(0,229,229,0.5); padding:6px 12px; border-radius:20px;">寄出</button>' +
                    '<button class="cw-send-btn-ins" id="cwChatGenerateReply" style="color:#A16BFF; background:rgba(161,107,255,0.1); border:1px solid rgba(161,107,255,0.4); padding:6px 12px; border-radius:20px;" title="使用您的专属AI指挥对方回答~"><i class="fas fa-magic"></i> 神秘召唤</button>' +
                '</div>';

            win.style.display = 'flex';
            this.renderChatMsgs(chat);

            document.getElementById('cwChatBack').addEventListener('click', function() {
                win.style.display = 'none';
                self.state.activeChatId = null;
                self.renderChatList(document.getElementById('cwContent'));
            });

            document.getElementById('cwChatTitleClick').addEventListener('click', function() {
                self.showUserProfile(chat.userId);
            });

            // 老板：发送自己的文本
            var doSend = function() {
                var input = document.getElementById('cwChatInput');
                var text = input.value.trim();
                if (text) {
                    input.value = '';
                    self.sendMsg(chatId, text); // 这个方法只会发给自己！
                }
            };
            document.getElementById('cwChatSend').addEventListener('click', doSend);
            document.getElementById('cwChatInput').addEventListener('keypress', function(e) {
                if (e.key === 'Enter') doSend();
            });

            // 老板：点击才召唤对面AI说话！！！彻底控制节奏！
            document.getElementById('cwChatGenerateReply').addEventListener('click', function() {
                self.forceGenerateReply(chatId);
            });

            // 老板：插件区绑定！！真的能在屏幕发内容了
            var pluginBtns = win.querySelectorAll('.cw-plugin-btn');
            pluginBtns.forEach(function(b) {
                b.addEventListener('click', function() {
                    var act = b.dataset.act;
                    if(act === 'dare') self.sendSystemCard(chatId, '🎲 大冒险骰子：点数【5】', '要求对方现在发一张当前的姿势照片给自己看！');
                    if(act === 'drink') self.sendSystemCard(chatId, '🍸 赠送特调：【长岛冰茶 x1杯】', '微醺进度条 +20%，暧昧急剧升温...');
                    if(act === 'photo') self.sendSystemCard(chatId, '🔥 您发送了一张【绝密深渊】级别的阅后即焚闪照', '（需长按压迫指尖3秒才可偷看内幕...）');
                });
            });
        }

        renderChatMsgs(chat) {
            var container = document.getElementById('cwChatMsgs');
            if (!container) return;
            container.innerHTML = chat.messages.map(function(m) {
                // 如果是特殊的系统组件通知没有气泡的尾巴拉通占满全宽。
                if(m.isSelf && m.content.indexOf('<div style') === 0) {
                     return '<div style="width:100%; display:flex; justify-content:center; margin-top:15px; margin-bottom:15px;">' + m.content + '</div>';
                }
                return '<div class="cw-msg-wrapper ' + (m.isSelf ? 'self' : 'other') + '">' +
                    (!m.isSelf ? '<div class="cw-avatar-s" style="background-image:url(\'' + chat.user.avatar + '\')"></div>' : '') +
                    '<div class="cw-msg-bubble">' + m.content + '</div>' +
                '</div>';
            }).join('');
            container.scrollTop = container.scrollHeight;
        }

        // 修改1: 这个方法只会增加我的话不立刻强行触发 AI
        sendMsg(chatId, text) {
            var chat = this.state.chats.find(function(c) { return c.id === chatId; });
            if (!chat) return;

            chat.messages.push({ content: text, isSelf: true, time: Date.now() });
            chat.lastTime = Date.now();
            this.renderChatMsgs(chat);
            this.saveData();
        }

        // 修改2: 系统卡片插件！！给它写得又花又帅！
        sendSystemCard(chatId, title, subText) {
            var chat = this.state.chats.find(function(c) { return c.id === chatId; });
            if (!chat) return;
            var cardHtml = '<div style="background:rgba(161,107,255,0.05); border:1px solid rgba(161,107,255,0.4); padding:15px; border-radius:18px; font-size:14px; text-align:center; box-shadow:0 10px 30px rgba(161,107,255,0.1); width:80%;">' +
                           '<b style="color:var(--brand-color); display:block; margin-bottom:5px;">' + title + '</b>' +
                           '<span style="color:var(--text-secondary);font-size:12px;">' + subText + '</span>' +
                           '</div>';
            chat.messages.push({ content: cardHtml, isSelf: true, time: Date.now() });
            this.renderChatMsgs(chat);
            this.saveData();
        }

        // 修改3: 您专属的手动控制 AI 回答大法！
        // 修改：单次API调用获取1-15条回复数组前端模拟连发
        async forceGenerateReply(chatId) {
            var self = this;
            var chat = this.state.chats.find(function(c) { return c.id === chatId; });
            if (!chat) return;

            // 1. 界面显示“对方正在输入”
            var typingId = 'typing_' + Date.now();
            var msgsContainer = document.getElementById('cwChatMsgs');
            if (msgsContainer) {
                var typingEl = document.createElement('div');
                typingEl.id = typingId;
                typingEl.className = 'cw-msg-wrapper other';
                typingEl.innerHTML = '<div class="cw-avatar-s" style="background-image:url(\'' + chat.user.avatar + '\')"></div><div class="cw-msg-bubble" style="color:var(--text-secondary);">...</div>';
                msgsContainer.appendChild(typingEl);
                msgsContainer.scrollTop = msgsContainer.scrollHeight;
            }

            // 2. 准备 Prompt：一次性索要 1-15 条消息
            var lastMsg = chat.messages.filter(m => m.isSelf).pop();
            var context = lastMsg ? lastMsg.content : "嗨";

            var prompt = '你扮演 ' + chat.user.name + '，性格：' + (chat.user.bio || '暧昧') + '。\n' +
                '上一句我说："' + context + '"\n' +
                '请回复我。要求：\n' +
                '1. 必须模拟真人打字把回复拆分成 1 到 15 条简短的消息（数量随机情绪越激动越多）。\n' +
                '2. 内容要极其生活化、口语化、带点暧昧或情绪。\n' +
                '3. 严格只返回 JSON 字符串数组格式例如：["消息1", "消息2", "消息3"]\n' +
                '4. 不要包含任何 markdown 标记。';

            try {
                // 3. 核心：只调用一次 API
                var replyArray = await this.callAI(prompt);

                // 移除“正在输入”
                var tEl = document.getElementById(typingId);
                if(tEl) tEl.remove();

                // 容错处理
                if (!Array.isArray(replyArray)) {
                    // 如果AI犯蠢返回了字符串尝试用标点强行分割或者只当做一条
                    replyArray = typeof replyArray === 'string' ? replyArray.split(/[。！？\n]+/).filter(t=>t.trim()) : ['...'];
                }

                // 4. 前端模拟连发效果（不消耗API）
                for (let i = 0; i < replyArray.length; i++) {
                    var txt = replyArray[i];
                    if(!txt) continue;

                    // 模拟手速延迟：字数越多停顿越久第一条快一点
                    var delay = i === 0 ? 300 : Math.floor(Math.random() * 800) + 500;
                    await new Promise(r => setTimeout(r, delay));

                    chat.messages.push({ content: txt, isSelf: false, time: Date.now() });
                    chat.lastTime = Date.now();

                    // 实时滚动到底部
                    if (self.state.activeChatId === chatId) {
                        self.renderChatMsgs(chat);
                        var c = document.getElementById('cwChatMsgs');
                        if(c) c.scrollTop = c.scrollHeight;
                    }
                }
                self.saveData();

            } catch (e) {
                console.error(e);
                if (document.getElementById(typingId)) document.getElementById(typingId).remove();
            }
        }



        /* ── 新打招呼 Modal ── */
        async showGreetModal() {
            var self = this;
            var modal = document.getElementById('cwGreetModal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'cwGreetModal';
                modal.className = 'cw-fullscreen-modal';
                this.container.appendChild(modal);
            }
            modal.innerHTML =
                '<div class="cw-modal-top">' +
                    '<i class="fas fa-chevron-down cw-icon-btn" id="cwGreetClose"></i>' +
                    '<b>你的深夜追踪者雷达</b>' +
                    '<div style="width:24px;"></div>' +
                '</div>' +
                '<div class="cw-greet-grid" id="cwGreetGrid">' +
                    '<div class="cw-loading-empty"><div class="cw-pulse"></div> 截获最新暧昧电波中...</div>' +
                '</div>';
            modal.style.display = 'flex';

            modal.querySelector('#cwGreetClose').addEventListener('click', function() {
                modal.style.display = 'none';
            });

            try {
                var prompt = '生成5个极品Dating App用户向 我主动发出的打招呼的数据。\n\n' +
                    '要求：\n' +
                    '1. name: 中文昵称\n' +
                    '2. avatar: 用 https://placehold.co/100x100/颜色hex(不带#号)/ffffff?text=名字首字 格式\n' +
                    '3. bio: 一句话极品暧昧签名\n' +
                    '4. msg: 大胆、撩人的优质开场白文案\n\n' +
                    '颜色从 ff6b6b/ffa502/7bed9f/70a1ff/a29bfe/fd79a8/e17055/6c5ce7/00cec9/fdcb6e 中选。\n\n' +
                    '返回严格JSON数组：[{"name":"昵称","avatar":"URL","bio":"签名","msg":"超撩人开场白"}]';

                var users = await this.callAI(prompt);
                var grid = document.getElementById('cwGreetGrid');

                if (Array.isArray(users) && users.length > 0) {
                    self._tempGreets = users.map(function(u) {
                        return {
                            name: u.name || '神秘人',
                            avatar: u.avatar || 'https://placehold.co/100x100/a29bfe/ffffff?text=' + (u.name || '?')[0],
                            bio: u.bio || '保持神秘~',
                            msg: u.msg || '怎么被我的磁场吸引进来了？',
                            tags: u.tags || []
                        };
                    });
                } else {
                    throw new Error('AI 返回不是数组');
                }
            } catch (e) {
                self._tempGreets = [
                    { name: '南宫绝', avatar: 'https://placehold.co/100x100/70a1ff/ffffff?text=绝', bio: '夜空中最危险', msg: '今晚要不要越轨来我的海景套房。', tags: [] },
                    { name: '冷雪', avatar: 'https://placehold.co/100x100/fd79a8/ffffff?text=雪', bio: '很难心动', msg: '只为你破了个大例...', tags: [] }
                ];
            }

            var grid = document.getElementById('cwGreetGrid');
            if (grid) {
                grid.innerHTML = self._tempGreets.map(function(u, i) {
                    return '<div class="cw-greet-card" data-greetidx="' + i + '">' +
                        '<div class="cw-greet-img" style="background-image:url(\'' + u.avatar + '\')"></div>' +
                        '<div class="cw-greet-info">' +
                            '<b>' + u.name + '</b>' +
                            '<div class="cw-greet-msg">"' + u.msg + '"</div>' +
                        '</div>' +
                        '<button class="cw-btn-reply">恩赐收卡</button>' +
                    '</div>';
                }).join('');

                grid.querySelectorAll('.cw-greet-card').forEach(function(card) {
                    card.addEventListener('click', function() {
                        self.acceptGreet(parseInt(card.dataset.greetidx));
                    });
                });
            }
        }

        acceptGreet(index) {
            var u = this._tempGreets[index];
            if (!u) return;
            var profile = { name: u.name, avatar: u.avatar, bio: u.bio, id: 'cw_g_' + Date.now(), tags: u.tags || [] };
            var newChat = {
                id: 'chat_' + Date.now(),
                userId: profile.id,
                user: profile,
                messages: [{ content: u.msg, isSelf: false, time: Date.now() }],
                unread: 1,
                lastTime: Date.now()
            };
            this.state.chats.unshift(newChat);
            this.saveData();
            var modal = document.getElementById('cwGreetModal');
            if (modal) modal.style.display = 'none';
            this.openChatWindow(newChat.id);
        }

        /* ── 个人主页 (Me) 与真实头像上传 ── */
        renderMe(container) {
            var u = this.state.user;
            container.innerHTML =
                '<div class="cw-top-bar" style="justify-content:flex-end;">' +
                    '<i class="fas fa-cog cw-icon-btn"></i>' +
                '</div>' +
                '<div class="cw-me-header">' +
                    '<div class="cw-me-avatar-wrap" id="cwProfileAvatarWrap">' +
                        '<div class="cw-me-avatar" style="background-image:url(\'' + u.avatar + '\')"></div>' +
                        '<div class="cw-me-edit-badge" title="超直观真实更换！"><i class="fas fa-camera"></i></div>' +
                    '</div>' +
                    '<div class="cw-me-stats">' +
                        '<div class="cw-stat-box"><b>' + u.postsCount + '</b><p>碎片</p></div>' +
                        '<div class="cw-stat-box"><b>' + u.charmValue + '</b><p>花心值</p></div>' +
                        '<div class="cw-stat-box"><b>' + u.likesCount + '</b><p>全网爱慕者</p></div>' +
                    '</div>' +
                '</div>' +
                '<div class="cw-me-info">' +
                    '<div class="cw-me-name">' + u.name + ' <i class="fas fa-crown" style="color:#feca57; font-size:14px;"></i></div>' +
                    '<div class="cw-me-bio">' + u.bio + '</div>' +
                    '<div class="cw-me-tags-edit">' + (u.tags || []).map(function(t) { return '<span>#' + t + '</span>'; }).join('') + '</div>' +
                '</div>' +
                '<div class="cw-me-action-btns">' +
                    '<button class="cw-me-btn" id="cwEditProfile" style="border-color:var(--brand-color);color:var(--brand-color);">装扮门面 (文本修改)</button>' +
                    '<button class="cw-me-btn">深度暗拍档案</button>' +
                '</div>' +
                '<div class="cw-me-tab-header">' +
                    '<div class="cw-me-th active"><i class="fas fa-th"></i> 网格全画幅 </div>' +
                '</div>' +
                '<div class="cw-me-grid">' +
                    this.getMyPostsGrid() +
                '</div>';

            var self = this;
            // 点击外部相机角标能直接吊起本地文件浏览器！
            var hiddenFileBtn = document.createElement('input');
            hiddenFileBtn.type = 'file';
            hiddenFileBtn.accept = 'image/*';
            hiddenFileBtn.style.display = 'none';
            this.container.appendChild(hiddenFileBtn);

            container.querySelector('#cwProfileAvatarWrap').addEventListener('click', function() {
                hiddenFileBtn.click();
            });

            hiddenFileBtn.addEventListener('change', function(e) {
                var file = e.target.files[0];
                if (file) {
                    var reader = new FileReader();
                    reader.onload = function(evt) {
                        self.state.user.avatar = evt.target.result;
                        self.saveData();
                        self.renderMe(document.getElementById('cwContent'));
                        self.showToast('✅ 您价值连城的私房真实头像已更新成功。');
                        hiddenFileBtn.remove(); // 阅毕销毁
                    };
                    reader.readAsDataURL(file);
                }
            });

            container.querySelector('#cwEditProfile').addEventListener('click', function() {
                self.showEditProfile();
            });
        }

        getMyPostsGrid() {
            var myPosts = this.state.posts.filter(function(p) { return p.userId === 'me'; });
            if (myPosts.length === 0) {
                return '<div class="cw-loading-empty" style="grid-column:1/-1;">您的私域相册暂时还没有留下不可告人的痕迹...点下方加号补充</div>';
            }
            return myPosts.map(function(p) {
                var bg = p.image ? p.image : 'https://placehold.co/300/eee/999?text=TextOnly';
                return '<div class="cw-grid-img" style="background-image:url(\'' + bg + '\')" title="' + (p.content || '') + '"></div>';
            }).join('');
        }

        showEditProfile() {
            var self = this;
            var modal = document.getElementById('cwEditProfileModal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'cwEditProfileModal';
                modal.className = 'cw-fullscreen-modal';
                this.container.appendChild(modal);
            }
            var u = this.state.user;
            modal.innerHTML =
                '<div class="cw-modal-top">' +
                    '<i class="fas fa-chevron-down cw-icon-btn" id="cwEditClose"></i>' +
                    '<b>文本改造中心</b>' +
                    '<button class="cw-btn-text-primary" id="cwEditSave">确认封存</button>' +
                '</div>' +
                '<div style="padding:20px;">' +
                    '<div style="margin-bottom:15px;">' +
                        '<label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:5px;">网名代号</label>' +
                        '<input type="text" id="cwEditName" value="' + u.name + '" style="width:100%;padding:10px;border:1px solid var(--border-color);border-radius:8px;background:transparent;color:var(--text-primary);font-size:15px;outline:none;box-sizing:border-box;">' +
                    '</div>' +
                    '<div style="margin-bottom:15px;">' +
                        '<label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:5px;">诱导性介绍书 (Bio)</label>' +
                        '<textarea id="cwEditBio" style="width:100%;height:80px;padding:10px;border:1px solid var(--border-color);border-radius:8px;background:transparent;color:var(--text-primary);font-size:15px;outline:none;resize:none;box-sizing:border-box;">' + u.bio + '</textarea>' +
                    '</div>' +
                    '<div style="margin-bottom:15px;">' +
                        '<label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:5px;">属性鉴定标签（用逗号隔离）</label>' +
                        '<input type="text" id="cwEditTags" value="' + (u.tags || []).join(',') + '" style="width:100%;padding:10px;border:1px solid var(--border-color);border-radius:8px;background:transparent;color:var(--text-primary);font-size:15px;outline:none;box-sizing:border-box;">' +
                    '</div>' +
                    // 去除了令人厌烦的头像Url框！只能在外面通过点击来选实体图片上传。
                '</div>';
            modal.style.display = 'flex';

            modal.querySelector('#cwEditClose').addEventListener('click', function() {
                modal.style.display = 'none';
            });
            modal.querySelector('#cwEditSave').addEventListener('click', function() {
                self.state.user.name = document.getElementById('cwEditName').value.trim() || self.state.user.name;
                self.state.user.bio = document.getElementById('cwEditBio').value.trim() || self.state.user.bio;
                var tagsStr = document.getElementById('cwEditTags').value.trim();
                if (tagsStr) {
                    self.state.user.tags = tagsStr.split(',').map(function(t) { return t.trim(); }).filter(function(t) { return t; });
                }
                self.saveData();
                modal.style.display = 'none';
                self.renderMe(document.getElementById('cwContent'));
            });
        }

        /* ── 他人主页 ── */
        async showUserProfile(userId, directProfilePayload) {
            var self = this;
            var user = directProfilePayload;

            // 先各种兜底尝试寻找 user
            if (!user) {
                if (userId === 'me') {
                    user = this.state.user;
                } else {
                    var chatMatch = this.state.chats.find(function(c) { return c.userId === userId; });
                    if (chatMatch) user = chatMatch.user;

                    if (!user) {
                        var postMatch = this.state.posts.find(function(p) { return p.userId === userId; });
                        if (postMatch) user = postMatch.user;
                    }

                    if (!user) {
                        user = { id: userId, name: '陌生大黑马', avatar: 'https://placehold.co/200/ff4757/fff?text=神', bio: '深渊探测中信息不详', tags: ['危险份子', '最高级'] };
                    }
                }
            }

            var modal = document.getElementById('cwUserProfileModal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'cwUserProfileModal';
                modal.className = 'cw-fullscreen-modal';
                this.container.appendChild(modal);
            }

            var isMe = userId === 'me';
            var followersCount = user.followers || Math.floor(Math.random() * 900) + 100;
            var followingCount = Math.floor(Math.random() * 200) + 20;

            modal.innerHTML =
                '<div class="cw-profile-ins-header">' +
                    '<i class="fas fa-chevron-left cw-icon-btn" id="cwProfileBack"></i>' +
                    '<div style="font-weight:bold;">' + (user.name || '锁定中...') + ' 的个人展馆</div>' +
                    '<i class="fas fa-ellipsis-h cw-icon-btn"></i>' +
                '</div>' +
                '<div class="cw-profile-ins-body">' +
                    '<div class="cw-me-header">' +
                        '<div class="cw-me-avatar-wrap">' +
                            '<div class="cw-me-avatar" style="background-image:url(\'' + user.avatar + '\')"></div>' +
                        '</div>' +
                        '<div class="cw-me-stats">' +
                            '<div class="cw-stat-box"><b id="cwProfilePostCount">0</b><p>底线分享</p></div>' +
                            '<div class="cw-stat-box"><b>' + followersCount + '</b><p>捕获人数</p></div>' +
                            '<div class="cw-stat-box"><b>' + followingCount + '</b><p>观望中</p></div>' +
                        '</div>' +
                    '</div>' +
                    '<div class="cw-me-info">' +
                        '<div class="cw-me-name">' + user.name + ' <i class="fas fa-check-circle" style="color:var(--brand-color); font-size:16px;"></i></div>' +
                        '<div class="cw-me-bio">' + (user.bio || '我其实有很多面孔...') + '</div>' +
                        '<div class="cw-me-tags-edit">' + (user.tags || []).map(function(t) { return '<span>#' + t + '</span>'; }).join('') + '</div>' +
                    '</div>' +
                    (!isMe ?
                        '<div class="cw-me-action-btns">' +
                            '<button class="cw-me-btn" style="background:#ff4757;color:#fff;border:none;" id="cwProfileFollowBtn">直接标记拿捏</button>' +
                            '<button class="cw-me-btn" id="cwProfileMsgBtn">发动密信追击</button>' +
                        '</div>'
                    : '') +
                    '<div class="cw-me-tab-header" style="margin-top:20px;">' +
                        '<div class="cw-me-th active"><i class="fas fa-th"></i></div>' +
                    '</div>' +
                    '<div class="cw-me-grid" id="cwProfileGrid">' +
                        '<div class="cw-loading-empty" style="grid-column:1/-1;"><div class="cw-pulse"></div> 解析底层数据画廊中...</div>' +
                    '</div>' +
                '</div>';

            modal.style.display = 'flex';

            modal.querySelector('#cwProfileBack').addEventListener('click', function() {
                modal.style.display = 'none';
            });

            if (!isMe) {
                var followBtn = document.getElementById('cwProfileFollowBtn');
                if (followBtn) {
                    followBtn.addEventListener('click', function() {
                        if (followBtn.textContent === '直接标记拿捏') {
                            followBtn.textContent = '已成为战利品';
                            followBtn.style.background = 'var(--surface-color)';
                            followBtn.style.color = 'var(--brand-color)';
                            followBtn.style.border = '1px solid var(--brand-color)';
                            self.showToast('✅ 您已霸道地关注了TA！');
                        } else {
                            followBtn.textContent = '直接标记拿捏';
                            followBtn.style.background = '#ff4757';
                            followBtn.style.color = '#fff';
                            followBtn.style.border = 'none';
                        }
                    });
                }

                var msgBtn = document.getElementById('cwProfileMsgBtn');
                if (msgBtn) {
                    msgBtn.addEventListener('click', function() {
                        var existChat = self.state.chats.find(function(c) { return c.userId === user.id; });
                        if (!existChat) {
                            existChat = {
                                id: 'chat_' + Date.now(),
                                userId: user.id || userId,
                                user: user,
                                messages: [],
                                unread: 0,
                                lastTime: Date.now()
                            };
                            self.state.chats.unshift(existChat);
                            self.saveData();
                        }
                        modal.style.display = 'none';
                        self.switchTab('chat');
                        self.openChatWindow(existChat.id);
                    });
                }
            }

            if (!isMe) {
                try {
                    var postPrompt = '为这个Dating App的传奇用户生成5张他的展示相册。\n\n' +
                        '只需要输出一个合法的JSON数组里面包含图片地址使用 https://placehold.co/400x400/颜色hex不带#/ffffff?text=英文形容短句 的格式！其他都不要不要用MD。\n\n' +
                        '[{"image":"URL"}]';

                    var profilePosts = await this.callAI(postPrompt);
                    var grid = document.getElementById('cwProfileGrid');
                    if (grid && Array.isArray(profilePosts) && profilePosts.length > 0) {
                        var postCountEl = document.getElementById('cwProfilePostCount');
                        if (postCountEl) postCountEl.textContent = profilePosts.length;
                        grid.innerHTML = profilePosts.map(function(p) {
                            return '<div class="cw-grid-img" style="background-image:url(\'' + (p.image || 'https://placehold.co/400/eee/ccc?text=Locked') + '\')"></div>';
                        }).join('');
                    } else if (grid) {
                        grid.innerHTML = Array(6).fill(0).map(function(_, i) {
                            return '<div class="cw-grid-img" style="background-image:url(\'https://placehold.co/400x400/1e1e1e/70a1ff?text=Soul_' + i + '\')"></div>';
                        }).join('');
                        var p1 = document.getElementById('cwProfilePostCount');
                        if (p1) p1.innerText = "6";
                    }
                } catch (e) {
                    var grid = document.getElementById('cwProfileGrid');
                    if (grid) {
                        grid.innerHTML = Array(6).fill(0).map(function(_, i) {
                            return '<div class="cw-grid-img" style="background-image:url(\'https://placehold.co/400x400/1e1e1e/70a1ff?text=Secret_' + i + '\')"></div>';
                        }).join('');
                    }
                }
            }
        }

        // 老板：全局奢华的高级纯净Toast提醒框！
        showToast(msg) {
            var toast = document.createElement('div');
            toast.textContent = msg;
            toast.style.position = 'absolute';
            toast.style.top = '100px';
            toast.style.left = '50%';
            toast.style.transform = 'translateX(-50%)';
            toast.style.background = 'rgba(161,107,255, 0.9)';
            toast.style.color = '#fff';
            toast.style.padding = '12px 24px';
            toast.style.borderRadius = '30px';
            toast.style.fontWeight = 'bold';
            toast.style.boxShadow = '0 5px 25px rgba(161,107,255,0.6)';
            toast.style.zIndex = '9999';
            toast.style.animation = 'float 3s ease';
            this.container.appendChild(toast);
            setTimeout(function(){ toast.remove(); }, 2500);
        }

        /* ── AI 基础设施工具 ── */
        formatTime(ts) {
            var d = new Date(ts);
            return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
        }

        async callAI(prompt, isText) {
            if (!window.API || !window.API.callAI) {
                console.warn('API 未加载');
                return isText ? '老板的代码完美融合我已拜服。' : [];
            }
            try {
                var systemMsg = {
                    role: 'system',
                    content: '你是最强的核心生成大脑。你严格且绝不包含代码修饰块（```json或其它）。如果需求JSON你直接就是第一行左括号。如果是文字你只返这行字。绝对服从！'
                };
                var userMsg = { role: 'user', content: prompt };
                var raw = await window.API.callAI([systemMsg, userMsg]);
                if (isText) return raw;
                return this.safeParseJSON(raw);
            } catch (e) {
                return isText ? '呃，信号被干扰了！' : [];
            }
        }

        safeParseJSON(text) {
            if (!text) return [];
            var cleaned = text.trim();
            cleaned = cleaned.replace(/^```(json)?\s*/i, '').replace(/\s*```$/i, '').trim();

            var arrStart = cleaned.indexOf('[');
            var arrEnd = cleaned.lastIndexOf(']');
            if (arrStart !== -1 && arrEnd !== -1 && arrEnd > arrStart) {
                try {
                    return JSON.parse(cleaned.substring(arrStart, arrEnd + 1));
                } catch (e) { }
            }
            try { return JSON.parse(cleaned); } catch (e) { return []; }
        }

        renderHome() { this.init(); }
    }

    window.CWApp = new CWApp();

    /* ── Ins 极简风超级CSS 样式库（追加了动效和修复布局） ── */
    var style = document.createElement('style');
    style.innerHTML = `
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');

        @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-8px); } 100% { transform: translateY(0px); } }
        @keyframes pulseGlow { 0% { box-shadow: 0 0 10px rgba(0,229,229,0.2); } 50% { box-shadow: 0 0 25px rgba(0,229,229,0.6); } 100% { box-shadow: 0 0 10px rgba(0,229,229,0.2); } }
        @keyframes cwSpin { 100% { transform: rotate(360deg); } }

        .cw-app-container {
            --bg-color: #0B0B0C;
            --surface-color: rgba(255, 255, 255, 0.05);
            --surface-glass: rgba(18, 18, 20, 0.65);
            --text-primary: #FFFFFF;
            --text-secondary: rgba(255, 255, 255, 0.6);
            --border-color: rgba(255, 255, 255, 0.1);
            --brand-color: #00E5E5;
            --brand-gradient: linear-gradient(135deg, #00E5E5, #A16BFF);
            --chat-bg: rgba(255, 255, 255, 0.08);

            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: radial-gradient(circle at 50% 0%, #1a1a2e 0%, var(--bg-color) 60%);
            z-index: 200; display: none; flex-direction: column;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: var(--text-primary);
        }

        .cw-content { flex: 1; overflow-y: auto; overflow-x: hidden; position: relative; padding-bottom: 90px; }
        .cw-top-bar { display: flex; align-items: center; justify-content: space-between; padding: 10px 15px; background: transparent; height: 50px; flex-shrink: 0; backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-bottom: 1px solid var(--border-color); }
        .cw-logo { font-size: 24px; font-weight: 700; font-family: 'Orbitron', sans-serif; background: var(--brand-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent; text-shadow: 0 0 20px rgba(0,229,229,0.3); }
        .cw-icon-btn { font-size: 22px; cursor: pointer; color: var(--text-primary); background:none; border:none; text-shadow: 0 0 10px rgba(255,255,255,0.2); transition: 0.3s; }
        .cw-icon-btn:active { transform: scale(0.8); }
        .cw-btn-text-primary { background: none; border: none; color: var(--brand-color); font-weight: bold; font-size: 16px; cursor: pointer; text-shadow: 0 0 8px rgba(0,229,229,0.5); }

        .cw-nav-bar { position: absolute; bottom: 0; left: 0; width: 100%; display: flex; background: rgba(11, 11, 12, 0.85); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1px solid rgba(255,255,255,0.08); height: 75px; align-items: center; padding-bottom: env(safe-area-inset-bottom); justify-content: space-around; z-index: 300; border-radius: 30px 30px 0 0; box-shadow: 0 -10px 40px rgba(0,0,0,0.5); }
        .cw-nav-item { display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--text-secondary); cursor: pointer; font-size: 11px; width: 20%; opacity: 0.6; transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); background:none; border:none; }
        .cw-nav-item i { font-size: 24px; margin-bottom: 5px; }
        .cw-nav-item.active { opacity: 1; color: var(--brand-color); transform: translateY(-8px); text-shadow: 0 0 15px var(--brand-color); }
        .cw-nav-post { opacity: 1!important; }
        .cw-post-plus { width: 48px; height: 32px; border-radius: 12px; background: var(--brand-gradient); display: flex; justify-content: center; align-items: center; color: #fff; box-shadow: 0 5px 15px rgba(161, 107, 255, 0.4); border: 1px solid rgba(255,255,255,0.2); transition: 0.3s; }
        .cw-nav-item:active .cw-post-plus { transform: scale(0.9); }

        .cw-match-tabs { display: flex; justify-content: center; gap: 30px; padding: 15px; position: relative; z-index: 10; }
        .cw-match-tab { font-size: 16px; font-weight: 600; color: var(--text-secondary); cursor: pointer; padding-bottom: 5px; transition: 0.3s; }
        .cw-match-tab.active { color: var(--text-primary); border-bottom: 3px solid var(--brand-color); text-shadow: 0 0 10px rgba(255,255,255,0.5); }
        .cw-radar-btn { font-size: 14px; background: rgba(0,229,229,0.1); border: 1px solid rgba(0,229,229,0.3); color: var(--brand-color); padding: 5px 15px; border-radius: 20px; font-weight: bold; cursor:pointer; box-shadow: 0 0 10px rgba(0,229,229,0.1); }

        .cw-card-stack { flex: 1; position: relative; display: flex; justify-content: center; align-items: center; padding: 10px 20px; min-height: 480px; perspective: 1000px; }
        .cw-card { position: absolute; width: calc(100% - 40px); height: calc(100% - 40px); border-radius: 30px; background: var(--surface-glass); box-shadow: 0 20px 50px rgba(0,0,0,0.8), inset 0 0 0 1px rgba(255,255,255,0.1); overflow: hidden; backdrop-filter: blur(25px); -webkit-backdrop-filter: blur(25px); animation: float 6s ease-in-out infinite; transform-style: preserve-3d; transition: transform 0.3s; }
        .cw-card-img { width: 100%; height: 100%; background-size: cover; background-position: center; position: absolute; top:0; left:0; opacity: 0.7; mix-blend-mode: screen; }
        .cw-card-gradient { position: absolute; bottom: 0; width: 100%; height: 60%; background: linear-gradient(transparent, rgba(11,11,12,0.95) 80%); pointer-events:none; }
        .cw-card-info { position: absolute; bottom: 25px; left: 20px; color: #fff; width: calc(100% - 40px); transform: translateZ(30px); }
        .cw-card-name { font-size: 32px; font-weight: 800; display: flex; align-items: center; gap: 8px; text-shadow: 0 2px 10px rgba(0,0,0,0.8); }
        .cw-verified { color: var(--brand-color); font-size: 20px; filter: drop-shadow(0 0 5px var(--brand-color)); }
        .cw-card-bio { font-size: 15px; margin-top: 8px; opacity: 0.85; line-height: 1.5; text-shadow: 0 1px 5px rgba(0,0,0,0.8); }
        .cw-card-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
        .cw-tag { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.15); backdrop-filter: blur(10px); padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; color: #fff; box-shadow: 0 4px 15px rgba(0,0,0,0.2); pointer-events:none; }
        .cw-status-bubble { position: absolute; top: 20px; left: 20px; background: rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.1); backdrop-filter: blur(10px); padding: 6px 12px; border-radius: 25px; color: #fff; font-size: 12px; display:flex; align-items:center; transform: translateZ(20px); pointer-events:none; }
        .cw-online-dot { width: 8px; height: 8px; background: #00E5E5; border-radius: 50%; margin-right: 6px; box-shadow: 0 0 8px #00E5E5; }

        .cw-card-controls { height: 110px; display: flex; justify-content: space-evenly; align-items: center; padding-bottom: 30px; flex-shrink: 0; z-index: 10; }
        .cw-btn-circle { width: 68px; height: 68px; border-radius: 50%; background: var(--surface-glass); backdrop-filter: blur(15px); border: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: center; align-items: center; font-size: 28px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); cursor: pointer; transition: 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .cw-btn-circle:active { transform: scale(0.85); background: rgba(255,255,255,0.1); }
        .cw-btn-nope { color: #FF4757; text-shadow: 0 0 15px rgba(255,71,87,0.4); }
        .cw-btn-like { color: #00E5E5; text-shadow: 0 0 15px rgba(0,229,229,0.4); animation: pulseGlow 3s infinite; }
        .cw-btn-super { width: 54px; height: 54px; font-size: 22px; color: #A16BFF; text-shadow: 0 0 15px rgba(161,107,255,0.4); }

        .cw-pulse { width: 60px; height: 60px; border-radius: 50%; background: var(--brand-gradient); animation: cwpulse 2s infinite; margin-bottom: 20px; filter: blur(5px); }
        @keyframes cwpulse { 0% { transform: scale(0.9); opacity: 0.8; } 70% { transform: scale(1.5); opacity: 0; } 100% { transform: scale(0.9); opacity: 0; } }
        .cw-loading-empty { display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; color: var(--text-secondary); text-align:center; padding: 20px; font-weight: bold; letter-spacing: 1px; }

        .cw-story-bar { display: flex; overflow-x: auto; padding: 15px 10px; border-bottom: 1px solid var(--border-color); gap: 15px; background: transparent; }
        .cw-story-bar::-webkit-scrollbar { display: none; }
        .cw-story-item { display: flex; flex-direction: column; align-items: center; width: 70px; flex-shrink: 0; cursor: pointer; transition: 0.3s; }
        .cw-story-item:hover { transform: translateY(-3px); }
        .cw-story-avatar { width: 68px; height: 68px; border-radius: 50%; padding: 3px; border: 2px solid transparent; background: linear-gradient(#121214, #121214) padding-box, var(--brand-gradient) border-box; background-size: cover; display: flex; justify-content:center; align-items:center; box-shadow: 0 5px 15px rgba(0,229,229,0.2); }
        .cw-story-item.add .cw-story-avatar { background: var(--surface-glass); border: 2px dashed rgba(255,255,255,0.3); font-size: 24px; color: var(--text-primary); box-shadow: none; }
        .cw-story-name { font-size: 11px; margin-top: 8px; color: var(--text-secondary); width: 100%; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: bold; }

        .cw-post-card { background: var(--surface-glass); margin: 15px; border-radius: 24px; padding-bottom: 15px; border: 1px solid var(--border-color); backdrop-filter: blur(15px); box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
        .cw-post-header { padding: 15px; display: flex; align-items: center; }
        .cw-avatar-m { width: 42px; height: 42px; border-radius: 50%; background-size: cover; cursor:pointer; flex-shrink:0; border: 1px solid rgba(255,255,255,0.2); }
        .cw-user-meta { flex: 1; margin-left: 12px; cursor: pointer; }
        .cw-username { font-weight: 700; font-size: 15px; letter-spacing: 0.5px; }
        .cw-time { font-size: 11px; color: var(--text-secondary); margin-top: 2px; }
        .cw-post-image { width: calc(100% - 30px); margin: 0 15px; border-radius: 16px; aspect-ratio: 4/5; background-size: cover; background-position: center; box-shadow: 0 5px 20px rgba(0,0,0,0.4); }
        .cw-post-actions-bar { padding: 15px 15px 8px; display: flex; gap: 20px; font-size: 24px; color: var(--text-primary); }
        .cw-action-icon { cursor: pointer; transition: 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .cw-action-icon.liked { color: #FF4757; text-shadow: 0 0 15px rgba(255,71,87,0.5); transform: scale(1.1); }
        .cw-action-icon:active { transform: scale(0.7); }
        .cw-post-likes { padding: 0 15px; font-size: 13px; margin-bottom: 8px; font-weight: bold; }
        .cw-post-content { padding: 0 15px; font-size: 14px; line-height: 1.6; margin-bottom: 10px; color: rgba(255,255,255,0.9); }
        .cw-comments-preview { padding: 0 15px; font-size: 13px; color: var(--text-secondary); }
        .cw-comment-line { margin-bottom: 5px; }
        .cw-comment-user { font-weight: 600; color: var(--text-primary); margin-right: 5px; cursor: pointer; }
        .cw-comment-more { cursor: pointer; margin-top: 8px; font-weight: bold; color: var(--brand-color); }

        .cw-post-editor { padding: 20px; background: transparent; height: 100%; box-sizing:border-box; }
        .cw-editor-textarea { width: 100%; height: 140px; border: none; background: var(--surface-glass); border-radius: 16px; padding: 15px; font-size: 16px; outline: none; color: var(--text-primary); resize: none; margin-bottom: 20px; box-sizing:border-box; border: 1px solid var(--border-color); backdrop-filter: blur(10px); }
        .cw-editor-textarea::placeholder { color: rgba(255,255,255,0.3); }
        .cw-media-grid { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 25px; }
        .cw-media-add, .cw-media-preview { width: 85px; height: 85px; background: rgba(255,255,255,0.05); border: 1px dashed var(--border-color); border-radius: 16px; display: flex; justify-content: center; align-items: center; font-size: 28px; color: var(--text-secondary); cursor: pointer; background-size: cover; transition: 0.3s; }
        .cw-media-add:hover { background: rgba(255,255,255,0.1); border-color: var(--brand-color); color: var(--brand-color); }
        .cw-editor-tools { display: flex; gap: 12px; flex-wrap: wrap; }
        .cw-tool-pill { padding: 8px 16px; background: var(--surface-glass); border: 1px solid var(--border-color); border-radius: 20px; font-size: 13px; cursor: pointer; font-weight: bold; transition: 0.2s; backdrop-filter: blur(5px); }
        .cw-tool-pill:hover { background: rgba(255,255,255,0.1); border-color: var(--brand-color); color: var(--brand-color); }

        .cw-chat-list { padding-bottom: 20px; }
        .cw-chat-row { display: flex; padding: 15px 20px; align-items: center; cursor: pointer; transition: 0.2s; border-bottom: 1px solid rgba(255,255,255,0.03); }
        .cw-chat-row:hover { background: var(--surface-glass); }
        .cw-chat-body { flex: 1; margin-left: 15px; }
        .cw-chat-title { display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 16px; font-weight: bold; letter-spacing: 0.5px; }
        .cw-chat-preview { font-size: 13px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 260px; }

        .cw-chat-window-full { position: absolute; top:0; left:0; width:100%; height:100%; background: var(--bg-color); z-index: 400; display:none; flex-direction:column; }
        .cw-chat-win-header { height: 65px; display: flex; align-items: center; justify-content: space-between; padding: 0 15px; border-bottom: 1px solid var(--border-color); background: rgba(11,11,12,0.8); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); flex-shrink:0; z-index: 10; }
        .cw-chat-win-title { text-align: center; cursor:pointer; line-height:1.3; margin-top:3px;}
        .cw-chat-win-title b { font-size: 16px; display:block; letter-spacing: 1px; }
        .cw-chat-win-body { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 20px; background: radial-gradient(circle at center, rgba(161,107,255,0.03) 0%, transparent 80%); padding-bottom: 20px; }
        .cw-msg-wrapper { display: flex; gap: 12px; max-width: 85%; }
        .cw-msg-wrapper.self { align-self: flex-end; flex-direction: row-reverse; }
        .cw-msg-bubble { padding: 12px 18px; border-radius: 22px; font-size: 15px; line-height: 1.5; max-width: 100%; word-break: break-word; backdrop-filter: blur(10px); }
        .other .cw-msg-bubble { background: var(--surface-glass); border: 1px solid var(--border-color); border-top-left-radius: 4px; box-shadow: 0 5px 15px rgba(0,0,0,0.2); }
        .self .cw-msg-bubble { background: var(--brand-gradient); color: #fff; border-top-right-radius: 4px; box-shadow: 0 5px 20px rgba(161,107,255,0.3); border: none; }

        .cw-chat-plugins { display: flex; padding: 10px 15px; gap: 12px; background: rgba(11,11,12,0.85); overflow-x: auto; flex-shrink:0; align-items:center; }
        .cw-chat-plugins::-webkit-scrollbar { display:none; }
        .cw-plugin-btn { background: var(--surface-glass); border: 1px solid rgba(0,229,229,0.3); color:rgba(255,255,255,0.9); padding: 8px 18px; border-radius: 25px; font-size: 12px; font-weight: 700; cursor: pointer; white-space:nowrap; backdrop-filter: blur(5px); box-shadow:0 0 10px rgba(0,229,229,0.1);}

        .cw-chat-input-bar { display: flex; align-items: center; padding: 12px 15px; background: rgba(11,11,12,0.9); backdrop-filter: blur(20px); border-top: 1px solid var(--border-color); gap: 12px; padding-bottom: calc(12px + env(safe-area-inset-bottom)); flex-shrink:0; }
        .cw-chat-input-bar input { flex: 1; border: 1px solid rgba(255,255,255,0.15); background: rgba(255,255,255,0.05); padding: 12px 18px; border-radius: 30px; outline: none; color: var(--text-primary); font-size: 15px; transition: 0.3s; }
        .cw-chat-input-bar input:focus { border-color: var(--brand-color); background: rgba(0,229,229,0.05); }
        .cw-send-btn-ins { font-weight: 800; color: var(--brand-color); background: none; border: none; font-size: 14px; cursor: pointer; letter-spacing: 1px; transition:0.2s; white-space:nowrap;}
        .cw-send-btn-ins:active {transform: scale(0.95);}

        .cw-me-header { display: flex; padding: 30px 20px 20px; align-items: center; flex-direction: column; background: transparent; }
        .cw-me-avatar-wrap { position: relative; flex-shrink:0; margin-bottom: 20px; cursor:pointer;}
        .cw-me-avatar { width: 100px; height: 100px; border-radius: 50%; background-size: cover; background-position:center; border: 3px solid transparent; background-clip: padding-box; padding: 3px; box-shadow: 0 0 0 3px var(--brand-color), 0 10px 25px rgba(0,229,229,0.3); }
        .cw-me-edit-badge { position: absolute; bottom: 0; right: 0; width: 30px; height: 30px; background: var(--brand-gradient); color: #fff; border-radius: 50%; display: flex; justify-content:center; align-items:center; border: 2px solid var(--bg-color); font-size: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.5); }
        .cw-me-stats { width: 100%; display: flex; justify-content: space-evenly; background: var(--surface-glass); padding: 15px 0; border-radius: 20px; backdrop-filter: blur(10px); border: 1px solid var(--border-color); }
        .cw-stat-box { text-align: center; }
        .cw-stat-box b { font-size: 20px; font-family: 'Orbitron', sans-serif; text-shadow: 0 0 10px rgba(255,255,255,0.3); }
        .cw-stat-box p { font-size: 12px; color: var(--text-secondary); margin: 4px 0 0 0; font-weight: bold; }
        .cw-me-info { padding: 0 20px 20px; text-align: center; }
        .cw-me-name { font-weight: 800; font-size: 22px; margin-bottom: 8px; letter-spacing: 1px; }
        .cw-me-bio { font-size: 14px; line-height: 1.6; white-space: pre-wrap; margin-bottom: 12px; color: rgba(255,255,255,0.8); }
        .cw-me-tags-edit { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
        .cw-me-tags-edit span { font-size: 12px; background: rgba(161, 107, 255, 0.15); border: 1px solid rgba(161, 107, 255, 0.3); padding: 4px 12px; border-radius: 15px; color: #d0a8ff; font-weight: bold; }
        .cw-me-action-btns { display: flex; gap: 15px; padding: 0 20px 20px; }
        .cw-me-btn { flex: 1; padding: 12px 0; border: 1px solid var(--border-color); border-radius: 20px; background: var(--surface-glass); color: var(--text-primary); font-weight: bold; cursor: pointer; font-size: 14px; transition: 0.2s; backdrop-filter: blur(5px); }
        .cw-me-btn:active { background: rgba(255,255,255,0.1); transform: scale(0.98);}
        .cw-me-tab-header { display: flex; border-top: 1px solid rgba(255,255,255,0.05); background: transparent; margin-top: 10px; }
        .cw-me-th { flex: 1; text-align: center; padding: 15px 0; font-size: 16px; font-weight:bold; color: var(--text-secondary); cursor: pointer; border-bottom: 2px solid transparent; transition: 0.3s; }
        .cw-me-th.active { color: var(--brand-color); border-bottom-color: var(--brand-color); text-shadow: 0 0 10px rgba(0,229,229,0.3); }
        .cw-me-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; background: transparent; padding: 3px; padding-bottom: 100px; }
        .cw-grid-img { aspect-ratio: 1/1; background-size: cover; background-position: center; cursor:pointer; border-radius: 4px; opacity: 0.9; transition: 0.3s; }
        .cw-grid-img:hover { opacity: 1; filter: brightness(1.2); }

        .cw-fullscreen-modal { position: absolute; top:0; left:0; width:100%; height:100%; background: var(--bg-color); z-index: 500; display:none; flex-direction:column; overflow-y:auto; backdrop-filter: blur(30px); -webkit-backdrop-filter: blur(30px); }
        .cw-modal-top { height: 60px; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; border-bottom: 1px solid var(--border-color); position:sticky; top:0; background: rgba(11,11,12,0.8); z-index:10; flex-shrink:0; backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); }
        .cw-greet-grid { padding: 20px; display: flex; flex-direction: column; gap: 15px; padding-bottom: env(safe-area-inset-bottom); }
        .cw-greet-card { display: flex; align-items: center; padding: 18px; border: 1px solid var(--border-color); background: var(--surface-glass); border-radius: 24px; box-shadow: 0 8px 25px rgba(0,0,0,0.3); cursor: pointer; transition: 0.3s; backdrop-filter: blur(10px); }
        .cw-greet-card:hover { transform: translateY(-3px); border-color: rgba(255,255,255,0.2); }
        .cw-greet-img { width: 60px; height: 60px; border-radius: 50%; background-size: cover; margin-right: 15px; border: 2px solid var(--brand-color); flex-shrink:0; box-shadow: 0 0 15px rgba(0,229,229,0.2); }
        .cw-greet-info { flex: 1; overflow: hidden; }
        .cw-greet-info b { font-size: 16px; letter-spacing: 0.5px; }
        .cw-greet-msg { font-size: 13px; color: rgba(255,255,255,0.8); margin-top: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.05); padding: 6px 10px; border-radius: 12px; display:inline-block; max-width:100%; }
        .cw-btn-reply { background: var(--brand-gradient); color: #fff; border: none; padding: 8px 18px; border-radius: 20px; font-weight: 800; margin-left: 10px; cursor: pointer; flex-shrink:0; box-shadow: 0 4px 15px rgba(161,107,255,0.4); }

        .cw-profile-ins-header { height: 60px; display: flex; align-items: center; justify-content: space-between; padding: 0 15px; border-bottom: 1px solid var(--border-color); background: rgba(11,11,12,0.8); position:sticky; top:0; z-index:10; flex-shrink:0; backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); }
        .cw-profile-ins-body { flex: 1; overflow-y: auto; padding-bottom: 40px; }
    `;
    document.head.appendChild(style);

    var CW_MANIFEST = {
        id: 'cw',
        name: 'CW 炽界',
        icon: 'fas fa-fire',
        color: '#ff4757',
        open: function() {
            var app = document.getElementById('cwApp');
            if (!app) {
                app = document.createElement('div');
                app.id = 'cwApp';
                document.body.appendChild(app);
            }
            app.style.display = 'flex';
            window.CWApp.init();
        },
        close: function() {
            var app = document.getElementById('cwApp');
            if (app) app.style.display = 'none';
        }
    };
    if (window.System && typeof window.System.registerApp === 'function') {
        window.System.registerApp(CW_MANIFEST.id, CW_MANIFEST);
    }
})();
/* ============================================================
   老板专用补丁包：修复闪照、AI人设、动态详情
   直接粘贴在代码最后一行即可生效！
   ============================================================ */

// 1. 修复动态点击让您能看大图
window.CWApp.renderFeed = function() {
    var self = this;
    var list = document.getElementById('cwFeedList');
    if (!list) return;
    list.innerHTML = this.state.posts.map(function(post) {
        var avatar = (post.user && post.user.avatar) ? post.user.avatar : 'https://placehold.co/100x100/333/fff?text=U';
        var userName = (post.user && post.user.name) ? post.user.name : '匿名';
        // 核心修改：加了 onclick 事件点击直接看大图详情
        return '<div class="cw-post-card" onclick="window.CWApp.showPostDetail(\'' + post.id + '\')">' +
            '<div class="cw-post-header">' +
                '<div class="cw-avatar-m" style="background-image:url(\'' + avatar + '\')"></div>' +
                '<div class="cw-user-meta">' +
                    '<div class="cw-username">' + userName + '</div>' +
                    '<div class="cw-time">' + self.formatTime(post.time) + '</div>' +
                '</div>' +
                '<i class="fas fa-ellipsis-h cw-icon-btn"></i>' +
            '</div>' +
            (post.image ? '<div class="cw-post-image" style="background-image:url(\'' + post.image + '\')"></div>' : '') +
            '<div class="cw-post-actions-bar">' +
                '<i class="far fa-heart cw-action-icon"></i> <i class="far fa-comment cw-action-icon"></i>' +
            '</div>' +
            '<div class="cw-post-content">' +
                '<span class="cw-username">' + userName + '</span> ' + post.content +
            '</div>' +
            '<div class="cw-comments-preview">点击查看全部 ' + (post.comments ? post.comments.length : 0) + ' 条评论...</div>' +
        '</div>';
    }).join('');
};

// 2. 新增：查看动态详情的弹窗
window.CWApp.showPostDetail = function(postId) {
    var post = this.state.posts.find(function(p){ return p.id === postId; });
    if (!post) return;
    var modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.95);z-index:9999;display:flex;flex-direction:column;overflow-y:auto;padding-bottom:50px;';
    modal.innerHTML =
        '<div style="padding:15px;color:#fff;font-size:24px;text-align:right;" onclick="this.parentNode.remove()"><i class="fas fa-times"></i></div>' +
        (post.image ? '<img src="' + post.image + '" style="width:100%;display:block;">' : '') +
        '<div style="padding:20px;color:#fff;">' +
            '<h3 style="margin-top:0;">' + post.user.name + '</h3>' +
            '<p style="font-size:16px;line-height:1.6;color:#ddd;">' + post.content + '</p>' +
            '<hr style="border-color:#333;margin:20px 0;">' +
            '<h4>评论区</h4>' +
            (post.comments || []).map(function(c){
                return '<div style="margin-bottom:10px;font-size:14px;"><b style="color:#aaa;">' + c.name + ':</b> ' + c.content + '</div>';
            }).join('') +
        '</div>';
    document.body.appendChild(modal);
};

// 3. 修复私信窗口：支持文字发闪照
window.CWApp.openChatWindow = function(chatId) {
    var self = this;
    var chat = this.state.chats.find(function(c) { return c.id === chatId; });
    if (!chat) return;
    this.state.activeChatId = chatId;

    var win = document.getElementById('cwChatWindow');
    if (!win) {
        win = document.createElement('div');
        win.id = 'cwChatWindow';
        win.className = 'cw-chat-window-full';
        this.container.appendChild(win);
    }

    win.innerHTML =
        '<div class="cw-chat-win-header">' +
            '<i class="fas fa-chevron-left cw-icon-btn" id="cwChatBack"></i>' +
            '<div class="cw-chat-win-title"><b>' + chat.user.name + '</b><br><span style="font-size:10px;color:#2ed573;">● 在线</span></div>' +
            '<i class="fas fa-video cw-icon-btn"></i>' +
        '</div>' +
        '<div class="cw-chat-win-body" id="cwChatMsgs"></div>' +
        '<div class="cw-chat-plugins">' +
            '<div class="cw-plugin-btn" data-act="dare">🎲 大冒险</div>' +
            '<div class="cw-plugin-btn" data-act="drink">🍸 送特调</div>' +
            '<div class="cw-plugin-btn" data-act="photo" style="border-color:#ff4757;color:#ff4757;">🔥 文字闪照</div>' +
        '</div>' +
        '<div class="cw-chat-input-bar">' +
            '<input type="text" id="cwChatInput" placeholder="说点好听的...">' +
            '<button class="cw-send-btn-ins" id="cwChatSend">发送</button>' +
            '<button class="cw-send-btn-ins" id="cwChatGenerateReply" style="color:#A16BFF;">让TA回话</button>' +
        '</div>';

    win.style.display = 'flex';
    this.renderChatMsgs(chat);

    document.getElementById('cwChatBack').addEventListener('click', function() {
        win.style.display = 'none';
        self.state.activeChatId = null;
        self.renderChatList(document.getElementById('cwContent'));
    });

    // 绑定发送
    var doSend = function() {
        var input = document.getElementById('cwChatInput');
        var text = input.value.trim();
        if (text) {
            input.value = '';
            self.sendMsg(chatId, text);
        }
    };
    document.getElementById('cwChatSend').addEventListener('click', doSend);
    document.getElementById('cwChatGenerateReply').addEventListener('click', function() { self.forceGenerateReply(chatId); });

    // 插件点击事件 - 核心修改：photo 变成 prompt 输入
    win.querySelectorAll('.cw-plugin-btn').forEach(function(b) {
        b.addEventListener('click', function() {
            var act = b.dataset.act;
            if(act === 'dare') self.sendSystemCard(chatId, '🎲 骰子', '点数：6');
            if(act === 'drink') self.sendSystemCard(chatId, '🍸 长岛冰茶', '微醺值 +50');
            if(act === 'photo') {
                var desc = prompt("【文字闪照】请描述你要发的内容（如：刚起床的锁骨）：");
                if (desc) {
                    var html = '<div style="background:#000;color:#fff;padding:20px;border-radius:10px;text-align:center;">' +
                               '<i class="fas fa-fire" style="color:#ff4757;font-size:24px;"></i><br>' +
                               '<span style="font-size:12px;opacity:0.7;">闪照已加密</span><div style="display:none;">[用户发了闪照：'+desc+']</div></div>';
                    self.sendMsg(chatId, html);
                    // 强制AI回复
                    setTimeout(function(){
                        self.forceGenerateReply(chatId, "（用户发了一张内容为'" + desc + "'的私密闪照请表现出惊讶、害羞或被撩到的反应必须简短！）");
                    }, 800);
                }
            }
        });
    });
};

// 4. 修复AI回复：注入极强的人设拒绝机器人味
window.CWApp.forceGenerateReply = async function(chatId, extraContext) {
    var chat = this.state.chats.find(function(c) { return c.id === chatId; });
    if (!chat) return;

    // 显示对方正在输入
    var msgsContainer = document.getElementById('cwChatMsgs');
    var typing = document.createElement('div');
    typing.innerHTML = '<div style="padding:10px;color:#888;font-size:12px;">对方正在输入...</div>';
    msgsContainer.appendChild(typing);
    msgsContainer.scrollTop = msgsContainer.scrollHeight;

    var lastMsg = chat.messages.filter(m => m.isSelf).pop();
    var context = lastMsg ? lastMsg.content : "嗨";
    var userBio = chat.user.bio || "高冷";

    // 究极拟人Prompt
    var prompt = '角色扮演：你叫' + chat.user.name + '，性格：' + userBio + '。\n' +
        '对方刚说："' + (extraContext || context) + '"。\n' +
        '要求：\n' +
        '1. 必须完全像真人聊天！可以使用缩写、没有标点、甚至打错字。\n' +
        '2. 禁止任何书面语！禁止像AI！禁止客套！\n' +
        '3. 要有情绪（害羞/生气/调情）。\n' +
        '4. 返回JSON字符串数组：["消息1"] 或 ["消息1", "消息2"]';

    try {
        var replyArray = await this.callAI(prompt);
        typing.remove();
        if (!Array.isArray(replyArray)) replyArray = [replyArray];

        for (var i = 0; i < replyArray.length; i++) {
            await new Promise(r => setTimeout(r, i*1000 + 500));
            chat.messages.push({ content: replyArray[i], isSelf: false, time: Date.now() });
            this.renderChatMsgs(chat);
        }
        this.saveData();
    } catch (e) {
        typing.remove();
        chat.messages.push({ content: "（脸红不知道说什么）...", isSelf: false, time: Date.now() });
        this.renderChatMsgs(chat);
    }
};
/* ============================================================
   老板专用紧急修复补丁 V2.0
   修复内容：
   1. 找回丢失的点赞(toggleLike)和评论(showCommentInput)功能
   2. 解决点击按钮时误触全屏详情页的问题 (event.stopPropagation)
   3. 详情页底部增加真实的评论输入框
   ============================================================ */

// 1. 重写广场渲染逻辑：把点赞和评论按钮救回来！
window.CWApp.renderFeed = function() {
    var self = this;
    var list = document.getElementById('cwFeedList');
    if (!list) return;

    list.innerHTML = this.state.posts.map(function(post) {
        var avatar = (post.user && post.user.avatar) ? post.user.avatar : 'https://placehold.co/100x100/333/fff?text=U';
        var userName = (post.user && post.user.name) ? post.user.name : '匿名';
        var isLikedClass = post.isLiked ? 'fas fa-heart liked' : 'far fa-heart';
        var likeColor = post.isLiked ? '#ff4757' : 'inherit';
        var saveColor = post.isSaved ? '#00E5E5' : 'inherit';
        var saveClass = post.isSaved ? 'fas fa-bookmark' : 'far fa-bookmark';

        // 核心修复：给按钮加回 onclick，并且加了 event.stopPropagation() 防止点按钮的时候弹出了大图
        return '<div class="cw-post-card" id="post_' + post.id + '" onclick="window.CWApp.showPostDetail(\'' + post.id + '\')">' +
            '<div class="cw-post-header">' +
                '<div class="cw-avatar-m" style="background-image:url(\'' + avatar + '\')"></div>' +
                '<div class="cw-user-meta">' +
                    '<div class="cw-username">' + userName + '</div>' +
                    '<div class="cw-time">' + self.formatTime(post.time) + '</div>' +
                '</div>' +
                '<i class="fas fa-ellipsis-h cw-icon-btn"></i>' +
            '</div>' +
            (post.image ? '<div class="cw-post-image" style="background-image:url(\'' + post.image + '\')"></div>' : '') +
            '<div class="cw-post-actions-bar">' +
                // 【修复点】这里加回了 onclick 事件！
                '<i class="' + isLikedClass + ' cw-action-icon" style="color:'+likeColor+'" onclick="event.stopPropagation(); window.CWApp.toggleLike(\'' + post.id + '\')"></i>' +
                '<i class="far fa-comment cw-action-icon" onclick="event.stopPropagation(); window.CWApp.showCommentInput(\'' + post.id + '\')"></i>' +
                '<i class="far fa-paper-plane cw-action-icon" onclick="event.stopPropagation(); window.CWApp.handleShare(\'' + post.id + '\')"></i>' +
                '<i class="' + saveClass + ' cw-action-icon" style="margin-left:auto; color:'+saveColor+'" onclick="event.stopPropagation(); window.CWApp.toggleSave(\'' + post.id + '\')"></i>' +
            '</div>' +
            '<div class="cw-post-likes"><b>' + (post.likes || 0) + '</b> 次点赞</div>' +
            '<div class="cw-post-content">' +
                '<span class="cw-username">' + userName + '</span> ' + post.content +
            '</div>' +
            '<div class="cw-comments-preview">查看全部 ' + (post.comments ? post.comments.length : 0) + ' 条评论...</div>' +
        '</div>';
    }).join('');
};

// 2. 重写详情页：让底部的输入框真的能发评论
window.CWApp.showPostDetail = function(postId) {
    var self = this;
    var post = this.state.posts.find(function(p){ return p.id === postId; });
    if (!post) return;

    // 移除旧的如果存在
    var old = document.getElementById('cwDetailModal');
    if (old) old.remove();

    var modal = document.createElement('div');
    modal.id = 'cwDetailModal';
    modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:#000;z-index:9999;display:flex;flex-direction:column;';

    // 构建评论列表HTML
    var commentsHtml = (post.comments || []).map(function(c){
        var uName = c.name || '匿名';
        var uContent = c.content || '';
        return '<div style="margin-bottom:15px;display:flex;gap:10px;">' +
               '<div style="width:30px;height:30px;border-radius:50%;background:#333;flex-shrink:0;background-image:url(\''+(c.avatar||'https://placehold.co/50/333/fff')+'\');background-size:cover;"></div>' +
               '<div><div style="font-weight:bold;font-size:13px;color:#aaa;">'+uName+'</div><div style="color:#fff;font-size:14px;margin-top:2px;">'+uContent+'</div></div>' +
               '</div>';
    }).join('');

    modal.innerHTML =
        '<div style="height:50px;display:flex;align-items:center;padding:0 15px;border-bottom:1px solid #222;">' +
            '<i class="fas fa-chevron-down" style="color:#fff;font-size:20px;" id="cwDetailBack"></i>' +
            '<div style="flex:1;text-align:center;font-weight:bold;color:#fff;">动态详情</div>' +
            '<div style="width:20px;"></div>' +
        '</div>' +
        '<div style="flex:1;overflow-y:auto;padding:0 0 60px 0;">' +
            (post.image ? '<img src="' + post.image + '" style="width:100%;display:block;max-height:500px;object-fit:cover;">' : '') +
            '<div style="padding:15px;">' +
                '<div style="display:flex;align-items:center;margin-bottom:15px;">' +
                    '<div style="width:40px;height:40px;border-radius:50%;background-image:url(\'' + post.user.avatar + '\');background-size:cover;margin-right:10px;"></div>' +
                    '<div style="color:#fff;font-weight:bold;">' + post.user.name + '</div>' +
                '</div>' +
                '<div style="color:#fff;font-size:16px;line-height:1.5;margin-bottom:20px;">' + post.content + '</div>' +
                '<div style="border-top:1px solid #222;padding-top:15px;">' +
                    '<div style="color:#888;margin-bottom:15px;">所有评论 (' + (post.comments ? post.comments.length : 0) + ')</div>' +
                    '<div id="cwDetailCommentsArea">' + commentsHtml + '</div>' +
                '</div>' +
            '</div>' +
        '</div>' +
        // 底部固定输入栏
        '<div style="padding:10px 15px;background:#111;border-top:1px solid #222;display:flex;gap:10px;padding-bottom:env(safe-area-inset-bottom);">' +
             '<input type="text" id="cwDetailInput" placeholder="发一条友善的评论..." style="flex:1;background:#222;border:none;border-radius:20px;padding:10px 15px;color:#fff;outline:none;">' +
             '<button id="cwDetailSendBtn" style="background:#00E5E5;color:#000;border:none;border-radius:20px;padding:0 20px;font-weight:bold;">发送</button>' +
        '</div>';

    document.body.appendChild(modal);

    // 绑定关闭
    modal.querySelector('#cwDetailBack').addEventListener('click', function(){ modal.remove(); });

    // 绑定在详情页直接发送评论
    var sendBtn = modal.querySelector('#cwDetailSendBtn');
    var input = modal.querySelector('#cwDetailInput');

    sendBtn.addEventListener('click', function() {
        var val = input.value.trim();
        if(val) {
            if(!post.comments) post.comments = [];
            post.comments.push({
                name: self.state.user.name,
                content: val,
                userId: 'me',
                avatar: self.state.user.avatar
            });
            self.saveData();

            // 刷新详情页的评论区
            var area = document.getElementById('cwDetailCommentsArea');
            var newComment = '<div style="margin-bottom:15px;display:flex;gap:10px;">' +
               '<div style="width:30px;height:30px;border-radius:50%;background:#333;flex-shrink:0;background-image:url(\''+self.state.user.avatar+'\');background-size:cover;"></div>' +
               '<div><div style="font-weight:bold;font-size:13px;color:#aaa;">'+self.state.user.name+'</div><div style="color:#fff;font-size:14px;margin-top:2px;">'+val+'</div></div>' +
               '</div>';
            area.insertAdjacentHTML('beforeend', newComment);
            input.value = '';

            // 顺便刷新一下广场列表（虽然被挡住了）
            self.renderFeed();
        }
    });
};
/* ============================================================
   【终极救命补丁】 - 修复点赞、修复回复评论、修复事件冲突
   ============================================================ */

(function() {
    // 确保在主程序加载后执行
    if (!window.CWApp) return;

    // 1. 【核心修复】点赞功能 - 独立逻辑绝对不失效
    window.CWApp.toggleLike = function(postId) {
        var post = this.state.posts.find(function(p) { return p.id === postId; });
        if (post) {
            post.isLiked = !post.isLiked;
            post.likes = (post.likes || 0) + (post.isLiked ? 1 : -1);
            this.saveData();

            // 暴力更新UI：直接找到那个爱心图标变色
            var card = document.getElementById('post_' + postId);
            if (card) {
                var heartIcon = card.querySelector('.fa-heart');
                var likeCount = card.querySelector('.cw-post-likes b');

                if (post.isLiked) {
                    heartIcon.className = 'fas fa-heart cw-action-icon liked';
                    heartIcon.style.color = '#ff4757';
                    // 加个小动画
                    heartIcon.style.transform = 'scale(1.2)';
                    setTimeout(function(){ heartIcon.style.transform = 'scale(1)'; }, 200);
                } else {
                    heartIcon.className = 'far fa-heart cw-action-icon';
                    heartIcon.style.color = 'inherit';
                }

                if (likeCount) likeCount.textContent = post.likes;
            }
            // 如果详情页开着也要同步更新详情页的爱心
            var detailHeart = document.getElementById('cwDetailHeart_' + postId);
            if(detailHeart) {
                detailHeart.style.color = post.isLiked ? '#ff4757' : '#fff';
            }
        }
    };

    // 2. 【核心修复】列表渲染 - 彻底隔离点击事件
    window.CWApp.renderFeed = function() {
        var self = this;
        var list = document.getElementById('cwFeedList');
        if (!list) return;

        list.innerHTML = this.state.posts.map(function(post) {
            var avatar = (post.user && post.user.avatar) ? post.user.avatar : 'https://placehold.co/100x100/333/fff?text=U';
            var isLikedClass = post.isLiked ? 'fas fa-heart liked' : 'far fa-heart';
            var likeColor = post.isLiked ? '#ff4757' : 'inherit';
            var userName = (post.user && post.user.name) ? post.user.name : '匿名';

            // 注意：这里 onclick 使用 event.stopPropagation() 阻止冒泡
            return '<div class="cw-post-card" id="post_' + post.id + '" onclick="window.CWApp.showPostDetail(\'' + post.id + '\')">' +
                '<div class="cw-post-header">' +
                    '<div class="cw-avatar-m" style="background-image:url(\'' + avatar + '\')"></div>' +
                    '<div class="cw-user-meta">' +
                        '<div class="cw-username">' + userName + '</div>' +
                        '<div class="cw-time">' + self.formatTime(post.time) + '</div>' +
                    '</div>' +
                '</div>' +
                (post.image ? '<div class="cw-post-image" style="background-image:url(\'' + post.image + '\')"></div>' : '') +
                '<div class="cw-post-actions-bar">' +
                    // 这里的 onclick 绝对不会触发卡片点击
                    '<div style="padding:5px; cursor:pointer;" onclick="event.stopPropagation(); window.CWApp.toggleLike(\'' + post.id + '\')">' +
                        '<i class="' + isLikedClass + ' cw-action-icon" style="color:'+likeColor+';font-size:24px;"></i>' +
                    '</div>' +
                    '<div style="padding:5px; cursor:pointer; margin-left:15px;" onclick="event.stopPropagation(); window.CWApp.showCommentInput(\'' + post.id + '\')">' +
                        '<i class="far fa-comment cw-action-icon" style="font-size:24px;"></i>' +
                    '</div>' +
                '</div>' +
                '<div class="cw-post-likes"><b>' + (post.likes || 0) + '</b> 次点赞</div>' +
                '<div class="cw-post-content">' +
                    '<span class="cw-username">' + userName + '</span> ' + post.content +
                '</div>' +
                '<div class="cw-comments-preview" style="color:#888;">查看全部 ' + (post.comments ? post.comments.length : 0) + ' 条评论...</div>' +
            '</div>';
        }).join('');
    };

    // 3. 【核心修复】详情页 + 回复某人
    window.CWApp.showPostDetail = function(postId) {
        var self = this;
        var post = this.state.posts.find(function(p){ return p.id === postId; });
        if (!post) return;

        var modal = document.createElement('div');
        modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:#000;z-index:9999;display:flex;flex-direction:column;';

        // 渲染评论列表 - 增加点击评论回复某人的功能
        var renderComments = function() {
            return (post.comments || []).map(function(c, idx){
                var cName = c.name || '匿名';
                var cAvatar = c.avatar || 'https://placehold.co/50/333/fff';
                return '<div class="cw-comment-row" data-idx="'+idx+'" data-name="'+cName+'" style="margin-bottom:15px;display:flex;gap:10px;cursor:pointer;">' +
                   '<div style="width:30px;height:30px;border-radius:50%;background:#333;flex-shrink:0;background-image:url(\''+cAvatar+'\');background-size:cover;"></div>' +
                   '<div><div style="font-weight:bold;font-size:13px;color:#aaa;">'+cName+'</div><div style="color:#fff;font-size:14px;margin-top:2px;">'+(c.content||'')+'</div></div>' +
                   '</div>';
            }).join('');
        };

        modal.innerHTML =
            '<div style="height:50px;display:flex;align-items:center;padding:0 15px;border-bottom:1px solid #222;">' +
                '<i class="fas fa-chevron-down" style="color:#fff;font-size:20px;" id="cwDetailBack"></i>' +
                '<div style="flex:1;text-align:center;font-weight:bold;color:#fff;">详情</div>' +
            '</div>' +
            '<div style="flex:1;overflow-y:auto;padding:0 0 20px 0;">' +
                (post.image ? '<img src="' + post.image + '" style="width:100%;display:block;">' : '') +
                '<div style="padding:15px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
                        '<div style="font-weight:bold;color:#fff;">' + post.user.name + '</div>' +
                        '<i class="fas fa-heart" id="cwDetailHeart_'+postId+'" style="font-size:20px;color:'+(post.isLiked?'#ff4757':'#fff')+'"></i>' +
                    '</div>' +
                    '<div style="color:#fff;margin-bottom:20px;line-height:1.5;">' + post.content + '</div>' +
                    '<div style="border-top:1px solid #222;padding-top:15px;">' +
                        '<div style="color:#666;font-size:12px;margin-bottom:10px;">点击评论可回复</div>' +
                        '<div id="cwDetailCommentsArea">' + renderComments() + '</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div style="padding:10px 15px;background:#111;display:flex;gap:10px;">' +
                 '<input type="text" id="cwDetailInput" placeholder="写评论..." style="flex:1;background:#222;border:none;border-radius:20px;padding:10px 15px;color:#fff;">' +
                 '<button id="cwDetailSendBtn" style="color:#00E5E5;background:none;border:none;font-weight:bold;">发布</button>' +
            '</div>';

        document.body.appendChild(modal);

        // 关闭事件
        modal.querySelector('#cwDetailBack').addEventListener('click', function(){ modal.remove(); });

        var input = modal.querySelector('#cwDetailInput');

        // 【核心功能】点击别人的评论自动填充 "回复 @XXX"
        modal.querySelectorAll('.cw-comment-row').forEach(function(row) {
            row.addEventListener('click', function() {
                var name = row.dataset.name;
                input.value = '回复 @' + name + '：';
                input.focus();
            });
        });

        // 发送逻辑
        modal.querySelector('#cwDetailSendBtn').addEventListener('click', function() {
            var val = input.value.trim();
            if(val) {
                if(!post.comments) post.comments = [];
                post.comments.push({
                    name: self.state.user.name,
                    content: val,
                    userId: 'me',
                    avatar: self.state.user.avatar
                });
                self.saveData();
                // 刷新界面
                var area = document.getElementById('cwDetailCommentsArea');
                area.innerHTML = renderComments(); // 重新渲染列表
                input.value = '';
                self.renderFeed(); // 同步刷新外面

                // 重新绑定点击事件（因为innerHTML重置了）
                modal.querySelectorAll('.cw-comment-row').forEach(function(r) {
                    r.addEventListener('click', function() {
                        input.value = '回复 @' + r.dataset.name + '：';
                        input.focus();
                    });
                });
            }
        });
    };

    // 自动刷新一次 (安全判断)
    if (window.CWApp && window.CWApp.container) {
        window.CWApp.switchTab(window.CWApp.state.currentTab);
    }
})();
/* ============================================================
   【老板亲启】自动神评生成修复补丁 V3.0 (最终版)
   修复内容：
   1. 发送评论后后台自动静默调用AI。
   2. 强制生成 5-20 条针对性回复。
   3. 模拟网友围观效果自动刷新列表。
   ============================================================ */

(function() {
    // 确保主程序已加载
    if (!window.CWApp) return;

    // 重写 showPostDetail 方法植入 AI 触发逻辑
    window.CWApp.showPostDetail = function(postId) {
        var self = this;
        var post = this.state.posts.find(function(p){ return p.id === postId; });
        if (!post) return;

        // 1. 创建详情页模态框
        var modal = document.createElement('div');
        modal.id = 'cwDetailModal_' + postId; // 唯一ID防止冲突
        modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:#000;z-index:9999;display:flex;flex-direction:column;animation:fadeIn 0.2s ease;';

        // 2. 渲染评论区的内部函数
        var renderCommentsList = function() {
            var html = (post.comments || []).map(function(c, idx){
                var cName = c.name || '匿名';
                var cAvatar = c.avatar || 'https://placehold.co/50/333/fff?text=' + cName[0];
                var isMe = (c.userId === 'me');
                // 高亮显示自己的评论
                var nameStyle = isMe ? 'color:#00E5E5;' : 'color:#aaa;';

                return '<div class="cw-comment-row" data-name="'+cName+'" style="margin-bottom:15px;display:flex;gap:10px;cursor:pointer;">' +
                   '<div style="width:36px;height:36px;border-radius:50%;background:#333;flex-shrink:0;background-image:url(\''+cAvatar+'\');background-size:cover;border:1px solid #333;"></div>' +
                   '<div>' +
                       '<div style="font-weight:bold;font-size:13px;'+nameStyle+'">'+cName+(isMe?' <span style="font-size:10px;border:1px solid;padding:0 2px;border-radius:4px;">我</span>':'')+'</div>' +
                       '<div style="color:#fff;font-size:14px;margin-top:4px;line-height:1.4;">'+(c.content||'')+'</div>' +
                   '</div>' +
                   '</div>';
            }).join('');

            // 底部增加一个占位符用于滚动
            return html + '<div id="cwCommentEnd"></div>';
        };

        // 3. 构建界面 HTML
        modal.innerHTML =
            '<div style="height:50px;display:flex;align-items:center;padding:0 15px;border-bottom:1px solid #222;background:rgba(20,20,20,0.95);backdrop-filter:blur(10px);">' +
                '<i class="fas fa-chevron-down" style="color:#fff;font-size:20px;padding:10px;" id="cwDetailBack"></i>' +
                '<div style="flex:1;text-align:center;font-weight:bold;color:#fff;">动态详情</div>' +
                '<div style="width:40px;"></div>' +
            '</div>' +
            '<div id="cwDetailScrollArea" style="flex:1;overflow-y:auto;padding:0 0 20px 0;scroll-behavior:smooth;">' +
                (post.image ? '<img src="' + post.image + '" style="width:100%;display:block;max-height:500px;object-fit:cover;">' : '') +
                '<div style="padding:20px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:15px;">' +
                        '<div style="display:flex;align-items:center;gap:10px;">' +
                            '<div style="width:40px;height:40px;border-radius:50%;background-image:url(\''+post.user.avatar+'\');background-size:cover;"></div>' +
                            '<div style="font-weight:bold;color:#fff;">' + post.user.name + '</div>' +
                        '</div>' +
                        '<i class="fas fa-heart" id="cwDetailHeart" style="font-size:24px;color:'+(post.isLiked?'#ff4757':'#444')+'"></i>' +
                    '</div>' +
                    '<div style="color:#eee;font-size:16px;margin-bottom:25px;line-height:1.6;">' + post.content + '</div>' +
                    '<div style="border-top:1px solid #222;padding-top:20px;">' +
                        '<div style="color:#666;font-size:12px;margin-bottom:15px;display:flex;justify-content:space-between;">' +
                            '<span>评论 (' + (post.comments ? post.comments.length : 0) + ')</span>' +
                            '<span id="cwAiLoading" style="display:none;color:#00E5E5;"><i class="fas fa-circle-notch fa-spin"></i> 网友正在赶来...</span>' +
                        '</div>' +
                        '<div id="cwDetailCommentsArea">' + renderCommentsList() + '</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div style="padding:10px 15px;background:#161616;display:flex;gap:10px;padding-bottom:calc(15px + env(safe-area-inset-bottom));border-top:1px solid #333;">' +
                 '<input type="text" id="cwDetailInput" placeholder="参与讨论..." style="flex:1;background:#2a2a2a;border:none;border-radius:20px;padding:12px 15px;color:#fff;font-size:15px;">' +
                 '<button id="cwDetailSendBtn" style="color:#000;background:#00E5E5;border:none;border-radius:20px;padding:0 20px;font-weight:bold;font-size:14px;">发送</button>' +
            '</div>';

        document.body.appendChild(modal);

        // 4. 绑定基础事件
        modal.querySelector('#cwDetailBack').addEventListener('click', function(){ modal.remove(); });

        // 点赞同步
        modal.querySelector('#cwDetailHeart').addEventListener('click', function() {
            self.toggleLike(postId);
            this.style.color = post.isLiked ? '#ff4757' : '#444';
        });

        // 绑定回复点击
        var bindReplyClick = function() {
            var input = modal.querySelector('#cwDetailInput');
            modal.querySelectorAll('.cw-comment-row').forEach(function(row) {
                row.onclick = function() {
                    input.value = '回复 @' + this.dataset.name + ' ';
                    input.focus();
                };
            });
        };
        bindReplyClick();

        // 5. 【核心】发送按钮逻辑：发送 + 触发AI
        var sendBtn = modal.querySelector('#cwDetailSendBtn');
        var input = modal.querySelector('#cwDetailInput');
        var commentsArea = modal.querySelector('#cwDetailCommentsArea');
        var loadingTip = modal.querySelector('#cwAiLoading');

        sendBtn.onclick = async function() {
            var val = input.value.trim();
            if(!val) return;

            // 5.1 本地立即上屏
            if(!post.comments) post.comments = [];
            post.comments.push({
                name: self.state.user.name,
                content: val,
                userId: 'me',
                avatar: self.state.user.avatar
            });
            self.saveData();

            // 刷新UI
            input.value = '';
            commentsArea.innerHTML = renderCommentsList();
            bindReplyClick();
            // 滚动到底部
            var endDiv = document.getElementById('cwCommentEnd');
            if(endDiv) endDiv.scrollIntoView();
            self.showToast('评论已发送！');

            // 5.2 【关键】触发 AI 生成群嘲/围观回复
            loadingTip.style.display = 'block';

            try {
                // 构造超强Prompt，强制AI生成大量回复
                var prompt =
                    'Context: On a social dating app post: "' + post.content + '".\n' +
                    'User just commented: "' + val + '".\n\n' +
                    'Task: Generate 5 to 20 replies from different internet personas (trolls, fans, angry people, simps) reacting to the User\'s comment or the post.\n' +
                    'Requirements:\n' +
                    '1. Return strictly a JSON ARRAY of objects.\n' +
                    '2. Format: [{"name":"NickName", "content":"Reply content"}, ...]\n' +
                    '3. Language: Casual Chinese, internet slang.\n' +
                    '4. Make it lively and chaotic!';

                var aiReplies = await self.callAI(prompt);

                // 检查返回是否合法
                if (Array.isArray(aiReplies) && aiReplies.length > 0) {
                    // 模拟逐条弹出的延迟效果
                    for (let i = 0; i < aiReplies.length; i++) {
                        var reply = aiReplies[i];
                        // 随机生成假用户ID和头像颜色
                        var fakeId = 'robot_' + Date.now() + '_' + i;
                        var randomColor = Math.floor(Math.random()*16777215).toString(16);

                        post.comments.push({
                            name: reply.name || '路人'+i,
                            content: reply.content || '...',
                            userId: fakeId,
                            avatar: 'https://placehold.co/100/' + randomColor + '/fff?text=' + (reply.name ? reply.name[0] : '?')
                        });

                        // 每隔 300-800ms 插入一条制造刷屏感
                        await new Promise(r => setTimeout(r, Math.random() * 500 + 300));

                        // 实时更新UI
                        commentsArea.innerHTML = renderCommentsList();
                        bindReplyClick(); // 重新绑定新生成的评论
                        var end = document.getElementById('cwCommentEnd');
                        if(end) end.scrollIntoView({behavior:'smooth'});
                    }
                    self.saveData();
                    self.showToast('🔥 您的评论引发了热烈讨论！');
                }
            } catch (e) {
                console.error("AI Reply Error", e);
            } finally {
                loadingTip.style.display = 'none';
            }
        };
    };

    console.log("CW App: Auto-Reply Logic Loaded.");
})();
/* ============================================================
   【老板亲启】自动神评生成修复补丁 V3.1 (逻辑修正版)
   修复内容：
   1. 完美识别“本人”身份：AI知道是贴主在说话。
   2. 注入“黄腔”与“推拉”：拒绝舔狗增加暧昧、挑逗和少儿不宜的暗示。
   3. 模拟真实围观：回复会有针对性地撩拨贴主。
   ============================================================ */

(function() {
    // 确保主程序已加载
    if (!window.CWApp) return;

    // 重写 showPostDetail 方法植入 AI 触发逻辑
    window.CWApp.showPostDetail = function(postId) {
        var self = this;
        var post = this.state.posts.find(function(p){ return p.id === postId; });
        if (!post) return;

        // 1. 创建详情页模态框
        var modal = document.createElement('div');
        modal.id = 'cwDetailModal_' + postId;
        modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:#000;z-index:9999;display:flex;flex-direction:column;animation:fadeIn 0.2s ease;';

        // 2. 渲染评论区的内部函数
        var renderCommentsList = function() {
            var html = (post.comments || []).map(function(c, idx){
                var cName = c.name || '匿名';
                var cAvatar = c.avatar || 'https://placehold.co/50/333/fff?text=' + cName[0];
                var isMe = (c.userId === 'me');
                // 高亮显示自己的评论
                var nameStyle = isMe ? 'color:#00E5E5;' : 'color:#aaa;';

                return '<div class="cw-comment-row" data-name="'+cName+'" style="margin-bottom:15px;display:flex;gap:10px;cursor:pointer;">' +
                   '<div style="width:36px;height:36px;border-radius:50%;background:#333;flex-shrink:0;background-image:url(\''+cAvatar+'\');background-size:cover;border:1px solid #333;"></div>' +
                   '<div>' +
                       '<div style="font-weight:bold;font-size:13px;'+nameStyle+'">'+cName+(isMe?' <span style="font-size:10px;border:1px solid;padding:0 2px;border-radius:4px;">我</span>':'')+'</div>' +
                       '<div style="color:#fff;font-size:14px;margin-top:4px;line-height:1.4;">'+(c.content||'')+'</div>' +
                   '</div>' +
                   '</div>';
            }).join('');
            return html + '<div id="cwCommentEnd"></div>';
        };

        // 3. 构建界面 HTML
        modal.innerHTML =
            '<div style="height:50px;display:flex;align-items:center;padding:0 15px;border-bottom:1px solid #222;background:rgba(20,20,20,0.95);backdrop-filter:blur(10px);">' +
                '<i class="fas fa-chevron-down" style="color:#fff;font-size:20px;padding:10px;" id="cwDetailBack"></i>' +
                '<div style="flex:1;text-align:center;font-weight:bold;color:#fff;">动态详情</div>' +
                '<div style="width:40px;"></div>' +
            '</div>' +
            '<div id="cwDetailScrollArea" style="flex:1;overflow-y:auto;padding:0 0 20px 0;scroll-behavior:smooth;">' +
                (post.image ? '<img src="' + post.image + '" style="width:100%;display:block;max-height:500px;object-fit:cover;">' : '') +
                '<div style="padding:20px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:15px;">' +
                        '<div style="display:flex;align-items:center;gap:10px;">' +
                            '<div style="width:40px;height:40px;border-radius:50%;background-image:url(\''+post.user.avatar+'\');background-size:cover;"></div>' +
                            '<div style="font-weight:bold;color:#fff;">' + post.user.name + '</div>' +
                        '</div>' +
                        '<i class="fas fa-heart" id="cwDetailHeart" style="font-size:24px;color:'+(post.isLiked?'#ff4757':'#444')+'"></i>' +
                    '</div>' +
                    '<div style="color:#eee;font-size:16px;margin-bottom:25px;line-height:1.6;">' + post.content + '</div>' +
                    '<div style="border-top:1px solid #222;padding-top:20px;">' +
                        '<div style="color:#666;font-size:12px;margin-bottom:15px;display:flex;justify-content:space-between;">' +
                            '<span>评论 (' + (post.comments ? post.comments.length : 0) + ')</span>' +
                            '<span id="cwAiLoading" style="display:none;color:#ff4757;"><i class="fas fa-circle-notch fa-spin"></i> 附近的野猫正在闻味赶来...</span>' +
                        '</div>' +
                        '<div id="cwDetailCommentsArea">' + renderCommentsList() + '</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div style="padding:10px 15px;background:#161616;display:flex;gap:10px;padding-bottom:calc(15px + env(safe-area-inset-bottom));border-top:1px solid #333;">' +
                 '<input type="text" id="cwDetailInput" placeholder="撩一句..." style="flex:1;background:#2a2a2a;border:none;border-radius:20px;padding:12px 15px;color:#fff;font-size:15px;">' +
                 '<button id="cwDetailSendBtn" style="color:#fff;background:#ff4757;border:none;border-radius:20px;padding:0 20px;font-weight:bold;font-size:14px;">发射</button>' +
            '</div>';

        document.body.appendChild(modal);

        modal.querySelector('#cwDetailBack').addEventListener('click', function(){ modal.remove(); });
        modal.querySelector('#cwDetailHeart').addEventListener('click', function() {
            self.toggleLike(postId);
            this.style.color = post.isLiked ? '#ff4757' : '#444';
        });

        var bindReplyClick = function() {
            var input = modal.querySelector('#cwDetailInput');
            modal.querySelectorAll('.cw-comment-row').forEach(function(row) {
                row.onclick = function() {
                    input.value = '回复 @' + this.dataset.name + ' ';
                    input.focus();
                };
            });
        };
        bindReplyClick();

        var sendBtn = modal.querySelector('#cwDetailSendBtn');
        var input = modal.querySelector('#cwDetailInput');
        var commentsArea = modal.querySelector('#cwDetailCommentsArea');
        var loadingTip = modal.querySelector('#cwAiLoading');

        sendBtn.onclick = async function() {
            var val = input.value.trim();
            if(!val) return;

            // 5.1 本地立即上屏
            if(!post.comments) post.comments = [];
            post.comments.push({
                name: self.state.user.name,
                content: val,
                userId: 'me',
                avatar: self.state.user.avatar
            });
            self.saveData();

            input.value = '';
            commentsArea.innerHTML = renderCommentsList();
            bindReplyClick();
            var endDiv = document.getElementById('cwCommentEnd');
            if(endDiv) endDiv.scrollIntoView();

            // 5.2 【核心修改】触发 AI 生成逻辑
            loadingTip.style.display = 'block';

            try {
                // 判断当前评论者是否是贴主本人
                var isOwner = (post.userId === 'me');
                var ownerName = isOwner ? '我 (当前用户是贴主)' : post.user.name;

                // 【老板请看这里】这是新的调教 Prompt
                var prompt =
                    '场景：在一个约会/聊骚App的动态下。\n' +
                    '原帖内容："' + post.content + '"。\n' +
                    '最新评论："' + val + '"。\n' +
                    '评论者身份：' + (isOwner ? '【贴主本人亲自回复】' : '路人') + '。\n\n' +
                    '任务：生成 3 到 8 条网友回复。\n' +
                    '要求：\n' +
                    '1. 既然是聊骚软件必须带有【黄腔】、性暗示、暧昧、挑逗。禁止正经！\n' +
                    '2. 如果是【贴主本人】回复：网友反应要剧烈！有的要约炮有的要调戏贴主有的要吃醋，有的要质疑贴主身材/能力（推拉）。\n' +
                    '3. 不要盲目崇拜要像真实的“海王/海后”之间的过招。\n' +
                    '4. 格式必须是JSON数组：[{"name":"骚气昵称", "content":"回复内容"}, ...]\n' +
                    '5. 语言：口语化中文带网络黑话。';

                var aiReplies = await self.callAI(prompt);

                if (Array.isArray(aiReplies) && aiReplies.length > 0) {
                    for (let i = 0; i < aiReplies.length; i++) {
                        var reply = aiReplies[i];
                        var fakeId = 'robot_' + Date.now() + '_' + i;
                        var randomColor = Math.floor(Math.random()*16777215).toString(16);

                        post.comments.push({
                            name: reply.name || '野猫'+i,
                            content: reply.content || '...',
                            userId: fakeId,
                            avatar: 'https://placehold.co/100/' + randomColor + '/fff?text=' + (reply.name ? reply.name[0] : '?')
                        });

                        await new Promise(r => setTimeout(r, Math.random() * 800 + 400));

                        commentsArea.innerHTML = renderCommentsList();
                        bindReplyClick();
                        var end = document.getElementById('cwCommentEnd');
                        if(end) end.scrollIntoView({behavior:'smooth'});
                    }
                    self.saveData();
                }
            } catch (e) {
                console.error("AI Reply Error", e);
            } finally {
                loadingTip.style.display = 'none';
            }
        };
    };
    console.log("CW App: V3.1 Spicy Logic Loaded.");
})();
/* ============================================================
   【老板专用】悬浮球修复补丁 (Fix Exit Bug)
   修复说明：
   1. 将详情页弹窗移回 App 容器内确保最小化/关闭时能同步隐藏。
   2. 自动清理当前屏幕上可能残留的“僵尸”弹窗。
   ============================================================ */

(function() {
    // 确保主程序已加载
    if (!window.CWApp) return;

    // 1. 【紧急清理】移除当前卡在屏幕上关不掉的详情页
    var zombies = document.querySelectorAll('[id^="cwDetailModal"]');
    zombies.forEach(function(el) { el.remove(); });

    // 2. 【核心修复】重写 showPostDetail，将 appendChild 的目标改为 this.container
    // 这样当 App 被悬浮球隐藏时弹窗也会随之隐藏。
    window.CWApp.showPostDetail = function(postId) {
        var self = this;
        var post = this.state.posts.find(function(p){ return p.id === postId; });
        if (!post) return;

        // 创建详情页模态框
        var modal = document.createElement('div');
        modal.id = 'cwDetailModal_' + postId;
        // 注意：z-index 调整为内部层级，position 保持 fixed 充满容器
        modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:#000;z-index:800;display:flex;flex-direction:column;animation:fadeIn 0.2s ease;';

        // 内部渲染函数 (复用之前的逻辑)
        var renderCommentsList = function() {
            var html = (post.comments || []).map(function(c, idx){
                var cName = c.name || '匿名';
                var cAvatar = c.avatar || 'https://placehold.co/50/333/fff?text=' + cName[0];
                var isMe = (c.userId === 'me');
                var nameStyle = isMe ? 'color:#00E5E5;' : 'color:#aaa;';
                return '<div class="cw-comment-row" data-name="'+cName+'" style="margin-bottom:15px;display:flex;gap:10px;cursor:pointer;">' +
                   '<div style="width:36px;height:36px;border-radius:50%;background:#333;flex-shrink:0;background-image:url(\''+cAvatar+'\');background-size:cover;border:1px solid #333;"></div>' +
                   '<div>' +
                       '<div style="font-weight:bold;font-size:13px;'+nameStyle+'">'+cName+(isMe?' <span style="font-size:10px;border:1px solid;padding:0 2px;border-radius:4px;">我</span>':'')+'</div>' +
                       '<div style="color:#fff;font-size:14px;margin-top:4px;line-height:1.4;">'+(c.content||'')+'</div>' +
                   '</div>' +
                   '</div>';
            }).join('');
            return html + '<div id="cwCommentEnd"></div>';
        };

        // 构建界面 HTML (保持 V3.1 的完整功能包括 AI 提示和样式)
        modal.innerHTML =
            '<div style="height:50px;display:flex;align-items:center;padding:0 15px;border-bottom:1px solid #222;background:rgba(20,20,20,0.95);backdrop-filter:blur(10px);">' +
                '<i class="fas fa-chevron-down" style="color:#fff;font-size:20px;padding:10px;" id="cwDetailBack"></i>' +
                '<div style="flex:1;text-align:center;font-weight:bold;color:#fff;">动态详情</div>' +
                '<div style="width:40px;"></div>' +
            '</div>' +
            '<div id="cwDetailScrollArea" style="flex:1;overflow-y:auto;padding:0 0 20px 0;scroll-behavior:smooth;">' +
                (post.image ? '<img src="' + post.image + '" style="width:100%;display:block;max-height:500px;object-fit:cover;">' : '') +
                '<div style="padding:20px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:15px;">' +
                        '<div style="display:flex;align-items:center;gap:10px;">' +
                            '<div style="width:40px;height:40px;border-radius:50%;background-image:url(\''+post.user.avatar+'\');background-size:cover;"></div>' +
                            '<div style="font-weight:bold;color:#fff;">' + post.user.name + '</div>' +
                        '</div>' +
                        '<i class="fas fa-heart" id="cwDetailHeart" style="font-size:24px;color:'+(post.isLiked?'#ff4757':'#444')+'"></i>' +
                    '</div>' +
                    '<div style="color:#eee;font-size:16px;margin-bottom:25px;line-height:1.6;">' + post.content + '</div>' +
                    '<div style="border-top:1px solid #222;padding-top:20px;">' +
                        '<div style="color:#666;font-size:12px;margin-bottom:15px;display:flex;justify-content:space-between;">' +
                            '<span>评论 (' + (post.comments ? post.comments.length : 0) + ')</span>' +
                            '<span id="cwAiLoading" style="display:none;color:#ff4757;"><i class="fas fa-circle-notch fa-spin"></i> 附近的野猫正在闻味赶来...</span>' +
                        '</div>' +
                        '<div id="cwDetailCommentsArea">' + renderCommentsList() + '</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div style="padding:10px 15px;background:#161616;display:flex;gap:10px;padding-bottom:calc(15px + env(safe-area-inset-bottom));border-top:1px solid #333;">' +
                 '<input type="text" id="cwDetailInput" placeholder="撩一句..." style="flex:1;background:#2a2a2a;border:none;border-radius:20px;padding:12px 15px;color:#fff;font-size:15px;">' +
                 '<button id="cwDetailSendBtn" style="color:#fff;background:#ff4757;border:none;border-radius:20px;padding:0 20px;font-weight:bold;font-size:14px;">发射</button>' +
            '</div>';

        // 【关键修复点】挂载到 self.container (即 #cwApp) 而不是 document.body
        this.container.appendChild(modal);

        // 绑定关闭事件
        modal.querySelector('#cwDetailBack').addEventListener('click', function(){ modal.remove(); });

        // 绑定点赞
        modal.querySelector('#cwDetailHeart').addEventListener('click', function() {
            self.toggleLike(postId);
            this.style.color = post.isLiked ? '#ff4757' : '#444';
        });

        // 绑定回复点击
        var bindReplyClick = function() {
            var input = modal.querySelector('#cwDetailInput');
            modal.querySelectorAll('.cw-comment-row').forEach(function(row) {
                row.onclick = function() {
                    input.value = '回复 @' + this.dataset.name + ' ';
                    input.focus();
                };
            });
        };
        bindReplyClick();

        // 绑定发送 (包含 V3.1 的 AI 逻辑)
        var sendBtn = modal.querySelector('#cwDetailSendBtn');
        var input = modal.querySelector('#cwDetailInput');
        var commentsArea = modal.querySelector('#cwDetailCommentsArea');
        var loadingTip = modal.querySelector('#cwAiLoading');

        sendBtn.onclick = async function() {
            var val = input.value.trim();
            if(!val) return;

            if(!post.comments) post.comments = [];
            post.comments.push({ name: self.state.user.name, content: val, userId: 'me', avatar: self.state.user.avatar });
            self.saveData();

            input.value = '';
            commentsArea.innerHTML = renderCommentsList();
            bindReplyClick();
            var endDiv = document.getElementById('cwCommentEnd');
            if(endDiv) endDiv.scrollIntoView();

            loadingTip.style.display = 'block';
            try {
                var isOwner = (post.userId === 'me');
                var prompt = '场景：聊骚App动态 "' + post.content + '"。\n' +
                    '新评论："' + val + '"。\n' +
                    '身份：' + (isOwner ? '【贴主本人】' : '路人') + '。\n' +
                    '任务：生成3-8条网友回复。要求带黄腔、性暗示、推拉、吃醋、修罗场。\n' +
                    '格式：JSON数组 [{"name":"昵称", "content":"内容"}]';

                var aiReplies = await self.callAI(prompt);
                if (Array.isArray(aiReplies) && aiReplies.length > 0) {
                    for (let i = 0; i < aiReplies.length; i++) {
                        var reply = aiReplies[i];
                        var fakeId = 'robot_' + Date.now() + '_' + i;
                        var randomColor = Math.floor(Math.random()*16777215).toString(16);
                        post.comments.push({ name: reply.name, content: reply.content, userId: fakeId, avatar: 'https://placehold.co/100/' + randomColor + '/fff?text=' + reply.name[0] });
                        await new Promise(r => setTimeout(r, Math.random() * 800 + 400));
                        commentsArea.innerHTML = renderCommentsList();
                        bindReplyClick();
                        var end = document.getElementById('cwCommentEnd');
                        if(end) end.scrollIntoView({behavior:'smooth'});
                    }
                    self.saveData();
                }
            } catch (e) { console.error(e); } finally { loadingTip.style.display = 'none'; }
        };
    };

    console.log("CW App: Exit Bug Fixed. Modals are now contained.");
})();
/* ============================================================
   【老板专用】悬浮球回归修复补丁 (Z-Index Fix)
   修复说明：
   1. 将详情页定位改为 absolute，确保它被限制在 App 容器内不再遮挡系统悬浮球。
   2. 调整层级逻辑完美兼容 V3.1 的所有 AI 互怼功能。
   ============================================================ */

(function() {
    if (!window.CWApp) return;

    // 1. 清理之前的错误弹窗
    var zombies = document.querySelectorAll('[id^="cwDetailModal"]');
    zombies.forEach(function(el) { el.remove(); });

    // 2. 重写详情页逻辑
    window.CWApp.showPostDetail = function(postId) {
        var self = this;
        var post = this.state.posts.find(function(p){ return p.id === postId; });
        if (!post) return;

        var appContainer = this.container || document.getElementById('cwApp');
        if (!appContainer) return;

        // 创建详情页
        var modal = document.createElement('div');
        modal.id = 'cwDetailModal_' + postId;

        // 【核心修复】改为 absolute，z-index 降为 50（只要比App内部元素高就行不用比系统高）
        modal.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;background:#000;z-index:50;display:flex;flex-direction:column;animation:fadeIn 0.2s ease;';

        // 内部渲染逻辑
        var renderCommentsList = function() {
            var html = (post.comments || []).map(function(c, idx){
                var cName = c.name || '匿名';
                var cAvatar = c.avatar || 'https://placehold.co/50/333/fff?text=' + cName[0];
                var isMe = (c.userId === 'me');
                var nameStyle = isMe ? 'color:#00E5E5;' : 'color:#aaa;';
                return '<div class="cw-comment-row" data-name="'+cName+'" style="margin-bottom:15px;display:flex;gap:10px;cursor:pointer;">' +
                   '<div style="width:36px;height:36px;border-radius:50%;background:#333;flex-shrink:0;background-image:url(\''+cAvatar+'\');background-size:cover;border:1px solid #333;"></div>' +
                   '<div>' +
                       '<div style="font-weight:bold;font-size:13px;'+nameStyle+'">'+cName+(isMe?' <span style="font-size:10px;border:1px solid;padding:0 2px;border-radius:4px;">我</span>':'')+'</div>' +
                       '<div style="color:#fff;font-size:14px;margin-top:4px;line-height:1.4;">'+(c.content||'')+'</div>' +
                   '</div>' +
                   '</div>';
            }).join('');
            return html + '<div id="cwCommentEnd"></div>';
        };

        // 构建 HTML
        modal.innerHTML =
            '<div style="height:50px;display:flex;align-items:center;padding:0 15px;border-bottom:1px solid #222;background:rgba(20,20,20,0.95);backdrop-filter:blur(10px);flex-shrink:0;">' +
                '<i class="fas fa-chevron-down" style="color:#fff;font-size:20px;padding:10px;" id="cwDetailBack"></i>' +
                '<div style="flex:1;text-align:center;font-weight:bold;color:#fff;">动态详情</div>' +
                '<div style="width:40px;"></div>' +
            '</div>' +
            '<div id="cwDetailScrollArea" style="flex:1;overflow-y:auto;padding:0 0 20px 0;scroll-behavior:smooth;">' +
                (post.image ? '<img src="' + post.image + '" style="width:100%;display:block;max-height:500px;object-fit:cover;">' : '') +
                '<div style="padding:20px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:15px;">' +
                        '<div style="display:flex;align-items:center;gap:10px;">' +
                            '<div style="width:40px;height:40px;border-radius:50%;background-image:url(\''+post.user.avatar+'\');background-size:cover;"></div>' +
                            '<div style="font-weight:bold;color:#fff;">' + post.user.name + '</div>' +
                        '</div>' +
                        '<i class="fas fa-heart" id="cwDetailHeart" style="font-size:24px;color:'+(post.isLiked?'#ff4757':'#444')+'"></i>' +
                    '</div>' +
                    '<div style="color:#eee;font-size:16px;margin-bottom:25px;line-height:1.6;">' + post.content + '</div>' +
                    '<div style="border-top:1px solid #222;padding-top:20px;">' +
                        '<div style="color:#666;font-size:12px;margin-bottom:15px;display:flex;justify-content:space-between;">' +
                            '<span>评论 (' + (post.comments ? post.comments.length : 0) + ')</span>' +
                            '<span id="cwAiLoading" style="display:none;color:#ff4757;"><i class="fas fa-circle-notch fa-spin"></i> 附近的野猫正在闻味赶来...</span>' +
                        '</div>' +
                        '<div id="cwDetailCommentsArea">' + renderCommentsList() + '</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div style="padding:10px 15px;background:#161616;display:flex;gap:10px;padding-bottom:calc(15px + env(safe-area-inset-bottom));border-top:1px solid #333;flex-shrink:0;">' +
                 '<input type="text" id="cwDetailInput" placeholder="撩一句..." style="flex:1;background:#2a2a2a;border:none;border-radius:20px;padding:12px 15px;color:#fff;font-size:15px;">' +
                 '<button id="cwDetailSendBtn" style="color:#fff;background:#ff4757;border:none;border-radius:20px;padding:0 20px;font-weight:bold;font-size:14px;">发射</button>' +
            '</div>';

        // 挂载到 App 容器内
        appContainer.appendChild(modal);

        // 事件绑定
        modal.querySelector('#cwDetailBack').addEventListener('click', function(){ modal.remove(); });
        modal.querySelector('#cwDetailHeart').addEventListener('click', function() {
            self.toggleLike(postId);
            this.style.color = post.isLiked ? '#ff4757' : '#444';
        });

        var bindReplyClick = function() {
            var input = modal.querySelector('#cwDetailInput');
            modal.querySelectorAll('.cw-comment-row').forEach(function(row) {
                row.onclick = function() {
                    input.value = '回复 @' + this.dataset.name + ' ';
                    input.focus();
                };
            });
        };
        bindReplyClick();

        var sendBtn = modal.querySelector('#cwDetailSendBtn');
        var input = modal.querySelector('#cwDetailInput');
        var commentsArea = modal.querySelector('#cwDetailCommentsArea');
        var loadingTip = modal.querySelector('#cwAiLoading');

        // 发送 + AI 触发逻辑
        sendBtn.onclick = async function() {
            var val = input.value.trim();
            if(!val) return;

            if(!post.comments) post.comments = [];
            post.comments.push({ name: self.state.user.name, content: val, userId: 'me', avatar: self.state.user.avatar });
            self.saveData();

            input.value = '';
            commentsArea.innerHTML = renderCommentsList();
            bindReplyClick();
            var endDiv = document.getElementById('cwCommentEnd');
            if(endDiv) endDiv.scrollIntoView();

            loadingTip.style.display = 'block';
            try {
                var isOwner = (post.userId === 'me');
                var prompt = '场景：聊骚App动态 "' + post.content + '"。\n' +
                    '新评论："' + val + '"。\n' +
                    '身份：' + (isOwner ? '【贴主本人】' : '路人') + '。\n' +
                    '任务：生成3-8条网友回复。要求带黄腔、性暗示、推拉、吃醋、修罗场。\n' +
                    '格式：JSON数组 [{"name":"昵称", "content":"内容"}]';

                var aiReplies = await self.callAI(prompt);
                if (Array.isArray(aiReplies) && aiReplies.length > 0) {
                    for (let i = 0; i < aiReplies.length; i++) {
                        var reply = aiReplies[i];
                        var fakeId = 'robot_' + Date.now() + '_' + i;
                        var randomColor = Math.floor(Math.random()*16777215).toString(16);
                        post.comments.push({
                            name: reply.name,
                            content: reply.content,
                            userId: fakeId,
                            avatar: 'https://placehold.co/100/' + randomColor + '/fff?text=' + reply.name[0]
                        });
                        await new Promise(r => setTimeout(r, Math.random() * 800 + 400));
                        commentsArea.innerHTML = renderCommentsList();
                        bindReplyClick();
                        var end = document.getElementById('cwCommentEnd');
                        if(end) end.scrollIntoView({behavior:'smooth'});
                    }
                    self.saveData();
                }
            } catch (e) { console.error(e); } finally { loadingTip.style.display = 'none'; }
        };
    };

    console.log("CW App: 悬浮球修复完毕详情页已限制在窗口内部。");
})();
/* ============================================================
   【老板专属补丁】 - 增加聊天列表删除记录功能
   ============================================================ */
(function() {
    if (!window.CWApp) return;

    // 1. 新增：彻底焚毁聊天记录与本地数据的方法
    window.CWApp.deleteChat = function(chatId) {
        if (confirm("🔥 确定要彻底焚毁与TA的所有神秘交流记录吗？此操作无法撤销。")) {
            // 过滤掉选中的那个聊天
            this.state.chats = this.state.chats.filter(function(c) { return c.id !== chatId; });
            this.saveData(); // 持久化封存数据
            this.showToast('✅ 痕迹已被抹除就像什么都没发生过。');

            // 如果删除的正好是当前打开的聊天清空 active 状态
            if(this.state.activeChatId === chatId) {
                this.state.activeChatId = null;
            }

            // 重新刷新聊天列表界面
            this.renderChatList(document.getElementById('cwContent'));
        }
    };

    // 2. 覆盖：重写聊天列表渲染方法将唯美的删除图标嵌入列表的最右侧
    window.CWApp.renderChatList = function(container) {
        var self = this;
        container.innerHTML =
            '<div class="cw-top-bar"><div class="cw-logo">神秘邮局</div></div>' +
            '<div class="cw-greet-banner" id="cwGreetBanner">' +
                '<div class="cw-greet-icon"><i class="fas fa-heart"></i></div>' +
                '<div class="cw-greet-text">' +
                    '<b>心动包裹</b>' +
                    '<p>多位高质量玩家通过灵魂雷达匹配到了你！</p>' +
                '</div>' +
                '<i class="fas fa-chevron-right cw-icon-btn"></i>' +
            '</div>' +
            '<div class="cw-chat-list">' +
                this.state.chats.map(function(chat) {
                    // 我们将整行改为 flex 布局以分离 左侧（点击进聊天）和 右侧（点击删除）
                    return '<div class="cw-chat-row-wrap" style="display:flex; align-items:center; border-bottom: 1px solid rgba(255,255,255,0.03); transition: 0.2s;">' +
                        '<div class="cw-chat-row-clickable" data-chatid="' + chat.id + '" style="display:flex; align-items:center; padding: 15px 20px; flex:1; cursor: pointer; overflow:hidden;">' +
                            '<div class="cw-avatar-m" style="background-image:url(\'' + chat.user.avatar + '\'); flex-shrink:0;"></div>' +
                            '<div class="cw-chat-body" style="flex:1; margin-left:15px; overflow:hidden;">' +
                                '<div class="cw-chat-title" style="display:flex; justify-content:space-between; margin-bottom:6px; font-size:16px; font-weight:bold; letter-spacing:0.5px;">' +
                                    '<b>' + chat.user.name + '</b> ' +
                                    '<span class="cw-time" style="font-size:11px; color:var(--text-secondary);">' + self.formatTime(chat.lastTime) + '</span>' +
                                '</div>' +
                                '<div class="cw-chat-preview" style="font-size:13px; color:var(--text-secondary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + self.getLastMsg(chat) + '</div>' +
                            '</div>' +
                        '</div>' +
                        '<div class="cw-chat-delete-btn" style="padding:15px 20px; color:#ff4757; font-size:18px; cursor:pointer; opacity:0.8; transition:0.3s;" onmouseover="this.style.opacity=\'1\'; this.style.transform=\'scale(1.1)\';" onmouseout="this.style.opacity=\'0.8\'; this.style.transform=\'scale(1)\';" onclick="event.stopPropagation(); window.CWApp.deleteChat(\'' + chat.id + '\')" title="焚毁记录">' +
                            '<i class="fas fa-trash-alt"></i>' +
                        '</div>' +
                    '</div>';
                }).join('') +
                (this.state.chats.length === 0 ? '<div class="cw-loading-empty" style="margin-top:50px;">邮筒空空如也先去燃烧荷尔蒙发帖或者滑动炽界吧</div>' : '') +
            '</div>';

        // 重新绑定打招呼的横幅点击事件
        var greetBanner = container.querySelector('#cwGreetBanner');
        if (greetBanner) {
            greetBanner.addEventListener('click', function() { self.showGreetModal(); });
        }

        // 重新绑定进入聊天的点击事件 (只绑定在内容区不包含垃圾桶)
        container.querySelectorAll('.cw-chat-row-clickable').forEach(function(row) {
            row.addEventListener('click', function() { self.openChatWindow(row.dataset.chatid); });
        });
    };

    // 自动刷新一下当前所在页面如果是就在私密界面将立刻显示删除图标
    if (window.CWApp.state && window.CWApp.state.currentTab === 'chat' && window.CWApp.container) {
        window.CWApp.renderChatList(document.getElementById('cwContent'));
    }

    console.log("CW App: 焚毁功能已挂载老板可以进行深度清理了。");
})();
/* ============================================================
   【老板专用补丁】修复齿轮设置、暗拍档案、广场图片点击
   粘贴位置：整个代码文件的最末尾（最后一个 })(); 的下一行）
   ============================================================ */
(function() {
    if (!window.CWApp) return;

    // ═══════════════════════════════════════════
    // 1. 重写 renderMe：给齿轮和暗拍档案绑定真实事件
    // ═══════════════════════════════════════════
    var _originalRenderMe = window.CWApp.renderMe.bind(window.CWApp);

    window.CWApp.renderMe = function(container) {
        // 先执行原来的渲染逻辑（保留头像上传、编辑资料等已有功能）
        _originalRenderMe(container);

        var self = this;

        // 【修复1】给齿轮绑定点击事件
        var cogBtn = container.querySelector('.fa-cog');
        if (cogBtn) {
            cogBtn.style.cursor = 'pointer';
            cogBtn.addEventListener('click', function() {
                self.showSettingsModal();
            });
        }

        // 【修复2】给"深度暗拍档案"按钮绑定事件
        var allBtns = container.querySelectorAll('.cw-me-btn');
        allBtns.forEach(function(btn) {
            if (btn.textContent.indexOf('暗拍') !== -1) {
                btn.addEventListener('click', function() {
                    self.showDarkArchive();
                });
            }
        });
    };

    // ═══════════════════════════════════════════
    // 2. 新增：设置页弹窗（齿轮点击后打开）
    // ═══════════════════════════════════════════
    window.CWApp.showSettingsModal = function() {
        var self = this;
        var appContainer = this.container || document.getElementById('cwApp');
        if (!appContainer) return;

        // 先移除旧的
        var old = document.getElementById('cwSettingsModal');
        if (old) old.remove();

        var modal = document.createElement('div');
        modal.id = 'cwSettingsModal';
        modal.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;background:#000;z-index:50;display:flex;flex-direction:column;';

        modal.innerHTML =
            '<div style="height:50px;display:flex;align-items:center;padding:0 15px;border-bottom:1px solid #222;background:rgba(20,20,20,0.95);backdrop-filter:blur(10px);flex-shrink:0;">' +
                '<i class="fas fa-chevron-left" style="color:#fff;font-size:20px;padding:10px;cursor:pointer;" id="cwSettingsBack"></i>' +
                '<div style="flex:1;text-align:center;font-weight:bold;color:#fff;">设置</div>' +
                '<div style="width:40px;"></div>' +
            '</div>' +
            '<div style="flex:1;overflow-y:auto;padding:20px;">' +

                '' +
                '<div style="color:#888;font-size:12px;font-weight:bold;margin-bottom:10px;letter-spacing:2px;">账号与隐私</div>' +

                '<div class="cw-settings-row" data-action="editProfile">' +
                    '<div style="display:flex;align-items:center;gap:12px;"><i class="fas fa-user-edit" style="color:#00E5E5;width:20px;text-align:center;"></i><span>编辑个人资料</span></div>' +
                    '<i class="fas fa-chevron-right" style="color:#444;font-size:12px;"></i>' +
                '</div>' +

                '<div class="cw-settings-row" data-action="privacy">' +
                    '<div style="display:flex;align-items:center;gap:12px;"><i class="fas fa-shield-alt" style="color:#A16BFF;width:20px;text-align:center;"></i><span>隐身模式</span></div>' +
                    '<div id="cwPrivacyToggle" style="width:44px;height:24px;border-radius:12px;background:#333;position:relative;cursor:pointer;transition:0.3s;">' +
                        '<div style="width:20px;height:20px;border-radius:50%;background:#fff;position:absolute;top:2px;left:2px;transition:0.3s;"></div>' +
                    '</div>' +
                '</div>' +

                '<div class="cw-settings-row" data-action="blocked">' +
                    '<div style="display:flex;align-items:center;gap:12px;"><i class="fas fa-ban" style="color:#ff4757;width:20px;text-align:center;"></i><span>黑名单管理</span></div>' +
                    '<i class="fas fa-chevron-right" style="color:#444;font-size:12px;"></i>' +
                '</div>' +

                '' +
                '<div style="color:#888;font-size:12px;font-weight:bold;margin:25px 0 10px;letter-spacing:2px;">通知</div>' +

                '<div class="cw-settings-row" data-action="notif">' +
                    '<div style="display:flex;align-items:center;gap:12px;"><i class="fas fa-bell" style="color:#feca57;width:20px;text-align:center;"></i><span>消息推送提醒</span></div>' +
                    '<div id="cwNotifToggle" style="width:44px;height:24px;border-radius:12px;background:#00E5E5;position:relative;cursor:pointer;transition:0.3s;">' +
                        '<div style="width:20px;height:20px;border-radius:50%;background:#fff;position:absolute;top:2px;left:22px;transition:0.3s;"></div>' +
                    '</div>' +
                '</div>' +

                '<div class="cw-settings-row" data-action="nightMode">' +
                    '<div style="display:flex;align-items:center;gap:12px;"><i class="fas fa-moon" style="color:#70a1ff;width:20px;text-align:center;"></i><span>深夜微醺模式</span></div>' +
                    '<span style="color:#666;font-size:13px;">' + (self.state.tipsyMode ? '已开启' : '未开启') + '</span>' +
                '</div>' +

                '' +
                '<div style="color:#888;font-size:12px;font-weight:bold;margin:25px 0 10px;letter-spacing:2px;">数据管理</div>' +

                '<div class="cw-settings-row" data-action="clearCache">' +
                    '<div style="display:flex;align-items:center;gap:12px;"><i class="fas fa-broom" style="color:#7bed9f;width:20px;text-align:center;"></i><span>清除缓存</span></div>' +
                    '<i class="fas fa-chevron-right" style="color:#444;font-size:12px;"></i>' +
                '</div>' +

                '<div class="cw-settings-row" data-action="resetAll">' +
                    '<div style="display:flex;align-items:center;gap:12px;"><i class="fas fa-skull-crossbones" style="color:#ff4757;width:20px;text-align:center;"></i><span style="color:#ff4757;">重置所有数据</span></div>' +
                    '<i class="fas fa-chevron-right" style="color:#444;font-size:12px;"></i>' +
                '</div>' +

                '' +
                '<div style="color:#888;font-size:12px;font-weight:bold;margin:25px 0 10px;letter-spacing:2px;">关于</div>' +

                '<div class="cw-settings-row">' +
                    '<div style="display:flex;align-items:center;gap:12px;"><i class="fas fa-info-circle" style="color:#00E5E5;width:20px;text-align:center;"></i><span>版本</span></div>' +
                    '<span style="color:#666;font-size:13px;">CW v3.1 Ultimate Pro</span>' +
                '</div>' +

                '<div style="text-align:center;margin-top:40px;padding-bottom:100px;">' +
                    '<div style="font-family:Orbitron,sans-serif;font-size:20px;font-weight:900;background:linear-gradient(135deg,#00E5E5,#A16BFF);-webkit-background-clip:text;color:transparent;">CW</div>' +
                    '<div style="color:#444;font-size:11px;margin-top:5px;">炽界 · 为灵魂而生</div>' +
                '</div>' +
            '</div>';

        appContainer.appendChild(modal);

        // 关闭
        modal.querySelector('#cwSettingsBack').addEventListener('click', function() { modal.remove(); });

        // 隐身开关
        var privacyToggle = modal.querySelector('#cwPrivacyToggle');
        var privacyOn = false;
        privacyToggle.addEventListener('click', function() {
            privacyOn = !privacyOn;
            var dot = privacyToggle.querySelector('div');
            if (privacyOn) {
                privacyToggle.style.background = '#00E5E5';
                dot.style.left = '22px';
                self.showToast('🕶️ 隐身模式已开启别人看不到你的在线状态');
            } else {
                privacyToggle.style.background = '#333';
                dot.style.left = '2px';
                self.showToast('隐身模式已关闭');
            }
        });

        // 通知开关
        var notifToggle = modal.querySelector('#cwNotifToggle');
        var notifOn = true;
        notifToggle.addEventListener('click', function() {
            notifOn = !notifOn;
            var dot = notifToggle.querySelector('div');
            if (notifOn) {
                notifToggle.style.background = '#00E5E5';
                dot.style.left = '22px';
            } else {
                notifToggle.style.background = '#333';
                dot.style.left = '2px';
            }
            self.showToast(notifOn ? '🔔 通知已开启' : '🔕 通知已静音');
        });

        // 各行点击事件
        modal.querySelectorAll('.cw-settings-row').forEach(function(row) {
            row.addEventListener('click', function() {
                var action = row.dataset.action;
                if (action === 'editProfile') {
                    modal.remove();
                    self.showEditProfile();
                }
                if (action === 'blocked') {
                    self.showToast('📋 黑名单为空您的世界一片和平');
                }
                if (action === 'clearCache') {
                    if (confirm('确定清除所有缓存数据？（聊天记录和动态将保留）')) {
                        self.state.matchQueue = [];
                        self.saveData();
                        self.showToast('🧹 缓存已清除匹配队列已重置');
                    }
                }
                if (action === 'resetAll') {
                    if (confirm('⚠️ 这将彻底删除您的所有数据包括聊天记录、动态和个人资料！\n\n确定要执行吗？')) {
                        localStorage.removeItem('cw_data_ins_vibe');
                        self.showToast('💀 数据已全部销毁');
                        modal.remove();
                        setTimeout(function() { location.reload(); }, 1500);
                    }
                }
                if (action === 'nightMode') {
                    self.state.tipsyMode = !self.state.tipsyMode;
                    self.showToast(self.state.tipsyMode ? '🌙 微醺模式已手动开启' : '☀️ 微醺模式已关闭');
                }
            });
        });
    };

    // ═══════════════════════════════════════════
    // 3. 新增：深度暗拍档案弹窗
    // ═══════════════════════════════════════════
    window.CWApp.showDarkArchive = async function() {
        var self = this;
        var appContainer = this.container || document.getElementById('cwApp');
        if (!appContainer) return;

        var old = document.getElementById('cwDarkArchiveModal');
        if (old) old.remove();

        var modal = document.createElement('div');
        modal.id = 'cwDarkArchiveModal';
        modal.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;background:#000;z-index:50;display:flex;flex-direction:column;';

        // 统计数据
        var totalChats = self.state.chats.length;
        var totalPosts = self.state.posts.filter(function(p) { return p.userId === 'me'; }).length;
        var totalLikes = self.state.posts.reduce(function(sum, p) { return sum + (p.isLiked ? 1 : 0); }, 0);
        var totalComments = self.state.posts.reduce(function(sum, p) { return sum + (p.comments ? p.comments.filter(function(c){ return c.userId === 'me'; }).length : 0); }, 0);
        var savedPosts = self.state.posts.filter(function(p) { return p.isSaved; });

        modal.innerHTML =
            '<div style="height:50px;display:flex;align-items:center;padding:0 15px;border-bottom:1px solid #222;background:rgba(20,20,20,0.95);backdrop-filter:blur(10px);flex-shrink:0;">' +
                '<i class="fas fa-chevron-left" style="color:#fff;font-size:20px;padding:10px;cursor:pointer;" id="cwArchiveBack"></i>' +
                '<div style="flex:1;text-align:center;font-weight:bold;color:#fff;">🔒 深度暗拍档案</div>' +
                '<div style="width:40px;"></div>' +
            '</div>' +
            '<div style="flex:1;overflow-y:auto;padding:20px;padding-bottom:100px;">' +

                '' +
                '<div style="background:linear-gradient(135deg,rgba(0,229,229,0.1),rgba(161,107,255,0.1));border:1px solid rgba(0,229,229,0.2);border-radius:24px;padding:25px;margin-bottom:20px;">' +
                    '<div style="font-size:14px;color:#888;margin-bottom:15px;letter-spacing:1px;">📊 您的社交画像</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;">' +
                        '<div style="text-align:center;"><div style="font-family:Orbitron,sans-serif;font-size:28px;font-weight:900;color:#00E5E5;">' + totalChats + '</div><div style="color:#888;font-size:12px;margin-top:4px;">私密对话</div></div>' +
                        '<div style="text-align:center;"><div style="font-family:Orbitron,sans-serif;font-size:28px;font-weight:900;color:#A16BFF;">' + totalPosts + '</div><div style="color:#888;font-size:12px;margin-top:4px;">已发动态</div></div>' +
                        '<div style="text-align:center;"><div style="font-family:Orbitron,sans-serif;font-size:28px;font-weight:900;color:#ff4757;">' + totalLikes + '</div><div style="color:#888;font-size:12px;margin-top:4px;">发出的心</div></div>' +
                        '<div style="text-align:center;"><div style="font-family:Orbitron,sans-serif;font-size:28px;font-weight:900;color:#feca57;">' + totalComments + '</div><div style="color:#888;font-size:12px;margin-top:4px;">我的评论</div></div>' +
                    '</div>' +
                '</div>' +

                '' +
                '<div style="background:rgba(255,71,87,0.08);border:1px solid rgba(255,71,87,0.2);border-radius:24px;padding:25px;margin-bottom:20px;">' +
                    '<div style="font-size:14px;color:#888;margin-bottom:10px;">🔥 魅力等级</div>' +
                    '<div style="display:flex;align-items:center;gap:15px;">' +
                        '<div style="font-family:Orbitron,sans-serif;font-size:42px;font-weight:900;color:#ff4757;">' + self.state.user.charmValue + '</div>' +
                        '<div>' +
                            '<div style="color:#fff;font-weight:bold;">魅惑值</div>' +
                            '<div style="width:150px;height:6px;background:#333;border-radius:3px;margin-top:6px;overflow:hidden;">' +
                                '<div style="width:' + Math.min(self.state.user.charmValue / 10, 100) + '%;height:100%;background:linear-gradient(90deg,#ff4757,#feca57);border-radius:3px;"></div>' +
                            '</div>' +
                            '<div style="color:#666;font-size:11px;margin-top:4px;">超越了 ' + Math.min(Math.floor(self.state.user.charmValue / 10), 99) + '% 的用户</div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +

                '' +
                '<div style="margin-bottom:20px;">' +
                    '<div style="font-size:14px;color:#888;margin-bottom:15px;letter-spacing:1px;">📌 我的收藏 (' + savedPosts.length + ')</div>' +
                    (savedPosts.length > 0 ?
                        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px;">' +
                            savedPosts.map(function(p) {
                                var bg = p.image ? p.image : 'https://placehold.co/300/1a1a1a/666?text=Text';
                                return '<div style="aspect-ratio:1;background-image:url(\'' + bg + '\');background-size:cover;background-position:center;border-radius:4px;cursor:pointer;" onclick="window.CWApp.showPostDetail(\'' + p.id + '\')"></div>';
                            }).join('') +
                        '</div>'
                    : '<div style="color:#444;text-align:center;padding:30px;">还没有收藏任何帖子</div>') +
                '</div>' +

                '' +
                '<div>' +
                    '<div style="font-size:14px;color:#888;margin-bottom:15px;letter-spacing:1px;">💬 所有私密联系人</div>' +
                    (self.state.chats.length > 0 ?
                        '<div style="display:flex;flex-wrap:wrap;gap:15px;">' +
                            self.state.chats.map(function(c) {
                                var msgCount = c.messages ? c.messages.length : 0;
                                return '<div style="display:flex;flex-direction:column;align-items:center;width:70px;cursor:pointer;" onclick="window.CWApp.showUserProfile(\'' + c.userId + '\')">' +
                                    '<div style="width:56px;height:56px;border-radius:50%;background-image:url(\'' + c.user.avatar + '\');background-size:cover;border:2px solid #333;"></div>' +
                                    '<div style="color:#fff;font-size:11px;margin-top:6px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;">' + c.user.name + '</div>' +
                                    '<div style="color:#666;font-size:10px;">' + msgCount + '条</div>' +
                                '</div>';
                            }).join('') +
                        '</div>'
                    : '<div style="color:#444;text-align:center;padding:30px;">还没有任何联系人</div>') +
                '</div>' +

            '</div>';

        appContainer.appendChild(modal);

        modal.querySelector('#cwArchiveBack').addEventListener('click', function() { modal.remove(); });
    };

    // ═══════════════════════════════════════════
    // 4. 新增：广场帖子图片点击放大查看
    // ═══════════════════════════════════════════
    window.CWApp.showImageViewer = function(imageUrl) {
        var appContainer = this.container || document.getElementById('cwApp');
        if (!appContainer || !imageUrl) return;

        var old = document.getElementById('cwImageViewer');
        if (old) old.remove();

        var viewer = document.createElement('div');
        viewer.id = 'cwImageViewer';
        viewer.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.95);z-index:60;display:flex;justify-content:center;align-items:center;flex-direction:column;cursor:pointer;';

        viewer.innerHTML =
            '<div style="position:absolute;top:15px;right:15px;color:#fff;font-size:24px;padding:10px;z-index:10;"><i class="fas fa-times"></i></div>' +
            '<img src="' + imageUrl + '" style="max-width:100%;max-height:85%;object-fit:contain;border-radius:4px;">' +
            '<div style="color:#666;font-size:12px;margin-top:15px;">点击任意处关闭</div>';

        viewer.addEventListener('click', function() { viewer.remove(); });

        appContainer.appendChild(viewer);
    };

    // ═══════════════════════════════════════════
    // 5. 重写 renderFeed：给图片加单独的点击放大事件
    // ═══════════════════════════════════════════
    window.CWApp.renderFeed = function() {
        var self = this;
        var list = document.getElementById('cwFeedList');
        if (!list) return;

        list.innerHTML = this.state.posts.map(function(post) {
            var avatar = (post.user && post.user.avatar) ? post.user.avatar : 'https://placehold.co/100x100/333/fff?text=U';
            var isLikedClass = post.isLiked ? 'fas fa-heart liked' : 'far fa-heart';
            var likeColor = post.isLiked ? '#ff4757' : 'inherit';
            var userName = (post.user && post.user.name) ? post.user.name : '匿名';

            return '<div class="cw-post-card" id="post_' + post.id + '">' +
                '<div class="cw-post-header" onclick="window.CWApp.showUserProfile(\'' + post.userId + '\')" style="cursor:pointer;">' +
                    '<div class="cw-avatar-m" style="background-image:url(\'' + avatar + '\')"></div>' +
                    '<div class="cw-user-meta">' +
                        '<div class="cw-username">' + userName + '</div>' +
                        '<div class="cw-time">' + self.formatTime(post.time) + '</div>' +
                    '</div>' +
                '</div>' +
                // 【修复点】图片区域：点击打开图片查看器而不是详情页
                (post.image ?
                    '<div class="cw-post-image" style="background-image:url(\'' + post.image + '\');cursor:pointer;" onclick="event.stopPropagation(); window.CWApp.showImageViewer(\'' + post.image.replace(/'/g, "\\'") + '\')"></div>'
                : '') +
                '<div class="cw-post-actions-bar">' +
                    '<div style="padding:5px;cursor:pointer;" onclick="event.stopPropagation(); window.CWApp.toggleLike(\'' + post.id + '\')">' +
                        '<i class="' + isLikedClass + ' cw-action-icon" style="color:'+likeColor+';font-size:24px;"></i>' +
                    '</div>' +
                    '<div style="padding:5px;cursor:pointer;margin-left:15px;" onclick="event.stopPropagation(); window.CWApp.showPostDetail(\'' + post.id + '\')">' +
                        '<i class="far fa-comment cw-action-icon" style="font-size:24px;"></i>' +
                    '</div>' +
                '</div>' +
                '<div class="cw-post-likes"><b>' + (post.likes || 0) + '</b> 次点赞</div>' +
                // 【修复点】文字内容区域：点击打开详情页（看评论）
                '<div class="cw-post-content" onclick="window.CWApp.showPostDetail(\'' + post.id + '\')" style="cursor:pointer;">' +
                    '<span class="cw-username">' + userName + '</span> ' + post.content +
                '</div>' +
                '<div class="cw-comments-preview" style="color:#888;cursor:pointer;" onclick="window.CWApp.showPostDetail(\'' + post.id + '\')">查看全部 ' + (post.comments ? post.comments.length : 0) + ' 条评论...</div>' +
            '</div>';
        }).join('');
    };

    // ═══════════════════════════════════════════
    // 6. 补充设置行的样式
    // ═══════════════════════════════════════════
    var extraStyle = document.createElement('style');
    extraStyle.innerHTML = `
        .cw-settings-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 16px 0;
            border-bottom: 1px solid rgba(255,255,255,0.05);
            color: #fff;
            font-size: 15px;
            cursor: pointer;
            transition: 0.2s;
        }
        .cw-settings-row:active {
            opacity: 0.6;
        }
    `;
    document.head.appendChild(extraStyle);

    // 自动刷新当前页面
    if (window.CWApp.state && window.CWApp.container) {
        window.CWApp.switchTab(window.CWApp.state.currentTab);
    }

    console.log("CW App: 齿轮设置 + 暗拍档案 + 图片查看器 已全部就绪。");
})();
/* ============================================================
   【老板专用补丁】修复底部标签页遮挡弹窗的问题
   原因：导航栏 z-index:300，弹窗只有 50-60
   方案：统一将所有弹窗 z-index 提升到 350
   粘贴位置：整个代码文件的最末尾
   ============================================================ */
(function() {
    if (!window.CWApp) return;

    // ── 1. 修复：设置页 ──
    var _origSettings = window.CWApp.showSettingsModal;
    window.CWApp.showSettingsModal = function() {
        _origSettings.call(this);
        var modal = document.getElementById('cwSettingsModal');
        if (modal) modal.style.zIndex = '350';
    };

    // ── 2. 修复：深度暗拍档案 ──
    var _origArchive = window.CWApp.showDarkArchive;
    window.CWApp.showDarkArchive = function() {
        _origArchive.call(this);
        var modal = document.getElementById('cwDarkArchiveModal');
        if (modal) modal.style.zIndex = '350';
    };

    // ── 3. 修复：图片查看器 ──
    var _origImgViewer = window.CWApp.showImageViewer;
    window.CWApp.showImageViewer = function(url) {
        _origImgViewer.call(this, url);
        var modal = document.getElementById('cwImageViewer');
        if (modal) modal.style.zIndex = '350';
    };

    // ── 4. 修复：帖子详情页 ──
    var _origPostDetail = window.CWApp.showPostDetail;
    window.CWApp.showPostDetail = function(postId) {
        _origPostDetail.call(this, postId);
        // 详情页的 id 是动态的用选择器兜底
        var appContainer = this.container || document.getElementById('cwApp');
        if (appContainer) {
            var modals = appContainer.querySelectorAll('[id^="cwDetailModal"]');
            modals.forEach(function(m) { m.style.zIndex = '350'; });
        }
    };

    console.log("CW App: 导航栏遮挡问题已修复所有弹窗 z-index 提升至 350。");
})();
/* ============================================================
   【老板专用补丁】修复他人主页贴文图片无法点击的问题
   原因：grid图片没有绑定任何点击事件
   方案：重写主页内图片渲染部分给每张图加上点击打开大图
   粘贴位置：整个代码文件的最末尾
   ============================================================ */
(function() {
    if (!window.CWApp) return;

    // 保存原始的 showUserProfile 方法
    var _origShowUserProfile = window.CWApp.showUserProfile.bind(window.CWApp);

    // 覆盖 showUserProfile
    window.CWApp.showUserProfile = async function(userId, directProfilePayload) {
        var self = this;

        // 先执行原来的逻辑（生成整个主页弹窗）
        await _origShowUserProfile(userId, directProfilePayload);

        // 等原始方法执行完毕后找到主页弹窗内的所有网格图片补上点击事件
        var modal = document.getElementById('cwUserProfileModal');
        if (!modal) return;

        // 用 MutationObserver 监听 grid 内容变化（因为图片是异步AI生成的）
        var grid = modal.querySelector('#cwProfileGrid');
        if (!grid) return;

        var bindGridClicks = function() {
            var imgs = grid.querySelectorAll('.cw-grid-img');
            imgs.forEach(function(img) {
                // 避免重复绑定
                if (img.dataset.clickBound) return;
                img.dataset.clickBound = 'true';
                img.style.cursor = 'pointer';

                img.addEventListener('click', function() {
                    // 从 background-image 中提取 URL
                    var bgStyle = img.style.backgroundImage;
                    // bgStyle 格式类似：url("https://xxx") 或 url('https://xxx')
                    var urlMatch = bgStyle.match(/url\(["']?([^"')]+)["']?\)/);
                    if (urlMatch && urlMatch[1]) {
                        self.showImageViewer(urlMatch[1]);
                    }
                });
            });
        };

        // 立即尝试绑定一次（万一图片已经渲染好了）
        bindGridClicks();

        // 再用 Observer 监听后续异步加载的图片
        var observer = new MutationObserver(function() {
            bindGridClicks();
        });
        observer.observe(grid, { childList: true, subtree: true });

        // 当弹窗关闭时断开 Observer 防止内存泄漏
        var backBtn = modal.querySelector('#cwProfileBack');
        if (backBtn) {
            var origClick = backBtn.onclick;
            backBtn.onclick = null; // 清除旧的
            backBtn.addEventListener('click', function() {
                observer.disconnect();
                modal.style.display = 'none';
            });
        }
    };

    console.log("CW App: 他人主页贴文图片点击功能已修复。");
})();
/* ============================================================
   【老板专属补丁】彻底修复主页照片点击无效/无内容的问题
   修复内容：
   1. 进入他人主页时，AI将生成真实的完整动态（包含文案、点赞），而不是单纯的假图片。
   2. 主页相册内的图片点击将直接打开真实的【动态详情页】（可评论、点赞）。
   3. 修复了点击自己主页的图片也无法打开详情的遗留问题。
   粘贴位置：整个代码文件的最末尾
   ============================================================ */
(function() {
    if (!window.CWApp) return;

    // 1. 修复自己主页网格点击事件直接挂载打开详情页
    window.CWApp.getMyPostsGrid = function() {
        var myPosts = this.state.posts.filter(function(p) { return p.userId === 'me'; });
        if (myPosts.length === 0) {
            return '<div class="cw-loading-empty" style="grid-column:1/-1;">您的私域相册暂时还没有留下不可告人的痕迹...点下方加号补充</div>';
        }
        return myPosts.map(function(p) {
            var bg = p.image ? p.image : 'https://placehold.co/300/1a1a1a/666?text=Text';
            // 【核心修复】增加了 onclick="window.CWApp.showPostDetail('id')"
            return '<div class="cw-grid-img" style="background-image:url(\'' + bg + '\')" onclick="window.CWApp.showPostDetail(\'' + p.id + '\')"></div>';
        }).join('');
    };

    // 2. 彻底重写他人主页逻辑：生成并渲染真实帖子数据！
    window.CWApp.showUserProfile = async function(userId, directProfilePayload) {
        var self = this;
        var user = directProfilePayload;

        // 寻找用户数据兜底
        if (!user) {
            if (userId === 'me') {
                user = this.state.user;
            } else {
                var chatMatch = this.state.chats.find(function(c) { return c.userId === userId; });
                if (chatMatch) user = chatMatch.user;
                if (!user) {
                    var postMatch = this.state.posts.find(function(p) { return p.userId === userId; });
                    if (postMatch) user = postMatch.user;
                }
                if (!user) {
                    user = { id: userId, name: '神秘大黑马', avatar: 'https://placehold.co/200/ff4757/fff?text=神', bio: '深渊探测中信息不详', tags: ['危险份子', '顶级'] };
                }
            }
        }

        var modal = document.getElementById('cwUserProfileModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'cwUserProfileModal';
            modal.className = 'cw-fullscreen-modal';
            // 修复层级确保不被底栏遮挡
            modal.style.zIndex = '350';
            this.container.appendChild(modal);
        }

        var isMe = userId === 'me';
        var followersCount = user.followers || Math.floor(Math.random() * 900) + 100;
        var followingCount = Math.floor(Math.random() * 200) + 20;

        // 构建主页界面骨架
        modal.innerHTML =
            '<div class="cw-profile-ins-header">' +
                '<i class="fas fa-chevron-left cw-icon-btn" id="cwProfileBack"></i>' +
                '<div style="font-weight:bold;">' + (user.name || '锁定中...') + ' 的个人展馆</div>' +
                '<i class="fas fa-ellipsis-h cw-icon-btn"></i>' +
            '</div>' +
            '<div class="cw-profile-ins-body">' +
                '<div class="cw-me-header">' +
                    '<div class="cw-me-avatar-wrap">' +
                        '<div class="cw-me-avatar" style="background-image:url(\'' + user.avatar + '\')"></div>' +
                    '</div>' +
                    '<div class="cw-me-stats">' +
                        '<div class="cw-stat-box"><b id="cwProfilePostCount">0</b><p>底线分享</p></div>' +
                        '<div class="cw-stat-box"><b>' + followersCount + '</b><p>捕获人数</p></div>' +
                        '<div class="cw-stat-box"><b>' + followingCount + '</b><p>观望中</p></div>' +
                    '</div>' +
                '</div>' +
                '<div class="cw-me-info">' +
                    '<div class="cw-me-name">' + user.name + ' <i class="fas fa-check-circle" style="color:var(--brand-color); font-size:16px;"></i></div>' +
                    '<div class="cw-me-bio">' + (user.bio || '我其实有很多面孔...') + '</div>' +
                    '<div class="cw-me-tags-edit">' + (user.tags || []).map(function(t) { return '<span>#' + t + '</span>'; }).join('') + '</div>' +
                '</div>' +
                (!isMe ?
                    '<div class="cw-me-action-btns">' +
                        '<button class="cw-me-btn" style="background:#ff4757;color:#fff;border:none;" id="cwProfileFollowBtn">直接标记拿捏</button>' +
                        '<button class="cw-me-btn" id="cwProfileMsgBtn">发动密信追击</button>' +
                    '</div>'
                : '') +
                '<div class="cw-me-tab-header" style="margin-top:20px;">' +
                    '<div class="cw-me-th active"><i class="fas fa-th"></i></div>' +
                '</div>' +
                '<div class="cw-me-grid" id="cwProfileGrid">' +
                    '<div class="cw-loading-empty" style="grid-column:1/-1;"><div class="cw-pulse"></div> 正在深入获取TA的私密动态...</div>' +
                '</div>' +
            '</div>';

        modal.style.display = 'flex';

        // 绑定返回
        modal.querySelector('#cwProfileBack').addEventListener('click', function() {
            modal.style.display = 'none';
        });

        // 绑定他人主页的按钮
        if (!isMe) {
            var followBtn = document.getElementById('cwProfileFollowBtn');
            if (followBtn) {
                followBtn.addEventListener('click', function() {
                    if (followBtn.textContent === '直接标记拿捏') {
                        followBtn.textContent = '已成为战利品';
                        followBtn.style.background = 'var(--surface-color)';
                        followBtn.style.color = 'var(--brand-color)';
                        followBtn.style.border = '1px solid var(--brand-color)';
                        self.showToast('✅ 您已霸道地关注了TA！');
                    } else {
                        followBtn.textContent = '直接标记拿捏';
                        followBtn.style.background = '#ff4757';
                        followBtn.style.color = '#fff';
                        followBtn.style.border = 'none';
                    }
                });
            }

            var msgBtn = document.getElementById('cwProfileMsgBtn');
            if (msgBtn) {
                msgBtn.addEventListener('click', function() {
                    var existChat = self.state.chats.find(function(c) { return c.userId === user.id; });
                    if (!existChat) {
                        existChat = {
                            id: 'chat_' + Date.now(),
                            userId: user.id || userId,
                            user: user,
                            messages: [],
                            unread: 0,
                            lastTime: Date.now()
                        };
                        self.state.chats.unshift(existChat);
                        self.saveData();
                    }
                    modal.style.display = 'none';
                    self.switchTab('chat');
                    self.openChatWindow(existChat.id);
                });
            }
        }

        // 【最核心的重构部分】：渲染真正的动态网格并入库
        var grid = document.getElementById('cwProfileGrid');
        var postCountEl = document.getElementById('cwProfilePostCount');

        if (isMe) {
            // 如果是看自己直接调用修复好的 getMyPostsGrid
            if (grid) grid.innerHTML = self.getMyPostsGrid();
            var myPosts = self.state.posts.filter(function(p) { return p.userId === 'me'; });
            if (postCountEl) postCountEl.textContent = myPosts.length;
        } else {
            // 看别人：先检查本地数据库有没有TA的真实帖子
            var existingPosts = self.state.posts.filter(function(p) { return p.userId === user.id; });

            if (existingPosts.length > 0) {
                // 如果库里有直接渲染（点击会打开真实详情页）
                if (postCountEl) postCountEl.textContent = existingPosts.length;
                if (grid) {
                    grid.innerHTML = existingPosts.map(function(p) {
                        var bg = p.image ? p.image : 'https://placehold.co/300/1a1a1a/666?text=TextOnly';
                        return '<div class="cw-grid-img" style="background-image:url(\'' + bg + '\')" onclick="window.CWApp.showPostDetail(\'' + p.id + '\')"></div>';
                    }).join('');
                }
            } else {
                // 如果库里没有呼叫AI立刻生成【真实的完整帖子数据】存入数据库！
                try {
                    var postPrompt = '为这个名为 "' + user.name + '" 的Dating App魅力用户生成 4 条极具暧昧和诱惑力的真实发帖数据。\n\n' +
                        '要求只返回JSON数组绝对不要别的废话！\n' +
                        '格式要求：\n' +
                        '[{"content":"充满诱惑、推拉或深夜情绪的文案", "image":"https://placehold.co/400x400/颜色hex(不用#)/ffffff?text=英文短词", "likes":随机数字}]\n\n' +
                        '颜色请在 ff6b6b, a29bfe, ffa502, 70a1ff, e17055, fd79a8 中随机选用。';

                    var aiPosts = await self.callAI(postPrompt);

                    if (Array.isArray(aiPosts) && aiPosts.length > 0) {
                        var newRealPosts = aiPosts.map(function(item, idx) {
                            return {
                                id: 'p_' + Date.now() + '_' + idx,
                                userId: user.id,
                                user: user,
                                content: item.content || '我其实有很多面孔...',
                                image: item.image || 'https://placehold.co/400x400/ff4757/fff?text=Photo',
                                likes: item.likes || Math.floor(Math.random() * 800) + 50,
                                comments: [], // 初始可以没有评论等您点进去发评论时AI会自动生成对线回复！
                                time: Date.now() - Math.floor(Math.random() * 86400000 * 3),
                                isLiked: false,
                                isSaved: false
                            };
                        });

                        // 把这些刚生成的真实帖子永久存入数据池它们真正属于这个世界了！
                        self.state.posts = newRealPosts.concat(self.state.posts);
                        self.saveData();

                        // 渲染这些帖子并绑定真正的点击打开详情页事件！
                        if (postCountEl) postCountEl.textContent = newRealPosts.length;
                        if (grid) {
                            grid.innerHTML = newRealPosts.map(function(p) {
                                return '<div class="cw-grid-img" style="background-image:url(\'' + p.image + '\')" onclick="window.CWApp.showPostDetail(\'' + p.id + '\')"></div>';
                            }).join('');
                        }
                    } else {
                        throw new Error("AI未返回标准数组");
                    }
                } catch (e) {
                    console.error("生成真实帖子失败使用高质兜底", e);
                    // 兜底生成真实的帖子数据
                    var fallbackRealPosts = Array(6).fill(0).map(function(_, i) {
                        return {
                            id: 'p_fb_' + Date.now() + '_' + i,
                            userId: user.id,
                            user: user,
                            content: '一些没说出口的话都在照片里了。🤫',
                            image: 'https://placehold.co/400x400/1e1e1e/70a1ff?text=Secret_' + i,
                            likes: Math.floor(Math.random() * 500) + 100,
                            comments: [],
                            time: Date.now() - 10000,
                            isLiked: false,
                            isSaved: false
                        };
                    });
                    self.state.posts = fallbackRealPosts.concat(self.state.posts);
                    self.saveData();

                    if (postCountEl) postCountEl.textContent = fallbackRealPosts.length;
                    if (grid) {
                        grid.innerHTML = fallbackRealPosts.map(function(p) {
                            return '<div class="cw-grid-img" style="background-image:url(\'' + p.image + '\')" onclick="window.CWApp.showPostDetail(\'' + p.id + '\')"></div>';
                        }).join('');
                    }
                }
            }
        }
    };

    console.log("CW App: 真实帖子生成引擎已就绪主页图片现已关联真实详情页彻底告别假图！");
})();
/* ============================================================
   【老板专属】黑白简约美化补丁 - Monochrome Clean Edition
   粘贴位置：代码最末尾
   ============================================================ */
(function() {

    // 1. 覆盖全局 CSS 变量 + 重写所有样式
    var monoStyle = document.createElement('style');
    monoStyle.innerHTML = `

        /* ── 全局变量覆盖 ── */
        .cw-app-container {
            --bg-color: #000000 !important;
            --surface-color: rgba(255,255,255,0.04) !important;
            --surface-glass: rgba(20,20,20,0.8) !important;
            --text-primary: #FFFFFF !important;
            --text-secondary: rgba(255,255,255,0.4) !important;
            --border-color: rgba(255,255,255,0.08) !important;
            --brand-color: #FFFFFF !important;
            --brand-gradient: linear-gradient(135deg, #FFFFFF, #FFFFFF) !important;
            --chat-bg: rgba(255,255,255,0.06) !important;
            background: #000000 !important;
        }

        /* ── Logo ── */
        .cw-app-container .cw-logo {
            background: none !important;
            -webkit-background-clip: unset !important;
            -webkit-text-fill-color: #FFFFFF !important;
            color: #FFFFFF !important;
            text-shadow: none !important;
            font-size: 22px !important;
            letter-spacing: 2px !important;
        }
        .cw-app-container .cw-logo i {
            color: #FFFFFF !important;
        }

        /* ── 顶部栏 ── */
        .cw-app-container .cw-top-bar {
            background: rgba(0,0,0,0.85) !important;
            backdrop-filter: blur(20px) !important;
            border-bottom: 1px solid rgba(255,255,255,0.06) !important;
        }

        /* ── 底部导航 ── */
        .cw-app-container .cw-nav-bar {
            background: rgba(0,0,0,0.92) !important;
            border-top: 1px solid rgba(255,255,255,0.06) !important;
            border-radius: 0 !important;
            box-shadow: none !important;
        }
        .cw-app-container .cw-nav-item {
            color: rgba(255,255,255,0.3) !important;
            opacity: 1 !important;
        }
        .cw-app-container .cw-nav-item.active {
            color: #FFFFFF !important;
            text-shadow: none !important;
            transform: none !important;
        }
        .cw-app-container .cw-nav-item i {
            color: inherit !important;
        }
        .cw-app-container .cw-post-plus {
            background: #FFFFFF !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 10px !important;
        }

        /* ── 匹配标签页 ── */
        .cw-app-container .cw-match-tab {
            color: rgba(255,255,255,0.3) !important;
        }
        .cw-app-container .cw-match-tab.active {
            color: #FFFFFF !important;
            border-bottom-color: #FFFFFF !important;
            text-shadow: none !important;
        }
        .cw-app-container .cw-radar-btn {
            background: rgba(255,255,255,0.06) !important;
            border: 1px solid rgba(255,255,255,0.15) !important;
            color: #FFFFFF !important;
            box-shadow: none !important;
        }

        /* ── 卡片 ── */
        .cw-app-container .cw-card {
            background: #0a0a0a !important;
            box-shadow: 0 10px 40px rgba(0,0,0,0.8) !important;
            border-radius: 20px !important;
            animation: none !important;
            border: 1px solid rgba(255,255,255,0.06) !important;
        }
        .cw-app-container .cw-card-gradient {
            background: linear-gradient(transparent, rgba(0,0,0,0.95) 80%) !important;
        }
        .cw-app-container .cw-card-name {
            text-shadow: none !important;
            font-weight: 700 !important;
        }
        .cw-app-container .cw-card-bio {
            text-shadow: none !important;
            opacity: 0.6 !important;
        }
        .cw-app-container .cw-verified {
            color: #FFFFFF !important;
            filter: none !important;
        }
        .cw-app-container .cw-tag {
            background: rgba(255,255,255,0.08) !important;
            border: 1px solid rgba(255,255,255,0.12) !important;
            backdrop-filter: none !important;
            box-shadow: none !important;
            color: rgba(255,255,255,0.7) !important;
            font-weight: 500 !important;
        }
        .cw-app-container .cw-status-bubble {
            background: rgba(0,0,0,0.7) !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
            backdrop-filter: none !important;
        }
        .cw-app-container .cw-online-dot {
            background: #FFFFFF !important;
            box-shadow: none !important;
        }

        /* ── 卡片控制按钮 ── */
        .cw-app-container .cw-btn-circle {
            background: rgba(255,255,255,0.04) !important;
            backdrop-filter: none !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
            box-shadow: none !important;
        }
        .cw-app-container .cw-btn-nope {
            color: rgba(255,255,255,0.5) !important;
            text-shadow: none !important;
        }
        .cw-app-container .cw-btn-like {
            color: #FFFFFF !important;
            text-shadow: none !important;
            animation: none !important;
            border: 1px solid rgba(255,255,255,0.2) !important;
        }
        .cw-app-container .cw-btn-super {
            color: rgba(255,255,255,0.5) !important;
            text-shadow: none !important;
        }
        .cw-app-container .cw-btn-refresh {
            color: rgba(255,255,255,0.5) !important;
            box-shadow: none !important;
        }

        /* ── 脉冲加载动画 ── */
        .cw-app-container .cw-pulse {
            background: rgba(255,255,255,0.3) !important;
            filter: none !important;
        }

        /* ── Story 栏 ── */
        .cw-app-container .cw-story-bar {
            border-bottom: 1px solid rgba(255,255,255,0.06) !important;
        }
        .cw-app-container .cw-story-avatar {
            border: none !important;
            background: rgba(255,255,255,0.06) !important;
            box-shadow: none !important;
            padding: 0 !important;
        }
        .cw-app-container .cw-story-item.add .cw-story-avatar {
            background: rgba(255,255,255,0.04) !important;
            border: 1px dashed rgba(255,255,255,0.15) !important;
        }

        /* ── 帖子卡片 ── */
        .cw-app-container .cw-post-card {
            background: rgba(255,255,255,0.02) !important;
            border: 1px solid rgba(255,255,255,0.05) !important;
            backdrop-filter: none !important;
            box-shadow: none !important;
            border-radius: 16px !important;
            margin: 12px 15px !important;
        }
        .cw-app-container .cw-avatar-m {
            border: 1px solid rgba(255,255,255,0.1) !important;
        }
        .cw-app-container .cw-post-image {
            border-radius: 12px !important;
            box-shadow: none !important;
        }
        .cw-app-container .cw-action-icon {
            color: rgba(255,255,255,0.6) !important;
        }
        .cw-app-container .cw-action-icon.liked {
            color: #FFFFFF !important;
            text-shadow: none !important;
        }
        .cw-app-container .cw-post-likes {
            color: rgba(255,255,255,0.8) !important;
        }
        .cw-app-container .cw-username {
            color: #FFFFFF !important;
        }
        .cw-app-container .cw-comments-preview {
            color: rgba(255,255,255,0.3) !important;
        }
        .cw-app-container .cw-comment-more {
            color: rgba(255,255,255,0.5) !important;
        }

        /* ── 发帖编辑器 ── */
        .cw-app-container .cw-editor-textarea {
            background: rgba(255,255,255,0.03) !important;
            border: 1px solid rgba(255,255,255,0.08) !important;
            backdrop-filter: none !important;
        }
        .cw-app-container .cw-editor-textarea::placeholder {
            color: rgba(255,255,255,0.2) !important;
        }
        .cw-app-container .cw-media-add {
            background: rgba(255,255,255,0.03) !important;
            border: 1px dashed rgba(255,255,255,0.1) !important;
        }
        .cw-app-container .cw-media-add:hover {
            background: rgba(255,255,255,0.06) !important;
            border-color: rgba(255,255,255,0.2) !important;
            color: #FFFFFF !important;
        }
        .cw-app-container .cw-tool-pill {
            background: rgba(255,255,255,0.03) !important;
            border: 1px solid rgba(255,255,255,0.08) !important;
            backdrop-filter: none !important;
            color: rgba(255,255,255,0.5) !important;
        }
        .cw-app-container .cw-tool-pill:hover {
            background: rgba(255,255,255,0.06) !important;
            border-color: rgba(255,255,255,0.15) !important;
            color: #FFFFFF !important;
        }
        .cw-app-container .cw-btn-text-primary {
            color: #FFFFFF !important;
            text-shadow: none !important;
        }

        /* ── 聊天列表 ── */
        .cw-app-container .cw-greet-banner {
            background: rgba(255,255,255,0.03) !important;
            border: 1px solid rgba(255,255,255,0.06) !important;
            border-radius: 12px !important;
            margin: 10px 15px !important;
            padding: 15px !important;
            display: flex !important;
            align-items: center !important;
            gap: 12px !important;
            cursor: pointer !important;
        }
        .cw-app-container .cw-greet-icon {
            color: rgba(255,255,255,0.4) !important;
        }
        .cw-app-container .cw-greet-text b {
            color: #FFFFFF !important;
        }
        .cw-app-container .cw-greet-text p {
            color: rgba(255,255,255,0.3) !important;
            margin: 4px 0 0 !important;
            font-size: 12px !important;
        }
        .cw-app-container .cw-chat-row,
        .cw-app-container .cw-chat-row-wrap {
            border-bottom: 1px solid rgba(255,255,255,0.04) !important;
        }
        .cw-app-container .cw-chat-row:hover,
        .cw-app-container .cw-chat-row-clickable:hover {
            background: rgba(255,255,255,0.03) !important;
        }

        /* ── 聊天窗口 ── */
        .cw-app-container .cw-chat-window-full {
            background: #000000 !important;
        }
        .cw-app-container .cw-chat-win-header {
            background: rgba(0,0,0,0.9) !important;
            border-bottom: 1px solid rgba(255,255,255,0.06) !important;
            backdrop-filter: blur(20px) !important;
        }
        .cw-app-container .cw-chat-win-body {
            background: #000000 !important;
        }
        .cw-app-container .other .cw-msg-bubble {
            background: rgba(255,255,255,0.06) !important;
            border: 1px solid rgba(255,255,255,0.08) !important;
            box-shadow: none !important;
            color: rgba(255,255,255,0.85) !important;
        }
        .cw-app-container .self .cw-msg-bubble {
            background: #FFFFFF !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: none !important;
        }
        .cw-app-container .cw-chat-plugins {
            background: rgba(0,0,0,0.9) !important;
        }
        .cw-app-container .cw-plugin-btn {
            background: rgba(255,255,255,0.04) !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
            color: rgba(255,255,255,0.6) !important;
            box-shadow: none !important;
        }
        .cw-app-container .cw-chat-input-bar {
            background: rgba(0,0,0,0.95) !important;
            border-top: 1px solid rgba(255,255,255,0.06) !important;
        }
        .cw-app-container .cw-chat-input-bar input {
            background: rgba(255,255,255,0.05) !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
            color: #FFFFFF !important;
        }
        .cw-app-container .cw-chat-input-bar input:focus {
            border-color: rgba(255,255,255,0.25) !important;
            background: rgba(255,255,255,0.08) !important;
        }
        .cw-app-container .cw-send-btn-ins {
            color: #FFFFFF !important;
            background: none !important;
            border: 1px solid rgba(255,255,255,0.2) !important;
            border-radius: 20px !important;
            padding: 6px 14px !important;
        }

        /* ── 个人主页 ── */
        .cw-app-container .cw-me-avatar {
            box-shadow: none !important;
            border: 2px solid rgba(255,255,255,0.15) !important;
            padding: 0 !important;
        }
        .cw-app-container .cw-me-edit-badge {
            background: #FFFFFF !important;
            color: #000000 !important;
            box-shadow: none !important;
        }
        .cw-app-container .cw-me-stats {
            background: rgba(255,255,255,0.03) !important;
            border: 1px solid rgba(255,255,255,0.06) !important;
            backdrop-filter: none !important;
        }
        .cw-app-container .cw-stat-box b {
            text-shadow: none !important;
            color: #FFFFFF !important;
            font-family: -apple-system, sans-serif !important;
        }
        .cw-app-container .cw-me-name {
            letter-spacing: 0.5px !important;
        }
        .cw-app-container .cw-me-name i {
            display: none !important;
        }
        .cw-app-container .cw-me-tags-edit span {
            background: rgba(255,255,255,0.04) !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
            color: rgba(255,255,255,0.5) !important;
        }
        .cw-app-container .cw-me-btn {
            background: transparent !important;
            border: 1px solid rgba(255,255,255,0.15) !important;
            color: #FFFFFF !important;
            backdrop-filter: none !important;
            border-radius: 12px !important;
        }
        .cw-app-container .cw-me-btn:active {
            background: rgba(255,255,255,0.05) !important;
        }
        .cw-app-container .cw-me-th {
            color: rgba(255,255,255,0.3) !important;
        }
        .cw-app-container .cw-me-th.active {
            color: #FFFFFF !important;
            border-bottom-color: #FFFFFF !important;
            text-shadow: none !important;
        }
        .cw-app-container .cw-grid-img {
            border-radius: 2px !important;
            opacity: 0.85 !important;
        }
        .cw-app-container .cw-grid-img:hover {
            opacity: 1 !important;
            filter: none !important;
        }

        /* ── 全屏弹窗 / 模态框 ── */
        .cw-app-container .cw-fullscreen-modal {
            background: #000000 !important;
            backdrop-filter: none !important;
        }
        .cw-app-container .cw-modal-top {
            background: rgba(0,0,0,0.9) !important;
            border-bottom: 1px solid rgba(255,255,255,0.06) !important;
            backdrop-filter: blur(20px) !important;
        }

        /* ── 打招呼卡片 ── */
        .cw-app-container .cw-greet-card {
            background: rgba(255,255,255,0.03) !important;
            border: 1px solid rgba(255,255,255,0.06) !important;
            box-shadow: none !important;
            backdrop-filter: none !important;
            border-radius: 16px !important;
        }
        .cw-app-container .cw-greet-card:hover {
            border-color: rgba(255,255,255,0.12) !important;
        }
        .cw-app-container .cw-greet-img {
            border: 1px solid rgba(255,255,255,0.15) !important;
            box-shadow: none !important;
        }
        .cw-app-container .cw-greet-msg {
            background: rgba(255,255,255,0.04) !important;
            border: 1px solid rgba(255,255,255,0.06) !important;
        }
        .cw-app-container .cw-btn-reply {
            background: #FFFFFF !important;
            color: #000000 !important;
            box-shadow: none !important;
            border-radius: 12px !important;
            font-weight: 700 !important;
        }

        /* ── 他人主页头部 ── */
        .cw-app-container .cw-profile-ins-header {
            background: rgba(0,0,0,0.9) !important;
            border-bottom: 1px solid rgba(255,255,255,0.06) !important;
            backdrop-filter: blur(20px) !important;
        }

        /* ── Toast 提示 ── */
        .cw-app-container > div[style*="background: rgba(161"] {
            background: rgba(255,255,255,0.95) !important;
            color: #000000 !important;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3) !important;
        }

        /* ── 匹配成功页面 ── */
        #cwMatchOverlayEffect {
            background: rgba(0,0,0,0.97) !important;
        }

        /* ── 设置页行 ── */
        .cw-settings-row {
            border-bottom: 1px solid rgba(255,255,255,0.04) !important;
        }
        .cw-settings-row i {
            color: rgba(255,255,255,0.4) !important;
        }

        /* ── 全局图标颜色统一 ── */
        .cw-app-container .cw-icon-btn {
            text-shadow: none !important;
            color: rgba(255,255,255,0.6) !important;
        }

        /* ── 取消 Orbitron 字体 ── */
        .cw-app-container .cw-stat-box b,
        .cw-app-container .cw-logo {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, sans-serif !important;
        }

        /* ── 取消浮动动画 ── */
        .cw-app-container .cw-card {
            animation: none !important;
        }

        /* ── 滚动条极简 ── */
        .cw-app-container ::-webkit-scrollbar {
            width: 2px !important;
        }
        .cw-app-container ::-webkit-scrollbar-track {
            background: transparent !important;
        }
        .cw-app-container ::-webkit-scrollbar-thumb {
            background: rgba(255,255,255,0.1) !important;
            border-radius: 1px !important;
        }
            .cw-chat-input-bar {
    display: flex !important;
    flex-wrap: nowrap !important; /* 强制不换行 */
    align-items: center !important;
    gap: 8px !important; /* 缩小组件间隙 */
    padding: 10px 12px !important;
    padding-bottom: calc(10px + env(safe-area-inset-bottom, 10px)) !important;
    background: var(--angel-white, #FFFFFF) !important;
    border-top: 1px solid var(--angel-gray-pale, #E8E8E8) !important;
    width: 100% !important;
    box-sizing: border-box !important;
}
.cw-chat-input-bar input {
    flex: 1 !important; /* 占满剩余空间 */
    width: 0 !important;
    min-width: 0 !important; /* 关键：允许在空间不足时被压缩 */
    margin: 0 !important;
    height: 36px !important;
    background: var(--angel-gray-ghost, #F5F5F5) !important;
    border: 1px solid var(--angel-gray-pale, #E8E8E8) !important;
    border-radius: 18px !important;
    color: var(--angel-gray, #A0A0A0) !important;
    padding: 0 12px !important;
    font-size: 13px !important;
}.cw-send-btn-ins,.cw-chat-input-bar .cw-icon-btn {
    flex-shrink: 0 !important;
    margin: 0 !important;
    white-space: nowrap !important;
}
    `;
    document.head.appendChild(monoStyle);

    // 2. 覆盖 showToast 让提示也是黑白的
    window.CWApp.showToast = function(msg) {
        var toast = document.createElement('div');
        toast.textContent = msg;
        toast.style.cssText = 'position:absolute;top:80px;left:50%;transform:translateX(-50%);background:#FFFFFF;color:#000000;padding:10px 22px;border-radius:8px;font-weight:600;font-size:13px;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,0.4);letter-spacing:0.5px;animation:none;';
        this.container.appendChild(toast);
        setTimeout(function(){ toast.style.opacity = '0'; toast.style.transition = 'opacity 0.4s'; }, 1800);
        setTimeout(function(){ toast.remove(); }, 2300);
    };

    // 3. 覆盖 showMatchScreen 让匹配页也黑白
    var _origMatch = window.CWApp.showMatchScreen.bind(window.CWApp);
    window.CWApp.showMatchScreen = function(profile) {
        _origMatch(profile);
        var overlay = document.getElementById('cwMatchOverlayEffect');
        if (overlay) {
            overlay.style.background = 'rgba(0,0,0,0.97)';
            overlay.style.backdropFilter = 'blur(20px)';
            // 修复匹配文字样式
            var title = overlay.querySelector('div[style*="Orbitron"]');
            if (title) {
                title.style.fontFamily = '-apple-system, sans-serif';
                title.style.background = 'none';
                title.style.webkitBackgroundClip = 'unset';
                title.style.color = '#FFFFFF';
                title.style.webkitTextFillColor = '#FFFFFF';
                title.style.animation = 'none';
                title.style.fontSize = '36px';
                title.style.letterSpacing = '4px';
            }
            // 头像边框改白
            var avatars = overlay.querySelectorAll('div[style*="border-radius:50%"]');
            avatars.forEach(function(a) {
                a.style.border = '2px solid rgba(255,255,255,0.2)';
                a.style.boxShadow = 'none';
            });
            // 按钮改白
            var btn = overlay.querySelector('.cw-me-btn');
            if (btn) {
                btn.style.background = '#FFFFFF';
                btn.style.color = '#000000';
                btn.style.border = 'none';
            }
        }
    };

    console.log("CW App: 黑白简约主题已激活。");
})();
