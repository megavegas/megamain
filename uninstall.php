<?php
/**
 * Uninstall MegaMain.
 *
 * @package MegaMain
 */

if (!defined('WP_UNINSTALL_PLUGIN')) {
    exit;
}

delete_option('megamain_settings');
delete_transient('megamain_github_remote');
delete_transient('megamain_updating');
wp_clear_scheduled_hook('megamain_cron_update');
