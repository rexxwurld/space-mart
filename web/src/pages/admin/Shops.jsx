import { useState } from 'react';
import { api } from '../../api';
import { useList } from '../../hooks';
import Pager, { Chips, Status } from '../../components/Pager';
export default function Shops() {
  const [status, setStatus] = useState(''), list = useList('/admin/shops', { status }), [err, setErr] = useState('');
  const set = async (s, to) => { if (to === 'suspended' && !window.confirm(`Suspend ${s.name}? Its products leave the storefront.`)) return; try { await api(`/admin/shops/${s._id}/status`, { method: 'PATCH', body: { status: to } }); list.reload(); } catch (e) { setErr(e.message); } };
  return (
    <div className="space-y-3">
      <Chips value={status} onChange={setStatus} options={[['', 'All'], ['active', 'Active'], ['suspended', 'Suspended']]} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <Status list={list} empty="No shops." />
      {list.data?.items.map((s) => (
        <div key={s._id} className="flex items-center justify-between gap-2 rounded-xl border p-3 text-sm">
          <div><p className="font-semibold">{s.name} {s.status === 'suspended' && <span className="text-xs font-normal text-red-600">Suspended</span>}</p><p className="text-xs text-gray-500">{s.vendor?.name} · {s.vendor?.phone}{s.rating?.count > 0 && ` · ★ ${s.rating.avg.toFixed(1)} (${s.rating.count})`}</p></div>
          {s.status === 'active' ? <button className="btn-ghost shrink-0 !px-3 !py-1.5" onClick={() => set(s, 'suspended')}>Suspend</button> : <button className="btn shrink-0 !px-3 !py-1.5" onClick={() => set(s, 'active')}>Reactivate</button>}
        </div>))}
      <Pager list={list} />
    </div>
  );
}
