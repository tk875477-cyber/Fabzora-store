# Meta Pixel Admin Panel — Development Draft

This is an isolated, development-branch-only UI addition to `admin.html`.

## What is included
- Meta Pixel Setup section visible only after the existing Supabase admin login succeeds.
- Pixel ID field and optional full Meta Pixel code paste field.
- Attempts to extract the Pixel ID from standard `fbq('init', 'PIXEL_ID')` or noscript URL code.
- Validates the numeric Pixel ID and checks that it matches the pasted code.
- Saves a draft in this browser's localStorage only.

## Important limitations (intentional safety boundary)
- This draft does **not** activate Meta Pixel or inject scripts into the storefront.
- The draft is local to the current browser/device; it is not synced to Supabase.
- It does not change storefront HTML/JS, checkout, product/cart flows, Supabase schema/data, or Cloudflare production settings.
- Do not paste a Conversions API Access Token into this panel. CAPI tokens must remain Cloudflare server-side secrets.
- A real one-click activation requires a separately reviewed server-side settings store/secret workflow and a minimal storefront integration. Those steps are intentionally not included until the owner explicitly authorizes storefront/backend changes.

## Test checklist
1. Sign in to the development Admin Panel with an authorized admin account.
2. Paste a standard Meta Pixel snippet; confirm Pixel ID auto-detects.
3. Change the ID to a different numeric value and confirm mismatch validation.
4. Save Draft and reload the same browser; confirm the draft is restored.
5. Clear Draft and reload; confirm fields are empty.
6. Confirm status always says `Not active — draft only`.

No production deployment, production database write, or live storefront modification is part of this change.
