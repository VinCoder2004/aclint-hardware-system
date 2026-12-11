import { ArrowUpRight, Check, ChevronRight, Plus, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { money } from '../lib/demoData'
import { useCart } from '../context/CartContext'

export function Badge({ children, tone = 'neutral' }) { return <span className={`badge badge-${tone}`}>{children}</span> }
export function SectionTitle({ eyebrow, title, description, action, to }) {
  return <div className="section-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <Link to={to || '/products'} className="text-link">{action}<ArrowUpRight size={16}/></Link>}</div>
}
export function ProductCard({ product }) {
  const { add } = useCart()
  const available = product.is_available != null ? Boolean(product.is_available) : Number(product.quantity_on_hand ?? product.stock ?? 0) > 0
  return <article className="product-card">
    <Link to={`/products/${product.id}`} className="product-image-wrap">
      {product.featured && <span className="product-ribbon">STAFF PICK</span>}
      <img src={product.image_url || '/product-placeholder.svg'} alt={product.name} onError={e => { e.currentTarget.src='/product-placeholder.svg' }}/>
      <span className="product-quick-view">View details <ChevronRight size={14}/></span>
    </Link>
    <div className="product-card-body"><div className="product-meta"><span>{product.brand || product.category_name || 'IRONSTOCK'}</span><span className={available ? 'stock-dot' : 'stock-dot out'}>{available ? 'In stock' : 'Check availability'}</span></div>
      <Link to={`/products/${product.id}`} className="product-name">{product.name}</Link>
      <div className="product-bottom"><div><strong>{money(product.price)}</strong><small> / {product.unit || 'unit'}</small></div><button className="add-cart-btn" disabled={!available} onClick={() => add(product)} aria-label={`Add ${product.name} to cart`}><Plus size={17}/></button></div>
    </div>
  </article>
}
export function StatCard({ label, value, note, icon: Icon, tone = 'orange' }) {
  return <div className="stat-card"><div className={`stat-icon stat-${tone}`}><Icon size={19}/></div><div className="stat-copy"><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div></div>
}
export function EmptyState({ title, description, action, to = '/products' }) { return <div className="empty-state"><div className="empty-icon"><ShoppingCart size={25}/></div><h3>{title}</h3><p>{description}</p>{action && <Link className="btn btn-primary" to={to}>{action}</Link>}</div> }
export function Field({ label, required, ...props }) { return <label className="field"><span>{label}{required && <i> *</i>}</span><input {...props}/></label> }
export function SelectField({ label, children, ...props }) { return <label className="field"><span>{label}</span><select {...props}>{children}</select></label> }
export function StatusPill({ status }) {
  const s = String(status || 'pending').toLowerCase()
  const tone = ['paid','completed','active','confirmed','ready'].includes(s) ? 'success' : ['cancelled','inactive','out_of_stock'].includes(s) ? 'danger' : ['processing','low_stock','shipped'].includes(s) ? 'info' : 'warning'
  return <Badge tone={tone}>{s.replaceAll('_',' ')}</Badge>
}
export function PrimaryButton({ children, ...props }) { return <button className="btn btn-primary" {...props}>{children}</button> }
export function CheckLine({ children }) { return <div className="check-line"><Check size={15}/>{children}</div> }
