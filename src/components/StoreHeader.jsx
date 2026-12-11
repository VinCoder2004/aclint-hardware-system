import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronDown, Headphones, Menu, PackageSearch, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { isSupabaseConfigured } from '../lib/supabase'
import { useState } from 'react'

export default function StoreHeader() {
  const { count } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const submit = (e) => { e.preventDefault(); navigate(`/products?q=${encodeURIComponent(search)}`); setMobileOpen(false) }
  return <>
    {!isSupabaseConfigured&&<div className="store-demo-strip">DEMO STORE PREVIEW <span>Sample catalog and browser-only orders · connect Supabase for live data.</span></div>}
    <div className="topline"><div className="container flex-between"><span>Trade-ready supplies. Delivered when you need them.</span><span className="topline-right"><Headphones size={13}/> Need help? <a href="mailto:sales@ironstock.example">Talk to our team</a><span className="top-divider"/> Business accounts welcome</span></div></div>
    <header className="store-header">
      <div className="container header-main">
        <button className="mobile-menu icon-button" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">{mobileOpen ? <X/> : <Menu/>}</button>
        <Link to="/" className="brand-lockup"><span className="brand-mark"><PackageSearch size={22}/></span><span><strong>IRON<span>STOCK</span></strong><small>INDUSTRIAL SUPPLY</small></span></Link>
        <form className="store-search" onSubmit={submit}><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products, brands, or SKU..."/><kbd>Enter</kbd></form>
        <div className="header-actions"><Link to="/track-order" className="header-link"><PackageSearch size={18}/><span>Track order</span></Link><Link to="/cart" className="cart-action"><span className="cart-icon"><ShoppingBag size={20}/>{count > 0 && <i>{count}</i>}</span><span><b>My cart</b><small>{count} items</small></span></Link></div>
      </div>
      <nav className={`store-nav ${mobileOpen ? 'mobile-visible' : ''}`}>
        <div className="container nav-inner">
          <NavLink to="/products" className="nav-all">Shop all products <ChevronDown size={14}/></NavLink>
          <NavLink to="/products?category=power-tools">Power Tools</NavLink><NavLink to="/products?category=hand-tools">Hand Tools</NavLink><NavLink to="/products?category=fasteners">Fasteners</NavLink><NavLink to="/products?category=safety">Safety Equipment</NavLink><NavLink to="/products?category=electrical">Electrical</NavLink>
          <Link to="/products?sort=popular" className="nav-deals">Featured products <ArrowRight size={14}/></Link>
          <Link to="/admin/login" className="admin-entry">Admin portal</Link>
        </div>
      </nav>
    </header>
  </>
}
