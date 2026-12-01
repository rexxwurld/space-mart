// Pure role checks (no DB/JWT) so they can be unit tested. super_admin passes every check.
const hasRole = (user, roles) => !!user && (user.role === 'super_admin' || roles.includes(user.role));
const authorize = (...roles) => (req, _res, next) =>
  hasRole(req.user, roles) ? next() : next(Object.assign(new Error('Not allowed'), { status: 403 }));
const guards = {
  moderation: authorize('admin_moderator'),
  operations: authorize('admin_operations'),
  anyAdmin: authorize('admin_moderator', 'admin_operations'),
  superOnly: authorize(),
  vendor: authorize('vendor'),
};
module.exports = { hasRole, authorize, guards };
