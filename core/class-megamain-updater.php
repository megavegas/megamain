<?php
/**
 * Self-update from the public GitHub repository when VERSION changes.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Updater
{
    const REPO = 'megavegas/megamain';
    const CACHE_KEY = 'megamain_github_remote';
    const LOCK_KEY = 'megamain_updating';
    const CRON_HOOK = 'megamain_cron_update';

    public static function boot()
    {
        add_filter('pre_set_site_transient_update_plugins', array(__CLASS__, 'inject_update'));
        add_filter('site_transient_update_plugins', array(__CLASS__, 'inject_update'));
        add_filter('plugins_api', array(__CLASS__, 'plugin_info'), 20, 3);
        add_filter('upgrader_source_selection', array(__CLASS__, 'fix_source_dir'), 10, 4);
        add_filter('auto_update_plugin', array(__CLASS__, 'allow_auto_update'), 10, 2);
        add_filter('http_request_args', array(__CLASS__, 'github_headers'), 10, 2);
        add_action(self::CRON_HOOK, array(__CLASS__, 'cron_check'));
        add_action('admin_init', array(__CLASS__, 'maybe_auto_update'));
        add_action('upgrader_process_complete', array(__CLASS__, 'clear_cache'));

        if (!wp_next_scheduled(self::CRON_HOOK)) {
            wp_schedule_event(time() + 180, 'twicedaily', self::CRON_HOOK);
        }
    }

    public static function current_version()
    {
        $file = MEGAMAIN_DIR . 'VERSION';
        if (is_readable($file)) {
            $version = trim((string) file_get_contents($file));
            if (preg_match('/^\d+\.\d+\.\d+$/', $version)) {
                return $version;
            }
        }
        return MEGAMAIN_VERSION;
    }

    public static function remote($force = false)
    {
        if (!$force) {
            $cached = get_transient(self::CACHE_KEY);
            if (is_array($cached) && !empty($cached['version'])) {
                return $cached;
            }
        }
        $version = trim((string) self::fetch_text('https://raw.githubusercontent.com/' . self::REPO . '/main/VERSION'));
        if (!preg_match('/^\d+\.\d+\.\d+$/', $version)) {
            return null;
        }
        $remote = array(
            'version' => $version,
            'package' => 'https://github.com/' . self::REPO . '/archive/refs/heads/main.zip',
            'checked_at' => time(),
        );
        set_transient(self::CACHE_KEY, $remote, 30 * MINUTE_IN_SECONDS);
        return $remote;
    }

    public static function has_update($force = false)
    {
        $remote = self::remote($force);
        return $remote && version_compare($remote['version'], self::current_version(), '>');
    }

    public static function inject_update($transient)
    {
        if (!is_object($transient)) {
            $transient = new stdClass();
        }
        $remote = self::remote(false);
        if (!$remote) {
            return $transient;
        }
        $basename = plugin_basename(MEGAMAIN_FILE);
        $item = (object) array(
            'id' => 'github.com/' . self::REPO,
            'slug' => 'megamain',
            'plugin' => $basename,
            'new_version' => $remote['version'],
            'url' => 'https://github.com/' . self::REPO,
            'package' => $remote['package'],
        );
        if (version_compare($remote['version'], self::current_version(), '>')) {
            $transient->response[$basename] = $item;
            unset($transient->no_update[$basename]);
        } else {
            $transient->no_update[$basename] = $item;
            unset($transient->response[$basename]);
        }
        return $transient;
    }

    public static function plugin_info($result, $action, $args)
    {
        if ($action !== 'plugin_information' || empty($args->slug) || $args->slug !== 'megamain') {
            return $result;
        }
        $remote = self::remote(false);
        if (!$remote) {
            return $result;
        }
        return (object) array(
            'name' => 'مگامین',
            'slug' => 'megamain',
            'version' => $remote['version'],
            'download_link' => $remote['package'],
            'homepage' => 'https://github.com/' . self::REPO,
        );
    }

    public static function fix_source_dir($source, $remote_source, $upgrader, $hook_extra = array())
    {
        unset($upgrader);
        if (!self::is_our_upgrade($hook_extra)) {
            return $source;
        }
        global $wp_filesystem;
        $desired = trailingslashit($remote_source) . 'megamain/';
        if (trailingslashit($source) === $desired) {
            return $source;
        }
        if ($wp_filesystem && $wp_filesystem->move(untrailingslashit($source), untrailingslashit($desired), true)) {
            return $desired;
        }
        return $source;
    }

    public static function allow_auto_update($update, $item)
    {
        $plugin = '';
        if (is_object($item) && !empty($item->plugin)) {
            $plugin = $item->plugin;
        } elseif (is_string($item)) {
            $plugin = $item;
        }
        if ($plugin === plugin_basename(MEGAMAIN_FILE)) {
            return true;
        }
        return $update;
    }

    public static function github_headers($args, $url)
    {
        if (strpos((string) $url, 'github.com') === false && strpos((string) $url, 'githubusercontent.com') === false) {
            return $args;
        }
        if (empty($args['headers']) || !is_array($args['headers'])) {
            $args['headers'] = array();
        }
        $args['headers']['User-Agent'] = 'MegaMain/' . self::current_version() . '; ' . home_url('/');
        $args['timeout'] = max(20, (int) (isset($args['timeout']) ? $args['timeout'] : 20));
        return $args;
    }

    public static function cron_check()
    {
        self::remote(true);
        self::maybe_auto_update(true);
    }

    public static function maybe_auto_update($from_cron = false)
    {
        $settings = MegaMain_Plugin::settings();
        if (empty($settings['auto_update']) || $settings['auto_update'] === '0') {
            return false;
        }
        if (!$from_cron && (!is_admin() || !MegaMain_Security::is_admin_user())) {
            return false;
        }
        if (!self::has_update(false)) {
            return false;
        }
        return self::run_upgrade();
    }

    public static function status($force = false)
    {
        $remote = self::remote($force);
        $checked = ($remote && !empty($remote['checked_at'])) ? (int) $remote['checked_at'] : 0;
        return array(
            'current' => self::current_version(),
            'remote' => $remote ? $remote['version'] : '',
            'update_available' => (bool) self::has_update(false),
            'checked_at' => $checked ? MegaMain_Jalali::format_timestamp($checked, true) : '',
            'repo' => 'https://github.com/' . self::REPO,
            'auto_update' => MegaMain_Plugin::settings()['auto_update'],
        );
    }

    public static function run_upgrade()
    {
        if (get_transient(self::LOCK_KEY)) {
            return false;
        }
        if (!self::has_update(false) && !self::has_update(true)) {
            return false;
        }
        set_transient(self::LOCK_KEY, 1, 10 * MINUTE_IN_SECONDS);
        require_once ABSPATH . 'wp-admin/includes/file.php';
        require_once ABSPATH . 'wp-admin/includes/misc.php';
        require_once ABSPATH . 'wp-admin/includes/plugin.php';
        require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';

        $basename = plugin_basename(MEGAMAIN_FILE);
        $was_active = is_plugin_active($basename);
        $skin = new Automatic_Upgrader_Skin();
        $upgrader = new Plugin_Upgrader($skin);
        $transient = get_site_transient('update_plugins');
        set_site_transient('update_plugins', self::inject_update($transient));
        $result = $upgrader->upgrade($basename);
        if ($was_active && !is_plugin_active($basename)) {
            activate_plugin($basename);
        }
        delete_transient(self::LOCK_KEY);
        self::clear_cache();
        wp_clean_plugins_cache(true);
        return !is_wp_error($result) && $result;
    }

    public static function clear_cache()
    {
        delete_transient(self::CACHE_KEY);
        delete_site_transient('update_plugins');
    }

    public static function deactivate()
    {
        wp_clear_scheduled_hook(self::CRON_HOOK);
        self::clear_cache();
    }

    private static function fetch_text($url)
    {
        $response = wp_remote_get($url, array(
            'timeout' => 15,
            'headers' => array('User-Agent' => 'MegaMain/' . self::current_version()),
        ));
        if (is_wp_error($response) || (int) wp_remote_retrieve_response_code($response) !== 200) {
            return '';
        }
        return (string) wp_remote_retrieve_body($response);
    }

    private static function is_our_upgrade($hook_extra)
    {
        $basename = plugin_basename(MEGAMAIN_FILE);
        if (!is_array($hook_extra)) {
            return false;
        }
        if (!empty($hook_extra['plugin']) && $hook_extra['plugin'] === $basename) {
            return true;
        }
        if (!empty($hook_extra['plugins']) && in_array($basename, (array) $hook_extra['plugins'], true)) {
            return true;
        }
        return false;
    }
}
