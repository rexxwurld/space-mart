import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import { useCart } from '../cart';

const ADMIN = ['admin_moderator', 'admin_operations', 'super_admin'];

export default function Layout({ children }) {
  const { user, logout } = useAuth(), { count } = useCart(), nav = useNavigate(), { pathname } = useLocation();
  const [q, setQ] = useState(''), [open, setOpen] = useState(false);

  // Close the menu after navigating, and on Escape.
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const links = user
    ? [['/orders', 'Orders'], ['/wishlist', 'Saved'], ['/addresses', 'Addresses'], ['/account/password', 'Password'],
      user.role === 'vendor' ? ['/vendor', 'My shop'] : ADMIN.includes(user.role) ? ['/admin', 'Admin'] : user.role === 'buyer' ? ['/sell', 'Sell'] : null].filter(Boolean)
    : [['/login', 'Log in']];

  const desktopLink = ({ isActive }) => `rounded px-1 py-0.5 ${isActive ? 'font-semibold underline underline-offset-4' : 'hover:underline'}`;
  const mobileLink = ({ isActive }) => `block px-4 py-3 text-sm ${isActive ? 'bg-brand-light font-semibold text-brand' : 'text-gray-800'}`;

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col bg-white shadow-sm">
      <header className="sticky top-0 z-20 bg-brand px-3 py-2 text-white">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-lg font-bold">Space Mart</Link>

          <div className="flex items-center gap-3 text-sm">
            {/* Desktop nav */}
            <nav aria-label="Main" className="hidden items-center gap-4 md:flex">
              {links.map(([to, label]) => <NavLink key={to} to={to} className={desktopLink}>{label}</NavLink>)}
              {user && <button onClick={logout} className="hover:underline">Log out</button>}
            </nav>

            <Link to="/cart" className="relative flex items-center">
              Cart{count > 0 && <span className="ml-1 rounded-full bg-white px-1.5 text-xs font-bold text-brand">{count}</span>}
            </Link>

            {/* Hamburger (mobile) */}
            <button
              type="button"
              className="rounded p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white md:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}`); }} className="mt-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="w-full rounded-lg px-3 py-2 text-sm text-gray-900 outline-none" />
        </form>

        {/* Mobile menu: dropdown under the header, with a backdrop that closes it */}
        {open && (
          <nav id="mobile-menu" aria-label="Main" className="absolute inset-x-0 top-full divide-y overflow-hidden bg-white shadow-lg md:hidden">
              {links.map(([to, label]) => <NavLink key={to} to={to} className={mobileLink}>{label}</NavLink>)}
              {user && <button onClick={() => { setOpen(false); logout(); }} className="block w-full px-4 py-3 text-left text-sm text-gray-800">Log out</button>}
          </nav>
        )}
      </header>
      {open && <button type="button" aria-label="Close menu" tabIndex={-1} className="fixed inset-0 z-10 cursor-default bg-black/30 md:hidden" onClick={() => setOpen(false)} />}

      <main className="flex-1 p-3">{children}</main>
      <footer className="border-t p-4 text-center text-xs text-gray-500">© Space Mart</footer>
    </div>
  );
}
