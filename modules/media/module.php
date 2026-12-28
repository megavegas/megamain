<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/media', array(
        array(
            'methods' => 'GET',
            'callback' => array($rest, 'list_media'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
        array(
            'methods' => 'POST',
            'callback' => array($rest, 'upload_media'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ),
    ));
    register_rest_route('megamain/v1', '/media/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => array($rest, 'delete_media'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
});
