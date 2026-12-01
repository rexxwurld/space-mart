import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { api } from '../../api';
import ImageUploader from '../../components/ImageUploader';
const toKobo = (v) => Math.round(Number(v) * 100), toNaira = (k) => (k == null ? '' : String(k / 100));
const blank = { title: '', category: '', description: '', images: [], price: '', compareAtPrice: '', stock: '0', sku: '', variants: [] };
export default function ProductForm() {
  const { id } = useParams(), nav = useNavigate(), { state } = useLocation(), isNew = !id || id === 'new';
  const [cats, setCats] = useState([]), [f, setF] = useState(isNew ? blank : null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const fill = (p) => setF({ title: p.title, category: String(p.category), description: p.description || '', images: p.images || [], price: toNaira(p.price), compareAtPrice: toNaira(p.compareAtPrice), stock: String(p.stock ?? 0), sku: p.sku || '',
    variants: (p.variants || []).map((v) => ({ id: v._id, label: v.label, price: toNaira(v.price), stock: String(v.stock), sku: v.sku || '' })) });
  useEffect(() => {
    api('/catalog/categories').then(setCats);
    if (!isNew) { if (state?.product) fill(state.product); else (async () => { try { for (let pg = 1; ; pg++) { const r = await api('/vendor/products', { query: { limit: 50, page: pg } }), p = r.items.find((x) => x._id === id); if (p) return fill(p); if (pg >= r.pages) return setErr('Product not found'); } } catch (e) { setErr(e.message); } })(); }
  }, [id]); // eslint-disable-line
  if (!f) return <p className="text-sm text-gray-500">{err || 'Loading…'}</p>;
  const k = (n) => ({ value: f[n], onChange: (e) => setF({ ...f, [n]: e.target.value }) });
  const setVar = (i, patch) => setF({ ...f, variants: f.variants.map((v, n) => (n === i ? { ...v, ...patch } : v)) });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!f.category) return setErr('Choose a category.');
    if (f.images.length === 0) return setErr('Add at least one photo.');
    const body = { title: f.title.trim(), category: f.category, images: f.images, price: toKobo(f.price), stock: Math.max(0, parseInt(f.stock || 0, 10)),
      ...(f.description.trim() && { description: f.description.trim() }), ...(f.compareAtPrice && { compareAtPrice: toKobo(f.compareAtPrice) }), ...(f.sku.trim() && { sku: f.sku.trim() }),
      variants: f.variants.map((v) => ({ ...(v.id && { id: v.id }), label: v.label.trim(), stock: Math.max(0, parseInt(v.stock || 0, 10)), ...(v.price && { price: toKobo(v.price) }), ...(v.sku.trim() && { sku: v.sku.trim() }) })) };
    setBusy(true);
    try { await api(isNew ? '/vendor/products' : `/vendor/products/${id}`, { method: isNew ? 'POST' : 'PUT', body }); nav('/vendor/products'); } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-lg space-y-3">
      <h1 className="text-lg font-semibold">{isNew ? 'Add a product' : 'Edit product'}</h1>
      {!isNew && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Changing the title, photos, description, category or price sends a live product back for review. Use the stock button on the product list for stock-only changes.</p>}
      <div><p className="mb-1 text-sm font-medium">Photos (up to 8)</p><ImageUploader value={f.images} onChange={(images) => setF({ ...f, images })} /></div>
      <input className="input" required minLength={2} maxLength={120} placeholder="Product title" {...k('title')} />
      <select className="input" required {...k('category')}><option value="">Category</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.parent ? '— ' : ''}{c.name}</option>)}</select>
      <textarea className="input" rows={4} maxLength={3000} placeholder="Description" {...k('description')} />
      <div className="grid grid-cols-2 gap-2">
        <input className="input" required type="number" min="1" step="0.01" placeholder="Price (₦)" {...k('price')} />
        <input className="input" type="number" min="1" step="0.01" placeholder="Old price (₦, optional)" {...k('compareAtPrice')} />
        {f.variants.length === 0 && <input className="input" type="number" min="0" placeholder="Stock" {...k('stock')} />}
        <input className="input" maxLength={40} placeholder="SKU (optional)" {...k('sku')} />
      </div>
      <div className="space-y-2 rounded-xl border p-3">
        <div className="flex items-center justify-between"><p className="text-sm font-medium">Options (size, colour…)</p><button type="button" className="text-sm text-brand" onClick={() => setF({ ...f, variants: [...f.variants, { label: '', price: '', stock: '0', sku: '' }] })}>+ Add option</button></div>
        {f.variants.length === 0 && <p className="text-xs text-gray-500">Skip this if the product has no options. Each option has its own stock and, optionally, its own price.</p>}
        {f.variants.map((v, i) => (
          <div key={v.id || i} className="grid grid-cols-[1fr_5.5rem_4.5rem_auto] items-center gap-2">
            <input className="input" required placeholder="e.g. Size M" value={v.label} onChange={(e) => setVar(i, { label: e.target.value })} />
            <input className="input" type="number" min="1" step="0.01" placeholder="₦ price" value={v.price} onChange={(e) => setVar(i, { price: e.target.value })} />
            <input className="input" type="number" min="0" placeholder="Stock" value={v.stock} onChange={(e) => setVar(i, { stock: e.target.value })} />
            <button type="button" aria-label="Remove option" className="text-red-600" onClick={() => setF({ ...f, variants: f.variants.filter((_, n) => n !== i) })}>×</button>
          </div>))}
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <div className="flex gap-2"><button className="btn flex-1" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Submit for review' : 'Save changes'}</button><button type="button" className="btn-ghost flex-1" onClick={() => nav('/vendor/products')}>Cancel</button></div>
    </form>
  );
}
