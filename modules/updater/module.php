<?php
if (!defined('ABSPATH')) {
    exit;
}
MegaMain_Updater::boot();

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/megamain', array(
        'methods' => 'GET',
        'callback' => array($rest, 'megamain_status'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/megamain/check', array(
        'methods' => 'POST',
        'callback' => array($rest, 'megamain_check'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/megamain/update', array(
        'methods' => 'POST',
        'callback' => array($rest, 'megamain_update'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/megamain/token', array(
        'methods' => 'POST',
        'callback' => array($rest, 'megamain_token'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/updates', array(
        'methods' => 'GET',
        'callback' => array($rest, 'list_updates'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/updates/check', array(
        'methods' => 'POST',
        'callback' => array($rest, 'check_updates'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/updates/run', array(
        'methods' => 'POST',
        'callback' => array($rest, 'run_update'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
});
