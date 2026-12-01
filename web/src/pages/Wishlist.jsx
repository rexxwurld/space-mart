import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ProductCard from '../components/ProductCard';
export default function Wishlist() {
  const [items, setItems] = useState(null);
  useEffect(() => { api('/wishlist').then((r) => setItems(r.items)).catch(() => setItems([])); }, []);
  const remove = (id) => api(`/wishlist/${id}`, { method: 'DELETE' }).then((r) => setItems(r.items));
  if (!items) return <p className="text-sm text-gray-500">Loading…</p>;
  if (!items.length) return <div className="py-12 text-center"><p className="text-gray-500">Nothing saved yet.</p><Link to="/" className="btn mt-4">Browse products</Link></div>;
  return (
    <div className="space-y-2"><h1 className="text-lg font-semibold">Saved items</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{items.map((p) => (
        <div key={p._id || p.id}><ProductCard p={p} /><button className="mt-1 w-full text-xs text-red-600" onClick={() => remove(p._id || p.id)}>Remove</button></div>))}</div>
    </div>
  );
}
