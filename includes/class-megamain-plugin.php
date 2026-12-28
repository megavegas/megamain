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

    public static function activate()
    {
        $current = get_option(MEGAMAIN_OPTION, array());
        if (!is_array($current)) {
            $current = array();
        }
        $defaults = array(
            'takeover' => '1',
            'classic_fallback' => '1',
            'auto_update' => '1',
            'disabled_modules' => array(),
        );
        update_option(MEGAMAIN_OPTION, array_merge($defaults, $current));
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
        return array_merge(
            array(
                'takeover' => '1',
                'classic_fallback' => '1',
                'auto_update' => '1',
                'disabled_modules' => array(),
            ),
            $saved
        );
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
