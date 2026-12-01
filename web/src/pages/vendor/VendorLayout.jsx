import { NavLink, Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../../auth';
const tabs = [['/vendor', 'Overview', true], ['/vendor/orders', 'Orders'], ['/vendor/products', 'Products'], ['/vendor/payouts', 'Payouts'], ['/vendor/shop', 'Shop']];
export default function VendorLayout() {
  const { user } = useAuth();
  if (user?.role !== 'vendor') return <Navigate to="/sell" replace />;
  return (
    <div className="space-y-3">
      <nav className="flex gap-1 overflow-x-auto border-b pb-1 text-sm">
        {tabs.map(([to, label, end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `shrink-0 rounded-lg px-3 py-1.5 ${isActive ? 'bg-brand text-white' : 'text-gray-600'}`}>{label}</NavLink>)}
      </nav>
      <Outlet />
    </div>
  );
}
