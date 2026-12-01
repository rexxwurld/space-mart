import { api } from './api';
// Direct, signed upload to Cloudinary. The API signs the request; the file never passes through our server.
export async function uploadFile(file, purpose) {
  const sig = await api('/uploads/sign', { method: 'POST', body: { purpose } });
  if (file.size > sig.maxBytes) throw new Error(`File is too large (max ${Math.round(sig.maxBytes / 1e6)} MB)`);
  const fd = new FormData();
  Object.entries(sig.params).forEach(([k, v]) => fd.append(k, v));
  fd.append('api_key', sig.apiKey); fd.append('signature', sig.signature); fd.append('file', file);
  const res = await fetch(sig.uploadUrl, { method: 'POST', body: fd }), data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || 'Upload failed');
  return data.secure_url;
}
