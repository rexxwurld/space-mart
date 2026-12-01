import { useEffect, useState } from 'react';
import { api } from '../../api';
import { naira, statusLabel } from '../../format';
const FILTERS = [['', 'All'], ['paid', 'New'], ['vendor_confirmed', 'To pack'], ['ready_for_pickup', 'Ready'], ['delivered', 'Delivered'], ['completed', 'Completed']];
export default function Orders() {
  const [status, setStatus] = useState(''), [data, setData] = useState(null), [page, setPage] = useState(1), [err, setErr] = useState(''), [decline, setDecline] = useState(null), [reason, setReason] = useState('');
  const load = () => api('/vendor/suborders', { query: { status, page, limit: 15 } }).then(setData).catch((e) => setErr(e.message));
  useEffect(() => { setData(null); load(); }, [status, page]); // eslint-disable-line
  const move = async (id, to, note) => { setErr(''); try { await api(`/vendor/suborders/${id}/status`, { method: 'PATCH', body: { status: to, ...(note && { note }) } }); setDecline(null); setReason(''); load(); } catch (e) { setErr(e.message); } };
  return (
    <div className="space-y-3">
      <div className="flex gap-1 overflow-x-auto text-sm">{FILTERS.map(([v, l]) => <button key={v} onClick={() => { setStatus(v); setPage(1); }} className={`shrink-0 rounded-full border px-3 py-1 ${status === v ? 'border-brand bg-brand-light text-brand' : ''}`}>{l}</button>)}</div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {!data ? <p className="text-sm text-gray-500">Loading…</p> : data.items.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No orders here.</p> : data.items.map((s) => (
        <div key={s._id} className="rounded-xl border p-3 text-sm">
          <div className="flex justify-between"><span className="font-semibold">{s.order?.orderNumber}</span><span className="rounded-full bg-brand-light px-2 py-0.5 text-xs text-brand">{statusLabel(s.status)}</span></div>
          <ul className="my-2">{s.items.map((i, n) => <li key={n}>{i.qty} × {i.title}{i.variantLabel && ` (${i.variantLabel})`}</li>)}</ul>
          <p className="text-xs text-gray-500">Sales {naira(s.subtotal)} · commission {naira(s.commissionAmount)} · you earn <span className="font-semibold text-gray-800">{naira(s.vendorEarnings)}</span></p>
          {s.status === 'paid' && (decline === s._id ? (
            <div className="mt-2 space-y-2"><input className="input" placeholder="Why are you declining? (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
              <div className="flex gap-2"><button className="btn flex-1" disabled={!reason.trim()} onClick={() => move(s._id, 'vendor_declined', reason.trim())}>Decline order</button><button className="btn-ghost flex-1" onClick={() => setDecline(null)}>Back</button></div></div>
          ) : <div className="mt-2 flex gap-2"><button className="btn flex-1" onClick={() => move(s._id, 'vendor_confirmed')}>Confirm</button><button className="btn-ghost flex-1" onClick={() => setDecline(s._id)}>Decline</button></div>)}
          {s.status === 'vendor_confirmed' && <button className="btn mt-2 w-full" onClick={() => move(s._id, 'ready_for_pickup')}>Mark ready for pickup</button>}
          {s.status === 'ready_for_pickup' && <p className="mt-2 text-xs text-gray-500">Keep it packed. Space Mart will collect it for delivery.</p>}
        </div>))}
      {data && data.pages > 1 && <div className="flex items-center justify-between text-sm"><button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page} / {data.pages}</span><button className="btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
    </div>
  );
}
