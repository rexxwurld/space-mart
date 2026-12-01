import { useState } from 'react';
import { api } from '../../api';
import { useList, fmtDate } from '../../hooks';
import Pager, { Chips, Status } from '../../components/Pager';
export default function Applications() {
  const [status, setStatus] = useState('pending'), list = useList('/admin/applications', { status }), [open, setOpen] = useState(null), [notes, setNotes] = useState(''), [err, setErr] = useState('');
  const decide = async (id, decision) => {
    setErr('');
    try { await api(`/admin/applications/${id}/decision`, { method: 'POST', body: { decision, ...(notes.trim() && { notes: notes.trim() }) } }); setOpen(null); setNotes(''); list.reload(); } catch (e) { setErr(e.message); }
  };
  return (
    <div className="space-y-3">
      <Chips value={status} onChange={setStatus} options={[['pending', 'Pending'], ['needs_info', 'Needs info'], ['approved', 'Approved'], ['rejected', 'Rejected']]} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <Status list={list} empty="No applications here." />
      {list.data?.items.map((a) => (
        <div key={a._id} className="rounded-xl border p-3 text-sm">
          <div className="flex justify-between gap-2"><div><p className="font-semibold">{a.businessName}</p><p className="text-xs text-gray-500">{a.user?.name} · {a.user?.phone} · {fmtDate(a.createdAt)}</p><p className="text-xs text-gray-500">{a.categories.map((c) => c.name).join(', ')} · {a.location}</p></div>
            <button className="shrink-0 text-xs text-brand" onClick={() => { setOpen(open === a._id ? null : a._id); setNotes(''); }}>{open === a._id ? 'Close' : 'Review'}</button></div>
          {open === a._id && (
            <div className="mt-2 space-y-2 border-t pt-2">
              {a.description && <p>{a.description}</p>}
              <p className="text-xs text-gray-600">Business phone: {a.contactPhone || 'none'} · WhatsApp: {a.whatsapp || 'none'}</p>
              {a.socialLinks?.length > 0 && <p className="break-all text-xs">{a.socialLinks.map((l) => <a key={l} href={l} target="_blank" rel="noreferrer" className="mr-2 text-brand underline">{l}</a>)}</p>}
              <div className="text-xs">Documents: {a.documents?.length ? a.documents.map((d, i) => <a key={i} href={d.url} target="_blank" rel="noreferrer" className="mr-2 text-brand underline">{d.type} {i + 1}</a>) : 'none'}
                <p className="text-gray-500">ID files are private. If a link does not open, view the file in the Cloudinary console.</p></div>
              {a.reviewNotes && <p className="rounded bg-gray-50 p-2 text-xs">Previous note: {a.reviewNotes}</p>}
              {['pending', 'needs_info'].includes(a.status) && <>
                <textarea className="input" rows={2} maxLength={500} placeholder="Note to the applicant (required to reject or ask for more info)" value={notes} onChange={(e) => setNotes(e.target.value)} />
                <div className="flex gap-2"><button className="btn flex-1" onClick={() => decide(a._id, 'approve')}>Approve</button><button className="btn-ghost flex-1" disabled={!notes.trim()} onClick={() => decide(a._id, 'needs_info')}>Need more info</button><button className="btn-ghost flex-1 !text-red-600" disabled={!notes.trim()} onClick={() => decide(a._id, 'reject')}>Reject</button></div></>}
            </div>)}
        </div>))}
      <Pager list={list} />
    </div>
  );
}
