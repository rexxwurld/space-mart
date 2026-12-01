import { useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { useList } from '../../hooks';
import Pager, { Chips, Status } from '../../components/Pager';
const ROLES = ['buyer', 'admin_moderator', 'admin_operations', 'super_admin'];
export default function Users() {
  const { user: me } = useAuth(), [q, setQ] = useState(''), [role, setRole] = useState(''), [term, setTerm] = useState(''), list = useList('/admin/users', { q: term, role }), [err, setErr] = useState('');
  const patch = async (u, body) => { setErr(''); try { await api(`/admin/users/${u._id}`, { method: 'PATCH', body }); list.reload(); } catch (e) { setErr(e.message); } };
  return (
    <div className="space-y-3">
      <form onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); }} className="flex gap-2"><input className="input" placeholder="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn">Search</button></form>
      <Chips value={role} onChange={setRole} options={[['', 'All'], ['buyer', 'Buyers'], ['vendor', 'Vendors'], ['admin_moderator', 'Moderators'], ['admin_operations', 'Operations'], ['super_admin', 'Super admins']]} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <Status list={list} empty="No users found." />
      {list.data?.items.map((u) => {
        const self = u._id === me.id || u.id === me.id;
        return (
          <div key={u._id} className="rounded-xl border p-3 text-sm">
            <div className="flex justify-between gap-2"><div><p className="font-semibold">{u.name} {self && <span className="text-xs font-normal text-gray-500">(you)</span>} {u.status === 'suspended' && <span className="text-xs font-normal text-red-600">Suspended</span>}</p><p className="text-xs text-gray-500">{u.phone}{u.email && ` · ${u.email}`}</p></div>
              {!self && <button className="btn-ghost shrink-0 !px-3 !py-1.5" onClick={() => patch(u, { status: u.status === 'active' ? 'suspended' : 'active' })}>{u.status === 'active' ? 'Suspend' : 'Reactivate'}</button>}</div>
            <div className="mt-2 flex items-center gap-2 text-xs"><span className="text-gray-500">Role</span>
              {self || u.role === 'vendor' ? <span className="font-medium">{u.role.replace(/_/g, ' ')}{u.role === 'vendor' && ' (changed through applications)'}</span>
                : <select className="input !w-auto !py-1.5" value={u.role} onChange={(e) => patch(u, { role: e.target.value })}>{ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}</select>}</div>
          </div>);
      })}
      <p className="text-xs text-gray-500">Suspending a user signs them out everywhere and suspends their shop if they have one.</p>
      <Pager list={list} />
    </div>
  );
}
