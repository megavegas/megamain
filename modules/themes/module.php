<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/themes', array(
        'methods' => 'GET',
        'callback' => array($rest, 'list_themes'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/themes/activate', array(
        'methods' => 'POST',
        'callback' => array($rest, 'activate_theme'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
});
