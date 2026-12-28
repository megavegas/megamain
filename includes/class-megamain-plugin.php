<?php
/**
 * Plugin bootstrap.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Plugin
{
    /** @var self|null */
    private static $instance = null;

    public static function instance()
    {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    public function boot()
    {
        MegaMain_Rest::instance()->hooks();
        MegaMain_Modules::boot();
        add_action('init', array($this, 'load_textdomain'));
    }

    public function load_textdomain()
    {
        load_plugin_textdomain('megamain', false, dirname(plugin_basename(MEGAMAIN_FILE)) . '/languages');
    }

    public static function defaults()
    {
        return array(
            'takeover' => '1',
            'classic_fallback' => '1',
            'auto_update' => '1',
            'disabled_modules' => array(),
            'theme_mode' => 'remember',
            'brand_color' => '#465fff',
            'light_bg' => '#f9fafb',
            'light_card' => '#ffffff',
            'dark_bg' => '#000000',
            'dark_card' => '#0a0a0a',
            'radius' => 16,
            'sidebar_width' => 290,
            'direction' => 'auto',
            'menu_mode' => 'offcanvas',
            'menu_search' => '1',
            'menu_icons' => '1',
            'header_updates' => '1',
            'header_site' => '1',
            'header_theme' => '1',
            'header_user' => '1',
            'show_version' => '1',
            'jalali' => '1',
        );
    }

    public static function activate()
    {
        $current = get_option(MEGAMAIN_OPTION, array());
        if (!is_array($current)) {
            $current = array();
        }
        update_option(MEGAMAIN_OPTION, array_merge(self::defaults(), $current));
        $event = function_exists('wp_get_scheduled_event') ? wp_get_scheduled_event('megamain_cron_update') : false;
        if (!$event || empty($event->schedule) || $event->schedule !== 'hourly') {
            wp_clear_scheduled_hook('megamain_cron_update');
            wp_schedule_event(time() + 60, 'hourly', 'megamain_cron_update');
        }
    }

    public static function deactivate()
    {
        MegaMain_Updater::deactivate();
    }

    public static function settings()
    {
        $saved = get_option(MEGAMAIN_OPTION, array());
        if (!is_array($saved)) {
            $saved = array();
        }
        $settings = array_merge(self::defaults(), $saved);
        if (!is_array($settings['disabled_modules'])) {
            $settings['disabled_modules'] = array();
        }
        return $settings;
    }

    public static function shell()
    {
        $settings = self::settings();
        $keys = array(
            'theme_mode', 'brand_color', 'light_bg', 'light_card', 'dark_bg', 'dark_card',
            'radius', 'sidebar_width', 'direction', 'menu_mode', 'menu_search', 'menu_icons',
            'header_updates', 'header_site', 'header_theme', 'header_user', 'show_version', 'jalali',
        );
        $shell = array();
        foreach ($keys as $key) {
            $shell[$key] = $settings[$key];
        }
        $shell['radius'] = (int) $shell['radius'];
        $shell['sidebar_width'] = (int) $shell['sidebar_width'];
        return $shell;
    }

    public static function flag_on($value)
    {
        return $value === true || $value === 1 || $value === '1' || $value === 'true';
    }

    public static function sanitize_color($value, $fallback)
    {
        $value = strtolower(trim((string) $value));
        if (preg_match('/^#[0-9a-f]{6}$/', $value)) {
            return $value;
        }
        return $fallback;
    }

    public static function choice($value, $allowed, $fallback)
    {
        $value = sanitize_key((string) $value);
        return in_array($value, $allowed, true) ? $value : $fallback;
    }

    public static function clamp_int($value, $min, $max, $fallback)
    {
        if ($value === null || $value === '') {
            return $fallback;
        }
        $number = (int) $value;
        if ($number < $min) {
            return $min;
        }
        if ($number > $max) {
            return $max;
        }
        return $number;
    }

    public static function jalali_on()
    {
        return self::flag_on(self::settings()['jalali']);
    }

    public static function format_date($mysql, $with_time = false)
    {
        if (self::jalali_on()) {
            return MegaMain_Jalali::format_mysql($mysql, $with_time);
        }
        if (!$mysql || $mysql === '0000-00-00 00:00:00') {
            return '';
        }
        $ts = strtotime($mysql);
        if (!$ts) {
            return '';
        }
        return $with_time ? wp_date('Y-m-d H:i', $ts) : wp_date('Y-m-d', $ts);
    }

    public static function input_to_mysql($value, $time = '00:00:00')
    {
        $value = trim((string) $value);
        if ($value === '') {
            return '';
        }
        if (self::jalali_on()) {
            return MegaMain_Jalali::jalali_to_mysql($value, $time);
        }
        $value = MegaMain_Jalali::normalize_digits($value);
        if (!preg_match('/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/', $value, $m)) {
            return '';
        }
        $parts = explode(':', (string) $time);
        $hh = isset($parts[0]) ? (int) $parts[0] : 0;
        $ii = isset($parts[1]) ? (int) $parts[1] : 0;
        $ss = isset($parts[2]) ? (int) $parts[2] : 0;
        return sprintf('%04d-%02d-%02d %02d:%02d:%02d', (int) $m[1], (int) $m[2], (int) $m[3], $hh, $ii, $ss);
    }

    public static function is_rtl_shell()
    {
        $direction = self::settings()['direction'];
        if ($direction === 'rtl') {
            return true;
        }
        if ($direction === 'ltr') {
            return false;
        }
        return self::is_rtl() || self::locale_is_fa();
    }

    public static function shell_css()
    {
        $shell = self::shell();
        $brand = self::sanitize_color($shell['brand_color'], '#465fff');
        $light_bg = self::sanitize_color($shell['light_bg'], '#f9fafb');
        $light_card = self::sanitize_color($shell['light_card'], '#ffffff');
        $dark_bg = self::sanitize_color($shell['dark_bg'], '#000000');
        $dark_card = self::sanitize_color($shell['dark_card'], '#0a0a0a');
        $radius = self::clamp_int($shell['radius'], 0, 32, 16);
        $width = self::clamp_int($shell['sidebar_width'], 220, 380, 290);
        $soft = self::soft_color($brand);
        return ':root{--mm-brand:' . $brand . ';--mm-brand-soft:' . $soft . ';--mm-bg:' . $light_bg . ';--mm-card:' . $light_card . ';--mm-sidebar:' . $light_card . ';--mm-radius:' . $radius . 'px;--mm-sidebar-w:' . $width . 'px;}'
            . 'html.dark{--mm-bg:' . $dark_bg . ';--mm-card:' . $dark_card . ';--mm-sidebar:' . $dark_bg . ';--mm-brand-soft:#1a1a1a;}';
    }

    private static function soft_color($hex)
    {
        $hex = ltrim($hex, '#');
        $r = hexdec(substr($hex, 0, 2));
        $g = hexdec(substr($hex, 2, 2));
        $b = hexdec(substr($hex, 4, 2));
        return 'rgba(' . $r . ',' . $g . ',' . $b . ',0.14)';
    }

    public static function is_rtl()
    {
        return is_rtl();
    }

    public static function locale_is_fa()
    {
        $candidates = array(determine_locale(), get_locale(), (string) get_option('WPLANG'));
        if (function_exists('get_user_locale') && is_user_logged_in()) {
            $candidates[] = get_user_locale();
        }
        foreach ($candidates as $locale) {
            if (is_string($locale) && strpos($locale, 'fa') === 0) {
                return true;
            }
        }
        return false;
    }
}
