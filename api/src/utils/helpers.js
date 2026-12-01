exports.wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
exports.slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
exports.rand = (n = 4) => Math.random().toString(36).slice(2, 2 + n);
// Normalizes Nigerian numbers to 234XXXXXXXXXX, or returns null if invalid.
exports.normalizePhone = (raw) => {
  const d = String(raw || '').replace(/\D/g, '');
  if (/^0\d{10}$/.test(d)) return '234' + d.slice(1);
  if (/^234\d{10}$/.test(d)) return d;
  if (/^\d{10}$/.test(d)) return '234' + d;
  return null;
};
exports.str = (v) => (typeof v === 'string' ? v : undefined); // query params can be objects; only accept strings
exports.paginate = (req, max = 50) => {
  const page = Math.max(1, parseInt(req.query.page) || 1), limit = Math.min(max, Math.max(1, parseInt(req.query.limit) || 20));
  return { page, limit, skip: (page - 1) * limit };
};
exports.pageResult = (items, total, { page, limit }) => ({ items, total, page, pages: Math.ceil(total / limit) });
exports.audit = (actor, action, entity, entityId, meta = {}, ip) =>
  require('../models/AuditLog').create({ actor, action, entity, entityId: String(entityId), meta, ip }).catch((e) => require('./logger').error('audit failed', { err: e.message }));
