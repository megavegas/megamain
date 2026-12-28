<?php
/**
 * Maps the live WordPress admin menu into JSON for the React shell.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Menu
{
    public static function cache_key()
    {
        return 'megamain_menu_' . MEGAMAIN_VERSION . '_' . get_current_user_id() . '_' . MegaMain_I18n::lang();
    }

    public static function clean_title($html)
    {
        $html = (string) $html;
        $html = preg_replace('/<span\b[^>]*class=(["\'])[^"\']*\b(?:awaiting-mod|pending-count|update-plugins|plugin-count|theme-count|menu-counter|screen-reader-text|count-\d+)\b[^"\']*\1[^>]*>.*?<\/span>/is', '', $html);
        $previous = null;
        while ($previous !== $html) {
            $previous = $html;
            $html = preg_replace('/<span\b[^>]*>\s*<\/span>/is', '', $html);
        }
        $text = wp_strip_all_tags($html);
        $text = html_entity_decode($text, ENT_QUOTES, 'UTF-8');
        return trim(preg_replace('/\s+/u', ' ', $text));
    }

    public static function remember()
    {
        $tree = self::tree_from_globals();
        if (!empty($tree)) {
            set_transient(self::cache_key(), $tree, 10 * MINUTE_IN_SECONDS);
        }
        return $tree;
    }

    public static function tree()
    {
        $live = self::tree_from_globals();
        if (!empty($live)) {
            return $live;
        }
        $cached = get_transient(self::cache_key());
        if (is_array($cached) && !empty($cached)) {
            return $cached;
        }
        return self::fallback_tree();
    }

    public static function tree_from_globals()
    {
        global $menu, $submenu;

        $items = array();
        if (!is_array($menu)) {
            return $items;
        }

        foreach ($menu as $row) {
            if (!is_array($row) || empty($row[0]) || (isset($row[4]) && strpos((string) $row[4], 'wp-menu-separator') !== false)) {
                continue;
            }
            $cap = isset($row[1]) ? $row[1] : 'read';
            if (!current_user_can($cap)) {
                continue;
            }
            $slug = isset($row[2]) ? html_entity_decode((string) $row[2], ENT_QUOTES, 'UTF-8') : '';
            $title = self::clean_title($row[0]);
            $icon = isset($row[6]) ? $row[6] : '';
            $item = array(
                'id' => $slug,
                'title' => $title,
                'cap' => $cap,
                'icon' => $icon,
                'url' => self::menu_url($slug),
                'route' => self::route_for_url(self::menu_url($slug)),
                'children' => array(),
            );
            if (!empty($submenu[$slug]) && is_array($submenu[$slug])) {
                foreach ($submenu[$slug] as $child) {
                    if (!is_array($child) || empty($child[0])) {
                        continue;
                    }
                    $child_cap = isset($child[1]) ? $child[1] : $cap;
                    if (!current_user_can($child_cap)) {
                        continue;
                    }
                    $child_slug = isset($child[2]) ? html_entity_decode((string) $child[2], ENT_QUOTES, 'UTF-8') : '';
                    $child_url = self::menu_url($child_slug, $slug);
                    $item['children'][] = array(
                        'id' => $child_slug,
                        'title' => self::clean_title($child[0]),
                        'cap' => $child_cap,
                        'url' => $child_url,
                        'route' => self::route_for_url($child_url),
                    );
                }
            }
            $items[] = $item;
        }

        return $items;
    }

    public static function fallback_tree()
    {
        $core = array(
            array(MegaMain_I18n::t('menu.dashboard'), 'read', 'index.php'),
            array(MegaMain_I18n::t('menu.posts'), 'edit_posts', 'edit.php'),
            array(MegaMain_I18n::t('menu.media'), 'upload_files', 'upload.php'),
            array(MegaMain_I18n::t('menu.pages'), 'edit_pages', 'edit.php?post_type=page'),
            array(MegaMain_I18n::t('menu.comments'), 'moderate_comments', 'edit-comments.php'),
            array(MegaMain_I18n::t('menu.themes'), 'switch_themes', 'themes.php'),
            array(MegaMain_I18n::t('menu.plugins'), 'activate_plugins', 'plugins.php'),
            array(MegaMain_I18n::t('menu.users'), 'list_users', 'users.php'),
            array(MegaMain_I18n::t('menu.settings'), 'manage_options', 'options-general.php'),
        );
        $items = array();
        foreach ($core as $row) {
            if (!current_user_can($row[1])) {
                continue;
            }
            $url = admin_url($row[2]);
            $items[] = array(
                'id' => $row[2],
                'title' => $row[0],
                'cap' => $row[1],
                'icon' => '',
                'url' => $url,
                'route' => self::route_for_url($url),
                'children' => array(),
            );
        }
        return $items;
    }

    public static function menu_url($slug, $parent = '')
    {
        $slug = html_entity_decode((string) $slug, ENT_QUOTES, 'UTF-8');
        $parent = html_entity_decode((string) $parent, ENT_QUOTES, 'UTF-8');
        if ($slug === '') {
            return admin_url();
        }
        if (preg_match('#^https?://#i', $slug)) {
            return $slug;
        }
        if (strpos($slug, '.php') !== false) {
            return admin_url($slug);
        }
        $page = (strpos($slug, '&') !== false || strpos($slug, '=') !== false) ? $slug : rawurlencode($slug);
        if ($parent !== '' && strpos($parent, '.php') !== false) {
            $join = strpos($parent, '?') === false ? '?' : '&';
            return admin_url($parent . $join . 'page=' . $page);
        }
        return admin_url('admin.php?page=' . $page);
    }

    public static function route_for_url($url)
    {
        $parts = wp_parse_url($url);
        $path = isset($parts['path']) ? $parts['path'] : '';
        $query = array();
        if (!empty($parts['query'])) {
            parse_str($parts['query'], $query);
        }
        $file = basename($path);

        if ($file === 'index.php' || $file === 'wp-admin' || $file === '') {
            return array('screen' => 'dashboard');
        }
        if ($file === 'edit.php') {
            $type = isset($query['post_type']) ? $query['post_type'] : 'post';
            if ($type === 'page') {
                return array('screen' => 'pages', 'post_type' => 'page');
            }
            if ($type === 'post') {
                return array('screen' => 'posts', 'post_type' => 'post');
            }
            return array('screen' => 'classic', 'url' => $url);
        }
        if ($file === 'post-new.php') {
            $type = isset($query['post_type']) ? $query['post_type'] : 'post';
            if ($type !== 'post' && $type !== 'page') {
                return array('screen' => 'classic', 'url' => $url);
            }
            return array('screen' => 'editor', 'post_type' => $type, 'id' => 0);
        }
        if ($file === 'post.php' && !empty($query['post'])) {
            $post = get_post((int) $query['post']);
            $type = $post ? $post->post_type : (isset($query['post_type']) ? $query['post_type'] : 'post');
            if ($post && !in_array($post->post_type, array('post', 'page'), true)) {
                return array('screen' => 'classic', 'url' => $url, 'post_type' => $post->post_type, 'id' => (int) $post->ID);
            }
            return array('screen' => 'editor', 'id' => (int) $query['post'], 'post_type' => $type === 'page' ? 'page' : 'post');
        }
        if ($file === 'upload.php') {
            return array('screen' => 'media');
        }
        if ($file === 'media-new.php') {
            return array('screen' => 'media', 'upload' => 1);
        }
        if ($file === 'edit-comments.php') {
            return array('screen' => 'comments');
        }
        if ($file === 'users.php') {
            return array('screen' => 'users');
        }
        if ($file === 'user-new.php') {
            return array('screen' => 'user', 'id' => 0);
        }
        if ($file === 'user-edit.php' && !empty($query['user_id'])) {
            return array('screen' => 'user', 'id' => (int) $query['user_id']);
        }
        if ($file === 'profile.php') {
            return array('screen' => 'profile');
        }
        if ($file === 'plugins.php') {
            return array('screen' => 'plugins');
        }
        if ($file === 'themes.php') {
            return array('screen' => 'themes');
        }
        if ($file === 'options-general.php' || $file === 'options-writing.php' || $file === 'options-reading.php' || $file === 'options-discussion.php' || $file === 'options-media.php' || $file === 'options-permalink.php' || $file === 'options-privacy.php') {
            if (!empty($query['page'])) {
                return array('screen' => 'classic', 'url' => $url);
            }
            return array('screen' => 'settings');
        }
        if ($file === 'update-core.php' || $file === 'update.php') {
            return array('screen' => 'updates');
        }
        if ($file === 'edit-tags.php') {
            $tax = isset($query['taxonomy']) ? $query['taxonomy'] : 'category';
            if (!in_array($tax, array('category', 'post_tag'), true)) {
                return array('screen' => 'classic', 'url' => $url);
            }
            return array('screen' => 'terms', 'taxonomy' => $tax);
        }
        if ($file === 'admin.php' && !empty($query['page']) && $query['page'] === 'megamain') {
            return array('screen' => 'plugin');
        }

        return array('screen' => 'classic', 'url' => $url);
    }

    public static function current_route()
    {
        global $pagenow;
        $query = wp_unslash($_GET);
        unset($query['megamain-embed'], $query['megamain']);
        $url = admin_url($pagenow);
        if (!empty($query)) {
            $url = add_query_arg($query, $url);
        }
        return self::route_for_url($url);
    }
}
