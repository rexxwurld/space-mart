import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
export default function Forgot() {
  const nav = useNavigate(), [step, setStep] = useState(1), [id, setId] = useState(''), [code, setCode] = useState(''), [pw, setPw] = useState(''), [dev, setDev] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const ask = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { const r = await api('/auth/forgot-password', { method: 'POST', body: { identifier: id.trim() } }); setDev(r.devToken || ''); setStep(2); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  const reset = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { await api('/auth/reset-password', { method: 'POST', body: { token: code.trim(), password: pw } }); nav('/login', { replace: true, state: { reset: true } }); } catch (x) { setErr(x.message); setBusy(false); } };
  return step === 1 ? (
    <form onSubmit={ask} className="mx-auto max-w-sm space-y-3 py-6">
      <h1 className="text-lg font-semibold">Forgot your password?</h1>
      <p className="text-sm text-gray-600">Enter your phone or email and we will send you a reset code.</p>
      <input className="input" required placeholder="Phone or email" value={id} onChange={(e) => setId(e.target.value)} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy}>Send code</button>
      <p className="text-center text-sm"><Link className="text-brand underline" to="/login">Back to log in</Link></p>
    </form>
  ) : (
    <form onSubmit={reset} className="mx-auto max-w-sm space-y-3 py-6">
      <h1 className="text-lg font-semibold">Enter your code</h1>
      <p className="text-sm text-gray-600">If an account exists for that phone or email, a code is on its way. It works for one hour.</p>
      {dev && <p className="rounded bg-amber-50 p-2 text-xs text-amber-800">Dev mode code: <span className="font-mono">{dev}</span></p>}
      <input className="input font-mono" required minLength={6} placeholder="Reset code" value={code} onChange={(e) => setCode(e.target.value)} />
      <input className="input" required type="password" minLength={8} placeholder="New password (8+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy}>Set new password</button>
      <button type="button" className="w-full text-sm text-brand underline" onClick={() => setStep(1)}>Send a new code</button>
    </form>
  );
}
