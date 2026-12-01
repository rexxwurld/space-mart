import { useEffect, useState } from 'react';
import { api } from '../../api';
const blank = { name: '', phone: '', area: '', notes: '' };
export default function Riders() {
  const [list, setList] = useState(null), [f, setF] = useState(null), [err, setErr] = useState('');
  const load = () => api('/ops/riders', { query: { all: 'true' } }).then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const k = (n) => ({ value: f[n] || '', onChange: (e) => setF({ ...f, [n]: e.target.value }) });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    const body = { name: f.name.trim(), phone: f.phone, ...(f.area && { area: f.area }), ...(f.notes && { notes: f.notes }), ...(f._id && { active: f.active !== false }) };
    try { await api(f._id ? `/ops/riders/${f._id}` : '/ops/riders', { method: f._id ? 'PUT' : 'POST', body }); setF(null); load(); } catch (x) { setErr(x.message); }
  };
  const act = async (r, active) => { setErr(''); try { if (active) await api(`/ops/riders/${r._id}`, { method: 'PUT', body: { name: r.name, phone: r.phone, active: true } }); else await api(`/ops/riders/${r._id}`, { method: 'DELETE' }); load(); } catch (x) { setErr(x.message); } };
  if (!list) return <p className="text-sm text-gray-500">{err || 'Loading…'}</p>;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><h1 className="font-semibold">Riders</h1>{!f && <button className="btn" onClick={() => setF({ ...blank })}>Add rider</button>}</div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {f && <form onSubmit={save} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
        <input className="input" required placeholder="Name" {...k('name')} /><input className="input" required inputMode="tel" placeholder="Phone" {...k('phone')} />
        <input className="input" placeholder="Area (optional)" {...k('area')} /><input className="input" placeholder="Notes (optional)" {...k('notes')} />
        <div className="flex gap-2 sm:col-span-2"><button className="btn flex-1">Save</button><button type="button" className="btn-ghost flex-1" onClick={() => setF(null)}>Cancel</button></div></form>}
      {list.length === 0 && <p className="py-8 text-center text-sm text-gray-500">No riders yet.</p>}
      {list.map((r) => (
        <div key={r._id} className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-sm ${r.active ? '' : 'opacity-60'}`}>
          <div><p className="font-semibold">{r.name} {!r.active && <span className="text-xs font-normal text-gray-500">Inactive</span>}</p><p className="text-xs text-gray-500">{r.phone}{r.area && ` · ${r.area}`}{r.notes && ` · ${r.notes}`}</p></div>
          <div className="flex shrink-0 gap-3 text-xs"><button className="text-brand" onClick={() => setF({ ...r })}>Edit</button>{r.active ? <button className="text-red-600" onClick={() => act(r, false)}>Deactivate</button> : <button className="text-brand" onClick={() => act(r, true)}>Reactivate</button>}</div>
        </div>))}
    </div>
  );
}
