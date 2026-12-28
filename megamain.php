<?php
/**
 * Plugin Name:       MegaMain
 * Plugin URI:        https://github.com/megavegas/megamain
 * Description:       Turns the WordPress admin into a React TailAdmin shell and runs admin work through the REST API.
 * Version:           1.7.6
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            megavegas
 * Author URI:        https://github.com/megavegas
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       megamain
 * Domain Path:       /languages
 * Update URI:        https://github.com/megavegas/megamain
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

define('MEGAMAIN_VERSION', '1.7.6');
define('MEGAMAIN_FILE', __FILE__);
define('MEGAMAIN_DIR', plugin_dir_path(__FILE__));
define('MEGAMAIN_URL', plugin_dir_url(__FILE__));
define('MEGAMAIN_OPTION', 'megamain_settings');

require_once MEGAMAIN_DIR . 'includes/class-megamain-jalali.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-i18n.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-look.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-builders.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-menu.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-rest.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-admin.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-plugin.php';
require_once MEGAMAIN_DIR . 'core/class-megamain-security.php';
require_once MEGAMAIN_DIR . 'core/class-megamain-modules.php';
require_once MEGAMAIN_DIR . 'core/class-megamain-updater.php';
require_once MEGAMAIN_DIR . 'core/class-megamain-assets.php';
require_once MEGAMAIN_DIR . 'core/class-megamain-dates.php';
require_once MEGAMAIN_DIR . 'core/class-megamain-companions.php';
require_once MEGAMAIN_DIR . 'core/class-megamain-megatran.php';

register_activation_hook(__FILE__, array('MegaMain_Plugin', 'activate'));
register_deactivation_hook(__FILE__, array('MegaMain_Plugin', 'deactivate'));

MegaMain_Plugin::instance()->boot();
