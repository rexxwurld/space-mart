// Notification interface: in-app record + email + WhatsApp click-to-chat link. Swap `email` / `whatsappLink` for real
// providers (SMTP, WhatsApp Business API) without touching callers.
const Notification = require('../../models/Notification'); const User = require('../../models/User'); const log = require('../../utils/logger');
const TEMPLATES = {
  application_approved: () => ['Your shop is approved', 'Congratulations! Your Space Mart shop is live. Add your first products from the vendor dashboard.'],
  application_rejected: (d) => ['Shop application update', `We could not approve your application. ${d.notes || ''}`.trim()],
  application_needs_info: (d) => ['More information needed', `Please update your application. ${d.notes || ''}`.trim()],
  product_approved: (d) => ['Product approved', `"${d.title}" is now live.`],
  product_rejected: (d) => ['Product rejected', `"${d.title}" was not approved. ${d.reason || ''}`.trim()],
  order_paid: (d) => ['Payment received', `We received your payment for order ${d.orderNumber}.`],
  new_order: (d) => ['New order', `You have a new order (${d.orderNumber}). Confirm it in your dashboard.`],
  suborder_status: (d) => ['Order update', `Your order ${d.orderNumber} is now: ${String(d.status).replace(/_/g, ' ')}.`],
  dispute_opened: (d) => ['Dispute received', `We received your ${d.type} request for order ${d.orderNumber}. Our team will review it.`],
  dispute_resolved: (d) => ['Dispute resolved', d.outcome === 'refund' ? `Your ${d.type} request for order ${d.orderNumber} was approved. Your refund will be processed.` : `Your ${d.type} request for order ${d.orderNumber} was reviewed and not approved. ${d.note || ''}`.trim()],
  new_review: (d) => ['New review', `A buyer left a ${d.rating}-star review on "${d.title}".`],
  payout_sent: (d) => ['Payout sent', `Your payout of ₦${d.amount} has been sent. Reference: ${d.reference}.`],
  password_reset: (d) => ['Reset your password', `Use this code to reset your password: ${d.token}`],
};
const whatsappLink = (phone, text) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
const email = { async send({ to, subject }) { log.info('email (console transport)', { to, subject }); } };
async function notify(userId, type, data = {}) {
  try {
    const tpl = TEMPLATES[type]; if (!tpl) return;
    const user = await User.findById(userId).select('phone email'); if (!user) return;
    const [title, body] = tpl(data);
    await Notification.create({ user: userId, type, title, body, whatsappLink: whatsappLink(user.phone, `${title}: ${body}`) });
    if (user.email) await email.send({ to: user.email, subject: title, text: body });
  } catch (e) { log.error('notify failed', { type, err: e.message }); }
}
module.exports = { notify, whatsappLink, email, TEMPLATES };
