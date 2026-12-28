<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/search', array(
        'methods' => 'GET',
        'callback' => array($rest, 'search_admin'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
});
