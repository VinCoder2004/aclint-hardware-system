import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Storefront from './pages/Storefront'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderTracking, { OrderConfirmation } from './pages/OrderTracking'
import AdminLogin from './pages/AdminLogin'
import AdminLayout from './components/AdminLayout'
import { AdminDashboard, AdminProducts, AdminOrders, AdminCustomers, AdminInventory, AdminReports, AdminUsers, AdminSettings } from './pages/admin/AdminPages'

function RequireAdmin({ roles }) {
  const { user, profile, loading } = useAuth()
  if (loading) return <div className="app-loading">Loading IronStock…</div>
  if (!user) return <Navigate to="/admin/login" replace />
  if (profile?.is_active === false || user.is_active === false) return <Navigate to="/admin/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/admin" replace />
  return <Outlet />
}

export default function App() {
  return <Routes>
    <Route path="/" element={<Storefront/>}/>
    <Route path="/products" element={<Storefront catalogOnly/>}/>
    <Route path="/products/:id" element={<ProductDetail/>}/>
    <Route path="/cart" element={<Cart/>}/>
    <Route path="/checkout" element={<Checkout/>}/>
    <Route path="/order-confirmation" element={<OrderConfirmation/>}/>
    <Route path="/track-order" element={<OrderTracking/>}/>
    <Route path="/admin/login" element={<AdminLogin/>}/>
    <Route element={<RequireAdmin/>}>
      <Route path="/admin" element={<AdminLayout/>}>
        <Route index element={<AdminDashboard/>}/>
        <Route element={<RequireAdmin roles={['admin','inventory']}/> }>
          <Route path="products" element={<AdminProducts/>}/>
          <Route path="inventory" element={<AdminInventory/>}/>
        </Route>
        <Route element={<RequireAdmin roles={['admin','cashier']}/> }>
          <Route path="customers" element={<AdminCustomers/>}/>
          <Route path="orders" element={<AdminOrders/>}/>
        </Route>
        <Route element={<RequireAdmin roles={['admin','cashier']}/> }>
          <Route path="reports" element={<AdminReports/>}/>
        </Route>
        <Route element={<RequireAdmin roles={['admin']}/> }>
          <Route path="users" element={<AdminUsers/>}/>
          <Route path="settings" element={<AdminSettings/>}/>
        </Route>
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>
}
