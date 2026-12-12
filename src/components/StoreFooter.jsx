import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Brand } from './Shared'
import { deriveCategories, useCatalog } from '../lib/catalog'
export default function StoreFooter() {
  const { products } = useCatalog()
  const { user } = useAuth()
  const staff = user?.role ? { to: '/admin', label: 'Admin console' } : { to: '/admin/login', label: 'Staff portal' }
  const categories = deriveCategories(products).slice(0, 4)
  return <footer className="store-footer"><div className="container footer-grid">
    <div className="footer-brand"><Brand light/><p>Reliable tools, materials, and jobsite essentials for the people who build what matters.</p></div>
    <div><b>Shop</b><Link to="/products">All products</Link>{categories.map(c => <Link key={c.id} to={`/products?category=${c.id}`}>{c.name}</Link>)}</div>
    <div><b>Customer care</b><Link to="/track-order">Track an order</Link><a href="mailto:sales@ironstock.example">Contact sales</a><a href="mailto:support@ironstock.example">Support</a></div>
  </div><div className="container footer-bottom"><span>© {new Date().getFullYear()} IronStock Supply. All rights reserved.</span><Link to={staff.to}>{staff.label}</Link></div></footer>
}
