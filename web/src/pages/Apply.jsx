import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import ImageUploader from '../components/ImageUploader';
import { statusLabel } from '../format';
const blank = { businessName: '', categories: [], description: '', location: '', contactPhone: '', whatsapp: '', social: '', documents: [] };
export default function Apply() {
  const { user, refreshUser } = useAuth();
  const [cats, setCats] = useState([]), [apps, setApps] = useState(null), [f, setF] = useState(blank), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(false);
  const load = () => api('/applications/mine').then(setApps).catch(() => setApps([]));
  useEffect(() => { api('/catalog/categories').then((c) => setCats(c.filter((x) => !x.parent))); load(); if (user?.role === 'buyer') refreshUser().catch(() => {}); }, []); // eslint-disable-line
  if (user?.role === 'vendor') return <div className="py-12 text-center"><p>Your shop is approved.</p><Link className="btn mt-4" to="/vendor">Open vendor portal</Link></div>;
  if (!apps) return <p className="text-sm text-gray-500">Loading…</p>;
  const last = apps[0], editing = last?.status === 'needs_info', open = last && ['pending', 'needs_info'].includes(last.status);
  const k = (n) => ({ value: f[n], onChange: (e) => setF({ ...f, [n]: e.target.value }) });
  const toggle = (id) => setF({ ...f, categories: f.categories.includes(id) ? f.categories.filter((c) => c !== id) : [...f.categories, id] });
  const startEdit = () => setF({ businessName: last.businessName, categories: last.categories.map(String), description: last.description || '', location: last.location || '', contactPhone: last.contactPhone || '', whatsapp: last.whatsapp || '', social: (last.socialLinks || []).join('\n'), documents: last.documents || [] });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!f.categories.length) return setErr('Choose at least one category.');
    if (!f.documents.some((d) => d.type === 'id')) return setErr('Upload a valid ID so we can verify you.');
    const body = { businessName: f.businessName.trim(), categories: f.categories, location: f.location.trim(), documents: f.documents,
      ...(f.description.trim() && { description: f.description.trim() }), ...(f.contactPhone && { contactPhone: f.contactPhone }), ...(f.whatsapp && { whatsapp: f.whatsapp }),
      socialLinks: f.social.split('\n').map((s) => s.trim()).filter(Boolean) };
    setBusy(true);
    try { await api(editing ? `/applications/${last._id}` : '/applications', { method: editing ? 'PUT' : 'POST', body }); setSent(true); setF(blank); await load(); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const docs = (type) => f.documents.filter((d) => d.type === type).map((d) => d.url);
  const setDocs = (type, urls) => setF({ ...f, documents: [...f.documents.filter((d) => d.type !== type), ...urls.map((url) => ({ url, type }))] });

  if (open && !(editing && f.businessName)) return (
    <div className="mx-auto max-w-md space-y-3 py-6 text-sm">
      <h1 className="text-lg font-semibold">Your shop application</h1>
      <p className="rounded-xl bg-gray-50 p-3"><span className="font-semibold">{last.businessName}</span><br />Status: {statusLabel(last.status)}{sent && ' (submitted)'}</p>
      {editing ? <><p className="text-gray-700">We need a bit more information{last.reviewNotes ? `: ${last.reviewNotes}` : '.'}</p><button className="btn w-full" onClick={startEdit}>Update and resubmit</button></> : <p className="text-gray-600">We will notify you once a moderator has reviewed it.</p>}
    </div>);
  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-3 py-4">
      <h1 className="text-lg font-semibold">{editing ? 'Update your application' : 'Open a shop on Space Mart'}</h1>
      {last?.status === 'rejected' && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">Your last application was not approved{last.reviewNotes ? `: ${last.reviewNotes}` : '.'} You can apply again.</p>}
      <input className="input" required placeholder="Business / shop name" {...k('businessName')} />
      <div><p className="mb-1 text-sm font-medium">What will you sell?</p><div className="flex flex-wrap gap-2">{cats.map((c) => <button type="button" key={c._id} onClick={() => toggle(c._id)} className={`rounded-full border px-3 py-1.5 text-sm ${f.categories.includes(c._id) ? 'border-brand bg-brand-light text-brand' : ''}`}>{c.name}</button>)}</div></div>
      <textarea className="input" rows={3} maxLength={1000} placeholder="Describe your business" {...k('description')} />
      <input className="input" required placeholder="Location (city / campus)" {...k('location')} />
      <input className="input" inputMode="tel" placeholder="Business phone (optional)" {...k('contactPhone')} />
      <input className="input" inputMode="tel" placeholder="WhatsApp number (optional)" {...k('whatsapp')} />
      <textarea className="input" rows={2} placeholder="Social media links, one per line (optional)" {...k('social')} />
      <div><p className="mb-1 text-sm font-medium">Valid ID (required)</p><ImageUploader purpose="document" max={1} accept="image/jpeg,image/png,image/webp,application/pdf" value={docs('id')} onChange={(u) => setDocs('id', u)} /></div>
      <div><p className="mb-1 text-sm font-medium">Business document (optional)</p><ImageUploader purpose="document" max={2} accept="image/jpeg,image/png,image/webp,application/pdf" value={docs('business')} onChange={(u) => setDocs('business', u)} /></div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}</button>
      <p className="text-xs text-gray-500">Your ID is stored and saved privately based on our policy for security and only reviewed by Space Mart staff.</p>
    </form>
  );
}
