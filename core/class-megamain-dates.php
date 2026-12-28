<?php
/**
 * Force Persian Jalali dates on the public site and admin payloads.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Dates
{
    public static function boot()
    {
        if (!MegaMain_Plugin::flag_on(MegaMain_Plugin::settings()['jalali'])) {
            return;
        }
        add_filter('get_the_date', array(__CLASS__, 'filter_post_date'), 20, 3);
        add_filter('get_the_time', array(__CLASS__, 'filter_post_time'), 20, 3);
        add_filter('get_the_modified_date', array(__CLASS__, 'filter_modified_date'), 20, 3);
        add_filter('get_comment_date', array(__CLASS__, 'filter_comment_date'), 20, 3);
        add_filter('get_comment_time', array(__CLASS__, 'filter_comment_time'), 20, 3);
        add_filter('date_i18n', array(__CLASS__, 'filter_date_i18n'), 20, 4);
    }

    public static function filter_date_i18n($date, $format, $timestamp, $gmt)
    {
        unset($gmt);
        if (self::is_machine_format($format)) {
            return $date;
        }
        $ts = $timestamp ? (int) $timestamp : time();
        $with_time = (bool) preg_match('/[HGhis]/', (string) $format);
        return MegaMain_Jalali::format_timestamp($ts, $with_time);
    }

    public static function is_machine_format($format)
    {
        $format = (string) $format;
        if ($format === '' || in_array($format, array('U', 'c', 'r', 'G', 'Y-m-d', 'Y-m-d H:i:s', 'Y-m-d\\TH:i:sP', 'Y-m-d H:i'), true)) {
            return true;
        }
        if (preg_match('/Y-m-d/', $format)) {
            return true;
        }
        if (!preg_match('/[YyFMmnjDd]/', $format)) {
            return true;
        }
        return false;
    }

    public static function filter_post_date($the_date, $format, $post)
    {
        unset($format);
        $post = get_post($post);
        if (!$post) {
            return $the_date;
        }
        return MegaMain_Jalali::format_mysql($post->post_date, false);
    }

    public static function filter_post_time($the_time, $format, $post)
    {
        unset($format);
        $post = get_post($post);
        if (!$post) {
            return $the_time;
        }
        return MegaMain_Jalali::format_mysql($post->post_date, true);
    }

    public static function filter_modified_date($the_date, $format, $post)
    {
        unset($format);
        $post = get_post($post);
        if (!$post) {
            return $the_date;
        }
        return MegaMain_Jalali::format_mysql($post->post_modified, false);
    }

    public static function filter_comment_date($date, $format, $comment)
    {
        unset($format);
        if (!$comment || empty($comment->comment_date)) {
            return $date;
        }
        return MegaMain_Jalali::format_mysql($comment->comment_date, false);
    }

    public static function filter_comment_time($time, $format, $gmt, $translate, $comment)
    {
        unset($format, $gmt, $translate);
        if (!$comment || empty($comment->comment_date)) {
            return $time;
        }
        return MegaMain_Jalali::format_mysql($comment->comment_date, true);
    }

}
