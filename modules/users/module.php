<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/users', array(
        array(
            'methods' => 'GET',
            'callback' => array($rest, 'list_users'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
        array(
            'methods' => 'POST',
            'callback' => array($rest, 'save_user'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
    ));
    register_rest_route('megamain/v1', '/users/(?P<id>\d+)', array(
        array(
            'methods' => 'GET',
            'callback' => array($rest, 'get_user'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
        array(
            'methods' => 'POST',
            'callback' => array($rest, 'save_user'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
        array(
            'methods' => 'DELETE',
            'callback' => array($rest, 'delete_user'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
    ));
    register_rest_route('megamain/v1', '/profile', array(
        array(
            'methods' => 'GET',
            'callback' => array($rest, 'get_profile'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
        array(
            'methods' => 'POST',
            'callback' => array($rest, 'save_profile'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
    ));
});
