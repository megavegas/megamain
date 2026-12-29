<?php
/**
 * REST API used by the React admin. The SPA never talks to admin-ajax.
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

class MegaMain_Rest
{
    /** @var self|null */
    private static $instance = null;

    public static function instance()
    {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    public function hooks()
    {
        add_action('rest_api_init', array($this, 'routes'));
        add_filter('rest_pre_dispatch', array($this, 'guard_update_lock'), 10, 3);
    }

    public function guard_update_lock($result, $server, $request)
    {
        if (!($request instanceof WP_REST_Request)) {
            return $result;
        }
        $route = (string) $request->get_route();
        if (strpos($route, '/megamain/v1') !== 0) {
            return $result;
        }
        if (strpos($route, '/megamain/v1/megamain/update') === 0 || strpos($route, '/megamain/v1/updates/run') === 0) {
            return $result;
        }
        if (get_transient('megamain_updating')) {
            return new WP_Error('megamain_updating', MegaMain_I18n::t('rest.updating'), array('status' => 503));
        }
        return $result;
    }

    public function routes()
    {
        register_rest_route('megamain/v1', '/bootstrap', array(
            'methods' => 'GET',
            'callback' => array($this, 'bootstrap'),
            'permission_callback' => array('MegaMain_Security', 'can_admin'),
        ));
    }

    public function can_read()
    {
        return MegaMain_Security::can_admin();
    }

    public function can_manage()
    {
        return current_user_can('manage_options');
    }

    public function can_edit_posts()
    {
        return current_user_can('edit_posts') || current_user_can('edit_pages');
    }

    public function can_upload()
    {
        return current_user_can('upload_files');
    }

    public function can_moderate()
    {
        return current_user_can('moderate_comments');
    }

    public function can_list_users()
    {
        return current_user_can('list_users');
    }

    public function can_create_users()
    {
        return current_user_can('create_users');
    }

    public function can_delete_users()
    {
        return current_user_can('delete_users');
    }

    public function can_plugins()
    {
        return current_user_can('activate_plugins');
    }

    public function can_themes()
    {
        return current_user_can('switch_themes');
    }

    public function bootstrap()
    {
        $user = wp_get_current_user();
        return rest_ensure_response(array(
            'user' => $this->user_payload($user),
            'site' => array(
                'name' => get_bloginfo('name'),
                'description' => get_bloginfo('description'),
                'url' => home_url('/'),
                'admin' => admin_url(),
                'locale' => determine_locale(),
                'rtl' => MegaMain_Plugin::is_rtl_shell(),
                'fa' => MegaMain_I18n::lang() === 'fa',
                'lang' => MegaMain_I18n::lang(),
            ),
            'caps' => array(
                'posts' => current_user_can('edit_posts'),
                'pages' => current_user_can('edit_pages'),
                'media' => current_user_can('upload_files'),
                'comments' => current_user_can('moderate_comments'),
                'users' => current_user_can('list_users'),
                'plugins' => current_user_can('activate_plugins'),
                'themes' => current_user_can('switch_themes'),
                'settings' => current_user_can('manage_options'),
            ),
            'menu' => MegaMain_Menu::tree(),
            'plugin' => MegaMain_Plugin::settings(),
            'shell' => MegaMain_Plugin::shell(),
            'roles' => $this->role_options(),
            'modules' => MegaMain_Modules::ids(),
            'update' => MegaMain_Updater::status(false),
            'editor' => MegaMain_Assets::editor_boot(),
            'companions' => MegaMain_Companions::status(),
        ));
    }

    public function dashboard()
    {
        $counts = wp_count_posts('post');
        $pages = wp_count_posts('page');
        $comments = wp_count_comments();
        $users = count_users();
        $media = wp_count_posts('attachment');

        $recent_posts = get_posts(array(
            'numberposts' => 6,
            'post_status' => array('publish', 'draft', 'pending', 'future'),
        ));
        $recent_comments = get_comments(array(
            'number' => 6,
            'status' => 'all',
        ));

        return rest_ensure_response(array(
            'cards' => array(
                array('id' => 'posts', 'label' => MegaMain_I18n::t('dash.posts'), 'value' => isset($counts->publish) ? (int) $counts->publish : 0, 'hint' => MegaMain_I18n::t('dash.published')),
                array('id' => 'pages', 'label' => MegaMain_I18n::t('dash.pages'), 'value' => isset($pages->publish) ? (int) $pages->publish : 0, 'hint' => MegaMain_I18n::t('dash.published')),
                array('id' => 'comments', 'label' => MegaMain_I18n::t('dash.comments'), 'value' => isset($comments->approved) ? (int) $comments->approved : 0, 'hint' => MegaMain_I18n::t('dash.approved')),
                array('id' => 'users', 'label' => MegaMain_I18n::t('dash.users'), 'value' => isset($users['total_users']) ? (int) $users['total_users'] : 0, 'hint' => MegaMain_I18n::t('dash.all_roles')),
                array('id' => 'media', 'label' => MegaMain_I18n::t('dash.media'), 'value' => isset($media->inherit) ? (int) $media->inherit : 0, 'hint' => MegaMain_I18n::t('dash.files')),
                array('id' => 'pending', 'label' => MegaMain_I18n::t('dash.pending'), 'value' => isset($comments->moderated) ? (int) $comments->moderated : 0, 'hint' => MegaMain_I18n::t('dash.comment')),
            ),
            'posts' => array_map(array($this, 'post_payload'), $recent_posts),
            'comments' => array_map(array($this, 'comment_payload'), $recent_comments),
        ));
    }

    public function list_posts(WP_REST_Request $request)
    {
        $type = sanitize_key($request->get_param('type') ? $request->get_param('type') : 'post');
        if ($type === 'page' && !current_user_can('edit_pages')) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_pages'), array('status' => 403));
        }
        if ($type !== 'page' && !current_user_can('edit_posts')) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_posts'), array('status' => 403));
        }

        $page = max(1, (int) $request->get_param('page'));
        $per = min(50, max(1, (int) ($request->get_param('per_page') ? $request->get_param('per_page') : 20)));
        $status = $request->get_param('status') ? sanitize_key($request->get_param('status')) : 'any';
        $search = $request->get_param('search') ? sanitize_text_field($request->get_param('search')) : '';
        $lang = $request->get_param('lang') ? sanitize_key($request->get_param('lang')) : '';
        $tran = MegaMain_MegaTran::list_query_args($type, $lang);

        $args = array(
            'post_type' => $type,
            'post_status' => $status === 'any' ? array('publish', 'draft', 'pending', 'future', 'private') : $status,
            's' => $search,
            'posts_per_page' => $per,
            'paged' => $page,
            'orderby' => 'date',
            'order' => 'DESC',
        );
        if (!empty($tran['post__in'])) {
            $args['post__in'] = $tran['post__in'];
        }
        $query = new WP_Query($args);

        $response = array(
            'items' => array_map(array($this, 'post_payload'), $query->posts),
            'total' => (int) $query->found_posts,
            'pages' => (int) $query->max_num_pages,
            'page' => $page,
        );
        if (MegaMain_MegaTran::active()) {
            $response['megatran'] = array(
                'current' => isset($tran['lang']) ? $tran['lang'] : MegaMain_MegaTran::default_language(),
                'default' => MegaMain_MegaTran::default_language(),
                'languages' => MegaMain_MegaTran::languages(),
            );
        }
        return rest_ensure_response($response);
    }

    public function get_post(WP_REST_Request $request)
    {
        $post = get_post((int) $request['id']);
        if (!$post) {
            return new WP_Error('not_found', MegaMain_I18n::t('rest.not_found'), array('status' => 404));
        }
        if (!current_user_can('edit_post', $post->ID)) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_edit'), array('status' => 403));
        }
        $payload = $this->post_payload($post);
        $payload['content'] = $post->post_content;
        $payload['excerpt'] = $post->post_excerpt;
        $payload['categories'] = wp_get_post_categories($post->ID);
        $payload['tags'] = wp_get_post_tags($post->ID, array('fields' => 'ids'));
        $payload['date'] = MegaMain_Plugin::format_date($post->post_date, false);
        $payload['date_iso'] = substr($post->post_date, 0, 10);
        $payload['slug'] = $post->post_name;
        $payload['comment_status'] = $post->comment_status;
        $payload['seo'] = $this->seo_payload($post->ID);
        $payload['builder'] = MegaMain_Builders::payload($post->ID);
        $payload['megatran'] = MegaMain_MegaTran::post_info($post->ID);
        return rest_ensure_response($payload);
    }

    public function save_post(WP_REST_Request $request)
    {
        $id = (int) $request['id'];
        $type = sanitize_key($request->get_param('type') ? $request->get_param('type') : ($id ? get_post_type($id) : 'post'));
        $title = sanitize_text_field((string) $request->get_param('title'));
        $content = (string) $request->get_param('content');
        $excerpt = (string) $request->get_param('excerpt');
        $status = sanitize_key($request->get_param('status') ? $request->get_param('status') : 'draft');
        $allowed = array('publish', 'draft', 'pending', 'private', 'future');
        if (!in_array($status, $allowed, true)) {
            $status = 'draft';
        }

        if ($id) {
            if (!current_user_can('edit_post', $id)) {
                return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_edit'), array('status' => 403));
            }
        } else {
            $cap = ($type === 'page') ? 'edit_pages' : 'edit_posts';
            if (!current_user_can($cap)) {
                return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_create'), array('status' => 403));
            }
        }

        $data = array(
            'post_title' => $title,
            'post_excerpt' => wp_kses_post($excerpt),
            'post_status' => $status,
            'post_type' => $type ? $type : 'post',
        );
        $keep_content = $request->get_param('keep_content');
        $builder_page = MegaMain_Builders::uses_builder_for_page($type) && ($keep_content === '1' || $keep_content === 1 || $keep_content === true);
        if (!$builder_page) {
            $data['post_content'] = wp_kses_post($content);
        } elseif (!$id) {
            $data['post_content'] = '';
        }
        $jalali = (string) $request->get_param('date');
        if ($jalali !== '') {
            $mysql = MegaMain_Plugin::input_to_mysql($jalali, current_time('H:i:s'));
            if ($mysql !== '') {
                $data['post_date'] = $mysql;
                $data['post_date_gmt'] = get_gmt_from_date($mysql);
                $data['edit_date'] = true;
            }
        }
        if ($id) {
            $data['ID'] = $id;
            $result = wp_update_post($data, true);
        } else {
            $result = wp_insert_post($data, true);
        }
        if (is_wp_error($result)) {
            return $result;
        }

        $cats = $request->get_param('categories');
        if (is_array($cats) && $type !== 'page') {
            wp_set_post_categories($result, array_map('intval', $cats));
        }
        $slug = sanitize_title((string) $request->get_param('slug'));
        if ($slug !== '') {
            wp_update_post(array('ID' => $result, 'post_name' => $slug));
        }
        $comment_status = sanitize_key((string) $request->get_param('comment_status'));
        if (in_array($comment_status, array('open', 'closed'), true)) {
            wp_update_post(array('ID' => $result, 'comment_status' => $comment_status));
        }
        $this->save_seo($result, $request);

        $post = get_post($result);
        $payload = $this->post_payload($post);
        $payload['content'] = $post->post_content;
        $payload['excerpt'] = $post->post_excerpt;
        $payload['slug'] = $post->post_name;
        $payload['comment_status'] = $post->comment_status;
        $payload['seo'] = $this->seo_payload($post->ID);
        $payload['builder'] = MegaMain_Builders::payload($post->ID);
        $payload['megatran'] = MegaMain_MegaTran::post_info($post->ID);
        return rest_ensure_response($payload);
    }

    public function create_post_translation(WP_REST_Request $request)
    {
        $result = MegaMain_MegaTran::create_post_translation((int) $request['id'], (string) $request->get_param('lang'));
        if (is_wp_error($result)) {
            return $result;
        }
        return rest_ensure_response($result);
    }

    public function create_term_translation(WP_REST_Request $request)
    {
        $taxonomy = sanitize_key((string) $request->get_param('taxonomy'));
        $result = MegaMain_MegaTran::create_term_translation((int) $request['id'], $taxonomy, (string) $request->get_param('lang'));
        if (is_wp_error($result)) {
            return $result;
        }
        return rest_ensure_response($result);
    }

    public function delete_post(WP_REST_Request $request)
    {
        $id = (int) $request['id'];
        if (!current_user_can('delete_post', $id)) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_delete'), array('status' => 403));
        }
        $ok = wp_trash_post($id);
        if (!$ok) {
            return new WP_Error('delete_failed', MegaMain_I18n::t('rest.delete_failed'), array('status' => 500));
        }
        return rest_ensure_response(array('deleted' => true, 'id' => $id));
    }

    public function list_media(WP_REST_Request $request)
    {
        $page = max(1, (int) $request->get_param('page'));
        $per = min(60, max(1, (int) ($request->get_param('per_page') ? $request->get_param('per_page') : 24)));
        $search = $request->get_param('search') ? sanitize_text_field($request->get_param('search')) : '';
        $query = new WP_Query(array(
            'post_type' => 'attachment',
            'post_status' => 'inherit',
            's' => $search,
            'posts_per_page' => $per,
            'paged' => $page,
        ));
        $items = array();
        foreach ($query->posts as $post) {
            $items[] = $this->media_payload($post);
        }
        return rest_ensure_response(array(
            'items' => $items,
            'total' => (int) $query->found_posts,
            'pages' => (int) $query->max_num_pages,
            'page' => $page,
        ));
    }

    public function upload_media(WP_REST_Request $request)
    {
        if (empty($_FILES['file'])) {
            return new WP_Error('no_file', MegaMain_I18n::t('rest.no_file'), array('status' => 400));
        }
        require_once ABSPATH . 'wp-admin/includes/file.php';
        require_once ABSPATH . 'wp-admin/includes/image.php';
        require_once ABSPATH . 'wp-admin/includes/media.php';
        $id = media_handle_upload('file', 0);
        if (is_wp_error($id)) {
            return $id;
        }
        return rest_ensure_response($this->media_payload(get_post($id)));
    }

    public function delete_media(WP_REST_Request $request)
    {
        $id = (int) $request['id'];
        if (!current_user_can('delete_post', $id)) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_delete'), array('status' => 403));
        }
        $ok = wp_delete_attachment($id, true);
        if (!$ok) {
            return new WP_Error('delete_failed', MegaMain_I18n::t('rest.file_delete_failed'), array('status' => 500));
        }
        return rest_ensure_response(array('deleted' => true, 'id' => $id));
    }

    public function list_comments(WP_REST_Request $request)
    {
        $status = $request->get_param('status') ? sanitize_key($request->get_param('status')) : 'all';
        $page = max(1, (int) $request->get_param('page'));
        $per = 20;
        $args = array(
            'status' => $status,
            'number' => $per,
            'offset' => ($page - 1) * $per,
        );
        $search = $request->get_param('search') ? sanitize_text_field($request->get_param('search')) : '';
        if ($search !== '') {
            $args['search'] = $search;
        }
        $comments = get_comments($args);
        $total = (int) get_comments(array_merge($args, array('count' => true, 'number' => 0, 'offset' => 0)));
        return rest_ensure_response(array(
            'items' => array_map(array($this, 'comment_payload'), $comments),
            'total' => $total,
            'page' => $page,
            'pages' => (int) ceil($total / $per),
        ));
    }

    public function update_comment(WP_REST_Request $request)
    {
        $id = (int) $request['id'];
        $comment = get_comment($id);
        if (!$comment) {
            return new WP_Error('not_found', MegaMain_I18n::t('rest.comment_missing'), array('status' => 404));
        }
        $action = sanitize_key((string) $request->get_param('action'));
        if ($action === 'approve') {
            wp_set_comment_status($id, 'approve');
        } elseif ($action === 'hold') {
            wp_set_comment_status($id, 'hold');
        } elseif ($action === 'spam') {
            wp_spam_comment($id);
        } elseif ($action === 'trash') {
            wp_trash_comment($id);
        } elseif ($action === 'delete') {
            wp_delete_comment($id, true);
        } else {
            return new WP_Error('bad_action', MegaMain_I18n::t('rest.bad_comment'), array('status' => 400));
        }
        $fresh = get_comment($id);
        return rest_ensure_response($fresh ? $this->comment_payload($fresh) : array('deleted' => true, 'id' => $id));
    }

    public function list_users(WP_REST_Request $request)
    {
        $page = max(1, (int) $request->get_param('page'));
        $per = 20;
        $search = $request->get_param('search') ? sanitize_text_field($request->get_param('search')) : '';
        $args = array(
            'number' => $per,
            'paged' => $page,
            'orderby' => 'ID',
            'order' => 'DESC',
        );
        if ($search !== '') {
            $args['search'] = '*' . $search . '*';
            $args['search_columns'] = array('user_login', 'user_email', 'display_name');
        }
        $query = new WP_User_Query($args);
        $items = array();
        foreach ($query->get_results() as $user) {
            $items[] = $this->user_payload($user);
        }
        $total = (int) $query->get_total();
        return rest_ensure_response(array(
            'items' => $items,
            'total' => $total,
            'page' => $page,
            'pages' => (int) ceil($total / $per),
        ));
    }

    public function get_user(WP_REST_Request $request)
    {
        $id = (int) $request['id'];
        if ($id !== get_current_user_id() && !current_user_can('edit_user', $id)) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_user_view'), array('status' => 403));
        }
        $user = get_userdata($id);
        if (!$user) {
            return new WP_Error('not_found', MegaMain_I18n::t('rest.user_missing'), array('status' => 404));
        }
        return rest_ensure_response($this->user_payload($user, true));
    }

    public function save_user(WP_REST_Request $request)
    {
        $id = (int) $request['id'];
        $email = sanitize_email((string) $request->get_param('email'));
        $display = sanitize_text_field((string) $request->get_param('name'));
        $role = sanitize_key((string) $request->get_param('role'));
        $login = sanitize_user((string) $request->get_param('username'));
        $pass = (string) $request->get_param('password');

        if ($id) {
            if ($id !== get_current_user_id() && !current_user_can('edit_user', $id)) {
                return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_user_edit'), array('status' => 403));
            }
            $data = array(
                'ID' => $id,
                'user_email' => $email,
                'display_name' => $display,
            );
            if ($pass !== '') {
                $data['user_pass'] = $pass;
            }
            $result = wp_update_user($data);
            if (is_wp_error($result)) {
                return $result;
            }
            if ($role && current_user_can('promote_user', $id) && $this->role_exists($role)) {
                $user = new WP_User($id);
                $user->set_role($role);
            }
            return rest_ensure_response($this->user_payload(get_userdata($id), true));
        }

        if (!current_user_can('create_users')) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_user_create'), array('status' => 403));
        }
        if ($login === '' || $email === '' || $pass === '') {
            return new WP_Error('missing', MegaMain_I18n::t('rest.user_required'), array('status' => 400));
        }
        $new_id = wp_insert_user(array(
            'user_login' => $login,
            'user_email' => $email,
            'display_name' => $display ? $display : $login,
            'user_pass' => $pass,
            'role' => $this->role_exists($role) ? $role : 'subscriber',
        ));
        if (is_wp_error($new_id)) {
            return $new_id;
        }
        return rest_ensure_response($this->user_payload(get_userdata($new_id), true));
    }

    public function delete_user(WP_REST_Request $request)
    {
        $id = (int) $request['id'];
        if ($id === get_current_user_id()) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_self_delete'), array('status' => 400));
        }
        if (!current_user_can('delete_user', $id)) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_delete'), array('status' => 403));
        }
        require_once ABSPATH . 'wp-admin/includes/user.php';
        $ok = wp_delete_user($id);
        if (!$ok) {
            return new WP_Error('delete_failed', MegaMain_I18n::t('rest.user_delete_failed'), array('status' => 500));
        }
        return rest_ensure_response(array('deleted' => true, 'id' => $id));
    }

    public function get_profile()
    {
        return rest_ensure_response($this->user_payload(wp_get_current_user(), true));
    }

    public function save_profile(WP_REST_Request $request)
    {
        $request['id'] = get_current_user_id();
        return $this->save_user($request);
    }

    public function list_plugins()
    {
        if (!function_exists('get_plugins')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }
        $all = get_plugins();
        $items = array();
        $updates = get_site_transient('update_plugins');
        foreach ($all as $file => $data) {
            $update = (is_object($updates) && !empty($updates->response[$file])) ? $updates->response[$file] : null;
            $actions = apply_filters('plugin_action_links', array(), $file, $data, 'all');
            $actions = apply_filters('plugin_action_links_' . $file, $actions, $file, $data, 'all');
            $links = array();
            if (is_array($actions)) {
                foreach ($actions as $key => $html) {
                    $url = '';
                    if (preg_match('/href=[\'"]([^\'"]+)[\'"]/', (string) $html, $m)) {
                        $url = html_entity_decode($m[1]);
                    }
                    $links[] = array(
                        'id' => sanitize_key((string) $key),
                        'label' => wp_strip_all_tags((string) $html),
                        'url' => $url,
                    );
                }
            }
            $items[] = array(
                'file' => $file,
                'name' => $data['Name'],
                'version' => $data['Version'],
                'author' => wp_strip_all_tags($data['Author']),
                'description' => wp_strip_all_tags($data['Description']),
                'active' => is_plugin_active($file),
                'update' => $update ? (string) $update->new_version : '',
                'links' => $links,
            );
        }
        return rest_ensure_response(array('items' => $items));
    }

    public function toggle_plugin(WP_REST_Request $request)
    {
        if (!function_exists('activate_plugin')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }
        $file = plugin_basename(sanitize_text_field((string) $request->get_param('file')));
        $active = (bool) $request->get_param('active');
        if ($file === '' || !file_exists(WP_PLUGIN_DIR . '/' . $file)) {
            return new WP_Error('not_found', MegaMain_I18n::t('rest.plugin_missing'), array('status' => 404));
        }
        if ($active) {
            $result = activate_plugin($file);
            if (is_wp_error($result)) {
                return $result;
            }
        } else {
            if ($file === plugin_basename(MEGAMAIN_FILE)) {
                return new WP_Error('self', MegaMain_I18n::t('rest.self_plugin'), array('status' => 400));
            }
            deactivate_plugins($file);
        }
        return rest_ensure_response(array('file' => $file, 'active' => is_plugin_active($file)));
    }

    public function list_themes()
    {
        $themes = wp_get_themes();
        $current = get_stylesheet();
        $updates = get_site_transient('update_themes');
        $items = array();
        foreach ($themes as $stylesheet => $theme) {
            $update = (is_object($updates) && !empty($updates->response[$stylesheet]['new_version']))
                ? (string) $updates->response[$stylesheet]['new_version']
                : '';
            $items[] = array(
                'stylesheet' => $stylesheet,
                'name' => $theme->get('Name'),
                'version' => $theme->get('Version'),
                'author' => wp_strip_all_tags($theme->get('Author')),
                'screenshot' => $theme->get_screenshot(),
                'active' => $stylesheet === $current,
                'update' => $update,
            );
        }
        return rest_ensure_response(array('items' => $items));
    }

    public function activate_theme(WP_REST_Request $request)
    {
        $stylesheet = sanitize_text_field((string) $request->get_param('stylesheet'));
        $theme = wp_get_theme($stylesheet);
        if (!$theme->exists()) {
            return new WP_Error('not_found', MegaMain_I18n::t('rest.theme_missing'), array('status' => 404));
        }
        switch_theme($stylesheet);
        return rest_ensure_response(array('stylesheet' => get_stylesheet()));
    }

    public function get_settings()
    {
        $plugin = MegaMain_Plugin::settings();
        return rest_ensure_response(array(
            'blogname' => get_option('blogname'),
            'blogdescription' => get_option('blogdescription'),
            'admin_email' => get_option('admin_email'),
            'timezone_string' => get_option('timezone_string'),
            'date_format' => get_option('date_format'),
            'posts_per_page' => (int) get_option('posts_per_page'),
            'users_can_register' => (int) get_option('users_can_register'),
            'default_role' => get_option('default_role'),
            'takeover' => $plugin['takeover'],
            'classic_fallback' => $plugin['classic_fallback'],
            'auto_update' => isset($plugin['auto_update']) ? $plugin['auto_update'] : '1',
            'disabled_modules' => isset($plugin['disabled_modules']) && is_array($plugin['disabled_modules']) ? $plugin['disabled_modules'] : array(),
            'theme_mode' => $plugin['theme_mode'],
            'brand_color' => $plugin['brand_color'],
            'light_bg' => $plugin['light_bg'],
            'light_card' => $plugin['light_card'],
            'dark_bg' => $plugin['dark_bg'],
            'dark_card' => $plugin['dark_card'],
            'radius' => (int) $plugin['radius'],
            'sidebar_width' => (int) $plugin['sidebar_width'],
            'direction' => $plugin['direction'],
            'menu_mode' => $plugin['menu_mode'],
            'menu_search' => $plugin['menu_search'],
            'menu_icons' => $plugin['menu_icons'],
            'header_updates' => $plugin['header_updates'],
            'header_site' => $plugin['header_site'],
            'header_theme' => $plugin['header_theme'],
            'header_user' => $plugin['header_user'],
            'show_version' => $plugin['show_version'],
            'jalali' => $plugin['jalali'],
            'page_builder' => isset($plugin['page_builder']) ? $plugin['page_builder'] : 'auto',
            'builder_choices' => MegaMain_Builders::choices(),
            'theme_presets' => MegaMain_Look::presets(),
            'siteurl' => get_option('siteurl'),
            'home' => get_option('home'),
            'WPLANG' => get_option('WPLANG'),
            'show_on_front' => get_option('show_on_front'),
            'page_on_front' => (int) get_option('page_on_front'),
            'page_for_posts' => (int) get_option('page_for_posts'),
            'default_comment_status' => get_option('default_comment_status'),
            'comment_moderation' => (int) get_option('comment_moderation'),
            'timezone_choices' => $this->timezone_choices(),
            'language_choices' => $this->language_choices(),
            'page_choices' => $this->page_choices(),
            'module_choices' => $this->module_choices(),
            'role_choices' => $this->role_options(),
            'version' => MegaMain_Updater::status(false),
        ) + $this->look_payload($plugin));
    }

    private function look_payload($plugin)
    {
        $payload = array(
            'theme_preset' => isset($plugin['theme_preset']) ? $plugin['theme_preset'] : 'blue',
            'link_underline' => isset($plugin['link_underline']) ? $plugin['link_underline'] : '0',
        );
        foreach (MegaMain_Look::color_keys() as $key) {
            $payload[$key] = $plugin[$key];
        }
        foreach (MegaMain_Look::int_keys() as $key => $range) {
            $payload[$key] = (int) $plugin[$key];
        }
        return $payload;
    }

    public function save_settings(WP_REST_Request $request)
    {
        update_option('blogname', sanitize_text_field((string) $request->get_param('blogname')));
        update_option('blogdescription', sanitize_text_field((string) $request->get_param('blogdescription')));
        $email = sanitize_email((string) $request->get_param('admin_email'));
        if ($email) {
            update_option('admin_email', $email);
        }
        $tz = sanitize_text_field((string) $request->get_param('timezone_string'));
        if ($tz !== '') {
            update_option('timezone_string', $tz);
        }
        $ppp = (int) $request->get_param('posts_per_page');
        if ($ppp > 0) {
            update_option('posts_per_page', $ppp);
        }
        update_option('users_can_register', $request->get_param('users_can_register') ? 1 : 0);
        $role = sanitize_key((string) $request->get_param('default_role'));
        if ($role !== '' && get_role($role)) {
            update_option('default_role', $role);
        }
        $home = esc_url_raw((string) $request->get_param('home'));
        if ($home !== '') {
            update_option('home', $home);
        }
        $lang = sanitize_text_field((string) $request->get_param('WPLANG'));
        update_option('WPLANG', $lang);
        $date_format = sanitize_text_field((string) $request->get_param('date_format'));
        if ($date_format !== '') {
            update_option('date_format', $date_format);
        }
        $show = sanitize_key((string) $request->get_param('show_on_front'));
        if (in_array($show, array('posts', 'page'), true)) {
            update_option('show_on_front', $show);
        }
        update_option('page_on_front', (int) $request->get_param('page_on_front'));
        update_option('page_for_posts', (int) $request->get_param('page_for_posts'));
        $comment_status = sanitize_key((string) $request->get_param('default_comment_status'));
        if (in_array($comment_status, array('open', 'closed'), true)) {
            update_option('default_comment_status', $comment_status);
        }
        update_option('comment_moderation', $request->get_param('comment_moderation') ? 1 : 0);

        $plugin = MegaMain_Plugin::settings();
        if ($request->get_param('takeover') !== null) {
            $plugin['takeover'] = $this->flag_on($request->get_param('takeover')) ? '1' : '0';
        }
        if ($request->get_param('auto_update') !== null) {
            $plugin['auto_update'] = $this->flag_on($request->get_param('auto_update')) ? '1' : '0';
        }
        $disabled = $request->get_param('disabled_modules');
        if (is_array($disabled)) {
            $plugin['disabled_modules'] = array_values(array_filter(array_map('sanitize_key', $disabled)));
        }
        $plugin = $this->save_shell_settings($plugin, $request);
        $plugin = MegaMain_Look::save($plugin, $request);
        update_option(MEGAMAIN_OPTION, $plugin);

        return $this->get_settings();
    }

    public function list_updates()
    {
        $this->refresh_updates(false);
        $plugins = array();
        $plugin_updates = get_site_transient('update_plugins');
        if (!function_exists('get_plugins')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }
        foreach (get_plugins() as $file => $data) {
            if (is_object($plugin_updates) && !empty($plugin_updates->response[$file])) {
                $plugins[] = array(
                    'id' => $file,
                    'name' => $data['Name'],
                    'current' => $data['Version'],
                    'new' => (string) $plugin_updates->response[$file]->new_version,
                    'type' => 'plugin',
                );
            }
        }
        $themes = array();
        $theme_updates = get_site_transient('update_themes');
        foreach (wp_get_themes() as $stylesheet => $theme) {
            if (is_object($theme_updates) && !empty($theme_updates->response[$stylesheet]['new_version'])) {
                $themes[] = array(
                    'id' => $stylesheet,
                    'name' => $theme->get('Name'),
                    'current' => $theme->get('Version'),
                    'new' => (string) $theme_updates->response[$stylesheet]['new_version'],
                    'type' => 'theme',
                );
            }
        }
        $core = array();
        $core_updates = get_site_transient('update_core');
        if (is_object($core_updates) && !empty($core_updates->updates[0]) && isset($core_updates->updates[0]->response) && $core_updates->updates[0]->response === 'upgrade') {
            $core[] = array(
                'id' => 'core',
                'name' => MegaMain_I18n::t('updates.wordpress'),
                'current' => get_bloginfo('version'),
                'new' => (string) $core_updates->updates[0]->current,
                'type' => 'core',
            );
        }
        $megamain = MegaMain_Updater::status(false);
        return rest_ensure_response(array(
            'megamain' => $megamain,
            'core' => $core,
            'plugins' => $plugins,
            'themes' => $themes,
            'counts' => array(
                'core' => count($core),
                'plugins' => count($plugins),
                'themes' => count($themes),
                'megamain' => !empty($megamain['update_available']) ? 1 : 0,
                'total' => count($core) + count($plugins) + count($themes) + (!empty($megamain['update_available']) ? 1 : 0),
            ),
        ));
    }

    public function check_updates()
    {
        $this->refresh_updates(true);
        MegaMain_Updater::remote(true);
        return $this->list_updates();
    }

    public function run_update(WP_REST_Request $request)
    {
        $type = sanitize_key((string) $request->get_param('type'));
        $id = sanitize_text_field((string) $request->get_param('id'));
        require_once ABSPATH . 'wp-admin/includes/file.php';
        require_once ABSPATH . 'wp-admin/includes/misc.php';
        require_once ABSPATH . 'wp-admin/includes/plugin.php';
        require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';

        if ($type === 'megamain') {
            $ok = MegaMain_Updater::run_upgrade();
            if (!$ok) {
                return new WP_Error('update_failed', MegaMain_I18n::t('rest.plugin_update_failed'), array('status' => 500));
            }
            return rest_ensure_response(array('updated' => true, 'version' => MegaMain_Updater::current_version()));
        }
        if ($type === 'plugin') {
            $file = plugin_basename($id);
            $upgrader = new Plugin_Upgrader(new Automatic_Upgrader_Skin());
            $result = $upgrader->upgrade($file);
            if (is_wp_error($result) || !$result) {
                return new WP_Error('update_failed', MegaMain_I18n::t('rest.ext_update_failed'), array('status' => 500));
            }
            return rest_ensure_response(array('updated' => true, 'id' => $file));
        }
        if ($type === 'theme') {
            $upgrader = new Theme_Upgrader(new Automatic_Upgrader_Skin());
            $result = $upgrader->upgrade($id);
            if (is_wp_error($result) || !$result) {
                return new WP_Error('update_failed', MegaMain_I18n::t('rest.theme_update_failed'), array('status' => 500));
            }
            return rest_ensure_response(array('updated' => true, 'id' => $id));
        }
        if ($type === 'core') {
            $core_updates = get_site_transient('update_core');
            if (!is_object($core_updates) || empty($core_updates->updates[0])) {
                return new WP_Error('no_update', MegaMain_I18n::t('rest.core_missing'), array('status' => 404));
            }
            $upgrader = new Core_Upgrader(new Automatic_Upgrader_Skin());
            $result = $upgrader->upgrade($core_updates->updates[0]);
            if (is_wp_error($result) || !$result) {
                return new WP_Error('update_failed', MegaMain_I18n::t('rest.core_update_failed'), array('status' => 500));
            }
            return rest_ensure_response(array('updated' => true, 'id' => 'core'));
        }
        return new WP_Error('bad_type', MegaMain_I18n::t('rest.bad_update'), array('status' => 400));
    }

    public function megamain_status()
    {
        return rest_ensure_response(MegaMain_Updater::status(false));
    }

    public function megamain_check()
    {
        return rest_ensure_response(MegaMain_Updater::status(true));
    }

    public function megamain_token(WP_REST_Request $request)
    {
        if (!MegaMain_Updater::is_hub()) {
            return new WP_Error('megamain_hub', MegaMain_I18n::t('rest.admin_only'), array('status' => 403));
        }
        $token = (string) $request->get_param('token');
        if (!MegaMain_Updater::save_github_token($token)) {
            return new WP_Error('megamain_token', MegaMain_I18n::t('updates.token_bad'), array('status' => 400));
        }
        return rest_ensure_response(MegaMain_Updater::status(true));
    }

    public function megamain_update()
    {
        if (!MegaMain_Updater::has_update(true)) {
            return rest_ensure_response(array('updated' => false, 'version' => MegaMain_Updater::status(false)));
        }
        $ok = MegaMain_Updater::run_upgrade();
        if (!$ok) {
            return new WP_Error('update_failed', MegaMain_I18n::t('rest.plugin_update_failed'), array('status' => 500));
        }
        return rest_ensure_response(array('updated' => true, 'version' => MegaMain_Updater::status(true)));
    }

    private function flag_on($value)
    {
        return $value === true || $value === 1 || $value === '1' || $value === 'true';
    }

    private function refresh_updates($force)
    {
        if (!function_exists('wp_update_plugins')) {
            require_once ABSPATH . 'wp-includes/update.php';
        }
        if ($force) {
            wp_version_check(array(), true);
            wp_update_plugins();
            wp_update_themes();
            return;
        }
        wp_version_check();
        wp_update_plugins();
        wp_update_themes();
    }

    private function timezone_choices()
    {
        $items = array(array('value' => '', 'label' => MegaMain_I18n::t('settings.wp_default')));
        foreach (timezone_identifiers_list() as $zone) {
            $items[] = array('value' => $zone, 'label' => $zone);
        }
        return $items;
    }

    private function language_choices()
    {
        $items = array(
            array('value' => '', 'label' => 'English (United States)'),
            array('value' => 'en_US', 'label' => 'English (United States)'),
        );
        $current = (string) get_option('WPLANG');
        if ($current !== '') {
            $items[] = array('value' => $current, 'label' => $current);
        }
        if (!function_exists('get_available_languages')) {
            require_once ABSPATH . 'wp-admin/includes/translation-install.php';
        }
        foreach (get_available_languages() as $lang) {
            $items[] = array('value' => $lang, 'label' => $lang);
        }
        if (function_exists('wp_get_available_translations')) {
            require_once ABSPATH . 'wp-admin/includes/translation-install.php';
            foreach (wp_get_available_translations() as $code => $info) {
                $items[] = array(
                    'value' => $code,
                    'label' => !empty($info['native_name']) ? $info['native_name'] : $code,
                );
            }
        }
        $unique = array();
        $out = array();
        foreach ($items as $item) {
            if (isset($unique[$item['value']])) {
                continue;
            }
            $unique[$item['value']] = true;
            $out[] = $item;
        }
        return $out;
    }

    private function page_choices()
    {
        $items = array(array('value' => '0', 'label' => MegaMain_I18n::t('settings.none')));
        $pages = get_pages(array('sort_column' => 'post_title'));
        foreach ($pages as $page) {
            $items[] = array('value' => (string) $page->ID, 'label' => $page->post_title);
        }
        return $items;
    }

    private function save_shell_settings($plugin, WP_REST_Request $request)
    {
        $defaults = MegaMain_Plugin::defaults();
        if ($request->get_param('theme_mode') !== null) {
            $plugin['theme_mode'] = MegaMain_Plugin::choice($request->get_param('theme_mode'), array('remember', 'light', 'dark', 'system'), $defaults['theme_mode']);
        }
        if ($request->get_param('direction') !== null) {
            $plugin['direction'] = MegaMain_Plugin::choice($request->get_param('direction'), array('auto', 'rtl', 'ltr'), $defaults['direction']);
        }
        if ($request->get_param('menu_mode') !== null) {
            $plugin['menu_mode'] = MegaMain_Plugin::choice($request->get_param('menu_mode'), array('offcanvas', 'pinned'), $defaults['menu_mode']);
        }
        if ($request->get_param('page_builder') !== null) {
            $plugin['page_builder'] = MegaMain_Plugin::choice($request->get_param('page_builder'), MegaMain_Builders::allowed(), 'auto');
        }
        foreach (array('menu_search', 'menu_icons', 'header_updates', 'header_site', 'header_theme', 'header_user', 'show_version', 'jalali') as $flag_key) {
            if ($request->get_param($flag_key) !== null) {
                $plugin[$flag_key] = $this->flag_on($request->get_param($flag_key)) ? '1' : '0';
            }
        }
        return $plugin;
    }

    private function module_choices()
    {
        $items = array();
        $dirs = glob(MEGAMAIN_DIR . 'modules/*', GLOB_ONLYDIR);
        if (!is_array($dirs)) {
            return $items;
        }
        foreach ($dirs as $dir) {
            $manifest = $dir . '/module.json';
            if (!is_readable($manifest)) {
                continue;
            }
            $data = json_decode((string) file_get_contents($manifest), true);
            if (!is_array($data) || empty($data['id'])) {
                continue;
            }
            $items[] = array(
                'value' => sanitize_key($data['id']),
                'label' => MegaMain_I18n::t('module.' . sanitize_key($data['id'])),
            );
        }
        return $items;
    }

    public function list_terms(WP_REST_Request $request)
    {
        $taxonomy = sanitize_key($request->get_param('taxonomy') ? $request->get_param('taxonomy') : 'category');
        if (!taxonomy_exists($taxonomy)) {
            return new WP_Error('bad_tax', MegaMain_I18n::t('rest.bad_tax'), array('status' => 400));
        }
        $terms = get_terms(array(
            'taxonomy' => $taxonomy,
            'hide_empty' => false,
        ));
        if (is_wp_error($terms)) {
            return $terms;
        }
        $items = array();
        foreach ($terms as $term) {
            $items[] = array(
                'id' => (int) $term->term_id,
                'name' => $term->name,
                'slug' => $term->slug,
                'count' => (int) $term->count,
                'parent' => (int) $term->parent,
                'megatran' => MegaMain_MegaTran::term_info((int) $term->term_id, $taxonomy),
            );
        }
        return rest_ensure_response(array('items' => $items, 'taxonomy' => $taxonomy));
    }

    public function save_term(WP_REST_Request $request)
    {
        $taxonomy = sanitize_key($request->get_param('taxonomy') ? $request->get_param('taxonomy') : 'category');
        $tax = get_taxonomy($taxonomy);
        if (!$tax || !current_user_can($tax->cap->manage_terms)) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_tax'), array('status' => 403));
        }
        $name = sanitize_text_field((string) $request->get_param('name'));
        $id = (int) $request->get_param('id');
        if ($name === '') {
            return new WP_Error('missing', MegaMain_I18n::t('rest.name_required'), array('status' => 400));
        }
        if ($id) {
            $result = wp_update_term($id, $taxonomy, array('name' => $name));
        } else {
            $result = wp_insert_term($name, $taxonomy);
        }
        if (is_wp_error($result)) {
            return $result;
        }
        $term_id = is_array($result) ? (int) $result['term_id'] : $id;
        $term = get_term($term_id, $taxonomy);
        return rest_ensure_response(array(
            'id' => (int) $term->term_id,
            'name' => $term->name,
            'slug' => $term->slug,
            'count' => (int) $term->count,
        ));
    }

    public function delete_term(WP_REST_Request $request)
    {
        $taxonomy = sanitize_key($request->get_param('taxonomy') ? $request->get_param('taxonomy') : 'category');
        $tax = get_taxonomy($taxonomy);
        if (!$tax || !current_user_can($tax->cap->delete_terms)) {
            return new WP_Error('forbidden', MegaMain_I18n::t('rest.no_delete'), array('status' => 403));
        }
        $ok = wp_delete_term((int) $request['id'], $taxonomy);
        if (!$ok || is_wp_error($ok)) {
            return new WP_Error('delete_failed', MegaMain_I18n::t('rest.delete_failed'), array('status' => 500));
        }
        return rest_ensure_response(array('deleted' => true));
    }

    public function search_admin(WP_REST_Request $request)
    {
        $q = sanitize_text_field((string) $request->get_param('q'));
        $hits = array();
        foreach (MegaMain_Menu::tree() as $item) {
            if ($q === '' || $this->contains($item['title'], $q) || $this->contains($item['id'], $q)) {
                $hits[] = array('title' => $item['title'], 'url' => $item['url'], 'route' => $item['route']);
            }
            foreach ($item['children'] as $child) {
                if ($q === '' || $this->contains($child['title'], $q) || $this->contains($child['id'], $q)) {
                    $hits[] = array('title' => $item['title'] . ' / ' . $child['title'], 'url' => $child['url'], 'route' => $child['route']);
                }
            }
        }
        if ($q !== '' && current_user_can('edit_posts')) {
            $posts = get_posts(array('s' => $q, 'numberposts' => 8, 'post_status' => 'any'));
            foreach ($posts as $post) {
                $edit = get_edit_post_link($post->ID, 'raw');
                $hits[] = array(
                    'title' => $post->post_title,
                    'url' => $edit,
                    'route' => MegaMain_Menu::route_for_url($edit),
                );
            }
        }
        return rest_ensure_response(array('items' => array_slice($hits, 0, 20)));
    }

    private function seo_payload($post_id)
    {
        $megao = class_exists('MegaO_SEO');
        return array(
            'engine' => $megao ? 'megao' : 'core',
            'title' => $megao ? (string) get_post_meta($post_id, '_megao_title', true) : '',
            'description' => $megao ? (string) get_post_meta($post_id, '_megao_description', true) : '',
            'focus' => $megao ? (string) get_post_meta($post_id, '_megao_focus', true) : '',
            'canonical' => $megao ? (string) get_post_meta($post_id, '_megao_canonical', true) : '',
            'noindex' => $megao ? (string) get_post_meta($post_id, '_megao_noindex', true) : '0',
            'nofollow' => $megao ? (string) get_post_meta($post_id, '_megao_nofollow', true) : '0',
            'og_title' => $megao ? (string) get_post_meta($post_id, '_megao_og_title', true) : '',
            'og_description' => $megao ? (string) get_post_meta($post_id, '_megao_og_description', true) : '',
            'og_image' => $megao ? (string) get_post_meta($post_id, '_megao_og_image', true) : '',
            'faq' => $megao ? (string) get_post_meta($post_id, '_megao_faq', true) : '',
            'howto' => $megao ? (string) get_post_meta($post_id, '_megao_howto', true) : '',
            'queries' => $megao ? (string) get_post_meta($post_id, '_megao_queries', true) : '',
        );
    }

    private function save_seo($post_id, WP_REST_Request $request)
    {
        $seo = $request->get_param('seo');
        if (!is_array($seo)) {
            return;
        }
        if (!class_exists('MegaO_SEO')) {
            return;
        }
        update_post_meta($post_id, '_megao_title', sanitize_text_field(isset($seo['title']) ? $seo['title'] : ''));
        update_post_meta($post_id, '_megao_description', sanitize_textarea_field(isset($seo['description']) ? $seo['description'] : ''));
        update_post_meta($post_id, '_megao_focus', sanitize_text_field(isset($seo['focus']) ? $seo['focus'] : ''));
        update_post_meta($post_id, '_megao_canonical', esc_url_raw(isset($seo['canonical']) ? $seo['canonical'] : ''));
        update_post_meta($post_id, '_megao_noindex', !empty($seo['noindex']) && $seo['noindex'] !== '0' ? '1' : '0');
        update_post_meta($post_id, '_megao_nofollow', !empty($seo['nofollow']) && $seo['nofollow'] !== '0' ? '1' : '0');
        update_post_meta($post_id, '_megao_og_title', sanitize_text_field(isset($seo['og_title']) ? $seo['og_title'] : ''));
        update_post_meta($post_id, '_megao_og_description', sanitize_textarea_field(isset($seo['og_description']) ? $seo['og_description'] : ''));
        update_post_meta($post_id, '_megao_og_image', esc_url_raw(isset($seo['og_image']) ? $seo['og_image'] : ''));
        update_post_meta($post_id, '_megao_faq', sanitize_textarea_field(isset($seo['faq']) ? wp_strip_all_tags($seo['faq']) : ''));
        update_post_meta($post_id, '_megao_howto', sanitize_textarea_field(isset($seo['howto']) ? wp_strip_all_tags($seo['howto']) : ''));
        update_post_meta($post_id, '_megao_queries', sanitize_textarea_field(isset($seo['queries']) ? $seo['queries'] : ''));
    }

    private function post_payload($post)
    {
        $author = get_userdata($post->post_author);
        return array(
            'id' => (int) $post->ID,
            'title' => $post->post_title !== '' ? $post->post_title : '',
            'status' => $post->post_status,
            'type' => $post->post_type,
            'author' => $author ? $author->display_name : '',
            'date' => MegaMain_Plugin::format_date($post->post_date, true),
            'date_iso' => $post->post_date,
            'link' => get_permalink($post),
            'edit' => get_edit_post_link($post->ID, 'raw'),
            'megatran' => MegaMain_MegaTran::post_info($post->ID),
        );
    }

    private function media_payload($post)
    {
        $url = wp_get_attachment_url($post->ID);
        $thumb = wp_get_attachment_image_url($post->ID, 'medium');
        return array(
            'id' => (int) $post->ID,
            'title' => $post->post_title,
            'mime' => $post->post_mime_type,
            'url' => $url,
            'thumb' => $thumb ? $thumb : $url,
            'date' => MegaMain_Plugin::format_date($post->post_date, true),
        );
    }

    private function comment_payload($comment)
    {
        return array(
            'id' => (int) $comment->comment_ID,
            'post' => (int) $comment->comment_post_ID,
            'post_title' => get_the_title($comment->comment_post_ID),
            'author' => $comment->comment_author,
            'email' => $comment->comment_author_email,
            'content' => $comment->comment_content,
            'status' => wp_get_comment_status($comment),
            'date' => MegaMain_Plugin::format_date($comment->comment_date, true),
        );
    }

    private function user_payload($user, $detail = false)
    {
        $roles = array_values($user->roles);
        $payload = array(
            'id' => (int) $user->ID,
            'username' => $user->user_login,
            'name' => $user->display_name,
            'email' => $user->user_email,
            'role' => $roles ? $roles[0] : '',
            'roles' => $roles,
            'avatar' => get_avatar_url($user->ID, array('size' => 64)),
        );
        if ($detail) {
            $payload['registered'] = MegaMain_Plugin::format_date($user->user_registered, true);
        }
        return $payload;
    }

    private function role_options()
    {
        global $wp_roles;
        $out = array();
        if (!isset($wp_roles) || !is_object($wp_roles)) {
            return $out;
        }
        foreach ($wp_roles->roles as $key => $role) {
            $out[] = array(
                'value' => $key,
                'label' => translate_user_role($role['name']),
            );
        }
        return $out;
    }

    private function role_exists($role)
    {
        global $wp_roles;
        return $role && isset($wp_roles->roles[$role]);
    }

    private function contains($haystack, $needle)
    {
        $haystack = $this->normalize($haystack);
        $needle = $this->normalize($needle);
        return $needle === '' || strpos($haystack, $needle) !== false;
    }

    private function normalize($text)
    {
        $text = wp_strip_all_tags((string) $text);
        $text = str_replace(array('ي', 'ك'), array('ی', 'ک'), $text);
        if (function_exists('mb_strtolower')) {
            return mb_strtolower($text);
        }
        return strtolower($text);
    }
}
