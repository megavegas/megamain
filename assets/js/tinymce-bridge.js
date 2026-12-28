(function (window) {
    'use strict';

    var cfg = window.MegaMainEditor || {};
    window.getUserSetting = window.getUserSetting || function (name, def) { return def || '0'; };
    window.setUserSetting = window.setUserSetting || function () {};
    window.wpLink = window.wpLink || {
        open: function () {
            var editor = window.tinymce && window.tinymce.activeEditor;
            var url = window.prompt((window.MegaMainUI && window.MegaMainUI.t) ? window.MegaMainUI.t('editor.canonical') : 'URL');
            if (editor && url) {
                editor.execCommand('mceInsertLink', false, { href: url });
            }
        },
        close: function () {}
    };

    function settingsFor(id, height, content, compact) {
        var base = cfg.tinymce || {};
        var next = {};
        Object.keys(base).forEach(function (key) { next[key] = base[key]; });
        next.selector = '#' + id;
        next.height = height || 420;
        if (compact) {
            next.toolbar = 'bold italic underline | bullist numlist | link';
            next.toolbar1 = next.toolbar;
            next.toolbar2 = '';
            next.toolbar3 = '';
            next.toolbar4 = '';
            next.megao_quickbars = false;
            next.statusbar = false;
        }
        next.base_url = cfg.base_url;
        next.suffix = cfg.suffix || '.min';
        next.external_plugins = cfg.external_plugins || {};
        next.setup = function (editor) {
            editor.on('init', function () {
                if (!editor.getContent()) editor.setContent(content || '');
            });
        };
        return next;
    }

    window.MegaMainTiny = {
        mount: function (id, content, height, compact) {
            var node = document.getElementById(id);
            if (!node) return;
            node.value = content || '';
            if (!window.tinymce) return;
            if (cfg.base_url) window.tinymce.baseURL = cfg.base_url;
            if (cfg.suffix) window.tinymce.suffix = cfg.suffix;
            if (window.tinymce.get(id)) {
                if (window.tinymce.get(id).getBody && window.tinymce.get(id).getBody()) {
                    window.tinymce.get(id).setContent(content || '');
                }
                return;
            }
            window.tinymce.init(settingsFor(id, height, content || '', !!compact));
            var tries = 0;
            var timer = window.setInterval(function () {
                tries += 1;
                var editor = window.tinymce.get(id);
                if (editor && editor.getBody && editor.getBody()) {
                    if ((editor.getContent() || '') === '' && (content || '') !== '') {
                        editor.setContent(content || '');
                    }
                    window.clearInterval(timer);
                }
                if (tries > 80) window.clearInterval(timer);
            }, 120);
        },
        get: function (id) {
            if (window.tinymce && window.tinymce.get(id) && window.tinymce.get(id).getBody && window.tinymce.get(id).getBody()) {
                return window.tinymce.get(id).getContent();
            }
            var node = document.getElementById(id);
            return node ? node.value : '';
        },
        unmount: function (id) {
            try {
                if (window.tinymce && window.tinymce.get(id)) {
                    var html = window.tinymce.get(id).getContent();
                    window.tinymce.get(id).remove();
                    var node = document.getElementById(id);
                    if (node) node.value = html;
                    return html;
                }
            } catch (e) {}
            var fallback = document.getElementById(id);
            return fallback ? fallback.value : '';
        }
    };
})(window);
