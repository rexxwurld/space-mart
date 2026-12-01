const jwt = require('jsonwebtoken');
const cfg = require('../config'); const User = require('../models/User');
const { httpError } = require('../utils/errors'); const { authorize, guards, hasRole } = require('./rbac');
const load = async (req) => {
  const t = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!t) return null;
  const { sub } = jwt.verify(t, cfg.jwtSecret);
  const user = await User.findById(sub);
  if (!user || user.status !== 'active') throw httpError(401, 'Account unavailable');
  return user;
};
exports.authenticate = async (req, _res, next) => {
  try { req.user = await load(req); if (!req.user) throw httpError(401, 'Login required'); next(); }
  catch (e) { next(e.status ? e : httpError(401, 'Invalid or expired token')); }
};
exports.optionalAuth = async (req, _res, next) => { try { req.user = await load(req); } catch { req.user = null; } next(); };
exports.authorize = authorize; exports.guards = guards; exports.hasRole = hasRole;
