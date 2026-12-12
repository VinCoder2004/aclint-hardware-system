import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { Toaster } from './components/Shared'
import Storefront from './pages/Storefront'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderTracking, { OrderConfirmation } from './pages/OrderTracking'
import AdminLogin from './pages/AdminLogin'
import CustomerAuth from './pages/CustomerAuth'
const AdminLayout = lazy(() => import('./components/AdminLayout'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'))
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'))
const AdminCustomers = lazy(() => import('./pages/admin/AdminCustomers'))
const AdminInventory = lazy(() => import('./pages/admin/AdminInventory'))
const AdminReports = lazy(() => import('./pages/admin/AdminReports'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'))

function RequireCustomer() {
  const { user, loading } = useAuth()
  if (loading) return <div className="app-loading">Loading IronStock…</div>
  if (!user) return <Navigate to="/account?next=/checkout" replace />
  if (!user.role) return <div className="app-loading">Loading your account…</div>
  if (user.role !== 'customer') return <Navigate to="/admin" replace />
  return <Outlet />
}

function RequireAdmin({ roles }) {
  const { user, profile, loading } = useAuth()
  if (loading) return <div className="app-loading">Loading IronStock…</div>
  if (!user) return <Navigate to="/admin/login" replace />
  if (profile?.is_active === false || user.is_active === false) return <Navigate to="/admin/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/admin" replace />
  return <Outlet />
}

export default function App() {
  return <><Toaster/><Suspense fallback={<div className="app-loading">Loading…</div>}><Routes>
    <Route path="/" element={<Storefront/>}/>
    <Route path="/products" element={<Storefront catalogOnly/>}/>
    <Route path="/products/:id" element={<ProductDetail/>}/>
    <Route path="/cart" element={<Cart/>}/>
    <Route path="/account" element={<CustomerAuth/>}/>
    <Route element={<RequireCustomer/>}>
      <Route path="/checkout" element={<Checkout/>}/>
    </Route>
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
          <Route path="reports" element={<AdminReports/>}/>
        </Route>
        <Route element={<RequireAdmin roles={['admin']}/> }>
          <Route path="users" element={<AdminUsers/>}/>
          <Route path="settings" element={<AdminSettings/>}/>
        </Route>
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes></Suspense></>
}
