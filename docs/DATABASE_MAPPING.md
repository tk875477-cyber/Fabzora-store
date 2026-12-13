# Database Mapping: Existing Supabase to Laravel

This is a planning document only. It does not change the live Supabase database.

## Existing tables observed in FABZORA-Manager/supabase/schema.sql
- products: id (uuid), name, description, price, stock_quantity, image_url, category (legacy text), active, created_at
- orders: id (uuid), customer_name, phone, address, status, total_amount, total (legacy compatibility), payment_method, items (jsonb), order_no, district, courier, tracking_id, tracking_url, created_at
- categories: id (uuid), name, image_url, created_at
- courier_accounts: provider, merchant_id, note, enabled
- website_connections: name, url
- storefront_settings: key, value
- courier_api_credentials: encrypted_payload, iv, connected, verified, last_test_at

## Known compatibility history
The existing checkout/admin integration encountered mismatches involving `orders.total_amount`, the required legacy `orders.total` column, `products.active`, and category permissions. The current schema contains both total columns and a trigger intended to synchronize them. The Laravel rebuild should use one canonical order total field and should not inherit this ambiguity.

## Proposed Laravel domain model
- users: admin accounts with roles/permissions; customer accounts remain optional and are not required for checkout
- categories: id, name, slug, image_path, is_active, sort_order, timestamps
- products: id, category_id, name, slug, description, sku, price, sale_price, stock_quantity, image_path, is_active, timestamps
- customers: id, name, phone, email nullable, timestamps; guest checkout remains supported
- orders: id, order_number, customer_id nullable, customer_name, phone, address, district, subtotal, delivery_fee, discount, total, payment_method, status, courier, tracking_number, tracking_url, timestamps
- order_items: id, order_id, product_id nullable, product_name snapshot, unit_price, quantity, line_total
- inventory_movements: id, product_id, movement_type, quantity, note, reference_type, reference_id, created_by, timestamps
- storefront_settings: key, value, timestamps
- courier_integrations: provider, encrypted credentials, enabled, verification metadata; never expose secrets to storefront or Android client
- api_tokens: use Laravel Sanctum or equivalent for Android Manager authentication

## Migration rules
1. Use a brand-new Laravel development database.
2. Do not import customer/order data until a backup and explicit migration plan exist.
3. Preserve legacy UUIDs as external references if records are later imported.
4. Reconcile order totals and line items before importing historical orders.
5. Validate category/product references and stock quantities.
6. Never expose Supabase service-role credentials or Laravel APP_KEY in client code or Git.
