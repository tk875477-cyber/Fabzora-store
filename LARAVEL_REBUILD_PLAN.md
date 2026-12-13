# Fabzora Laravel Rebuild

This branch is a separate, non-production rebuild. Do not modify or delete the current production site, Supabase project, or Android Manager app while rebuilding.

## Target architecture
- Laravel (PHP) backend
- Blade + Tailwind CSS storefront
- Laravel API for the existing FABZORA-Manager Android app
- Relational database; choose MySQL or PostgreSQL after reviewing the existing schema and deployment constraints
- Mobile-first premium fashion storefront with an advanced admin panel

## Storefront requirements
- Brand: Fabzora; FZ-only logo direction
- English storefront copy
- Premium fashion-store visual direction inspired by Believers.com.bd (inspiration, not a pixel-for-pixel copy)
- Homepage shows categories and products immediately
- Guest checkout; no customer account required
- Cash on Delivery
- No “Add to Bag” button
- Responsive mobile-first product browsing and checkout

## Admin requirements
- Secure admin authentication and role-based authorization
- Product create/edit/archive/delete
- Category management
- Orders list, order details, status updates and order history
- Inventory stock-in/stock-out and stock adjustments
- Homepage cover/banner management
- Customer/order records and sales/inventory reports
- Courier integration settings for Pathao and Carrybee; credentials are entered by the store owner and must never be committed to Git

## Android Manager integration
- Reuse the existing FABZORA-Manager app where practical
- Expose authenticated Laravel API endpoints for products, categories, orders, inventory and dashboard data
- Do not embed server secrets or privileged API keys in the APK
- Keep API compatibility documented and versioned

## Safety and migration
- This branch is not production and must not be deployed over the live store.
- Do not run migrations against the existing Supabase database.
- Do not copy production secrets into this repository.
- Use a separate development database and test orders.
- Switch the live domain only after storefront, checkout, admin, Android API and backups are verified.

## Delivery sequence
1. Inspect current storefront, manager app and Supabase schema.
2. Scaffold Laravel and establish environment configuration.
3. Implement database migrations/models and secure admin authentication.
4. Build storefront, COD checkout and order persistence.
5. Build admin modules and reporting.
6. Add authenticated Android API and migrate the existing app integration.
7. Test on a separate free-tier-capable PHP host; document sleep, storage and uptime limits.
8. Plan a reversible production cutover only after user approval.

## Current status

Admin dashboard route: `/admin` (requires `FABZORA_ADMIN_EMAIL` and `FABZORA_ADMIN_PASSWORD` set privately in the Laravel host environment). Product and homepage banner images support public image URLs or direct image uploads (max 5 MB) to the Laravel public disk. The hosting environment must provide persistent public storage and the Laravel storage symlink. The branch is not deployed and the live store remains untouched.

- [x] Created isolated `laravel-rebuild` branch from `main`.
- [ ] Review existing schemas and app API needs.
- [x] Scaffold Laravel application.
- [x] Implement core database models and migrations.
- [x] Build storefront, product detail, guest COD checkout and order persistence.
- [x] Add private admin login, product/category management, order status management, stock adjustments and homepage banner setting.
- [x] Add automated feature tests for storefront checkout and admin workflows (GitHub Actions green).
- [ ] Review and implement secure Android Manager API authentication and endpoints.
- [x] Make the existing Android Manager app's admin URL configurable at build time while preserving its current Pages URL by default; WebView now allows only the configured HTTPS host.\n- [ ] Update the existing Android Manager app to consume the Laravel admin/API after the new host is deployed.
- [x] Add product and homepage banner image uploads with validation and public storage; storefront displays uploaded banner paths.\n- [ ] Finish remaining storefront settings UI and add robust persistent storage for the selected host.
- [ ] Test on a separate free-tier-capable PHP host; document sleep, storage and uptime limits.
- [ ] Plan a reversible production cutover only after storefront, checkout, admin, Android API and backups are verified.
