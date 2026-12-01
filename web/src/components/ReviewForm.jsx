import { useState } from 'react';
import { api } from '../api';
export default function ReviewForm({ subOrderId, productId, onDone }) {
  const [rating, setRating] = useState(0), [comment, setComment] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault(); if (!rating) return setErr('Pick a star rating.');
    setBusy(true); setErr('');
    try { await api('/reviews', { method: 'POST', body: { subOrderId, productId, rating, ...(comment.trim() && { comment: comment.trim() }) } }); onDone('Thanks for your review.'); }
    catch (x) { setErr(x.status === 409 ? 'You have already reviewed this item.' : x.message); setBusy(false); }
  };
  return (
    <form onSubmit={send} className="mt-2 space-y-2 rounded-lg bg-gray-50 p-2">
      <div className="flex gap-1 text-2xl">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-label={`${n} stars`} onClick={() => setRating(n)} className={n <= rating ? 'text-amber-500' : 'text-gray-300'}>★</button>)}</div>
      <textarea className="input" rows={2} maxLength={1000} placeholder="Say a little about it (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      {err && <p className="text-xs text-red-600">{err}</p>}
      <div className="flex gap-2"><button className="btn flex-1" disabled={busy}>Submit review</button><button type="button" className="btn-ghost flex-1" onClick={() => onDone('')}>Cancel</button></div>
    </form>
  );
}
