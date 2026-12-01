const test = require('node:test'), assert = require('node:assert/strict');
const { OPENABLE, resolutionPath } = require('../src/services/disputes'); const { canTransition, roleCan } = require('../src/utils/orderStatus');
test('buyer can open a return or a dispute from delivered, and the state machine allows it', () => {
  for (const to of Object.values(OPENABLE)) { assert.ok(canTransition('delivered', to), to); assert.ok(roleCan('buyer', to), to); }
  assert.deepEqual(OPENABLE, { return: 'return_requested', dispute: 'disputed' });
});
test('refund path: dispute -> refunded; return -> returned -> refunded', () => {
  assert.deepEqual(resolutionPath('disputed', 'refund'), ['refunded']);
  assert.deepEqual(resolutionPath('return_requested', 'refund'), ['returned', 'refunded']);
});
test('reject path completes the sub-order, which makes it payout-eligible', () => {
  assert.deepEqual(resolutionPath('disputed', 'reject'), ['completed']); assert.deepEqual(resolutionPath('return_requested', 'reject'), ['completed']);
});
test('every step of every path is a valid state-machine transition', () => {
  for (const from of ['disputed', 'return_requested']) for (const outcome of ['refund', 'reject']) {
    let at = from; for (const to of resolutionPath(from, outcome)) { assert.ok(canTransition(at, to), `${at} -> ${to}`); at = to; }
  }
});
test('cannot resolve a sub-order that is not in dispute or return', () => {
  for (const s of ['delivered', 'completed', 'refunded', 'paid', 'cancelled']) for (const o of ['refund', 'reject']) assert.throws(() => resolutionPath(s, o), (e) => e.status === 409, `${s}/${o}`);
});
test('unknown outcome is rejected', () => assert.throws(() => resolutionPath('disputed', 'other'), (e) => e.status === 409));
