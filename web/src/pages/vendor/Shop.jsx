import { useEffect, useState } from 'react';
import { api } from '../../api';
import ImageUploader from '../../components/ImageUploader';
export default function Shop() {
  const [f, setF] = useState(null), [msg, setMsg] = useState(''), [err, setErr] = useState('');
  const [bank, setBank] = useState({ bankName: '', accountName: '', accountNumber: '' }), [bankMsg, setBankMsg] = useState(''), [bankErr, setBankErr] = useState('');
  useEffect(() => { api('/vendor/shop').then((s) => setF({ name: s.name, description: s.description || '', location: s.location || '', campusTag: s.campusTag || '', logo: s.logo ? [s.logo] : [], banner: s.banner ? [s.banner] : [], returns: s.policies?.returns || '', delivery: s.policies?.delivery || '' })).catch((e) => setErr(e.message)); }, []);
  if (!f) return <p className="text-sm text-gray-500">{err || 'Loading…'}</p>;
  const k = (n) => ({ value: f[n], onChange: (e) => setF({ ...f, [n]: e.target.value }) });
  const save = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    try { await api('/vendor/shop', { method: 'PUT', body: { description: f.description, location: f.location, campusTag: f.campusTag, ...(f.logo[0] && { logo: f.logo[0] }), ...(f.banner[0] && { banner: f.banner[0] }), policies: { returns: f.returns, delivery: f.delivery } } }); setMsg('Shop saved.'); } catch (x) { setErr(x.message); }
  };
  const saveBank = async (e) => {
    e.preventDefault(); setBankErr(''); setBankMsg('');
    try { const r = await api('/vendor/payout-account', { method: 'PUT', body: bank }); setBankMsg(`Saved. Payouts go to ${r.bankName}, account ${r.accountNumber}.`); setBank({ bankName: '', accountName: '', accountNumber: '' }); } catch (x) { setBankErr(x.message); }
  };
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <form onSubmit={save} className="space-y-3">
        <h1 className="text-lg font-semibold">{f.name}</h1>
        <div className="flex gap-4"><div><p className="mb-1 text-sm font-medium">Logo</p><ImageUploader purpose="shop" max={1} value={f.logo} onChange={(logo) => setF({ ...f, logo })} /></div><div><p className="mb-1 text-sm font-medium">Banner</p><ImageUploader purpose="shop" max={1} value={f.banner} onChange={(banner) => setF({ ...f, banner })} /></div></div>
        <textarea className="input" rows={3} maxLength={1000} placeholder="About your shop" {...k('description')} />
        <input className="input" placeholder="Location" {...k('location')} />
        <input className="input" maxLength={60} placeholder="Campus / community tag (optional)" {...k('campusTag')} />
        <textarea className="input" rows={2} maxLength={500} placeholder="Returns policy" {...k('returns')} />
        <textarea className="input" rows={2} maxLength={500} placeholder="Delivery times" {...k('delivery')} />
        {err && <p className="text-sm text-red-600">{err}</p>}{msg && <p className="text-sm text-green-700">{msg}</p>}
        <button className="btn w-full">Save shop</button>
      </form>
      <form onSubmit={saveBank} className="space-y-3 border-t pt-4">
        <h2 className="font-semibold">Payout account</h2>
        <p className="text-xs text-gray-500">Your earnings are paid here by bank transfer. For safety the saved number is never shown in full, so enter all details again to change it.</p>
        <input className="input" required placeholder="Bank name" value={bank.bankName} onChange={(e) => setBank({ ...bank, bankName: e.target.value })} />
        <input className="input" required placeholder="Account name" value={bank.accountName} onChange={(e) => setBank({ ...bank, accountName: e.target.value })} />
        <input className="input" required inputMode="numeric" pattern="\d{10}" maxLength={10} placeholder="Account number (10 digits)" value={bank.accountNumber} onChange={(e) => setBank({ ...bank, accountNumber: e.target.value.replace(/\D/g, '') })} />
        {bankErr && <p className="text-sm text-red-600">{bankErr}</p>}{bankMsg && <p className="text-sm text-green-700">{bankMsg}</p>}
        <button className="btn w-full">Save payout account</button>
      </form>
    </div>
  );
}
