import { demoOrders, products as demoProducts } from '../../lib/demoData'
import { demoStore } from '../../lib/storage'
import { supabase } from '../../lib/supabase'

export async function productsData() {
  if (supabase) {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(name), inventory(quantity_on_hand,reorder_level)')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map((p) => ({
      ...p,
      category_name: p.categories?.name,
      quantity_on_hand: p.inventory?.quantity_on_hand ?? null,
      reorder_level: p.inventory?.reorder_level ?? null,
    }))
  }
  return demoStore.getProducts() || demoProducts
}

export async function ordersData() {
  if (supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(id, product_name, sku, quantity, unit_price, line_total)')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map((o) => ({ ...o, items: o.order_items || [], items_count: o.order_items?.length || 0 }))
  }
  return demoStore.getOrders() || demoOrders
}

export async function customersData() {
  if (supabase) {
    const [{ data: customers, error }, { data: orders, error: ordersError }] = await Promise.all([
      supabase.from('customers').select('*').order('created_at', { ascending: false }),
      supabase.from('orders').select('customer_id,total,status'),
    ])
    if (error) throw error
    if (ordersError) throw ordersError
    const totals = new Map()
    ;(orders || []).forEach((o) => {
      const x = totals.get(o.customer_id) || { total_orders: 0, total_spent: 0 }
      x.total_orders++
      if (o.status === 'completed') x.total_spent += Number(o.total || 0)
      totals.set(o.customer_id, x)
    })
    return (customers || []).map((c) => ({ ...c, ...(totals.get(c.id) || { total_orders: 0, total_spent: 0 }) }))
  }
  const orders = await ordersData()
  const seen = new Map()
  orders.forEach((o) => {
    if (!seen.has(o.customer_email))
      seen.set(o.customer_email, {
        id: o.id,
        full_name: o.customer_name,
        company_name: o.company_name,
        email: o.customer_email,
        phone: o.phone,
        total_orders: 1,
        total_spent: o.status === 'completed' ? Number(o.total) : 0,
        status: 'active',
        created_at: o.created_at,
      })
    else {
      const c = seen.get(o.customer_email)
      c.total_orders++
      if (o.status === 'completed') c.total_spent += Number(o.total)
    }
  })
  return [...seen.values()]
}
