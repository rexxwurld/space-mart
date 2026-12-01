import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useTitle } from '../hooks';
import ProductCard from '../components/ProductCard';
export default function Home() {
  useTitle('', 'Browse jewelry, gadgets, beauty, fashion, food and daily essentials from trusted Nigerian vendors.');
  const [cats, setCats] = useState([]), [items, setItems] = useState(null);
  useEffect(() => { api('/catalog/categories').then(setCats).catch(() => {}); api('/catalog/products', { query: { limit: 12 } }).then((r) => setItems(r.items)).catch(() => setItems([])); }, []);
  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {cats.filter((c) => !c.parent).map((c) => <Link key={c.slug} to={`/category/${c.slug}`} className="shrink-0 rounded-full bg-brand-light px-4 py-2 text-sm font-medium text-brand">{c.name}</Link>)}
      </div>
      <section>
        <h2 className="mb-2 font-semibold">New arrivals</h2>
        {items === null ? <p className="text-sm text-gray-500">Loading…</p> : items.length === 0 ? <p className="text-sm text-gray-500">No products yet.</p> :
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
      </section>
    </div>
  );
}
