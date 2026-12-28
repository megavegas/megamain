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

    function request(path, options) {
        options = options || {};
        var headers = options.headers || {};
        headers['X-WP-Nonce'] = boot.nonce;
        if (!(options.body instanceof FormData) && options.body && typeof options.body !== 'string') {
            headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(options.body);
        }
        options.headers = headers;
        options.credentials = 'same-origin';
        return fetch(url(path), options).then(function (res) {
            return res.json().then(function (data) {
                if (!res.ok) {
                    var msg = (data && (data.message || data.code)) || 'درخواست ناموفق بود';
                    var err = new Error(msg);
                    err.status = res.status;
                    err.data = data;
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
