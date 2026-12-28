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
megamain_assert(strpos($plugin, 'مگامین') !== false, 'persian plugin name');
megamain_assert(is_readable($root . '/assets/vendor/react.production.min.js'), 'react vendor');
megamain_assert(is_readable($root . '/assets/vendor/react-dom.production.min.js'), 'react-dom vendor');
megamain_assert(is_readable($root . '/assets/vendor/htm.umd.js'), 'htm vendor');
megamain_assert(is_readable($root . '/assets/js/app.js'), 'react app');
megamain_assert(is_readable($root . '/assets/js/api.js'), 'api client');
megamain_assert(is_readable($root . '/assets/css/admin.css'), 'admin css');
megamain_assert(is_readable($root . '/assets/fonts/Vazirmatn-Regular.woff2'), 'vazirmatn font');

$app = file_get_contents($root . '/assets/js/app.js');
megamain_assert(strpos($app, 'admin-ajax') === false, 'react app does not call admin-ajax');
megamain_assert(strpos($app, 'MegaMainApi') !== false, 'react app uses API client');

$api = file_get_contents($root . '/assets/js/api.js');
megamain_assert(strpos($api, 'X-WP-Nonce') !== false, 'api sends rest nonce');
megamain_assert(strpos($api, 'admin-ajax') === false, 'api client does not call admin-ajax');

$rest = file_get_contents($root . '/includes/class-megamain-rest.php');
megamain_assert(strpos($rest, 'megamain/v1') !== false, 'rest namespace');
megamain_assert(strpos($rest, '/bootstrap') !== false, 'bootstrap route');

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

if ($fail) {
    echo "FAILED $fail\n";
    exit(1);
}
echo "ALL OK\n";
