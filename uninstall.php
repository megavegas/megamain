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
