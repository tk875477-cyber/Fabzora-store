# Fabzora WordPress setup checklist

This branch is a staging build only. Do not replace the current public storefront yet.

## Hosting gate
Before installing WooCommerce, confirm the hosting account provides:
- HTTPS/SSL and a valid certificate
- PHP 8.3+ (WooCommerce recommends 8.3+)
- MySQL 8.0+ or MariaDB 10.6+
- At least 256 MB WordPress memory (recommended by WooCommerce)
- Reliable database backups, persistent media storage, and enough CPU/RAM for checkout and admin operations

Free hosting is for a functional test only. InfinityFree's current community support notes its PHP version is managed by the host; check actual account limits and database version after signup. If the memory or database requirements are below recommendation, use it only to test the theme—not to accept real customer orders.

## WordPress setup
1. Install WordPress on a temporary staging subdomain.
2. Install WooCommerce from Plugins → Add Plugin.
3. Upload and activate the Fabzora theme ZIP.
4. In Appearance → Customize → Fabzora Homepage, set the announcement and hero text.
5. Create product categories and add test products with photos, prices, sale prices and stock.
6. WooCommerce → Settings → General: set store country to Bangladesh, currency to Bangladeshi taka (BDT), and store address.
7. WooCommerce → Settings → Accounts & Privacy: enable guest checkout and disable account creation at checkout.
8. WooCommerce → Settings → Payments: enable Cash on Delivery; set clear COD instructions.
9. WooCommerce → Settings → Shipping: configure Bangladesh delivery zones and fees before any live test.
10. Place test orders and confirm email notifications, order status, stock reduction, cancellation/restock and mobile layout.

## Launch safety
- Keep the existing Fabzora website online and unchanged.
- Do not import old orders or products until a verified backup and field mapping exist.
- Do not change DNS, domain, Netlify, Cloudflare, or the old Supabase project during staging.
- Only launch after the owner has checked the full test flow and explicitly approved the switch.
