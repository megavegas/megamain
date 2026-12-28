<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/settings', array(
        array(
            'methods' => 'GET',
            'callback' => array($rest, 'get_settings'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
        array(
            'methods' => 'POST',
            'callback' => array($rest, 'save_settings'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
    ));
});
