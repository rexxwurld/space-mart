import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useTitle } from '../hooks';
import ProductCard from '../components/ProductCard';
export default function Catalog() {
  const { slug, shop } = useParams(), [sp, setSp] = useSearchParams();
  const [data, setData] = useState(null), [err, setErr] = useState('');
  const f = { q: sp.get('q') || '', sort: sp.get('sort') || '', minRating: sp.get('minRating') || '', min: sp.get('min') || '', max: sp.get('max') || '', page: sp.get('page') || '1' };
  const key = JSON.stringify([f, slug, shop]);
  useTitle(f.q ? `Search: ${f.q}` : slug ? slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()) : shop ? '' : 'All products');
  useEffect(() => {
    setData(null); setErr('');
    const kobo = (v) => (v ? String(Math.round(Number(v) * 100)) : ''); // the UI works in naira, the API in kobo
    api('/catalog/products', { query: { q: f.q, sort: f.sort, minRating: f.minRating, min: kobo(f.min), max: kobo(f.max), page: f.page, limit: 20, category: slug, shop } }).then(setData).catch((e) => setErr(e.message));
  }, [key]); // eslint-disable-line
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); n.delete('page'); setSp(n); };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <select className="input" value={f.sort} onChange={(e) => set('sort', e.target.value)}>
          <option value="">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating">Top rated</option>
        </select>
        <select className="input" value={f.minRating} onChange={(e) => set('minRating', e.target.value)}>
          <option value="">Any rating</option><option value="4">4★ & up</option><option value="3">3★ & up</option>
        </select>
        <input className="input" inputMode="numeric" placeholder="Min ₦" defaultValue={f.min} onBlur={(e) => set('min', e.target.value)} />
        <input className="input" inputMode="numeric" placeholder="Max ₦" defaultValue={f.max} onBlur={(e) => set('max', e.target.value)} />
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {!data && !err && <p className="text-sm text-gray-500">Loading…</p>}
      {data && (data.items.length === 0 ? <p className="py-10 text-center text-sm text-gray-500">No products match.</p> : <>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{data.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        <div className="flex items-center justify-between pt-2 text-sm">
          <button className="btn-ghost" disabled={data.page <= 1} onClick={() => { const n = new URLSearchParams(sp); n.set('page', data.page - 1); setSp(n); }}>Previous</button>
          <span>Page {data.page} of {data.pages}</span>
          <button className="btn-ghost" disabled={data.page >= data.pages} onClick={() => { const n = new URLSearchParams(sp); n.set('page', data.page + 1); setSp(n); }}>Next</button>
        </div>
      </>)}
    </div>
  );
}
