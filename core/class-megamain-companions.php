<?php
/**
 * Detects megavegas companion plugins and the MegaShell theme.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Companions
{
    public static function catalog()
    {
        return array(
            'megatran' => array(
                'name' => 'megaTran',
                'file' => 'megaTran/megaTran.php',
                'page' => 'admin.php?page=megatran',
            ),
            'megaai' => array(
                'name' => 'megaAi',
                'file' => 'megaAi/megaAi.php',
                'page' => 'admin.php?page=megaai',
            ),
            'megao' => array(
                'name' => 'MegaO',
                'file' => 'megao/megao.php',
                'page' => 'admin.php?page=megao',
            ),
            'megaformg' => array(
                'name' => 'megaformG',
                'file' => 'megaformG/megaformG.php',
                'page' => 'admin.php?page=megaformg',
            ),
            'changemobile' => array(
                'name' => 'ChangeMobile',
                'file' => 'changemobile/changemobile.php',
                'page' => 'options-general.php?page=changemobile',
            ),
            'megashell' => array(
                'name' => 'MegaShell',
                'file' => '',
                'page' => 'admin.php?page=megashell',
            ),
        );
    }

    public static function status()
    {
        if (!function_exists('is_plugin_active')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }
        $out = array();
        foreach (self::catalog() as $id => $item) {
            $active = false;
            $installed = false;
            if ($id === 'megashell') {
                $theme = wp_get_theme('megashell');
                $installed = $theme->exists();
                $active = get_stylesheet() === 'megashell' || get_template() === 'megashell';
            } else {
                $installed = file_exists(WP_PLUGIN_DIR . '/' . $item['file']);
                $active = $installed && is_plugin_active($item['file']);
            }
            $out[] = array(
                'id' => $id,
                'name' => $item['name'],
                'installed' => $installed,
                'active' => $active,
                'url' => admin_url($item['page']),
            );
        }
        return $out;
    }
}
