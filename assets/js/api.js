(function (window) {
    'use strict';

    var boot = window.MegaMainBoot || {};

    function sameOrigin(href) {
        try {
            var parsed = new URL(href, window.location.origin);
            parsed.protocol = window.location.protocol;
            parsed.host = window.location.host;
            return parsed.toString();
        } catch (e) {
            return href;
        }
    }

    function url(path) {
        return sameOrigin(String(boot.rest || '')).replace(/\/$/, '') + '/' + String(path || '').replace(/^\//, '');
    }

    function parseBody(text) {
        var raw = String(text || '').replace(/^\uFEFF/, '').trim();
        if (!raw) {
            return null;
        }
        if (raw.charAt(0) !== '{' && raw.charAt(0) !== '[') {
            var err = new Error('پاسخ سرور کامل نرسید. صفحه را دوباره باز کنید.');
            err.html = true;
            throw err;
        }
        try {
            return JSON.parse(raw);
        } catch (e) {
            var bad = new Error('پاسخ سرور خوانده نشد. صفحه را دوباره باز کنید.');
            bad.html = true;
            throw bad;
        }
    }

    function request(path, options, attempt) {
        options = options || {};
        attempt = attempt || 0;
        var headers = options.headers || {};
        headers['X-WP-Nonce'] = boot.nonce;
        if (!(options.body instanceof FormData) && options.body && typeof options.body !== 'string') {
            headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(options.body);
        }
        options.headers = headers;
        options.credentials = 'same-origin';
        var method = String(options.method || 'GET').toUpperCase();
        return fetch(url(path), options).then(function (res) {
            return res.text().then(function (text) {
                var data;
                try {
                    data = parseBody(text);
                } catch (parseErr) {
                    if (method === 'GET' && attempt < 1) {
                        return request(path, options, attempt + 1);
                    }
                    parseErr.status = res.status;
                    throw parseErr;
                }
                if (!res.ok) {
                    var msg = (data && (data.message || data.code)) || 'درخواست ناموفق بود';
                    var err = new Error(msg);
                    err.status = res.status;
                    err.data = data;
                    if (res.status === 503 && method === 'GET' && attempt < 1) {
                        return request(path, options, attempt + 1);
                    }
                    throw err;
                }
                return data;
            });
        });
    }

    window.MegaMainApi = {
        boot: boot,
        sameOrigin: sameOrigin,
        get: function (path) {
            return request(path, { method: 'GET' });
        },
        post: function (path, body) {
            return request(path, { method: 'POST', body: body || {} });
        },
        del: function (path) {
            return request(path, { method: 'DELETE' });
        },
        upload: function (file) {
            var fd = new FormData();
            fd.append('file', file);
            return request('media', { method: 'POST', body: fd });
        }
    };
})(window);
