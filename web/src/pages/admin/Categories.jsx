import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { isRole } from '../../hooks';
export default function Categories() {
  const { user } = useAuth(), [list, setList] = useState(null), [name, setName] = useState(''), [parent, setParent] = useState(''), [rates, setRates] = useState({}), [err, setErr] = useState(''), [msg, setMsg] = useState('');
  const load = () => api('/admin/categories').then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const add = async (e) => { e.preventDefault(); setErr(''); try { await api('/admin/categories', { method: 'POST', body: { name: name.trim(), parent: parent || null } }); setName(''); load(); } catch (x) { setErr(x.message); } };
  const saveRate = async (c) => {
    setErr(''); setMsg(''); const v = rates[c._id];
    try { await api(`/admin/categories/${c._id}`, { method: 'PUT', body: { commissionRate: v === '' || v == null ? null : Number(v) / 100 } }); setMsg(`Commission saved for ${c.name}.`); load(); } catch (x) { setErr(x.message); }
  };
  if (!list) return <p className="text-sm text-gray-500">{err || 'Loading…'}</p>;
  const top = list.filter((c) => !c.parent);
  return (
    <div className="space-y-3">
      {isRole(user, 'admin_moderator') && <form onSubmit={add} className="flex flex-wrap gap-2"><input className="input !w-auto flex-1" required minLength={2} placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} />
        <select className="input !w-auto" value={parent} onChange={(e) => setParent(e.target.value)}><option value="">Top level</option>{top.map((c) => <option key={c._id} value={c._id}>Under {c.name}</option>)}</select><button className="btn">Add</button></form>}
      {err && <p className="text-sm text-red-600">{err}</p>}{msg && <p className="text-sm text-green-700">{msg}</p>}
      {list.map((c) => (
        <div key={c._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm">
          <span className={c.parent ? 'pl-4 text-gray-700' : 'font-semibold'}>{c.parent ? '↳ ' : ''}{c.name}</span>
          {user.role === 'super_admin' ? <span className="flex items-center gap-2"><input className="input !w-24" type="number" min="0" max="100" step="0.1" placeholder="Default" value={rates[c._id] ?? (c.commissionRate != null ? c.commissionRate * 100 : '')} onChange={(e) => setRates({ ...rates, [c._id]: e.target.value })} /><span className="text-xs text-gray-500">% commission</span><button className="btn-ghost !px-3 !py-1.5" onClick={() => saveRate(c)}>Save</button></span>
            : <span className="text-xs text-gray-500">{c.commissionRate != null ? `${(c.commissionRate * 100).toFixed(1)}% commission` : 'Default commission'}</span>}
        </div>))}
      {user.role === 'super_admin' && <p className="text-xs text-gray-500">Leave commission empty to use the global rate. A category rate overrides it for that category's items.</p>}
    </div>
  );
}
