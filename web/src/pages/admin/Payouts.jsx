import { useState } from 'react';
import { api, download } from '../../api';
import { useList, fmtDate } from '../../hooks';
import Pager, { Chips, Status } from '../../components/Pager';
import { naira, statusLabel } from '../../format';
const SKIP = { no_payout_account: 'no payout account', below_minimum: 'below the minimum', shop_not_found: 'shop not found' };
const last4 = (n) => '******' + String(n || '').slice(-4);
export default function Payouts() {
  const [status, setStatus] = useState('pending'), list = useList('/ops/payouts', { status }), [plan, setPlan] = useState(null), [ref, setRef] = useState({}), [err, setErr] = useState(''), [msg, setMsg] = useState('');
  const guard = async (fn, ok) => { setErr(''); setMsg(''); try { await fn(); if (ok) setMsg(ok); list.reload(); } catch (e) { setErr(e.message); } };
  const preview = () => guard(async () => setPlan(await api('/ops/payouts/eligible')));
  const run = () => { if (!window.confirm('Create payouts for all eligible shops? Orders are claimed immediately and cannot be paid twice.')) return; guard(async () => { const r = await api('/ops/payouts/run', { method: 'POST' }); setPlan(null); setStatus('pending'); setMsg(`${r.created.length} payout(s) created${r.skipped.length ? `, ${r.skipped.length} shop(s) skipped` : ''}.`); }); };
  const set = (p, to) => { if (to === 'cancelled' && !window.confirm('Cancel this payout? Its orders become eligible again.')) return; guard(() => api(`/ops/payouts/${p._id}`, { method: 'PATCH', body: { status: to, ...(to === 'paid' && { reference: (ref[p._id] || '').trim() }) } })); };
  const total = plan?.payouts.reduce((n, p) => n + p.net, 0) || 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2"><button className="btn" onClick={preview}>Preview next run</button><button className="btn-ghost" onClick={() => download('/ops/payouts/export.csv', 'payouts.csv', { status: 'pending' }).catch((e) => setErr(e.message))}>Export pending (CSV)</button></div>
      {err && <p className="text-sm text-red-600">{err}</p>}{msg && <p className="text-sm text-green-700">{msg}</p>}
      {plan && <div className="rounded-xl border bg-gray-50 p-3 text-sm">
        <p className="font-semibold">{plan.payouts.length} payout(s) ready · {naira(total)} in total</p>
        {plan.payouts.map((p) => <p key={p.shop} className="text-xs text-gray-600">{p.account.accountName} · {p.account.bankName} {last4(p.account.accountNumber)} · {p.subOrders.length} orders · {naira(p.net)}</p>)}
        {plan.skipped.length > 0 && <p className="mt-1 text-xs text-amber-700">Skipped: {plan.skipped.map((s) => SKIP[s.reason] || s.reason).join(', ')}. Vendors must add a payout account.</p>}
        <div className="mt-2 flex gap-2"><button className="btn flex-1" disabled={!plan.payouts.length} onClick={run}>Create payouts</button><button className="btn-ghost flex-1" onClick={() => setPlan(null)}>Close</button></div></div>}
      <Chips value={status} onChange={setStatus} options={[['pending', 'To pay'], ['processing', 'Processing'], ['paid', 'Paid'], ['cancelled', 'Cancelled'], ['', 'All']]} />
      <Status list={list} empty="No payouts here." />
      {list.data?.items.map((p) => (
        <div key={p._id} className="rounded-xl border p-3 text-sm">
          <div className="flex justify-between"><span className="font-semibold">{p.shop?.name}</span><span className="text-lg font-bold">{naira(p.net)}</span></div>
          <p className="text-xs text-gray-500">{statusLabel(p.status)} · {p.subOrders?.length || 0} orders · sales {naira(p.gross)} − commission {naira(p.commission)} · {fmtDate(p.createdAt)}</p>
          <p className="mt-1 text-xs">{p.account?.accountName} · {p.account?.bankName} · <span className="select-all font-mono">{p.account?.accountNumber}</span></p>
          {p.status === 'paid' && <p className="text-xs text-green-700">Paid {fmtDate(p.paidAt)} · Ref {p.reference}</p>}
          {['pending', 'processing'].includes(p.status) && <div className="mt-2 space-y-2">
            <div className="flex gap-2"><input className="input" placeholder="Bank transfer reference" value={ref[p._id] || ''} onChange={(e) => setRef({ ...ref, [p._id]: e.target.value })} /><button className="btn shrink-0" disabled={(ref[p._id] || '').trim().length < 3} onClick={() => set(p, 'paid')}>Mark paid</button></div>
            <div className="flex gap-4 text-xs">{p.status === 'pending' && <button className="text-brand" onClick={() => set(p, 'processing')}>Mark processing</button>}<button className="text-red-600" onClick={() => set(p, 'cancelled')}>Cancel payout</button></div></div>}
        </div>))}
      <Pager list={list} />
    </div>
  );
}
