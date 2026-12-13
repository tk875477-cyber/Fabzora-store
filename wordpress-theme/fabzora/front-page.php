<?php get_header(); ?>
<main>
<section class="fz-hero"><div class="fz-wrap"><h1><?php echo esc_html(get_theme_mod('fabzora_hero_title', 'STYLE THAT MOVES WITH YOU')); ?></h1><p><?php echo esc_html(get_theme_mod('fabzora_hero_text', 'Discover everyday essentials and new-season favourites.')); ?></p><a class="fz-button" href="<?php echo esc_url(function_exists('wc_get_page_permalink') ? wc_get_page_permalink('shop') : home_url('/shop')); ?>">SHOP NOW</a></div></section>
<section class="fz-section"><div class="fz-wrap"><div class="fz-section-head"><h2>SHOP BY CATEGORY</h2></div><div class="fz-cats"><?php
if (taxonomy_exists('product_cat')) {
 $cats = get_terms(array('taxonomy'=>'product_cat','hide_empty'=>true,'number'=>4));
 if (!is_wp_error($cats) && $cats) { foreach ($cats as $cat) { echo '<a class="fz-cat" href="'.esc_url(get_term_link($cat)).'">'.esc_html($cat->name).'</a>'; } }
}
?></div></div></section>
<section class="fz-section"><div class="fz-wrap"><div class="fz-section-head"><h2>NEW ARRIVALS</h2><a href="<?php echo esc_url(function_exists('wc_get_page_permalink') ? wc_get_page_permalink('shop') : home_url('/shop')); ?>">VIEW ALL</a></div>
<?php if (class_exists('WooCommerce')) { echo do_shortcode('[products limit="8" columns="4" orderby="date" order="DESC"]'); } else { echo '<p>Install and activate WooCommerce to display products and enable checkout.</p>'; } ?>
</div></section>
</main><?php get_footer(); ?>
