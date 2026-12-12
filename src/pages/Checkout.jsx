import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ShoppingBag } from 'lucide-react'
import StoreHeader from '../components/StoreHeader'
import StoreFooter from '../components/StoreFooter'
import { Field, ProductImage } from '../components/Shared'
import { useCart } from '../context/CartContext'
import { money, products as demoProducts } from '../lib/demoData'
import { demoStore } from '../lib/storage'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Checkout() {
  const {items,subtotal,clear}=useCart(); const navigate=useNavigate(); const {user,profile}=useAuth()
  const [form,setForm]=useState({full_name:user?.full_name||profile?.full_name||'',company_name:'',email:user?.email||'',phone:'',fulfillment:'Delivery',address:'',payment_method:'Cash on delivery',notes:''})
  const [busy,setBusy]=useState(false); const [error,setError]=useState('')
  const change=e=>{const {name,value}=e.target;setForm(f=>{const next={...f,[name]:value};if(name==='fulfillment'&&value==='Pickup'&&f.payment_method==='Cash on delivery')next.payment_method='Cash on pickup';if(name==='fulfillment'&&value==='Delivery'&&f.payment_method==='Cash on pickup')next.payment_method='Cash on delivery';return next})}
  const submit=async e=>{
    e.preventDefault();setBusy(true);setError('')
    try {
      let result
      if(supabase){
        const {data,error:rpcError}=await supabase.rpc('place_customer_order',{p_customer_name:form.full_name,p_company_name:form.company_name||null,p_email:form.email,p_phone:form.phone,p_fulfillment:form.fulfillment,p_address:form.address||null,p_payment_method:form.payment_method,p_notes:form.notes||null,p_items:items.map(x=>({product_id:x.id,quantity:x.quantity}))})
        if(rpcError) throw rpcError
        result=typeof data==='string'?JSON.parse(data):data
      } else {
        const orders=demoStore.getOrders()||[]
        const stockRows=demoStore.getProducts()||demoProducts
        for (const line of items) { const match=stockRows.find(p=>p.id===line.id); if(!match || Number(match.quantity_on_hand||0)<line.quantity) throw new Error(`Not enough stock for ${line.name}. Please adjust your cart.`) }
        demoStore.saveProducts(stockRows.map(p=>{const line=items.find(i=>i.id===p.id);return line?{...p,quantity_on_hand:Number(p.quantity_on_hand||0)-line.quantity}:p}))
        const order={id:`demo-${Date.now()}`,order_number:`IS-${new Date().toISOString().slice(2,10).replaceAll('-','')}-${Math.random().toString(16).slice(2,6).toUpperCase()}`,customer_name:form.full_name,customer_email:form.email,company_name:form.company_name,total:subtotal,status:'pending',payment_method:form.payment_method,fulfillment:form.fulfillment,delivery_address:form.address,customer_phone:form.phone,notes:form.notes,created_at:new Date().toISOString(),items:items.map(x=>({...x}))}
        demoStore.saveOrders([order,...orders]); result={id:order.id,order_number:order.order_number,total:order.total}
      }
      clear();navigate('/order-confirmation',{state:{order:result,email:form.email}})
    } catch(err){setError(err.message||'Unable to submit the order. Please try again.')} finally{setBusy(false)}
  }
  if(!items.length) return <><StoreHeader/><main className="container checkout-page"><div className="empty-state"><ShoppingBag size={34}/><h3>No items to check out</h3><p>Add products to your cart first.</p><Link to="/products" className="btn btn-primary">Browse products</Link></div></main><StoreFooter/></>
  return <><StoreHeader/><main className="container checkout-page"><div className="catalog-breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/cart">Cart</Link><span>/</span> Checkout</div><div className="page-title-row"><div><div className="eyebrow">ALMOST THERE</div><h1>Delivery & payment.</h1><p>Complete your delivery and payment details for your order.</p></div></div><form onSubmit={submit} className="checkout-layout"><div className="checkout-form-column"><section className="checkout-card"><div className="form-section-heading"><span>01</span><div><h3>Contact information</h3><p>We'll use these details to confirm your order.</p></div></div><div className="form-grid"><Field label="Full name" name="full_name" value={form.full_name} onChange={change} required autoComplete="name" placeholder="Your full name"/><Field label="Company (optional)" name="company_name" value={form.company_name} onChange={change} placeholder="Company or organization"/><Field label="Email address" name="email" type="email" autoComplete="email" value={form.email} readOnly required placeholder="you@company.com"/><Field label="Phone number" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={change} required placeholder="09XX XXX XXXX"/></div></section>
  <section className="checkout-card"><div className="form-section-heading"><span>02</span><div><h3>Fulfillment details</h3><p>Choose how you'd like to receive your order.</p></div></div><div className="choice-grid"><label className={form.fulfillment==='Delivery'?'choice-card selected':'choice-card'}><input type="radio" name="fulfillment" value="Delivery" checked={form.fulfillment==='Delivery'} onChange={change}/><b>Delivery</b><small>We'll confirm the delivery fee and schedule.</small></label><label className={form.fulfillment==='Pickup'?'choice-card selected':'choice-card'}><input type="radio" name="fulfillment" value="Pickup" checked={form.fulfillment==='Pickup'} onChange={change}/><b>Store pickup</b><small>Collect your order once it's ready.</small></label></div>{form.fulfillment==='Delivery'&&<Field label="Delivery address" name="address" value={form.address} onChange={change} required placeholder="Street, barangay, city, province"/>}</section>
  <section className="checkout-card"><div className="form-section-heading"><span>03</span><div><h3>Payment preference</h3><p>Payment is arranged with the team after order review.</p></div></div><div className="payment-options">{['Cash on delivery','Cash on pickup','Bank transfer'].filter(p=>form.fulfillment==='Delivery'?p!=='Cash on pickup':p!=='Cash on delivery').map(p=><label key={p} className={form.payment_method===p?'payment-option selected':'payment-option'}><input type="radio" name="payment_method" value={p} checked={form.payment_method===p} onChange={change}/><span>{p}</span></label>)}</div><label className="field"><span>Order notes (optional)</span><textarea name="notes" value={form.notes} onChange={change} rows="3" placeholder="Add delivery instructions or other details"/></label></section>
  {error&&<div className="form-error">{error}</div>}<button className="btn btn-primary btn-lg btn-full" type="submit" disabled={busy}>{busy?'Submitting order…':'Submit order request'} <ArrowRight size={17}/></button><Link to="/cart" className="back-link checkout-back"><ArrowLeft size={15}/> Back to cart</Link></div>
  <aside className="order-summary checkout-summary"><h3>Your order</h3>{items.map(x=><div className="checkout-mini-line" key={x.id}><ProductImage src={x.image_url} alt=""/><span><b>{x.name}</b><small>Qty {x.quantity} · {money(x.price)} each</small></span><strong>{money(x.price*x.quantity)}</strong></div>)}<div className="summary-line"><span>Subtotal</span><b>{money(subtotal)}</b></div><div className="summary-line"><span>Fulfillment</span><span>To be confirmed</span></div><div className="summary-total"><span>Estimated total</span><b>{money(subtotal)}</b></div><p className="summary-disclaimer">Stock is reserved when your order is successfully submitted. Our team will confirm fulfillment and payment details.</p></aside></form></main><StoreFooter/></>
}
