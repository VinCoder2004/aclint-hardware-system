import { Link } from 'react-router-dom'
import { ArrowUpRight, PackageSearch } from 'lucide-react'
export default function StoreFooter() {
  return <footer className="store-footer"><div className="container footer-grid">
    <div className="footer-brand"><Link to="/" className="brand-lockup brand-lockup-light"><span className="brand-mark"><PackageSearch size={22}/></span><span><strong>IRON<span>STOCK</span></strong><small>INDUSTRIAL SUPPLY</small></span></Link><p>Reliable tools, materials, and jobsite essentials for the people who build what matters.</p></div>
    <div><b>Shop</b><Link to="/products">All products</Link><Link to="/products?category=power-tools">Power tools</Link><Link to="/products?category=safety">Safety equipment</Link></div>
    <div><b>Customer care</b><Link to="/track-order">Track an order</Link><a href="mailto:sales@ironstock.example">Contact sales</a><a href="mailto:support@ironstock.example">Support</a></div>
    <div className="footer-note"><span className="footer-eyebrow">BUILT FOR THE WORK AHEAD</span><p>Business supply, without the busywork.</p><Link to="/products">Explore catalog <ArrowUpRight size={15}/></Link></div>
  </div><div className="container footer-bottom"><span>© {new Date().getFullYear()} IronStock Supply. All rights reserved.</span><span>Secure ordering · Reliable fulfillment · Trade-ready support</span></div></footer>
}
