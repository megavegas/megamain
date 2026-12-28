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
        MegaMain_Admin::instance()->hooks();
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
        );
        update_option(MEGAMAIN_OPTION, array_merge($defaults, $current));
    }

    public static function deactivate()
    {
        // Keep settings so a later reactivation restores the same admin shell.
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
