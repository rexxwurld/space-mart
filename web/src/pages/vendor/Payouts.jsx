import { useEffect, useState } from 'react';
import { api } from '../../api';
import { naira, statusLabel } from '../../format';
export default function Payouts() {
  const [page, setPage] = useState(1), [data, setData] = useState(null), [err, setErr] = useState('');
  useEffect(() => { setData(null); api('/vendor/payouts', { query: { page, limit: 15 } }).then(setData).catch((e) => setErr(e.message)); }, [page]);
  if (err) return <p className="text-sm text-red-600">{err}</p>;
  if (!data) return <p className="text-sm text-gray-500">Loading…</p>;
  if (!data.items.length) return <p className="py-8 text-center text-sm text-gray-500">No payouts yet. Confirmed orders are batched into payout runs by Space Mart.</p>;
  return (
    <div className="space-y-2">{data.items.map((p) => (
      <div key={p._id} className="rounded-xl border p-3 text-sm">
        <div className="flex justify-between"><span className="text-lg font-bold">{naira(p.net)}</span><span className={`text-xs ${p.status === 'paid' ? 'text-green-700' : p.status === 'cancelled' ? 'text-gray-500' : 'text-amber-600'}`}>{statusLabel(p.status)}</span></div>
        <p className="text-xs text-gray-500">{p.subOrders?.length || 0} orders · sales {naira(p.gross)} − commission {naira(p.commission)}</p>
        <p className="text-xs text-gray-500">{p.status === 'paid' ? `Paid ${p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-NG') : ''}${p.reference ? ` · Ref ${p.reference}` : ''}` : `Created ${new Date(p.createdAt).toLocaleDateString('en-NG')}`}</p>
      </div>))}
      {data.pages > 1 && <div className="flex items-center justify-between text-sm"><button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page} / {data.pages}</span><button className="btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
    </div>
  );
}
