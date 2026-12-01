// Blocks NoSQL operator injection ({"$ne": ...}, "a.b" keys) in body, query and params.
const bad = (o, d = 0) => d > 8 || (o && typeof o === 'object' && Object.keys(o).some((k) => k.startsWith('$') || k.includes('.') || bad(o[k], d + 1)));
module.exports = (req, res, next) =>
  bad(req.body) || bad(req.query) || bad(req.params) ? res.status(400).json({ error: 'Invalid input' }) : next();
