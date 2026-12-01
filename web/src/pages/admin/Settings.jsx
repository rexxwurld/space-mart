import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { isRole, toKobo } from '../../hooks';
import { naira } from '../../format';
const blank = { name: '', states: '', areas: '', fee: '' };
const csv = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
export default function Settings() {
  const { user } = useAuth(), [d, setD] = useState(null), [rate, setRate] = useState(''), [z, setZ] = useState(null), [err, setErr] = useState(''), [msg, setMsg] = useState('');
  const load = () => api('/admin/settings').then((r) => { setD(r); setRate(String(+(r.commissionRate * 100).toFixed(2))); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const go = async (fn, ok) => { setErr(''); setMsg(''); try { await fn(); if (ok) setMsg(ok); load(); } catch (e) { setErr(e.message); } };
  const saveRate = (e) => { e.preventDefault(); go(() => api('/admin/settings/commission', { method: 'PUT', body: { rate: Number(rate) / 100 } }), 'Commission updated. It applies to new orders.'); };
  const saveZone = (e) => { e.preventDefault(); go(async () => { const body = { name: z.name.trim(), states: csv(z.states), areas: csv(z.areas), feeKobo: toKobo(z.fee), active: z.active !== false }; await api(z._id ? `/admin/delivery-zones/${z._id}` : '/admin/delivery-zones', { method: z._id ? 'PUT' : 'POST', body }); setZ(null); }); };
  const del = (x) => { if (window.confirm(`Delete zone "${x.name}"?`)) go(() => api(`/admin/delivery-zones/${x._id}`, { method: 'DELETE' })); };
  const edit = (x) => setZ({ _id: x._id, name: x.name, states: x.states.join(', '), areas: x.areas.join(', '), fee: String(x.feeKobo / 100), active: x.active });
  if (!d) return <p className="text-sm text-gray-500">{err || 'Loading…'}</p>;
  const k = (n) => ({ value: z[n], onChange: (e) => setZ({ ...z, [n]: e.target.value }) });
  return (
    <div className="space-y-6">
      {err && <p className="text-sm text-red-600">{err}</p>}{msg && <p className="text-sm text-green-700">{msg}</p>}
      <section className="space-y-2"><h2 className="font-semibold">Global commission</h2>
        {user.role === 'super_admin' ? <form onSubmit={saveRate} className="flex items-center gap-2"><input className="input !w-28" type="number" min="0" max="100" step="0.1" required value={rate} onChange={(e) => setRate(e.target.value)} /><span className="text-sm">%</span><button className="btn">Save</button></form> : <p className="text-sm">{(d.commissionRate * 100).toFixed(1)}% (only the super admin can change it)</p>}
        <p className="text-xs text-gray-500">Applies to every category without its own rate. Delivery fees are not commissionable.</p></section>
      <section className="space-y-2"><div className="flex items-center justify-between"><h2 className="font-semibold">Delivery zones</h2>{isRole(user, 'admin_operations') && !z && <button className="btn" onClick={() => setZ({ ...blank })}>Add zone</button>}</div>
        <p className="text-xs text-gray-500">One flat fee per shop in the order. A zone matching the buyer's area beats a zone matching only their state.</p>
        {z && <form onSubmit={saveZone} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
          <input className="input" required placeholder="Zone name" {...k('name')} /><input className="input" required type="number" min="0" step="0.01" placeholder="Fee per shop (₦)" {...k('fee')} />
          <input className="input" placeholder="States, comma separated" {...k('states')} /><input className="input" placeholder="Areas, comma separated" {...k('areas')} />
          <div className="flex gap-2 sm:col-span-2"><button className="btn flex-1">Save zone</button><button type="button" className="btn-ghost flex-1" onClick={() => setZ(null)}>Cancel</button></div></form>}
        {d.deliveryZones.length === 0 && <p className="text-sm text-amber-700">No delivery zones yet. Buyers cannot check out until at least one exists.</p>}
        {d.deliveryZones.map((x) => (
          <div key={x._id} className={`rounded-xl border p-3 text-sm ${x.active ? '' : 'opacity-60'}`}>
            <div className="flex justify-between"><span className="font-semibold">{x.name}{!x.active && ' (off)'}</span><span className="font-bold">{naira(x.feeKobo)}</span></div>
            <p className="text-xs text-gray-500">{x.states.join(', ') || 'No states'}{x.areas.length > 0 && ` · Areas: ${x.areas.join(', ')}`}</p>
            {isRole(user, 'admin_operations') && <div className="mt-1 flex gap-4 text-xs"><button className="text-brand" onClick={() => edit(x)}>Edit</button><button className="text-brand" onClick={() => go(() => api(`/admin/delivery-zones/${x._id}`, { method: 'PUT', body: { active: !x.active } }))}>{x.active ? 'Turn off' : 'Turn on'}</button><button className="text-red-600" onClick={() => del(x)}>Delete</button></div>}
          </div>))}
      </section>
    </div>
  );
}
