import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../auth';
import { useCart } from '../cart';
export default function Layout({ children }) {
  const { user, logout } = useAuth(), { count } = useCart(), nav = useNavigate(), [q, setQ] = useState('');
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col bg-white shadow-sm">
      <header className="sticky top-0 z-10 bg-brand px-3 py-2 text-white">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-lg font-bold">Space Mart</Link>
          <nav className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm">
            {user ? <><Link to="/orders">Orders</Link><Link to="/wishlist">Saved</Link><Link to="/addresses">Addresses</Link>{user.role === 'vendor' ? <Link to="/vendor" className="font-semibold">My shop</Link> : ['admin_moderator', 'admin_operations', 'super_admin'].includes(user.role) ? <Link to="/admin" className="font-semibold">Admin</Link> : user.role === 'buyer' ? <Link to="/sell">Sell</Link> : null}<button onClick={logout}>Log out</button></> : <Link to="/login">Log in</Link>}
            <Link to="/cart" className="relative">Cart{count > 0 && <span className="ml-1 rounded-full bg-white px-1.5 text-xs font-bold text-brand">{count}</span>}</Link>
          </nav>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}`); }} className="mt-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="w-full rounded-lg px-3 py-2 text-sm text-gray-900 outline-none" />
        </form>
      </header>
      <main className="flex-1 p-3">{children}</main>
      <footer className="border-t p-4 text-center text-xs text-gray-500">© Space Mart</footer>
    </div>
  );
}
