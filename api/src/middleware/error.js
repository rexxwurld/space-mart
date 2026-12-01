const { ZodError } = require('zod'); const log = require('../utils/logger');
module.exports = (err, req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ error: 'Validation failed', details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
  if (err.code === 11000) return res.status(409).json({ error: 'Already exists', fields: Object.keys(err.keyPattern || {}) });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid id' });
  if (!err.status || err.status >= 500) log.error('request failed', { path: req.originalUrl, err: err.message, stack: err.stack });
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Server error' });
};
