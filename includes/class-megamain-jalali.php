<?php
/**
 * Gregorian to Jalali conversion for admin dates.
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

    public static function format_mysql($mysql, $with_time = false)
    {
        if (!$mysql || $mysql === '0000-00-00 00:00:00') {
            return '';
        }
        $ts = strtotime($mysql);
        if (!$ts) {
            return '';
        }
        if (!MegaMain_Plugin::locale_is_fa()) {
            return $with_time ? wp_date('Y-m-d H:i', $ts) : wp_date('Y-m-d', $ts);
        }
        $gy = (int) wp_date('Y', $ts);
        $gm = (int) wp_date('n', $ts);
        $gd = (int) wp_date('j', $ts);
        list($jy, $jm, $jd) = self::gregorian_to_jalali($gy, $gm, $gd);
        $date = sprintf('%04d/%02d/%02d', $jy, $jm, $jd);
        if ($with_time) {
            $date .= ' ' . wp_date('H:i', $ts);
        }
        return $date;
    }
}
