import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth';
export default function Login() {
  const { login } = useAuth(), nav = useNavigate(), { state } = useLocation(), [sp] = useSearchParams(), [f, setF] = useState({ identifier: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { const u = await login(f.identifier, f.password); nav(sp.get('next') || (['admin_moderator', 'admin_operations', 'super_admin'].includes(u.role) ? '/admin' : u.role === 'vendor' ? '/vendor' : '/'), { replace: true }); } catch (x) { setErr(x.message); setBusy(false); } };
  return (
    <form onSubmit={go} className="mx-auto max-w-sm space-y-3 py-6">
      <h1 className="text-lg font-semibold">Log in</h1>
      {state?.reset && <p className="rounded bg-green-50 p-2 text-sm text-green-700">Password changed. Log in with your new password.</p>}
      <input className="input" required autoComplete="username" placeholder="Phone or email" value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} />
      <input className="input" required type="password" autoComplete="current-password" placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy}>Log in</button>
      <p className="text-center text-sm"><Link className="text-brand underline" to="/forgot-password">Forgot password?</Link></p>
      <p className="text-center text-sm text-gray-600">New here? <Link className="text-brand underline" to={`/register${sp.get('next') ? `?next=${encodeURIComponent(sp.get('next'))}` : ''}`}>Create an account</Link></p>
    </form>
  );
}
