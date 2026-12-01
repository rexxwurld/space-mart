const test = require('node:test'), assert = require('node:assert/strict');
const os = require('../src/utils/orderStatus');
const HAPPY = ['pending_payment', 'paid', 'vendor_confirmed', 'ready_for_pickup', 'picked_up', 'out_for_delivery', 'delivered', 'completed'];
const throws409 = (fn) => assert.throws(fn, (e) => e.status === 409 && /Invalid status change/.test(e.message));

test('the full happy path is allowed step by step', () => {
  for (let i = 0; i < HAPPY.length - 1; i++) assert.ok(os.canTransition(HAPPY[i], HAPPY[i + 1]), `${HAPPY[i]} -> ${HAPPY[i + 1]}`);
});
test('skipping steps and going backwards are rejected with 409', () => {
  for (const [a, b] of [['pending_payment', 'completed'], ['paid', 'delivered'], ['vendor_confirmed', 'picked_up'], ['delivered', 'paid'], ['completed', 'delivered'], ['cancelled', 'paid'], ['refunded', 'completed']]) throws409(() => os.assertTransition(a, b));
});
test('terminal states have no exits', () => { for (const s of ['completed', 'cancelled', 'refunded']) assert.deepEqual(os.TRANSITIONS[s], []); });
test('every transition target is a known status', () => {
  for (const [from, tos] of Object.entries(os.TRANSITIONS)) for (const to of tos) assert.ok(os.STATUSES.includes(to), `${from} -> ${to}`);
});
test('exception paths exist', () => {
  assert.ok(os.canTransition('paid', 'vendor_declined')); assert.ok(os.canTransition('vendor_declined', 'refunded'));
  assert.ok(os.canTransition('out_for_delivery', 'failed_delivery')); assert.ok(os.canTransition('failed_delivery', 'out_for_delivery'));
  assert.ok(os.canTransition('delivered', 'return_requested')); assert.ok(os.canTransition('return_requested', 'returned')); assert.ok(os.canTransition('returned', 'refunded'));
  assert.ok(os.canTransition('delivered', 'disputed')); assert.ok(os.canTransition('disputed', 'refunded'));
});
const sub = () => ({ status: 'paid', history: [] });
test('applyTransition logs who/when/why and updates status', () => {
  const now = new Date('2026-12-01T10:00:00Z'), so = os.applyTransition(sub(), 'vendor_confirmed', { by: 'u1', note: 'ok', now });
  assert.equal(so.status, 'vendor_confirmed'); assert.deepEqual(so.history, [{ status: 'vendor_confirmed', by: 'u1', note: 'ok', at: now }]);
});
test('delivered sets autoConfirmAt N days later; a dispute freezes it', () => {
  const now = new Date('2026-12-01T10:00:00Z'), so = { status: 'out_for_delivery', history: [] };
  os.applyTransition(so, 'delivered', { now, autoConfirmDays: 3 });
  assert.equal(so.deliveredAt.getTime(), now.getTime()); assert.equal(so.autoConfirmAt.toISOString(), '2026-12-04T10:00:00.000Z');
  os.applyTransition(so, 'disputed', { now }); assert.equal(so.autoConfirmAt, null);
});
test('an invalid transition changes nothing', () => {
  const so = sub(); throws409(() => os.applyTransition(so, 'delivered')); assert.equal(so.status, 'paid'); assert.equal(so.history.length, 0);
});
test('who may set which status', () => {
  assert.ok(os.roleCan('vendor', 'vendor_confirmed')); assert.ok(os.roleCan('vendor', 'ready_for_pickup')); assert.ok(!os.roleCan('vendor', 'delivered')); assert.ok(!os.roleCan('vendor', 'completed'));
  assert.ok(os.roleCan('admin_operations', 'delivered')); assert.ok(!os.roleCan('admin_operations', 'vendor_confirmed'));
  assert.ok(os.roleCan('buyer', 'completed')); assert.ok(!os.roleCan('buyer', 'delivered'));
  assert.ok(os.roleCan('super_admin', 'refunded')); assert.ok(!os.roleCan('admin_moderator', 'delivered'));
});
test('only cancelled and vendor_declined release stock', () => assert.deepEqual([...os.RELEASES_STOCK].sort(), ['cancelled', 'vendor_declined']));
