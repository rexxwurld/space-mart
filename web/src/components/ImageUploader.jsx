import { useState } from 'react';
import { uploadFile } from '../upload';
import { img } from '../format';
// value: array of URLs. purpose: product | shop | document. max: how many files are allowed.
export default function ImageUploader({ value, onChange, purpose = 'product', max = 8, accept = 'image/jpeg,image/png,image/webp' }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const pick = async (e) => {
    const files = [...e.target.files].slice(0, max - value.length); e.target.value = '';
    if (!files.length) return;
    setBusy(true); setErr('');
    try { const urls = []; for (const f of files) urls.push(await uploadFile(f, purpose)); onChange([...value, ...urls]); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {value.map((u, i) => (
          <div key={u} className="relative h-20 w-20 overflow-hidden rounded-lg border bg-gray-100">
            {/\.pdf($|\?)/i.test(u) ? <span className="flex h-full items-center justify-center text-xs">PDF</span> : purpose === 'document' ? <span className="flex h-full items-center justify-center p-1 text-center text-xs">Uploaded</span> : <img src={img(u, 160)} alt="" className="h-full w-full object-cover" />}
            <button type="button" aria-label="Remove" onClick={() => onChange(value.filter((_, n) => n !== i))} className="absolute right-0 top-0 rounded-bl bg-black/60 px-1.5 text-xs text-white">×</button>
          </div>
        ))}
        {value.length < max && <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed text-2xl text-gray-400">{busy ? <span className="text-xs">…</span> : '+'}<input type="file" hidden multiple={max - value.length > 1} accept={accept} onChange={pick} disabled={busy} /></label>}
      </div>
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}
