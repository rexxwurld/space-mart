import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { img } from '../format';
import { useTitle } from '../hooks';
import Catalog from './Catalog';
export default function Shop() {
  const { shop } = useParams(), [s, setS] = useState(null);
  useEffect(() => { setS(null); api(`/catalog/shops/${shop}`).then(setS).catch(() => setS(false)); }, [shop]);
  useTitle(s ? s.name : 'Shop', s?.description);
  if (s === false) return <p className="py-10 text-center text-gray-500">This shop is not available.</p>;
  return (
    <div className="space-y-4">
      {s && <header className="overflow-hidden rounded-xl border">
        <div className="h-24 bg-brand-light">{s.banner && <img src={img(s.banner, 900)} alt="" className="h-full w-full object-cover" />}</div>
        <div className="flex gap-3 p-3">
          <div className="-mt-8 h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-white bg-gray-100">{s.logo && <img src={img(s.logo, 120)} alt="" className="h-full w-full object-cover" />}</div>
          <div className="text-sm"><h1 className="font-semibold">{s.name}</h1>
            <p className="text-xs text-gray-500">{s.location}{s.rating?.count > 0 && ` · ★ ${s.rating.avg.toFixed(1)} (${s.rating.count})`}</p>
            {s.description && <p className="mt-1 text-gray-700">{s.description}</p>}
            {(s.policies?.returns || s.policies?.delivery) && <details className="mt-1 text-xs text-gray-600"><summary className="cursor-pointer">Shop policies</summary>{s.policies.returns && <p>Returns: {s.policies.returns}</p>}{s.policies.delivery && <p>Delivery: {s.policies.delivery}</p>}</details>}</div>
        </div>
      </header>}
      <Catalog />
    </div>
  );
}
