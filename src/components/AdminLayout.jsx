import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, LayoutDashboard, LogOut, Menu, Package, Search, Settings, ShieldCheck, ShoppingCart, Users, Warehouse, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useState } from 'react'

const items = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, roles: ['admin','cashier','inventory'] },
  { label: 'Products', to: '/admin/products', icon: Package, roles: ['admin','inventory'] },
  { label: 'Customers', to: '/admin/customers', icon: Users, roles: ['admin','cashier'] },
  { label: 'Orders & Sales', to: '/admin/orders', icon: ShoppingCart, roles: ['admin','cashier'] },
  { label: 'Inventory', to: '/admin/inventory', icon: Warehouse, roles: ['admin','inventory'] },
  { label: 'Reports', to: '/admin/reports', icon: BarChart3, roles: ['admin','cashier'] },
  { label: 'User management', to: '/admin/users', icon: ShieldCheck, roles: ['admin'] },
  { label: 'Settings', to: '/admin/settings', icon: Settings, roles: ['admin'] },
]
const titles = { '/admin':'Overview', '/admin/products':'Products', '/admin/customers':'Customers', '/admin/orders':'Orders & Sales', '/admin/inventory':'Inventory', '/admin/reports':'Reports & Analytics', '/admin/users':'User Management', '/admin/settings':'Settings' }
const roleLabel = { admin: 'Administrator', inventory: 'Inventory Staff', cashier: 'Cashier' }

export default function AdminLayout() {
  const { user, profile, signOut, isDemo } = useAuth()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const location = useLocation(); const navigate = useNavigate()
  const title = titles[location.pathname] || 'Admin Console'
  const role = user?.role || 'cashier'
  const name = profile?.full_name || user?.full_name || user?.email || 'Staff'
  const allowed = items.filter(item => item.roles.includes(role))
  const matches = query ? allowed.filter(x => x.label.toLowerCase().includes(query.toLowerCase())) : []
  const go = (to) => { navigate(to); setQuery(''); setOpen(false) }
  const logout = async () => { await signOut(); navigate('/admin/login') }
  return <div className="admin-shell">
    <aside className={`admin-sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="admin-brand"><span className="admin-brand-icon">IS</span><span><b>IRON<span>STOCK</span></b><small>SUPPLY CONTROL</small></span><button className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <nav className="admin-nav" aria-label="Admin">{allowed.map(({label,to,icon:Icon}) => <NavLink key={to} to={to} end={to==='/admin'} onClick={() => setOpen(false)}><Icon size={17}/><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><NavLink to="/" className="sidebar-logout" style={{textDecoration:'none'}}>View storefront</NavLink><button className="sidebar-logout" onClick={logout}><LogOut size={17}/> Sign out</button></div>
    </aside>
    <div className="admin-main">
      <header className="admin-topbar"><button className="mobile-menu icon-button" onClick={() => setOpen(true)} aria-label="Open menu"><Menu/></button><div className="admin-breadcrumb">IronStock <span>/</span> <b>{title}</b></div><div className="admin-top-actions"><div className="admin-search-wrap"><form className="admin-global-search" onSubmit={e => { e.preventDefault(); if (matches[0]) go(matches[0].to) }}><Search size={16}/><input aria-label="Jump to a module" placeholder="Jump to a module..." value={query} onChange={e => setQuery(e.target.value)}/></form>{query && <div className="admin-search-menu">{matches.length ? matches.map(x => <button key={x.to} onClick={() => go(x.to)}>{x.label}</button>) : <button disabled>No matching module</button>}</div>}</div><div className="top-user"><div className="avatar">{name.slice(0,1).toUpperCase()}</div><span><b>{name}</b><small>{roleLabel[role] || 'Staff'}</small></span></div></div></header>
      <main className="admin-content">{isDemo && <div className="demo-notice"><span>DEMO PREVIEW</span> Connect your Supabase project to enable live records and authentication.</div>}<Outlet/></main>
    </div>
  </div>
}
