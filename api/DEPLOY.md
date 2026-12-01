# Deployment note: Render + MongoDB Atlas + Cloudinary

1. **MongoDB Atlas**: create a free/shared cluster, a database user, and allow Render's outbound IPs (or 0.0.0.0/0 for a first test). Copy the connection string into `MONGO_URI` (include the database name, e.g. `/spacemart`).
2. **Cloudinary**: note cloud name, API key and secret. Set `CLOUDINARY_*`. In the Cloudinary settings, limit upload file size and create no public presets: uploads here are signed by the API.
3. **Render** > New Web Service from your repo: build `npm install`, start `npm start`, health check path `/api/health`. Environment: everything in `.env.example`, with `NODE_ENV=production`, a long random `JWT_SECRET`, live `PAYSTACK_SECRET_KEY`, `CORS_ORIGIN` = your frontend URL, `FRONTEND_URL` = same.
4. **Paystack dashboard**: set the webhook URL to `https://<your-service>.onrender.com/api/webhooks/paystack` (test and live modes have separate settings).
5. **First data**: run `npm run seed` once from the Render shell, then change or remove the demo accounts and set a real super_admin password. Never run `seed:fresh` in production (it refuses anyway).
6. **Jobs**: with one instance keep `ENABLE_JOBS=true`. On a free instance that sleeps, set `ENABLE_JOBS=false` and add a Render Cron Job running `npm run jobs` every 5 minutes, otherwise unpaid orders keep their reserved stock until the service wakes.
