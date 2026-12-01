# Space Mart

- `api/` Node/Express/MongoDB backend (see api/README.md, api/docs/ROUTES.md, api/DEPLOY.md)
- `web/` React (Vite) + Tailwind storefront PWA (see web/README.md)

Local run: start the API (`cd api && npm install && cp .env.example .env && npm run seed && npm run dev`), then the web app (`cd web && npm install && npm run dev`). The web dev server proxies /api to localhost:5000.

## Known gaps
- **Link previews on WhatsApp/social:** crawlers do not run the web app's JavaScript, so shared product and shop links show a generic preview. Fix later by prerendering or serving Open Graph tags from the API for /product/:slug and /shop/:slug.
- **Paystack Transfers and refunds:** payouts are paid by manual bank transfer, and approved dispute refunds are flagged `pending_manual`.
- **Vendor ID documents:** stored as private Cloudinary assets; admins open them from the Cloudinary console until signed links are added.
- **Tests:** the API's 80 unit tests pass (`cd api && npm test`, no database needed). There are no route/DB integration tests and no frontend tests yet.
