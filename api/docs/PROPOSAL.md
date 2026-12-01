# Space Mart: structure and schema proposal (for review)

Builds on the existing `space-mart-api` scaffold. Nothing below is implemented yet.

## 1. Folder structure

```
space-mart/
  README.md                      run locally, env, seed, tests
  DEPLOY.md                      Render + MongoDB Atlas + Cloudinary
  docs/openapi.yaml              REST docs (generated from route list, kept by hand)
  api/                           (the current space-mart-api, extended)
    .env.example
    package.json
    scripts/ seed.js, jobs.js    seed data; cron-style jobs (release stale stock, auto-confirm)
    src/
      app.js  server.js  config.js
      middleware/                auth.js, rbac.js, validate.js, error.js, rateLimit.js, upload.js
      models/                    one file per model (section 2)
      modules/                   routes + controller + service per area
        auth/ applications/ vendor/ admin/ catalog/ cart/ orders/ payments/ notifications/
      services/                  commission.js, stock.js, paystack.js, cloudinary.js,
                                 notify/ (index.js, email.js, whatsappLink.js)
      utils/                     orderStatus.js (state machine), money.js, phone.js, slug.js, audit.js
    tests/                       stateMachine, commission, rbac, cart, webhook
  web/                           React (Vite) + Tailwind PWA, added after Phase 1 API is stable
    src/ pages/ components/ api/ lib/ (vendor, admin, storefront areas lazy-loaded)
```

Phase 1 touches `api/` only. `web/` starts once the API contracts are agreed.

## 2. Schemas

Money is always an integer in kobo. All models have `timestamps`.

**Existing, to be changed**

| Model | Change |
|---|---|
| User | add `refreshTokens[{hash, expiresAt}]`, `passwordReset{hash, expiresAt}`; phone stays stored as `234XXXXXXXXXX` |
| VendorApplication | add `contactPhone`, `socialLinks[]`, `documents[{url, type}]`; keep status and reviewer fields |
| Shop | add `rating{avg,count}`, `campusTag`; keep `status` active/suspended |
| Product | add `compareAtPrice`, per-variant `sku` and absolute `price`; keep `stock` only for products without variants; `stockOnly` edits no longer trigger re-moderation, only price/images/title/description do |
| Category | add `parent`; commission override stays nullable |
| Cart | items become `{product, variantId?, qty}` |
| Order | add `deliveryZone`, `discount`, `paymentExpiresAt`; address gets `lga`, `landmark` |
| SubOrder | add `variantId` per item, `trackingNotes[]`, `deliveredAt`, `autoConfirmAt`, `payout` ref |
| AuditLog | add `ip`, index on `actor`, `createdAt` |

**New in Phase 1**

- **Payment**: `order`, `reference` (unique), `amount`, `status`, `rawEvents[]`, `processedEventIds[]` (webhook idempotency)
- **Setting**: `key` (unique), `value`. Holds the global commission rate and delivery zones, editable by super_admin only
- **DeliveryZone**: `name`, `states[]`, `areas[]`, `feeKobo`, `active`
- **Notification**: `user`, `type`, `channel`, `payload`, `readAt`

**Deferred to Phase 2/3**: Address, Wishlist, Review, Payout, Dispute/Report, Coupon.

## 3. Phase 1 work list

1. Refresh tokens and password reset; stricter rate limits on auth and checkout.
2. RBAC: moderator vs operations vs super_admin split; fix category creation permissions.
3. Cloudinary upload endpoint (type and size limits, auto compression).
4. Transactional application approval (Mongo session).
5. Variants end to end (cart, checkout, stock reservation) and stock-only edits.
6. Stock release: failed Paystack initialize, payment timeout job, cancellations.
7. Payment model, signature check kept, amount-mismatch logging, webhook idempotency by event id.
8. Ops/admin sub-order routes so orders can reach `delivered`, plus the auto-confirm job.
9. Admin: user management, role changes, audit log viewer, commission settings (global in `Setting`), stats.
10. Vendor earnings summary (gross, commission, net).
11. Seed data (one user per role, approved shops with products in all six categories, sample orders).
12. Tests: state machine, commission/payout math, RBAC, cart recalculation, webhook idempotency.
13. OpenAPI docs and README.

## 4. Questions

- **Delivery fees**: one flat fee per zone, set by admin. Is that enough for launch, or do you need weight or per-vendor pricing?
- **Moderation**: should price and image edits on live products require re-approval from day one (my default), or only new products?
- **Auto-confirm window**: 3 days after delivery, as in your brief?
