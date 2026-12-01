// MongoDB adapter for paymentProcessor.
const Payment = require('../models/Payment'); const { Order, SubOrder } = require('../models/Order');
module.exports = {
  async recordEvent(reference, eventId, raw) {
    await Payment.updateOne({ reference, processedEventIds: { $ne: eventId } }, { $push: { processedEventIds: eventId, rawEvents: raw } });
  },
  // Atomic flip: only one caller (webhook, verify, expiry check) can win.
  markOrderPaid: (reference, amount) => Order.findOneAndUpdate(
    { paymentRef: reference, paid: false, status: 'pending_payment', total: amount }, { paid: true, status: 'paid', paidAt: new Date() }, { new: true }),
  findOrder: (reference) => Order.findOne({ paymentRef: reference }),
  markSubOrdersPaid: (order) => SubOrder.updateMany({ order: order._id, status: 'pending_payment' },
    { $set: { status: 'paid' }, $push: { history: { status: 'paid', at: new Date() } } }),
  setPaymentStatus: (reference, status) => Payment.updateOne({ reference }, { status }),
};
