(function (window) {
    'use strict';

    var React = window.React;
    var ReactDOM = window.ReactDOM;
    var UI = window.MegaMainUI;
    var Api = window.MegaMainApi;
    var html = UI.html;
    var useEffect = React.useEffect;
    var useMemo = React.useMemo;
    var useState = React.useState;
    var useRef = React.useRef;
    var boot = Api.boot || {};
    var shell = boot.shell || {};
    var t = UI.t;

    function shellOn(key) {
        var value = shell[key];
        return !(value === '0' || value === 0 || value === false);
    }

    function initialDark() {
        var mode = shell.theme_mode || 'remember';
        if (mode === 'dark') return true;
        if (mode === 'light') return false;
        if (mode === 'system') return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        return localStorage.getItem('megamain-theme') === 'dark';
    }

    function statusOpts() {
        return [
            { value: 'any', label: t('status.any') },
            { value: 'publish', label: t('status.publish') },
            { value: 'draft', label: t('status.draft') },
            { value: 'pending', label: t('status.pending') },
            { value: 'private', label: t('status.private') }
        ];
    }
    function saveStatus() {
        return statusOpts().filter(function (x) { return x.value !== 'any'; });
    }
    function commentStatus() {
        return [
            { value: 'all', label: t('comment.all') },
            { value: 'approve', label: t('comment.approve') },
            { value: 'hold', label: t('comment.hold') },
            { value: 'spam', label: t('comment.spam') },
            { value: 'trash', label: t('comment.trash') }
        ];
    }
    function commentOpen() {
        return [
            { value: 'open', label: t('comment.open') },
            { value: 'closed', label: t('comment.closed') }
        ];
    }
    function statusLabel(status) {
        var map = {
            publish: t('status.publish'),
            draft: t('status.draft'),
            pending: t('status.pending'),
            private: t('status.private'),
            approved: t('comment.approve'),
            hold: t('comment.hold'),
            spam: t('comment.spam'),
            trash: t('comment.trash')
        };
        return map[status] || status;
    }

    function parseRouteFrom(href) {
        var parsed = new URL(href, window.location.origin);
        var path = parsed.pathname.split('/').pop();
        var q = parsed.searchParams;
        return parseRouteParts(path, q, parsed.toString());
    }

    function parseRoute() {
        return parseRouteFrom(window.location.href);
    }

    function parseRouteParts(path, q, href) {
        if (path === 'index.php' || path === 'wp-admin' || path === '') return { screen: 'dashboard' };
        if (path === 'edit.php') {
            var type = q.get('post_type') || 'post';
            if (type === 'page') return { screen: 'pages', post_type: 'page' };
            if (type === 'post') return { screen: 'posts', post_type: 'post' };
            return { screen: 'classic', url: href };
        }
        if (path === 'post-new.php') {
            var newType = q.get('post_type') || 'post';
            if (newType !== 'post' && newType !== 'page') return { screen: 'classic', url: href };
            return { screen: 'editor', post_type: newType, id: 0 };
        }
        if (path === 'post.php') {
            var postType = q.get('post_type') || '';
            if (boot.route && boot.route.id && String(boot.route.id) === String(q.get('post') || '') && boot.route.post_type) {
                postType = postType || boot.route.post_type;
            }
            if (postType && postType !== 'post' && postType !== 'page') return { screen: 'classic', url: href, post_type: postType, id: parseInt(q.get('post') || '0', 10) };
            return { screen: 'editor', id: parseInt(q.get('post') || '0', 10), post_type: postType || '' };
        }
        if (path === 'upload.php' || path === 'media-new.php') return { screen: 'media' };
        if (path === 'edit-comments.php') return { screen: 'comments' };
        if (path === 'users.php') return { screen: 'users' };
        if (path === 'user-new.php') return { screen: 'user', id: 0 };
        if (path === 'user-edit.php') return { screen: 'user', id: parseInt(q.get('user_id') || '0', 10) };
        if (path === 'profile.php') return { screen: 'profile' };
        if (path === 'plugins.php') return { screen: 'plugins' };
        if (path === 'themes.php') return { screen: 'themes' };
        if (path === 'options-general.php' || path === 'options-writing.php' || path === 'options-reading.php' || path === 'options-discussion.php' || path === 'options-media.php' || path === 'options-permalink.php' || path === 'options-privacy.php') {
            if (q.get('page')) return { screen: 'classic', url: href };
            return { screen: 'settings' };
        }
        if (path === 'update-core.php' || path === 'update.php') return { screen: 'updates' };
        if (path === 'edit-tags.php') {
            var tax = q.get('taxonomy') || 'category';
            if (tax !== 'category' && tax !== 'post_tag') return { screen: 'classic', url: href };
            return { screen: 'terms', taxonomy: tax };
        }
        if (path === 'admin.php' && q.get('page') === 'megamain') return { screen: 'plugin' };
        return { screen: 'classic', url: href };
    }

    var DASH_ICONS = {
        'dashicons-dashboard': 'fa-gauge',
        'dashicons-admin-post': 'fa-pen-to-square',
        'dashicons-admin-page': 'fa-file-lines',
        'dashicons-admin-media': 'fa-photo-film',
        'dashicons-admin-comments': 'fa-comments',
        'dashicons-admin-appearance': 'fa-palette',
        'dashicons-admin-plugins': 'fa-puzzle-piece',
        'dashicons-admin-users': 'fa-users',
        'dashicons-admin-tools': 'fa-screwdriver-wrench',
        'dashicons-admin-settings': 'fa-gear',
        'dashicons-admin-generic': 'fa-gear',
        'dashicons-admin-home': 'fa-house',
        'dashicons-admin-site': 'fa-globe',
        'dashicons-admin-network': 'fa-globe',
        'dashicons-admin-customizer': 'fa-sliders',
        'dashicons-admin-collapse': 'fa-bars',
        'dashicons-portfolio': 'fa-briefcase',
        'dashicons-groups': 'fa-user-group',
        'dashicons-businessman': 'fa-user',
        'dashicons-calendar': 'fa-calendar',
        'dashicons-calendar-alt': 'fa-calendar',
        'dashicons-editor-help': 'fa-circle-question',
        'dashicons-feedback': 'fa-rectangle-list',
        'dashicons-format-chat': 'fa-comments',
        'dashicons-cart': 'fa-cart-shopping',
        'dashicons-products': 'fa-box',
        'dashicons-store': 'fa-store',
        'dashicons-megaphone': 'fa-bullhorn',
        'dashicons-chart-bar': 'fa-chart-column',
        'dashicons-chart-line': 'fa-chart-line',
        'dashicons-chart-area': 'fa-chart-line',
        'dashicons-chart-pie': 'fa-chart-pie',
        'dashicons-database': 'fa-database',
        'dashicons-translation': 'fa-language',
        'dashicons-cloud': 'fa-cloud',
        'dashicons-layout': 'fa-table-columns',
        'dashicons-forms': 'fa-rectangle-list',
        'dashicons-email': 'fa-envelope',
        'dashicons-email-alt': 'fa-envelope',
        'dashicons-money': 'fa-wallet',
        'dashicons-money-alt': 'fa-money-bill',
        'dashicons-media-spreadsheet': 'fa-file-invoice',
        'dashicons-media-document': 'fa-file-lines',
        'dashicons-media-default': 'fa-file',
        'dashicons-images-alt': 'fa-image',
        'dashicons-format-image': 'fa-image',
        'dashicons-category': 'fa-folder-open',
        'dashicons-tag': 'fa-tag',
        'dashicons-tags': 'fa-tags',
        'dashicons-location': 'fa-location-dot',
        'dashicons-location-alt': 'fa-location-dot',
        'dashicons-shield': 'fa-shield',
        'dashicons-shield-alt': 'fa-shield',
        'dashicons-admin-links': 'fa-link',
        'dashicons-networking': 'fa-sitemap',
        'dashicons-performance': 'fa-bolt',
        'dashicons-update': 'fa-arrows-rotate',
        'dashicons-star-filled': 'fa-star',
        'dashicons-star-empty': 'fa-star',
        'dashicons-yes': 'fa-circle-check',
        'dashicons-info': 'fa-circle-info',
        'dashicons-editor-code': 'fa-code',
        'dashicons-hammer': 'fa-wrench',
        'dashicons-building': 'fa-building',
        'dashicons-id': 'fa-id-card',
        'dashicons-id-alt': 'fa-id-card',
        'dashicons-welcome-widgets-menus': 'fa-table-cells',
        'dashicons-welcome-write-blog': 'fa-pen-to-square',
        'dashicons-welcome-view-site': 'fa-globe',
        'dashicons-smartphone': 'fa-mobile',
        'dashicons-tablet': 'fa-tablet',
        'dashicons-desktop': 'fa-desktop',
        'dashicons-search': 'fa-magnifying-glass',
        'dashicons-clipboard': 'fa-clipboard-list',
        'dashicons-list-view': 'fa-list',
        'dashicons-grid-view': 'fa-table-cells',
        'dashicons-screenoptions': 'fa-sliders',
        'dashicons-archive': 'fa-box-archive',
        'dashicons-book': 'fa-book',
        'dashicons-book-alt': 'fa-book',
        'dashicons-download': 'fa-download',
        'dashicons-upload': 'fa-upload',
        'dashicons-lock': 'fa-lock',
        'dashicons-unlock': 'fa-lock-open',
        'dashicons-flag': 'fa-flag',
        'dashicons-heart': 'fa-heart',
        'dashicons-share': 'fa-share-nodes',
        'dashicons-rss': 'fa-rss',
        'dashicons-video-alt': 'fa-video',
        'dashicons-format-video': 'fa-video',
        'dashicons-format-audio': 'fa-music',
        'dashicons-microphone': 'fa-microphone',
        'dashicons-camera': 'fa-camera',
        'dashicons-palmtree': 'fa-tree',
        'dashicons-tickets': 'fa-ticket',
        'dashicons-awards': 'fa-award',
        'dashicons-nametag': 'fa-id-badge',
        'dashicons-buddicons-buddypress-logo': 'fa-users',
        'core-admin/tag': 'fa-tag',
        'core-admin/payment': 'fa-credit-card',
        'core-admin/home': 'fa-house',
        'woocommerce/megaphone': 'fa-bullhorn',
        'woocommerce/logo': 'fa-cart-shopping'
    };

    function guessMenuIcon(id, title) {
        var hay = (String(id || '') + ' ' + String(title || '')).toLowerCase();
        if (hay.indexOf('inquiry') !== -1 || hay.indexOf('درخواست') !== -1) return 'fa-inbox';
        if (hay.indexOf('portfolio') !== -1 || hay.indexOf('نمونه') !== -1) return 'fa-briefcase';
        if (hay.indexOf('member') !== -1 || hay.indexOf('اعضا') !== -1) return 'fa-user-group';
        if (hay.indexOf('event') !== -1 || hay.indexOf('رویداد') !== -1) return 'fa-calendar';
        if (hay.indexOf('faq') !== -1 || hay.indexOf('پرسش') !== -1) return 'fa-circle-question';
        if (hay.indexOf('elementor') !== -1 || hay.indexOf('megapb') !== -1) return 'fa-layer-group';
        if (hay.indexOf('megawoo') !== -1 || hay.indexOf('مگاوو') !== -1) return 'fa-file-invoice';
        return '';
    }

    function menuIcon(item) {
        var icon = String((item && item.icon) || '');
        var id = String((item && item.id) || item || '').toLowerCase();
        var title = String((item && item.title) || '').toLowerCase();
        var generic = !icon || icon === 'none' || icon === 'div' || icon === 'dashicons-admin-generic' || icon.indexOf('data:') === 0;
        var guessed = guessMenuIcon(id, title);
        if (guessed) return guessed;
        if (!generic && DASH_ICONS[icon]) return DASH_ICONS[icon];
        var hay = id + ' ' + title + ' ' + icon.toLowerCase();
        if (hay.indexOf('index.php') !== -1 || hay.indexOf('dashboard') !== -1 || hay.indexOf('پیشخوان') !== -1) return 'fa-gauge';
        if (hay.indexOf('post_type=page') !== -1 || title === 'pages' || title.indexOf('برگه') !== -1) return 'fa-file-lines';
        if (hay.indexOf('product') !== -1 || hay.indexOf('woocommerce') !== -1 || hay.indexOf('محصول') !== -1) return 'fa-cart-shopping';
        if (hay.indexOf('coupon') !== -1) return 'fa-percent';
        if (hay.indexOf('order') !== -1 || hay.indexOf('سفارش') !== -1) return 'fa-receipt';
        if (hay.indexOf('payment') !== -1 || hay.indexOf('پرداخت') !== -1) return 'fa-credit-card';
        if (hay.indexOf('marketing') !== -1 || hay.indexOf('megaphone') !== -1) return 'fa-bullhorn';
        if (hay.indexOf('analytics') !== -1 || hay.indexOf('chart') !== -1) return 'fa-chart-line';
        if (hay.indexOf('inquiry') !== -1 || hay.indexOf('درخواست') !== -1) return 'fa-inbox';
        if (hay.indexOf('portfolio') !== -1 || hay.indexOf('نمونه') !== -1) return 'fa-briefcase';
        if (hay.indexOf('member') !== -1 || hay.indexOf('اعضا') !== -1) return 'fa-user-group';
        if (hay.indexOf('event') !== -1 || hay.indexOf('رویداد') !== -1) return 'fa-calendar';
        if (hay.indexOf('faq') !== -1 || hay.indexOf('پرسش') !== -1) return 'fa-circle-question';
        if (hay.indexOf('upload.php') !== -1 || hay.indexOf('media') !== -1 || hay.indexOf('رسانه') !== -1) return 'fa-photo-film';
        if (hay.indexOf('comment') !== -1 || hay.indexOf('دیدگاه') !== -1) return 'fa-comments';
        if (hay.indexOf('edit.php') !== -1 || hay.indexOf('post') !== -1 || hay.indexOf('نوشته') !== -1) return 'fa-pen-to-square';
        if (hay.indexOf('theme') !== -1 || hay.indexOf('appearance') !== -1 || hay.indexOf('پوسته') !== -1 || hay.indexOf('megashell') !== -1) return 'fa-palette';
        if (hay.indexOf('plugin') !== -1 || hay.indexOf('افزونه') !== -1) return 'fa-puzzle-piece';
        if (hay.indexOf('user') !== -1 || hay.indexOf('کاربر') !== -1) return 'fa-users';
        if (hay.indexOf('option') !== -1 || hay.indexOf('setting') !== -1 || hay.indexOf('تنظیم') !== -1) return 'fa-gear';
        if (hay.indexOf('tool') !== -1 || hay.indexOf('ابزار') !== -1) return 'fa-screwdriver-wrench';
        if (hay.indexOf('update') !== -1) return 'fa-arrows-rotate';
        if (hay.indexOf('elementor') !== -1) return 'fa-layer-group';
        if (hay.indexOf('megamain') !== -1) return 'fa-table-columns';
        if (hay.indexOf('megatran') !== -1) return 'fa-language';
        if (hay.indexOf('megaai') !== -1) return 'fa-cloud';
        if (hay.indexOf('megao') !== -1) return 'fa-magnifying-glass';
        if (hay.indexOf('megaform') !== -1) return 'fa-rectangle-list';
        if (hay.indexOf('megawoo') !== -1 || hay.indexOf('invoice') !== -1 || hay.indexOf('فاکتور') !== -1) return 'fa-file-invoice';
        if (hay.indexOf('changemobile') !== -1) return 'fa-mobile';
        if (hay.indexOf('database') !== -1 || hay.indexOf('db-engine') !== -1) return 'fa-database';
        return 'fa-folder';
    }

    function adminLocation(href) {
        var parsed = new URL(href || window.location.href, window.location.origin);
        var params = parsed.searchParams;
        params.delete('megamain');
        params.delete('megamain-embed');
        params.delete('from');
        var file = parsed.pathname.split('/').pop() || '';
        if (file === 'wp-admin' || file === '') file = 'index.php';
        return {
            file: file,
            page: params.get('page') || '',
            post_type: params.get('post_type') || '',
            taxonomy: params.get('taxonomy') || '',
            tab: params.get('tab') || '',
            path: params.get('path') || '',
            section: params.get('section') || '',
            p: params.get('p') || '',
            post: params.get('post') || '',
            user_id: params.get('user_id') || '',
            action: params.get('action') || ''
        };
    }

    function sameAdminScreen(current, target) {
        if (!current || !target) return false;
        if (current.file !== target.file) return false;
        if ((current.page || '') !== (target.page || '')) return false;
        var currentType = current.post_type || (current.file === 'edit.php' || current.file === 'post-new.php' ? 'post' : '');
        var targetType = target.post_type || (target.file === 'edit.php' || target.file === 'post-new.php' ? 'post' : '');
        if (currentType !== targetType && (current.file === 'edit.php' || current.file === 'post-new.php' || current.post_type || target.post_type)) return false;
        if ((current.taxonomy || '') !== (target.taxonomy || '')) return false;
        if ((current.tab || '') !== (target.tab || '')) return false;
        if ((current.path || '') !== (target.path || '')) return false;
        if ((current.p || '') !== (target.p || '')) return false;
        if (target.file === 'post.php' && (current.post || '') !== (target.post || '')) return false;
        if (target.file === 'user-edit.php' && (current.user_id || '') !== (target.user_id || '')) return false;
        return true;
    }

    function resolvedPostType(route) {
        var here = adminLocation(window.location.href);
        if (here.post_type) return here.post_type;
        if (route && route.post_type) return route.post_type;
        if (boot.route && boot.route.post_type && String(boot.route.id || '') === String(here.post || (route && route.id) || '')) return boot.route.post_type;
        if (here.file === 'post-new.php') return here.post_type || (route && route.post_type) || 'post';
        return (route && route.post_type) || '';
    }

    function childIsCurrent(child, route) {
        if (!child || !child.url) return false;
        var current = adminLocation(window.location.href);
        var target = adminLocation(Api.sameOrigin(child.url));
        var type = resolvedPostType(route);
        if (current.file === 'post.php' && current.post) {
            if (!type) return false;
            return target.file === 'edit.php' && !target.page && (target.post_type || 'post') === type;
        }
        if (current.file === 'post-new.php') {
            return target.file === 'post-new.php' && (target.post_type || 'post') === (current.post_type || type || 'post');
        }
        if (current.file === 'user-edit.php') return target.file === 'users.php' && !target.page;
        if (current.file === 'profile.php') return target.file === 'profile.php';
        if (current.file === 'media-new.php') return target.file === 'media-new.php';
        return sameAdminScreen(current, target);
    }

    function itemIsCurrent(item, route) {
        if (!item) return false;
        var children = item.children || [];
        for (var i = 0; i < children.length; i++) {
            if (childIsCurrent(children[i], route)) return true;
        }
        if (children.length) return false;
        if (!item.url) return false;
        var current = adminLocation(window.location.href);
        var target = adminLocation(Api.sameOrigin(item.url));
        if (current.file === 'post.php' && current.post) {
            var type = resolvedPostType(route);
            return !!type && target.file === 'edit.php' && (target.post_type || 'post') === type;
        }
        return sameAdminScreen(current, target);
    }

    function menuTextMatch(text, query) {
        if (!query) return true;
        return UI.normalize(text).indexOf(UI.normalize(query)) !== -1;
    }

    function adminUrl(file, params) {
        var base = Api.sameOrigin ? Api.sameOrigin(boot.adminUrl || '/wp-admin/') : (boot.adminUrl || '/wp-admin/');
        var url = String(base).replace(/\/?$/, '/') + file;
        if (params) {
            var qs = new URLSearchParams(params).toString();
            if (qs) url += '?' + qs;
        }
        return url;
    }

    function App() {
        var _a = useState(function () {
            var route = parseRoute();
            if (boot.route && boot.route.screen === 'classic' && route.screen !== 'classic') {
                return { screen: 'classic', url: boot.route.url || window.location.href, post_type: boot.route.post_type || '', id: boot.route.id || 0 };
            }
            if (boot.route && boot.route.post_type && !route.post_type) {
                route.post_type = boot.route.post_type;
            }
            return route;
        }), route = _a[0], setRoute = _a[1];
        var _b = useState(null), data = _b[0], setData = _b[1];
        var _c = useState(''), error = _c[0], setError = _c[1];
        var _d = useState(''), toast = _d[0], setToast = _d[1];
        var _e = useState(false), navOpen = _e[0], setNavOpen = _e[1];
        var _f = useState(initialDark()), dark = _f[0], setDark = _f[1];
        var _g = useState(''), search = _g[0], setSearch = _g[1];
        var _h = useState([]), hits = _h[0], setHits = _h[1];
        var _i = useState({}), openGroups = _i[0], setOpenGroups = _i[1];

        function notify(text) {
            setToast(text);
            window.setTimeout(function () { setToast(''); }, 2400);
        }

        function go(url, nextRoute) {
            window.history.pushState({}, '', url);
            setRoute(nextRoute || parseRoute());
            setNavOpen(false);
            setHits([]);
            setSearch('');
        }

        useEffect(function () {
            document.documentElement.classList.toggle('dark', dark);
            if ((shell.theme_mode || 'remember') === 'remember') {
                localStorage.setItem('megamain-theme', dark ? 'dark' : 'light');
            }
        }, [dark]);

        useEffect(function () {
            if ((shell.theme_mode || 'remember') !== 'system' || !window.matchMedia) return undefined;
            var media = window.matchMedia('(prefers-color-scheme: dark)');
            function onChange() { setDark(media.matches); }
            if (media.addEventListener) media.addEventListener('change', onChange);
            else if (media.addListener) media.addListener(onChange);
            return function () {
                if (media.removeEventListener) media.removeEventListener('change', onChange);
                else if (media.removeListener) media.removeListener(onChange);
            };
        }, []);

        useEffect(function () {
            function onPop() { setRoute(parseRoute()); }
            window.addEventListener('popstate', onPop);
            function onEmbed(ev) {
                if (!ev.data || !ev.data.megamainEmbed || !ev.data.href) return;
                var local = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                var fromLocal = false;
                try {
                    var originHost = new URL(ev.origin).hostname;
                    fromLocal = originHost === 'localhost' || originHost === '127.0.0.1';
                } catch (e) {}
                if (ev.origin !== window.location.origin && !(local && fromLocal)) return;
                var clean = new URL(ev.data.href, window.location.origin);
                if (local && (clean.hostname === 'localhost' || clean.hostname === '127.0.0.1')) {
                    clean.protocol = window.location.protocol;
                    clean.host = window.location.host;
                }
                if (clean.origin !== window.location.origin) return;
                clean.searchParams.delete('megamain-embed');
                clean.searchParams.delete('mmretry');
                var nextHref = clean.toString();
                if (nextHref === window.location.href) return;
                var next = parseRouteFrom(nextHref);
                window.history.replaceState({}, '', nextHref);
                setRoute(next.screen === 'classic' ? { screen: 'classic', url: nextHref } : next);
            }
            window.addEventListener('message', onEmbed);
            function onKey(ev) {
                if (ev.key === 'Escape') setNavOpen(false);
                if ((ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === 'k') {
                    if (!shellOn('menu_search')) return;
                    ev.preventDefault();
                    setNavOpen(true);
                    window.setTimeout(function () {
                        var input = document.querySelector('.mm-sidebar .mm-search input');
                        if (input) input.focus();
                    }, 40);
                }
            }
            window.addEventListener('keydown', onKey);
            return function () {
                window.removeEventListener('popstate', onPop);
                window.removeEventListener('message', onEmbed);
                window.removeEventListener('keydown', onKey);
            };
        }, []);

        useEffect(function () {
            Api.get('bootstrap').then(function (res) {
            if (boot.menu && boot.menu.length && (!res.menu || res.menu.length < boot.menu.length)) {
                res.menu = boot.menu;
            }
            setData(res);
        }).catch(function (err) { setError(err.message); });
        }, []);

        useEffect(function () {
            var here = adminLocation(window.location.href);
            if (here.file !== 'post.php' || !here.post || (route && route.post_type)) return;
            var alive = true;
            Api.get('posts/' + here.post).then(function (res) {
                if (!alive || !res || !res.type) return;
                setRoute(function (prev) {
                    return Object.assign({}, prev, { post_type: res.type, id: parseInt(here.post, 10) });
                });
            }).catch(function () {});
            return function () { alive = false; };
        }, [route && route.screen, route && route.id, route && route.post_type]);

        useEffect(function () {
            if (!search) { setHits([]); return; }
            var t = window.setTimeout(function () {
                Api.get('search?q=' + encodeURIComponent(search)).then(function (res) {
                    setHits(res.items || []);
                }).catch(function () { setHits([]); });
            }, 180);
            return function () { window.clearTimeout(t); };
        }, [search]);

        if (error) {
            return html`<div className="mm-content"><div className="mm-card">${t('app.load_failed')} ${error}</div></div>`;
        }
        if (!data) {
            return html`<div className="mm-content"><div className="mm-card">${t('app.loading')}</div></div>`;
        }

        var caps = data.caps || {};
        var menu = data.menu || [];

        return html`
            <div className=${'mm-app' + (navOpen ? ' nav-open' : '') + ((shell.menu_mode || 'offcanvas') === 'pinned' ? ' menu-pinned' : '')}>
                ${navOpen ? html`<div className="mm-overlay" onClick=${function () { setNavOpen(false); }}></div>` : null}
                <aside className="mm-sidebar" aria-hidden=${navOpen ? 'false' : 'true'}>
                    <div className="mm-brand">
                        <div className="mm-brand-mark">${t('app.mark')}</div>
                        <div>
                            <div>${data.site && data.site.name ? data.site.name : t('app.brand')}</div>
                            ${shellOn('show_version') ? html`<div className="mm-hint">${t('app.version', { version: ((data.update && data.update.current) || boot.version || '') })}</div>` : null}
                        </div>
                        <button type="button" className="mm-icon-btn mm-nav-close" aria-label=${t('app.close_menu')} onClick=${function () { setNavOpen(false); }}><${UI.Icon} name="fa-xmark" /></button>
                    </div>
                    ${shellOn('menu_search') ? html`<div className="mm-search">
                        <input value=${search} placeholder=${t('app.search_menu')} onInput=${function (e) { setSearch(e.target.value); }} />
                        ${hits.length ? html`
                            <div className="mm-search-pop">
                                ${hits.map(function (hit, idx) {
                                    return html`<button key=${idx} onClick=${function () { go(Api.sameOrigin(hit.url), hit.route); }}>${hit.title}</button>`;
                                })}
                            </div>
                        ` : null}
                    </div>` : null}
                    <div className="mm-nav-label">${t('app.menu')}</div>
                    ${menu.map(function (item) {
                        var children = item.children || [];
                        var parentMatch = menuTextMatch(item.title, search);
                        var visibleChildren = children.filter(function (child) {
                            return !search || parentMatch || menuTextMatch(child.title, search);
                        });
                        if (search && !parentMatch && !visibleChildren.length) return null;
                        var active = itemIsCurrent(item, route);
                        var opened = search ? true : (openGroups[item.id] != null ? openGroups[item.id] : active);
                        var rtl = document.documentElement.getAttribute('dir') === 'rtl';
                        return html`
                            <div className="mm-nav-group" key=${item.id}>
                                <button className=${'mm-nav-btn' + (active ? ' is-active' : '')} onClick=${function () {
                                    if (children.length) {
                                        setOpenGroups(Object.assign({}, openGroups, (function () { var n = {}; n[item.id] = !opened; return n; })()));
                                        return;
                                    }
                                    go(Api.sameOrigin(item.url), item.route);
                                }}>
                                    <span className="mm-nav-label-text">${shellOn('menu_icons') ? html`<${UI.Icon} name=${menuIcon(item)} />` : null}${item.title}</span>
                                    ${children.length ? html`<${UI.Icon} name=${opened ? 'fa-chevron-down' : (rtl ? 'fa-chevron-left' : 'fa-chevron-right')} />` : null}
                                </button>
                                ${opened && visibleChildren.length ? html`
                                    <div className="mm-sub">
                                        ${visibleChildren.map(function (child) {
                                            return html`<button className=${'mm-sub-btn' + (childIsCurrent(child, route) ? ' is-active' : '')} key=${child.id} onClick=${function () { go(Api.sameOrigin(child.url), child.route); }}>${child.title}</button>`;
                                        })}
                                    </div>
                                ` : null}
                            </div>
                        `;
                    })}
                </aside>
                <div className="mm-main">
                    <header className="mm-header">
                        <button className="mm-icon-btn mm-menu-toggle" aria-label=${t('app.menu')} aria-expanded=${navOpen ? 'true' : 'false'} onClick=${function () {
                            setNavOpen(!navOpen);
                            if (!navOpen) {
                                window.setTimeout(function () {
                                    var input = document.querySelector('.mm-sidebar .mm-search input');
                                    if (input) input.focus();
                                }, 40);
                            }
                        }}><${UI.Icon} name="fa-bars" /></button>
                        <div className="mm-header-actions">
                            ${shellOn('header_updates') ? html`<button className="mm-btn" onClick=${function () { go(adminUrl('update-core.php'), { screen: 'updates' }); }}>
                                <${UI.Icon} name="fa-arrows-rotate" /> ${t('app.updates')}
                                ${data.update && data.update.update_available ? html`<span className="mm-badge warn">${UI.displayDigits(1)}</span>` : null}
                            </button>` : null}
                            ${shellOn('header_site') ? html`<a className="mm-btn" href=${Api.sameOrigin(boot.homeUrl)} target="_blank" rel="noreferrer">${t('app.view_site')}</a>` : null}
                            ${shellOn('header_theme') ? html`<button className="mm-icon-btn" onClick=${function () { setDark(!dark); }}><${UI.Icon} name=${dark ? 'fa-sun' : 'fa-moon'} /></button>` : null}
                            ${shellOn('header_user') ? html`<div className="mm-user">
                                <img src=${data.user.avatar} alt="" />
                                <button className="mm-btn" onClick=${function () { go(adminUrl('profile.php'), { screen: 'profile' }); }}>${data.user.name}</button>
                            </div>` : null}
                        </div>
                    </header>
                    <main className="mm-content">
                        <${Screen} route=${route} caps=${caps} roles=${data.roles || []} notify=${notify} go=${go} />
                    </main>
                </div>
                <${UI.Toast} text=${toast} />
            </div>
        `;
    }

    function routeMatches(route, target) {
        if (!route || !target) return false;
        if (route.screen === 'editor' && (target.screen === 'posts' || target.screen === 'pages')) {
            var editorType = route.post_type || 'post';
            return (editorType === 'page' && target.screen === 'pages') || (editorType !== 'page' && target.screen === 'posts');
        }
        if (route.screen !== target.screen) return false;
        if (target.post_type && route.post_type && target.post_type !== route.post_type) return false;
        if (target.taxonomy && route.taxonomy && target.taxonomy !== route.taxonomy) return false;
        if (target.screen === 'classic') return route.url === target.url;
        return true;
    }

    function Screen(props) {
        var route = props.route || { screen: 'dashboard' };
        if (route.screen === 'dashboard') return html`<${Dashboard} notify=${props.notify} go=${props.go} />`;
        if (route.screen === 'plugin') return html`<${MegaMainSettings} notify=${props.notify} go=${props.go} />`;
        if (route.screen === 'updates') return html`<${Updates} notify=${props.notify} />`;
        if (route.screen === 'posts') return html`<${PostList} type="post" notify=${props.notify} go=${props.go} />`;
        if (route.screen === 'pages') return html`<${PostList} type="page" notify=${props.notify} go=${props.go} />`;
        if (route.screen === 'editor') return html`<${Editor} route=${route} notify=${props.notify} go=${props.go} />`;
        if (route.screen === 'media') return html`<${Media} notify=${props.notify} />`;
        if (route.screen === 'comments') return html`<${Comments} notify=${props.notify} />`;
        if (route.screen === 'users') return html`<${Users} notify=${props.notify} go=${props.go} />`;
        if (route.screen === 'user' || route.screen === 'profile') return html`<${UserForm} route=${route} roles=${props.roles} notify=${props.notify} go=${props.go} />`;
        if (route.screen === 'plugins') return html`<${Plugins} notify=${props.notify} />`;
        if (route.screen === 'themes') return html`<${Themes} notify=${props.notify} />`;
        if (route.screen === 'settings') return html`<${Settings} notify=${props.notify} />`;
        if (route.screen === 'terms') return html`<${Terms} taxonomy=${route.taxonomy || 'category'} notify=${props.notify} go=${props.go} />`;
        return html`<${Classic} url=${route.url || window.location.href} />`;
    }

    function Dashboard(props) {
        var _a = useState(null), data = _a[0], setData = _a[1];
        var _b = useState(''), err = _b[0], setErr = _b[1];
        useEffect(function () {
            Api.get('dashboard').then(setData).catch(function (e) { setErr(e.message); });
        }, []);
        if (err) return html`<div className="mm-card">${err}</div>`;
        if (!data) return html`<div className="mm-card">${t('dash.loading')}</div>`;
        return html`
            <div>
                <div className="mm-page-title">
                    <h1>${t('dash.title')}</h1>
                    <button className="mm-btn mm-btn-primary" onClick=${function () { props.go(adminUrl('post-new.php'), { screen: 'editor', post_type: 'post', id: 0 }); }}>${t('dash.new_post')}</button>
                </div>
                <div className="mm-grid">
                    ${(data.cards || []).map(function (card) {
                        return html`<div className="mm-card" key=${card.id}><h3>${card.label}</h3><div className="mm-stat">${card.value}</div><div className="mm-hint">${card.hint}</div></div>`;
                    })}
                </div>
                <div className="mm-grid" style=${{ marginTop: '16px', gridTemplateColumns: '1.4fr 1fr' }}>
                    <div className="mm-card">
                        <h3>${t('dash.recent_posts')}</h3>
                        <${SimpleTable}
                            rows=${data.posts || []}
                            cols=${[{ key: 'title', label: t('col.title') }, { key: 'status', label: t('col.status') }, { key: 'date', label: t('col.date') }]}
                            onRow=${function (row) { props.go(Api.sameOrigin(row.edit), { screen: row.type === 'post' || row.type === 'page' ? 'editor' : 'classic', id: row.id, post_type: row.type, url: row.edit }); }}
                        />
                    </div>
                    <div className="mm-card">
                        <h3>${t('dash.recent_comments')}</h3>
                        ${(data.comments || []).length ? (data.comments || []).map(function (c) {
                            return html`<div key=${c.id} style=${{ padding: '8px 0', borderBottom: '1px solid var(--mm-line)' }}><strong>${c.author}</strong><div className="mm-hint">${c.content}</div></div>`;
                        }) : html`<div className="mm-empty">${t('dash.no_comments')}</div>`}
                    </div>
                </div>
            </div>
        `;
    }

    function SimpleTable(props) {
        var rows = props.rows || [];
        if (!rows.length) return html`<div className="mm-empty">${t('list.empty')}</div>`;
        return html`
            <div className="mm-table-wrap">
                <table className="mm-table">
                    <thead><tr>${props.cols.map(function (c) { return html`<th key=${c.key}>${c.label}</th>`; })}</tr></thead>
                    <tbody>
                        ${rows.map(function (row) {
                            return html`<tr key=${row.id} onClick=${function () { props.onRow && props.onRow(row); }} style=${{ cursor: props.onRow ? 'pointer' : 'default' }}>
                                ${props.cols.map(function (c) {
                                    var val = row[c.key];
                                    if (c.render) return html`<td key=${c.key}>${c.render(row)}</td>`;
                                    return html`<td key=${c.key}>${c.key === 'status' ? html`<${UI.Badge} status=${val} label=${statusLabel(val)} />` : (val || (c.key === 'title' ? t('untitled') : val))}</td>`;
                                })}
                            </tr>`;
                        })}
                    </tbody>
                </table>
            </div>
        `;
    }

    function TranFlags(props) {
        var info = props.info;
        var flags = info && info.flags ? info.flags : [];
        if (!flags.length) return null;
        return html`<div className="mm-tran-flags" onClick=${function (e) { e.stopPropagation(); }}>
            ${flags.map(function (flag) {
                var label = flag.state === 'missing' ? '+' : String(flag.code || '').toUpperCase();
                var title = flag.state === 'missing' ? t('tran.add', { language: flag.native }) : flag.native;
                if (flag.state === 'current') {
                    return html`<span className="mm-tran-flag is-current" title=${title} key=${flag.code}><img src=${flag.flag} alt="" /> ${label}</span>`;
                }
                return html`<button type="button" className=${'mm-tran-flag ' + (flag.state === 'ready' ? 'is-ready' : 'is-missing')} title=${title} key=${flag.code} disabled=${!!props.busy} onClick=${function () { props.onPick && props.onPick(flag); }}>
                    <img src=${flag.flag} alt="" /> ${label}
                </button>`;
            })}
        </div>`;
    }

    function openTranslation(props, flag, kind) {
        if (!flag) return;
        if (flag.state === 'ready' && flag.edit) {
            if (kind === 'term') {
                props.go(Api.sameOrigin(flag.edit), { screen: 'classic', url: flag.edit });
                return;
            }
            var type = props.type || 'post';
            props.go(Api.sameOrigin(flag.edit), { screen: type === 'page' || type === 'post' ? 'editor' : 'classic', id: flag.id, post_type: type, url: flag.edit });
            return;
        }
        if (flag.state !== 'missing' || !props.create) return;
        props.create(flag);
    }

    function PostList(props) {
        var type = props.type;
        var _a = useState([]), items = _a[0], setItems = _a[1];
        var _b = useState('any'), status = _b[0], setStatus = _b[1];
        var _c = useState(''), search = _c[0], setSearch = _c[1];
        var _d = useState(1), page = _d[0], setPage = _d[1];
        var _e = useState(1), pages = _e[0], setPages = _e[1];
        var _f = useState(''), err = _f[0], setErr = _f[1];
        var _g = useState(''), lang = _g[0], setLang = _g[1];
        var _h = useState(null), tran = _h[0], setTran = _h[1];
        var _i = useState(false), busy = _i[0], setBusy = _i[1];

        function load() {
            var qs = 'posts?type=' + encodeURIComponent(type) + '&status=' + encodeURIComponent(status) + '&page=' + page + '&search=' + encodeURIComponent(search) + '&lang=' + encodeURIComponent(lang);
            setErr('');
            Api.get(qs).then(function (res) {
                setItems(res.items || []);
                setPages(res.pages || 1);
                setTran(res.megatran || null);
                if (res.megatran && res.megatran.current && res.megatran.current !== lang) setLang(res.megatran.current);
            }).catch(function (e) { setErr(e.message); });
        }
        useEffect(load, [type, status, page, lang]);

        return html`
            <div>
                <div className="mm-page-title">
                    <h1>${type === 'page' ? t('dash.pages') : t('dash.posts')}</h1>
                    <button className="mm-btn mm-btn-primary" onClick=${function () {
                        props.go(adminUrl('post-new.php', type === 'page' ? { post_type: 'page' } : null), { screen: 'editor', post_type: type, id: 0 });
                    }}>${t('list.add')}</button>
                </div>
                <div className="mm-toolbar">
                    <input className="mm-input" style=${{ maxWidth: '240px' }} value=${search} placeholder=${t('list.search')} onInput=${function (e) { setSearch(e.target.value); }} />
                    <div style=${{ minWidth: '200px' }}><${UI.SearchSelect} value=${status} options=${statusOpts()} onChange=${function (v) { setStatus(v); setPage(1); }} /></div>
                    ${tran && tran.languages && tran.languages.length ? html`<div style=${{ minWidth: '180px' }}><${UI.SearchSelect} value=${lang || tran.current} options=${tran.languages.map(function (item) { return { value: item.code, label: item.native }; })} onChange=${function (v) { setLang(v); setPage(1); }} /></div>` : null}
                    <button className="mm-btn" onClick=${function () { setPage(1); load(); }}>${t('list.apply')}</button>
                </div>
                ${err ? html`<div className="mm-card">${err}</div>` : html`
                    <div className="mm-card">
                        <${SimpleTable}
                            rows=${items}
                            cols=${[{ key: 'title', label: t('col.title') }, { key: 'author', label: t('col.author') }, { key: 'status', label: t('col.status') }, { key: 'date', label: t('col.date') }].concat(tran ? [{ key: 'megatran', label: t('tran.translations'), render: function (row) {
                                return html`<${TranFlags} info=${row.megatran} busy=${busy} onPick=${function (flag) {
                                    openTranslation({
                                        type: type,
                                        go: props.go,
                                        create: function (picked) {
                                            setBusy(true);
                                            Api.post('megatran/posts/' + row.id, { lang: picked.code }).then(function (res) {
                                                setBusy(false);
                                                props.notify(t('tran.created'));
                                                props.go(Api.sameOrigin(res.edit), { screen: res.type === 'page' || res.type === 'post' ? 'editor' : 'classic', id: res.id, post_type: res.type, url: res.edit });
                                            }).catch(function (e) { setBusy(false); setErr(e.message); });
                                        }
                                    }, flag, 'post');
                                } } />`;
                            } }] : [])}
                            onRow=${function (row) { props.go(Api.sameOrigin(row.edit), { screen: row.type === 'post' || row.type === 'page' ? 'editor' : 'classic', id: row.id, post_type: row.type, url: row.edit }); }}
                        />
                        <div className="mm-toolbar" style=${{ marginTop: '12px' }}>
                            <button className="mm-btn" disabled=${page <= 1} onClick=${function () { setPage(page - 1); }}>${t('list.prev')}</button>
                            <span className="mm-hint">${t('list.page_of', { page: page, pages: pages || 1 })}</span>
                            <button className="mm-btn" disabled=${page >= pages} onClick=${function () { setPage(page + 1); }}>${t('list.next')}</button>
                        </div>
                    </div>
                `}
            </div>
        `;
    }

    var COMMENT_OPEN = [
        { value: 'open', label: t('comment.open') },
        { value: 'closed', label: t('comment.closed') }
    ];

    function emptySeo() {
        return { title: '', description: '', focus: '', canonical: '', noindex: '0', nofollow: '0', og_title: '', og_description: '', og_image: '', faq: '', howto: '', queries: '' };
    }

    function TinyBox(props) {
        var _s = useState(!!props.active), started = _s[0], setStarted = _s[1];
        useEffect(function () {
            if (props.active) setStarted(true);
        }, [props.active]);
        useEffect(function () {
            if (!started || !props.ready) return;
            var Tiny = window.MegaMainTiny;
            if (Tiny) Tiny.mount(props.id, props.value || '', props.height || 420, !!props.compact);
            return function () {
                if (window.MegaMainTiny) window.MegaMainTiny.unmount(props.id);
            };
        }, [props.id, props.ready, started]);
        return html`<div className=${'mm-tinymce-wrap' + (props.compact ? ' is-compact' : '')}><textarea id=${props.id} className="mm-textarea" defaultValue=${props.value || ''}></textarea></div>`;
    }

    function Editor(props) {
        var id = props.route.id || 0;
        var type = props.route.post_type || 'post';
        var _a = useState({ title: '', content: '', excerpt: '', status: 'draft', type: type, date: '', slug: '', comment_status: 'open', seo: emptySeo() }), form = _a[0], setForm = _a[1];
        var _b = useState(''), err = _b[0], setErr = _b[1];
        var _c = useState('content'), tab = _c[0], setTab = _c[1];
        var _d = useState(!id), ready = _d[0], setReady = _d[1];
        var formRef = useRef(form);
        formRef.current = form;
        var megao = !!(boot.editor && boot.editor.megao) || !!(window.MegaMainEditor && window.MegaMainEditor.megao);
        var _g = useState((boot.pageBuilder && boot.pageBuilder.id) || 'none'), builderId = _g[0], setBuilderId = _g[1];
        var _h = useState((boot.pageBuilder && boot.pageBuilder.label) || ''), builderLabel = _h[0], setBuilderLabel = _h[1];
        var _i = useState(''), builderUrl = _i[0], setBuilderUrl = _i[1];
        var _j = useState(null), tran = _j[0], setTran = _j[1];
        var _k = useState(false), tranBusy = _k[0], setTranBusy = _k[1];
        var useBuilder = type === 'page' && builderId && builderId !== 'none';

        function pullEditors(current) {
            var next = Object.assign({}, current, { seo: Object.assign({}, current.seo || emptySeo()) });
            var Tiny = window.MegaMainTiny;
            if (!Tiny) return next;
            if (window.tinymce && tinymce.get('mm-content')) next.content = Tiny.get('mm-content');
            if (window.tinymce && tinymce.get('mm-excerpt')) next.excerpt = Tiny.get('mm-excerpt');
            if (window.tinymce && tinymce.get('mm-seo-description')) {
                var desc = Tiny.get('mm-seo-description');
                if (megao) next.seo.description = desc;
                else next.excerpt = desc;
            }
            if (window.tinymce && tinymce.get('mm-seo-faq')) next.seo.faq = Tiny.get('mm-seo-faq');
            if (window.tinymce && tinymce.get('mm-seo-howto')) next.seo.howto = Tiny.get('mm-seo-howto');
            return next;
        }

        useEffect(function () {
            if (!id) {
                setForm({ title: '', content: '', excerpt: '', status: 'draft', type: type, date: '', slug: '', comment_status: 'open', seo: emptySeo() });
                setTran(null);
                setReady(true);
                return;
            }
            setReady(false);
            Api.get('posts/' + id).then(function (res) {
                if (res.type && res.type !== 'post' && res.type !== 'page') {
                    props.go(adminUrl('post.php', { post: id, action: 'edit' }), { screen: 'classic', url: adminUrl('post.php', { post: id, action: 'edit' }) });
                    return;
                }
                setForm({
                    title: res.title || '',
                    content: res.content || '',
                    excerpt: res.excerpt || '',
                    status: res.status || 'draft',
                    type: res.type || type,
                    date: UI.latinDigits(res.date || ''),
                    slug: res.slug || '',
                    comment_status: res.comment_status || 'open',
                    seo: Object.assign(emptySeo(), res.seo || {})
                });
                if (res.builder) {
                    setBuilderId(res.builder.id || 'none');
                    setBuilderLabel(res.builder.label || '');
                    setBuilderUrl(res.builder.url || '');
                }
                setTran(res.megatran || null);
                setReady(true);
            }).catch(function (e) { setErr(e.message); setReady(true); });
        }, [id]);

        function changeTab(next) {
            setForm(pullEditors(formRef.current));
            setTab(next);
            window.setTimeout(function () {
                if (!window.tinymce) return;
                tinymce.editors.forEach(function (ed) {
                    try { ed.fire('ResizeEditor'); } catch (e) {}
                });
            }, 30);
        }

        function save(nextStatus, openBuilder) {
            var payload = pullEditors(formRef.current);
            payload.status = nextStatus || payload.status;
            payload.type = payload.type || type;
            if (useBuilder) {
                payload.keep_content = '1';
                delete payload.content;
            }
            setForm(payload);
            var req = id ? Api.post('posts/' + id, payload) : Api.post('posts', payload);
            req.then(function (res) {
                props.notify(t('editor.saved'));
                if (res.megatran) setTran(res.megatran);
                var nextUrl = res.builder && res.builder.url ? res.builder.url : builderUrl;
                if (openBuilder && nextUrl) {
                    window.location.href = Api.sameOrigin(nextUrl);
                    return;
                }
                if (!id) props.go(Api.sameOrigin(res.edit), { screen: 'editor', id: res.id, post_type: res.type || type });
            }).catch(function (e) { setErr(e.message); });
        }

        function setSeo(key, value) {
            var seo = Object.assign({}, form.seo || emptySeo());
            seo[key] = value;
            setForm(Object.assign({}, form, { seo: seo }));
        }

        return html`
            <div>
                <div className="mm-page-title">
                    <h1>${id ? t('editor.edit') : t('list.add')} ${type === 'page' ? t('editor.page') : t('editor.post')}</h1>
                    <div className="mm-toolbar">
                        <button className="mm-btn" onClick=${function () { save('draft'); }}>${t('status.draft')}</button>
                        <button className="mm-btn mm-btn-primary" onClick=${function () { save('publish'); }}>${t('editor.publish')}</button>
                    </div>
                </div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-tabs">
                    <button type="button" className=${'mm-tab' + (tab === 'content' ? ' is-active' : '')} onClick=${function () { changeTab('content'); }}>${t('editor.content')}</button>
                    <button type="button" className=${'mm-tab' + (tab === 'seo' ? ' is-active' : '')} onClick=${function () { changeTab('seo'); }}>${t('editor.seo')}</button>
                    <button type="button" className=${'mm-tab' + (tab === 'display' ? ' is-active' : '')} onClick=${function () { changeTab('display'); }}>${t('editor.display')}</button>
                </div>
                ${!ready ? html`<div className="mm-card">${t('editor.loading')}</div>` : html`
                <div className="mm-card mm-form">
                    ${id && tran && tran.flags && tran.flags.length ? html`
                        <div className="mm-tran-box">
                            <div className="mm-tran-head">
                                <strong>${t('tran.language')}:</strong> ${tran.language_name || tran.language}
                                <button type="button" className="mm-btn" onClick=${function () { props.go(Api.sameOrigin(tran.editor_url), { screen: 'classic', url: tran.editor_url }); }}>${t('tran.open')}</button>
                            </div>
                            <${TranFlags} info=${tran} busy=${tranBusy} onPick=${function (flag) {
                                openTranslation({
                                    type: type,
                                    go: props.go,
                                    create: function (picked) {
                                        setTranBusy(true);
                                        Api.post('megatran/posts/' + id, { lang: picked.code }).then(function (res) {
                                            setTranBusy(false);
                                            props.notify(t('tran.created'));
                                            props.go(Api.sameOrigin(res.edit), { screen: 'editor', id: res.id, post_type: res.type || type });
                                        }).catch(function (e) { setTranBusy(false); setErr(e.message); });
                                    }
                                }, flag, 'post');
                            }} />
                        </div>
                    ` : null}
                    <div className="mm-form" style=${{ display: tab === 'content' ? 'grid' : 'none' }}>
                        <label>${t('col.title')}<input className="mm-input" value=${form.title} onInput=${function (e) { setForm(Object.assign({}, form, { title: e.target.value })); }} /></label>
                        ${useBuilder ? html`
                            <div className="mm-builder-box">
                                <div className="mm-hint">${t('builder.hint', { builder: builderLabel || t('builder.fallback') })}</div>
                                <button type="button" className="mm-btn mm-btn-primary" onClick=${function () { save(form.status || 'draft', true); }}>${t('builder.use')}</button>
                            </div>
                        ` : html`<label>${t('editor.body')}<${TinyBox} id="mm-content" value=${form.content} height=${420} ready=${ready} active=${tab === 'content'} /></label>`}
                        <label>${t('editor.excerpt')}<${TinyBox} id="mm-excerpt" value=${form.excerpt} height=${160} ready=${ready} active=${tab === 'content'} compact=${true} /></label>
                    </div>
                    <div className="mm-form" style=${{ display: tab === 'seo' ? 'grid' : 'none' }}>
                        ${megao ? html`<div className="mm-seo-note">${t('editor.seo_megao')}</div>` : html`<div className="mm-seo-note">${t('editor.seo_fallback')}</div>`}
                        <label>${t('editor.seo_title')}<input className="mm-input" value=${megao ? (form.seo.title || '') : form.title} onInput=${function (e) { megao ? setSeo('title', e.target.value) : setForm(Object.assign({}, form, { title: e.target.value })); }} /></label>
                        <label>${t('editor.seo_desc')}<${TinyBox} id="mm-seo-description" value=${megao ? (form.seo.description || '') : form.excerpt} height=${160} ready=${ready} active=${tab === 'seo'} compact=${true} /></label>
                        ${megao ? html`
                            <label>${t('editor.focus')}<input className="mm-input" value=${form.seo.focus || ''} onInput=${function (e) { setSeo('focus', e.target.value); }} /></label>
                            <label>${t('editor.canonical')}<input className="mm-input" value=${form.seo.canonical || ''} onInput=${function (e) { setSeo('canonical', e.target.value); }} /></label>
                            <label>${t('editor.og_title')}<input className="mm-input" value=${form.seo.og_title || ''} onInput=${function (e) { setSeo('og_title', e.target.value); }} /></label>
                            <label>${t('editor.og_desc')}<textarea className="mm-textarea" style=${{ minHeight: '90px' }} value=${form.seo.og_description || ''} onInput=${function (e) { setSeo('og_description', e.target.value); }}></textarea></label>
                            <label>${t('editor.og_image')}<input className="mm-input" value=${form.seo.og_image || ''} onInput=${function (e) { setSeo('og_image', e.target.value); }} /></label>
                            <label>${t('editor.faq')}<${TinyBox} id="mm-seo-faq" value=${form.seo.faq || ''} height=${160} ready=${ready} active=${tab === 'seo'} compact=${true} /></label>
                            <label>${t('editor.howto')}<${TinyBox} id="mm-seo-howto" value=${form.seo.howto || ''} height=${160} ready=${ready} active=${tab === 'seo'} compact=${true} /></label>
                            <label>${t('editor.queries')}<textarea className="mm-textarea" style=${{ minHeight: '90px' }} value=${form.seo.queries || ''} onInput=${function (e) { setSeo('queries', e.target.value); }}></textarea></label>
                            <label><input type="checkbox" checked=${form.seo.noindex === '1'} onChange=${function (e) { setSeo('noindex', e.target.checked ? '1' : '0'); }} /> ${t('editor.noindex')}</label>
                            <label><input type="checkbox" checked=${form.seo.nofollow === '1'} onChange=${function (e) { setSeo('nofollow', e.target.checked ? '1' : '0'); }} /> ${t('editor.nofollow')}</label>
                        ` : null}
                    </div>
                    <div className="mm-form" style=${{ display: tab === 'display' ? 'grid' : 'none' }}>
                        <label>${t('col.status')}<${UI.SearchSelect} value=${form.status} options=${saveStatus()} onChange=${function (v) { setForm(Object.assign({}, form, { status: v })); }} /></label>
                        <label>${t('col.date')}<${UI.DatePicker} value=${form.date} onChange=${function (v) { setForm(Object.assign({}, form, { date: v })); }} /></label>
                        <label>${t('col.slug')}<input className="mm-input" value=${form.slug} onInput=${function (e) { setForm(Object.assign({}, form, { slug: e.target.value })); }} /></label>
                        <label>${t('dash.comment')}<${UI.SearchSelect} value=${form.comment_status} options=${commentOpen()} onChange=${function (v) { setForm(Object.assign({}, form, { comment_status: v })); }} /></label>
                        ${id ? html`<button className="mm-btn mm-btn-danger" onClick=${function () {
                            if (!window.confirm(t('editor.trash_confirm'))) return;
                            Api.del('posts/' + id).then(function () {
                                props.notify(t('editor.trashed'));
                                props.go(adminUrl(type === 'page' ? 'edit.php' : 'edit.php', type === 'page' ? { post_type: 'page' } : null), { screen: type === 'page' ? 'pages' : 'posts', post_type: type });
                            }).catch(function (e) { setErr(e.message); });
                        }}>${t('editor.trash')}</button>` : null}
                    </div>
                </div>`}
            </div>
        `;
    }

    function Media(props) {
        var _a = useState([]), items = _a[0], setItems = _a[1];
        var _b = useState(''), err = _b[0], setErr = _b[1];
        function load() {
            Api.get('media').then(function (res) { setItems(res.items || []); }).catch(function (e) { setErr(e.message); });
        }
        useEffect(load, []);
        return html`
            <div>
                <div className="mm-page-title"><h1>${t('dash.media')}</h1></div>
                <div className="mm-card" style=${{ marginBottom: '10px' }}>
                    <input type="file" onChange=${function (e) {
                        var file = e.target.files && e.target.files[0];
                        if (!file) return;
                        Api.upload(file).then(function () { props.notify(t('media.uploaded')); load(); }).catch(function (err2) { setErr(err2.message); });
                    }} />
                </div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-media-grid">
                    ${items.map(function (item) {
                        return html`<div className="mm-media-item" key=${item.id}>
                            <img src=${item.thumb} alt="" />
                            <div>
                                <div>${item.title}</div>
                                <button className="mm-btn mm-btn-danger" style=${{ marginTop: '6px' }} onClick=${function () {
                                    Api.del('media/' + item.id).then(function () { props.notify(t('media.deleted')); load(); }).catch(function (e) { setErr(e.message); });
                                }}>${t('editor.delete')}</button>
                            </div>
                        </div>`;
                    })}
                </div>
            </div>
        `;
    }

    function Comments(props) {
        var _a = useState([]), items = _a[0], setItems = _a[1];
        var _b = useState('all'), status = _b[0], setStatus = _b[1];
        var _c = useState(''), err = _c[0], setErr = _c[1];
        function load() {
            Api.get('comments?status=' + encodeURIComponent(status)).then(function (res) { setItems(res.items || []); }).catch(function (e) { setErr(e.message); });
        }
        useEffect(load, [status]);
        function act(id, action) {
            Api.post('comments/' + id, { action: action }).then(function () { props.notify(t('comments.done')); load(); }).catch(function (e) { setErr(e.message); });
        }
        return html`
            <div>
                <div className="mm-page-title"><h1>${t('dash.comments')}</h1></div>
                <div className="mm-toolbar" style=${{ maxWidth: '240px' }}><${UI.SearchSelect} value=${status} options=${commentStatus()} onChange=${setStatus} /></div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-card">
                    ${items.length ? items.map(function (c) {
                        return html`<div key=${c.id} style=${{ padding: '8px 0', borderBottom: '1px solid var(--mm-line)' }}>
                            <div><strong>${c.author}</strong> ${t('comments.on')} ${c.post_title} <${UI.Badge} status=${c.status} /></div>
                            <div className="mm-hint">${c.date}</div>
                            <p>${c.content}</p>
                            <div className="mm-toolbar">
                                <button className="mm-btn" onClick=${function () { act(c.id, 'approve'); }}>${t('comments.approve')}</button>
                                <button className="mm-btn" onClick=${function () { act(c.id, 'hold'); }}>${t('dash.pending')}</button>
                                <button className="mm-btn" onClick=${function () { act(c.id, 'spam'); }}>${t('comment.spam')}</button>
                                <button className="mm-btn mm-btn-danger" onClick=${function () { act(c.id, 'trash'); }}>${t('editor.delete')}</button>
                            </div>
                        </div>`;
                    }) : html`<div className="mm-empty">${t('dash.no_comments')}</div>`}
                </div>
            </div>
        `;
    }

    function Users(props) {
        var _a = useState([]), items = _a[0], setItems = _a[1];
        var _b = useState(''), search = _b[0], setSearch = _b[1];
        var _c = useState(''), err = _c[0], setErr = _c[1];
        function load() {
            Api.get('users?search=' + encodeURIComponent(search)).then(function (res) { setItems(res.items || []); }).catch(function (e) { setErr(e.message); });
        }
        useEffect(load, []);
        return html`
            <div>
                <div className="mm-page-title">
                    <h1>${t('dash.users')}</h1>
                    <button className="mm-btn mm-btn-primary" onClick=${function () { props.go(adminUrl('user-new.php'), { screen: 'user', id: 0 }); }}>${t('users.new')}</button>
                </div>
                <div className="mm-toolbar">
                    <input className="mm-input" style=${{ maxWidth: '240px' }} value=${search} placeholder=${t('list.search')} onInput=${function (e) { setSearch(e.target.value); }} />
                    <button className="mm-btn" onClick=${load}>${t('list.search')}</button>
                </div>
                ${err ? html`<div className="mm-card">${err}</div>` : html`
                    <div className="mm-card">
                        <${SimpleTable}
                            rows=${items}
                            cols=${[{ key: 'name', label: t('col.name') }, { key: 'username', label: t('col.username') }, { key: 'email', label: t('col.email') }, { key: 'role', label: t('col.role') }]}
                            onRow=${function (row) { props.go(adminUrl('user-edit.php', { user_id: row.id }), { screen: 'user', id: row.id }); }}
                        />
                    </div>
                `}
            </div>
        `;
    }

    function UserForm(props) {
        var id = props.route.screen === 'profile' ? (boot.user && boot.user.id) : (props.route.id || 0);
        var isProfile = props.route.screen === 'profile';
        var _a = useState({ username: '', name: '', email: '', role: 'subscriber', password: '' }), form = _a[0], setForm = _a[1];
        var _b = useState(''), err = _b[0], setErr = _b[1];
        useEffect(function () {
            if (!id) return;
            Api.get(isProfile ? 'profile' : ('users/' + id)).then(function (res) {
                setForm({ username: res.username, name: res.name, email: res.email, role: res.role, password: '' });
            }).catch(function (e) { setErr(e.message); });
        }, [id]);
        function save() {
            var path = isProfile ? 'profile' : (id ? 'users/' + id : 'users');
            Api.post(path, form).then(function () { props.notify(t('editor.saved')); }).catch(function (e) { setErr(e.message); });
        }
        return html`
            <div>
                <div className="mm-page-title"><h1>${isProfile ? t('users.profile') : (id ? t('users.edit') : t('users.new'))}</h1></div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-card mm-form">
                    ${!id ? html`<label>${t('col.username')}<input className="mm-input" value=${form.username} onInput=${function (e) { setForm(Object.assign({}, form, { username: e.target.value })); }} /></label>` : null}
                    <label>${t('users.display_name')}<input className="mm-input" value=${form.name} onInput=${function (e) { setForm(Object.assign({}, form, { name: e.target.value })); }} /></label>
                    <label>${t('col.email')}<input className="mm-input" value=${form.email} onInput=${function (e) { setForm(Object.assign({}, form, { email: e.target.value })); }} /></label>
                    ${!isProfile ? html`<label>${t('col.role')}<${UI.SearchSelect} value=${form.role} options=${props.roles} onChange=${function (v) { setForm(Object.assign({}, form, { role: v })); }} /></label>` : null}
                    <label>${t('users.password')}<input className="mm-input" type="password" value=${form.password} onInput=${function (e) { setForm(Object.assign({}, form, { password: e.target.value })); }} /></label>
                    <button className="mm-btn mm-btn-primary" onClick=${save}>${t('users.save')}</button>
                </div>
            </div>
        `;
    }

    function Plugins(props) {
        var _a = useState([]), items = _a[0], setItems = _a[1];
        var _b = useState(''), q = _b[0], setQ = _b[1];
        var _c = useState(''), err = _c[0], setErr = _c[1];
        function load() { Api.get('plugins').then(function (res) { setItems(res.items || []); }).catch(function (e) { setErr(e.message); }); }
        useEffect(load, []);
        var filtered = items.filter(function (p) { return UI.normalize(p.name + ' ' + p.file).indexOf(UI.normalize(q)) !== -1; });
        return html`
            <div>
                <div className="mm-page-title"><h1>${t('plugins.title')}</h1></div>
                <div className="mm-toolbar"><input className="mm-input" style=${{ maxWidth: '260px' }} value=${q} placeholder=${t('plugins.search')} onInput=${function (e) { setQ(e.target.value); }} /></div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-card">
                    ${filtered.map(function (p) {
                        return html`<div key=${p.file} style=${{ display: 'flex', justifyContent: 'space-between', gap: '10px', padding: '8px 0', borderBottom: '1px solid var(--mm-line)' }}>
                            <div>
                                <strong>${p.name}</strong> <${UI.Badge} status=${p.active ? 'active' : 'draft'} label=${p.active ? t('plugins.active') : t('plugins.inactive')} />
                                ${p.update ? html`<${UI.Badge} status="pending" label=${t('plugins.update', { version: p.update })} />` : null}
                                <div className="mm-hint">${t('plugins.version', { version: p.version || '—' })}${p.author ? ' · ' + p.author : ''}</div>
                                <div className="mm-hint">${p.description}</div>
                                ${(p.links || []).length ? html`<div className="mm-toolbar" style=${{ marginTop: '8px' }}>${(p.links || []).map(function (link) {
                                    return link.url ? html`<a className="mm-btn" key=${link.id} href=${Api.sameOrigin(link.url)}>${link.label}</a>` : null;
                                })}</div>` : null}
                            </div>
                            <div className="mm-toolbar">
                                ${p.update ? html`<button className="mm-btn mm-btn-primary" onClick=${function () {
                                    Api.post('updates/run', { type: 'plugin', id: p.file }).then(function () { props.notify(t('plugins.updated')); load(); }).catch(function (e) { setErr(e.message); });
                                }}>${t('app.updates')}</button>` : null}
                                <button className="mm-btn" onClick=${function () {
                                    Api.post('plugins/toggle', { file: p.file, active: !p.active }).then(function () { props.notify(t('plugins.toggled')); load(); }).catch(function (e) { setErr(e.message); });
                                }}>${p.active ? t('plugins.inactive') : t('plugins.active')}</button>
                            </div>
                        </div>`;
                    })}
                </div>
            </div>
        `;
    }

    function Themes(props) {
        var _a = useState([]), items = _a[0], setItems = _a[1];
        var _b = useState(''), err = _b[0], setErr = _b[1];
        function load() { Api.get('themes').then(function (res) { setItems(res.items || []); }).catch(function (e) { setErr(e.message); }); }
        useEffect(load, []);
        return html`
            <div>
                <div className="mm-page-title"><h1>${t('themes.title')}</h1></div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-grid">
                    ${items.map(function (theme) {
                        return html`<div className="mm-card" key=${theme.stylesheet}>
                            ${theme.screenshot ? html`<img src=${theme.screenshot} alt="" style=${{ width: '100%', borderRadius: '12px', marginBottom: '10px' }} />` : null}
                            <strong>${theme.name}</strong>
                            <div className="mm-hint">${t('themes.meta', { author: theme.author, version: theme.version })}</div>
                            ${theme.update ? html`<div className="mm-badge warn" style=${{ marginTop: '8px' }}>${t('plugins.update', { version: theme.update })}</div>` : null}
                            <div className="mm-toolbar" style=${{ marginTop: '10px' }}>
                                ${theme.active ? html`<div className="mm-badge ok">${t('plugins.active')}</div>` : html`<button className="mm-btn mm-btn-primary" onClick=${function () {
                                    Api.post('themes/activate', { stylesheet: theme.stylesheet }).then(function () { props.notify(t('themes.activated')); load(); }).catch(function (e) { setErr(e.message); });
                                }}>${t('themes.activate')}</button>`}
                                ${theme.update ? html`<button className="mm-btn" onClick=${function () {
                                    Api.post('updates/run', { type: 'theme', id: theme.stylesheet }).then(function () { props.notify(t('themes.updated')); load(); }).catch(function (e) { setErr(e.message); });
                                }}>${t('app.updates')}</button>` : null}
                            </div>
                        </div>`;
                    })}
                </div>
            </div>
        `;
    }

    function Settings(props) {
        var _a = useState(null), form = _a[0], setForm = _a[1];
        var _b = useState(''), err = _b[0], setErr = _b[1];
        useEffect(function () {
            Api.get('settings').then(setForm).catch(function (e) { setErr(e.message); });
        }, []);
        if (err) return html`<div className="mm-card">${err}</div>`;
        if (!form) return html`<div className="mm-card">${t('settings.loading')}</div>`;
        function set(key, value) { setForm(Object.assign({}, form, (function () { var n = {}; n[key] = value; return n; })())); }
        return html`
            <div>
                <div className="mm-page-title"><h1>${t('settings.title')}</h1></div>
                <div className="mm-card mm-form">
                    <label>${t('settings.site_name')}<input className="mm-input" value=${form.blogname || ''} onInput=${function (e) { set('blogname', e.target.value); }} /></label>
                    <label>${t('settings.tagline')}<input className="mm-input" value=${form.blogdescription || ''} onInput=${function (e) { set('blogdescription', e.target.value); }} /></label>
                    <label>${t('settings.admin_email')}<input className="mm-input" value=${form.admin_email || ''} onInput=${function (e) { set('admin_email', e.target.value); }} /></label>
                    <label>${t('settings.home')}<input className="mm-input" value=${form.home || ''} onInput=${function (e) { set('home', e.target.value); }} /></label>
                    <label>${t('settings.siteurl')}<input className="mm-input" value=${form.siteurl || ''} readOnly /></label>
                    <label>${t('settings.language')}<${UI.SearchSelect} value=${form.WPLANG || ''} options=${form.language_choices || []} onChange=${function (v) { set('WPLANG', v); }} /></label>
                    <label>${t('settings.timezone')}<${UI.SearchSelect} value=${form.timezone_string || ''} options=${form.timezone_choices || []} onChange=${function (v) { set('timezone_string', v); }} /></label>
                    <label>${t('settings.date_format')}<input className="mm-input" value=${form.date_format || ''} onInput=${function (e) { set('date_format', e.target.value); }} /></label>
                    <label>${t('settings.posts_per_page')}<input className="mm-input" value=${form.posts_per_page || 10} onInput=${function (e) { set('posts_per_page', e.target.value); }} /></label>
                    <label>${t('settings.front')}<${UI.SearchSelect} value=${form.show_on_front || 'posts'} options=${[{ value: 'posts', label: t('dash.recent_posts') }, { value: 'page', label: t('settings.static') }]} onChange=${function (v) { set('show_on_front', v); }} /></label>
                    <label>${t('settings.front_page')}<${UI.SearchSelect} value=${String(form.page_on_front || 0)} options=${form.page_choices || []} onChange=${function (v) { set('page_on_front', v); }} /></label>
                    <label>${t('settings.posts_page')}<${UI.SearchSelect} value=${String(form.page_for_posts || 0)} options=${form.page_choices || []} onChange=${function (v) { set('page_for_posts', v); }} /></label>
                    <label>${t('settings.default_role')}<${UI.SearchSelect} value=${form.default_role || 'subscriber'} options=${form.role_choices || []} onChange=${function (v) { set('default_role', v); }} /></label>
                    <label><input type="checkbox" checked=${!!Number(form.users_can_register)} onChange=${function (e) { set('users_can_register', e.target.checked ? 1 : 0); }} /> ${t('settings.register')}</label>
                    <label>${t('settings.comment_default')}<${UI.SearchSelect} value=${form.default_comment_status || 'open'} options=${[{ value: 'open', label: t('comment.open') }, { value: 'closed', label: t('comment.closed') }]} onChange=${function (v) { set('default_comment_status', v); }} /></label>
                    <label><input type="checkbox" checked=${!!Number(form.comment_moderation)} onChange=${function (e) { set('comment_moderation', e.target.checked ? 1 : 0); }} /> ${t('settings.moderate')}</label>
                    <button className="mm-btn mm-btn-primary" onClick=${function () {
                        Api.post('settings', form).then(function (res) { setForm(res); props.notify(t('settings.saved')); }).catch(function (e) { setErr(e.message); });
                    }}>${t('users.save')}</button>
                </div>
            </div>
        `;
    }

    function Terms(props) {
        var tax = props.taxonomy || 'category';
        var _a = useState([]), items = _a[0], setItems = _a[1];
        var _b = useState(''), name = _b[0], setName = _b[1];
        var _c = useState(''), err = _c[0], setErr = _c[1];
        var _d = useState(false), busy = _d[0], setBusy = _d[1];
        function load() { Api.get('terms?taxonomy=' + encodeURIComponent(tax)).then(function (res) { setItems(res.items || []); }).catch(function (e) { setErr(e.message); }); }
        useEffect(load, [tax]);
        var hasTran = items.some(function (item) { return item.megatran && item.megatran.flags && item.megatran.flags.length; });
        return html`
            <div>
                <div className="mm-page-title"><h1>${tax === 'post_tag' ? t('terms.tags') : t('terms.categories')}</h1></div>
                <div className="mm-toolbar">
                    <input className="mm-input" style=${{ maxWidth: '240px' }} value=${name} placeholder=${t('terms.new')} onInput=${function (e) { setName(e.target.value); }} />
                    <button className="mm-btn mm-btn-primary" onClick=${function () {
                        Api.post('terms', { taxonomy: tax, name: name }).then(function () { setName(''); props.notify(t('terms.added')); load(); }).catch(function (e) { setErr(e.message); });
                    }}>${t('list.add')}</button>
                </div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-card">
                    <${SimpleTable} rows=${items} cols=${[{ key: 'name', label: t('col.name') }, { key: 'slug', label: t('col.slug') }, { key: 'count', label: t('col.count') }].concat(hasTran ? [{ key: 'megatran', label: t('tran.translations'), render: function (row) {
                        return html`<${TranFlags} info=${row.megatran} busy=${busy} onPick=${function (flag) {
                            openTranslation({
                                go: props.go,
                                create: function (picked) {
                                    setBusy(true);
                                    Api.post('megatran/terms/' + row.id, { lang: picked.code, taxonomy: tax }).then(function (res) {
                                        setBusy(false);
                                        props.notify(t('tran.created'));
                                        if (res.edit) props.go(Api.sameOrigin(res.edit), { screen: 'classic', url: res.edit });
                                        else load();
                                    }).catch(function (e) { setBusy(false); setErr(e.message); });
                                }
                            }, flag, 'term');
                        } } />`;
                    } }] : [])} />
                </div>
            </div>
        `;
    }

    function Updates(props) {
        var _a = useState(null), data = _a[0], setData = _a[1];
        var _b = useState(''), err = _b[0], setErr = _b[1];
        function load() { Api.get('updates').then(setData).catch(function (e) { setErr(e.message); }); }
        useEffect(load, []);
        function run(type, id) {
            Api.post('updates/run', { type: type, id: id }).then(function () { props.notify(t('updates.done')); load(); }).catch(function (e) { setErr(e.message); });
        }
        if (err) return html`<div className="mm-card">${err}</div>`;
        if (!data) return html`<div className="mm-card">${t('updates.checking')}</div>`;
        var groups = [
            { title: t('app.brand'), rows: data.megamain && data.megamain.update_available ? [{ id: 'megamain', name: t('app.brand'), current: data.megamain.current, new: data.megamain.remote, type: 'megamain' }] : [] },
            { title: t('updates.wordpress'), rows: data.core || [] },
            { title: t('plugins.title'), rows: data.plugins || [] },
            { title: t('themes.title'), rows: data.themes || [] }
        ];
        return html`
            <div>
                <div className="mm-page-title">
                    <h1>${t('updates.title')}</h1>
                    <button className="mm-btn" onClick=${function () {
                        Api.post('updates/check', {}).then(setData).catch(function (e) { setErr(e.message); });
                    }}>${t('updates.recheck')}</button>
                </div>
                <div className="mm-card" style=${{ marginBottom: '10px' }}>
                    <div>${t('updates.current', { version: data.megamain && data.megamain.current })}</div>
                    <div className="mm-hint">${t('updates.git', { version: (data.megamain && data.megamain.remote) || t('updates.unknown') })}</div>
                    <div className="mm-hint">${t('updates.checked', { time: (data.megamain && data.megamain.checked_at) || '—' })}</div>
                </div>
                ${groups.map(function (group) {
                    return html`<div className="mm-card" style=${{ marginBottom: '10px' }} key=${group.title}>
                        <h3>${group.title}</h3>
                        ${group.rows.length ? group.rows.map(function (row) {
                            return html`<div key=${row.id} style=${{ display: 'flex', justifyContent: 'space-between', gap: '10px', padding: '8px 0', borderBottom: '1px solid var(--mm-line)' }}>
                                <div><strong>${row.name}</strong><div className="mm-hint">${row.current} ← ${row.new}</div></div>
                                <button className="mm-btn mm-btn-primary" onClick=${function () { run(row.type, row.id); }}>${t('app.updates')}</button>
                            </div>`;
                        }) : html`<div className="mm-empty">${t('updates.none')}</div>`}
                    </div>`;
                })}
            </div>
        `;
    }

    function flagChecked(value) {
        return value === '1' || value === 1 || value === true;
    }

    function ColorField(props) {
        return html`
            <label>${props.label}
                <${UI.ColorPicker} value=${props.value || '#000000'} onChange=${props.onChange} />
            </label>
        `;
    }

    function lookPrefix(mode) {
        return mode === 'dark' ? 'dark_' : 'light_';
    }

    function applyLookPreview(form, mode) {
        var root = document.documentElement;
        var prefix = lookPrefix(mode);
        var map = {
            '--mm-bg': prefix + 'bg',
            '--mm-card': prefix + 'card',
            '--mm-text': prefix + 'text',
            '--mm-muted': prefix + 'muted',
            '--mm-sidebar': prefix + 'sidebar',
            '--mm-header': prefix + 'header',
            '--mm-line': prefix + 'line',
            '--mm-link': prefix + 'link',
            '--mm-link-hover': prefix + 'link_hover',
            '--mm-input-bg': prefix + 'input_bg',
            '--mm-input-text': prefix + 'input_text',
            '--mm-input-border': prefix + 'input_border',
            '--mm-btn-bg': prefix + 'btn_bg',
            '--mm-btn-text': prefix + 'btn_text',
            '--mm-btn-border': prefix + 'btn_border',
            '--mm-btn-primary': prefix + 'btn_primary_bg',
            '--mm-btn-primary-text': prefix + 'btn_primary_text',
            '--mm-btn-danger': prefix + 'btn_danger_bg',
            '--mm-btn-danger-text': prefix + 'btn_danger_text',
            '--mm-brand': 'brand_color',
            '--mm-success': 'success_color',
            '--mm-danger': 'danger_color',
            '--mm-warn': 'warn_color'
        };
        Object.keys(map).forEach(function (cssKey) {
            if (form[map[cssKey]]) root.style.setProperty(cssKey, form[map[cssKey]]);
        });
        root.style.setProperty('--mm-radius', (parseInt(form.radius, 10) || 0) + 'px');
        root.style.setProperty('--mm-radius-btn', (parseInt(form.radius_btn, 10) || 0) + 'px');
        root.style.setProperty('--mm-radius-input', (parseInt(form.radius_input, 10) || 0) + 'px');
        root.style.setProperty('--mm-border-w', (parseInt(form.border_width, 10) || 0) + 'px');
        root.style.setProperty('--mm-sidebar-w', (parseInt(form.sidebar_width, 10) || 290) + 'px');
        root.style.setProperty('--mm-link-decoration', flagChecked(form.link_underline) ? 'underline' : 'none');
        root.classList.toggle('dark', mode === 'dark');
    }

    function clearLookPreview() {
        var root = document.documentElement;
        [
            '--mm-bg', '--mm-card', '--mm-text', '--mm-muted', '--mm-sidebar', '--mm-header', '--mm-line',
            '--mm-link', '--mm-link-hover', '--mm-input-bg', '--mm-input-text', '--mm-input-border',
            '--mm-btn-bg', '--mm-btn-text', '--mm-btn-border', '--mm-btn-primary', '--mm-btn-primary-text',
            '--mm-btn-danger', '--mm-btn-danger-text', '--mm-brand', '--mm-success', '--mm-danger', '--mm-warn',
            '--mm-radius', '--mm-radius-btn', '--mm-radius-input', '--mm-border-w', '--mm-sidebar-w', '--mm-link-decoration'
        ].forEach(function (key) { root.style.removeProperty(key); });
    }

    function MegaMainSettings(props) {
        var _a = useState(null), form = _a[0], setForm = _a[1];
        var _b = useState(null), status = _b[0], setStatus = _b[1];
        var _c = useState(''), err = _c[0], setErr = _c[1];
        var _d = useState([]), companions = _d[0], setCompanions = _d[1];
        var _e = useState('shell'), tab = _e[0], setTab = _e[1];
        var _f = useState(document.documentElement.classList.contains('dark') ? 'dark' : 'light'), lookMode = _f[0], setLookMode = _f[1];
        var _g = useState(''), token = _g[0], setToken = _g[1];
        useEffect(function () {
            Api.get('settings').then(setForm).catch(function (e) { setErr(e.message); });
            Api.get('megamain').then(setStatus).catch(function (e) { setErr(e.message); });
            Api.get('bootstrap').then(function (res) { setCompanions(res.companions || []); }).catch(function () { setCompanions([]); });
        }, []);
        useEffect(function () {
            if (tab === 'look' && form) applyLookPreview(form, lookMode);
            else {
                clearLookPreview();
                document.documentElement.classList.toggle('dark', initialDark());
            }
            return function () {
                clearLookPreview();
            };
        }, [tab, form, lookMode]);
        if (err) return html`<div className="mm-card">${err}</div>`;
        if (!form || !status) return html`<div className="mm-card">${t('shell.loading')}</div>`;
        function set(key, value) {
            var next = Object.assign({}, form);
            next[key] = value;
            if (key !== 'theme_preset' && (key.indexOf('light_') === 0 || key.indexOf('dark_') === 0 || key === 'brand_color' || key === 'success_color' || key === 'danger_color' || key === 'warn_color')) {
                next.theme_preset = 'custom';
            }
            setForm(next);
        }
        function applyPreset(preset) {
            setForm(Object.assign({}, form, preset.colors || {}, { theme_preset: preset.id }));
        }
        function color(key, label) {
            return html`<${ColorField} label=${label} value=${form[key]} onChange=${function (v) { set(key, v); }} />`;
        }
        var modePrefix = lookPrefix(lookMode);
        function flag(key, label) {
            return html`<label><input type="checkbox" checked=${flagChecked(form[key])} onChange=${function (e) { set(key, e.target.checked ? '1' : '0'); }} /> ${label}</label>`;
        }
        var disabled = form.disabled_modules || [];
        var tabs = [
            { id: 'shell', label: t('shell.tab.shell') },
            { id: 'look', label: t('shell.tab.look') },
            { id: 'menu', label: t('app.menu') },
            { id: 'header', label: t('shell.tab.header') },
            { id: 'modules', label: t('shell.tab.modules') },
            { id: 'updates', label: t('app.updates') },
            { id: 'companions', label: t('shell.tab.companions') }
        ];
        return html`
            <div>
                <div className="mm-page-title"><h1>${t('shell.title')}</h1></div>
                <div className="mm-tabs">
                    ${tabs.map(function (item) {
                        return html`<button type="button" className=${'mm-tab' + (tab === item.id ? ' is-active' : '')} onClick=${function () { setTab(item.id); }}>${item.label}</button>`;
                    })}
                </div>
                ${tab === 'shell' ? html`
                    <div className="mm-card mm-form">
                        ${flag('takeover', t('shell.takeover'))}
                        ${flag('auto_update', t('shell.auto_update'))}
                        ${flag('jalali', t('shell.jalali'))}
                        ${flag('show_version', t('shell.show_version'))}
                        <label>${t('shell.theme_mode')}
                            <${UI.SearchSelect} value=${form.theme_mode || 'remember'} options=${[
                                { value: 'remember', label: t('shell.remember') },
                                { value: 'light', label: t('shell.light') },
                                { value: 'dark', label: t('shell.dark') },
                                { value: 'system', label: t('shell.system') }
                            ]} onChange=${function (v) { set('theme_mode', v); }} />
                        </label>
                        <label>${t('shell.direction')}
                            <${UI.SearchSelect} value=${form.direction || 'auto'} options=${[
                                { value: 'auto', label: t('builder.auto') },
                                { value: 'rtl', label: t('shell.rtl') },
                                { value: 'ltr', label: t('shell.ltr') }
                            ]} onChange=${function (v) { set('direction', v); }} />
                        </label>
                        <label>${t('builder.primary')}
                            <${UI.SearchSelect} value=${form.page_builder || 'auto'} options=${form.builder_choices || [{ value: 'auto', label: t('builder.auto') }, { value: 'none', label: t('builder.none') }]} onChange=${function (v) { set('page_builder', v); }} />
                        </label>
                        <div className="mm-hint">${t('builder.help')}</div>
                        <div className="mm-hint">${t('shell.fonts')}</div>
                        <button className="mm-btn mm-btn-primary" onClick=${function () {
                            Api.post('settings', form).then(function () { props.notify(t('shell.saved')); window.location.reload(); }).catch(function (e) { setErr(e.message); });
                        }}>${t('users.save')}</button>
                    </div>
                ` : null}
                ${tab === 'look' ? html`
                    <div className="mm-card mm-form">
                        <div className="mm-look-section">
                            <h3>${t('look.themes')}</h3>
                            <div className="mm-presets">
                                ${(form.theme_presets || []).map(function (preset) {
                                    var colors = preset.colors || {};
                                    return html`<button type="button" className=${'mm-preset' + (form.theme_preset === preset.id ? ' is-active' : '')} onClick=${function () { applyPreset(preset); }}>
                                        <span className="mm-preset-swatches">
                                            <i style=${{ background: colors.brand_color }}></i>
                                            <i style=${{ background: colors.light_bg }}></i>
                                            <i style=${{ background: colors.light_card }}></i>
                                            <i style=${{ background: colors.dark_bg }}></i>
                                        </span>
                                        ${preset.label}
                                    </button>`;
                                })}
                            </div>
                            <label>${t('look.editing')}
                                <${UI.SearchSelect} value=${lookMode} options=${[
                                    { value: 'light', label: t('look.light_mode') },
                                    { value: 'dark', label: t('look.dark_mode') }
                                ]} onChange=${setLookMode} />
                            </label>
                        </div>
                        <div className="mm-look-section">
                            <h3>${t('look.brand_status')}</h3>
                            ${color('brand_color', t('look.brand'))}
                            ${color('success_color', t('look.success'))}
                            ${color('danger_color', t('look.danger'))}
                            ${color('warn_color', t('look.warn'))}
                        </div>
                        <div className="mm-look-section">
                            <h3>${t('look.surface')}</h3>
                            ${color(modePrefix + 'bg', t('look.bg'))}
                            ${color(modePrefix + 'card', t('look.card'))}
                            ${color(modePrefix + 'sidebar', t('look.sidebar'))}
                            ${color(modePrefix + 'header', t('look.header'))}
                            ${color(modePrefix + 'text', t('look.text'))}
                            ${color(modePrefix + 'muted', t('look.muted'))}
                        </div>
                        <div className="mm-look-section">
                            <h3>${t('look.link')}</h3>
                            ${color(modePrefix + 'link', t('look.link_color'))}
                            ${color(modePrefix + 'link_hover', t('look.link_hover'))}
                            ${flag('link_underline', t('look.link_underline'))}
                        </div>
                        <div className="mm-look-section">
                            <h3>${t('look.button')}</h3>
                            ${color(modePrefix + 'btn_bg', t('look.btn_bg'))}
                            ${color(modePrefix + 'btn_text', t('look.btn_text'))}
                            ${color(modePrefix + 'btn_border', t('look.btn_border'))}
                            ${color(modePrefix + 'btn_primary_bg', t('look.btn_primary_bg'))}
                            ${color(modePrefix + 'btn_primary_text', t('look.btn_primary_text'))}
                            ${color(modePrefix + 'btn_danger_bg', t('look.btn_danger_bg'))}
                            ${color(modePrefix + 'btn_danger_text', t('look.btn_danger_text'))}
                            <label>${t('look.radius_btn')}<input className="mm-input" type="number" min="0" max="40" value=${form.radius_btn} onInput=${function (e) { set('radius_btn', e.target.value); }} /></label>
                        </div>
                        <div className="mm-look-section">
                            <h3>${t('look.border')}</h3>
                            ${color(modePrefix + 'line', t('look.line'))}
                            ${color(modePrefix + 'input_bg', t('look.input_bg'))}
                            ${color(modePrefix + 'input_text', t('look.input_text'))}
                            ${color(modePrefix + 'input_border', t('look.input_border'))}
                            <label>${t('look.border_width')}<input className="mm-input" type="number" min="0" max="4" value=${form.border_width} onInput=${function (e) { set('border_width', e.target.value); }} /></label>
                            <label>${t('look.radius_input')}<input className="mm-input" type="number" min="0" max="40" value=${form.radius_input} onInput=${function (e) { set('radius_input', e.target.value); }} /></label>
                            <label>${t('look.radius')}<input className="mm-input" type="number" min="0" max="40" value=${form.radius} onInput=${function (e) { set('radius', e.target.value); }} /></label>
                            <label>${t('look.sidebar_width')}<input className="mm-input" type="number" min="220" max="380" value=${form.sidebar_width} onInput=${function (e) { set('sidebar_width', e.target.value); }} /></label>
                        </div>
                        <div className="mm-toolbar">
                            <button className="mm-btn" type="button">${t('look.sample')}</button>
                            <button className="mm-btn mm-btn-primary" type="button">${t('look.sample_primary')}</button>
                            <button className="mm-btn mm-btn-danger" type="button">${t('look.sample_danger')}</button>
                            <a href="#look-preview">${t('look.sample_link')}</a>
                        </div>
                        <button className="mm-btn mm-btn-primary" onClick=${function () {
                            Api.post('settings', form).then(function () { props.notify(t('look.saved')); window.location.reload(); }).catch(function (e) { setErr(e.message); });
                        }}>${t('users.save')}</button>
                    </div>
                ` : null}
                ${tab === 'menu' ? html`
                    <div className="mm-card mm-form">
                        <label>${t('menu.mode')}
                            <${UI.SearchSelect} value=${form.menu_mode || 'offcanvas'} options=${[
                                { value: 'offcanvas', label: t('menu.offcanvas') },
                                { value: 'pinned', label: t('menu.pinned') }
                            ]} onChange=${function (v) { set('menu_mode', v); }} />
                        </label>
                        ${flag('menu_search', t('menu.search'))}
                        ${flag('menu_icons', t('menu.icons'))}
                        <button className="mm-btn mm-btn-primary" onClick=${function () {
                            Api.post('settings', form).then(function () { props.notify(t('menu.saved')); window.location.reload(); }).catch(function (e) { setErr(e.message); });
                        }}>${t('users.save')}</button>
                    </div>
                ` : null}
                ${tab === 'header' ? html`
                    <div className="mm-card mm-form">
                        ${flag('header_updates', t('header.updates'))}
                        ${flag('header_site', t('header.site'))}
                        ${flag('header_theme', t('header.theme'))}
                        ${flag('header_user', t('header.user'))}
                        <button className="mm-btn mm-btn-primary" onClick=${function () {
                            Api.post('settings', form).then(function () { props.notify(t('header.saved')); window.location.reload(); }).catch(function (e) { setErr(e.message); });
                        }}>${t('users.save')}</button>
                    </div>
                ` : null}
                ${tab === 'modules' ? html`
                    <div className="mm-card mm-form">
                        ${(form.module_choices || []).map(function (mod) {
                            var on = disabled.indexOf(mod.value) === -1;
                            return html`<label key=${mod.value}><input type="checkbox" checked=${on} onChange=${function (e) {
                                var next = disabled.slice();
                                if (e.target.checked) next = next.filter(function (id) { return id !== mod.value; });
                                else if (next.indexOf(mod.value) === -1) next.push(mod.value);
                                set('disabled_modules', next);
                            }} /> ${mod.label}</label>`;
                        })}
                        <button className="mm-btn mm-btn-primary" onClick=${function () {
                            Api.post('settings', form).then(function () { props.notify(t('modules.saved')); window.location.reload(); }).catch(function (e) { setErr(e.message); });
                        }}>${t('users.save')}</button>
                    </div>
                ` : null}
                ${tab === 'updates' ? html`
                    <div className="mm-card">
                        <h3>${t('updates.section')}</h3>
                        <div>${t('updates.installed', { version: status.current })}</div>
                        <div className="mm-hint">${t('updates.git', { version: status.remote || t('updates.unknown') })}</div>
                        <div className="mm-hint">${t('updates.checked', { time: status.checked_at || '—' })}</div>
                        ${status.error ? html`<div className="mm-hint">${status.error}</div>` : null}
                        ${status.hub ? html`<div className="mm-form" style=${{ marginTop: '12px' }}>
                            <label>${t('updates.token')}<input className="mm-input" type="password" value=${token} onInput=${function (e) { setToken(e.target.value); }} autocomplete="off" /></label>
                            <div className="mm-hint">${status.github_ready ? t('updates.token_ready') : t('updates.token_missing')}</div>
                            <button className="mm-btn" onClick=${function () {
                                Api.post('megamain/token', { token: token }).then(function (res) { setStatus(res); setToken(''); props.notify(t('updates.token_saved')); }).catch(function (e) { setErr(e.message); });
                            }}>${t('updates.token_save')}</button>
                        </div>` : null}
                        <div className="mm-toolbar" style=${{ marginTop: '12px' }}>
                            <button className="mm-btn" onClick=${function () {
                                Api.post('megamain/check', {}).then(setStatus).catch(function (e) { setErr(e.message); });
                            }}>${t('updates.check_git')}</button>
                            ${status.update_available ? html`<button className="mm-btn mm-btn-primary" onClick=${function () {
                                Api.post('megamain/update', {}).then(function (res) { setStatus(res.version || res); props.notify(t('updates.plugin_done')); }).catch(function (e) { setErr(e.message); });
                            }}>${t('updates.update_plugin')}</button>` : html`<span className="mm-badge ok">${t('updates.current_ok')}</span>`}
                        </div>
                    </div>
                ` : null}
                ${tab === 'companions' ? html`
                    <div className="mm-card">
                        <h3>${t('companions.title')}</h3>
                        ${companions.map(function (item) {
                            return html`<div key=${item.id} style=${{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '8px 0', borderBottom: '1px solid var(--mm-line)' }}>
                                <div><strong>${item.name}</strong><div className="mm-hint">${item.active ? t('companions.active') : (item.installed ? t('companions.off') : t('companions.missing'))}</div></div>
                                ${item.active ? html`<button className="mm-btn" onClick=${function () { props.go(Api.sameOrigin(item.url), parseRouteFrom(item.url)); }}>${t('companions.open')}</button>` : null}
                            </div>`;
                        })}
                    </div>
                ` : null}
            </div>
        `;
    }

    function Classic(props) {
        var triesRef = useRef(0);
        var timerRef = useRef(0);
        var _failed = useState(false), failed = _failed[0], setFailed = _failed[1];
        var _nonce = useState(0), nonce = _nonce[0], setNonce = _nonce[1];
        var src = Api.sameOrigin(props.url);
        try {
            var u = new URL(Api.sameOrigin(props.url), window.location.origin);
            u.searchParams.set('megamain-embed', '1');
            u.searchParams.delete('megamain');
            if (nonce) u.searchParams.set('mmretry', String(nonce));
            src = u.toString();
        } catch (e) {}

        function frameState(frame) {
            try {
                var href = frame.contentWindow.location.href;
                if (!href || href === 'about:blank') return null;
                var doc = frame.contentDocument;
                if (!doc) return false;
                if (!doc.body) return null;
                return true;
            } catch (e) {
                return false;
            }
        }

        function retryFrame() {
            if (triesRef.current >= 4) {
                setFailed(true);
                return;
            }
            triesRef.current += 1;
            setFailed(false);
            window.clearTimeout(timerRef.current);
            timerRef.current = window.setTimeout(function () {
                setNonce(triesRef.current);
            }, 400 * triesRef.current);
        }

        useEffect(function () {
            triesRef.current = 0;
            setFailed(false);
            setNonce(0);
            return function () { window.clearTimeout(timerRef.current); };
        }, [props.url]);

        useEffect(function () {
            var timer = window.setTimeout(function () {
                var frame = document.querySelector('iframe.mm-classic');
                if (!frame) return;
                if (frameState(frame) === false) retryFrame();
            }, 4500);
            return function () { window.clearTimeout(timer); };
        }, [src]);

        return html`
            <div>
                <div className="mm-page-title">
                    <h1>${t('classic.title')}</h1>
                    <a className="mm-btn" href=${Api.sameOrigin(props.url) + (String(props.url).indexOf('?') >= 0 ? '&' : '?') + 'megamain=off'}>${t('classic.open')}</a>
                </div>
                ${failed ? html`<div className="mm-card mm-classic-fail">${t('classic.failed')} <button type="button" className="mm-btn" onClick=${function () { triesRef.current = 0; retryFrame(); }}>${t('classic.retry')}</button></div>` : null}
                <iframe key=${src} className="mm-classic" src=${src} title="classic-admin" onLoad=${function (e) {
                    var state = frameState(e.target);
                    if (state === true) {
                        triesRef.current = 0;
                        setFailed(false);
                        return;
                    }
                    if (state === false) retryFrame();
                }}></iframe>
            </div>
        `;
    }

    var root = document.getElementById('megamain-root');
    if (root) {
        ReactDOM.createRoot(root).render(html`<${App} />`);
    }
})(window);
