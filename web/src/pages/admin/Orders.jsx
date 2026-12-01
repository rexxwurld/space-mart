import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useList, fmtDate } from '../../hooks';
import Pager, { Chips, Status } from '../../components/Pager';
import { naira, statusLabel } from '../../format';
// Statuses operations can set next, from each current status (mirrors the API state machine; the API still enforces it).
const NEXT = { paid: ['cancelled'], vendor_confirmed: ['cancelled'], ready_for_pickup: ['picked_up', 'failed_delivery', 'cancelled'], picked_up: ['out_for_delivery', 'failed_delivery'], out_for_delivery: ['delivered', 'failed_delivery'], failed_delivery: ['out_for_delivery', 'cancelled'] };
const LABEL = { picked_up: 'Picked up', out_for_delivery: 'Out for delivery', delivered: 'Delivered', failed_delivery: 'Failed delivery', cancelled: 'Cancel order' };
const ASSIGNABLE = ['ready_for_pickup', 'picked_up', 'out_for_delivery', 'failed_delivery'];
export default function Orders() {
  const [status, setStatus] = useState('ready_for_pickup'), list = useList('/ops/suborders', { status }), [riders, setRiders] = useState([]), [pick, setPick] = useState({}), [note, setNote] = useState({}), [err, setErr] = useState(''), [msg, setMsg] = useState('');
  useEffect(() => { api('/ops/riders').then(setRiders).catch(() => {}); }, []);
  const run = async (fn, ok) => { setErr(''); setMsg(''); try { await fn(); if (ok) setMsg(ok); list.reload(); } catch (e) { setErr(e.message); } };
  const move = (s, to) => { if (to === 'cancelled' && !window.confirm('Cancel this order? Stock is released.')) return; run(() => api(`/ops/suborders/${s._id}/status`, { method: 'PATCH', body: { status: to } })); };
  const assign = (s) => run(() => api(`/ops/suborders/${s._id}/assign`, { method: 'POST', body: { riderId: pick[s._id] } }), 'Rider assigned.');
  const addNote = (s) => run(async () => { await api(`/ops/suborders/${s._id}/notes`, { method: 'POST', body: { note: note[s._id].trim() } }); setNote({ ...note, [s._id]: '' }); });
  const dispatch = async (s) => { try { const r = await api(`/ops/suborders/${s._id}/dispatch-link`); window.open(r.link, '_blank', 'noopener'); } catch (e) { setErr(e.message); } };
  return (
    <div className="space-y-3">
      <Chips value={status} onChange={setStatus} options={[['paid', 'New'], ['vendor_confirmed', 'Vendor confirmed'], ['ready_for_pickup', 'Ready'], ['picked_up', 'Picked up'], ['out_for_delivery', 'Out'], ['failed_delivery', 'Failed'], ['delivered', 'Delivered'], ['', 'All']]} />
      {err && <p className="text-sm text-red-600">{err}</p>}{msg && <p className="text-sm text-green-700">{msg}</p>}
      <Status list={list} empty="No orders in this stage." />
      {list.data?.items.map((s) => {
        const a = s.order?.address || {}, rider = riders.find((r) => r._id === s.delivery?.rider);
        return (
          <div key={s._id} className="rounded-xl border p-3 text-sm">
            <div className="flex justify-between"><span className="font-semibold">{s.order?.orderNumber} · {s.shop?.name}</span><span className="rounded-full bg-brand-light px-2 py-0.5 text-xs text-brand">{statusLabel(s.status)}</span></div>
            <p className="text-xs text-gray-500">{fmtDate(s.createdAt)} · {s.order?.deliveryZone} · items {naira(s.subtotal)} · delivery {naira(s.deliveryFee)}</p>
            <ul className="my-1 text-xs">{s.items.map((i, n) => <li key={n}>{i.qty} × {i.title}{i.variantLabel && ` (${i.variantLabel})`}</li>)}</ul>
            <p className="text-xs"><span className="font-medium">Pickup:</span> {s.shop?.name}{s.shop?.location && `, ${s.shop.location}`}</p>
            <p className="text-xs"><span className="font-medium">Drop-off:</span> {[a.street, a.area, a.lga, a.state].filter(Boolean).join(', ')}{a.landmark && ` (near ${a.landmark})`} · {a.phone}</p>
            {rider && <p className="mt-1 text-xs text-green-700">Rider: {rider.name} · {rider.phone}</p>}
            {(NEXT[s.status] || []).length > 0 && <div className="mt-2 flex flex-wrap gap-2">{NEXT[s.status].map((to) => <button key={to} className={to === 'cancelled' ? 'btn-ghost !px-3 !py-1.5 !text-red-600' : 'btn !px-3 !py-1.5'} onClick={() => move(s, to)}>{LABEL[to]}</button>)}</div>}
            {ASSIGNABLE.includes(s.status) && <div className="mt-2 flex gap-2">
              <select className="input" value={pick[s._id] || ''} onChange={(e) => setPick({ ...pick, [s._id]: e.target.value })}><option value="">{rider ? 'Change rider…' : 'Assign a rider…'}</option>{riders.map((r) => <option key={r._id} value={r._id}>{r.name}{r.area && ` (${r.area})`}</option>)}</select>
              <button className="btn-ghost shrink-0" disabled={!pick[s._id]} onClick={() => assign(s)}>Assign</button>
              {rider && <button className="btn-ghost shrink-0" onClick={() => dispatch(s)}>WhatsApp rider</button>}</div>}
            <div className="mt-2 flex gap-2"><input className="input" placeholder="Add a tracking note" maxLength={300} value={note[s._id] || ''} onChange={(e) => setNote({ ...note, [s._id]: e.target.value })} /><button className="btn-ghost shrink-0" disabled={!(note[s._id] || '').trim()} onClick={() => addNote(s)}>Add</button></div>
            {s.trackingNotes?.slice(-3).map((n, i) => <p key={i} className="mt-1 text-xs text-gray-500">{fmtDate(n.at)}: {n.note}</p>)}
          </div>);
      })}
      <Pager list={list} />
    </div>
  );
}
