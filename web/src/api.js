const BASE = import.meta.env.VITE_API_URL || '/api';
export const tokens = {
  get access() { return localStorage.getItem('sm_token'); },
  get refresh() { return localStorage.getItem('sm_refresh'); },
  set({ token, refreshToken }) { localStorage.setItem('sm_token', token); localStorage.setItem('sm_refresh', refreshToken); },
  clear() { localStorage.removeItem('sm_token'); localStorage.removeItem('sm_refresh'); },
};
let refreshing = null;
async function refresh() { // refresh tokens rotate, so share one in-flight call between parallel 401s
  if (!tokens.refresh) return false;
  refreshing ||= fetch(`${BASE}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: tokens.refresh }) })
    .then(async (r) => { if (!r.ok) { tokens.clear(); return false; } tokens.set(await r.json()); return true; }).catch(() => false).finally(() => { refreshing = null; });
  return refreshing;
}
export async function api(path, { method = 'GET', body, query, retry = true } = {}) {
  const qs = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null)) : '';
  const res = await fetch(`${BASE}${path}${qs}`, { method, headers: { 'Content-Type': 'application/json', ...(tokens.access && { Authorization: `Bearer ${tokens.access}` }) }, body: body ? JSON.stringify(body) : undefined });
  if (res.status === 401 && retry && (await refresh())) return api(path, { method, body, query, retry: false });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || data.message || 'Something went wrong'), { status: res.status });
  return data;
}

// Authenticated file download (CSV exports): fetch with the token, then hand the blob to the browser.
export async function download(path, filename, query) {
  const qs = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v)) : '';
  const call = () => fetch(`${BASE}${path}${qs}`, { headers: { Authorization: `Bearer ${tokens.access}` } });
  let res = await call();
  if (res.status === 401 && (await refresh())) res = await call();
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Download failed');
  const url = URL.createObjectURL(await res.blob()), a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
