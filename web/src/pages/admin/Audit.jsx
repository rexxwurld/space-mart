import { useState } from 'react';
import { useList, fmtDate } from '../../hooks';
import Pager, { Status } from '../../components/Pager';
export default function Audit() {
  const [q, setQ] = useState(''), [action, setAction] = useState(''), list = useList('/admin/audit', { action });
  return (
    <div className="space-y-3">
      <form onSubmit={(e) => { e.preventDefault(); setAction(q.trim()); }} className="flex gap-2"><input className="input" placeholder="Exact action, e.g. payout.paid or product.reject" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn">Filter</button></form>
      <Status list={list} empty="No entries." />
      {list.data?.items.map((a) => (
        <div key={a._id} className="rounded-xl border p-2 text-xs">
          <div className="flex justify-between gap-2"><span className="font-mono font-semibold">{a.action}</span><span className="text-gray-500">{fmtDate(a.createdAt)}</span></div>
          <p className="text-gray-600">{a.actor?.name || 'System'}{a.actor?.role && ` (${a.actor.role.replace(/_/g, ' ')})`} · {a.entity} {a.entityId?.slice(0, 24)}</p>
          {a.meta && Object.keys(a.meta).length > 0 && <p className="break-all text-gray-500">{JSON.stringify(a.meta)}</p>}
        </div>))}
      <Pager list={list} />
    </div>
  );
}
