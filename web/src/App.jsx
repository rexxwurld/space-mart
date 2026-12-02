import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import { useAuth } from './auth';
const page = (p) => lazy(() => import(`./pages/${p}.jsx`)); // each page is its own chunk, so first load stays small on slow data
const vpage = (p) => lazy(() => import(`./pages/vendor/${p}.jsx`));
const VendorLayout = vpage('VendorLayout'), VOverview = vpage('Overview'), VOrders = vpage('Orders'), VProducts = vpage('Products'), VProductForm = vpage('ProductForm'), VPayouts = vpage('Payouts'), VShop = vpage('Shop');
const apage = (p) => lazy(() => import(`./pages/admin/${p}.jsx`));
const AdminLayout = apage('AdminLayout'), AOverview = apage('Overview'), AApplications = apage('Applications'), AProducts = apage('Products'), AShops = apage('Shops'), ADisputes = apage('Disputes'), ACategories = apage('Categories'),
  AOrders = apage('Orders'), ARiders = apage('Riders'), APayouts = apage('Payouts'), ACoupons = apage('Coupons'), ASettings = apage('Settings'), AUsers = apage('Users'), AAudit = apage('Audit');
const Home = page('Home'), Catalog = page('Catalog'), Product = page('Product'), Cart = page('Cart'), Checkout = page('Checkout'),
  Orders = page('Orders'), OrderDetail = page('OrderDetail'), Addresses = page('Addresses'), Apply = page('Apply'), Forgot = page('Forgot'), Shop = page('Shop'), Wishlist = page('Wishlist'), Login = page('Login'), Register = page('Register'), Password = page('Password');
function Private({ children }) {
  const { user, ready } = useAuth(), loc = useLocation();
  if (!ready) return <p className="p-6 text-center text-sm text-gray-500">Loading…</p>;
  return user ? children : <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
}
export default function App() {
  return (
    <Layout>
      <Suspense fallback={<p className="p-6 text-center text-sm text-gray-500">Loading…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Catalog />} />
          <Route path="/category/:slug" element={<Catalog />} />
          <Route path="/shop/:shop" element={<Shop />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Private><Checkout /></Private>} />
          <Route path="/orders" element={<Private><Orders /></Private>} />
          <Route path="/orders/:ref" element={<Private><OrderDetail /></Private>} />
          <Route path="/addresses" element={<Private><Addresses /></Private>} />
          <Route path="/account/password" element={<Private><Password /></Private>} />
          <Route path="/wishlist" element={<Private><Wishlist /></Private>} />
          <Route path="/sell" element={<Private><Apply /></Private>} />
          <Route path="/vendor" element={<Private><VendorLayout /></Private>}>
            <Route index element={<VOverview />} /><Route path="orders" element={<VOrders />} /><Route path="products" element={<VProducts />} />
            <Route path="products/new" element={<VProductForm />} /><Route path="products/:id" element={<VProductForm />} /><Route path="payouts" element={<VPayouts />} /><Route path="shop" element={<VShop />} />
          </Route>
          <Route path="/admin" element={<Private><AdminLayout /></Private>}>
            <Route index element={<AOverview />} /><Route path="applications" element={<AApplications />} /><Route path="products" element={<AProducts />} /><Route path="shops" element={<AShops />} /><Route path="disputes" element={<ADisputes />} />
            <Route path="categories" element={<ACategories />} /><Route path="orders" element={<AOrders />} /><Route path="riders" element={<ARiders />} /><Route path="payouts" element={<APayouts />} /><Route path="coupons" element={<ACoupons />} />
            <Route path="settings" element={<ASettings />} /><Route path="users" element={<AUsers />} /><Route path="audit" element={<AAudit />} />
          </Route>
          <Route path="/forgot-password" element={<Forgot />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<p className="p-10 text-center text-gray-500">Page not found.</p>} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
