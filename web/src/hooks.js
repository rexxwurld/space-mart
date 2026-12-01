import { useEffect, useState } from 'react';
import { api } from './api';
// Paginated list loader for the admin screens. Changing the path or query resets to page 1; reload() refetches in place.
export function useList(path, query = {}) {
  const [data, setData] = useState(null), [err, setErr] = useState(''), [page, setPage] = useState(1), [tick, setTick] = useState(0);
  const key = JSON.stringify([path, query]);
  useEffect(() => { setPage(1); }, [key]);
  useEffect(() => { setErr(''); api(path, { query: { ...query, page, limit: 15 } }).then(setData).catch((e) => { setData({ items: [], pages: 0 }); setErr(e.message); }); }, [key, page, tick]); // eslint-disable-line
  return { data, err, page, setPage, reload: () => setTick((t) => t + 1) };
}
export const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const toKobo = (v) => Math.round(Number(v) * 100);
export const isRole = (u, ...r) => !!u && (u.role === 'super_admin' || r.includes(u.role));
// Per-page title and meta description (helps browser tabs, bookmarks and search engines that run JavaScript).
export function useTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | Space Mart` : 'Space Mart';
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
    m.content = (description || 'Shop from trusted vendors across Nigeria on Space Mart.').slice(0, 160);
  }, [title, description]);
}
