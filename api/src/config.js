require('dotenv').config();
const num = (v, d) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? d : Number(v));
module.exports = {
  env: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: num(process.env.PORT, 5000),
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpires: process.env.JWT_EXPIRES || '15m',
  refreshDays: num(process.env.REFRESH_EXPIRES_DAYS, 30),
  defaultCommission: num(process.env.DEFAULT_COMMISSION_RATE, 0.1),
  corsOrigin: (process.env.CORS_ORIGIN || '*').split(',').map((s) => s.trim()),
  paystackSecret: process.env.PAYSTACK_SECRET_KEY,
  deliveryFee: num(process.env.DELIVERY_FEE_KOBO, 150000), // fallback flat fee per vendor parcel, kobo
  autoConfirmDays: num(process.env.AUTO_CONFIRM_DAYS, 3),
  paymentTimeoutMin: num(process.env.PAYMENT_TIMEOUT_MIN, 30),
  enableJobs: process.env.ENABLE_JOBS !== 'false',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  cloudinary: { cloudName: process.env.CLOUDINARY_CLOUD_NAME, apiKey: process.env.CLOUDINARY_API_KEY, apiSecret: process.env.CLOUDINARY_API_SECRET },
};
