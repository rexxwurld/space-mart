import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth';
export default function Register() {
  const { register } = useAuth(), nav = useNavigate(), [sp] = useSearchParams(), [f, setF] = useState({ name: '', phone: '', email: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const k = (n) => ({ value: f[n], onChange: (e) => setF({ ...f, [n]: e.target.value }) });
  const go = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { await register({ ...f, email: f.email || undefined }); nav(sp.get('next') || '/', { replace: true }); } catch (x) { setErr(x.message); setBusy(false); } };
  return (
    <form onSubmit={go} className="mx-auto max-w-sm space-y-3 py-6">
      <h1 className="text-lg font-semibold">Create an account</h1>
      <input className="input" required placeholder="Full name" {...k('name')} />
      <input className="input" required inputMode="tel" placeholder="Phone, e.g. 08012345678" {...k('phone')} />
      <input className="input" type="email" placeholder="Email (optional)" {...k('email')} />
      <input className="input" required type="password" minLength={8} placeholder="Password (8+ characters)" {...k('password')} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy}>Sign up</button>
      <p className="text-center text-sm text-gray-600">Have an account? <Link className="text-brand underline" to="/login">Log in</Link></p>
    </form>
  );
}
