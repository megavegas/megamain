<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/plugins', array(
        'methods' => 'GET',
        'callback' => array($rest, 'list_plugins'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/plugins/toggle', array(
        'methods' => 'POST',
        'callback' => array($rest, 'toggle_plugin'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
});
