import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { naira, statusLabel, img } from '../../format';
const FILTERS = [['', 'All'], ['active', 'Live'], ['pending_review', 'In review'], ['rejected', 'Rejected'], ['out_of_stock', 'Out of stock']];
const COLOR = { active: 'text-green-700', pending_review: 'text-amber-600', rejected: 'text-red-600', out_of_stock: 'text-gray-500' };
export default function Products() {
  const [status, setStatus] = useState(''), [page, setPage] = useState(1), [data, setData] = useState(null), [err, setErr] = useState(''), [edit, setEdit] = useState(null);
  const load = () => api('/vendor/products', { query: { status, page, limit: 15 } }).then(setData).catch((e) => setErr(e.message));
  useEffect(() => { setData(null); load(); }, [status, page]); // eslint-disable-line
  const saveStock = async (p) => {
    setErr('');
    try { await api(`/vendor/products/${p._id}/stock`, { method: 'PATCH', body: p.variants.length ? { variants: p.variants.map((v) => ({ id: v._id, stock: Number(edit.v[v._id] ?? v.stock) })) } : { stock: Number(edit.s) } }); setEdit(null); load(); } catch (e) { setErr(e.message); }
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><div className="flex gap-1 overflow-x-auto text-sm">{FILTERS.map(([v, l]) => <button key={v} onClick={() => { setStatus(v); setPage(1); }} className={`shrink-0 rounded-full border px-3 py-1 ${status === v ? 'border-brand bg-brand-light text-brand' : ''}`}>{l}</button>)}</div><Link to="/vendor/products/new" className="btn ml-2 shrink-0">Add</Link></div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {!data ? <p className="text-sm text-gray-500">Loading…</p> : data.items.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No products yet.</p> : data.items.map((p) => (
        <div key={p._id} className="rounded-xl border p-2 text-sm">
          <div className="flex gap-3">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded bg-gray-100">{p.images?.[0] && <img src={img(p.images[0], 128)} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
            <div className="flex-1"><p className="line-clamp-2">{p.title}</p><p className="font-semibold">{naira(p.price)}</p><p className={`text-xs ${COLOR[p.status] || ''}`}>{statusLabel(p.status)}</p>
              {p.status === 'rejected' && p.rejectionReason && <p className="text-xs text-red-600">Reason: {p.rejectionReason}</p>}</div>
            <Link to={`/vendor/products/${p._id}`} state={{ product: p }} className="self-start text-xs text-brand">Edit</Link>
          </div>
          {edit?.id === p._id ? (
            <div className="mt-2 space-y-2">
              {p.variants.length ? p.variants.map((v) => <label key={v._id} className="flex items-center justify-between gap-2"><span>{v.label}</span><input className="input !w-24" type="number" min="0" defaultValue={v.stock} onChange={(e) => setEdit({ ...edit, v: { ...edit.v, [v._id]: e.target.value } })} /></label>)
                : <label className="flex items-center justify-between gap-2"><span>Stock</span><input className="input !w-24" type="number" min="0" defaultValue={p.stock} onChange={(e) => setEdit({ ...edit, s: e.target.value })} /></label>}
              <div className="flex gap-2"><button className="btn flex-1" onClick={() => saveStock(p)}>Save stock</button><button className="btn-ghost flex-1" onClick={() => setEdit(null)}>Cancel</button></div>
            </div>
          ) : <button className="mt-2 text-xs text-brand" onClick={() => setEdit({ id: p._id, s: p.stock, v: {} })}>Stock: {p.variants.length ? p.variants.reduce((n, v) => n + v.stock, 0) : p.stock} · update</button>}
        </div>))}
      {data && data.pages > 1 && <div className="flex items-center justify-between text-sm"><button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page} / {data.pages}</span><button className="btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
    </div>
  );
}
