const cfg = require('../config'); const { httpError } = require('../utils/errors');
const ps = async (path, opts = {}) => {
  if (!cfg.paystackSecret) throw httpError(503, 'Payments not configured');
  const r = await fetch('https://api.paystack.co' + path, { ...opts, headers: { Authorization: `Bearer ${cfg.paystackSecret}`, 'Content-Type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.status) throw httpError(502, j.message || 'Paystack error');
  return j.data;
};
exports.initialize = (body) => ps('/transaction/initialize', { method: 'POST', body: JSON.stringify(body) });
exports.verify = (ref) => ps('/transaction/verify/' + encodeURIComponent(ref));
