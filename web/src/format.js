// Money is integer kobo everywhere; format only at the edge.
export const naira = (kobo) => '₦' + (Number(kobo || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 });
export const statusLabel = (s) => String(s || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
// Cloudinary auto-compression/resizing; other hosts are left untouched.
export const img = (url, w = 400) => (url && url.includes('/upload/') ? url.replace('/upload/', `/upload/f_auto,q_auto,w_${w}/`) : url);
