// Pure helpers for rider assignment and the WhatsApp dispatch message (click-to-chat link; swap for the Business API later).
const ASSIGNABLE = ['ready_for_pickup', 'picked_up', 'out_for_delivery', 'failed_delivery']; // a rider is only needed once the parcel is ready to leave the shop
const canAssign = (status) => ASSIGNABLE.includes(status);
const naira = (k) => '₦' + (k / 100).toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
function dispatchMessage({ rider, orderNumber, shop, address, pickupNote, dropoffNote }) {
  const a = address || {}, drop = [a.street, a.area, a.lga, a.state].filter(Boolean).join(', ');
  return [`Hello ${String(rider.name).split(' ')[0]}, delivery for order ${orderNumber}.`,
    `PICKUP: ${shop.name}${shop.location ? ', ' + shop.location : ''}${pickupNote ? ` (${pickupNote})` : ''}`,
    `DROP-OFF: ${drop}${a.landmark ? `, near ${a.landmark}` : ''}${dropoffNote ? ` (${dropoffNote})` : ''}`,
    a.phone ? `Customer phone: ${a.phone}` : null, 'Reply when picked up and when delivered.'].filter(Boolean).join('\n');
}
module.exports = { ASSIGNABLE, canAssign, dispatchMessage, naira };
