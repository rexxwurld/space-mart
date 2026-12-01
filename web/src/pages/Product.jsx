import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useCart } from '../cart';
import { useAuth } from '../auth';
import { useTitle } from '../hooks';
import { naira, img } from '../format';
export default function Product() {
  const { slug } = useParams(), { add } = useCart(), { user } = useAuth(), nav = useNavigate(), [wished, setWished] = useState(false);
  const [p, setP] = useState(null), [rev, setRev] = useState(null), [vid, setVid] = useState(''), [shot, setShot] = useState(0), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { setP(null); api(`/catalog/products/${slug}`).then(setP).catch(() => setP(false)); api(`/catalog/products/${slug}/reviews`, { query: { limit: 5 } }).then(setRev).catch(() => {}); }, [slug]);
  useEffect(() => { if (user && p && p._id) api('/wishlist').then((r) => setWished(r.items.some((x) => (x._id || x.id) === p._id))).catch(() => {}); else setWished(false); }, [user, p]);
  const toggleWish = async () => {
    if (!user) return nav(`/login?next=${encodeURIComponent('/product/' + slug)}`);
    try { await api(`/wishlist/${p._id}`, { method: wished ? 'DELETE' : 'PUT' }); setWished(!wished); } catch (e) { setMsg(e.message); }
  };
  useTitle(p ? p.title : '', p ? (p.description || p.title) : '');
  if (p === null) return <p className="text-sm text-gray-500">Loading…</p>;
  if (p === false) return <p className="py-10 text-center text-gray-500">This product is not available.</p>;
  const hasVariants = p.variants?.length > 0, variant = p.variants?.find((v) => v._id === vid);
  const price = variant?.price ?? p.price, stock = hasVariants ? (variant ? variant.stock : null) : p.stock;
  const buy = async (go) => {
    if (hasVariants && !variant) return setMsg('Choose an option first.');
    setBusy(true); setMsg('');
    try { await add(p, variant); go ? nav('/cart') : setMsg('Added to cart.'); } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4 md:grid md:grid-cols-2 md:gap-6 md:space-y-0">
      <div>
        <div className="aspect-square overflow-hidden rounded-xl bg-gray-100">{p.images?.[shot] && <img src={img(p.images[shot], 800)} alt={p.title} className="h-full w-full object-cover" />}</div>
        {p.images?.length > 1 && <div className="mt-2 flex gap-2 overflow-x-auto">{p.images.map((u, i) => <button key={u} onClick={() => setShot(i)} className={`h-14 w-14 shrink-0 overflow-hidden rounded border-2 ${i === shot ? 'border-brand' : 'border-transparent'}`}><img src={img(u, 120)} alt="" loading="lazy" className="h-full w-full object-cover" /></button>)}</div>}
      </div>
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2"><h1 className="text-lg font-semibold">{p.title}</h1><button onClick={toggleWish} aria-label={wished ? 'Remove from saved' : 'Save for later'} className={`text-2xl leading-none ${wished ? 'text-red-500' : 'text-gray-400'}`}>{wished ? '♥' : '♡'}</button></div>
        <p className="text-xl font-bold">{naira(price)}{p.compareAtPrice > price && <span className="ml-2 text-sm font-normal text-gray-400 line-through">{naira(p.compareAtPrice)}</span>}</p>
        <p className="text-sm text-gray-600">Sold by <Link className="text-brand underline" to={`/shop/${p.shop.slug}`}>{p.shop.name}</Link></p>
        {hasVariants && <div className="flex flex-wrap gap-2">{p.variants.map((v) => <button key={v._id} disabled={v.stock < 1} onClick={() => setVid(v._id)} className={`rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 ${v._id === vid ? 'border-brand bg-brand-light text-brand' : ''}`}>{v.label}</button>)}</div>}
        {stock !== null && stock < 1 && <p className="text-sm text-red-600">Out of stock</p>}
        {stock > 0 && stock <= 5 && <p className="text-sm text-amber-600">Only {stock} left</p>}
        <div className="flex gap-2"><button className="btn flex-1" disabled={busy || stock === 0} onClick={() => buy(true)}>Buy now</button><button className="btn-ghost flex-1" disabled={busy || stock === 0} onClick={() => buy(false)}>Add to cart</button></div>
        {msg && <p className="text-sm text-gray-700">{msg}</p>}
        {p.description && <p className="whitespace-pre-line text-sm text-gray-700">{p.description}</p>}
        {p.shop.policies && <details className="text-sm text-gray-600"><summary className="cursor-pointer font-medium">Shop policies</summary><pre className="mt-1 whitespace-pre-wrap font-sans">{typeof p.shop.policies === 'string' ? p.shop.policies : Object.entries(p.shop.policies).map(([k, v]) => `${k}: ${v}`).join('\n')}</pre></details>}
        {rev && <section className="border-t pt-3"><h2 className="font-semibold">Reviews {rev.rating.count > 0 && <span className="text-sm font-normal text-gray-500">★ {rev.rating.avg.toFixed(1)} ({rev.rating.count})</span>}</h2>
          {rev.items.length === 0 ? <p className="text-sm text-gray-500">No reviews yet.</p> : rev.items.map((r) => <div key={r.id} className="mt-2 text-sm"><p>{'★'.repeat(r.rating)}<span className="text-gray-300">{'★'.repeat(5 - r.rating)}</span> <span className="text-gray-500">{r.by}{r.verifiedPurchase && ' · Verified purchase'}</span></p>{r.comment && <p>{r.comment}</p>}</div>)}</section>}
      </div>
    </div>
  );
}
