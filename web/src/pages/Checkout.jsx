import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useCart } from '../cart';
import { naira } from '../format';
const blank = { street: '', area: '', lga: '', state: '', landmark: '', phone: '' };
export default function Checkout() {
  const { items, total } = useCart();
  const [saved, setSaved] = useState([]), [addrId, setAddrId] = useState(''), [a, setA] = useState(blank), [code, setCode] = useState(''), [quote, setQuote] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { api('/addresses').then((l) => { const list = l.items || l; setSaved(list); const d = list.find((x) => x.isDefault) || list[0]; if (d) setAddrId(d._id || d.id); }).catch(() => {}); }, []);
  const chosen = saved.find((s) => (s._id || s.id) === addrId), where = addrId ? chosen : a;
  const set = (k) => (e) => { setA({ ...a, [k]: e.target.value }); setQuote(null); };
  const body = () => ({ ...(addrId ? { addressId: addrId } : { address: Object.fromEntries(Object.entries(a).filter(([, v]) => v)) }), ...(code && { couponCode: code.trim() }) });
  const check = async () => {
    setErr(''); setQuote(null);
    try { setQuote(await api('/coupons/validate', { method: 'POST', body: { code: code.trim(), state: where?.state, area: where?.area } })); } catch (e) { setErr(e.message); }
  };
  const pay = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api('/orders/checkout', { method: 'POST', body: body() }); window.location.href = r.authorizationUrl; } // Paystack hosted page; it returns to /orders/:ref
    catch (e2) { setErr(e2.message); setBusy(false); }
  };
  if (!items.length) return <p className="py-10 text-center text-gray-500">Your cart is empty. <Link className="text-brand underline" to="/">Shop</Link></p>;
  return (
    <form onSubmit={pay} className="space-y-4">
      <h1 className="text-lg font-semibold">Delivery address</h1>
      {saved.length > 0 && <select className="input" value={addrId} onChange={(e) => { setAddrId(e.target.value); setQuote(null); }}>{saved.map((s) => <option key={s._id || s.id} value={s._id || s.id}>{s.street}, {s.area}, {s.state}</option>)}<option value="">Use a new address</option></select>}
      {!addrId && <div className="grid gap-2 sm:grid-cols-2">
        <input className="input sm:col-span-2" required placeholder="Street address" value={a.street} onChange={set('street')} />
        <input className="input" required placeholder="Area" value={a.area} onChange={set('area')} />
        <input className="input" placeholder="LGA (optional)" value={a.lga} onChange={set('lga')} />
        <input className="input" required placeholder="State" value={a.state} onChange={set('state')} />
        <input className="input" placeholder="Landmark (optional)" value={a.landmark} onChange={set('landmark')} />
        <input className="input sm:col-span-2" required inputMode="tel" placeholder="Phone, e.g. 08012345678" value={a.phone} onChange={set('phone')} />
      </div>}
      <div className="flex gap-2"><input className="input" placeholder="Coupon code" value={code} onChange={(e) => { setCode(e.target.value); setQuote(null); }} /><button type="button" className="btn-ghost" disabled={!code || !where?.state} onClick={check}>Apply</button></div>
      <div className="space-y-1 rounded-xl bg-gray-50 p-3 text-sm">
        <div className="flex justify-between"><span>Items</span><span>{naira(quote ? quote.itemsTotal : total)}</span></div>
        {quote ? <>
          <div className="flex justify-between text-green-700"><span>Discount</span><span>−{naira(quote.discount)}</span></div>
          <div className="flex justify-between"><span>Delivery</span><span>{naira(quote.deliveryFee)}</span></div>
          <div className="flex justify-between border-t pt-1 font-bold"><span>Total</span><span>{naira(quote.total)}</span></div>
        </> : <p className="text-xs text-gray-500">Delivery fee and the final total are confirmed when you place the order.</p>}
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? 'Redirecting to Paystack…' : 'Place order and pay'}</button>
    </form>
  );
}
