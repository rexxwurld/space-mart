import { useState } from 'react';
import { api } from '../../api';
import { useList, fmtDate } from '../../hooks';
import Pager, { Chips, Status } from '../../components/Pager';
import { naira, statusLabel } from '../../format';
export default function Disputes() {
  const [status, setStatus] = useState('open'), list = useList('/admin/disputes', { status }), [open, setOpen] = useState(null), [detail, setDetail] = useState(null), [outcome, setOutcome] = useState('refund'), [note, setNote] = useState(''), [err, setErr] = useState('');
  const show = async (d) => { if (open === d._id) return setOpen(null); setOpen(d._id); setDetail(null); setNote(''); try { setDetail(await api(`/admin/disputes/${d._id}`)); } catch (e) { setErr(e.message); } };
  const resolve = async (id) => { setErr(''); try { await api(`/admin/disputes/${id}/resolve`, { method: 'POST', body: { outcome, note: note.trim() } }); setOpen(null); list.reload(); } catch (e) { setErr(e.message); } };
  return (
    <div className="space-y-3">
      <Chips value={status} onChange={setStatus} options={[['open', 'Open'], ['resolved', 'Resolved']]} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <Status list={list} empty="No disputes here." />
      {list.data?.items.map((d) => (
        <div key={d._id} className="rounded-xl border p-3 text-sm">
          <div className="flex justify-between gap-2"><div><p className="font-semibold">{d.type === 'return' ? 'Return request' : 'Dispute'} · {d.shop?.name}</p><p className="text-xs text-gray-500">{d.buyer?.name} · {fmtDate(d.createdAt)}</p></div><button className="shrink-0 text-xs text-brand" onClick={() => show(d)}>{open === d._id ? 'Close' : 'Open'}</button></div>
          <p className="mt-1 text-gray-700">“{d.reason}”</p>
          {d.status === 'resolved' && <p className="mt-1 rounded bg-gray-50 p-2 text-xs">Outcome: {d.outcome === 'refund' ? 'Refund approved' : 'Rejected'}. {d.resolutionNote}{d.refund && ` Refund of ${naira(d.refund.amount)} must be paid manually (${d.refund.status.replace('_', ' ')}).`}</p>}
          {open === d._id && (!detail ? <p className="mt-2 text-xs text-gray-500">Loading…</p> : (
            <div className="mt-2 space-y-2 border-t pt-2">
              <p className="text-xs text-gray-600">Order {detail.subOrder.order?.orderNumber} · {statusLabel(detail.subOrder.status)}</p>
              <ul className="text-xs">{detail.subOrder.items.map((i, n) => <li key={n}>{i.qty} × {i.title} · {naira(i.unitPrice * i.qty)}</li>)}</ul>
              <p className="text-xs">Refund if approved: <span className="font-semibold">{naira(detail.subOrder.subtotal + detail.subOrder.deliveryFee - (detail.subOrder.discount || 0))}</span> (items + delivery − coupon share)</p>
              {d.status === 'open' && <>
                <select className="input" value={outcome} onChange={(e) => setOutcome(e.target.value)}><option value="refund">Approve refund</option><option value="reject">Reject (order completes, vendor is paid)</option></select>
                <textarea className="input" rows={2} maxLength={500} placeholder="Resolution note shown to the buyer (required)" value={note} onChange={(e) => setNote(e.target.value)} />
                <button className="btn w-full" disabled={note.trim().length < 3} onClick={() => resolve(d._id)}>Resolve</button></>}
            </div>))}
        </div>))}
      <Pager list={list} />
    </div>
  );
}
