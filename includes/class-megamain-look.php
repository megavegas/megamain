<?php
/**
 * Detailed admin-shell colors, radii, and theme presets.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Look
{
    public static function defaults()
    {
        return array(
            'theme_preset' => 'blue',
            'light_text' => '#1d2939',
            'light_muted' => '#667085',
            'light_sidebar' => '#ffffff',
            'light_header' => '#ffffff',
            'light_line' => '#e4e7ec',
            'light_link' => '#465fff',
            'light_link_hover' => '#3641d4',
            'light_input_bg' => '#f9fafb',
            'light_input_text' => '#1d2939',
            'light_input_border' => '#e4e7ec',
            'light_btn_bg' => '#ffffff',
            'light_btn_text' => '#1d2939',
            'light_btn_border' => '#e4e7ec',
            'light_btn_primary_bg' => '#465fff',
            'light_btn_primary_text' => '#ffffff',
            'light_btn_danger_bg' => '#f04438',
            'light_btn_danger_text' => '#ffffff',
            'dark_text' => '#f5f5f5',
            'dark_muted' => '#a3a3a3',
            'dark_sidebar' => '#000000',
            'dark_header' => '#0a0a0a',
            'dark_line' => '#262626',
            'dark_link' => '#8ea2ff',
            'dark_link_hover' => '#c7d2fe',
            'dark_input_bg' => '#000000',
            'dark_input_text' => '#f5f5f5',
            'dark_input_border' => '#262626',
            'dark_btn_bg' => '#0a0a0a',
            'dark_btn_text' => '#f5f5f5',
            'dark_btn_border' => '#262626',
            'dark_btn_primary_bg' => '#465fff',
            'dark_btn_primary_text' => '#ffffff',
            'dark_btn_danger_bg' => '#f04438',
            'dark_btn_danger_text' => '#ffffff',
            'success_color' => '#12b76a',
            'danger_color' => '#f04438',
            'warn_color' => '#f79009',
            'radius_btn' => 10,
            'radius_input' => 10,
            'border_width' => 1,
            'link_underline' => '0',
        );
    }

    public static function color_keys()
    {
        $keys = array('brand_color', 'light_bg', 'light_card', 'dark_bg', 'dark_card', 'success_color', 'danger_color', 'warn_color');
        foreach (array_keys(self::defaults()) as $key) {
            if (strpos($key, 'light_') === 0 || strpos($key, 'dark_') === 0) {
                $keys[] = $key;
            }
        }
        return array_values(array_unique($keys));
    }

    public static function int_keys()
    {
        return array(
            'radius' => array(0, 40, 16),
            'radius_btn' => array(0, 40, 10),
            'radius_input' => array(0, 40, 10),
            'border_width' => array(0, 4, 1),
            'sidebar_width' => array(220, 380, 290),
        );
    }

    public static function preset_ids()
    {
        return array('blue', 'teal', 'violet', 'green', 'orange', 'rose', 'slate', 'gold', 'custom');
    }

    public static function presets()
    {
        $items = array(
            array('id' => 'blue', 'label' => 'آبی مگامین', 'brand' => '#465fff', 'hover' => '#3641d4', 'dark_link' => '#8ea2ff'),
            array('id' => 'teal', 'label' => 'فیروزه‌ای', 'brand' => '#0f766e', 'hover' => '#115e59', 'dark_link' => '#5eead4'),
            array('id' => 'violet', 'label' => 'بنفش', 'brand' => '#7c3aed', 'hover' => '#6d28d9', 'dark_link' => '#c4b5fd'),
            array('id' => 'green', 'label' => 'سبز', 'brand' => '#15803d', 'hover' => '#166534', 'dark_link' => '#86efac'),
            array('id' => 'orange', 'label' => 'نارنجی', 'brand' => '#c2410c', 'hover' => '#9a3412', 'dark_link' => '#fdba74'),
            array('id' => 'rose', 'label' => 'سرخ', 'brand' => '#be123c', 'hover' => '#9f1239', 'dark_link' => '#fda4af'),
            array('id' => 'slate', 'label' => 'سنگی', 'brand' => '#334155', 'hover' => '#1e293b', 'dark_link' => '#cbd5e1'),
            array('id' => 'gold', 'label' => 'طلایی', 'brand' => '#a16207', 'hover' => '#854d0e', 'dark_link' => '#fcd34d'),
        );
        $out = array();
        foreach ($items as $item) {
            $item['label'] = MegaMain_I18n::t('preset.' . $item['id']);
            $item['colors'] = self::preset_colors($item);
            $out[] = $item;
        }
        return $out;
    }

    public static function hydrate($settings, $saved)
    {
        if (!is_array($saved)) {
            $saved = array();
        }
        $brand = MegaMain_Plugin::sanitize_color(isset($settings['brand_color']) ? $settings['brand_color'] : '', '#465fff');
        $follow_brand = array('light_link', 'light_btn_primary_bg', 'dark_btn_primary_bg');
        foreach ($follow_brand as $key) {
            if (!array_key_exists($key, $saved)) {
                $settings[$key] = $brand;
            }
        }
        if (!array_key_exists('dark_link', $saved)) {
            $settings['dark_link'] = $brand === '#465fff' ? '#8ea2ff' : $brand;
        }
        if (!array_key_exists('light_link_hover', $saved)) {
            $settings['light_link_hover'] = $brand;
        }
        if (!array_key_exists('dark_link_hover', $saved)) {
            $settings['dark_link_hover'] = $settings['dark_link'];
        }
        $pairs = array(
            'light_sidebar' => 'light_card',
            'light_header' => 'light_card',
            'light_input_bg' => 'light_bg',
            'light_btn_bg' => 'light_card',
            'dark_sidebar' => 'dark_bg',
            'dark_header' => 'dark_card',
            'dark_input_bg' => 'dark_bg',
            'dark_btn_bg' => 'dark_card',
        );
        foreach ($pairs as $key => $source) {
            if (!array_key_exists($key, $saved) && !empty($settings[$source])) {
                $settings[$key] = $settings[$source];
            }
        }
        return $settings;
    }

    public static function save($plugin, WP_REST_Request $request)
    {
        $defaults = array_merge(MegaMain_Plugin::defaults(), self::defaults());
        if ($request->get_param('theme_preset') !== null) {
            $plugin['theme_preset'] = MegaMain_Plugin::choice($request->get_param('theme_preset'), self::preset_ids(), 'custom');
        }
        foreach (self::color_keys() as $color_key) {
            if ($request->get_param($color_key) !== null) {
                $fallback = !empty($plugin[$color_key]) ? $plugin[$color_key] : $defaults[$color_key];
                $plugin[$color_key] = MegaMain_Plugin::sanitize_color($request->get_param($color_key), $fallback);
            }
        }
        foreach (self::int_keys() as $key => $range) {
            if ($request->get_param($key) !== null) {
                $plugin[$key] = MegaMain_Plugin::clamp_int($request->get_param($key), $range[0], $range[1], $range[2]);
            }
        }
        if ($request->get_param('link_underline') !== null) {
            $plugin['link_underline'] = MegaMain_Plugin::flag_on($request->get_param('link_underline')) ? '1' : '0';
        }
        return $plugin;
    }

    public static function css($settings)
    {
        $defaults = array_merge(MegaMain_Plugin::defaults(), self::defaults());
        $color = function ($key) use ($settings, $defaults) {
            $fallback = isset($defaults[$key]) ? $defaults[$key] : '#000000';
            return MegaMain_Plugin::sanitize_color(isset($settings[$key]) ? $settings[$key] : '', $fallback);
        };
        $int = function ($key) use ($settings) {
            $range = self::int_keys();
            $fallback = $range[$key][2];
            return MegaMain_Plugin::clamp_int(isset($settings[$key]) ? $settings[$key] : $fallback, $range[$key][0], $range[$key][1], $fallback);
        };
        $brand = $color('brand_color');
        $underline = MegaMain_Plugin::flag_on(isset($settings['link_underline']) ? $settings['link_underline'] : '0') ? 'underline' : 'none';
        $light = self::mode_vars($color, 'light');
        $dark = self::mode_vars($color, 'dark');
        $shared = '--mm-brand:' . $brand . ';--mm-brand-soft:' . self::soft($brand, '0.14') . ';'
            . '--mm-success:' . $color('success_color') . ';--mm-danger:' . $color('danger_color') . ';--mm-warn:' . $color('warn_color') . ';'
            . '--mm-radius:' . $int('radius') . 'px;--mm-radius-btn:' . $int('radius_btn') . 'px;--mm-radius-input:' . $int('radius_input') . 'px;'
            . '--mm-border-w:' . $int('border_width') . 'px;--mm-sidebar-w:' . $int('sidebar_width') . 'px;--mm-link-decoration:' . $underline . ';';
        return ':root{' . $shared . $light . '}'
            . 'html.dark{' . $dark . '--mm-brand-soft:' . self::soft($brand, '0.22') . ';}';
    }

    private static function mode_vars($color, $mode)
    {
        $map = array(
            'bg' => $mode . '_bg',
            'card' => $mode . '_card',
            'text' => $mode . '_text',
            'muted' => $mode . '_muted',
            'sidebar' => $mode . '_sidebar',
            'header' => $mode . '_header',
            'line' => $mode . '_line',
            'link' => $mode . '_link',
            'link-hover' => $mode . '_link_hover',
            'input-bg' => $mode . '_input_bg',
            'input-text' => $mode . '_input_text',
            'input-border' => $mode . '_input_border',
            'btn-bg' => $mode . '_btn_bg',
            'btn-text' => $mode . '_btn_text',
            'btn-border' => $mode . '_btn_border',
            'btn-primary' => $mode . '_btn_primary_bg',
            'btn-primary-text' => $mode . '_btn_primary_text',
            'btn-danger' => $mode . '_btn_danger_bg',
            'btn-danger-text' => $mode . '_btn_danger_text',
        );
        $css = '';
        foreach ($map as $var => $key) {
            $css .= '--mm-' . $var . ':' . $color($key) . ';';
        }
        return $css;
    }

    private static function preset_colors($item)
    {
        $colors = array_merge(MegaMain_Plugin::defaults(), self::defaults());
        $keep = array();
        foreach (self::color_keys() as $key) {
            $keep[$key] = $colors[$key];
        }
        unset($keep['theme_preset']);
        $keep['brand_color'] = $item['brand'];
        $keep['light_link'] = $item['brand'];
        $keep['light_link_hover'] = $item['hover'];
        $keep['light_btn_primary_bg'] = $item['brand'];
        $keep['dark_link'] = $item['dark_link'];
        $keep['dark_link_hover'] = '#ffffff';
        $keep['dark_btn_primary_bg'] = $item['brand'];
        $keep['theme_preset'] = $item['id'];
        return $keep;
    }

    private static function soft($hex, $alpha)
    {
        $hex = ltrim($hex, '#');
        $r = hexdec(substr($hex, 0, 2));
        $g = hexdec(substr($hex, 2, 2));
        $b = hexdec(substr($hex, 4, 2));
        return 'rgba(' . $r . ',' . $g . ',' . $b . ',' . $alpha . ')';
    }
}
