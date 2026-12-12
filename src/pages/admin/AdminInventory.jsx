import { useEffect, useState } from 'react'
import { AlertTriangle, Boxes, Package, Plus, Warehouse, X } from 'lucide-react'
import { money, products as demoProducts } from '../../lib/demoData'
import { demoStore } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { StatusPill, StatCard, toast, useEscape } from '../../components/Shared'
import { productsData } from './adminData'
import { PageHeading, TableSearch, TableEmpty, TableSkeleton } from './AdminUI'

export default function AdminInventory() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [restock, setRestock] = useState(null)
  const [restockQty, setRestockQty] = useState('')
  useEscape(() => setRestock(null), Boolean(restock))
  const refresh = () =>
    productsData()
      .then(setItems)
      .catch((err) => setMessage(err.message || 'Unable to load products.'))
      .finally(() => setLoading(false))
  useEffect(() => {
    refresh()
  }, [])
  const low = items.filter((p) => Number(p.quantity_on_hand) <= Number(p.reorder_level))
  const filtered = items.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(search.toLowerCase()))
  const openRestock = (p) => {
    setMessage('')
    setRestockQty('')
    setRestock(p)
  }
  const confirmRestock = async (e) => {
    e.preventDefault()
    const p = restock
    const qty = Number(restockQty)
    if (!Number.isFinite(qty) || qty <= 0) {
      setMessage('Enter a valid positive quantity.')
      return
    }
    if (supabase) {
      const { error } = await supabase.rpc('record_stock_movement', {
        p_product_id: p.id,
        p_movement_type: 'stock_in',
        p_quantity: qty,
        p_reference: 'MANUAL RESTOCK',
        p_notes: 'Restock recorded in inventory console',
      })
      if (error) {
        setMessage(error.message)
        return
      }
    } else {
      const rows = demoStore.getProducts() || demoProducts
      demoStore.saveProducts(
        rows.map((x) => (x.id === p.id ? { ...x, quantity_on_hand: Number(x.quantity_on_hand || 0) + qty } : x)),
      )
    }
    setRestock(null)
    toast(`Added ${qty} to ${p.name}`)
    setLoading(true)
    refresh()
  }
  return (
    <>
      <PageHeading
        eyebrow="STOCK CONTROL"
        title="Inventory"
        description="Monitor current stock, reorder points, and inventory health."
      />
      <div className="admin-stat-grid compact-stats">
        <StatCard label="Tracked products" value={items.length} note="Products with stock records" icon={Boxes} />
        <StatCard
          label="Low stock warnings"
          value={low.filter((p) => Number(p.quantity_on_hand) > 0).length}
          note="At or below reorder point"
          icon={AlertTriangle}
          tone="orange"
        />
        <StatCard
          label="Out of stock"
          value={items.filter((p) => Number(p.quantity_on_hand) <= 0).length}
          note="No quantity available"
          icon={Package}
          tone="red"
        />
        <StatCard
          label="Total units on hand"
          value={items.reduce((s, p) => s + Number(p.quantity_on_hand || 0), 0).toLocaleString()}
          note="Across tracked products"
          icon={Warehouse}
          tone="blue"
        />
      </div>
      <section className="admin-panel">
        <div className="table-toolbar">
          <TableSearch value={search} onChange={setSearch} placeholder="Search products by SKU or name..." />
          <span className="toolbar-count">{filtered.length} stock records</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Current stock</th>
                <th>Reorder level</th>
                <th>Stock health</th>
                <th>Stock value</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const q = Number(p.quantity_on_hand || 0),
                  r = Number(p.reorder_level || 0)
                return (
                  <tr key={p.id}>
                    <td>
                      <b>{p.name}</b>
                      <small>{p.category_name || '—'}</small>
                    </td>
                    <td className="mono">{p.sku}</td>
                    <td>
                      <b>{q.toLocaleString()}</b> {p.unit || 'units'}
                    </td>
                    <td>{r.toLocaleString()}</td>
                    <td>
                      <StatusPill status={q <= 0 ? 'out_of_stock' : q <= r ? 'low_stock' : 'active'} />
                    </td>
                    <td>{money(q * Number(p.cost_price || 0))}</td>
                    <td>
                      <button className="table-action-button" onClick={() => openRestock(p)}>
                        <Plus size={14} /> Restock
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loading && !items.length ? <TableSkeleton /> : filtered.length === 0 ? <TableEmpty /> : null}
        </div>
      </section>
      {message && <div className="inline-message">{message}</div>}
      <div className="admin-hint">
        <AlertTriangle size={16} /> Stock quantities are updated by order reservations, cancellations, and recorded
        inventory movements.
      </div>
      {restock && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setRestock(null)}>
          <form className="admin-modal modal-small" onSubmit={confirmRestock}>
            <div className="modal-heading">
              <div>
                <div className="eyebrow">STOCK IN</div>
                <h2>Restock product</h2>
              </div>
              <button type="button" className="icon-button" aria-label="Close" onClick={() => setRestock(null)}>
                <X />
              </button>
            </div>
            <p className="subtle" style={{ fontSize: 12, margin: '-6px 0 14px' }}>
              {restock.name} · currently {Number(restock.quantity_on_hand || 0).toLocaleString()}{' '}
              {restock.unit || 'units'}
            </p>
            <label className="field">
              <span>Quantity to add</span>
              <input
                autoFocus
                required
                type="number"
                min="1"
                step="1"
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
              />
            </label>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setRestock(null)}>
                Cancel
              </button>
              <button className="btn btn-primary">Add stock</button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
