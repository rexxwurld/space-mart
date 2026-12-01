// Pure: which sub-order statuses a moderator's decision walks through. Every step is checked against the state machine by the caller.
// 'refund' on a return first marks it returned (goods back), then refunded. Money movement is Phase 3 (Paystack refunds).
const { canTransition } = require('../utils/orderStatus');
const PATHS = {
  disputed: { refund: ['refunded'], reject: ['completed'] },
  return_requested: { refund: ['returned', 'refunded'], reject: ['completed'] },
};
const OPENABLE = { return: 'return_requested', dispute: 'disputed' }; // buyer request type -> sub-order status (from `delivered`)
function resolutionPath(status, outcome) {
  const path = PATHS[status] && PATHS[status][outcome];
  if (!path) { const e = new Error(`Cannot resolve a sub-order that is ${status}`); e.status = 409; throw e; }
  let at = status; for (const to of path) { if (!canTransition(at, to)) { const e = new Error(`Invalid status change: ${at} -> ${to}`); e.status = 409; throw e; } at = to; }
  return path;
}
module.exports = { OPENABLE, resolutionPath };
