import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, ChevronRight, Minus, Plus, ShieldCheck, Truck } from 'lucide-react'
import StoreHeader from '../components/StoreHeader'
import StoreFooter from '../components/StoreFooter'
import { Badge } from '../components/Shared'
import { money, products as demoProducts } from '../lib/demoData'
import { demoStore } from '../lib/storage'
import { supabase } from '../lib/supabase'
import { useCart } from '../context/CartContext'
export default function ProductDetail() {
  const { id } = useParams(); const navigate = useNavigate(); const { add } = useCart()
  const [product,setProduct] = useState(null); const [qty,setQty] = useState(1)
  useEffect(()=>{(async()=>{if(supabase){const {data}=await supabase.rpc('get_public_catalog');setProduct(data?.find(x=>String(x.id)===id)||null)}else setProduct((demoStore.getProducts()||demoProducts).find(x=>x.id===id)||null)})()},[id])
  if(!product) return <><StoreHeader/><div className="container not-found"><h2>Product not found</h2><Link to="/products">Back to catalog</Link></div><StoreFooter/></>
  const available = product.is_available != null ? Boolean(product.is_available) : Number(product.quantity_on_hand ?? 0) > 0
  return <><StoreHeader/><main className="container detail-page"><div className="catalog-breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/><Link to="/products">Products</Link><ChevronRight size={14}/>{product.name}</div><button className="back-link" onClick={()=>navigate(-1)}><ArrowLeft size={15}/> Back to products</button><div className="detail-grid"><div className="detail-image"><img src={product.image_url} alt={product.name} onError={e=>e.currentTarget.src='/product-placeholder.svg'}/><span className="detail-image-tag">IRONSTOCK VERIFIED</span></div><div className="detail-info"><div className="eyebrow">{product.category_name || 'INDUSTRIAL SUPPLY'} · {product.brand || 'IRONSTOCK'}</div><h1>{product.name}</h1><div className="detail-sku">SKU: {product.sku}</div><div className="detail-price">{money(product.price)} <small>/ {product.unit || 'unit'}</small></div><div className="detail-stock"><Badge tone={available?'success':'warning'}>{available?'Available to order':'Availability to be confirmed'}</Badge><span>{available?'Ready for order processing':'Our team will confirm stock'}</span></div><p className="detail-description">{product.description}</p><div className="qty-row"><span>Quantity</span><div className="qty-stepper"><button onClick={()=>setQty(Math.max(1,qty-1))}><Minus size={14}/></button><b>{qty}</b><button onClick={()=>setQty(qty+1)}><Plus size={14}/></button></div></div><button className="btn btn-primary btn-full btn-lg" onClick={()=>{add(product,qty);navigate('/cart')}}><Plus size={17}/> Add to cart</button><div className="detail-assurances"><div><Truck size={17}/><span><b>Fulfillment arranged</b><small>Delivery or pickup options at checkout</small></span></div><div><ShieldCheck size={17}/><span><b>Order support</b><small>Our team confirms every order</small></span></div></div></div></div></main><StoreFooter/></>
}
