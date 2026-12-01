You are a senior full-stack engineer. Build "Space Mart", a multi-vendor marketplace for Nigeria (Jumia-style), as a mobile-first web app with a Node.js/Express/MongoDB backend. Work in phases, finish and test each phase before starting the next, and ask me before making any big assumption.

## What Space Mart is
A community-led marketplace where approved vendors get their own shop space and sell to buyers, while the platform handles trust: vendor vetting, payment collection, delivery coordination, and vendor payouts after delivery is confirmed. Launch traffic comes from WhatsApp communities, so most users are on phones with slow, expensive data. Categories: Jewelry, Gadgets & Technology, Cosmetics & Beauty, Fashion, Food, Daily Essentials. First audience: students, expanding to the wider community.

Three parts:
1. Vendor portal: apply for a shop, then manage it
2. Buyer storefront: browse, cart, checkout, track
3. Platform admin: approve vendors, moderate, run orders, settle payouts

## Tech stack
- Backend: Node.js, Express, MongoDB (Mongoose), JWT auth with refresh tokens, bcrypt, Zod/Joi validation, helmet, rate limiting, CORS, centralized error handling, structured logging.
- Frontend: React (Vite), Tailwind, mobile-first, installable PWA, small bundles, lazy-loaded images, usable on slow 3G.
- Payments: Paystack (initialize, verify, signed webhook). Money stored in kobo as integers, currency NGN. Platform collects the full payment, then pays vendors out later (escrow-style flow).
- Images: Cloudinary (or similar) with automatic compression and resizing.
- Notifications: email plus WhatsApp click-to-chat links/templates behind an interface, so the WhatsApp Business API can replace them later.
- Config via environment variables, .env.example, seed scripts.

## Roles and permissions (RBAC)
buyer, vendor, admin_moderator, admin_operations, super_admin.
- vendor: only their own shop, products, orders and payouts
- admin_moderator: vendor applications, product moderation, reports/disputes
- admin_operations: orders, delivery/logistics, payouts
- super_admin: everything, plus users, roles, commission settings, audit log

## Data models
- User: name, phone (+234 normalized, unique), email, passwordHash, role, status
- VendorApplication: applicant user, business name, category(ies), description, location, contact, ID/business document uploads, social/WhatsApp links, status (pending/approved/rejected/needs_info), reviewer, review notes
- Shop: vendor ref, name, slug, logo, banner, description, categories, location, status (active/suspended), rating summary, policies (returns, delivery times)
- Product: shop ref, title, slug, description, category, price (kobo), compare-at price (optional), images[], variants (size/color/etc. with own stock and price), stock, status (draft/pending_review/active/rejected/out_of_stock), SKU
- Cart: user ref, items (product, variant, qty); server-recalculates prices every time
- Order: buyer ref, order number, delivery address, status, payment ref, totals (items, delivery fee, discount, total)
- SubOrder: one per vendor within an order (a cart can contain items from several shops). Items, vendor ref, status, commission amount, vendor earnings, tracking notes. Each shop only sees and fulfils its own SubOrder.
- Payment: Paystack reference, amount, status, raw webhook event (idempotent)
- Payout: vendor ref, sub-orders included, gross, commission, net, status (pending/processing/paid), paid-at, reference
- Review: buyer, product, shop, rating, comment, verified-purchase flag
- Category: name, slug, parent, commission rate override
- Address, Wishlist, Notification, Coupon (later), Dispute/Report, AuditLog

## Sub-order status flow (enforce as a state machine; reject invalid transitions; log every change)
pending_payment -> paid -> vendor_confirmed -> ready_for_pickup -> picked_up -> out_for_delivery -> delivered -> completed
Exceptions: vendor_declined, cancelled, failed_delivery, return_requested, returned, refunded, disputed.
The payout becomes eligible only after the buyer confirms receipt or after an auto-confirm window (e.g. 3 days after delivery) with no dispute.

## Phase 1: Foundation + Vendor + Admin
- Auth (signup/login by phone or email, password reset), RBAC middleware
- Vendor application flow: apply -> admin reviews -> approve/reject/request-more-info -> approved vendor gets a Shop and vendor dashboard
- Vendor dashboard: shop profile, add/edit products with image upload and variants, stock management, view and confirm incoming sub-orders, mark ready for pickup, earnings summary
- Admin dashboard: vendor applications queue, shop and product moderation, user management, category management, commission settings (global + per category), audit log, basic stats (GMV, orders, active vendors, pending applications)

## Phase 2: Buyer storefront + checkout
- Home (categories, featured shops, new arrivals), category pages, search with filters (price, category, shop, rating) and sorting, product page with variants and reviews, shop pages
- Cart, guest browsing, login at checkout, saved addresses, delivery fee calculation by location/zone (configurable by admin)
- Paystack checkout, order confirmation, order tracking per sub-order, "confirm receipt" button, return/dispute request, reviews only after delivery, wishlist
- Notifications on key events (order paid, shipped, delivered, payout sent)

## Phase 3: Operations and growth
- Delivery/logistics assignment screen for admin_operations (assign rider, pickup and drop-off details, status updates)
- Payout runs: batch eligible sub-orders per vendor, export for bank transfer or integrate Paystack Transfers, payout history
- Dispute handling, refund flow through Paystack, vendor ratings and performance flags, vendor subscription or shop-fee option (later), coupons/promotions, campus/community tags, reports and CSV exports, SEO basics (slugs, meta tags, sitemap)

## Business rules and edge cases
- Platform revenue: commission per sale (configurable globally and per category). Show vendors a clear breakdown of gross, commission and net.
- Never trust client-sent prices or totals. Recompute everything server-side from the database.
- Paystack webhooks must be signature-verified and idempotent. Always verify a transaction with Paystack before marking an order paid.
- A multi-vendor cart creates one Order with one SubOrder per vendor. If one vendor declines or can't supply, only their SubOrder is refunded or reassigned.
- Stock is reserved at checkout and released if payment fails or times out.
- Do not expose vendor phone/WhatsApp or buyer phone to each other. Communication goes through the platform (order messages) or admin.
- Only approved shops and active products appear publicly. New products and edits to sensitive fields (price, images) can optionally require moderation.
- Nigerian phone normalization, NGN formatting, and Lagos/PH/Calabar-style address fields (state, LGA/area, landmark).
- Pagination on all lists; indexes on slug, status, shop, category, createdAt; text index for search.
- Security: input validation, sanitization, upload type/size limits, rate limiting on auth and checkout, hashed refresh tokens, audit logging for admin actions.

## Deliverables
1. Folder structure for backend and frontend, with a README for running locally.
2. Mongoose models and the order/sub-order state machine.
3. REST API with documentation (OpenAPI or a markdown route list).
4. Seed data: one user per role, a few approved shops with products across the six categories, sample orders.
5. Tests for: state machine, commission/payout math, RBAC, cart recalculation, payment webhook idempotency.
6. A short deployment note (Render + MongoDB Atlas + Cloudinary).

Start by proposing the folder structure and the Mongoose schemas for my review, then implement Phase 1.
