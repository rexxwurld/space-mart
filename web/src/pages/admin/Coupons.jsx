import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useList, toKobo, fmtDate } from '../../hooks';
import Pager, { Status } from '../../components/Pager';
import { naira } from '../../format';
const blank = { code: '', type: 'percent', value: '', maxDiscount: '', minOrder: '', category: '', expiresAt: '', usageLimit: '', perBuyerLimit: '1' };
export default function Coupons() {
  const list = useList('/admin/coupons'), [cats, setCats] = useState([]), [f, setF] = useState(null), [err, setErr] = useState('');
  useEffect(() => { api('/admin/categories').then(setCats).catch(() => {}); }, []);
  const k = (n) => ({ value: f[n], onChange: (e) => setF({ ...f, [n]: e.target.value }) });
  const create = async (e) => {
    e.preventDefault(); setErr('');
    const pct = f.type === 'percent';
    const body = { code: f.code.trim(), type: f.type, value: pct ? Math.round(Number(f.value)) : toKobo(f.value), ...(pct && f.maxDiscount && { maxDiscount: toKobo(f.maxDiscount) }), ...(f.minOrder && { minOrder: toKobo(f.minOrder) }),
      ...(f.category && { category: f.category }), ...(f.expiresAt && { expiresAt: new Date(f.expiresAt + 'T23:59:59').toISOString() }), ...(f.usageLimit && { usageLimit: Number(f.usageLimit) }), perBuyerLimit: Number(f.perBuyerLimit || 1) };
    try { await api('/admin/coupons', { method: 'POST', body: body }); setF(null); list.reload(); } catch (x) { setErr(x.message); }
  };
  const toggle = async (c) => { setErr(''); try { await api(`/admin/coupons/${c._id}`, { method: 'PATCH', body: { active: !c.active } }); list.reload(); } catch (x) { setErr(x.message); } };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><h1 className="font-semibold">Coupons</h1>{!f && <button className="btn" onClick={() => setF({ ...blank })}>New coupon</button>}</div>
      <p className="text-xs text-gray-500">Coupons discount items only, never delivery. They are paid by the platform, so vendor earnings do not change. The discount cannot be edited after creation. Create a new coupon instead.</p>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {f && <form onSubmit={create} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
        <input className="input" required placeholder="Code, e.g. WELCOME10" pattern="[A-Za-z0-9_-]{3,20}" {...k('code')} />
        <select className="input" {...k('type')}><option value="percent">Percent off</option><option value="fixed">Fixed amount off</option></select>
        <input className="input" required type="number" min="1" max={f.type === 'percent' ? 100 : undefined} step={f.type === 'percent' ? 1 : 0.01} placeholder={f.type === 'percent' ? 'Percent (1-100)' : 'Amount (₦)'} {...k('value')} />
        {f.type === 'percent' && <input className="input" type="number" min="1" step="0.01" placeholder="Max discount ₦ (optional)" {...k('maxDiscount')} />}
        <input className="input" type="number" min="0" step="0.01" placeholder="Minimum order ₦ (optional)" {...k('minOrder')} />
        <select className="input" {...k('category')}><option value="">All categories</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.parent ? '— ' : ''}{c.name}</option>)}</select>
        <label className="text-xs text-gray-500">Expires (optional)<input type="date" className="input mt-1" {...k('expiresAt')} /></label>
        <div className="grid grid-cols-2 gap-2"><input className="input" type="number" min="1" placeholder="Total uses (optional)" {...k('usageLimit')} /><input className="input" required type="number" min="1" max="50" placeholder="Uses per buyer" {...k('perBuyerLimit')} /></div>
        <div className="flex gap-2 sm:col-span-2"><button className="btn flex-1">Create coupon</button><button type="button" className="btn-ghost flex-1" onClick={() => setF(null)}>Cancel</button></div></form>}
      <Status list={list} empty="No coupons yet." />
      {list.data?.items.map((c) => (
        <div key={c._id} className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-sm ${c.active ? '' : 'opacity-60'}`}>
          <div><p className="font-mono font-semibold">{c.code}</p>
            <p className="text-xs text-gray-500">{c.type === 'percent' ? `${c.value}% off${c.maxDiscount ? ` (max ${naira(c.maxDiscount)})` : ''}` : `${naira(c.value)} off`}{c.minOrder > 0 && ` · min ${naira(c.minOrder)}`}{c.category && ' · one category'}{c.shop && ' · one shop'}</p>
            <p className="text-xs text-gray-500">Used {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''} · {c.perBuyerLimit} per buyer{c.expiresAt && ` · expires ${fmtDate(c.expiresAt)}`}</p></div>
          <button className="btn-ghost shrink-0 !px-3 !py-1.5" onClick={() => toggle(c)}>{c.active ? 'Turn off' : 'Turn on'}</button>
        </div>))}
      <Pager list={list} />
    </div>
  );
}
