# Fabzora Meta Pixel + Conversions API (development only)

This integration is intentionally **not connected to storefront pages yet**. Existing HTML, storefront JavaScript, Admin Panel, checkout, and Supabase schema are untouched.

## Required Cloudflare Pages variables

Set these only in the **development/preview environment** first:

- `META_CAPI_ENABLED` = `true` (leave unset/false until verified)
- `META_PIXEL_ID` = Meta Pixel/Dataset ID
- `META_ACCESS_TOKEN` = Meta Conversions API token (**Secret**, never commit it)
- `META_API_VERSION` = a currently supported Graph API version
- `META_ALLOWED_ORIGIN` = exact preview origin while testing; production default is `https://fabzora.shop`

Never put the access token in browser JavaScript, GitHub, or chat.

## Browser Pixel

`marketing/meta-pixel.js` is a standalone opt-in module. It does nothing unless both `window.FABZORA_META_PIXEL_ID` is set and `window.FABZORA_MARKETING_CONSENT === true` before the script loads. It then sends PageView and exposes `window.FabzoraMeta.track(...)` for consented events.

Do not enable it until the shop has an explicit, working consent choice and the real Pixel ID is supplied.

## Server-side CAPI

`functions/api/meta-capi.js` creates `POST /api/meta-capi`. It is disabled unless `META_CAPI_ENABLED=true`, checks the exact Origin and event URL, allow-lists event names, requires a stable event_id for browser/server deduplication, and hashes email/phone/external_id on the server. The token is read only from Cloudflare environment secrets.

## Release safety

- No existing application file is modified by this scaffold.
- No Supabase migration or production data change is required.
- Do not merge this branch or enable production variables until preview tests, consent UX, Pixel ID, and Meta Test Events have all been checked.
- For Purchase, emit the server event only after the order insert succeeds; use the same event_id as the browser event to deduplicate. Never fire Purchase on a failed order.
