import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, ChevronRight, Minus, Plus } from 'lucide-react'
import StoreHeader from '../components/StoreHeader'
import StoreFooter from '../components/StoreFooter'
import { Badge, DetailSkeleton, ProductImage, toast } from '../components/Shared'
import { money } from '../lib/demoData'
import { fetchCatalog } from '../lib/catalog'
import { useCart, maxQuantity } from '../context/CartContext'

export default function ProductDetail() {
  const { id } = useParams(); const { add, items } = useCart()
  const [product, setProduct] = useState(null); const [loading, setLoading] = useState(true); const [qty, setQty] = useState(1); const [added, setAdded] = useState(false)
  useEffect(() => { setLoading(true); setQty(1); setAdded(false); fetchCatalog().then(list => setProduct(list.find(x => String(x.id) === id) || null)).catch(() => setProduct(null)).finally(() => setLoading(false)) }, [id])
  if (loading) return <><StoreHeader/><main className="container detail-page"><DetailSkeleton/></main><StoreFooter/></>
  if (!product) return <><StoreHeader/><div className="container not-found"><h2>Product not found</h2><Link to="/products">Back to catalog</Link></div><StoreFooter/></>
  const available = product.is_available != null ? Boolean(product.is_available) : Number(product.quantity_on_hand ?? 0) > 0
  const inCart = items.find(x => x.id === product.id)?.quantity || 0
  const cap = maxQuantity(product)
  const room = Number.isFinite(cap) ? Math.max(0, cap - inCart) : Infinity
  const addToCart = () => { add(product, qty); setAdded(true); toast(`${qty} × ${product.name} added to cart`) }
  return <><StoreHeader/><main className="container detail-page">
    <div className="catalog-breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/><Link to="/products">Products</Link><ChevronRight size={14}/>{product.name}</div>
    <div className="detail-grid">
      <div className="detail-image"><ProductImage src={product.image_url} alt={product.name}/></div>
      <div className="detail-info">
        <div className="eyebrow">{product.category_name || 'Industrial supply'} · {product.brand || 'IronStock'}</div>
        <h1>{product.name}</h1>
        <div className="detail-sku">SKU: {product.sku}</div>
        <div className="detail-price">{money(product.price)} <small>/ {product.unit || 'unit'}</small></div>
        <div className="detail-stock"><Badge tone={available ? 'success' : 'warning'}>{available ? 'In stock' : 'Out of stock'}</Badge></div>
        {product.description && <p className="detail-description">{product.description}</p>}
        {available ? <>
          <div className="qty-row"><span>Quantity</span><div className="qty-stepper"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity"><Minus size={14}/></button><b>{qty}</b><button onClick={() => setQty(Math.min(qty + 1, Number.isFinite(room) ? Math.max(1, room) : Infinity))} disabled={Number.isFinite(room) && qty >= room} aria-label="Increase quantity"><Plus size={14}/></button></div></div>
          <button className="btn btn-primary btn-full btn-lg" onClick={addToCart} disabled={room === 0}><Plus size={17}/> {room === 0 ? 'Maximum quantity in cart' : 'Add to cart'}</button>
          {added && <Link to="/cart" className="btn btn-secondary btn-full" style={{ marginTop: 10 }}><Check size={16}/> View cart & checkout</Link>}
        </> : <button className="btn btn-primary btn-full btn-lg" disabled>Currently unavailable</button>}
        <p className="detail-note">Delivery or pickup is chosen at checkout. Our team confirms every order before fulfillment.</p>
      </div>
    </div>
  </main><StoreFooter/></>
}
