# Space Mart API (Phase 1 + backend for Phase 2 checkout)

Node 20+, Express, MongoDB (Mongoose), Zod, JWT + rotating refresh tokens, Paystack, Cloudinary (signed direct uploads).

The original brief is in [docs/PROMPT.md](docs/PROMPT.md), the agreed structure in [docs/PROPOSAL.md](docs/PROPOSAL.md), and what is built vs. still to do in [docs/STATUS.md](docs/STATUS.md).

## Run locally
```bash
npm install
cp .env.example .env        # set MONGO_URI, JWT_SECRET, PAYSTACK_SECRET_KEY (test key), Cloudinary keys
npm run seed                # categories, zones, one user per role, 3 shops with products, 3 sample orders
npm run dev                 # http://localhost:5000/api/health
npm test                    # unit tests (no database needed)
```
`npm run seed:fresh` wipes everything first (refused when NODE_ENV=production).
Seed logins use the phone number + `SEED_PASSWORD`: super_admin `08000000000`, moderator `08000000001`, operations `08000000002`, buyer `08000000003`, vendors `08000000011/12/13`.

## Layout
```
src/
  app.js server.js config.js
  middleware/   auth (JWT), rbac (pure role guards), sanitize (NoSQL-injection filter), error
  models/       User, VendorApplication, Shop, Product, Category, Cart, Order(+SubOrder), Payment, Setting, DeliveryZone, Notification, AuditLog, Address, Wishlist, Review, Dispute, Payout, Rider, Coupon, CouponRedemption
  routes/       auth, applications, uploads, vendor, admin, ops, catalog, cart, orders, addresses, wishlist, reviews, coupons, seo, webhooks
  services/     commission, pricing, delivery, moderation, earnings, performance, payouts, dispatch, ratings, disputes, reports, seo   (pure, unit tested)
                paymentProcessor (pure) + paymentStore/paystack/payments, stock, settings, orderLifecycle, subOrders, jobs, cloudinary, notify/
  utils/        orderStatus (state machine), helpers, money, errors, logger
scripts/        seed.js, jobs.js
tests/          stateMachine, commission, rbac, cart, webhook, reviews, disputes, payouts, dispatch, performance, coupon
docs/ROUTES.md  every endpoint with the roles allowed
```

## Key rules (where they live)
- **Money** is integer kobo everywhere. Prices/totals are always recomputed server-side (`services/pricing.js`); the client never sends a price.
- **Commission**: category override, else global rate (Setting `commission`, super_admin), else `DEFAULT_COMMISSION_RATE`. Vendor earnings = item subtotal - commission; delivery fees stay with the platform.
- **Sub-order state machine**: `utils/orderStatus.js`. All persisted changes go through `services/subOrders.transition` (atomic, logged, releases stock on cancel/decline, notifies the buyer).
- **Payment**: Paystack webhook is signature-verified (raw body, timing-safe) and idempotent; the order flips to paid with one atomic update, so webhook + browser verify + expiry re-check can run in any order. A payment for an already-expired order is recorded as `paid_after_cancel` and logged for manual refund.
- **Stock** is reserved atomically at checkout (per variant) and released on failure, expiry (`PAYMENT_TIMEOUT_MIN`, default 30), cancel and vendor decline.
- **Jobs** (`services/jobs.js`): expire unpaid orders and auto-confirm delivered sub-orders after `AUTO_CONFIRM_DAYS` (default 3) with no dispute. They run in-process every 5 minutes when `ENABLE_JOBS=true`; with several instances, set it to `false` and run `npm run jobs` from a cron instead.
- **Privacy**: vendors never receive buyer phone/address; buyers never see commission or vendor earnings; only operations/admins see delivery addresses.
- **Uploads**: `POST /api/uploads/sign` returns a Cloudinary signature; the browser uploads straight to Cloudinary (format list enforced in the signature, size limit enforced by the client and your Cloudinary preset). The API only accepts URLs from your own Cloudinary account. Documents (IDs) are uploaded as `authenticated` assets.

## Known limits (planned, not built)
- Coupons are platform-funded (vendor earnings unchanged). A buyer placing two checkouts at the exact same moment with one code could slip past a per-buyer limit above 1 (the total usage limit is atomic). Payouts are paid by manual bank transfer (export the CSV, then mark paid); Paystack Transfers are not integrated. Refunds approved in a dispute are only flagged `pending_manual`; Paystack refunds are Phase 3.
- ID documents are stored as Cloudinary `authenticated` assets; admins open them from the Cloudinary console until signed delivery links are added.
- Email is a console transport and WhatsApp is a click-to-chat link (`services/notify`); plug in SMTP / WhatsApp Business API behind the same interface.
- Application approval is ordered with rollback rather than a Mongo transaction, so it also works on a standalone MongoDB.
- Tests cover the pure logic. Route/DB integration tests (e.g. with mongodb-memory-server) are the next addition.
