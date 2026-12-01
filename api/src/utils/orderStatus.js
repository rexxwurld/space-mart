// Sub-order state machine. Every status change must go through applyTransition / assertTransition.
const T = {
  pending_payment: ['paid', 'cancelled'],
  paid: ['vendor_confirmed', 'vendor_declined', 'cancelled', 'refunded', 'disputed'],
  vendor_confirmed: ['ready_for_pickup', 'cancelled', 'refunded', 'disputed'],
  ready_for_pickup: ['picked_up', 'failed_delivery', 'cancelled'],
  picked_up: ['out_for_delivery', 'failed_delivery'],
  out_for_delivery: ['delivered', 'failed_delivery'],
  delivered: ['completed', 'return_requested', 'disputed'],
  return_requested: ['returned', 'completed', 'disputed'],
  returned: ['refunded'],
  disputed: ['completed', 'refunded'],
  failed_delivery: ['out_for_delivery', 'refunded', 'cancelled'],
  vendor_declined: ['refunded'],
  completed: [], cancelled: [], refunded: [],
};
const VENDOR_ALLOWED = ['vendor_confirmed', 'vendor_declined', 'ready_for_pickup'];
const OPS_ALLOWED = ['picked_up', 'out_for_delivery', 'delivered', 'failed_delivery', 'cancelled'];
const BUYER_ALLOWED = ['completed', 'return_requested', 'disputed'];
const RELEASES_STOCK = ['cancelled', 'vendor_declined'];
const ROLE_ALLOWED = { vendor: VENDOR_ALLOWED, admin_operations: OPS_ALLOWED, buyer: BUYER_ALLOWED };
const canTransition = (from, to) => (T[from] || []).includes(to);
const roleCan = (role, to) => role === 'super_admin' || (ROLE_ALLOWED[role] || []).includes(to);
function assertTransition(from, to) {
  if (!canTransition(from, to)) { const e = new Error(`Invalid status change: ${from} -> ${to}`); e.status = 409; throw e; }
}
// Builds the atomic update for a transition: $set fields + the history entry to push.
function transitionPatch(from, to, { by = null, note, now = new Date(), autoConfirmDays = 3 } = {}) {
  assertTransition(from, to);
  const set = { status: to };
  if (to === 'delivered') { set.deliveredAt = now; set.autoConfirmAt = new Date(now.getTime() + autoConfirmDays * 86400000); }
  if (to === 'disputed' || to === 'return_requested') set.autoConfirmAt = null; // dispute freezes auto-confirm
  return { set, entry: { status: to, by, note, at: now } };
}
// In-memory variant (plain object or mongoose doc): status, history entry, delivery/auto-confirm timestamps.
function applyTransition(so, to, opts) {
  const { set, entry } = transitionPatch(so.status, to, opts);
  Object.assign(so, set); so.history.push(entry); return so;
}
module.exports = { STATUSES: Object.keys(T), TRANSITIONS: T, VENDOR_ALLOWED, OPS_ALLOWED, BUYER_ALLOWED, RELEASES_STOCK, canTransition, roleCan, assertTransition, transitionPatch, applyTransition };
