<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', static function () {
    $rest = MegaMain_Rest::instance();
    register_rest_route('megamain/v1', '/megatran/posts/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => array($rest, 'create_post_translation'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
    register_rest_route('megamain/v1', '/megatran/terms/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => array($rest, 'create_term_translation'),
        'permission_callback' => array('MegaMain_Security', 'can_admin'),
    ));
});
