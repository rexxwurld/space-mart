# Build status against docs/PROMPT.md

Decisions confirmed with the owner: build on the existing scaffold; flat delivery fee per zone set by admin; price/image edits on live products need re-approval; auto-confirm 3 days after delivery.

## Deliverables
| # | Deliverable | Status |
|---|---|---|
| 1 | Folder structure + README | Backend done (README.md). Frontend structure proposed in docs/PROPOSAL.md, not built |
| 2 | Mongoose models + state machine | Done for Phase 1, checkout, Phase 2 extras (Review, Dispute, Wishlist, Address), Payout, Rider and Coupon |
| 3 | REST API docs | Done: docs/ROUTES.md |
| 4 | Seed data | Done: one user per role, 3 shops across the six categories, 3 sample orders |
| 5 | Tests | Done (see npm test): state machine, commission/payout math, RBAC, cart pricing, webhook idempotency, review rules, dispute resolution paths. No route/DB integration tests yet |
| 6 | Deployment note | Done: DEPLOY.md |

## Phase 1 (Foundation + Vendor + Admin)
Done on the API: auth with refresh tokens and password reset, RBAC, vendor application flow, vendor shop/products/variants/stock/sub-orders/earnings, signed image uploads, admin queues, categories, users and roles, commission settings, audit log, stats.
Not done: the vendor and admin dashboards (frontend).

## Phase 2 (Buyer storefront + checkout)
Done on the API: catalog with search/filters/sorting, cart, checkout by delivery zone, Paystack initialize/verify/webhook, stock reservation and release, order tracking, confirm receipt, notifications on paid/status changes.
Also done on the API: rating filter/sort and reviews (verified purchase, only after delivery), saved addresses (usable at checkout), wishlist, return/dispute request with a moderator resolve flow.
Not done: guest cart (plan: keep it in the browser and merge into the server cart on login), all storefront UI.

## Phase 3 (Operations and growth)
Started: operations routes to move sub-orders through delivery, auto-confirm job.
Also done: payout runs (eligible preview, batch per vendor, bank-transfer CSV, mark processing/paid with reference, cancel), vendor payout history and bank account, vendor earnings split into available / in payout / paid out.
Also done: rider records and assignment with a WhatsApp dispatch link (ops only), sales CSV report, sitemap.xml and robots.txt.
Also done: vendor performance flags (decline rate, dispute/return rate, low rating) for admins and the vendor.
Also done: coupons (percent or fixed, optional shop/category scope, minimum order, expiry, total and per-buyer limits, platform-funded).
Not done: Paystack Transfers (payouts are paid by manual bank transfer and marked paid), Paystack refunds (disputes already flag the refund as pending_manual), meta tags on the storefront (frontend).
