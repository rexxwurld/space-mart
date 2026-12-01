import { useEffect, useState } from 'react';
import { api, download } from '../../api';
import { useAuth } from '../../auth';
import { isRole } from '../../hooks';
import { naira, statusLabel } from '../../format';
const FLAG = { high_decline_rate: 'High decline rate', high_dispute_rate: 'High dispute rate', low_rating: 'Low rating' };
export default function Overview() {
  const { user } = useAuth();
  const [s, setS] = useState(null), [perf, setPerf] = useState([]), [err, setErr] = useState(''), [range, setRange] = useState({ from: '', to: '' });
  const load = () => { api('/admin/stats').then(setS).catch((e) => setErr(e.message)); api('/admin/vendor-performance', { query: { flagged: 'true' } }).then((r) => setPerf(r.items)).catch(() => {}); };
  useEffect(load, []);
  const suspend = async (id) => { if (!window.confirm('Suspend this shop? Its products leave the storefront.')) return; try { await api(`/admin/shops/${id}/status`, { method: 'PATCH', body: { status: 'suspended' } }); load(); } catch (e) { setErr(e.message); } };
  const report = () => download('/ops/reports/suborders.csv', 'suborders.csv', range).catch((e) => setErr(e.message));
  if (!s) return <p className="text-sm text-gray-500">{err || 'Loading…'}</p>;
  const Card = ({ l, v }) => <div className="rounded-xl border p-3"><p className="text-xs text-gray-500">{l}</p><p className="text-xl font-bold">{v}</p></div>;
  return (
    <div className="space-y-4">
      {err && <p className="text-sm text-red-600">{err}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card l="GMV (paid orders)" v={naira(s.gmvKobo)} /><Card l="Paid orders" v={s.paidOrders} /><Card l="Active vendors" v={s.activeVendors} /><Card l="Applications waiting" v={s.pendingApplications} /><Card l="Products awaiting review" v={s.pendingProducts} />
      </div>
      <div className="rounded-xl border p-3 text-sm"><p className="mb-2 font-semibold">Sub-orders by status</p>
        <div className="flex flex-wrap gap-2">{Object.entries(s.subOrdersByStatus).map(([k, n]) => <span key={k} className="rounded-full bg-gray-100 px-2 py-1 text-xs">{statusLabel(k)}: {n}</span>)}</div></div>
      <div className="rounded-xl border p-3 text-sm"><p className="mb-2 font-semibold">Vendors needing attention (last 90 days)</p>
        {perf.length === 0 ? <p className="text-gray-500">No vendor is flagged.</p> : perf.map((p) => (
          <div key={p.shop.id} className="flex items-center justify-between gap-2 border-t py-2">
            <div><p className="font-medium">{p.shop.name} {p.shop.status === 'suspended' && <span className="text-xs text-red-600">(suspended)</span>}</p><p className="text-xs text-gray-500">{p.orders} orders · declined {(p.declineRate * 100).toFixed(0)}% · problems {(p.problemRate * 100).toFixed(0)}% · {p.flags.map((f) => FLAG[f] || f).join(', ')}</p></div>
            {isRole(user, 'admin_moderator') && p.shop.status === 'active' && <button className="btn-ghost shrink-0 !px-3 !py-1.5" onClick={() => suspend(p.shop.id)}>Suspend</button>}
          </div>))}
        <p className="mt-2 text-xs text-gray-500">Nothing is suspended automatically. These are prompts to review.</p></div>
      {isRole(user, 'admin_operations') && <div className="rounded-xl border p-3 text-sm"><p className="mb-2 font-semibold">Sales report (CSV)</p>
        <div className="flex flex-wrap items-center gap-2"><input type="date" className="input !w-auto" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /><span>to</span><input type="date" className="input !w-auto" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /><button className="btn" onClick={report}>Download</button></div>
        <p className="mt-1 text-xs text-gray-500">Leave the dates empty for the last 30 days (maximum range is one year).</p></div>}
    </div>
  );
}
