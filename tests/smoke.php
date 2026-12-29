<?php
/**
 * Offline checks that do not need WordPress.
 */

if (!defined('ABSPATH')) {
    define('ABSPATH', __DIR__);
}

$fail = 0;

function megamain_assert($ok, $label)
{
    global $fail;
    if ($ok) {
        echo "OK  $label\n";
        return;
    }
    $fail++;
    echo "FAIL  $label\n";
}

$root = dirname(__DIR__);
$plugin = file_get_contents($root . '/megamain.php');
megamain_assert(strpos($plugin, 'Plugin Name:') !== false, 'plugin header');
megamain_assert(strpos($plugin, 'MegaMain') !== false, 'plugin name');
megamain_assert(is_readable($root . '/assets/vendor/react.production.min.js'), 'react vendor');
megamain_assert(is_readable($root . '/assets/vendor/react-dom.production.min.js'), 'react-dom vendor');
megamain_assert(is_readable($root . '/assets/vendor/htm.umd.js'), 'htm vendor');
megamain_assert(is_readable($root . '/assets/js/app.js'), 'react app');
megamain_assert(is_readable($root . '/assets/js/api.js'), 'api client');
megamain_assert(is_readable($root . '/assets/css/admin.css'), 'admin css');
$adminCss = file_get_contents($root . '/assets/css/admin.css');
megamain_assert(strpos($adminCss, 'backdrop-filter: blur(22px)') !== false && strpos($adminCss, 'rgba(0, 0, 0, 0.78)') !== false, 'dark blurred menu overlay');
megamain_assert(!preg_match('/^\.mm-overlay \{\s*display:\s*none;/m', $adminCss), 'menu overlay stays visible');
megamain_assert(is_readable($root . '/assets/fonts/iransans/IRANSansX-Regular.woff2'), 'iransans font');
megamain_assert(is_readable($root . '/assets/fontawesome/webfonts/fa-light-300.woff2'), 'font awesome light');
megamain_assert(is_readable($root . '/assets/js/dates.js'), 'classic datepicker');
megamain_assert(is_readable($root . '/assets/css/fonts.css'), 'fonts css');
megamain_assert(is_readable($root . '/modules/posts/module.php'), 'posts module');
megamain_assert(is_readable($root . '/modules/updates/module.php'), 'updates module');
$app = file_get_contents($root . '/assets/js/app.js');
megamain_assert(strpos($app, 'mm-overlay') !== false && strpos($app, 'setNavOpen(false)') !== false, 'overlay click closes menu');
megamain_assert(strpos($app, 'classic.retry') !== false && strpos($app, 'megamain-embed') !== false, 'compatible screen retries framed admin');
megamain_assert(strpos($app, "searchParams.delete('mmretry')") !== false, 'retry query stays out of the shell url');
$adminPhp = file_get_contents($root . '/includes/class-megamain-admin.php');
megamain_assert(strpos($adminPhp, "frame-ancestors 'self'") !== false && strpos($adminPhp, 'catch_framed_admin') !== false, 'admin frames stay allowed');
$fa = file_get_contents($root . '/languages/fa.json');
$en = file_get_contents($root . '/languages/en.json');
megamain_assert(strpos($app, "t('app.updates')") !== false && strpos($fa, 'بروزرسانی') !== false, 'updates ui');
megamain_assert(strpos($app, "t('shell.title')") !== false && strpos($fa, 'تنظیمات پوسته ادمین') !== false, 'megamain settings ui');
megamain_assert(strpos($app, "t('menu.mode')") !== false && strpos($fa, 'رنگ اصلی') !== false, 'shell settings tabs');
megamain_assert(strpos($app, "t('look.themes')") !== false && strpos($fa, 'پس‌زمینه دکمه اصلی') !== false, 'detailed look settings');
megamain_assert(strpos($app, "t('builder.use')") !== false && strpos($en, 'Use page builder') !== false, 'page builder settings');
foreach (array('fa', 'ar', 'en', 'fr', 'ru', 'hi', 'ur') as $lang) {
    megamain_assert(is_readable($root . '/languages/' . $lang . '.json'), 'language ' . $lang);
}
megamain_assert(is_readable($root . '/includes/class-megamain-builders.php'), 'page builder core');
$ui = file_get_contents($root . '/assets/js/ui.js');
megamain_assert(strpos($ui, 'ColorPicker') !== false && strpos($ui, 'SAMPLE_COLORS') !== false, 'professional color picker');
$pluginPhp = file_get_contents($root . '/includes/class-megamain-plugin.php');
megamain_assert(strpos($pluginPhp, 'function shell_css') !== false && strpos($pluginPhp, 'menu_mode') !== false, 'shell settings defaults');
megamain_assert(is_readable($root . '/includes/class-megamain-look.php'), 'look settings core');
megamain_assert(is_readable($root . '/core/class-megamain-security.php'), 'security core');
megamain_assert(is_readable($root . '/core/class-megamain-updater.php'), 'updater core');
megamain_assert(is_readable($root . '/assets/js/tinymce-bridge.js'), 'tinymce bridge');
megamain_assert(is_readable($root . '/assets/js/embed.js'), 'embed bridge');
megamain_assert(is_readable($root . '/core/class-megamain-companions.php'), 'companions core');
megamain_assert(is_readable($root . '/core/class-megamain-megatran.php'), 'megatran bridge');
megamain_assert(is_readable($root . '/modules/megatran/module.php'), 'megatran module');
foreach (array('fa', 'ar', 'en', 'fr', 'ru', 'hi', 'ur') as $lang) {
    $catalog = json_decode((string) file_get_contents($root . '/languages/' . $lang . '.json'), true);
    megamain_assert(is_array($catalog) && isset($catalog['tran.open']) && isset($catalog['tran.translations']), 'megatran strings ' . $lang);
}
megamain_assert(is_readable($root . '/modules/companions/module.php'), 'companions module');
megamain_assert(strpos($app, "t('editor.content')") !== false && strpos($app, "t('editor.seo')") !== false && strpos($app, "t('editor.display')") !== false, 'editor tabs');
megamain_assert(strpos($app, 'TinyBox') !== false, 'tinymce editor ui');
megamain_assert(strpos($app, 'TranFlags') !== false && strpos($app, 'megatran/posts/') !== false && strpos($app, "t('tran.open')") !== false, 'megatran editor and list ui');
megamain_assert(strpos($app, 'mm-sidebar .mm-search input') !== false && strpos($app, 'itemIsCurrent') !== false, 'offcanvas menu search');
megamain_assert(strpos($app, 'نمای کلاسیک') === false, 'classic view button removed');
$menuPhp = file_get_contents($root . '/includes/class-megamain-menu.php');
megamain_assert(strpos($menuPhp, 'html_entity_decode') !== false && strpos($menuPhp, 'clean_title') !== false, 'menu urls and titles');
$updater = file_get_contents($root . '/core/class-megamain-updater.php');
megamain_assert(strpos($updater, 'https://megashell.ir') !== false && strpos($updater, '/wp-json/megamain/v1/release') !== false && strpos($updater, 'api.github.com') !== false, 'hub update source');

$app = file_get_contents($root . '/assets/js/app.js');
megamain_assert(strpos($app, 'admin-ajax') === false, 'react app does not call admin-ajax');
megamain_assert(strpos($app, 'MegaMainApi') !== false, 'react app uses API client');

$api = file_get_contents($root . '/assets/js/api.js');
megamain_assert(strpos($api, 'X-WP-Nonce') !== false, 'api sends rest nonce');
megamain_assert(strpos($api, 'admin-ajax') === false, 'api client does not call admin-ajax');
megamain_assert(strpos($api, 'JSON.parse') !== false && strpos($api, 'res.json()') === false, 'api reads json safely');
$updater = file_get_contents($root . '/core/class-megamain-updater.php');
megamain_assert(strpos($updater, 'REST_REQUEST') !== false && strpos($updater, 'wp_safe_redirect') !== false, 'updates skip rest requests');

$rest = file_get_contents($root . '/includes/class-megamain-rest.php');
megamain_assert(strpos($rest, 'megamain/v1') !== false, 'rest namespace');
megamain_assert(strpos($rest, '/bootstrap') !== false, 'bootstrap route');
$security = file_get_contents($root . '/core/class-megamain-security.php');
megamain_assert(strpos($security, 'administrator') !== false, 'admin role gate');
$posts = file_get_contents($root . '/modules/posts/module.php');
megamain_assert(strpos($posts, 'MegaMain_Security') !== false, 'posts routes are admin only');

require_once $root . '/includes/class-megamain-jalali.php';
if (!class_exists('MegaMain_Plugin')) {
    class MegaMain_Plugin
    {
        public static function locale_is_fa()
        {
            return true;
        }
    }
}
if (!function_exists('wp_date')) {
    function wp_date($format, $ts)
    {
        return gmdate($format, $ts);
    }
}

list($jy, $jm, $jd) = MegaMain_Jalali::gregorian_to_jalali(2026, 3, 21);
megamain_assert($jy === 1405 && $jm === 1 && $jd === 1, 'Nowruz 1405');

list($jy, $jm, $jd) = MegaMain_Jalali::gregorian_to_jalali(2025, 3, 21);
megamain_assert($jy === 1404 && $jm === 1 && $jd === 1, 'Nowruz 1404');

list($gy, $gm, $gd) = MegaMain_Jalali::jalali_to_gregorian(1405, 1, 1);
megamain_assert($gy === 2026 && $gm === 3 && $gd === 21, 'jalali to gregorian nowruz');
megamain_assert(MegaMain_Jalali::to_persian_digits('1405/01/01') === '۱۴۰۵/۰۱/۰۱', 'persian digits');

if ($fail) {
    echo "FAILED $fail\n";
    exit(1);
}
echo "ALL OK\n";
