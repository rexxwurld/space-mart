import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from './api';
import { useAuth } from './auth';
const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);
const KEY = 'sm_guest_cart';
const readGuest = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
// Guests keep the cart in the browser (display only). On login it is merged into the server cart, which recomputes every price.
export function CartProvider({ children }) {
  const { user, ready } = useAuth();
  const [server, setServer] = useState({ items: [], total: 0 }), [guest, setGuest] = useState(readGuest);
  const saveGuest = (g) => { localStorage.setItem(KEY, JSON.stringify(g)); setGuest(g); };
  const isBuyer = user && user.role === 'buyer';

  const reload = useCallback(() => api('/cart').then(setServer).catch(() => {}), []);
  useEffect(() => {
    if (!ready) return;
    if (!isBuyer) { setServer({ items: [], total: 0 }); return; }
    (async () => {
      for (const g of readGuest()) { try { await api('/cart/items', { method: 'PUT', body: { productId: g.productId, variantId: g.variantId || undefined, qty: g.qty } }); } catch {} }
      localStorage.removeItem(KEY); setGuest([]); reload();
    })();
  }, [ready, isBuyer, reload]);

  const items = isBuyer ? server.items : guest.map((g) => ({ ...g, lineTotal: g.unitPrice * g.qty, available: true }));
  const total = isBuyer ? server.total : items.reduce((s, i) => s + i.lineTotal, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const same = (a, p, v) => a.productId === p && (a.variantId || null) === (v || null);

  const setQty = async (line, qty) => {
    if (isBuyer) { setServer(await api('/cart/items', { method: 'PUT', body: { productId: line.productId, variantId: line.variantId || undefined, qty } })); return; }
    const rest = guest.filter((g) => !same(g, line.productId, line.variantId));
    saveGuest(qty > 0 ? [...rest, { ...line, qty }].sort((a, b) => 0) : rest);
  };
  const add = (product, variant, qty = 1) => {
    const line = { productId: product._id || product.id, variantId: variant ? variant._id : null, title: product.title, slug: product.slug, image: product.images?.[0] || null, variantLabel: variant ? variant.label : null, unitPrice: variant?.price ?? product.price };
    const have = items.find((i) => same(i, line.productId, line.variantId));
    return setQty(have || line, (have ? have.qty : 0) + qty);
  };
  const clear = () => { setServer({ items: [], total: 0 }); saveGuest([]); };
  return <Ctx.Provider value={{ items, total, count, add, setQty, reload, clear }}>{children}</Ctx.Provider>;
}
