import { Link } from 'react-router-dom';
import { naira, img } from '../format';
export default function ProductCard({ p }) {
  return (
    <Link to={`/product/${p.slug}`} className="block overflow-hidden rounded-xl border bg-white">
      <div className="aspect-square bg-gray-100">{p.images?.[0] && <img src={img(p.images[0], 400)} alt={p.title} loading="lazy" className="h-full w-full object-cover" />}</div>
      <div className="p-2">
        <p className="line-clamp-2 text-sm">{p.title}</p>
        <p className="mt-1 font-semibold">{naira(p.price)}{p.compareAtPrice > p.price && <span className="ml-2 text-xs font-normal text-gray-400 line-through">{naira(p.compareAtPrice)}</span>}</p>
        {p.rating?.count > 0 && <p className="text-xs text-gray-500">★ {p.rating.avg.toFixed(1)} ({p.rating.count})</p>}
      </div>
    </Link>
  );
}
