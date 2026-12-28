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

    function faDigits(value) {
        return String(value == null ? '' : value).replace(/\d/g, function (d) {
            return '۰۱۲۳۴۵۶۷۸۹'[d];
        });
    }

    function latinDigits(value) {
        return String(value || '')
            .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
            .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
    }

    function g2j(gy, gm, gd) {
        var g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
        var gy2 = gm > 2 ? gy + 1 : gy;
        var days = 355666 + (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
        var jy = -1595 + (33 * Math.floor(days / 12053));
        days %= 12053;
        jy += 4 * Math.floor(days / 1461);
        days %= 1461;
        if (days > 365) {
            jy += Math.floor((days - 1) / 365);
            days = (days - 1) % 365;
        }
        var jm, jd;
        if (days < 186) {
            jm = 1 + Math.floor(days / 31);
            jd = 1 + (days % 31);
        } else {
            jm = 7 + Math.floor((days - 186) / 30);
            jd = 1 + ((days - 186) % 30);
        }
        return [jy, jm, jd];
    }

    function j2g(jy, jm, jd) {
        jy += 1595;
        var days = -355668 + (365 * jy) + (Math.floor(jy / 33) * 8) + Math.floor(((jy % 33) + 3) / 4) + jd + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
        var gy = 400 * Math.floor(days / 146097);
        days %= 146097;
        if (days > 36524) {
            gy += 100 * Math.floor(--days / 36524);
            days %= 36524;
            if (days >= 365) days++;
        }
        gy += 4 * Math.floor(days / 1461);
        days %= 1461;
        if (days > 365) {
            gy += Math.floor((days - 1) / 365);
            days = (days - 1) % 365;
        }
        var gd = days + 1;
        var sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        var gm;
        for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
        return [gy, gm, gd];
    }

    function jalaliMonthDays(jy, jm) {
        if (jm <= 6) return 31;
        if (jm <= 11) return 30;
        var g = j2g(jy, 12, 30);
        var back = g2j(g[0], g[1], g[2]);
        return (back[0] === jy && back[1] === 12 && back[2] === 30) ? 30 : 29;
    }

    function todayJalali() {
        var now = new Date();
        var parts = g2j(now.getFullYear(), now.getMonth() + 1, now.getDate());
        return parts[0] + '/' + String(parts[1]).padStart(2, '0') + '/' + String(parts[2]).padStart(2, '0');
    }

    function jalaliOn() {
        var shell = (window.MegaMainBoot && window.MegaMainBoot.shell) || {};
        return !(shell.jalali === '0' || shell.jalali === 0 || shell.jalali === false);
    }

    function DatePicker(props) {
        if (!jalaliOn()) {
            var iso = latinDigits(props.value || '').replace(/\//g, '-').slice(0, 10);
            return html`<input className="mm-input" type="date" value=${iso} onInput=${function (e) { props.onChange(e.target.value); }} />`;
        }
        var value = latinDigits(props.value || '');
        var parsed = value.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
        var today = todayJalali().split('/');
        var _a = useState(false), open = _a[0], setOpen = _a[1];
        var _b = useState(parsed ? parseInt(parsed[1], 10) : parseInt(today[0], 10)), year = _b[0], setYear = _b[1];
        var _c = useState(parsed ? parseInt(parsed[2], 10) : parseInt(today[1], 10)), month = _c[0], setMonth = _c[1];
        var months = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
        var daysInMonth = jalaliMonthDays(year, month);
        var cells = [];
        var i;
        for (i = 1; i <= daysInMonth; i++) cells.push(i);

        function pick(day) {
            var next = year + '/' + String(month).padStart(2, '0') + '/' + String(day).padStart(2, '0');
            props.onChange(next);
            setOpen(false);
        }

        return html`
            <div className="mm-dp">
                <button type="button" className="mm-input mm-dp-btn" onClick=${function () { setOpen(!open); }}>
                    <i className="fa-light fa-calendar" aria-hidden="true"></i>
                    <span>${value ? faDigits(value) : 'انتخاب تاریخ'}</span>
                </button>
                ${open ? html`
                    <div className="mm-dp-pop">
                        <div className="mm-dp-nav">
                            <button type="button" className="mm-icon-btn" onClick=${function () { setMonth(month === 1 ? 12 : month - 1); if (month === 1) setYear(year - 1); }}><i className="fa-light fa-chevron-right"></i></button>
                            <strong>${months[month - 1]} ${faDigits(year)}</strong>
                            <button type="button" className="mm-icon-btn" onClick=${function () { setMonth(month === 12 ? 1 : month + 1); if (month === 12) setYear(year + 1); }}><i className="fa-light fa-chevron-left"></i></button>
                        </div>
                        <div className="mm-dp-grid">
                            ${cells.map(function (day) {
                                var selected = parsed && parseInt(parsed[3], 10) === day && parseInt(parsed[2], 10) === month && parseInt(parsed[1], 10) === year;
                                return html`<button type="button" className=${selected ? 'is-active' : ''} key=${day} onClick=${function () { pick(day); }}>${faDigits(day)}</button>`;
                            })}
                        </div>
                    </div>
                ` : null}
            </div>
        `;
    }

    function Icon(props) {
        return html`<i className=${'fa-light ' + (props.name || 'fa-circle')} aria-hidden="true"></i>`;
    }

    window.MegaMainUI = {
        html: html,
        SearchSelect: SearchSelect,
        Badge: Badge,
        Toast: Toast,
        DatePicker: DatePicker,
        Icon: Icon,
        faDigits: faDigits,
        latinDigits: latinDigits,
        normalize: normalize
    };
})(window);
