(function (window) {
    'use strict';

    var React = window.React;
    var html = window.htm.bind(React.createElement);
    var useEffect = React.useEffect;
    var useMemo = React.useMemo;
    var useState = React.useState;

    function normalize(text) {
        return String(text || '')
            .replace(/ي/g, 'ی')
            .replace(/ك/g, 'ک')
            .toLowerCase();
    }

    function SearchSelect(props) {
        var options = props.options || [];
        var value = props.value;
        var placeholder = props.placeholder || 'جستجو و انتخاب…';
        var _a = useState(false), open = _a[0], setOpen = _a[1];
        var _b = useState(''), q = _b[0], setQ = _b[1];
        var selected = options.filter(function (opt) { return String(opt.value) === String(value); })[0];
        var filtered = useMemo(function () {
            var n = normalize(q);
            if (!n) return options;
            return options.filter(function (opt) {
                return normalize(opt.label).indexOf(n) !== -1 || normalize(opt.value).indexOf(n) !== -1;
            });
        }, [q, options]);

        useEffect(function () {
            function close(ev) {
                if (!ev.target.closest || !ev.target.closest('.mm-ss')) setOpen(false);
            }
            document.addEventListener('click', close);
            return function () { document.removeEventListener('click', close); };
        }, []);

        return html`
            <div className="mm-ss">
                <input
                    value=${open ? q : (selected ? selected.label : '')}
                    placeholder=${placeholder}
                    onFocus=${function () { setOpen(true); setQ(''); }}
                    onInput=${function (e) { setOpen(true); setQ(e.target.value); }}
                />
                ${open ? html`
                    <div className="mm-ss-list">
                        ${filtered.length ? filtered.map(function (opt) {
                            return html`<button type="button" key=${opt.value} onClick=${function () {
                                props.onChange(opt.value);
                                setOpen(false);
                                setQ('');
                            }}>${opt.label}</button>`;
                        }) : html`<div className="mm-empty" style=${{ padding: '8px 10px' }}>موردی پیدا نشد</div>`}
                    </div>
                ` : null}
            </div>
        `;
    }

    function Badge(props) {
        var status = String(props.status || '');
        var cls = 'mm-badge';
        if (status === 'publish' || status === 'approved' || status === '1' || status === 'active') cls += ' ok';
        if (status === 'draft' || status === 'pending' || status === 'hold') cls += ' warn';
        if (status === 'trash' || status === 'spam') cls += ' bad';
        return html`<span className=${cls}>${props.label || status}</span>`;
    }

    function Toast(props) {
        if (!props.text) return null;
        return html`<div className="mm-toast">${props.text}</div>`;
    }

    window.MegaMainUI = {
        html: html,
        SearchSelect: SearchSelect,
        Badge: Badge,
        Toast: Toast,
        normalize: normalize
    };
})(window);
