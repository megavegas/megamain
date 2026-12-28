<?php
/**
 * Admin-shell translations for the supported interface languages.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_I18n
{
    /** @var array<string,string>|null */
    private static $catalog = null;

    /** @var string */
    private static $lang = '';

    public static function languages()
    {
        return array('fa', 'ar', 'en', 'fr', 'ru', 'hi', 'ur');
    }

    public static function rtl_languages()
    {
        return array('fa', 'ar', 'ur');
    }

    public static function reset()
    {
        self::$catalog = null;
        self::$lang = '';
    }

    public static function use_admin_locale()
    {
        if (!function_exists('is_user_logged_in') || !is_user_logged_in() || !function_exists('get_user_locale')) {
            return;
        }
        $locale = get_user_locale();
        if (!is_string($locale) || $locale === '') {
            return;
        }
        if (function_exists('switch_to_locale') && function_exists('determine_locale') && determine_locale() !== $locale) {
            switch_to_locale($locale);
        }
        self::reset();
        self::$lang = in_array(substr(strtolower(str_replace('-', '_', $locale)), 0, 2), self::languages(), true)
            ? substr(strtolower(str_replace('-', '_', $locale)), 0, 2)
            : 'en';
    }

    public static function locale()
    {
        if (function_exists('is_user_logged_in') && is_user_logged_in() && function_exists('get_user_locale')) {
            $user_locale = get_user_locale();
            if (is_string($user_locale) && $user_locale !== '') {
                return $user_locale;
            }
        }
        if (function_exists('determine_locale')) {
            $locale = determine_locale();
            if (is_string($locale) && $locale !== '') {
                return $locale;
            }
        }
        return function_exists('get_locale') ? get_locale() : 'en_US';
    }

    public static function lang()
    {
        if (self::$lang !== '') {
            return self::$lang;
        }
        $locale = strtolower(str_replace('-', '_', (string) self::locale()));
        $prefix = substr($locale, 0, 2);
        self::$lang = in_array($prefix, self::languages(), true) ? $prefix : 'en';
        return self::$lang;
    }

    public static function is_rtl()
    {
        return in_array(self::lang(), self::rtl_languages(), true);
    }

    public static function uses_persian_font()
    {
        return in_array(self::lang(), array('fa', 'ar', 'ur'), true);
    }

    public static function catalog()
    {
        if (is_array(self::$catalog)) {
            return self::$catalog;
        }
        $english = self::read('en');
        $current = self::lang() === 'en' ? $english : self::read(self::lang());
        self::$catalog = array_merge($english, $current);
        return self::$catalog;
    }

    public static function t($key, $vars = array())
    {
        $catalog = self::catalog();
        $text = isset($catalog[$key]) ? $catalog[$key] : $key;
        if ($vars) {
            foreach ($vars as $name => $value) {
                $text = str_replace('{' . $name . '}', (string) $value, $text);
            }
        }
        return $text;
    }

    public static function digits($value)
    {
        $value = (string) $value;
        $lang = self::lang();
        if ($lang === 'fa') {
            return MegaMain_Jalali::to_persian_digits($value);
        }
        if ($lang === 'ar' || $lang === 'ur') {
            $eastern = array('٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩');
            return preg_replace_callback('/\d/', function ($match) use ($eastern) {
                return $eastern[(int) $match[0]];
            }, $value);
        }
        return $value;
    }

    private static function read($lang)
    {
        $file = MEGAMAIN_DIR . 'languages/' . $lang . '.json';
        if (!is_readable($file)) {
            return array();
        }
        $data = json_decode((string) file_get_contents($file), true);
        return is_array($data) ? $data : array();
    }
}
