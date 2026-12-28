<?php
/**
 * Discovers and boots independent feature modules.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Modules
{
    /** @var array<string,array> */
    private static $modules = array();

    public static function boot()
    {
        $dirs = glob(MEGAMAIN_DIR . 'modules/*', GLOB_ONLYDIR);
        if (!is_array($dirs)) {
            return;
        }
        sort($dirs);
        foreach ($dirs as $dir) {
            $manifest = $dir . '/module.json';
            $boot = $dir . '/module.php';
            if (!is_readable($manifest) || !is_readable($boot)) {
                continue;
            }
            $data = json_decode((string) file_get_contents($manifest), true);
            if (!is_array($data) || empty($data['id'])) {
                continue;
            }
            $id = sanitize_key($data['id']);
            if (!self::enabled($id, $data)) {
                continue;
            }
            self::$modules[$id] = $data;
            require_once $boot;
        }
    }

    public static function enabled($id, $manifest = null)
    {
        $settings = MegaMain_Plugin::settings();
        $disabled = isset($settings['disabled_modules']) && is_array($settings['disabled_modules'])
            ? $settings['disabled_modules']
            : array();
        if (in_array($id, $disabled, true)) {
            return false;
        }
        if (is_array($manifest) && isset($manifest['enabled']) && !$manifest['enabled']) {
            return false;
        }
        return (bool) apply_filters('megamain_module_enabled', true, $id);
    }

    public static function all()
    {
        return self::$modules;
    }

    public static function ids()
    {
        return array_keys(self::$modules);
    }
}
