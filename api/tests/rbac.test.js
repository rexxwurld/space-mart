const test = require('node:test'), assert = require('node:assert/strict');
const { hasRole, authorize, guards } = require('../src/middleware/rbac');
const run = (guard, role) => { let out; guard(role ? { user: { role } } : {}, {}, (e) => { out = e; }); return out; };
const ROLES = ['buyer', 'vendor', 'admin_moderator', 'admin_operations', 'super_admin'];
const MATRIX = { // guard -> roles that pass
  moderation: ['admin_moderator', 'super_admin'], operations: ['admin_operations', 'super_admin'], anyAdmin: ['admin_moderator', 'admin_operations', 'super_admin'],
  superOnly: ['super_admin'], vendor: ['vendor', 'super_admin'],
};
for (const [name, allowed] of Object.entries(MATRIX)) test(`guard "${name}" admits exactly: ${allowed.join(', ')}`, () => {
  for (const role of ROLES) { const err = run(guards[name], role); if (allowed.includes(role)) assert.equal(err, undefined, role); else assert.equal(err.status, 403, role); }
});
test('no user means no access', () => assert.equal(run(authorize('buyer')).status, 403));
test('unknown role is denied', () => assert.equal(run(authorize('vendor'), 'hacker').status, 403));
test('super_admin passes any guard, even with no roles listed', () => { assert.ok(hasRole({ role: 'super_admin' }, [])); assert.ok(!hasRole({ role: 'admin_moderator' }, [])); });
test('moderator cannot do operations work and vice versa', () => { assert.equal(run(guards.operations, 'admin_moderator').status, 403); assert.equal(run(guards.moderation, 'admin_operations').status, 403); });
