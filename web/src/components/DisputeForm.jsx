import { useState } from 'react';
import { api } from '../api';
export default function DisputeForm({ subOrderId, onDone }) {
  const [type, setType] = useState('return'), [reason, setReason] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await api(`/orders/suborders/${subOrderId}/dispute`, { method: 'POST', body: { type, reason: reason.trim() } }); onDone('Your request was sent. A moderator will review it.'); }
    catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <form onSubmit={send} className="mt-2 space-y-2 rounded-lg bg-gray-50 p-2">
      <select className="input" value={type} onChange={(e) => setType(e.target.value)}><option value="return">I want to return this</option><option value="dispute">Something is wrong (not as described, damaged…)</option></select>
      <textarea className="input" rows={3} required minLength={10} maxLength={500} placeholder="Tell us what happened (at least 10 characters)" value={reason} onChange={(e) => setReason(e.target.value)} />
      <p className="text-xs text-gray-500">This pauses the automatic order confirmation while we look into it.</p>
      {err && <p className="text-xs text-red-600">{err}</p>}
      <div className="flex gap-2"><button className="btn flex-1" disabled={busy || reason.trim().length < 10}>Send request</button><button type="button" className="btn-ghost flex-1" onClick={() => onDone('')}>Cancel</button></div>
    </form>
  );
}
