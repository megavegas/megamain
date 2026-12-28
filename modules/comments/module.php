<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/comments', array(
        'methods' => 'GET',
        'callback' => array($rest, 'list_comments'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/comments/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => array($rest, 'update_comment'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
});
