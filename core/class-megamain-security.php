<?php
/**
 * Admin-only access for MegaMain UI and APIs.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Security
{
    public static function boot()
    {
        add_action('admin_init', array(__CLASS__, 'block_non_admin'), 0);
        add_filter('rest_authentication_errors', array(__CLASS__, 'rest_auth'), 99);
        add_filter('rest_pre_dispatch', array(__CLASS__, 'rest_pre_dispatch'), 10, 3);
        add_filter('login_redirect', array(__CLASS__, 'login_redirect'), 10, 3);
        add_filter('show_admin_bar', array(__CLASS__, 'show_admin_bar'));
        add_action('wp_login', array(__CLASS__, 'after_login'), 10, 2);
    }

    public static function is_admin_user($user = null)
    {
        if ($user instanceof WP_User) {
            return user_can($user, 'manage_options') && in_array('administrator', (array) $user->roles, true);
        }
        if (!is_user_logged_in()) {
            return false;
        }
        $current = wp_get_current_user();
        return current_user_can('manage_options') && in_array('administrator', (array) $current->roles, true);
    }

    public static function can_admin()
    {
        MegaMain_I18n::use_admin_locale();
        if (!self::is_admin_user()) {
            return false;
        }
        if (php_sapi_name() === 'cli' || (defined('WP_CLI') && WP_CLI)) {
            return true;
        }
        $nonce = self::request_nonce();
        return $nonce !== '' && (bool) wp_verify_nonce($nonce, 'wp_rest');
    }

    public static function block_non_admin()
    {
        if (wp_doing_ajax() || wp_doing_cron()) {
            return;
        }
        if (defined('REST_REQUEST') && REST_REQUEST) {
            return;
        }
        if (!is_user_logged_in()) {
            return;
        }
        if (self::is_admin_user()) {
            return;
        }
        wp_safe_redirect(home_url('/'));
        exit;
    }

    public static function rest_auth($result)
    {
        if (!self::is_megamain_rest()) {
            return $result;
        }
        MegaMain_I18n::use_admin_locale();
        if (self::is_public_release_request()) {
            return $result;
        }
        if (!is_user_logged_in()) {
            return new WP_Error('megamain_auth', MegaMain_I18n::t('rest.login'), array('status' => 401));
        }
        if (!self::is_admin_user()) {
            return new WP_Error('megamain_forbidden', MegaMain_I18n::t('rest.admin_only'), array('status' => 403));
        }
        return $result;
    }

    public static function rest_pre_dispatch($result, $server, $request)
    {
        unset($server);
        $route = $request instanceof WP_REST_Request ? (string) $request->get_route() : '';
        if (strpos($route, '/megamain/v1') === 0) {
            MegaMain_I18n::use_admin_locale();
            if (MegaMain_Updater::is_public_route($route)) {
                return $result;
            }
            if (!self::is_admin_user()) {
                return new WP_Error('megamain_forbidden', MegaMain_I18n::t('rest.admin_only'), array('status' => is_user_logged_in() ? 403 : 401));
            }
            $nonce = $request->get_header('X-WP-Nonce');
            if (php_sapi_name() !== 'cli' && (!$nonce || !wp_verify_nonce($nonce, 'wp_rest'))) {
                return new WP_Error('megamain_nonce', MegaMain_I18n::t('rest.bad_nonce'), array('status' => 403));
            }
        }

        $context = $request instanceof WP_REST_Request ? $request->get_param('context') : '';
        if ($context === 'edit' && strpos($route, '/wp/v2/') === 0 && !self::is_admin_user()) {
            return new WP_Error('megamain_forbidden', MegaMain_I18n::t('rest.edit_admin'), array('status' => 403));
        }

        return $result;
    }

    public static function login_redirect($redirect, $requested, $user)
    {
        unset($requested);
        if ($user instanceof WP_User && !self::is_admin_user($user)) {
            return home_url('/');
        }
        return $redirect;
    }

    public static function show_admin_bar($show)
    {
        if (!self::is_admin_user()) {
            return false;
        }
        return $show;
    }

    public static function after_login($login, $user)
    {
        unset($login);
        if ($user instanceof WP_User && !self::is_admin_user($user) && is_admin()) {
            wp_safe_redirect(home_url('/'));
            exit;
        }
    }

    public static function is_public_release_request()
    {
        $uri = isset($_SERVER['REQUEST_URI']) ? (string) wp_unslash($_SERVER['REQUEST_URI']) : '';
        return strpos($uri, '/megamain/v1/release') !== false || strpos($uri, 'rest_route=/megamain/v1/release') !== false;
    }

    public static function is_megamain_rest()
    {
        $uri = isset($_SERVER['REQUEST_URI']) ? (string) wp_unslash($_SERVER['REQUEST_URI']) : '';
        return strpos($uri, '/megamain/v1') !== false || strpos($uri, 'rest_route=/megamain/v1') !== false;
    }

    public static function is_rest_request()
    {
        return defined('REST_REQUEST') && REST_REQUEST;
    }

    private static function request_nonce()
    {
        if (!empty($_SERVER['HTTP_X_WP_NONCE'])) {
            return sanitize_text_field(wp_unslash($_SERVER['HTTP_X_WP_NONCE']));
        }
        if (!empty($_REQUEST['_wpnonce'])) {
            return sanitize_text_field(wp_unslash($_REQUEST['_wpnonce']));
        }
        return '';
    }
}
