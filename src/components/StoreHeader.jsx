import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import { LockKeyhole, Menu, PackageSearch, Search, ShoppingBag, X } from 'lucide-react'
import { useState } from 'react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured } from '../lib/supabase'
import { deriveCategories, useCatalog } from '../lib/catalog'
import { Brand } from './Shared'

export default function StoreHeader() {
  const { count } = useCart()
  const { user } = useAuth()
  const staff = user?.role ? { to: '/admin', label: 'Admin console' } : { to: '/admin/login', label: 'Staff login' }
  const [params] = useSearchParams()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState(params.get('q') || '')
  const navigate = useNavigate()
  const { products } = useCatalog()
  const categories = deriveCategories(products).slice(0, 6)
  const submit = (e) => { e.preventDefault(); const q = search.trim(); navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products'); setMobileOpen(false) }
  return <>
    {!isSupabaseConfigured && <div className="store-demo-strip">DEMO STORE PREVIEW <span>Sample catalog and browser-only orders · connect Supabase for live data.</span></div>}
    <div className="topline"><div className="container flex-between"><span>Orders are reviewed and confirmed by our team.</span><span className="topline-right">Need help? <a href="mailto:sales@ironstock.example">Talk to our team</a></span></div></div>
    <header className="store-header">
      <div className="container header-main">
        <button className="mobile-menu icon-button" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu" aria-expanded={mobileOpen}>{mobileOpen ? <X/> : <Menu/>}</button>
        <Brand/>
        <form className="store-search" onSubmit={submit} role="search"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products, brands, or SKU..." aria-label="Search products"/></form>
        <div className="header-actions"><Link to={staff.to} className="staff-login-btn" aria-label={staff.label}><LockKeyhole size={15}/><span>{staff.label}</span></Link><Link to="/track-order" className="header-link"><PackageSearch size={18}/><span>Track order</span></Link><Link to="/cart" className="cart-action" aria-label={`Cart, ${count} items`}><span className="cart-icon"><ShoppingBag size={20}/>{count > 0 && <i>{count}</i>}</span><span><b>My cart</b><small>{count} {count === 1 ? 'item' : 'items'}</small></span></Link></div>
        <Link to={staff.to} className="staff-mobile-link"><LockKeyhole size={14}/> {staff.label === 'Staff login' ? 'Staff or admin? Sign in' : 'Open admin console'} <span aria-hidden="true">→</span></Link>
      </div>
      <nav className={`store-nav ${mobileOpen ? 'mobile-visible' : ''}`} aria-label="Product categories">
        <div className="container nav-inner">
          <NavLink to="/products" end className="nav-all" onClick={() => setMobileOpen(false)}>Shop all products</NavLink>
          {categories.map(c => <NavLink key={c.id} to={`/products?category=${c.id}`} onClick={() => setMobileOpen(false)}>{c.name}</NavLink>)}
          <Link to={staff.to} className="nav-staff" onClick={() => setMobileOpen(false)}>{staff.label}</Link>
        </div>
      </nav>
    </header>
  </>
}
