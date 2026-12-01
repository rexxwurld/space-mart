// rows: [{ _id: status, subtotal, commission, earnings, count }] from an aggregation over a shop's sub-orders.
const AVAILABLE = ['completed'];
const PENDING = ['paid', 'vendor_confirmed', 'ready_for_pickup', 'picked_up', 'out_for_delivery', 'delivered', 'return_requested', 'disputed', 'failed_delivery'];
function bucketEarnings(rows) {
  const z = () => ({ gross: 0, commission: 0, net: 0, count: 0 }), out = { available: z(), pending: z() };
  for (const r of rows) {
    const b = AVAILABLE.includes(r._id) ? out.available : PENDING.includes(r._id) ? out.pending : null; // cancelled/refunded/declined excluded
    if (b) { b.gross += r.subtotal; b.commission += r.commission; b.net += r.earnings; b.count += r.count; }
  }
  return out;
}
module.exports = { bucketEarnings };
