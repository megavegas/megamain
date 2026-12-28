(function (window, document) {
    'use strict';

    if (window.parent === window) {
        return;
    }

    function localHost(host) {
        return host === 'localhost' || host === '127.0.0.1';
    }

    function adminUrl(href) {
        try {
            var url = new URL(href, window.location.href);
            var here = window.location.hostname;
            var same = url.hostname === here || (localHost(here) && localHost(url.hostname));
            if (!same) {
                return href;
            }
            if (url.pathname.indexOf('/wp-admin') === -1) {
                return href;
            }
            url.protocol = window.location.protocol;
            url.host = window.location.host;
            url.searchParams.set('megamain-embed', '1');
            url.searchParams.delete('megamain');
            return url.toString();
        } catch (e) {
            return href;
        }
    }

    function keepEmbed() {
        var url = new URL(window.location.href);
        if (url.searchParams.get('megamain-embed') === '1') {
            return;
        }
        url.searchParams.set('megamain-embed', '1');
        url.searchParams.delete('megamain');
        window.location.replace(url.toString());
    }

    function tellParent() {
        try {
            window.parent.postMessage({
                megamainEmbed: true,
                href: window.location.href,
                height: Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0)
            }, window.location.origin);
        } catch (e) {}
    }

    keepEmbed();

    document.addEventListener('click', function (ev) {
        var link = ev.target && ev.target.closest ? ev.target.closest('a') : null;
        if (!link || !link.href || link.target === '_blank') {
            return;
        }
        var next = adminUrl(link.href);
        if (next !== link.href) {
            link.href = next;
        }
    }, true);

    document.addEventListener('submit', function (ev) {
        var form = ev.target;
        if (!form || !form.querySelector) {
            return;
        }
        if (form.getAttribute('target') === '_blank') {
            return;
        }
        if (!form.querySelector('input[name="megamain-embed"]')) {
            var input = document.createElement('input');
            input.type = 'hidden';
            input.name = 'megamain-embed';
            input.value = '1';
            form.appendChild(input);
        }
        if (form.action) {
            form.action = adminUrl(form.action);
        }
    }, true);

    window.addEventListener('load', tellParent);
    window.setInterval(tellParent, 1200);
    tellParent();
})(window, document);
