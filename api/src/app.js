const express = require('express'), helmet = require('helmet'), cors = require('cors'), morgan = require('morgan'), rateLimit = require('express-rate-limit');
const cfg = require('./config'); const app = express();
const limit = (windowMs, max) => rateLimit({ windowMs, limit: max, standardHeaders: true, legacyHeaders: false });
app.set('trust proxy', 1); // behind Render's proxy, so rate limits see the real client IP
app.use(helmet(), cors({ origin: cfg.corsOrigin.includes('*') ? true : cfg.corsOrigin }), morgan(cfg.isProd ? 'combined' : 'tiny'));
app.use('/api/webhooks', express.raw({ type: '*/*', limit: '1mb' }), require('./routes/webhooks')); // must precede express.json
app.use(express.json({ limit: '1mb' }), require('./middleware/sanitize'));
app.use('/api', limit(60 * 1000, 300));
app.use(require('./routes/seo'));
app.get('/api/health', (_q, r) => r.json({ ok: true }));
app.use('/api/auth', limit(15 * 60 * 1000, 30), require('./routes/auth'));
app.use('/api/catalog', require('./routes/catalog'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/coupons', limit(60 * 1000, 20), require('./routes/coupons'));
app.use('/api/orders/checkout', limit(60 * 1000, 10));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/addresses', require('./routes/addresses'));
app.use('/api/wishlist', require('./routes/wishlist'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/uploads', limit(60 * 1000, 30), require('./routes/uploads'));
app.use('/api/vendor', require('./routes/vendor'));
app.use('/api/ops', require('./routes/ops'));
app.use('/api/admin', require('./routes/admin'));
app.use((_q, r) => r.status(404).json({ error: 'Not found' }));
app.use(require('./middleware/error'));
module.exports = app;
