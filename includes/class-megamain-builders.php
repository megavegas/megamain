<?php
/**
 * Page builder detection and editor URLs.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Builders
{
    public static function catalog()
    {
        return array(
            'elementor' => array(
                'label' => 'Elementor',
                'file' => 'elementor/elementor.php',
            ),
            'megapb' => array(
                'label' => 'MegaPB',
                'file' => 'megapb/megapb.php',
            ),
        );
    }

    public static function is_active($id)
    {
        $catalog = self::catalog();
        if (!isset($catalog[$id])) {
            return false;
        }
        if (!function_exists('is_plugin_active')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }
        $file = $catalog[$id]['file'];
        return file_exists(WP_PLUGIN_DIR . '/' . $file) && is_plugin_active($file);
    }

    public static function choices()
    {
        $choices = array(
            array('value' => 'auto', 'label' => MegaMain_I18n::t('builder.auto')),
            array('value' => 'none', 'label' => MegaMain_I18n::t('builder.none')),
        );
        foreach (self::catalog() as $id => $item) {
            if (self::is_active($id) || file_exists(WP_PLUGIN_DIR . '/' . $item['file'])) {
                $choices[] = array(
                    'value' => $id,
                    'label' => self::is_active($id) ? $item['label'] : MegaMain_I18n::t('builder.off', array('name' => $item['label'])),
                );
            }
        }
        return $choices;
    }

    public static function allowed()
    {
        return array('auto', 'none', 'elementor', 'megapb');
    }

    public static function setting()
    {
        $value = MegaMain_Plugin::settings();
        $choice = isset($value['page_builder']) ? $value['page_builder'] : 'auto';
        return in_array($choice, self::allowed(), true) ? $choice : 'auto';
    }

    public static function resolved()
    {
        $choice = self::setting();
        if ($choice === 'none') {
            return 'none';
        }
        if ($choice !== 'auto' && self::is_active($choice)) {
            return $choice;
        }
        if ($choice !== 'auto') {
            return 'none';
        }
        if (self::is_active('megapb')) {
            return 'megapb';
        }
        if (self::is_active('elementor')) {
            return 'elementor';
        }
        return 'none';
    }

    public static function label($id = '')
    {
        $id = $id !== '' ? $id : self::resolved();
        $catalog = self::catalog();
        return isset($catalog[$id]) ? $catalog[$id]['label'] : '';
    }

    public static function edit_url($post_id, $builder = '')
    {
        $post_id = (int) $post_id;
        $builder = $builder !== '' ? $builder : self::resolved();
        if ($post_id < 1 || $builder === 'none' || !self::is_active($builder)) {
            return '';
        }
        if ($builder === 'elementor') {
            return admin_url('post.php?post=' . $post_id . '&action=elementor');
        }
        if ($builder === 'megapb') {
            return admin_url('admin.php?page=megapb-editor&post=' . $post_id);
        }
        return '';
    }

    public static function payload($post_id = 0)
    {
        $id = self::resolved();
        return array(
            'setting' => self::setting(),
            'id' => $id,
            'label' => self::label($id),
            'url' => $post_id ? self::edit_url($post_id, $id) : '',
        );
    }

    public static function is_editor_request()
    {
        $action = isset($_GET['action']) ? sanitize_key(wp_unslash($_GET['action'])) : '';
        if ($action === 'elementor') {
            return true;
        }
        $page = isset($_GET['page']) ? sanitize_key(wp_unslash($_GET['page'])) : '';
        return $page === 'megapb-editor';
    }

    public static function uses_builder_for_page($post_type)
    {
        return $post_type === 'page' && self::resolved() !== 'none';
    }
}
