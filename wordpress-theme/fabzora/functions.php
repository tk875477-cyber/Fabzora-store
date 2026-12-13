<?php
if (!defined('ABSPATH')) { exit; }
function fabzora_setup() {
    load_theme_textdomain('fabzora', get_template_directory() . '/languages');
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('custom-logo', array('height' => 80, 'width' => 240, 'flex-height' => true, 'flex-width' => true));
    add_theme_support('woocommerce');
    add_theme_support('wc-product-gallery-zoom');
    add_theme_support('wc-product-gallery-lightbox');
    add_theme_support('wc-product-gallery-slider');
    register_nav_menus(array('primary' => __('Primary Menu', 'fabzora')));
}
add_action('after_setup_theme', 'fabzora_setup');
function fabzora_assets() {
    wp_enqueue_style('fabzora-style', get_stylesheet_uri(), array(), '1.0.0');
    wp_enqueue_script('fabzora-theme', get_template_directory_uri() . '/assets/js/theme.js', array(), '1.0.0', true);
}
add_action('wp_enqueue_scripts', 'fabzora_assets');
function fabzora_cart_count() {
    if (!function_exists('WC') || !WC()->cart) return 0;
    return WC()->cart->get_cart_contents_count();
}
add_filter('woocommerce_add_to_cart_fragments', function($fragments) {
    ob_start(); ?><span class="fz-cart-count"><?php echo esc_html(fabzora_cart_count()); ?></span><?php
    $fragments['span.fz-cart-count'] = ob_get_clean();
    return $fragments;
});

// Theme customizer controls for announcement and homepage hero copy.
function fabzora_customize_register($wp_customize) {
    $wp_customize->add_section('fabzora_homepage', array(
        'title' => __('Fabzora Homepage', 'fabzora'),
        'priority' => 30,
    ));
    $controls = array(
        'fabzora_announcement' => array('Announcement bar text', 'FREE DELIVERY ON ORDERS OVER ৳3,000'),
        'fabzora_hero_title' => array('Homepage hero title', 'STYLE THAT MOVES WITH YOU'),
        'fabzora_hero_text' => array('Homepage hero description', 'Discover everyday essentials and new-season favourites.'),
    );
    foreach ($controls as $setting => $details) {
        $wp_customize->add_setting($setting, array(
            'default' => $details[1],
            'sanitize_callback' => 'sanitize_text_field',
            'transport' => 'refresh',
        ));
        $wp_customize->add_control($setting, array(
            'section' => 'fabzora_homepage',
            'label' => __($details[0], 'fabzora'),
            'type' => 'text',
        ));
    }
}
add_action('customize_register', 'fabzora_customize_register');

// Keep checkout available to guests; customers do not need an account.
add_filter('woocommerce_checkout_registration_required', '__return_false');
add_filter('woocommerce_checkout_registration_enabled', '__return_false');
