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

    var STATUS_OPTS = [
        { value: 'any', label: 'همه وضعیت‌ها' },
        { value: 'publish', label: 'منتشرشده' },
        { value: 'draft', label: 'پیش‌نویس' },
        { value: 'pending', label: 'در انتظار بازبینی' },
        { value: 'private', label: 'خصوصی' }
    ];
    var SAVE_STATUS = STATUS_OPTS.filter(function (x) { return x.value !== 'any'; });
    var COMMENT_STATUS = [
        { value: 'all', label: 'همه دیدگاه‌ها' },
        { value: 'approve', label: 'تأییدشده' },
        { value: 'hold', label: 'در انتظار' },
        { value: 'spam', label: 'جفنگ' },
        { value: 'trash', label: 'زباله‌دان' }
    ];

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
            if (postType && postType !== 'post' && postType !== 'page') return { screen: 'classic', url: href };
            return { screen: 'editor', id: parseInt(q.get('post') || '0', 10) };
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

    function menuIcon(id) {
        id = String(id || '');
        if (id.indexOf('index.php') === 0) return 'fa-gauge';
        if (id.indexOf('edit.php?post_type=page') !== -1 || id === 'edit.php?post_type=page') return 'fa-file-lines';
        if (id.indexOf('edit.php') === 0) return 'fa-pen-to-square';
        if (id.indexOf('upload.php') === 0) return 'fa-photo-film';
        if (id.indexOf('edit-comments.php') === 0) return 'fa-comments';
        if (id.indexOf('themes.php') === 0 || id.indexOf('themes') === 0) return 'fa-palette';
        if (id.indexOf('plugins.php') === 0) return 'fa-puzzle-piece';
        if (id.indexOf('users.php') === 0) return 'fa-users';
        if (id.indexOf('options-general.php') === 0) return 'fa-gear';
        if (id.indexOf('tools.php') === 0) return 'fa-screwdriver-wrench';
        if (id.indexOf('update-core.php') === 0 || id.indexOf('updates') !== -1) return 'fa-arrows-rotate';
        if (id.indexOf('megamain') !== -1) return 'fa-table-layout';
        if (id.indexOf('megatran') !== -1) return 'fa-language';
        if (id.indexOf('megaai') !== -1) return 'fa-cloud';
        if (id.indexOf('megao') !== -1) return 'fa-magnifying-glass';
        if (id.indexOf('megaformg') !== -1) return 'fa-rectangle-list';
        if (id.indexOf('changemobile') !== -1) return 'fa-mobile';
        if (id.indexOf('megashell') !== -1 || id.indexOf('ms_') !== -1) return 'fa-layer-group';
        return 'fa-folder';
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
                return { screen: 'classic', url: boot.route.url || window.location.href };
            }
            return route;
        }), route = _a[0], setRoute = _a[1];
        var _b = useState(null), data = _b[0], setData = _b[1];
        var _c = useState(''), error = _c[0], setError = _c[1];
        var _d = useState(''), toast = _d[0], setToast = _d[1];
        var _e = useState(false), navOpen = _e[0], setNavOpen = _e[1];
        var _f = useState(localStorage.getItem('megamain-theme') === 'dark'), dark = _f[0], setDark = _f[1];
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
            localStorage.setItem('megamain-theme', dark ? 'dark' : 'light');
        }, [dark]);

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
                var nextHref = clean.toString();
                if (nextHref === window.location.href) return;
                var next = parseRouteFrom(nextHref);
                window.history.replaceState({}, '', nextHref);
                setRoute(next.screen === 'classic' ? { screen: 'classic', url: nextHref } : next);
            }
            window.addEventListener('message', onEmbed);
            function onKey(ev) {
                if ((ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === 'k') {
                    ev.preventDefault();
                    var input = document.querySelector('.mm-search input');
                    if (input) input.focus();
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
            if ((!res.menu || !res.menu.length) && boot.menu && boot.menu.length) {
                res.menu = boot.menu;
            }
            setData(res);
            var upd = res.update || {};
            var auto = res.plugin && (res.plugin.auto_update === '1' || res.plugin.auto_update === 1 || res.plugin.auto_update === true);
            if (upd.update_available && auto && !window.sessionStorage.getItem('mm-updating')) {
                window.sessionStorage.setItem('mm-updating', '1');
                Api.post('megamain/update', {}).then(function () {
                    window.sessionStorage.removeItem('mm-updating');
                    window.location.reload();
                }).catch(function () {
                    window.sessionStorage.removeItem('mm-updating');
                });
            }
        }).catch(function (err) { setError(err.message); });
        }, []);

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
            return html`<div className="mm-content"><div className="mm-card">بارگذاری پیشخوان ناموفق بود. ${error}</div></div>`;
        }
        if (!data) {
            return html`<div className="mm-content"><div className="mm-card">در حال بارگذاری پوسته React…</div></div>`;
        }

        var caps = data.caps || {};
        var menu = data.menu || [];

        return html`
            <div className=${'mm-app' + (navOpen ? ' nav-open' : '')}>
                ${navOpen ? html`<div className="mm-overlay" onClick=${function () { setNavOpen(false); }}></div>` : null}
                <aside className="mm-sidebar">
                    <div className="mm-brand">
                        <div className="mm-brand-mark">م</div>
                        <div>
                            <div>${data.site && data.site.name ? data.site.name : 'مگامین'}</div>
                            <div className="mm-hint">مگامین ${((data.update && data.update.current) || boot.version || '')}</div>
                        </div>
                    </div>
                    <div className="mm-nav-label">منو</div>
                    ${menu.map(function (item) {
                        var active = routeMatches(route, item.route);
                        var opened = openGroups[item.id] || active;
                        return html`
                            <div className="mm-nav-group" key=${item.id}>
                                <button className=${'mm-nav-btn' + (active ? ' is-active' : '')} onClick=${function () {
                                    if (item.children && item.children.length) {
                                        setOpenGroups(Object.assign({}, openGroups, (function () { var n = {}; n[item.id] = !opened; return n; })()));
                                    }
                                    go(Api.sameOrigin(item.url), item.route);
                                }}>
                                    <span className="mm-nav-label-text"><${UI.Icon} name=${menuIcon(item.id)} />${item.title}</span>
                                    ${item.children && item.children.length ? html`<${UI.Icon} name=${opened ? 'fa-chevron-down' : 'fa-chevron-left'} />` : null}
                                </button>
                                ${opened && item.children && item.children.length ? html`
                                    <div className="mm-sub">
                                        ${item.children.map(function (child) {
                                            return html`<button className=${'mm-sub-btn' + (routeMatches(route, child.route) ? ' is-active' : '')} key=${child.id} onClick=${function () { go(Api.sameOrigin(child.url), child.route); }}>${child.title}</button>`;
                                        })}
                                    </div>
                                ` : null}
                            </div>
                        `;
                    })}
                </aside>
                <div className="mm-main">
                    <header className="mm-header">
                        <button className="mm-icon-btn" onClick=${function () { setNavOpen(!navOpen); }}><${UI.Icon} name="fa-bars" /></button>
                        <div className="mm-search">
                            <input value=${search} placeholder="جستجوی منو و نوشته…  Ctrl+K" onInput=${function (e) { setSearch(e.target.value); }} />
                            ${hits.length ? html`
                                <div className="mm-search-pop">
                                    ${hits.map(function (hit, idx) {
                                        return html`<button key=${idx} onClick=${function () { go(Api.sameOrigin(hit.url), hit.route); }}>${hit.title}</button>`;
                                    })}
                                </div>
                            ` : null}
                        </div>
                        <div className="mm-header-actions">
                            <button className="mm-btn" onClick=${function () { go(adminUrl('update-core.php'), { screen: 'updates' }); }}>
                                <${UI.Icon} name="fa-arrows-rotate" /> بروزرسانی
                                ${data.update && data.update.update_available ? html`<span className="mm-badge warn">۱</span>` : null}
                            </button>
                            <a className="mm-btn" href=${Api.sameOrigin(boot.homeUrl)} target="_blank" rel="noreferrer">مشاهده سایت</a>
                            <button className="mm-icon-btn" onClick=${function () { setDark(!dark); }}><${UI.Icon} name=${dark ? 'fa-sun' : 'fa-moon'} /></button>
                            <button className="mm-btn" onClick=${function () {
                                var url = new URL(window.location.href);
                                url.searchParams.set('megamain', 'off');
                                window.location.href = url.toString();
                            }}><${UI.Icon} name="fa-rotate-left" /> نمای کلاسیک</button>
                            <div className="mm-user">
                                <img src=${data.user.avatar} alt="" />
                                <button className="mm-btn" onClick=${function () { go(adminUrl('profile.php'), { screen: 'profile' }); }}>${data.user.name}</button>
                            </div>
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
        if (route.screen === 'terms') return html`<${Terms} taxonomy=${route.taxonomy || 'category'} notify=${props.notify} />`;
        return html`<${Classic} url=${route.url || window.location.href} />`;
    }

    function Dashboard(props) {
        var _a = useState(null), data = _a[0], setData = _a[1];
        var _b = useState(''), err = _b[0], setErr = _b[1];
        useEffect(function () {
            Api.get('dashboard').then(setData).catch(function (e) { setErr(e.message); });
        }, []);
        if (err) return html`<div className="mm-card">${err}</div>`;
        if (!data) return html`<div className="mm-card">در حال خواندن آمار از API…</div>`;
        return html`
            <div>
                <div className="mm-page-title">
                    <h1>پیشخوان</h1>
                    <button className="mm-btn mm-btn-primary" onClick=${function () { props.go(adminUrl('post-new.php'), { screen: 'editor', post_type: 'post', id: 0 }); }}>نوشته تازه</button>
                </div>
                <div className="mm-grid">
                    ${(data.cards || []).map(function (card) {
                        return html`<div className="mm-card" key=${card.id}><h3>${card.label}</h3><div className="mm-stat">${card.value}</div><div className="mm-hint">${card.hint}</div></div>`;
                    })}
                </div>
                <div className="mm-grid" style=${{ marginTop: '16px', gridTemplateColumns: '1.4fr 1fr' }}>
                    <div className="mm-card">
                        <h3>آخرین نوشته‌ها</h3>
                        <${SimpleTable}
                            rows=${data.posts || []}
                            cols=${[{ key: 'title', label: 'عنوان' }, { key: 'status', label: 'وضعیت' }, { key: 'date', label: 'تاریخ' }]}
                            onRow=${function (row) { props.go(Api.sameOrigin(row.edit), { screen: 'editor', id: row.id }); }}
                        />
                    </div>
                    <div className="mm-card">
                        <h3>آخرین دیدگاه‌ها</h3>
                        ${(data.comments || []).length ? (data.comments || []).map(function (c) {
                            return html`<div key=${c.id} style=${{ padding: '8px 0', borderBottom: '1px solid var(--mm-line)' }}><strong>${c.author}</strong><div className="mm-hint">${c.content}</div></div>`;
                        }) : html`<div className="mm-empty">دیدگاهی نیست</div>`}
                    </div>
                </div>
            </div>
        `;
    }

    function SimpleTable(props) {
        var rows = props.rows || [];
        if (!rows.length) return html`<div className="mm-empty">موردی نیست</div>`;
        return html`
            <div className="mm-table-wrap">
                <table className="mm-table">
                    <thead><tr>${props.cols.map(function (c) { return html`<th key=${c.key}>${c.label}</th>`; })}</tr></thead>
                    <tbody>
                        ${rows.map(function (row) {
                            return html`<tr key=${row.id} onClick=${function () { props.onRow && props.onRow(row); }} style=${{ cursor: props.onRow ? 'pointer' : 'default' }}>
                                ${props.cols.map(function (c) {
                                    var val = row[c.key];
                                    return html`<td key=${c.key}>${c.key === 'status' ? html`<${UI.Badge} status=${val} />` : val}</td>`;
                                })}
                            </tr>`;
                        })}
                    </tbody>
                </table>
            </div>
        `;
    }

    function PostList(props) {
        var type = props.type;
        var _a = useState([]), items = _a[0], setItems = _a[1];
        var _b = useState('any'), status = _b[0], setStatus = _b[1];
        var _c = useState(''), search = _c[0], setSearch = _c[1];
        var _d = useState(1), page = _d[0], setPage = _d[1];
        var _e = useState(1), pages = _e[0], setPages = _e[1];
        var _f = useState(''), err = _f[0], setErr = _f[1];

        function load() {
            var qs = 'posts?type=' + encodeURIComponent(type) + '&status=' + encodeURIComponent(status) + '&page=' + page + '&search=' + encodeURIComponent(search);
            Api.get(qs).then(function (res) {
                setItems(res.items || []);
                setPages(res.pages || 1);
            }).catch(function (e) { setErr(e.message); });
        }
        useEffect(load, [type, status, page]);

        return html`
            <div>
                <div className="mm-page-title">
                    <h1>${type === 'page' ? 'برگه‌ها' : 'نوشته‌ها'}</h1>
                    <button className="mm-btn mm-btn-primary" onClick=${function () {
                        props.go(adminUrl('post-new.php', type === 'page' ? { post_type: 'page' } : null), { screen: 'editor', post_type: type, id: 0 });
                    }}>افزودن</button>
                </div>
                <div className="mm-toolbar">
                    <input className="mm-input" style=${{ maxWidth: '240px' }} value=${search} placeholder="جستجو" onInput=${function (e) { setSearch(e.target.value); }} />
                    <div style=${{ minWidth: '200px' }}><${UI.SearchSelect} value=${status} options=${STATUS_OPTS} onChange=${function (v) { setStatus(v); setPage(1); }} /></div>
                    <button className="mm-btn" onClick=${function () { setPage(1); load(); }}>اعمال</button>
                </div>
                ${err ? html`<div className="mm-card">${err}</div>` : html`
                    <div className="mm-card">
                        <${SimpleTable}
                            rows=${items}
                            cols=${[{ key: 'title', label: 'عنوان' }, { key: 'author', label: 'نویسنده' }, { key: 'status', label: 'وضعیت' }, { key: 'date', label: 'تاریخ' }]}
                            onRow=${function (row) { props.go(Api.sameOrigin(row.edit), { screen: 'editor', id: row.id }); }}
                        />
                        <div className="mm-toolbar" style=${{ marginTop: '12px' }}>
                            <button className="mm-btn" disabled=${page <= 1} onClick=${function () { setPage(page - 1); }}>قبلی</button>
                            <span className="mm-hint">صفحه ${page} از ${pages || 1}</span>
                            <button className="mm-btn" disabled=${page >= pages} onClick=${function () { setPage(page + 1); }}>بعدی</button>
                        </div>
                    </div>
                `}
            </div>
        `;
    }

    var COMMENT_OPEN = [
        { value: 'open', label: 'باز' },
        { value: 'closed', label: 'بسته' }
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
            if (Tiny) Tiny.mount(props.id, props.value || '', props.height || 420);
            return function () {
                if (window.MegaMainTiny) window.MegaMainTiny.unmount(props.id);
            };
        }, [props.id, props.ready, started]);
        return html`<div className="mm-tinymce-wrap"><textarea id=${props.id} className="mm-textarea" defaultValue=${props.value || ''}></textarea></div>`;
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
                    title: res.title === '(بدون عنوان)' ? '' : res.title,
                    content: res.content || '',
                    excerpt: res.excerpt || '',
                    status: res.status || 'draft',
                    type: res.type || type,
                    date: UI.latinDigits(res.date || ''),
                    slug: res.slug || '',
                    comment_status: res.comment_status || 'open',
                    seo: Object.assign(emptySeo(), res.seo || {})
                });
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

        function save(nextStatus) {
            var payload = pullEditors(formRef.current);
            payload.status = nextStatus || payload.status;
            payload.type = payload.type || type;
            setForm(payload);
            var req = id ? Api.post('posts/' + id, payload) : Api.post('posts', payload);
            req.then(function (res) {
                props.notify('ذخیره شد');
                if (!id) props.go(Api.sameOrigin(res.edit), { screen: 'editor', id: res.id });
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
                    <h1>${id ? 'ویرایش' : 'افزودن'} ${type === 'page' ? 'برگه' : 'نوشته'}</h1>
                    <div className="mm-toolbar">
                        ${id ? html`<a className="mm-btn" href=${adminUrl('post.php', { post: id, action: 'edit', 'megamain-embed': 0 }) + '&megamain=off'}>ویرایشگر کلاسیک</a>` : null}
                        <button className="mm-btn" onClick=${function () { save('draft'); }}>پیش‌نویس</button>
                        <button className="mm-btn mm-btn-primary" onClick=${function () { save('publish'); }}>انتشار</button>
                    </div>
                </div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-tabs">
                    <button type="button" className=${'mm-tab' + (tab === 'content' ? ' is-active' : '')} onClick=${function () { changeTab('content'); }}>محتوا</button>
                    <button type="button" className=${'mm-tab' + (tab === 'seo' ? ' is-active' : '')} onClick=${function () { changeTab('seo'); }}>سئو</button>
                    <button type="button" className=${'mm-tab' + (tab === 'display' ? ' is-active' : '')} onClick=${function () { changeTab('display'); }}>نمایش</button>
                </div>
                ${!ready ? html`<div className="mm-card">در حال خواندن نوشته…</div>` : html`
                <div className="mm-card mm-form">
                    <div className="mm-form" style=${{ display: tab === 'content' ? 'grid' : 'none' }}>
                        <label>عنوان<input className="mm-input" value=${form.title} onInput=${function (e) { setForm(Object.assign({}, form, { title: e.target.value })); }} /></label>
                        <label>متن<${TinyBox} id="mm-content" value=${form.content} height=${420} ready=${ready} active=${tab === 'content'} /></label>
                        <label>چکیده<${TinyBox} id="mm-excerpt" value=${form.excerpt} height=${160} ready=${ready} active=${tab === 'content'} /></label>
                    </div>
                    <div className="mm-form" style=${{ display: tab === 'seo' ? 'grid' : 'none' }}>
                        ${megao ? html`<div className="mm-seo-note">فیلدهای سئو مگائو برای همین نوشته ذخیره می‌شود.</div>` : html`<div className="mm-seo-note">مگائو نصب نیست. توضیح سئو در چکیده ذخیره می‌شود.</div>`}
                        <label>عنوان سئو<input className="mm-input" value=${megao ? (form.seo.title || '') : form.title} onInput=${function (e) { megao ? setSeo('title', e.target.value) : setForm(Object.assign({}, form, { title: e.target.value })); }} /></label>
                        <label>توضیح سئو<${TinyBox} id="mm-seo-description" value=${megao ? (form.seo.description || '') : form.excerpt} height=${160} ready=${ready} active=${tab === 'seo'} /></label>
                        ${megao ? html`
                            <label>کلمه کلیدی<input className="mm-input" value=${form.seo.focus || ''} onInput=${function (e) { setSeo('focus', e.target.value); }} /></label>
                            <label>نشانی یکتا<input className="mm-input" value=${form.seo.canonical || ''} onInput=${function (e) { setSeo('canonical', e.target.value); }} /></label>
                            <label>عنوان شبکه اجتماعی<input className="mm-input" value=${form.seo.og_title || ''} onInput=${function (e) { setSeo('og_title', e.target.value); }} /></label>
                            <label>توضیح شبکه اجتماعی<textarea className="mm-textarea" style=${{ minHeight: '90px' }} value=${form.seo.og_description || ''} onInput=${function (e) { setSeo('og_description', e.target.value); }}></textarea></label>
                            <label>تصویر شبکه اجتماعی<input className="mm-input" value=${form.seo.og_image || ''} onInput=${function (e) { setSeo('og_image', e.target.value); }} /></label>
                            <label>پرسش و پاسخ<${TinyBox} id="mm-seo-faq" value=${form.seo.faq || ''} height=${160} ready=${ready} active=${tab === 'seo'} /></label>
                            <label>مراحل انجام<${TinyBox} id="mm-seo-howto" value=${form.seo.howto || ''} height=${160} ready=${ready} active=${tab === 'seo'} /></label>
                            <label>عبارت‌های جستجو<textarea className="mm-textarea" style=${{ minHeight: '90px' }} value=${form.seo.queries || ''} onInput=${function (e) { setSeo('queries', e.target.value); }}></textarea></label>
                            <label><input type="checkbox" checked=${form.seo.noindex === '1'} onChange=${function (e) { setSeo('noindex', e.target.checked ? '1' : '0'); }} /> عدم نمایه</label>
                            <label><input type="checkbox" checked=${form.seo.nofollow === '1'} onChange=${function (e) { setSeo('nofollow', e.target.checked ? '1' : '0'); }} /> عدم دنبال‌کردن پیوندها</label>
                        ` : null}
                    </div>
                    <div className="mm-form" style=${{ display: tab === 'display' ? 'grid' : 'none' }}>
                        <label>وضعیت<${UI.SearchSelect} value=${form.status} options=${SAVE_STATUS} onChange=${function (v) { setForm(Object.assign({}, form, { status: v })); }} /></label>
                        <label>تاریخ<${UI.DatePicker} value=${form.date} onChange=${function (v) { setForm(Object.assign({}, form, { date: v })); }} /></label>
                        <label>نامک<input className="mm-input" value=${form.slug} onInput=${function (e) { setForm(Object.assign({}, form, { slug: e.target.value })); }} /></label>
                        <label>دیدگاه<${UI.SearchSelect} value=${form.comment_status} options=${COMMENT_OPEN} onChange=${function (v) { setForm(Object.assign({}, form, { comment_status: v })); }} /></label>
                    </div>
                    ${id ? html`<button className="mm-btn mm-btn-danger" onClick=${function () {
                        Api.del('posts/' + id).then(function () {
                            props.notify('به زباله‌دان رفت');
                            props.go(adminUrl(type === 'page' ? 'edit.php' : 'edit.php', type === 'page' ? { post_type: 'page' } : null), { screen: type === 'page' ? 'pages' : 'posts', post_type: type });
                        }).catch(function (e) { setErr(e.message); });
                    }}>حذف</button>` : null}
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
                <div className="mm-page-title"><h1>رسانه</h1></div>
                <div className="mm-card" style=${{ marginBottom: '14px' }}>
                    <input type="file" onChange=${function (e) {
                        var file = e.target.files && e.target.files[0];
                        if (!file) return;
                        Api.upload(file).then(function () { props.notify('فایل بارگذاری شد'); load(); }).catch(function (err2) { setErr(err2.message); });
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
                                    Api.del('media/' + item.id).then(function () { props.notify('حذف شد'); load(); }).catch(function (e) { setErr(e.message); });
                                }}>حذف</button>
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
            Api.post('comments/' + id, { action: action }).then(function () { props.notify('انجام شد'); load(); }).catch(function (e) { setErr(e.message); });
        }
        return html`
            <div>
                <div className="mm-page-title"><h1>دیدگاه‌ها</h1></div>
                <div className="mm-toolbar" style=${{ maxWidth: '240px' }}><${UI.SearchSelect} value=${status} options=${COMMENT_STATUS} onChange=${setStatus} /></div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-card">
                    ${items.length ? items.map(function (c) {
                        return html`<div key=${c.id} style=${{ padding: '12px 0', borderBottom: '1px solid var(--mm-line)' }}>
                            <div><strong>${c.author}</strong> روی ${c.post_title} <${UI.Badge} status=${c.status} /></div>
                            <div className="mm-hint">${c.date}</div>
                            <p>${c.content}</p>
                            <div className="mm-toolbar">
                                <button className="mm-btn" onClick=${function () { act(c.id, 'approve'); }}>تأیید</button>
                                <button className="mm-btn" onClick=${function () { act(c.id, 'hold'); }}>در انتظار</button>
                                <button className="mm-btn" onClick=${function () { act(c.id, 'spam'); }}>جفنگ</button>
                                <button className="mm-btn mm-btn-danger" onClick=${function () { act(c.id, 'trash'); }}>حذف</button>
                            </div>
                        </div>`;
                    }) : html`<div className="mm-empty">دیدگاهی نیست</div>`}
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
                    <h1>کاربران</h1>
                    <button className="mm-btn mm-btn-primary" onClick=${function () { props.go(adminUrl('user-new.php'), { screen: 'user', id: 0 }); }}>کاربر تازه</button>
                </div>
                <div className="mm-toolbar">
                    <input className="mm-input" style=${{ maxWidth: '240px' }} value=${search} placeholder="جستجو" onInput=${function (e) { setSearch(e.target.value); }} />
                    <button className="mm-btn" onClick=${load}>جستجو</button>
                </div>
                ${err ? html`<div className="mm-card">${err}</div>` : html`
                    <div className="mm-card">
                        <${SimpleTable}
                            rows=${items}
                            cols=${[{ key: 'name', label: 'نام' }, { key: 'username', label: 'نام کاربری' }, { key: 'email', label: 'ایمیل' }, { key: 'role', label: 'نقش' }]}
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
            Api.post(path, form).then(function () { props.notify('ذخیره شد'); }).catch(function (e) { setErr(e.message); });
        }
        return html`
            <div>
                <div className="mm-page-title"><h1>${isProfile ? 'شناسنامه' : (id ? 'ویرایش کاربر' : 'کاربر تازه')}</h1></div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-card mm-form">
                    ${!id ? html`<label>نام کاربری<input className="mm-input" value=${form.username} onInput=${function (e) { setForm(Object.assign({}, form, { username: e.target.value })); }} /></label>` : null}
                    <label>نام نمایشی<input className="mm-input" value=${form.name} onInput=${function (e) { setForm(Object.assign({}, form, { name: e.target.value })); }} /></label>
                    <label>ایمیل<input className="mm-input" value=${form.email} onInput=${function (e) { setForm(Object.assign({}, form, { email: e.target.value })); }} /></label>
                    ${!isProfile ? html`<label>نقش<${UI.SearchSelect} value=${form.role} options=${props.roles} onChange=${function (v) { setForm(Object.assign({}, form, { role: v })); }} /></label>` : null}
                    <label>رمز تازه<input className="mm-input" type="password" value=${form.password} onInput=${function (e) { setForm(Object.assign({}, form, { password: e.target.value })); }} /></label>
                    <button className="mm-btn mm-btn-primary" onClick=${save}>ذخیره</button>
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
                <div className="mm-page-title"><h1>افزونه‌ها</h1></div>
                <div className="mm-toolbar"><input className="mm-input" style=${{ maxWidth: '260px' }} value=${q} placeholder="جستجوی افزونه" onInput=${function (e) { setQ(e.target.value); }} /></div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-card">
                    ${filtered.map(function (p) {
                        return html`<div key=${p.file} style=${{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '12px 0', borderBottom: '1px solid var(--mm-line)' }}>
                            <div>
                                <strong>${p.name}</strong> <${UI.Badge} status=${p.active ? 'active' : 'draft'} label=${p.active ? 'فعال' : 'غیرفعال'} />
                                ${p.update ? html`<${UI.Badge} status="pending" label=${'بروزرسانی ' + p.update} />` : null}
                                <div className="mm-hint">نسخه ${p.version || '—'}${p.author ? ' · ' + p.author : ''}</div>
                                <div className="mm-hint">${p.description}</div>
                                ${(p.links || []).length ? html`<div className="mm-toolbar" style=${{ marginTop: '8px' }}>${(p.links || []).map(function (link) {
                                    return link.url ? html`<a className="mm-btn" key=${link.id} href=${Api.sameOrigin(link.url)}>${link.label}</a>` : null;
                                })}</div>` : null}
                            </div>
                            <div className="mm-toolbar">
                                ${p.update ? html`<button className="mm-btn mm-btn-primary" onClick=${function () {
                                    Api.post('updates/run', { type: 'plugin', id: p.file }).then(function () { props.notify('افزونه بروز شد'); load(); }).catch(function (e) { setErr(e.message); });
                                }}>بروزرسانی</button>` : null}
                                <button className="mm-btn" onClick=${function () {
                                    Api.post('plugins/toggle', { file: p.file, active: !p.active }).then(function () { props.notify('وضعیت افزونه عوض شد'); load(); }).catch(function (e) { setErr(e.message); });
                                }}>${p.active ? 'غیرفعال' : 'فعال'}</button>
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
                <div className="mm-page-title"><h1>پوسته‌ها</h1></div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-grid">
                    ${items.map(function (t) {
                        return html`<div className="mm-card" key=${t.stylesheet}>
                            ${t.screenshot ? html`<img src=${t.screenshot} alt="" style=${{ width: '100%', borderRadius: '12px', marginBottom: '10px' }} />` : null}
                            <strong>${t.name}</strong>
                            <div className="mm-hint">${t.author} · نسخه ${t.version}</div>
                            ${t.update ? html`<div className="mm-badge warn" style=${{ marginTop: '8px' }}>بروزرسانی ${t.update}</div>` : null}
                            <div className="mm-toolbar" style=${{ marginTop: '10px' }}>
                                ${t.active ? html`<div className="mm-badge ok">فعال</div>` : html`<button className="mm-btn mm-btn-primary" onClick=${function () {
                                    Api.post('themes/activate', { stylesheet: t.stylesheet }).then(function () { props.notify('پوسته فعال شد'); load(); }).catch(function (e) { setErr(e.message); });
                                }}>فعال‌سازی</button>`}
                                ${t.update ? html`<button className="mm-btn" onClick=${function () {
                                    Api.post('updates/run', { type: 'theme', id: t.stylesheet }).then(function () { props.notify('پوسته بروز شد'); load(); }).catch(function (e) { setErr(e.message); });
                                }}>بروزرسانی</button>` : null}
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
        if (!form) return html`<div className="mm-card">در حال خواندن تنظیمات…</div>`;
        function set(key, value) { setForm(Object.assign({}, form, (function () { var n = {}; n[key] = value; return n; })())); }
        return html`
            <div>
                <div className="mm-page-title"><h1>تنظیمات عمومی</h1></div>
                <div className="mm-card mm-form">
                    <label>نام سایت<input className="mm-input" value=${form.blogname || ''} onInput=${function (e) { set('blogname', e.target.value); }} /></label>
                    <label>معرفی کوتاه<input className="mm-input" value=${form.blogdescription || ''} onInput=${function (e) { set('blogdescription', e.target.value); }} /></label>
                    <label>ایمیل مدیر<input className="mm-input" value=${form.admin_email || ''} onInput=${function (e) { set('admin_email', e.target.value); }} /></label>
                    <label>نشانی سایت<input className="mm-input" value=${form.home || ''} onInput=${function (e) { set('home', e.target.value); }} /></label>
                    <label>نشانی وردپرس<input className="mm-input" value=${form.siteurl || ''} readOnly /></label>
                    <label>زبان سایت<${UI.SearchSelect} value=${form.WPLANG || ''} options=${form.language_choices || []} onChange=${function (v) { set('WPLANG', v); }} /></label>
                    <label>منطقه زمانی<${UI.SearchSelect} value=${form.timezone_string || ''} options=${form.timezone_choices || []} onChange=${function (v) { set('timezone_string', v); }} /></label>
                    <label>قالب تاریخ<input className="mm-input" value=${form.date_format || ''} onInput=${function (e) { set('date_format', e.target.value); }} /></label>
                    <label>تعداد نوشته در صفحه<input className="mm-input" value=${form.posts_per_page || 10} onInput=${function (e) { set('posts_per_page', e.target.value); }} /></label>
                    <label>نمایش صفحه اصلی<${UI.SearchSelect} value=${form.show_on_front || 'posts'} options=${[{ value: 'posts', label: 'آخرین نوشته‌ها' }, { value: 'page', label: 'یک برگه ثابت' }]} onChange=${function (v) { set('show_on_front', v); }} /></label>
                    <label>برگه صفحه اصلی<${UI.SearchSelect} value=${String(form.page_on_front || 0)} options=${form.page_choices || []} onChange=${function (v) { set('page_on_front', v); }} /></label>
                    <label>برگه نوشته‌ها<${UI.SearchSelect} value=${String(form.page_for_posts || 0)} options=${form.page_choices || []} onChange=${function (v) { set('page_for_posts', v); }} /></label>
                    <label>نقش پیش‌فرض عضو تازه<${UI.SearchSelect} value=${form.default_role || 'subscriber'} options=${form.role_choices || []} onChange=${function (v) { set('default_role', v); }} /></label>
                    <label><input type="checkbox" checked=${!!Number(form.users_can_register)} onChange=${function (e) { set('users_can_register', e.target.checked ? 1 : 0); }} /> عضویت آزاد باشد</label>
                    <label>دیدگاه نوشته تازه<${UI.SearchSelect} value=${form.default_comment_status || 'open'} options=${[{ value: 'open', label: 'باز' }, { value: 'closed', label: 'بسته' }]} onChange=${function (v) { set('default_comment_status', v); }} /></label>
                    <label><input type="checkbox" checked=${!!Number(form.comment_moderation)} onChange=${function (e) { set('comment_moderation', e.target.checked ? 1 : 0); }} /> دیدگاه قبل از نمایش تأیید شود</label>
                    <label><input type="checkbox" checked=${form.takeover === '1' || form.takeover === 1 || form.takeover === true} onChange=${function (e) { set('takeover', e.target.checked ? '1' : '0'); }} /> پوسته React فعال باشد</label>
                    <label><input type="checkbox" checked=${form.auto_update === '1' || form.auto_update === 1 || form.auto_update === true} onChange=${function (e) { set('auto_update', e.target.checked ? '1' : '0'); }} /> بروزرسانی خودکار مگامین از گیت</label>
                    <button className="mm-btn mm-btn-primary" onClick=${function () {
                        Api.post('settings', form).then(function (res) { setForm(res); props.notify('تنظیمات ذخیره شد'); }).catch(function (e) { setErr(e.message); });
                    }}>ذخیره</button>
                </div>
            </div>
        `;
    }

    function Terms(props) {
        var tax = props.taxonomy || 'category';
        var _a = useState([]), items = _a[0], setItems = _a[1];
        var _b = useState(''), name = _b[0], setName = _b[1];
        var _c = useState(''), err = _c[0], setErr = _c[1];
        function load() { Api.get('terms?taxonomy=' + encodeURIComponent(tax)).then(function (res) { setItems(res.items || []); }).catch(function (e) { setErr(e.message); }); }
        useEffect(load, [tax]);
        return html`
            <div>
                <div className="mm-page-title"><h1>${tax === 'post_tag' ? 'برچسب‌ها' : 'دسته‌ها'}</h1></div>
                <div className="mm-toolbar">
                    <input className="mm-input" style=${{ maxWidth: '240px' }} value=${name} placeholder="نام تازه" onInput=${function (e) { setName(e.target.value); }} />
                    <button className="mm-btn mm-btn-primary" onClick=${function () {
                        Api.post('terms', { taxonomy: tax, name: name }).then(function () { setName(''); props.notify('اضافه شد'); load(); }).catch(function (e) { setErr(e.message); });
                    }}>افزودن</button>
                </div>
                ${err ? html`<div className="mm-card">${err}</div>` : null}
                <div className="mm-card">
                    <${SimpleTable} rows=${items} cols=${[{ key: 'name', label: 'نام' }, { key: 'slug', label: 'نامک' }, { key: 'count', label: 'تعداد' }]} />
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
            Api.post('updates/run', { type: type, id: id }).then(function () { props.notify('بروزرسانی انجام شد'); load(); }).catch(function (e) { setErr(e.message); });
        }
        if (err) return html`<div className="mm-card">${err}</div>`;
        if (!data) return html`<div className="mm-card">در حال بررسی بروزرسانی‌ها…</div>`;
        var groups = [
            { title: 'مگامین', rows: data.megamain && data.megamain.update_available ? [{ id: 'megamain', name: 'مگامین', current: data.megamain.current, new: data.megamain.remote, type: 'megamain' }] : [] },
            { title: 'وردپرس', rows: data.core || [] },
            { title: 'افزونه‌ها', rows: data.plugins || [] },
            { title: 'پوسته‌ها', rows: data.themes || [] }
        ];
        return html`
            <div>
                <div className="mm-page-title">
                    <h1>بروزرسانی‌ها</h1>
                    <button className="mm-btn" onClick=${function () {
                        Api.post('updates/check', {}).then(setData).catch(function (e) { setErr(e.message); });
                    }}>بررسی دوباره</button>
                </div>
                <div className="mm-card" style=${{ marginBottom: '14px' }}>
                    <div>نسخه فعلی مگامین: ${data.megamain && data.megamain.current}</div>
                    <div className="mm-hint">نسخه گیت: ${(data.megamain && data.megamain.remote) || 'نامشخص'}</div>
                    <div className="mm-hint">آخرین بررسی: ${(data.megamain && data.megamain.checked_at) || '—'}</div>
                </div>
                ${groups.map(function (group) {
                    return html`<div className="mm-card" style=${{ marginBottom: '14px' }} key=${group.title}>
                        <h3>${group.title}</h3>
                        ${group.rows.length ? group.rows.map(function (row) {
                            return html`<div key=${row.id} style=${{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '10px 0', borderBottom: '1px solid var(--mm-line)' }}>
                                <div><strong>${row.name}</strong><div className="mm-hint">${row.current} ← ${row.new}</div></div>
                                <button className="mm-btn mm-btn-primary" onClick=${function () { run(row.type, row.id); }}>بروزرسانی</button>
                            </div>`;
                        }) : html`<div className="mm-empty">موردی برای بروزرسانی نیست</div>`}
                    </div>`;
                })}
            </div>
        `;
    }

    function MegaMainSettings(props) {
        var _a = useState(null), form = _a[0], setForm = _a[1];
        var _b = useState(null), status = _b[0], setStatus = _b[1];
        var _c = useState(''), err = _c[0], setErr = _c[1];
        var _d = useState([]), companions = _d[0], setCompanions = _d[1];
        useEffect(function () {
            Api.get('settings').then(setForm).catch(function (e) { setErr(e.message); });
            Api.get('megamain').then(setStatus).catch(function (e) { setErr(e.message); });
            Api.get('bootstrap').then(function (res) { setCompanions(res.companions || []); }).catch(function () { setCompanions([]); });
        }, []);
        if (err) return html`<div className="mm-card">${err}</div>`;
        if (!form || !status) return html`<div className="mm-card">در حال خواندن تنظیمات مگامین…</div>`;
        function set(key, value) { setForm(Object.assign({}, form, (function () { var n = {}; n[key] = value; return n; })())); }
        var disabled = form.disabled_modules || [];
        return html`
            <div>
                <div className="mm-page-title"><h1>تنظیمات مگامین</h1></div>
                <div className="mm-card" style=${{ marginBottom: '14px' }}>
                    <h3>نسخه و بروزرسانی</h3>
                    <div>نسخه نصب‌شده: ${status.current}</div>
                    <div className="mm-hint">نسخه گیت: ${status.remote || 'نامشخص'}</div>
                    <div className="mm-hint">آخرین بررسی: ${status.checked_at || '—'}</div>
                    ${status.error ? html`<div className="mm-hint">${status.error}</div>` : null}
                    <div className="mm-toolbar" style=${{ marginTop: '12px' }}>
                        <button className="mm-btn" onClick=${function () {
                            Api.post('megamain/check', {}).then(setStatus).catch(function (e) { setErr(e.message); });
                        }}>بررسی نسخه گیت</button>
                        ${status.update_available ? html`<button className="mm-btn mm-btn-primary" onClick=${function () {
                            Api.post('megamain/update', {}).then(function (res) { setStatus(res.version || res); props.notify('مگامین بروز شد'); }).catch(function (e) { setErr(e.message); });
                        }}>بروزرسانی مگامین</button>` : html`<span className="mm-badge ok">به‌روز است</span>`}
                    </div>
                </div>
                <div className="mm-card" style=${{ marginBottom: '14px' }}>
                    <h3>هماهنگی افزونه‌ها و پوسته</h3>
                    ${companions.map(function (item) {
                        return html`<div key=${item.id} style=${{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '8px 0', borderBottom: '1px solid var(--mm-line)' }}>
                            <div><strong>${item.name}</strong><div className="mm-hint">${item.active ? 'فعال و هماهنگ' : (item.installed ? 'نصب شده و خاموش' : 'نصب نشده')}</div></div>
                            ${item.active ? html`<button className="mm-btn" onClick=${function () { props.go(Api.sameOrigin(item.url), parseRouteFrom(item.url)); }}>باز کردن</button>` : null}
                        </div>`;
                    })}
                </div>
                <div className="mm-card mm-form">
                    <label><input type="checkbox" checked=${form.takeover === '1' || form.takeover === 1 || form.takeover === true} onChange=${function (e) { set('takeover', e.target.checked ? '1' : '0'); }} /> پوسته React فعال باشد</label>
                    <label><input type="checkbox" checked=${form.classic_fallback === '1' || form.classic_fallback === 1 || form.classic_fallback === true} onChange=${function (e) { set('classic_fallback', e.target.checked ? '1' : '0'); }} /> نمای کلاسیک در دسترس باشد</label>
                    <label><input type="checkbox" checked=${form.auto_update === '1' || form.auto_update === 1 || form.auto_update === true} onChange=${function (e) { set('auto_update', e.target.checked ? '1' : '0'); }} /> بروزرسانی خودکار از گیت</label>
                    <div>
                        <div className="mm-hint" style=${{ marginBottom: '8px' }}>ماژول‌های فعال</div>
                        ${(form.module_choices || []).map(function (mod) {
                            var on = disabled.indexOf(mod.value) === -1;
                            return html`<label key=${mod.value}><input type="checkbox" checked=${on} onChange=${function (e) {
                                var next = disabled.slice();
                                if (e.target.checked) next = next.filter(function (id) { return id !== mod.value; });
                                else if (next.indexOf(mod.value) === -1) next.push(mod.value);
                                set('disabled_modules', next);
                            }} /> ${mod.label}</label>`;
                        })}
                    </div>
                    <button className="mm-btn mm-btn-primary" onClick=${function () {
                        Api.post('settings', form).then(function (res) { setForm(res); props.notify('تنظیمات مگامین ذخیره شد'); }).catch(function (e) { setErr(e.message); });
                    }}>ذخیره</button>
                </div>
            </div>
        `;
    }

    function Classic(props) {
        var src = Api.sameOrigin(props.url);
        try {
            var u = new URL(Api.sameOrigin(props.url), window.location.origin);
            u.searchParams.set('megamain-embed', '1');
            u.searchParams.delete('megamain');
            src = u.toString();
        } catch (e) {}
        return html`
            <div>
                <div className="mm-page-title">
                    <h1>صفحه سازگار</h1>
                    <a className="mm-btn" href=${Api.sameOrigin(props.url) + (String(props.url).indexOf('?') >= 0 ? '&' : '?') + 'megamain=off'}>باز کردن کلاسیک</a>
                </div>
                <iframe className="mm-classic" src=${src} title="classic-admin"></iframe>
            </div>
        `;
    }

    var root = document.getElementById('megamain-root');
    if (root) {
        ReactDOM.createRoot(root).render(html`<${App} />`);
    }
})(window);
