# FabZora Feature Development Plan

Status: planning and development only. Production storefront, production Admin Panel, and production Supabase database must remain unchanged until the owner explicitly approves release.

## Existing architecture
- Storefront: static HTML/CSS/JavaScript hosted on Cloudflare Pages.
- Backend: Supabase project (PostgreSQL, Auth, Storage, RLS).
- Existing repository: tk875477-cyber/Fabzora-store.
- Production branch: main.
- Development branch: fabzora/features-development.
- Existing storefront and admin pages must be preserved; changes are additive and isolated.

## Owner decisions
- Some management features require a separate Business Dashboard; keep the existing Admin Panel.
- Order confirmation OTP is deferred.
- Facebook Pixel and Meta Conversions API are in the first implementation stage.
- No production deployment or production database mutation without explicit approval.

## Implementation phases
1. Foundation and safety: verify preview deployment isolation, document existing routes and schema, establish repeatable tests, and maintain a rollback point.
2. Marketing measurement: Pixel browser events and server-side Meta Conversions API through a Cloudflare Worker/Pages Function; secrets only in server-side secrets; event_id deduplication; consent/privacy review; test events before activation. Do not enable live purchase events until verified.
3. Separate Business Dashboard: sales reporting, profit reporting (requires product cost data), customer insights, repeat-customer reporting, marketing diagnostics, abandoned-cart analytics. Keep admin authorization and RLS least-privilege.
4. Storefront growth: guest checkout (preserve COD), share/reorder/WhatsApp, recently added, product Q&A, offers, bundles, cart recovery, menu/category pages, filters/search, collections, announcement bar, back-to-top.
5. Operations: export, activity audit, duplicate/bulk product tools, customer database, support tickets, fake-order controls, policy pages, maintenance mode.
6. QA and release: test checkout, product/color/size/cart/order flows, permissions, mobile layouts, analytics event deduplication, accessibility and rollback. Request owner approval before any production release.

## Important implementation constraints
- Do not modify the production branch or production Supabase schema/data during development.
- Avoid creating a Supabase development branch until the owner has seen any potential compute cost and explicitly agrees if a charge is requested.
- Existing schema already contains products, orders, order_items, coupons, settings, profiles, and supporting storefront/courier settings. Inspect current schema and RLS before proposing migrations.
- Profit reporting cannot be accurate until a per-product cost price and order-level adjustments/expenses model is agreed.
- Abandoned-cart reminders require a lawful, reliable customer contact method and a messaging provider; OTP remains deferred.
- Meta Pixel/CAPI require the owner's Meta Pixel/Dataset ID, access token, domain verification/permissions as applicable, and a consent/privacy decision. Never commit secrets to Git.
- WhatsApp order links can be client-side; automated WhatsApp messaging requires an approved WhatsApp Business provider/API.
- All external services, paid usage, and secrets must be disclosed before activation.

## Current status
- Development branch created from main.
- Repository and Supabase public schema inspected read-only.
- No production website, production Admin Panel, or production Supabase data/schema has been changed.
