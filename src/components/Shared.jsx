import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Plus, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { money } from '../lib/demoData'
import { useCart } from '../context/CartContext'

const PLACEHOLDER = '/product-placeholder.svg'

export function ProductImage({ src, alt = '', ...props }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  return <img src={!src || failed ? PLACEHOLDER : src} alt={alt} loading="lazy" onError={() => setFailed(true)} {...props} />
}

export function Brand({ light = false, sub = 'INDUSTRIAL SUPPLY', to = '/' }) {
  return <Link to={to} className={`brand-lockup ${light ? 'brand-lockup-light' : ''}`} aria-label="IronStock home"><span className="brand-mark">IS</span><span><strong>IRON<span>STOCK</span></strong><small>{sub}</small></span></Link>
}

export function toast(message, tone = 'success') {
  window.dispatchEvent(new CustomEvent('is-toast', { detail: { message, tone, id: `${Date.now()}-${Math.random()}` } }))
}
export function Toaster() {
  const [items, setItems] = useState([])
  useEffect(() => {
    const handler = e => {
      const t = e.detail
      setItems(old => [...old.slice(-2), t])
      setTimeout(() => setItems(old => old.filter(x => x.id !== t.id)), 3200)
    }
    window.addEventListener('is-toast', handler)
    return () => window.removeEventListener('is-toast', handler)
  }, [])
  return <div className="toaster" role="status" aria-live="polite">{items.map(t => <div key={t.id} className={`toast toast-${t.tone}`}>{t.message}</div>)}</div>
}
export function useEscape(handler, active = true) {
  useEffect(() => {
    if (!active) return
    const onKey = e => { if (e.key === 'Escape') handler() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handler, active])
}

export function Badge({ children, tone = 'neutral' }) { return <span className={`badge badge-${tone}`}>{children}</span> }
export function SectionTitle({ eyebrow, title, description, action, to }) {
  return <div className="section-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <Link to={to || '/products'} className="text-link">{action}<ArrowUpRight size={16}/></Link>}</div>
}
export function ProductCard({ product }) {
  const { add } = useCart()
  const [added, setAdded] = useState(false)
  const available = product.is_available != null ? Boolean(product.is_available) : Number(product.quantity_on_hand ?? product.stock ?? 0) > 0
  const addToCart = () => { add(product); toast(`${product.name} added to cart`); setAdded(true); setTimeout(() => setAdded(false), 1400) }
  return <article className="product-card">
    <Link to={`/products/${product.id}`} className="product-image-wrap" aria-label={`View ${product.name}`}>
      <ProductImage src={product.image_url} alt={product.name}/>
    </Link>
    <div className="product-card-body"><div className="product-meta"><span>{product.brand || product.category_name || 'IronStock'}</span><span className={available ? 'stock-dot' : 'stock-dot out'}>{available ? 'In stock' : 'Out of stock'}</span></div>
      <Link to={`/products/${product.id}`} className="product-name">{product.name}</Link>
      <div className="product-bottom"><div><strong>{money(product.price)}</strong><small> / {product.unit || 'unit'}</small></div><button className="add-cart-btn" disabled={!available} onClick={addToCart} aria-label={`Add ${product.name} to cart`}>{added ? <Check size={17}/> : <Plus size={17}/>}</button></div>
    </div>
  </article>
}
export function StatCard({ label, value, note, icon: Icon, tone = 'orange' }) {
  return <div className="stat-card"><div className={`stat-icon stat-${tone}`}><Icon size={19}/></div><div className="stat-copy"><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div></div>
}
export function EmptyState({ title, description, action, to = '/products' }) { return <div className="empty-state"><div className="empty-icon"><ShoppingCart size={25}/></div><h3>{title}</h3><p>{description}</p>{action && <Link className="btn btn-primary" to={to}>{action}</Link>}</div> }
export function Field({ label, required, ...props }) { return <label className="field"><span>{label}{required && <i> *</i>}</span><input required={required} {...props}/></label> }
export function SelectField({ label, children, ...props }) { return <label className="field"><span>{label}</span><select {...props}>{children}</select></label> }
export function StatusPill({ status }) {
  const s = String(status || 'pending').toLowerCase()
  const tone = ['paid','completed','active','confirmed','ready'].includes(s) ? 'success' : ['cancelled','inactive','out_of_stock'].includes(s) ? 'danger' : ['processing','low_stock','shipped'].includes(s) ? 'info' : 'warning'
  return <Badge tone={tone}>{s.replaceAll('_',' ')}</Badge>
}
export function PrimaryButton({ children, ...props }) { return <button className="btn btn-primary" {...props}>{children}</button> }

export function ProductGridSkeleton({ count = 8 }) {
  return <div className="product-grid" aria-hidden="true">{Array.from({ length: count }, (_, i) => <div key={i} className="product-card skeleton-card"><div className="skeleton skeleton-image"/><div className="product-card-body"><span className="skeleton" style={{ width: '40%', height: 10 }}/><span className="skeleton" style={{ width: '85%', height: 14, marginTop: 12 }}/><span className="skeleton" style={{ width: '55%', height: 14, marginTop: 8 }}/></div></div>)}</div>
}
export function DetailSkeleton() {
  return <div className="detail-grid" aria-hidden="true"><div className="skeleton skeleton-detail-image"/><div><span className="skeleton" style={{ width: '35%', height: 12 }}/><span className="skeleton" style={{ width: '80%', height: 30, marginTop: 16 }}/><span className="skeleton" style={{ width: '30%', height: 24, marginTop: 20 }}/><span className="skeleton" style={{ width: '100%', height: 70, marginTop: 24 }}/></div></div>
}
