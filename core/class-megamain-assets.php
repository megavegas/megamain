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
        wp_enqueue_style('megamain-dates', self::url('assets/css/dates.css'), array('megamain-fonts'), MEGAMAIN_VERSION);
        wp_enqueue_script('megamain-dates', self::url('assets/js/dates.js'), array(), MEGAMAIN_VERSION, true);
        wp_add_inline_script('megamain-dates', 'window.MegaMainShell=' . wp_json_encode(array(
            'jalali' => MegaMain_Plugin::settings()['jalali'],
            'lang' => MegaMain_I18n::lang(),
            'i18n' => MegaMain_I18n::catalog(),
        )) . ';', 'before');
        if (is_admin() || (isset($GLOBALS['pagenow']) && $GLOBALS['pagenow'] === 'wp-login.php')) {
            wp_enqueue_style('megamain-fa-light', self::url('assets/fontawesome/css/all.min.css'), array(), '6.7.2');
            wp_enqueue_style('megamain-fa-force-light', self::url('assets/css/icons.css'), array('megamain-fa-light'), MEGAMAIN_VERSION);
        }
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
        echo '<style id="megamain-shell-vars">' . MegaMain_Plugin::shell_css() . '</style>';
    }

    public static function keep_fonts($tag, $handle)
    {
        return $tag;
    }

    public static function embed_redirect($url)
    {
        $url = (string) $url;
        if ($url === '' || empty($_SERVER['HTTP_HOST'])) {
            return $url;
        }
        $parts = wp_parse_url($url);
        if (!is_array($parts)) {
            return $url;
        }
        $host = isset($parts['host']) ? strtolower($parts['host']) : '';
        $current = strtolower(sanitize_text_field(wp_unslash($_SERVER['HTTP_HOST'])));
        $current_host = strtolower((string) wp_parse_url('http://' . $current, PHP_URL_HOST));
        $site_host = strtolower((string) wp_parse_url(site_url(), PHP_URL_HOST));
        $home_host = strtolower((string) wp_parse_url(home_url(), PHP_URL_HOST));
        $local = in_array($current_host, array('localhost', '127.0.0.1'), true);
        $allowed = array_filter(array($current_host, $site_host, $home_host));
        if ($local) {
            $allowed[] = 'localhost';
            $allowed[] = '127.0.0.1';
        }
        if ($host !== '' && !in_array($host, $allowed, true)) {
            return $url;
        }
        $path = isset($parts['path']) ? $parts['path'] : '';
        if ($path === '' || strpos($path, '/wp-admin') === false) {
            return $url;
        }
        if (substr($path, -9) === '/wp-admin' || substr($path, -10) === '/wp-admin/') {
            $path = rtrim($path, '/') . '/index.php';
        }
        $scheme = is_ssl() ? 'https://' : 'http://';
        $query = isset($parts['query']) ? $parts['query'] : '';
        $fragment = isset($parts['fragment']) ? '#' . $parts['fragment'] : '';
        if (strpos($path, 'admin-ajax.php') === false && strpos($query, 'megamain-embed=') === false) {
            $query = $query === '' ? 'megamain-embed=1' : $query . '&megamain-embed=1';
        }
        return $scheme . $current . $path . ($query !== '' ? '?' . $query : '') . $fragment;
    }

    public static function same_origin($url)
    {
        $path = (string) wp_parse_url((string) $url, PHP_URL_PATH);
        $query = (string) wp_parse_url((string) $url, PHP_URL_QUERY);
        if ($path === '') {
            return $url;
        }
        if (!empty($_SERVER['HTTP_HOST'])) {
            $scheme = is_ssl() ? 'https://' : 'http://';
            $out = $scheme . sanitize_text_field(wp_unslash($_SERVER['HTTP_HOST'])) . $path;
            return $query !== '' ? $out . '?' . $query : $out;
        }
        return $query !== '' ? $path . '?' . $query : $path;
    }

    public static function megao_active()
    {
        return class_exists('MegaO_Editor') && class_exists('MegaO_SEO');
    }

    public static function editor_boot()
    {
        $rtl = MegaMain_Plugin::is_rtl_shell();
        $base = self::same_origin(includes_url('js/tinymce'));
        $settings = array(
            'theme' => 'modern',
            'skin' => 'lightgray',
            'directionality' => $rtl ? 'rtl' : 'ltr',
            'menubar' => false,
            'branding' => false,
            'plugins' => 'lists link image paste textcolor directionality wordpress',
            'toolbar' => 'formatselect | bold italic underline | bullist numlist | alignright aligncenter alignleft | link | forecolor | undo redo',
            'relative_urls' => false,
            'remove_script_host' => false,
            'convert_urls' => false,
            'browser_spellcheck' => true,
            'content_css' => self::same_origin(includes_url('js/tinymce/skins/wordpress/wp-content.css')),
            'content_style' => 'body{font-family:IRANSansX,Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7}',
        );
        $external = array();
        $megao = self::megao_active();
        if ($megao) {
            $plugins = MegaO_Editor::plugins(array('wordpress', 'paste', 'link', 'image'));
            $skip = array('wplink', 'wpdialogs', 'wpview', 'wpeditimage', 'wpgallery', 'wpemoji');
            $plugins = array_values(array_diff($plugins, $skip));
            if (!in_array('link', $plugins, true)) {
                $plugins[] = 'link';
            }
            if (!in_array('image', $plugins, true)) {
                $plugins[] = 'image';
            }
            $settings['plugins'] = implode(',', $plugins);
            $rows = array();
            $button_filters = array('mce_buttons', 'mce_buttons_2', 'mce_buttons_3', 'mce_buttons_4');
            foreach ($button_filters as $filter) {
                $row = apply_filters($filter, array());
                if (is_array($row) && $row) {
                    $rows[] = implode(' ', $row);
                }
            }
            if ($rows) {
                $settings['toolbar'] = implode(' | ', $rows);
                $settings['toolbar1'] = isset($rows[0]) ? $rows[0] : '';
                $settings['toolbar2'] = isset($rows[1]) ? $rows[1] : '';
                $settings['toolbar3'] = isset($rows[2]) ? $rows[2] : '';
                $settings['toolbar4'] = isset($rows[3]) ? $rows[3] : '';
            }
            $settings = MegaO_Editor::tinymce($settings);
            $settings = apply_filters('tiny_mce_before_init', $settings);
            $external = MegaO_Editor::external_plugins(array());
            $external = apply_filters('mce_external_plugins', $external);
            $css = MegaO_Editor::content_css((string) $settings['content_css']);
            $settings['content_css'] = self::rewrite_css_list($css);
            foreach ($external as $name => $src) {
                $external[$name] = self::same_origin($src);
            }
            $settings['plugins'] = implode(',', array_unique(array_merge(explode(',', (string) $settings['plugins']), array_keys($external))));
        }
        if (!empty($settings['content_css']) && is_array($settings['content_css'])) {
            $settings['content_css'] = implode(',', $settings['content_css']);
        }
        $font_css = self::url('assets/css/fonts.css') . '?ver=' . MEGAMAIN_VERSION;
        $content_css = isset($settings['content_css']) ? trim((string) $settings['content_css']) : '';
        $settings['content_css'] = $content_css === '' ? $font_css : $content_css . ',' . $font_css;
        $settings['content_style'] = 'body,body p,body li,body td,body th,body h1,body h2,body h3,body h4,body h5,body h6{font-family:IRANSansX,Arial,Helvetica,sans-serif} body{font-size:15px;line-height:1.7}';
        return array(
            'megao' => $megao,
            'base_url' => $base,
            'suffix' => '.min',
            'tinymce' => $settings,
            'external_plugins' => $external,
        );
    }

    public static function print_editor_scripts()
    {
        $ver = MEGAMAIN_VERSION;
        echo '<link rel="stylesheet" href="' . esc_url(self::same_origin(includes_url('js/tinymce/skins/lightgray/skin.min.css')) . '?ver=4.9.11') . '">';
        echo '<link rel="stylesheet" href="' . esc_url(self::same_origin(includes_url('js/tinymce/skins/wordpress/wp-content.css')) . '?ver=4.9.11') . '">';
        if (self::megao_active() && defined('MEGAO_URL') && defined('MEGAO_VERSION')) {
            echo '<link rel="stylesheet" href="' . esc_url(self::same_origin(MEGAO_URL . 'assets/css/editor.css') . '?ver=' . MEGAO_VERSION) . '">';
            if (class_exists('MegaO_Admin') && method_exists('MegaO_Admin', 'pro_light_dir') && MegaO_Admin::pro_light_dir() === '') {
                echo '<link rel="stylesheet" href="' . esc_url(self::url('assets/fontawesome/css/all.min.css') . '?ver=6.7.2') . '">';
            }
        }
        echo '<script src="' . esc_url(self::same_origin(includes_url('js/jquery/jquery.min.js'))) . '"></script>';
        echo '<script src="' . esc_url(self::same_origin(includes_url('js/tinymce/wp-tinymce.js')) . '?ver=4.9.11') . '"></script>';
        echo '<script>window.MegaMainEditor = ' . wp_json_encode(self::editor_boot()) . ';</script>';
        if (self::megao_active() && defined('MEGAO_URL') && defined('MEGAO_VERSION') && class_exists('MegaO_Editor')) {
            $layout = MegaO_Editor::layout();
            $features = array();
            foreach (MegaO_Editor::features() as $id => $feature) {
                $features[$id] = array(
                    'label' => $feature['label'],
                    'icons' => $feature['icons'],
                    'toolbar' => $feature['toolbar'] !== array(),
                );
            }
            $icon = 'fa-light';
            echo '<script>window.megaoEditor = ' . wp_json_encode(array(
                'icon' => $icon,
                'features' => $features,
                'layout' => $layout,
                'i18n' => array(
                    'row' => MegaMain_I18n::t('megao.row'),
                    'unused' => MegaMain_I18n::t('megao.unused'),
                    'extras' => MegaMain_I18n::t('megao.extras'),
                    'drop' => MegaMain_I18n::t('megao.drop'),
                ),
            )) . ';</script>';
            echo '<script src="' . esc_url(self::same_origin(MEGAO_URL . 'assets/js/editor.js') . '?ver=' . MEGAO_VERSION) . '"></script>';
        }
        echo '<script src="' . esc_url(self::url('assets/js/tinymce-bridge.js') . '?ver=' . $ver) . '"></script>';
    }

    private static function rewrite_css_list($css)
    {
        $parts = array_filter(array_map('trim', explode(',', (string) $css)));
        $out = array();
        foreach ($parts as $part) {
            $out[] = self::same_origin($part);
        }
        return implode(',', $out);
    }
}
