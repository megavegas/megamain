<?php
/**
 * Plugin Name:       مگامین
 * Plugin URI:        https://github.com/megavegas/megamain
 * Description:       پیشخوان وردپرس را به پوسته TailAdmin نسخه React تبدیل می‌کند و همه کارها را با REST API انجام می‌دهد.
 * Version:           1.0.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            megavegas
 * Author URI:        https://github.com/megavegas
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       megamain
 * Domain Path:       /languages
 *
 * @package MegaMain
 */

if (!defined('ABSPATH')) {
    exit;
}

define('MEGAMAIN_VERSION', '1.0.0');
define('MEGAMAIN_FILE', __FILE__);
define('MEGAMAIN_DIR', plugin_dir_path(__FILE__));
define('MEGAMAIN_URL', plugin_dir_url(__FILE__));
define('MEGAMAIN_OPTION', 'megamain_settings');

require_once MEGAMAIN_DIR . 'includes/class-megamain-jalali.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-menu.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-rest.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-admin.php';
require_once MEGAMAIN_DIR . 'includes/class-megamain-plugin.php';

register_activation_hook(__FILE__, array('MegaMain_Plugin', 'activate'));
register_deactivation_hook(__FILE__, array('MegaMain_Plugin', 'deactivate'));

MegaMain_Plugin::instance()->boot();
