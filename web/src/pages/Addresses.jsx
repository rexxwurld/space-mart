import { useEffect, useState } from 'react';
import { api } from '../api';
const blank = { label: 'Home', street: '', area: '', lga: '', state: '', landmark: '', phone: '' };
export default function Addresses() {
  const [list, setList] = useState(null), [f, setF] = useState(null), [err, setErr] = useState('');
  const load = () => api('/addresses').then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const k = (n) => ({ value: f[n] || '', onChange: (e) => setF({ ...f, [n]: e.target.value }) });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    const { _id, id, user, createdAt, updatedAt, __v, isDefault, ...body } = f; // send only the editable fields
    const clean = Object.fromEntries(Object.entries(body).filter(([, v]) => v !== '' && v != null));
    try { await api(_id ? `/addresses/${_id}` : '/addresses', { method: _id ? 'PUT' : 'POST', body: clean }); setF(null); load(); } catch (x) { setErr(x.message); }
  };
  const act = async (path, method) => { setErr(''); try { await api(path, { method }); load(); } catch (x) { setErr(x.message); } };
  if (!list) return <p className="text-sm text-gray-500">{err || 'Loading…'}</p>;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><h1 className="text-lg font-semibold">Saved addresses</h1>{!f && list.length < 10 && <button className="btn" onClick={() => setF({ ...blank })}>Add address</button>}</div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {f && (
        <form onSubmit={save} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
          <input className="input" placeholder="Label (Home, Hostel…)" {...k('label')} />
          <input className="input" required inputMode="tel" placeholder="Phone" {...k('phone')} />
          <input className="input sm:col-span-2" required placeholder="Street address" {...k('street')} />
          <input className="input" required placeholder="Area" {...k('area')} />
          <input className="input" placeholder="LGA (optional)" {...k('lga')} />
          <input className="input" required placeholder="State" {...k('state')} />
          <input className="input" placeholder="Landmark (optional)" {...k('landmark')} />
          <div className="flex gap-2 sm:col-span-2"><button className="btn flex-1">Save</button><button type="button" className="btn-ghost flex-1" onClick={() => setF(null)}>Cancel</button></div>
        </form>
      )}
      {list.length === 0 && !f && <p className="py-8 text-center text-sm text-gray-500">No saved addresses yet.</p>}
      {list.map((a) => (
        <div key={a._id} className="rounded-xl border p-3 text-sm">
          <p className="font-semibold">{a.label} {a.isDefault && <span className="ml-1 rounded-full bg-brand-light px-2 py-0.5 text-xs font-normal text-brand">Default</span>}</p>
          <p>{a.street}, {a.area}{a.lga && `, ${a.lga}`}, {a.state}</p>
          {a.landmark && <p className="text-gray-500">Near {a.landmark}</p>}
          <p className="text-gray-500">{a.phone}</p>
          <div className="mt-2 flex gap-4 text-xs">
            <button className="text-brand" onClick={() => setF({ ...a })}>Edit</button>
            {!a.isDefault && <button className="text-brand" onClick={() => act(`/addresses/${a._id}/default`, 'POST')}>Make default</button>}
            <button className="text-red-600" onClick={() => window.confirm('Delete this address?') && act(`/addresses/${a._id}`, 'DELETE')}>Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}
