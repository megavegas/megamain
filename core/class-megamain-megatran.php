<?php
/**
 * megaTran bridge for the React admin lists and editors.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_MegaTran
{
    public static function active()
    {
        return class_exists('\\MegaTran\\Settings')
            && class_exists('\\MegaTran\\Elements')
            && class_exists('\\MegaTran\\Languages')
            && class_exists('\\MegaTran\\Schema');
    }

    public static function languages()
    {
        if (!self::active()) {
            return array();
        }
        $items = array();
        foreach (\MegaTran\Settings::languages() as $code) {
            $info = \MegaTran\Languages::get($code);
            $items[] = array(
                'code' => $code,
                'native' => isset($info['native']) ? (string) $info['native'] : strtoupper($code),
                'flag' => \MegaTran\Languages::flag_url($code),
            );
        }
        return $items;
    }

    public static function default_language()
    {
        return self::active() ? \MegaTran\Settings::default_language() : '';
    }

    public static function normalize_language($lang)
    {
        $lang = sanitize_key((string) $lang);
        $codes = wp_list_pluck(self::languages(), 'code');
        if ($lang !== '' && in_array($lang, $codes, true)) {
            return $lang;
        }
        return self::default_language();
    }

    public static function list_query_args($post_type, $lang)
    {
        if (!self::active()) {
            return array();
        }
        $post_type = sanitize_key($post_type);
        $lang = self::normalize_language($lang);
        $default = self::default_language();
        if ($lang === $default && !get_option('megatran_posts_indexed')) {
            return array('lang' => $lang);
        }
        $ids = self::ids_for_language('post_' . $post_type, $lang);
        if ($lang === $default) {
            $ids = array_values(array_unique(array_merge($ids, self::unassigned_ids($post_type))));
        }
        return array(
            'lang' => $lang,
            'post__in' => $ids ? $ids : array(0),
        );
    }

    public static function post_info($post_id)
    {
        if (!self::active()) {
            return null;
        }
        $post = get_post($post_id);
        if (!$post) {
            return null;
        }
        \MegaTran\Elements::register_post($post->ID);
        $type = 'post_' . $post->post_type;
        $language = \MegaTran\Elements::language_of_post($post->ID);
        $info = \MegaTran\Languages::get($language);
        return array(
            'language' => $language,
            'language_name' => isset($info['native']) ? (string) $info['native'] : $language,
            'editor_url' => admin_url('admin.php?page=megatran&tab=content&object=post&id=' . (int) $post->ID),
            'flags' => self::flags($type, $post->ID, 'post'),
        );
    }

    public static function term_info($term_id, $taxonomy)
    {
        if (!self::active()) {
            return null;
        }
        $term = get_term($term_id, $taxonomy);
        if (!$term || is_wp_error($term)) {
            return null;
        }
        \MegaTran\Elements::register_term($term_id, $taxonomy);
        $type = \MegaTran\Elements::type_for_term($taxonomy);
        return array(
            'flags' => self::flags($type, (int) $term_id, 'term', $taxonomy),
        );
    }

    public static function create_post_translation($post_id, $lang)
    {
        if (!self::active()) {
            return new WP_Error('megatran_missing', MegaMain_I18n::t('tran.missing'), array('status' => 400));
        }
        $post = get_post($post_id);
        if (!$post || !current_user_can('edit_post', $post->ID)) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_edit'), array('status' => 403));
        }
        $lang = sanitize_key((string) $lang);
        if ($lang === '' || !in_array($lang, wp_list_pluck(self::languages(), 'code'), true)) {
            return new WP_Error('megatran_lang', MegaMain_I18n::t('tran.bad_lang'), array('status' => 400));
        }
        $new_id = (int) \MegaTran\Elements::create_post_translation($post->ID, $lang, true);
        if (!$new_id) {
            return new WP_Error('megatran_failed', MegaMain_I18n::t('tran.failed'), array('status' => 500));
        }
        $created = get_post($new_id);
        return array(
            'id' => $new_id,
            'type' => $created ? $created->post_type : $post->post_type,
            'edit' => get_edit_post_link($new_id, 'raw'),
            'megatran' => self::post_info($new_id),
        );
    }

    public static function create_term_translation($term_id, $taxonomy, $lang)
    {
        if (!self::active()) {
            return new WP_Error('megatran_missing', MegaMain_I18n::t('tran.missing'), array('status' => 400));
        }
        $taxonomy = sanitize_key($taxonomy);
        $tax = get_taxonomy($taxonomy);
        if (!$tax || !current_user_can($tax->cap->manage_terms)) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_tax'), array('status' => 403));
        }
        $lang = sanitize_key((string) $lang);
        if ($lang === '' || !in_array($lang, wp_list_pluck(self::languages(), 'code'), true)) {
            return new WP_Error('megatran_lang', MegaMain_I18n::t('tran.bad_lang'), array('status' => 400));
        }
        $new_id = (int) \MegaTran\Elements::create_term_translation((int) $term_id, $taxonomy, $lang, true);
        if (!$new_id) {
            return new WP_Error('megatran_failed', MegaMain_I18n::t('tran.failed'), array('status' => 500));
        }
        return array(
            'id' => $new_id,
            'taxonomy' => $taxonomy,
            'edit' => admin_url('term.php?taxonomy=' . $taxonomy . '&tag_ID=' . $new_id),
            'megatran' => self::term_info($new_id, $taxonomy),
        );
    }

    private static function flags($element_type, $element_id, $object, $taxonomy = '')
    {
        $map = \MegaTran\Elements::translations($element_type, $element_id);
        $flags = array();
        foreach (self::languages() as $language) {
            $code = $language['code'];
            $target = !empty($map[$code]['element_id']) ? (int) $map[$code]['element_id'] : 0;
            $state = 'missing';
            $edit = '';
            if ($target && $target === (int) $element_id) {
                $state = 'current';
            } elseif ($target) {
                $state = 'ready';
                $edit = $object === 'term'
                    ? admin_url('term.php?taxonomy=' . $taxonomy . '&tag_ID=' . $target)
                    : get_edit_post_link($target, 'raw');
            }
            $flags[] = array(
                'code' => $code,
                'native' => $language['native'],
                'flag' => $language['flag'],
                'state' => $state,
                'id' => $target,
                'edit' => $edit ? $edit : '',
            );
        }
        return $flags;
    }

    private static function ids_for_language($element_type, $lang)
    {
        global $wpdb;
        $ids = $wpdb->get_col(
            $wpdb->prepare(
                'SELECT element_id FROM ' . \MegaTran\Schema::elements() . ' WHERE element_type = %s AND language_code = %s AND element_id IS NOT NULL',
                $element_type,
                $lang
            )
        );
        return array_map('intval', $ids ? $ids : array());
    }

    private static function unassigned_ids($post_type)
    {
        global $wpdb;
        $type = 'post_' . $post_type;
        $ids = $wpdb->get_col(
            $wpdb->prepare(
                "SELECT p.ID FROM {$wpdb->posts} p
                LEFT JOIN " . \MegaTran\Schema::elements() . " e ON e.element_id = p.ID AND e.element_type = %s
                WHERE p.post_type = %s AND p.post_status NOT IN ('auto-draft','inherit','trash') AND e.translation_id IS NULL",
                $type,
                $post_type
            )
        );
        return array_map('intval', $ids ? $ids : array());
    }
}
