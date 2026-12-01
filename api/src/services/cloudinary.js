// Signed direct uploads: the browser uploads straight to Cloudinary (saves our bandwidth); the API only signs and later validates URLs.
const crypto = require('crypto'); const cfg = require('../config'); const { httpError } = require('../utils/errors');
const PURPOSES = { product: { formats: 'jpg,jpeg,png,webp', maxBytes: 3e6 }, shop: { formats: 'jpg,jpeg,png,webp', maxBytes: 3e6 }, document: { formats: 'jpg,jpeg,png,webp,pdf', maxBytes: 5e6, authenticated: true } };
function signUpload(purpose, userId, ts = Math.floor(Date.now() / 1000)) {
  const { cloudName, apiKey, apiSecret } = cfg.cloudinary, p = PURPOSES[purpose];
  if (!p) throw httpError(400, 'Unknown upload purpose');
  if (!apiSecret || !cloudName) throw httpError(503, 'Uploads not configured');
  const params = { allowed_formats: p.formats, folder: `spacemart/${purpose}/${userId}`, timestamp: ts, ...(p.authenticated ? { type: 'authenticated' } : {}) };
  const signature = crypto.createHash('sha1').update(Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&') + apiSecret).digest('hex');
  return { uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, apiKey, params, signature, maxBytes: p.maxBytes };
}
// Stored URLs must be on our Cloudinary account (open in dev when Cloudinary is not configured).
const isOurUrl = (u) => !cfg.cloudinary.cloudName || String(u).startsWith(`https://res.cloudinary.com/${cfg.cloudinary.cloudName}/`);
module.exports = { signUpload, isOurUrl, PURPOSES };
