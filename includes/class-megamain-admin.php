<?php
/**
 * Replaces wp-admin chrome with the React TailAdmin shell.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Admin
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

    public function hooks()
    {
        add_action('admin_menu', array($this, 'register_menu'));
        add_action('admin_menu', array($this, 'remember_menu'), 1000);
        add_action('admin_menu', array($this, 'maybe_render_app'), 99999);
        add_action('admin_enqueue_scripts', array($this, 'embed_assets'));
        add_filter('admin_body_class', array($this, 'embed_body_class'));
        add_filter('wp_redirect', array($this, 'embed_redirect'), 99);
        add_action('wp_ajax_megamain_keepalive', array($this, 'keepalive'));
        add_action('admin_init', array($this, 'deny_classic_for_non_admin'), 1);
        add_action('admin_init', array($this, 'allow_admin_frames'), 0);
        add_action('admin_init', array($this, 'catch_framed_admin'), 2);
    }

    public function allow_admin_frames()
    {
        if (headers_sent()) {
            return;
        }
        header('X-Frame-Options: SAMEORIGIN');
        header("Content-Security-Policy: frame-ancestors 'self';");
    }

    public function framed_request()
    {
        $dest = isset($_SERVER['HTTP_SEC_FETCH_DEST']) ? strtolower(sanitize_text_field(wp_unslash($_SERVER['HTTP_SEC_FETCH_DEST']))) : '';
        return $dest === 'iframe' || $dest === 'frame';
    }

    public function catch_framed_admin()
    {
        if (!$this->framed_request() || isset($_GET['megamain-embed'])) {
            return;
        }
        if (strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET')) !== 'GET') {
            return;
        }
        if (!is_admin() || wp_doing_ajax()) {
            return;
        }
        $uri = isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '';
        $path = (string) wp_parse_url($uri, PHP_URL_PATH);
        $query = (string) wp_parse_url($uri, PHP_URL_QUERY);
        if ($path === '' || strpos($path, '/wp-admin') === false) {
            return;
        }
        $host = !empty($_SERVER['HTTP_HOST']) ? sanitize_text_field(wp_unslash($_SERVER['HTTP_HOST'])) : '';
        if ($host === '') {
            return;
        }
        $scheme = is_ssl() ? 'https://' : 'http://';
        $target = $scheme . $host . $path . ($query !== '' ? '?' . $query : '');
        wp_safe_redirect(add_query_arg('megamain-embed', '1', $target));
        exit;
    }

    public function register_menu()
    {
        add_menu_page(
            MegaMain_I18n::t('shell.title'),
            MegaMain_I18n::t('shell.menu'),
            'manage_options',
            'megamain',
            array($this, 'render_settings_fallback'),
            'dashicons-layout',
            3
        );
    }

    public function render_settings_fallback()
    {
        echo '<div class="wrap"><h1>' . esc_html(MegaMain_I18n::t('shell.title')) . '</h1><p>' . esc_html(MegaMain_I18n::t('shell.fallback')) . '</p></div>';
    }

    public function deny_classic_for_non_admin()
    {
        if (!is_user_logged_in() || MegaMain_Security::is_admin_user()) {
            return;
        }
        wp_safe_redirect(home_url('/'));
        exit;
    }

    public function remember_menu()
    {
        if (is_user_logged_in()) {
            MegaMain_Menu::remember();
        }
    }

    public function maybe_render_app()
    {
        if (!$this->should_takeover()) {
            return;
        }
        $this->render_app();
        exit;
    }

    public function should_takeover()
    {
        if (!is_admin() || wp_doing_ajax() || wp_doing_cron()) {
            return false;
        }
        if (php_sapi_name() === 'cli' || (defined('REST_REQUEST') && REST_REQUEST) || (defined('WP_CLI') && WP_CLI)) {
            return false;
        }
        if (!MegaMain_Security::is_admin_user()) {
            return false;
        }
        $settings = MegaMain_Plugin::settings();
        if (empty($settings['takeover']) || $settings['takeover'] === '0') {
            return false;
        }
        if (isset($_GET['megamain']) && sanitize_key(wp_unslash($_GET['megamain'])) === 'off') {
            return false;
        }
        if ($this->embed_request() || $this->framed_request()) {
            return false;
        }
        if (MegaMain_Builders::is_editor_request()) {
            return false;
        }
        if (defined('IFRAME_REQUEST') && IFRAME_REQUEST) {
            return false;
        }

        global $pagenow;
        $skip = array(
            'customize.php',
            'admin-ajax.php',
            'admin-post.php',
            'async-upload.php',
            'media-upload.php',
            'update.php',
            'authorize-application.php',
            'site-editor.php',
        );
        if (in_array($pagenow, $skip, true)) {
            return false;
        }

        /**
         * Allow sites to keep the native admin on selected screens.
         *
         * @param bool $takeover Whether MegaMain should replace the screen.
         */
        return (bool) apply_filters('megamain_takeover', true);
    }

    public function embed_request()
    {
        return isset($_GET['megamain-embed']) || isset($_POST['megamain-embed']) || $this->framed_request();
    }

    public function embed_redirect($url)
    {
        if (!$this->embed_request() || !is_string($url) || $url === '') {
            return $url;
        }
        return MegaMain_Assets::embed_redirect($url);
    }

    public function embed_assets()
    {
        if (!$this->embed_request()) {
            return;
        }
        wp_enqueue_style('megamain-embed', MegaMain_Assets::url('assets/css/embed.css'), array(), MEGAMAIN_VERSION);
        wp_enqueue_script('megamain-embed', MegaMain_Assets::url('assets/js/embed.js'), array(), MEGAMAIN_VERSION, true);
    }

    public function embed_body_class($classes)
    {
        if ($this->embed_request()) {
            $classes .= ' megamain-embed';
        }
        return $classes;
    }

    public function keepalive()
    {
        if (!MegaMain_Security::is_admin_user()) {
            wp_send_json_error(array('message' => 'forbidden'), 403);
        }
        check_ajax_referer('wp_rest');
        wp_send_json_success(array('ok' => true));
    }

    private function render_app()
    {
        $user = wp_get_current_user();
        $rtl = MegaMain_Plugin::is_rtl_shell();
        $locale = determine_locale();
        $boot = array(
            'version' => MEGAMAIN_VERSION,
            'rest' => esc_url_raw(rest_url('megamain/v1/')),
            'wpRest' => esc_url_raw(rest_url()),
            'nonce' => wp_create_nonce('wp_rest'),
            'adminUrl' => admin_url(),
            'ajaxUrl' => admin_url('admin-ajax.php'),
            'homeUrl' => home_url('/'),
            'logoutUrl' => wp_logout_url(home_url('/')),
            'classicUrl' => add_query_arg('megamain', 'off'),
            'pluginUrl' => MEGAMAIN_URL,
            'locale' => $locale,
            'lang' => MegaMain_I18n::lang(),
            'rtl' => $rtl,
            'fa' => MegaMain_I18n::lang() === 'fa',
            'i18n' => MegaMain_I18n::catalog(),
            'route' => MegaMain_Menu::current_route(),
            'menu' => MegaMain_Menu::remember(),
            'shell' => MegaMain_Plugin::shell(),
            'pageBuilder' => MegaMain_Builders::payload(),
            'user' => array(
                'id' => (int) $user->ID,
                'name' => $user->display_name,
                'email' => $user->user_email,
                'avatar' => get_avatar_url($user->ID, array('size' => 64)),
            ),
        );

        nocache_headers();
        if (!headers_sent()) {
            header('X-Frame-Options: SAMEORIGIN');
            header("Content-Security-Policy: frame-ancestors 'self';");
        }
        header('Content-Type: text/html; charset=' . get_bloginfo('charset'));
        $dir = $rtl ? 'rtl' : 'ltr';
        $lang = esc_attr(str_replace('_', '-', $locale));
        echo '<!DOCTYPE html><html class="megamain-html" dir="' . esc_attr($dir) . '" lang="' . $lang . '"><head>';
        echo '<meta charset="' . esc_attr(get_bloginfo('charset')) . '">';
        echo '<meta name="viewport" content="width=device-width, initial-scale=1">';
        echo '<title>' . esc_html(wp_get_document_title()) . '</title>';
        MegaMain_Assets::admin_head_links();
        $theme_mode = MegaMain_Plugin::shell()['theme_mode'];
        echo '<script>(function(){var m=' . wp_json_encode($theme_mode) . ';var dark=false;if(m==="dark"){dark=true;}else if(m==="light"){dark=false;}else if(m==="system"){dark=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;}else{dark=localStorage.getItem("megamain-theme")==="dark";}if(dark){document.documentElement.classList.add("dark");}})();</script>';
        echo '</head><body class="megamain-body' . (MegaMain_Assets::megao_active() ? ' megao-classic-editor' : '') . '">';
        echo '<div id="megamain-root"></div>';
        echo '<script>if(window.parent!==window){var u=new URL(window.location.href);if(u.searchParams.get("megamain-embed")!=="1"){u.searchParams.set("megamain-embed","1");u.searchParams.delete("megamain");window.location.replace(u.toString());}}</script>';
        echo '<script>window.MegaMainBoot = ' . wp_json_encode($boot) . ';</script>';
        echo '<script src="' . esc_url(MegaMain_Assets::url('assets/vendor/react.production.min.js') . '?ver=18.3.1') . '"></script>';
        echo '<script src="' . esc_url(MegaMain_Assets::url('assets/vendor/react-dom.production.min.js') . '?ver=18.3.1') . '"></script>';
        echo '<script src="' . esc_url(MegaMain_Assets::url('assets/vendor/htm.umd.js') . '?ver=3.1.1') . '"></script>';
        echo '<script src="' . esc_url(MegaMain_Assets::same_origin(includes_url('js/utils.min.js'))) . '"></script>';
        echo '<script src="' . esc_url(MegaMain_Assets::url('assets/js/api.js') . '?ver=' . MEGAMAIN_VERSION) . '"></script>';
        echo '<script src="' . esc_url(MegaMain_Assets::url('assets/js/ui.js') . '?ver=' . MEGAMAIN_VERSION) . '"></script>';
        MegaMain_Assets::print_editor_scripts();
        echo '<script src="' . esc_url(MegaMain_Assets::url('assets/js/app.js') . '?ver=' . MEGAMAIN_VERSION) . '"></script>';
        echo '</body></html>';
    }
}
