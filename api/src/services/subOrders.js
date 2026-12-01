// The only place sub-order status changes are persisted: atomic, state-machine checked, logged, stock-aware, notifies the buyer.
const { SubOrder, Order } = require('../models/Order'); const cfg = require('../config'); const stock = require('./stock'); const { notify } = require('./notify');
const { transitionPatch, RELEASES_STOCK } = require('../utils/orderStatus'); const { httpError } = require('../utils/errors');
async function transition(so, to, { by = null, note } = {}) {
  const { set, entry } = transitionPatch(so.status, to, { by, note, autoConfirmDays: cfg.autoConfirmDays }); // throws 409 if invalid
  const updated = await SubOrder.findOneAndUpdate({ _id: so._id, status: so.status }, { $set: set, $push: { history: entry } }, { new: true });
  if (!updated) throw httpError(409, 'Status changed meanwhile, please refresh');
  if (RELEASES_STOCK.includes(to)) await stock.release(updated.items);
  const order = await Order.findById(updated.order).select('buyer orderNumber');
  if (order) notify(order.buyer, 'suborder_status', { orderNumber: order.orderNumber, status: to });
  return updated;
}
module.exports = { transition };
