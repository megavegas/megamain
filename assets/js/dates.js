(function (window, document) {
    'use strict';

    var shell = (window.MegaMainBoot && window.MegaMainBoot.shell) || window.MegaMainShell || {};
    if (shell.jalali === '0' || shell.jalali === 0 || shell.jalali === false) {
        return;
    }

    function t(key, fallback) {
        var dict = shell.i18n || {};
        return dict[key] || fallback;
    }

    function lang() {
        if (shell.lang) return shell.lang;
        var prefix = String(document.documentElement.getAttribute('lang') || '').toLowerCase().slice(0, 2);
        return ['fa', 'ar', 'en', 'fr', 'ru', 'hi', 'ur'].indexOf(prefix) !== -1 ? prefix : 'en';
    }

    function monthName(month) {
        var fallback = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
        return t('month.' + month, fallback[month - 1] || '');
    }

    function faDigits(value) {
        return String(value == null ? '' : value).replace(/\d/g, function (d) {
            return '۰۱۲۳۴۵۶۷۸۹'[d];
        });
    }

    function displayDigits(value) {
        var raw = String(value == null ? '' : value);
        if (lang() === 'fa') return faDigits(raw);
        if (lang() === 'ar' || lang() === 'ur') {
            return raw.replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
        }
        return raw;
    }

    function rtl() {
        var dir = document.documentElement.getAttribute('dir');
        if (dir === 'rtl' || dir === 'ltr') return dir === 'rtl';
        return lang() === 'fa' || lang() === 'ar' || lang() === 'ur';
    }

    function latinDigits(value) {
        return String(value || '')
            .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
            .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
    }

    function pad(n) {
        return String(n).padStart(2, '0');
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

    function isoFromJalali(value) {
        var raw = latinDigits(value).match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
        if (!raw) return '';
        var g = j2g(parseInt(raw[1], 10), parseInt(raw[2], 10), parseInt(raw[3], 10));
        return g[0] + '-' + pad(g[1]) + '-' + pad(g[2]);
    }

    function jalaliFromIso(value) {
        var raw = latinDigits(value).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (!raw) return '';
        var j = g2j(parseInt(raw[1], 10), parseInt(raw[2], 10), parseInt(raw[3], 10));
        return j[0] + '/' + pad(j[1]) + '/' + pad(j[2]);
    }

    function closeAll(except) {
        document.querySelectorAll('.mm-classic-dp.is-open').forEach(function (node) {
            if (node !== except) node.classList.remove('is-open');
        });
    }

    function renderCalendar(pop, year, month, selected, onPick, onNav) {
        var days = jalaliMonthDays(year, month);
        var prevIcon = rtl() ? 'fa-chevron-right' : 'fa-chevron-left';
        var nextIcon = rtl() ? 'fa-chevron-left' : 'fa-chevron-right';
        var html = '<div class="mm-dp-nav">'
            + '<button type="button" data-nav="-1" aria-label="' + t('date.prev', 'Previous month') + '"><i class="fa-light ' + prevIcon + '"></i></button>'
            + '<strong>' + monthName(month) + ' ' + displayDigits(year) + '</strong>'
            + '<button type="button" data-nav="1" aria-label="' + t('date.next', 'Next month') + '"><i class="fa-light ' + nextIcon + '"></i></button>'
            + '</div><div class="mm-dp-grid">';
        var i;
        for (i = 1; i <= days; i++) {
            html += '<button type="button" data-day="' + i + '"' + (selected === i ? ' class="is-active"' : '') + '>' + displayDigits(i) + '</button>';
        }
        html += '</div>';
        pop.innerHTML = html;
        pop.querySelector('[data-nav="-1"]').onclick = function () { onNav(-1); };
        pop.querySelector('[data-nav="1"]').onclick = function () { onNav(1); };
        pop.querySelectorAll('[data-day]').forEach(function (btn) {
            btn.onclick = function () { onPick(parseInt(btn.getAttribute('data-day'), 10)); };
        });
    }

    function bindPicker(wrap, getJalali, setJalali) {
        var btn = wrap.querySelector('.mm-dp-btn span');
        var pop = wrap.querySelector('.mm-dp-pop');
        var state = { year: 1404, month: 1, day: 1 };

        function syncFromValue() {
            var current = latinDigits(getJalali() || '');
            var parsed = current.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
            if (parsed) {
                state.year = parseInt(parsed[1], 10);
                state.month = parseInt(parsed[2], 10);
                state.day = parseInt(parsed[3], 10);
            } else {
                var now = new Date();
                var today = g2j(now.getFullYear(), now.getMonth() + 1, now.getDate());
                state.year = today[0];
                state.month = today[1];
                state.day = today[2];
            }
            btn.textContent = current ? displayDigits(current) : t('ui.pick_date', 'Pick a date');
        }

        function paint() {
            renderCalendar(pop, state.year, state.month, state.day, function (day) {
                state.day = day;
                var next = state.year + '/' + pad(state.month) + '/' + pad(day);
                setJalali(next);
                syncFromValue();
                wrap.classList.remove('is-open');
            }, function (dir) {
                state.month += dir;
                if (state.month < 1) {
                    state.month = 12;
                    state.year -= 1;
                } else if (state.month > 12) {
                    state.month = 1;
                    state.year += 1;
                }
                paint();
            });
        }

        wrap.querySelector('.mm-dp-btn').addEventListener('click', function (ev) {
            ev.preventDefault();
            var open = !wrap.classList.contains('is-open');
            closeAll(wrap);
            wrap.classList.toggle('is-open', open);
            if (open) {
                syncFromValue();
                paint();
            }
        });
        syncFromValue();
    }

    function makeWrap() {
        var wrap = document.createElement('div');
        wrap.className = 'mm-dp mm-classic-dp';
        wrap.innerHTML = '<button type="button" class="mm-dp-btn"><i class="fa-light fa-calendar" aria-hidden="true"></i><span>' + t('ui.pick_date', 'Pick a date') + '</span></button><div class="mm-dp-pop"></div>';
        return wrap;
    }

    function enhanceDateInput(input) {
        if (!input || input.dataset.mmDp === '1' || input.closest('.mm-dp')) return;
        if (input.type === 'hidden') return;
        input.dataset.mmDp = '1';
        var wrap = makeWrap();
        input.parentNode.insertBefore(wrap, input);
        input.classList.add('mm-dp-native');
        if (input.type === 'date') {
            input.setAttribute('data-mm-iso', input.value || '');
        }
        bindPicker(wrap, function () {
            if (input.type === 'date' || /^\d{4}-\d{2}-\d{2}/.test(input.value || '')) {
                return jalaliFromIso(input.value);
            }
            return latinDigits(input.value || '');
        }, function (jalali) {
            var iso = isoFromJalali(jalali);
            if (input.type === 'date' || input.getAttribute('data-mm-iso') !== null || /^\d{4}-\d{2}-\d{2}/.test(input.value || '') || input.value === '') {
                input.value = iso;
            } else {
                input.value = jalali;
            }
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
    }

    function enhanceTimestamp() {
        var box = document.getElementById('timestampdiv');
        if (!box || box.dataset.mmDp === '1') return;
        var year = document.getElementById('aa');
        var month = document.getElementById('mm');
        var day = document.getElementById('jj');
        if (!year || !month || !day) return;
        box.dataset.mmDp = '1';
        box.classList.add('mm-classic-stamp');
        var wrap = makeWrap();
        box.insertBefore(wrap, box.firstChild);
        bindPicker(wrap, function () {
            var iso = year.value + '-' + pad(month.value) + '-' + pad(day.value);
            return jalaliFromIso(iso);
        }, function (jalali) {
            var iso = isoFromJalali(jalali).split('-');
            year.value = iso[0];
            month.value = iso[1];
            day.value = String(parseInt(iso[2], 10));
            year.dispatchEvent(new Event('change', { bubbles: true }));
        });
    }

    function enhanceAll() {
        document.querySelectorAll('input[type="date"], input.datepicker, input.hasDatepicker, input[name*="date"], input[id*="date"]').forEach(enhanceDateInput);
        enhanceTimestamp();
    }

    document.addEventListener('click', function (ev) {
        if (!ev.target.closest || !ev.target.closest('.mm-classic-dp')) closeAll();
    });

    var scheduled = false;
    function scheduleEnhance() {
        if (scheduled) return;
        scheduled = true;
        window.setTimeout(function () {
            scheduled = false;
            enhanceAll();
        }, 120);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enhanceAll);
    } else {
        enhanceAll();
    }
    window.setTimeout(enhanceAll, 400);
    window.setTimeout(enhanceAll, 1200);
    if (window.MutationObserver) {
        new MutationObserver(scheduleEnhance).observe(document.documentElement, { childList: true, subtree: true });
    }
    window.MegaMainDates = { jalaliFromIso: jalaliFromIso, isoFromJalali: isoFromJalali, enhanceAll: enhanceAll };
})(window, document);
