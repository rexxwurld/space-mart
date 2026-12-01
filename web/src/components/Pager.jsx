export default function Pager({ list }) {
  const { data, page, setPage } = list;
  if (!data || data.pages <= 1) return null;
  return <div className="flex items-center justify-between pt-1 text-sm"><button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page} / {data.pages}</span><button className="btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button></div>;
}
export const Chips = ({ value, onChange, options }) => (
  <div className="flex gap-1 overflow-x-auto text-sm">{options.map(([v, l]) => <button key={v} onClick={() => onChange(v)} className={`shrink-0 rounded-full border px-3 py-1 ${value === v ? 'border-brand bg-brand-light text-brand' : ''}`}>{l}</button>)}</div>
);
export const Status = ({ list, empty = 'Nothing here.' }) => list.err ? <p className="text-sm text-red-600">{list.err}</p> : !list.data ? <p className="text-sm text-gray-500">Loading…</p> : list.data.items.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">{empty}</p> : null;
