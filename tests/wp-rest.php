<?php
/**
 * Live WordPress REST checks. Usage:
 * php tests/wp-rest.php D:\wamp\www\cmtest
 */

$root = isset($argv[1]) ? $argv[1] : '';
if ($root === '' || !is_readable($root . '/wp-load.php')) {
    fwrite(STDERR, "wp-load.php not found\n");
    exit(1);
}

require $root . '/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';

$plugin = 'megamain/megamain.php';
if (!is_plugin_active($plugin)) {
    $activated = activate_plugin($plugin);
    if (is_wp_error($activated)) {
        fwrite(STDERR, $activated->get_error_message() . "\n");
        exit(1);
    }
}

wp_set_current_user(1);

$fail = 0;
function megamain_live_assert($ok, $label)
{
    global $fail;
    echo ($ok ? 'OK  ' : 'FAIL  ') . $label . "\n";
    if (!$ok) {
        $fail++;
    }
}

function megamain_rest($method, $route, $body = null)
{
    $request = new WP_REST_Request($method, $route);
    if (is_array($body)) {
        $request->set_header('Content-Type', 'application/json');
        $request->set_body(wp_json_encode($body));
        foreach ($body as $key => $value) {
            $request->set_param($key, $value);
        }
    }
    $response = rest_do_request($request);
    return array($response->get_status(), $response->get_data());
}

list($status, $boot) = megamain_rest('GET', '/megamain/v1/bootstrap');
megamain_live_assert($status === 200, 'bootstrap status');
megamain_live_assert(!empty($boot['menu']) && is_array($boot['menu']), 'bootstrap menu');
megamain_live_assert(!empty($boot['user']['id']), 'bootstrap user');
megamain_live_assert(!empty($boot['editor']['tinymce']), 'bootstrap tinymce');
megamain_live_assert(!empty($boot['update']['current']), 'bootstrap version check');
megamain_live_assert(!empty($boot['companions']) && is_array($boot['companions']), 'bootstrap companions');

list($status, $dash) = megamain_rest('GET', '/megamain/v1/dashboard');
megamain_live_assert($status === 200 && !empty($dash['cards']), 'dashboard cards');

list($status, $posts) = megamain_rest('GET', '/megamain/v1/posts');
megamain_live_assert($status === 200 && isset($posts['items']), 'posts list');
if (class_exists('\\MegaTran\\Settings')) {
    megamain_live_assert(!empty($posts['megatran']['languages']) && !empty($posts['megatran']['current']), 'posts language filter');
    if (!empty($posts['items'][0]['id'])) {
        megamain_live_assert(!empty($posts['items'][0]['megatran']['flags']), 'posts translation flags');
    }
    $page_request = new WP_REST_Request('GET', '/megamain/v1/posts');
    $page_request->set_param('type', 'page');
    $page_response = rest_do_request($page_request);
    $pages = $page_response->get_data();
    megamain_live_assert($page_response->get_status() === 200 && !empty($pages['megatran']['languages']), 'pages language filter');
    $term_request = new WP_REST_Request('GET', '/megamain/v1/terms');
    $term_request->set_param('taxonomy', 'category');
    $term_response = rest_do_request($term_request);
    $status = $term_response->get_status();
    $terms = $term_response->get_data();
    megamain_live_assert($status === 200 && isset($terms['items']), 'category list');
    if (!empty($terms['items'][0]['id'])) {
        megamain_live_assert(!empty($terms['items'][0]['megatran']['flags']), 'category translation flags');
    }
}

$created_id = 0;
list($status, $created) = megamain_rest('POST', '/megamain/v1/posts', array(
    'title' => 'مگامین آزمایش',
    'content' => 'متن آزمایشی',
    'status' => 'draft',
    'type' => 'post',
));
megamain_live_assert($status === 200 && !empty($created['id']), 'create draft post');
if (!empty($created['id'])) {
    $created_id = (int) $created['id'];
    list($status, $one) = megamain_rest('GET', '/megamain/v1/posts/' . $created_id);
    megamain_live_assert($status === 200 && $one['title'] === 'مگامین آزمایش', 'read created post');
    megamain_live_assert(isset($one['seo']) && isset($one['slug']), 'editor seo and slug');
    if (!empty($one['seo']['engine']) && $one['seo']['engine'] === 'megao') {
        list($status, $saved) = megamain_rest('POST', '/megamain/v1/posts/' . $created_id, array(
            'title' => 'مگامین آزمایش',
            'content' => '<p>متن آزمایشی</p>',
            'status' => 'draft',
            'slug' => 'megamain-test',
            'seo' => array('title' => 'عنوان سئو', 'description' => 'توضیح سئو', 'focus' => 'مگامین'),
        ));
        megamain_live_assert($status === 200 && !empty($saved['seo']['title']) && $saved['seo']['title'] === 'عنوان سئو', 'save megao seo');
    }
    list($status, $deleted) = megamain_rest('DELETE', '/megamain/v1/posts/' . $created_id);
    megamain_live_assert($status === 200 && !empty($deleted['deleted']), 'trash created post');
    wp_delete_post($created_id, true);
}

list($status, $plugins) = megamain_rest('GET', '/megamain/v1/plugins');
megamain_live_assert($status === 200 && !empty($plugins['items']), 'plugins list');
megamain_live_assert(!empty($plugins['items'][0]['version']), 'plugin version visible');

list($status, $updates) = megamain_rest('GET', '/megamain/v1/updates');
megamain_live_assert($status === 200 && isset($updates['counts']), 'updates list');

$release = rest_do_request(new WP_REST_Request('GET', '/megamain/v1/release'));
megamain_live_assert($release->get_status() === 404, 'release stays on the hub site');

list($status, $mm) = megamain_rest('GET', '/megamain/v1/megamain');
megamain_live_assert($status === 200 && !empty($mm['current']), 'megamain version');

list($status, $settings) = megamain_rest('GET', '/megamain/v1/settings');
megamain_live_assert($status === 200 && isset($settings['blogname']), 'settings get');
megamain_live_assert(!empty($settings['brand_color']) && !empty($settings['menu_mode']), 'admin shell settings');
megamain_live_assert(!empty($settings['light_link']) && !empty($settings['theme_presets']) && isset($settings['radius_btn']), 'detailed look settings');
megamain_live_assert(isset($settings['page_builder']) && !empty($settings['builder_choices']), 'page builder setting');
$page_id = wp_insert_post(array(
    'post_title' => 'برگه صفحه ساز',
    'post_content' => 'محتوای صفحه ساز',
    'post_status' => 'draft',
    'post_type' => 'page',
));
if ($page_id && !is_wp_error($page_id)) {
    list($status, $kept) = megamain_rest('POST', '/megamain/v1/posts/' . $page_id, array(
        'title' => 'برگه صفحه ساز',
        'type' => 'page',
        'status' => 'draft',
        'keep_content' => '1',
        'content' => '',
    ));
    $fresh = get_post($page_id);
    megamain_live_assert($status === 200 && $fresh && $fresh->post_content === 'محتوای صفحه ساز', 'builder save keeps page content');
    wp_delete_post($page_id, true);
} else {
    megamain_live_assert(false, 'create builder page');
}
$original_brand = $settings['brand_color'];
$settings['brand_color'] = '#112233';
list($status, $saved_settings) = megamain_rest('POST', '/megamain/v1/settings', $settings);
megamain_live_assert($status === 200 && $saved_settings['brand_color'] === '#112233', 'save admin shell color');
$saved_settings['brand_color'] = $original_brand;
list($status, $restored_settings) = megamain_rest('POST', '/megamain/v1/settings', $saved_settings);
megamain_live_assert($status === 200 && $restored_settings['brand_color'] === $original_brand, 'restore admin shell color');

$sub_id = wp_insert_user(array(
    'user_login' => 'megamain_sub_' . wp_generate_password(6, false),
    'user_pass' => wp_generate_password(12),
    'user_email' => 'megamain-sub-' . time() . '@example.com',
    'role' => 'subscriber',
));
if (!is_wp_error($sub_id)) {
    wp_set_current_user($sub_id);
    list($status, $denied) = megamain_rest('GET', '/megamain/v1/bootstrap');
    megamain_live_assert($status === 403 || $status === 401, 'subscriber cannot read admin api');
    wp_set_current_user(0);
    list($status, $anon) = megamain_rest('GET', '/megamain/v1/dashboard');
    megamain_live_assert($status === 401 || $status === 403, 'guest cannot read admin api');
    require_once ABSPATH . 'wp-admin/includes/user.php';
    wp_delete_user($sub_id);
    wp_set_current_user(1);
} else {
    megamain_live_assert(false, 'create subscriber for deny test');
}

if ($fail) {
    echo "FAILED $fail\n";
    exit(1);
}
echo "ALL OK\n";
