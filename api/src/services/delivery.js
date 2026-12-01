// Picks the delivery zone for an address: an area match beats a state-wide zone.
const norm = (s) => String(s || '').trim().toLowerCase();
function pickZone(zones, { state, area }) {
  const active = zones.filter((z) => z.active !== false);
  const inState = (z) => !(z.states || []).length || z.states.some((s) => norm(s) === norm(state));
  return active.find((z) => (z.areas || []).some((a) => norm(a) === norm(area)) && inState(z))
    || active.find((z) => !(z.areas || []).length && (z.states || []).some((s) => norm(s) === norm(state))) || null;
}
module.exports = { pickZone };
