<?php
/**
 * Site-wide fonts and icon assets.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Assets
{
    public static function boot()
    {
        add_action('wp_enqueue_scripts', array(__CLASS__, 'enqueue_site'), 100);
        add_action('admin_enqueue_scripts', array(__CLASS__, 'enqueue_site'), 100);
        add_action('login_enqueue_scripts', array(__CLASS__, 'enqueue_site'), 100);
        add_filter('style_loader_tag', array(__CLASS__, 'keep_fonts'), 10, 2);
    }

    public static function enqueue_site()
    {
        wp_enqueue_style('megamain-fonts', self::url('assets/css/fonts.css'), array(), MEGAMAIN_VERSION);
        wp_enqueue_style('megamain-fa-light', self::url('assets/fontawesome/css/all.min.css'), array(), '6.7.2');
        wp_enqueue_style('megamain-fa-force-light', self::url('assets/css/icons.css'), array('megamain-fa-light'), MEGAMAIN_VERSION);
        wp_enqueue_style('megamain-dates', self::url('assets/css/dates.css'), array('megamain-fonts'), MEGAMAIN_VERSION);
        wp_enqueue_script('megamain-dates', self::url('assets/js/dates.js'), array(), MEGAMAIN_VERSION, true);
    }

    public static function url($relative)
    {
        $relative = ltrim(str_replace('\\', '/', $relative), '/');
        $absolute = wp_normalize_path(MEGAMAIN_DIR . $relative);
        $root = wp_normalize_path(ABSPATH);
        $path = '';
        if (strpos($absolute, $root) === 0) {
            $path = '/' . ltrim(substr($absolute, strlen($root)), '/');
        }
        if ($path !== '' && !empty($_SERVER['HTTP_HOST'])) {
            $scheme = is_ssl() ? 'https://' : 'http://';
            return $scheme . sanitize_text_field(wp_unslash($_SERVER['HTTP_HOST'])) . $path;
        }
        if ($path !== '') {
            return $path;
        }
        return MEGAMAIN_URL . $relative;
    }

    public static function admin_head_links()
    {
        echo '<link rel="stylesheet" href="' . esc_url(self::url('assets/css/fonts.css') . '?ver=' . MEGAMAIN_VERSION) . '">';
        echo '<link rel="stylesheet" href="' . esc_url(self::url('assets/fontawesome/css/all.min.css') . '?ver=6.7.2') . '">';
        echo '<link rel="stylesheet" href="' . esc_url(self::url('assets/css/icons.css') . '?ver=' . MEGAMAIN_VERSION) . '">';
        echo '<link rel="stylesheet" href="' . esc_url(self::url('assets/css/admin.css') . '?ver=' . MEGAMAIN_VERSION) . '">';
    }

    public static function keep_fonts($tag, $handle)
    {
        return $tag;
    }
}
