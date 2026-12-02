import { useState } from 'react';
import { statusLabel } from '../format';
// The normal journey of a sub-order. Anything else (declined, cancelled, failed delivery, return, refund, dispute) is shown as an extra row.
const PATH = [['paid', 'Payment received'], ['vendor_confirmed', 'Seller confirmed'], ['ready_for_pickup', 'Ready for pickup'], ['picked_up', 'Picked up by rider'],
  ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered'], ['completed', 'Completed']];
const FINISHED = ['completed', 'cancelled', 'refunded'];
const when = (d) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '');
export default function TrackingTimeline({ sub }) {
  const [open, setOpen] = useState(!FINISHED.includes(sub.status));
  if (sub.status === 'pending_payment') return null;
  const hist = sub.history || [], notes = sub.trackingNotes || [];
  const at = (s) => [...hist].reverse().find((h) => h.status === s)?.at;
  const idx = (s) => PATH.findIndex(([k]) => k === s);
  const reached = Math.max(idx(sub.status), ...hist.map((h) => idx(h.status)));
  const extra = idx(sub.status) < 0 ? sub.status : null;
  return (
    <div className="mt-2 border-t pt-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-xs font-medium text-brand">
        <span>Track this order</span><span>{open ? 'Hide' : 'Show'}</span>
      </button>
      {open && (
        <>
          <ol className="mt-3">
            {PATH.map(([key, label], i) => {
              const done = i <= reached, current = key === sub.status, last = i === PATH.length - 1 && !extra;
              return (
                <li key={key} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className={`h-3 w-3 shrink-0 rounded-full border-2 ${done ? 'border-brand bg-brand' : 'border-gray-300 bg-white'} ${current ? 'ring-4 ring-brand-light' : ''}`} />
                    {!last && <span className={`w-0.5 flex-1 ${i < reached ? 'bg-brand' : 'bg-gray-200'}`} />}
                  </div>
                  <div className="-mt-1 pb-3">
                    <p className={`text-sm ${done ? 'text-gray-900' : 'text-gray-400'} ${current ? 'font-semibold' : ''}`}>{label}</p>
                    {done && at(key) && <p className="text-xs text-gray-500">{when(at(key))}</p>}
                  </div>
                </li>);
            })}
            {extra && (
              <li className="flex gap-3">
                <div className="flex flex-col items-center"><span className="h-3 w-3 shrink-0 rounded-full border-2 border-amber-500 bg-amber-500 ring-4 ring-amber-100" /></div>
                <div className="-mt-1"><p className="text-sm font-semibold text-amber-700">{statusLabel(extra)}</p>{at(extra) && <p className="text-xs text-gray-500">{when(at(extra))}</p>}</div>
              </li>)}
          </ol>
          {notes.length > 0 && (
            <div className="mt-3 space-y-2 rounded-lg bg-gray-50 p-2">
              <p className="text-xs font-medium text-gray-700">Updates from Space Mart</p>
              {[...notes].reverse().map((n, i) => <p key={i} className="text-xs text-gray-700">{n.note}<span className="block text-gray-500">{when(n.at)}</span></p>)}
            </div>)}
        </>)}
    </div>
  );
}
