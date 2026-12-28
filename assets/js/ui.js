(function (window) {
    'use strict';

    var React = window.React;
    var html = window.htm.bind(React.createElement);
    var useEffect = React.useEffect;
    var useMemo = React.useMemo;
    var useState = React.useState;
    var useRef = React.useRef;

    function t(key, vars) {
        var dict = (window.MegaMainBoot && window.MegaMainBoot.i18n) || {};
        var text = dict[key] || key;
        if (vars) {
            Object.keys(vars).forEach(function (name) {
                text = String(text).split('{' + name + '}').join(String(vars[name]));
            });
        }
        return text;
    }

    function displayDigits(value) {
        var lang = (window.MegaMainBoot && window.MegaMainBoot.lang) || '';
        var raw = String(value == null ? '' : value);
        if (lang === 'fa') return faDigits(raw);
        if (lang === 'ar' || lang === 'ur') {
            return raw.replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
        }
        return raw;
    }

    function normalize(text) {
        return String(text || '')
            .replace(/ي/g, 'ی')
            .replace(/ك/g, 'ک')
            .toLowerCase();
    }

    function SearchSelect(props) {
        var options = props.options || [];
        var value = props.value;
        var placeholder = props.placeholder || t('ui.search_select');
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
                        }) : html`<div className="mm-empty" style=${{ padding: '8px 10px' }}>${t('ui.no_match')}</div>`}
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
        var months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return t('month.' + n); });
        var rtl = document.documentElement.getAttribute('dir') === 'rtl';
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
                    <span>${value ? displayDigits(value) : t('ui.pick_date')}</span>
                </button>
                ${open ? html`
                    <div className="mm-dp-pop">
                        <div className="mm-dp-nav">
                            <button type="button" className="mm-icon-btn" onClick=${function () { setMonth(month === 1 ? 12 : month - 1); if (month === 1) setYear(year - 1); }}><i className=${'fa-light ' + (rtl ? 'fa-chevron-right' : 'fa-chevron-left')}></i></button>
                            <strong>${months[month - 1]} ${displayDigits(year)}</strong>
                            <button type="button" className="mm-icon-btn" onClick=${function () { setMonth(month === 12 ? 1 : month + 1); if (month === 12) setYear(year + 1); }}><i className=${'fa-light ' + (rtl ? 'fa-chevron-left' : 'fa-chevron-right')}></i></button>
                        </div>
                        <div className="mm-dp-grid">
                            ${cells.map(function (day) {
                                var selected = parsed && parseInt(parsed[3], 10) === day && parseInt(parsed[2], 10) === month && parseInt(parsed[1], 10) === year;
                                return html`<button type="button" className=${selected ? 'is-active' : ''} key=${day} onClick=${function () { pick(day); }}>${displayDigits(day)}</button>`;
                            })}
                        </div>
                    </div>
                ` : null}
            </div>
        `;
    }

    var SAMPLE_COLORS = [
        '#0f172a', '#334155', '#64748b', '#94a3b8', '#e2e8f0', '#ffffff', '#000000', '#111111',
        '#465fff', '#2563eb', '#0ea5e9', '#0f766e', '#15803d', '#65a30d', '#ca8a04', '#ea580c',
        '#dc2626', '#e11d48', '#db2777', '#7c3aed', '#1d2939', '#f9fafb', '#fef3c7', '#dbeafe'
    ];

    function clamp(n, min, max) {
        return Math.min(max, Math.max(min, n));
    }

    function hexToRgb(hex) {
        var value = String(hex || '').replace('#', '');
        if (value.length === 3) value = value[0] + value[0] + value[1] + value[1] + value[2] + value[2];
        if (!/^[0-9a-fA-F]{6}$/.test(value)) return { r: 0, g: 0, b: 0 };
        return {
            r: parseInt(value.slice(0, 2), 16),
            g: parseInt(value.slice(2, 4), 16),
            b: parseInt(value.slice(4, 6), 16)
        };
    }

    function rgbToHex(r, g, b) {
        function part(n) {
            var hex = clamp(Math.round(n), 0, 255).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        }
        return '#' + part(r) + part(g) + part(b);
    }

    function rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        var max = Math.max(r, g, b), min = Math.min(r, g, b);
        var d = max - min;
        var h = 0;
        if (d) {
            if (max === r) h = ((g - b) / d) % 6;
            else if (max === g) h = (b - r) / d + 2;
            else h = (r - g) / d + 4;
            h *= 60;
            if (h < 0) h += 360;
        }
        return { h: h, s: max ? d / max : 0, v: max };
    }

    function hsvToRgb(h, s, v) {
        var c = v * s;
        var x = c * (1 - Math.abs((h / 60) % 2 - 1));
        var m = v - c;
        var r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; }
        else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; }
        else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; }
        else { r = c; b = x; }
        return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
    }

    function ColorPicker(props) {
        var value = /^#[0-9a-fA-F]{6}$/.test(props.value || '') ? props.value.toLowerCase() : '#000000';
        var rgb = hexToRgb(value);
        var hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
        var _a = useState(false), open = _a[0], setOpen = _a[1];
        var _b = useState(hsv), tone = _b[0], setTone = _b[1];
        var box = useRef(null);

        useEffect(function () {
            if (!open) return undefined;
            setTone(rgbToHsv(rgb.r, rgb.g, rgb.b));
            function close(ev) {
                if (box.current && !box.current.contains(ev.target)) setOpen(false);
            }
            document.addEventListener('mousedown', close);
            return function () { document.removeEventListener('mousedown', close); };
        }, [open, value]);

        function emit(next) {
            var safe = /^#[0-9a-fA-F]{6}$/.test(next) ? next.toLowerCase() : value;
            props.onChange(safe);
        }

        function paint(nextTone) {
            setTone(nextTone);
            var painted = hsvToRgb(nextTone.h, nextTone.s, nextTone.v);
            emit(rgbToHex(painted.r, painted.g, painted.b));
        }

        function pickSquare(ev) {
            var rect = ev.currentTarget.getBoundingClientRect();
            var s = clamp((ev.clientX - rect.left) / rect.width, 0, 1);
            var v = clamp(1 - ((ev.clientY - rect.top) / rect.height), 0, 1);
            paint({ h: tone.h, s: s, v: v });
        }

        var hueRgb = hsvToRgb(tone.h, 1, 1);
        var hueHex = rgbToHex(hueRgb.r, hueRgb.g, hueRgb.b);

        return html`
            <div className="mm-cp" ref=${box}>
                <button type="button" className="mm-cp-trigger" onClick=${function () { setOpen(!open); }}>
                    <span className="mm-cp-swatch" style=${{ background: value }}></span>
                    <span>${value}</span>
                </button>
                ${open ? html`
                    <div className="mm-cp-pop">
                        <div className="mm-cp-sv" style=${{ '--mm-cp-hue': hueHex }} onMouseDown=${function (ev) {
                            var square = ev.currentTarget;
                            function pick(point) {
                                var rect = square.getBoundingClientRect();
                                var s = clamp((point.clientX - rect.left) / rect.width, 0, 1);
                                var v = clamp(1 - ((point.clientY - rect.top) / rect.height), 0, 1);
                                paint({ h: tone.h, s: s, v: v });
                            }
                            pick(ev);
                            function move(next) { pick(next); }
                            function up() {
                                window.removeEventListener('mousemove', move);
                                window.removeEventListener('mouseup', up);
                            }
                            window.addEventListener('mousemove', move);
                            window.addEventListener('mouseup', up);
                        }}>
                            <i style=${{ left: (tone.s * 100) + '%', top: ((1 - tone.v) * 100) + '%' }}></i>
                        </div>
                        <input className="mm-cp-hue" type="range" min="0" max="360" value=${Math.round(tone.h)} onInput=${function (e) {
                            paint({ h: parseInt(e.target.value, 10) || 0, s: tone.s, v: tone.v });
                        }} />
                        <div className="mm-cp-row">
                            <input className="mm-input" value=${value} onInput=${function (e) { emit(e.target.value); }} />
                            ${window.EyeDropper ? html`<button type="button" className="mm-btn" onClick=${function () {
                                new window.EyeDropper().open().then(function (res) { emit(res.sRGBHex); }).catch(function () {});
                            }}>${t('ui.eyedropper')}</button>` : null}
                        </div>
                        <div className="mm-cp-samples">
                            ${SAMPLE_COLORS.map(function (color) {
                                return html`<button type="button" key=${color} style=${{ background: color }} aria-label=${color} onClick=${function () { emit(color); }}></button>`;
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
        ColorPicker: ColorPicker,
        Icon: Icon,
        faDigits: faDigits,
        latinDigits: latinDigits,
        normalize: normalize,
        t: t,
        displayDigits: displayDigits
    };
})(window);
