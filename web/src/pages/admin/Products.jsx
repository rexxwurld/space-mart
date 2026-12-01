import { useState } from 'react';
import { api } from '../../api';
import { useList } from '../../hooks';
import Pager, { Status } from '../../components/Pager';
import { naira, img } from '../../format';
export default function Products() {
  const list = useList('/admin/products', { status: 'pending_review' }), [rej, setRej] = useState(null), [reason, setReason] = useState(''), [err, setErr] = useState('');
  const decide = async (id, decision) => {
    setErr('');
    try { await api(`/admin/products/${id}/decision`, { method: 'POST', body: { decision, ...(decision === 'reject' && { reason: reason.trim() }) } }); setRej(null); setReason(''); list.reload(); } catch (e) { setErr(e.message); }
  };
  return (
    <div className="space-y-3">
      <h1 className="font-semibold">Products awaiting review</h1>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <Status list={list} empty="Nothing waiting. All caught up." />
      {list.data?.items.map((p) => (
        <div key={p._id} className="rounded-xl border p-3 text-sm">
          <div className="flex gap-3">
            <div className="flex w-24 shrink-0 flex-wrap gap-1">{p.images?.slice(0, 4).map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={img(u, 100)} alt="" loading="lazy" className="h-11 w-11 rounded object-cover" /></a>)}</div>
            <div className="flex-1"><p className="font-semibold">{p.title}</p><p className="text-xs text-gray-500">{p.shop?.name} · {p.category?.name}</p><p className="font-medium">{naira(p.price)}{p.compareAtPrice && <span className="ml-2 text-xs text-gray-400 line-through">{naira(p.compareAtPrice)}</span>}</p>
              {p.variants?.length > 0 && <p className="text-xs text-gray-500">Options: {p.variants.map((v) => `${v.label}${v.price ? ` ${naira(v.price)}` : ''} (${v.stock})`).join(', ')}</p>}</div>
          </div>
          {p.description && <p className="mt-2 whitespace-pre-line text-gray-700">{p.description}</p>}
          {rej === p._id ? (
            <div className="mt-2 space-y-2"><input className="input" placeholder="Reason shown to the vendor (required)" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
              <div className="flex gap-2"><button className="btn flex-1" disabled={!reason.trim()} onClick={() => decide(p._id, 'reject')}>Reject product</button><button className="btn-ghost flex-1" onClick={() => setRej(null)}>Back</button></div></div>
          ) : <div className="mt-2 flex gap-2"><button className="btn flex-1" onClick={() => decide(p._id, 'approve')}>Approve</button><button className="btn-ghost flex-1" onClick={() => { setRej(p._id); setReason(''); }}>Reject</button></div>}
        </div>))}
      <Pager list={list} />
    </div>
  );
}
