<?php
/**
 * Jalali conversion and Persian date formatting.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Jalali
{
    public static function gregorian_to_jalali($gy, $gm, $gd)
    {
        $g_d_m = array(0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334);
        $gy2 = ($gm > 2) ? ($gy + 1) : $gy;
        $days = 355666 + (365 * $gy) + (int) (($gy2 + 3) / 4) - (int) (($gy2 + 99) / 100) + (int) (($gy2 + 399) / 400) + $gd + $g_d_m[$gm - 1];
        $jy = -1595 + (33 * (int) ($days / 12053));
        $days %= 12053;
        $jy += 4 * (int) ($days / 1461);
        $days %= 1461;
        if ($days > 365) {
            $jy += (int) (($days - 1) / 365);
            $days = ($days - 1) % 365;
        }
        if ($days < 186) {
            $jm = 1 + (int) ($days / 31);
            $jd = 1 + ($days % 31);
        } else {
            $jm = 7 + (int) (($days - 186) / 30);
            $jd = 1 + (($days - 186) % 30);
        }
        return array($jy, $jm, $jd);
    }

    public static function jalali_to_gregorian($jy, $jm, $jd)
    {
        $jy = (int) $jy;
        $jm = (int) $jm;
        $jd = (int) $jd;
        $jy += 1595;
        $days = -355668 + (365 * $jy) + ((int) ($jy / 33) * 8) + (int) ((($jy % 33) + 3) / 4) + $jd + (($jm < 7) ? ($jm - 1) * 31 : (($jm - 7) * 30) + 186);
        $gy = 400 * (int) ($days / 146097);
        $days %= 146097;
        if ($days > 36524) {
            $gy += 100 * (int) (--$days / 36524);
            $days %= 36524;
            if ($days >= 365) {
                $days++;
            }
        }
        $gy += 4 * (int) ($days / 1461);
        $days %= 1461;
        if ($days > 365) {
            $gy += (int) (($days - 1) / 365);
            $days = ($days - 1) % 365;
        }
        $gd = $days + 1;
        $sal_a = array(0, 31, (($gy % 4 === 0 && $gy % 100 !== 0) || ($gy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31);
        for ($gm = 0; $gm < 13 && $gd > $sal_a[$gm]; $gm++) {
            $gd -= $sal_a[$gm];
        }
        return array($gy, $gm, $gd);
    }

    public static function to_persian_digits($value)
    {
        return str_replace(
            array('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'),
            array('۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'),
            (string) $value
        );
    }

    public static function format_mysql($mysql, $with_time = false)
    {
        if (!$mysql || $mysql === '0000-00-00 00:00:00') {
            return '';
        }
        $ts = strtotime($mysql);
        if (!$ts) {
            return '';
        }
        return self::format_timestamp($ts, $with_time);
    }

    public static function format_timestamp($ts, $with_time = false)
    {
        $gy = (int) wp_date('Y', $ts);
        $gm = (int) wp_date('n', $ts);
        $gd = (int) wp_date('j', $ts);
        list($jy, $jm, $jd) = self::gregorian_to_jalali($gy, $gm, $gd);
        $date = sprintf('%04d/%02d/%02d', $jy, $jm, $jd);
        if ($with_time) {
            $date .= ' ' . wp_date('H:i', $ts);
        }
        return self::to_persian_digits($date);
    }

    public static function jalali_to_mysql($jalali, $time = '00:00:00')
    {
        $jalali = self::normalize_digits($jalali);
        if (!preg_match('/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/', trim($jalali), $m)) {
            return '';
        }
        list($gy, $gm, $gd) = self::jalali_to_gregorian((int) $m[1], (int) $m[2], (int) $m[3]);
        $hh = isset($m[4]) ? (int) $m[4] : 0;
        $ii = isset($m[5]) ? (int) $m[5] : 0;
        $ss = isset($m[6]) ? (int) $m[6] : 0;
        if ($time && !isset($m[4])) {
            $parts = explode(':', $time);
            $hh = isset($parts[0]) ? (int) $parts[0] : 0;
            $ii = isset($parts[1]) ? (int) $parts[1] : 0;
            $ss = isset($parts[2]) ? (int) $parts[2] : 0;
        }
        return sprintf('%04d-%02d-%02d %02d:%02d:%02d', $gy, $gm, $gd, $hh, $ii, $ss);
    }

    public static function normalize_digits($value)
    {
        $persian = array('۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹');
        $arabic = array('٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩');
        $latin = array('0', '1', '2', '3', '4', '5', '6', '7', '8', '9');
        return str_replace($arabic, $latin, str_replace($persian, $latin, (string) $value));
    }
}
