import { NavLink, Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../../auth';
import { isRole } from '../../hooks';
const ADMIN = ['admin_moderator', 'admin_operations', 'super_admin'];
const TABS = [['/admin', 'Overview', 'any', true], ['/admin/applications', 'Applications', 'mod'], ['/admin/products', 'Products', 'mod'], ['/admin/shops', 'Shops', 'mod'], ['/admin/disputes', 'Disputes', 'mod'],
  ['/admin/categories', 'Categories', 'any'], ['/admin/orders', 'Orders', 'ops'], ['/admin/riders', 'Riders', 'ops'], ['/admin/payouts', 'Payouts', 'ops'], ['/admin/coupons', 'Coupons', 'ops'],
  ['/admin/settings', 'Settings', 'any'], ['/admin/users', 'Users', 'super'], ['/admin/audit', 'Audit log', 'super']];
const show = (u, g) => g === 'any' || (g === 'mod' && isRole(u, 'admin_moderator')) || (g === 'ops' && isRole(u, 'admin_operations')) || (g === 'super' && u.role === 'super_admin');
export default function AdminLayout() {
  const { user } = useAuth();
  if (!ADMIN.includes(user?.role)) return <Navigate to="/" replace />;
  return (
    <div className="space-y-3">
      <nav className="flex gap-1 overflow-x-auto border-b pb-1 text-sm">
        {TABS.filter(([, , g]) => show(user, g)).map(([to, label, , end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `shrink-0 rounded-lg px-3 py-1.5 ${isActive ? 'bg-brand text-white' : 'text-gray-600'}`}>{label}</NavLink>)}
      </nav>
      <Outlet />
    </div>
  );
}
