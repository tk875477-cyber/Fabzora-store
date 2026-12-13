<!doctype html>
<html <?php language_attributes(); ?>>
<head><meta charset="<?php bloginfo('charset'); ?>"><meta name="viewport" content="width=device-width, initial-scale=1"><?php wp_head(); ?></head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<div class="fz-top"><?php echo esc_html(get_theme_mod('fabzora_announcement', 'FREE DELIVERY ON ORDERS OVER ৳3,000')); ?></div>
<header class="fz-header"><div class="fz-wrap fz-head-inner">
<button class="fz-menu-toggle" aria-label="<?php esc_attr_e('Open menu','fabzora'); ?>" aria-expanded="false">☰</button>
<a class="fz-logo" href="<?php echo esc_url(home_url('/')); ?>"><?php if (has_custom_logo()) { the_custom_logo(); } else { echo 'FZ'; } ?></a>
<nav class="fz-nav" id="fz-primary-nav"><?php wp_nav_menu(array('theme_location'=>'primary','container'=>false,'fallback_cb'=>false)); ?></nav>
<div class="fz-actions"><a href="<?php echo esc_url(function_exists('wc_get_page_permalink') ? wc_get_page_permalink('myaccount') : wp_login_url()); ?>">ACCOUNT</a><a href="<?php echo esc_url(function_exists('wc_get_cart_url') ? wc_get_cart_url() : home_url('/')); ?>">BAG (<span class="fz-cart-count"><?php echo esc_html(fabzora_cart_count()); ?></span>)</a></div>
</div></header>
