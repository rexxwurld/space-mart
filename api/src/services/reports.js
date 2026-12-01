// Pure helpers for CSV reports.
const parseRange = (from, to, now = new Date()) => {
  const d = (v, end) => { if (v === undefined) return null; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw Object.assign(new Error('Dates must look like 2026-11-30'), { status: 400 }); const x = new Date(v + (end ? 'T23:59:59.999Z' : 'T00:00:00.000Z')); if (isNaN(x)) throw Object.assign(new Error('Invalid date'), { status: 400 }); return x; };
  const start = d(from, false) || new Date(now.getTime() - 30 * 86400000), end = d(to, true) || now;
  if (start > end) throw Object.assign(new Error('"from" must be before "to"'), { status: 400 });
  if (end - start > 366 * 86400000) throw Object.assign(new Error('Range is limited to one year'), { status: 400 });
  return { start, end };
};
module.exports = { parseRange };
