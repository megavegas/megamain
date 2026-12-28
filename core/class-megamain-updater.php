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
        add_action('init', array(__CLASS__, 'maybe_auto_update'), 20);
        add_action('upgrader_process_complete', array(__CLASS__, 'clear_cache'));

        $event = function_exists('wp_get_scheduled_event') ? wp_get_scheduled_event(self::CRON_HOOK) : false;
        if (!$event || empty($event->schedule) || $event->schedule !== 'hourly') {
            wp_clear_scheduled_hook(self::CRON_HOOK);
            wp_schedule_event(time() + 60, 'hourly', self::CRON_HOOK);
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
            if (is_array($cached) && array_key_exists('version', $cached)) {
                return !empty($cached['version']) ? $cached : null;
            }
        }
        $version = self::fetch_remote_version();
        if (!preg_match('/^\d+\.\d+\.\d+$/', $version)) {
            set_transient(self::CACHE_KEY, array(
                'version' => '',
                'package' => self::package_url(),
                'checked_at' => time(),
                'error' => MegaMain_I18n::t('rest.git_failed'),
            ), 2 * MINUTE_IN_SECONDS);
            return null;
        }
        $remote = array(
            'version' => $version,
            'package' => self::package_url(),
            'checked_at' => time(),
            'error' => '',
        );
        set_transient(self::CACHE_KEY, $remote, 5 * MINUTE_IN_SECONDS);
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
            'name' => MegaMain_I18n::t('app.brand'),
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
        $host = strtolower((string) wp_parse_url((string) $url, PHP_URL_HOST));
        $allowed = array('github.com', 'api.github.com', 'raw.githubusercontent.com', 'codeload.github.com', 'cdn.jsdelivr.net');
        if (!in_array($host, $allowed, true)) {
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
        if (!$from_cron && (!is_admin() || (defined('REST_REQUEST') && REST_REQUEST) || wp_doing_ajax() || !MegaMain_Security::is_admin_user())) {
            return false;
        }
        if (!self::has_update(false)) {
            return false;
        }
        $updated = self::run_upgrade();
        if ($updated && !$from_cron && !headers_sent()) {
            $uri = isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '';
            $path = (string) wp_parse_url($uri, PHP_URL_PATH);
            $query = (string) wp_parse_url($uri, PHP_URL_QUERY);
            $target = home_url($path !== '' ? $path : '/wp-admin/');
            if ($query !== '') {
                $target .= '?' . $query;
            }
            wp_safe_redirect($target);
            exit;
        }
        return $updated;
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
            'error' => $remote ? '' : MegaMain_I18n::t('rest.git_failed'),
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
        $packages = self::package_urls();
        $result = false;
        foreach ($packages as $package) {
            $remote = self::remote(false);
            if (!is_array($remote)) {
                $remote = array('version' => self::current_version(), 'package' => $package, 'checked_at' => time());
            }
            $remote['package'] = $package;
            set_transient(self::CACHE_KEY, $remote, 5 * MINUTE_IN_SECONDS);
            $transient = get_site_transient('update_plugins');
            set_site_transient('update_plugins', self::inject_update($transient));
            $result = $upgrader->upgrade($basename);
            if (!is_wp_error($result) && $result) {
                break;
            }
        }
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

    private static function fetch_remote_version()
    {
        $bust = (string) time();
        $sources = array(
            'https://raw.githubusercontent.com/' . self::REPO . '/main/VERSION?t=' . $bust,
            'https://api.github.com/repos/' . self::REPO . '/contents/VERSION?ref=main',
            'https://cdn.jsdelivr.net/gh/' . self::REPO . '@main/VERSION?t=' . $bust,
            'https://raw.githubusercontent.com/' . self::REPO . '/main/megamain.php?t=' . $bust,
        );
        $best = '';
        foreach ($sources as $url) {
            $body = trim((string) self::fetch_text($url));
            if ($body === '') {
                continue;
            }
            if (strpos($url, 'api.github.com') !== false) {
                $json = json_decode($body, true);
                if (is_array($json) && !empty($json['content'])) {
                    $body = trim((string) base64_decode(str_replace(array("\n", "\r"), '', (string) $json['content'])));
                }
            }
            if (strpos($url, 'megamain.php') !== false && preg_match('/^[ \t\/*#@]*Version:\s*([0-9]+\.[0-9]+\.[0-9]+)/mi', $body, $match)) {
                $body = $match[1];
            }
            if (!preg_match('/^\d+\.\d+\.\d+$/', $body)) {
                continue;
            }
            if ($best === '' || version_compare($body, $best, '>')) {
                $best = $body;
            }
        }
        return $best;
    }

    private static function package_urls()
    {
        return array(
            'https://codeload.github.com/' . self::REPO . '/zip/refs/heads/main',
            'https://github.com/' . self::REPO . '/archive/refs/heads/main.zip',
        );
    }

    private static function package_url()
    {
        $urls = self::package_urls();
        return $urls[0];
    }

    private static function fetch_text($url)
    {
        $response = wp_remote_get($url, array(
            'timeout' => 20,
            'headers' => array(
                'User-Agent' => 'MegaMain/' . self::current_version(),
                'Accept' => 'application/vnd.github+json, text/plain, */*',
            ),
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
