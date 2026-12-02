import { useState } from 'react';
import { useAuth } from '../auth';
const blank = { current: '', next: '', again: '' };
export default function Password() {
  const { changePassword } = useAuth(), [f, setF] = useState(blank), [err, setErr] = useState(''), [done, setDone] = useState(false), [busy, setBusy] = useState(false);
  const k = (n) => ({ value: f[n], onChange: (e) => setF({ ...f, [n]: e.target.value }) });
  const go = async (e) => {
    e.preventDefault(); setErr(''); setDone(false);
    if (f.next.length < 8) return setErr('New password must be at least 8 characters.');
    if (f.next !== f.again) return setErr('The new passwords do not match.');
    setBusy(true);
    try { await changePassword(f.current, f.next); setF(blank); setDone(true); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={go} className="mx-auto max-w-sm space-y-3 py-6">
      <h1 className="text-lg font-semibold">Change password</h1>
      {done && <p className="rounded bg-green-50 p-2 text-sm text-green-700">Password changed. Your other devices have been logged out.</p>}
      <input className="input" required type="password" autoComplete="current-password" placeholder="Current password" {...k('current')} />
      <input className="input" required type="password" autoComplete="new-password" minLength={8} placeholder="New password (8+ characters)" {...k('next')} />
      <input className="input" required type="password" autoComplete="new-password" placeholder="Repeat new password" {...k('again')} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
    </form>
  );
}
