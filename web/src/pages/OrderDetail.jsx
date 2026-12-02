import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import { useCart } from '../cart';
import { naira, statusLabel } from '../format';
import ReviewForm from '../components/ReviewForm';
import DisputeForm from '../components/DisputeForm';
import TrackingTimeline from '../components/TrackingTimeline';
export default function OrderDetail() {
  const { ref } = useParams(), { reload } = useCart();
  const [d, setD] = useState(null), [err, setErr] = useState(''), [note, setNote] = useState(''), [open, setOpen] = useState(null); // open: "review:<sub>:<product>" or "dispute:<sub>"
  const load = () => api(`/orders/${ref}`).then(setD).catch((e) => setErr(e.message));
  useEffect(() => { // Paystack sends the buyer back here: confirm with the server (which asks Paystack) before showing the result
    (async () => { try { const o = await api(`/orders/${ref}`); if (!o.order.paid) { await api(`/orders/verify/${ref}`).catch(() => {}); } } catch {} load(); reload(); })();
  }, [ref]); // eslint-disable-line
  const confirm = async (id) => { try { await api(`/orders/suborders/${id}/confirm-receipt`, { method: 'POST' }); setNote('Thanks. Receipt confirmed.'); load(); } catch (e) { setNote(e.message); } };
  const done = (msg) => { setOpen(null); if (msg) setNote(msg); load(); };
  if (err) return <p className="py-10 text-center text-red-600">{err}</p>;
  if (!d) return <p className="text-sm text-gray-500">Loading…</p>;
  const { order, subOrders } = d;
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-gray-50 p-3 text-sm"><p className="font-semibold">Order {order.orderNumber}</p>
        <p className={order.paid ? 'text-green-700' : 'text-amber-600'}>{order.paid ? 'Payment received' : 'Awaiting payment. Unpaid orders expire automatically.'}</p>
        <p>Total {naira(order.total)}{order.discount > 0 && ` (includes ${naira(order.discount)} discount)`}</p></div>
      {note && <p className="text-sm text-gray-700">{note}</p>}
      {subOrders.map((s) => {
        const sid = s._id || s.id, canReview = s.status === 'delivered' || s.status === 'completed';
        return (
          <div key={sid} className="rounded-xl border p-3 text-sm">
            <div className="flex justify-between"><span className="font-semibold">{s.shop?.name}</span><span className="rounded-full bg-brand-light px-2 py-0.5 text-xs text-brand">{statusLabel(s.status)}</span></div>
            <ul className="my-2 space-y-2">{s.items.map((i, n) => {
              const key = `review:${sid}:${i.product}`;
              return (
                <li key={n}>
                  <div className="flex justify-between gap-2"><span>{i.qty} × {i.title}{i.variantLabel && ` (${i.variantLabel})`}</span><span className="shrink-0">{naira(i.unitPrice * i.qty)}</span></div>
                  {canReview && open !== key && <button className="text-xs text-brand" onClick={() => setOpen(key)}>Write a review</button>}
                  {open === key && <ReviewForm subOrderId={sid} productId={String(i.product)} onDone={done} />}
                </li>);
            })}</ul>
            <TrackingTimeline sub={s} />
            {s.status === 'delivered' && open !== `dispute:${sid}` && (
              <div className="space-y-2"><button className="btn w-full" onClick={() => confirm(sid)}>I received this order</button>
                <button className="w-full text-xs text-gray-600 underline" onClick={() => setOpen(`dispute:${sid}`)}>Return or report a problem</button></div>)}
            {open === `dispute:${sid}` && <DisputeForm subOrderId={sid} onDone={done} />}
            {['return_requested', 'disputed'].includes(s.status) && <p className="text-xs text-gray-600">Your request is being reviewed.</p>}
          </div>);
      })}
      <Link to="/orders" className="block text-center text-sm text-brand underline">All orders</Link>
    </div>
  );
}
