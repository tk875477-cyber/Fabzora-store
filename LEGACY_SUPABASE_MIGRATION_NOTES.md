# Fabzora legacy Supabase data migration notes

This is a planning document only. No Supabase data has been read, copied, changed, or migrated by this branch.

## Legacy schema observed in the repository

The current static-site admin and storefront code references these product fields:

- `id`, `name`, `cat`, `price`, `old_price`, `descr`, `img`, `images`, `sizes`, `colors`, `is_active` / `active`, `stock_quantity`, `created_at`.
- Product photos may be stored as a main image URL plus an array of gallery URLs.
- Size and colour choices are arrays.
- The legacy checkout writes orders with `order_no`, `status`, `customer_name`, `phone`, `address`, `district`, `items` (JSON array), and `total_amount`.
- The order JSON items include `product_id`, `product_name`, `size`, `color`, `quantity`, and `price`.

The repository's checked-in SQL migration adds `stock_quantity` and a private order-tracking function. It does not contain the full original table definitions. The live Supabase schema therefore still needs a read-only inspection before a final migration map can be approved.

## Proposed Laravel mapping (not yet executed)

| Legacy | Laravel target | Notes |
|---|---|---|
| products.name | products.name | Preserve text |
| products.cat | categories.name / products.category_id | Create/reuse category rows |
| products.price | products.price | Confirm whether this is regular price |
| products.old_price | products.sale_price | Verify legacy meaning against real records before mapping |
| products.descr | products.description | Preserve text |
| products.img | products.image_path | Keep remote URL initially |
| products.images | products.images (JSON) | Preserve gallery URLs |
| products.sizes | products.sizes (JSON) | Preserve available sizes |
| products.colors | products.colors (JSON) | Preserve available colours |
| products.stock_quantity | products.stock_quantity | Preserve integer stock |
| orders.order_no | orders.order_number | Preserve order identifier |
| orders.items[] | order_items rows | Preserve product name, product id, size, colour, quantity and price |
| orders.total_amount | orders.total | Reconcile subtotal and delivery fee using item totals and original order data |
| orders.customer_name / phone / address / district | same-named order fields | Preserve customer delivery information |

## Required safeguards before any live cutover

1. Export a full Supabase backup and verify it can be restored.
2. Inspect actual table columns, constraints, RLS policies, row counts and sample records using read-only access.
3. Confirm the exact meaning of `old_price`, active flags, delivery charges and order item JSON.
4. Run a dry-run import into a separate Laravel development database.
5. Compare product counts, stock totals, order counts, order totals and sample image URLs.
6. Keep the old site and Supabase database unchanged until the new site and Manager app have passed end-to-end tests.
7. Only migrate/cut over after explicit owner approval, with a documented rollback plan.

## Current state

- No production Supabase migration has been run.
- No customer or order data has been copied.
- No Supabase credentials or service-role keys have been committed.
