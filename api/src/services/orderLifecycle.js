const { Order, SubOrder } = require('../models/Order'); const Payment = require('../models/Payment'); const Shop = require('../models/Shop');
const stock = require('./stock'); const { notify } = require('./notify');
// Cancels an order that was never paid and returns its reserved stock. Safe to call twice.
async function cancelUnpaidOrder(orderId, reason = 'Payment not completed') {
  const order = await Order.findOneAndUpdate({ _id: orderId, paid: false, status: 'pending_payment' }, { status: 'cancelled' }, { new: true });
  if (!order) return false;
  for (const so of await SubOrder.find({ order: order._id, status: 'pending_payment' })) {
    const done = await SubOrder.findOneAndUpdate({ _id: so._id, status: 'pending_payment' }, { $set: { status: 'cancelled' }, $push: { history: { status: 'cancelled', note: reason } } });
    if (done) await stock.release(so.items);
  }
  await Payment.updateOne({ order: order._id, status: 'initiated' }, { status: 'failed' });
  await require('./coupons').release(order._id); // the buyer gets the code back
  return true;
}
async function onOrderPaid(order) {
  await notify(order.buyer, 'order_paid', { orderNumber: order.orderNumber });
  for (const so of await SubOrder.find({ order: order._id }).populate('shop', 'vendor'))
    if (so.shop) await notify(so.shop.vendor, 'new_order', { orderNumber: order.orderNumber });
}
module.exports = { cancelUnpaidOrder, onOrderPaid };
