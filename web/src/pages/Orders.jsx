import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { naira, statusLabel } from '../format';
export default function Orders() {
  const [list, setList] = useState(null);
  useEffect(() => { api('/orders').then(setList).catch(() => setList([])); }, []);
  if (!list) return <p className="text-sm text-gray-500">Loading…</p>;
  if (!list.length) return <p className="py-10 text-center text-gray-500">No orders yet.</p>;
  return <div className="space-y-2">{list.map((o) => (
    <Link key={o.orderNumber} to={`/orders/${o.orderNumber}`} className="flex items-center justify-between rounded-xl border p-3 text-sm">
      <div><p className="font-semibold">{o.orderNumber}</p><p className="text-xs text-gray-500">{new Date(o.createdAt).toLocaleDateString('en-NG')}</p></div>
      <div className="text-right"><p>{naira(o.total)}</p><p className={`text-xs ${o.paid ? 'text-green-700' : 'text-amber-600'}`}>{o.paid ? 'Paid' : 'Awaiting payment'}</p></div>
    </Link>))}</div>;
}
