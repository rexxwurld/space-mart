import { useEffect, useState } from 'react';
import { api } from '../../api';
import { naira } from '../../format';
const FLAGS = { high_decline_rate: 'You decline too many orders. Only accept what you can supply.', high_dispute_rate: 'Too many orders end in returns or disputes.', low_rating: 'Your average rating is low. Check product quality and descriptions.' };
const Box = ({ title, b, note }) => (
  <div className="rounded-xl border p-3 text-sm"><p className="font-semibold">{title}</p><p className="text-xs text-gray-500">{note}</p>
    <p className="mt-2 text-xl font-bold">{naira(b.net)}</p>
    <p className="text-xs text-gray-500">{b.count} order{b.count === 1 ? '' : 's'} · sales {naira(b.gross)} − commission {naira(b.commission)}</p></div>
);
export default function Overview() {
  const [e, setE] = useState(null), [p, setP] = useState(null), [err, setErr] = useState('');
  useEffect(() => { api('/vendor/earnings').then(setE).catch((x) => setErr(x.message)); api('/vendor/performance').then(setP).catch(() => {}); }, []);
  if (err) return <p className="text-sm text-red-600">{err}</p>;
  if (!e) return <p className="text-sm text-gray-500">Loading…</p>;
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Box title="Available for payout" b={e.available} note="Delivered and confirmed orders not yet in a payout" />
        <Box title="Pending" b={e.pending} note="Paid orders that are not confirmed by the buyer yet" />
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border p-3"><p className="text-xs text-gray-500">In a payout run ({e.inPayout.count})</p><p className="font-bold">{naira(e.inPayout.net)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-xs text-gray-500">Paid out so far</p><p className="font-bold">{naira(e.paidOutNet)}</p></div>
      </div>
      {p && <div className="rounded-xl border p-3 text-sm"><p className="font-semibold">Last {p.windowDays} days</p>
        <p className="text-gray-600">{p.orders} orders · declined {(p.declineRate * 100).toFixed(0)}% · returns/disputes {(p.problemRate * 100).toFixed(0)}%{p.rating?.count > 0 && ` · rating ★ ${p.rating.avg.toFixed(1)} (${p.rating.count})`}</p>
        {p.flags.map((fl) => <p key={fl} className="mt-1 rounded bg-amber-50 p-2 text-amber-800">{FLAGS[fl] || fl}</p>)}</div>}
    </div>
  );
}
