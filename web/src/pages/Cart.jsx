import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../cart';
import { naira, img } from '../format';
export default function Cart() {
  const { items, total, setQty } = useCart(), nav = useNavigate();
  if (!items.length) return <div className="py-12 text-center"><p className="text-gray-500">Your cart is empty.</p><Link to="/" className="btn mt-4">Start shopping</Link></div>;
  return (
    <div className="space-y-3">
      {items.map((i) => (
        <div key={i.productId + (i.variantId || '')} className="flex gap-3 rounded-xl border p-2">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded bg-gray-100">{i.image && <img src={img(i.image, 160)} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
          <div className="flex-1 text-sm">
            <Link to={`/product/${i.slug}`} className="line-clamp-2">{i.title}</Link>
            {i.variantLabel && <p className="text-xs text-gray-500">{i.variantLabel}</p>}
            {!i.available && <p className="text-xs text-red-600">Unavailable. It will not be charged.</p>}
            <p className="font-semibold">{naira(i.lineTotal)}</p>
            <div className="mt-1 flex items-center gap-3">
              <button className="btn-ghost !px-3 !py-1" onClick={() => setQty(i, i.qty - 1)}>−</button><span>{i.qty}</span>
              <button className="btn-ghost !px-3 !py-1" onClick={() => setQty(i, i.qty + 1)}>+</button>
              <button className="ml-auto text-xs text-red-600" onClick={() => setQty(i, 0)}>Remove</button>
            </div>
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between border-t pt-3"><span>Items total</span><span className="font-bold">{naira(total)}</span></div>
      <p className="text-xs text-gray-500">Delivery fee is added at checkout, based on your address.</p>
      <button className="btn w-full" onClick={() => nav('/checkout')}>Checkout</button>
    </div>
  );
}
