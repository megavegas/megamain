<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/posts', array(
        array(
            'methods' => 'GET',
            'callback' => array($rest, 'list_posts'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
        array(
            'methods' => 'POST',
            'callback' => array($rest, 'save_post'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
    ));
    register_rest_route('megamain/v1', '/posts/(?P<id>\d+)', array(
        array(
            'methods' => 'GET',
            'callback' => array($rest, 'get_post'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
        array(
            'methods' => 'POST',
            'callback' => array($rest, 'save_post'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
        array(
            'methods' => 'DELETE',
            'callback' => array($rest, 'delete_post'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
    ));
});
