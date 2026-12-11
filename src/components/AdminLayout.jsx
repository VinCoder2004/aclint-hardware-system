import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, Bell, Boxes, BarChart3, ChevronDown, CircleHelp, ClipboardList, LayoutDashboard, LogOut, Menu, Package, Search, Settings, ShieldCheck, ShoppingCart, Truck, Users, Warehouse, X } from 'lucide-react'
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
const quickLinks = [{label:'Overview',to:'/admin'},{label:'Products',to:'/admin/products'},{label:'Customers',to:'/admin/customers'},{label:'Orders & Sales',to:'/admin/orders'},{label:'Inventory',to:'/admin/inventory'},{label:'Reports',to:'/admin/reports'},{label:'User management',to:'/admin/users'},{label:'Settings',to:'/admin/settings'}]
const titles = { '/admin':'Overview', '/admin/products':'Products', '/admin/customers':'Customers', '/admin/orders':'Orders & Sales', '/admin/inventory':'Inventory', '/admin/reports':'Reports & Analytics', '/admin/users':'User Management', '/admin/settings':'Settings' }
export default function AdminLayout() {
  const { user, signOut, isDemo } = useAuth()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const location = useLocation(); const navigate = useNavigate()
  const title = titles[location.pathname] || 'Admin Console'
  const role = user?.role || 'cashier'
  const logout = async () => { await signOut(); navigate('/admin/login') }
  return <div className="admin-shell">
    <aside className={`admin-sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="admin-brand"><span className="admin-brand-icon"><Package size={20}/></span><span><b>IRON<span>STOCK</span></b><small>SUPPLY CONTROL</small></span><button className="sidebar-close" onClick={() => setOpen(false)}><X size={18}/></button></div>
      <div className="sidebar-workspace"><span className="workspace-dot"/> Hardware Services <ChevronDown size={13}/></div>
      <div className="sidebar-caption">WORKSPACE</div>
      <nav className="admin-nav">{items.filter(item => item.roles.includes(role)).map(({label,to,icon:Icon}) => <NavLink key={to} to={to} end={to==='/admin'} onClick={() => setOpen(false)}><Icon size={17}/><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><b>Need a hand?</b><p>Visit the help center for tips and guidance.</p><a href="mailto:support@ironstock.example">Contact support <span>↗</span></a></div><button className="sidebar-logout" onClick={logout}><LogOut size={17}/> Sign out</button></div>
    </aside>
    <div className="admin-main">
      <header className="admin-topbar"><button className="mobile-menu icon-button" onClick={() => setOpen(true)}><Menu/></button><div className="admin-breadcrumb">IronStock <span>/</span> <b>{title}</b></div><div className="admin-top-actions"><div className="admin-search-wrap"><label className="admin-global-search"><Search size={16}/><input placeholder="Jump to a module..." value={query} onChange={e => setQuery(e.target.value)}/><kbd>⌘ K</kbd></label>{query&&<div className="admin-search-menu">{items.filter(x=>x.roles.includes(role)&&x.label.toLowerCase().includes(query.toLowerCase())).map(x=><button key={x.to} onClick={()=>{navigate(x.to);setQuery('')}}>{x.label}<span>↗</span></button>)}</div>}</div><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-user"><div className="avatar">{(user?.full_name || user?.email || 'A').slice(0,1).toUpperCase()}</div><span><b>{user?.full_name || 'Alex Mercer'}</b><small>{role === 'admin' ? 'Administrator' : role === 'inventory' ? 'Inventory Staff' : 'Cashier'}</small></span><ChevronDown size={14}/></div></div></header>
      <main className="admin-content">{isDemo && <div className="demo-notice"><span>DEMO PREVIEW</span> Connect your Supabase project to enable live records and authentication.</div>}<Outlet context={{ globalSearch: query }}/></main>
    </div>
  </div>
}
