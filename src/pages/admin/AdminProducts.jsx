import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Package, Plus, X } from 'lucide-react'
import { money, products as demoProducts } from '../../lib/demoData'
import { demoStore } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { ProductImage, StatusPill, StatCard, toast, useEscape } from '../../components/Shared'
import { productsData } from './adminData'
import { PageHeading, TableSearch, TableEmpty, TableSkeleton } from './AdminUI'

export default function AdminProducts() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [edit, setEdit] = useState(null)
  const [message, setMessage] = useState('')
  const blank = {
    name: '',
    sku: '',
    brand: '',
    supplier_name: '',
    category_name: 'Hand Tools',
    description: '',
    price: '',
    cost_price: '',
    unit: 'pc',
    quantity_on_hand: '0',
    reorder_level: '0',
    image_url: '',
    is_active: true,
  }
  const [form, setForm] = useState(blank)
  useEscape(() => setModal(false), modal)
  const refresh = () =>
    productsData()
      .then(setItems)
      .catch((err) => setMessage(err.message || 'Unable to load products.'))
      .finally(() => setLoading(false))
  useEffect(() => {
    refresh()
  }, [])
  const filtered = items.filter((p) => `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(search.toLowerCase()))
  const openCreate = () => {
    setEdit(null)
    setForm(blank)
    setModal(true)
  }
  const openEdit = (p) => {
    setEdit(p)
    setForm({
      ...p,
      supplier_name: p.supplier_name || '',
      category_name: p.category_name || p.categories?.name || 'Hand Tools',
    })
    setModal(true)
  }
  const save = async (e) => {
    e.preventDefault()
    setMessage('')
    const payload = {
      name: form.name,
      sku: form.sku,
      brand: form.brand,
      supplier_name: form.supplier_name,
      description: form.description,
      price: Number(form.price),
      cost_price: Number(form.cost_price || 0),
      unit: form.unit,
      image_url: form.image_url,
      is_active: form.is_active,
    }
    if (supabase) {
      try {
        const { data: cats } = await supabase.from('categories').select('id,name')
        let found = cats?.find((c) => c.name.toLowerCase() === form.category_name.toLowerCase())
        if (!found) {
          const { data: newCat, error: ce } = await supabase
            .from('categories')
            .insert({ name: form.category_name })
            .select()
            .single()
          if (ce) throw ce
          found = newCat
        }
        payload.category_id = found.id
        let id = edit?.id
        if (edit) {
          const { error } = await supabase.from('products').update(payload).eq('id', id)
          if (error) throw error
          const delta = Number(form.quantity_on_hand) - Number(edit.quantity_on_hand || 0)
          if (delta !== 0) {
            const { error: me } = await supabase.rpc('record_stock_movement', {
              p_product_id: id,
              p_movement_type: 'adjustment',
              p_quantity: delta,
              p_reference: 'PRODUCT EDIT',
              p_notes: 'Opening/current stock adjusted from product editor',
            })
            if (me) throw me
          }
          const { error: re } = await supabase.rpc('update_inventory_reorder_level', {
            p_product_id: id,
            p_reorder_level: Number(form.reorder_level),
          })
          if (re) throw re
        } else {
          const { data, error } = await supabase.from('products').insert(payload).select().single()
          if (error) throw error
          const { error: ie } = await supabase
            .from('inventory')
            .insert({ product_id: data.id, quantity_on_hand: 0, reorder_level: Number(form.reorder_level) })
          if (ie) throw ie
          if (Number(form.quantity_on_hand) > 0) {
            const { error: me } = await supabase.rpc('record_stock_movement', {
              p_product_id: data.id,
              p_movement_type: 'stock_in',
              p_quantity: Number(form.quantity_on_hand),
              p_reference: 'OPENING STOCK',
              p_notes: 'Opening quantity recorded during product creation',
            })
            if (me) throw me
          }
        }
      } catch (err) {
        setMessage(err.message)
        return
      }
    } else {
      const rows = demoStore.getProducts() || demoProducts
      const row = {
        ...form,
        ...payload,
        id: edit?.id || `new-${Date.now()}`,
        category_id: form.category_name.toLowerCase().replaceAll(' ', '-'),
        category_name: form.category_name,
        quantity_on_hand: Number(form.quantity_on_hand),
        reorder_level: Number(form.reorder_level),
      }
      demoStore.saveProducts(edit ? rows.map((x) => (x.id === edit.id ? row : x)) : [row, ...rows])
    }
    setModal(false)
    toast(edit ? 'Product updated' : 'Product created')
    setLoading(true)
    refresh()
  }
  const toggle = async (p) => {
    if (supabase) {
      const { error } = await supabase.from('products').update({ is_active: !p.is_active }).eq('id', p.id)
      if (error) {
        setMessage(error.message)
        return
      }
    } else {
      const rows = demoStore.getProducts() || demoProducts
      demoStore.saveProducts(rows.map((x) => (x.id === p.id ? { ...x, is_active: !x.is_active } : x)))
    }
    toast(p.is_active ? 'Product hidden from storefront' : 'Product published')
    refresh()
  }
  return (
    <>
      <PageHeading
        eyebrow="CATALOG MANAGEMENT"
        title="Products"
        description="Manage the products customers can discover and order."
        actions={
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add product
          </button>
        }
      />
      <div className="admin-stat-grid compact-stats">
        <StatCard label="Catalog products" value={items.length} note="All product records" icon={Package} />
        <StatCard
          label="Published"
          value={items.filter((x) => x.is_active).length}
          note="Visible in storefront"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Low stock"
          value={
            items.filter(
              (x) =>
                x.quantity_on_hand !== null &&
                x.quantity_on_hand !== undefined &&
                x.reorder_level !== null &&
                x.reorder_level !== undefined &&
                Number(x.quantity_on_hand) <= Number(x.reorder_level),
            ).length
          }
          note="At or below reorder point"
          icon={AlertTriangle}
          tone="orange"
        />
      </div>
      <section className="admin-panel">
        <div className="table-toolbar">
          <TableSearch value={search} onChange={setSearch} placeholder="Search by product name, SKU, or brand..." />
          <span className="toolbar-count">{filtered.length} products</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table product-admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Unit price</th>
                <th>On hand</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="product-table-cell">
                      <ProductImage src={p.image_url} alt="" />
                      <span>
                        <b>{p.name}</b>
                        <small>
                          {p.brand || '—'}
                          {p.supplier_name ? ` · ${p.supplier_name}` : ''}
                        </small>
                      </span>
                    </div>
                  </td>
                  <td className="mono">{p.sku}</td>
                  <td>{p.category_name || 'Uncategorized'}</td>
                  <td>
                    <b>{money(p.price)}</b>
                  </td>
                  <td>
                    {p.quantity_on_hand ?? 0} <small className="subtle">/ reorder {p.reorder_level ?? 0}</small>
                  </td>
                  <td>
                    <StatusPill status={p.is_active ? 'active' : 'inactive'} />
                  </td>
                  <td>
                    <div className="table-actions">
                      <button onClick={() => openEdit(p)}>Edit</button>
                      <button onClick={() => toggle(p)}>{p.is_active ? 'Deactivate' : 'Publish'}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && !items.length ? <TableSkeleton /> : filtered.length === 0 ? <TableEmpty /> : null}
        </div>
      </section>
      {message && <div className="inline-message">{message}</div>}
      {modal && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModal(false)}>
          <form className="admin-modal" onSubmit={save}>
            <div className="modal-heading">
              <div>
                <div className="eyebrow">CATALOG RECORD</div>
                <h2>{edit ? 'Edit product' : 'Add new product'}</h2>
              </div>
              <button type="button" className="icon-button" aria-label="Close" onClick={() => setModal(false)}>
                <X />
              </button>
            </div>
            <div className="modal-grid">
              <label className="field">
                <span>Product name *</span>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>SKU *</span>
                <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
              </label>
              <label className="field">
                <span>Brand</span>
                <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
              </label>
              <label className="field">
                <span>Supplier</span>
                <input
                  value={form.supplier_name}
                  onChange={(e) => setForm({ ...form, supplier_name: e.target.value })}
                  placeholder="Supplier company"
                />
              </label>
              <label className="field">
                <span>Category</span>
                <select
                  value={form.category_name}
                  onChange={(e) => setForm({ ...form, category_name: e.target.value })}
                >
                  {[
                    ...new Set([
                      'Power Tools',
                      'Hand Tools',
                      'Fasteners',
                      'Safety Equipment',
                      'Electrical',
                      'Storage & Ladders',
                      ...items.map((x) => x.category_name).filter(Boolean),
                      form.category_name,
                    ]),
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Selling price (PHP) *</span>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Cost price (PHP)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.cost_price}
                  onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Initial / current stock</span>
                <input
                  type="number"
                  min="0"
                  value={form.quantity_on_hand}
                  onChange={(e) => setForm({ ...form, quantity_on_hand: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Reorder level</span>
                <input
                  type="number"
                  min="0"
                  value={form.reorder_level}
                  onChange={(e) => setForm({ ...form, reorder_level: e.target.value })}
                />
              </label>
              <label className="field span-two">
                <span>Product image URL</span>
                <input
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="https://..."
                />
              </label>
              <label className="field span-two">
                <span>Description</span>
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>
              <label className="checkbox-line span-two">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />{' '}
                Publish in customer storefront
              </label>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {edit ? 'Save changes' : 'Create product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
