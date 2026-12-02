# Route list (all under /api; money in kobo; lists are paginated with ?page&limit and return {items,total,page,pages})

Roles: **P** public, **U** any logged-in user, **B** buyer, **V** vendor, **M** admin_moderator, **O** admin_operations, **S** super_admin (S passes every role check).

## Auth
| Method | Path | Who | Notes |
|---|---|---|---|
| POST | /auth/register | P | name, phone, email?, password -> {token, refreshToken, user} |
| POST | /auth/login | P | identifier (phone or email), password |
| POST | /auth/refresh | P | refreshToken -> new pair (old one is revoked) |
| POST | /auth/logout | P | refreshToken |
| GET | /auth/me | U | |
| POST | /auth/forgot-password | P | identifier; always 200; code sent by email/WhatsApp link (`devToken` returned outside production) |
| POST | /auth/reset-password | P | token, password; logs out all sessions |
| POST | /auth/change-password | U | currentPassword, newPassword (min 8); logs out all other sessions, returns a new {token, refreshToken, user} |

## Uploads and applications
| POST | /uploads/sign | U (vendors/applicants) | purpose: product / shop / document -> Cloudinary signed params |
| POST | /applications | B | business details, categories, documents[] |
| GET | /applications/mine | U | |
| PUT | /applications/:id | owner | only while status = needs_info; resubmits as pending |

## Vendor (V, own shop only)
| GET/PUT | /vendor/shop | | profile, logo, banner, policies |
| POST/GET | /vendor/products | | create (goes to review) / list ?status |
| PUT | /vendor/products/:id | | sensitive edits on live products go back to review |
| PATCH | /vendor/products/:id/stock | | stock only, never re-moderated |
| GET | /vendor/suborders, /vendor/suborders/:id | | no buyer contact details |
| PATCH | /vendor/suborders/:id/status | | vendor_confirmed, vendor_declined (note required), ready_for_pickup |
| GET | /vendor/earnings | | {available, pending} each with gross, commission, net; plus inPayout {net,count} (queued or sent) and paidOutNet. `available` excludes sub-orders already in a payout |
| GET | /vendor/performance | | the vendor's own numbers and flags |
| GET | /vendor/payouts | | own payout history |
| PUT | /vendor/payout-account | | bankName, accountName, accountNumber (10 digits); response masks the number |

## Admin
| GET | /admin/applications, /admin/applications/:id | M | ?status |
| POST | /admin/applications/:id/decision | M | approve / reject / needs_info (+notes) |
| GET | /admin/shops, PATCH /admin/shops/:id/status | M | active / suspended |
| GET | /admin/products | M | default ?status=pending_review |
| POST | /admin/products/:id/decision | M | approve / reject (+reason) |
| GET | /admin/categories | M, O | |
| POST | /admin/categories | M | name, parent (no commission here) |
| PUT | /admin/categories/:id | S | commissionRate override (null = default) |
| GET | /admin/settings | M, O | global commission + delivery zones |
| PUT | /admin/settings/commission | S | rate 0..1 |
| POST/PUT/DELETE | /admin/delivery-zones[/:id] | O | name, states[], areas[], feeKobo |
| GET | /admin/users | S | ?q&role&status |
| PATCH | /admin/users/:id | S | role / status (not your own; vendor role changes go through applications) |
| GET | /admin/audit | S | ?action&actor |
| GET | /admin/disputes, /admin/disputes/:id | M | ?status (default open) |
| POST | /admin/disputes/:id/resolve | M | outcome: refund / reject, note. refund -> refunded; reject -> completed. Refund money is flagged `pending_manual` until Phase 3 |
| GET | /admin/vendor-performance | M, O | last 90 days per shop: orders, declineRate, problemRate (disputes/returns), rating, flags (high_decline_rate >20%, high_dispute_rate >15%, low_rating <3.5 with 5+ reviews; needs 10+ orders). ?flagged=true. Nothing is suspended automatically |
| GET/POST | /admin/coupons | O | create: code, type percent/fixed, value (percent 1-100, fixed kobo), maxDiscount? (percent only), minOrder?, shop?, category?, startsAt?, expiresAt?, usageLimit?, perBuyerLimit? (default 1) |
| PATCH | /admin/coupons/:id | O | active, expiresAt, usageLimit, perBuyerLimit only; the discount itself is fixed once created |
| GET | /admin/coupons/:id/redemptions | O | |
| GET | /admin/stats | M, O | pending applications/products, active vendors, paid orders, GMV, sub-orders by status |

## Operations (O)
| GET | /ops/orders, /ops/suborders, /ops/suborders/:id | | includes delivery address for logistics |
| PATCH | /ops/suborders/:id/status | | picked_up, out_for_delivery, delivered, failed_delivery, cancelled (state machine enforced) |
| POST | /ops/suborders/:id/notes | | tracking note |
| GET/POST | /ops/riders | | list (?all=true includes inactive) / create: name, phone, area?, notes? |
| PUT/DELETE | /ops/riders/:id | | DELETE deactivates (history keeps the rider) |
| POST | /ops/suborders/:id/assign | | riderId, pickupNote?, dropoffNote?; only from ready_for_pickup onwards |
| GET | /ops/suborders/:id/dispatch-link | | WhatsApp click-to-chat link + text for the assigned rider (includes the customer's phone, for the rider only) |
| GET | /ops/reports/suborders.csv | | ?from=YYYY-MM-DD&to=YYYY-MM-DD (default last 30 days, max 1 year): items, delivery fee, commission, vendor earnings per sub-order |
| GET | /ops/payouts/eligible | | preview of the next run: payouts + skipped shops (no_payout_account / below_minimum) |
| POST | /ops/payouts/run | | one pending payout per shop from completed, unclaimed sub-orders (claimed atomically, never paid twice) |
| GET | /ops/payouts, /ops/payouts/:id | | ?status |
| GET | /ops/payouts/export.csv | | bank-transfer sheet, default status=pending |
| PATCH | /ops/payouts/:id | | status processing / paid (reference required) / cancelled (sub-orders become eligible again) |

## Storefront and checkout
| GET | /catalog/categories, /catalog/products, /catalog/products/:slug, /catalog/shops/:slug | P | products: q, category, shop, min, max, minRating (1-5), sort=price_asc/price_desc/rating/newest |
| GET | /catalog/products/:slug/reviews | P | {rating:{avg,count}, items, total, page, pages}; reviewer names masked ("Ada O.") |
| GET/DELETE | /cart | B | prices recomputed from DB |
| PUT | /cart/items | B | productId, variantId?, qty (0 removes) |
| POST | /orders/checkout | B | address {street, area, lga?, state, landmark?, phone} **or** addressId (a saved address); optional couponCode -> {orderNumber, total, discount, authorizationUrl} |
| POST | /coupons/validate | B | code, state?, area? -> {code, discount, itemsTotal, deliveryFee, total}; checks the code against the current cart, uses nothing up |
| GET | /orders/verify/:ref | B | confirms with Paystack |
| GET | /orders, /orders/:ref | B | |
| POST | /orders/suborders/:id/confirm-receipt | B | delivered -> completed (payout-eligible) |
| POST | /orders/suborders/:id/dispute | B | type: return/dispute, reason (10-500 chars); only on a delivered sub-order; freezes auto-confirm |
| GET/POST | /addresses | B | saved addresses (max 10, first one becomes default) |
| PUT/DELETE | /addresses/:id | B | |
| POST | /addresses/:id/default | B | |
| GET | /wishlist | B | only products that are still public |
| PUT/DELETE | /wishlist/:productId | B | add / remove |
| POST | /reviews | B | subOrderId, productId, rating 1-5, comment?; only after delivered/completed; one per product per purchase |
| GET | /reviews/mine | B | |
| PUT/DELETE | /reviews/:id | B | own review; ratings on product and shop are recomputed |
| POST | /webhooks/paystack | Paystack | signature-verified, idempotent |

## SEO (public, outside /api)
| GET | /sitemap.xml | P | active shops, categories, active products (paths /product/:slug, /shop/:slug, /category/:slug on FRONTEND_URL; edit PATHS in routes/seo.js if the storefront differs) |
| GET | /robots.txt | P | disallows /api/, links the sitemap |

## Coupon rules
Discount applies to items only, never delivery. It is platform-funded: commission and vendor earnings stay on the full item price. Scoped coupons (shop / category incl. sub-categories) discount only matching items. The buyer always pays at least N100 so the Paystack charge stays valid. The discount is shared across sub-orders in proportion to item subtotals (`SubOrder.discount`), and a dispute refund is subtotal + delivery fee - that share. An unpaid order that expires or is cancelled gives its code back.
