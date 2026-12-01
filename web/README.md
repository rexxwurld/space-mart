# Space Mart web (storefront, step 1)

React (Vite) + Tailwind, mobile-first PWA. Talks to `space-mart-api` under `/api`.

```bash
npm install
npm run dev      # http://localhost:5173, proxies /api to http://localhost:5000
npm run build    # production build in dist/
```
For a deployed API set `VITE_API_URL=https://<api-host>/api` before `npm run build`. Set the API's `FRONTEND_URL` and `CORS_ORIGIN` to this site's URL (Paystack returns buyers to `/orders/:ref`).

## Done
Home, category/shop/search listing with filters and paging, product page (variants, reviews), guest cart merged into the server cart on login, login/register with automatic token refresh, checkout (saved or new address, coupon preview, Paystack redirect), order list and order detail with payment verification and confirm-receipt, saved addresses (add/edit/default/delete), wishlist (heart on product page plus a Saved page), review form per delivered item, return/dispute request, vendor application (with private ID upload and resubmit after "needs info"), vendor portal (overview with earnings and performance flags, orders with confirm/decline/ready, products with photos and variants and stock-only updates, shop profile and payout account, payout history), password reset by code, shop pages (banner, logo, policies), per-page titles and meta descriptions, installable PWA shell.

## Admin console (`/admin`, role-aware tabs)
- Moderator: vendor applications (approve / need more info / reject), product review, shops (suspend / reactivate), returns and disputes, categories.
- Operations: orders and delivery (status moves, riders, WhatsApp dispatch link, tracking notes), riders, payout runs (preview, create, mark processing / paid with reference, cancel, CSV export), coupons, delivery zones, sales report CSV.
- Super admin: everything above plus global and per-category commission, users and roles, audit log.
- Everyone: overview with stats and vendors flagged for attention.

## Not built
Link previews for WhatsApp/social (Open Graph tags) need server-rendered or prerendered HTML: crawlers do not run this app's JavaScript. See the note in the project README.
Paystack Transfers and Paystack refunds (the API does not have them yet), signed links to open vendor ID documents, route/DB integration tests on the API.
