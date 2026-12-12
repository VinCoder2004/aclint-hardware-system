import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, ClipboardList, Download, ShoppingCart, Warehouse, X } from 'lucide-react'
import { demoOrders, money, shortDate, products as demoProducts } from '../../lib/demoData'
import { demoStore } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { StatusPill, StatCard, toast, useEscape } from '../../components/Shared'
import { ordersData } from './adminData'
import { PageHeading, TableSearch, TableEmpty, TableSkeleton } from './AdminUI'

export default function AdminOrders() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [message, setMessage] = useState('')
  const [selected, setSelected] = useState(null)
  useEscape(() => setSelected(null), Boolean(selected))
  const refresh = () =>
    ordersData()
      .then(setItems)
      .catch((err) => setMessage(err.message || 'Unable to load orders.'))
      .finally(() => setLoading(false))
  useEffect(() => {
    refresh()
  }, [])
  const filtered = items.filter(
    (o) =>
      (filter === 'all' || o.status === filter) &&
      `${o.order_number} ${o.customer_name} ${o.company_name || ''} ${o.customer_email}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  )
  const allowedNext = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['processing', 'cancelled'],
    processing: ['ready', 'cancelled'],
    ready: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  }
  const changeStatus = async (o, status) => {
    if (!allowedNext[o.status]?.includes(status)) return
    setMessage('')
    if (supabase) {
      const { error } = await supabase.rpc('update_order_status', { p_order_id: o.id, p_status: status })
      if (error) {
        setMessage(error.message)
        return
      }
    } else {
      const rows = demoStore.getOrders() || demoOrders
      demoStore.saveOrders(rows.map((x) => (x.id === o.id ? { ...x, status } : x)))
      if (status === 'cancelled' && o.status !== 'cancelled' && o.items?.length) {
        const stock = demoStore.getProducts() || demoProducts
        demoStore.saveProducts(
          stock.map((p) => {
            const line = o.items.find((i) => i.id === p.id)
            return line ? { ...p, quantity_on_hand: Number(p.quantity_on_hand || 0) + Number(line.quantity || 0) } : p
          }),
        )
      }
    }
    toast(`Order marked ${status}`)
    setLoading(true)
    refresh()
  }
  const exportCsv = () => {
    const csv = [
      'Order,Customer,Email,Date,Total,Status',
      ...filtered.map((o) =>
        [o.order_number, o.customer_name, o.customer_email, o.created_at, o.total, o.status]
          .map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`)
          .join(','),
      ),
    ].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'ironstock-orders.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <>
      <PageHeading
        eyebrow="ORDER MANAGEMENT"
        title="Orders & sales"
        description="Review customer requests, confirm fulfillment, and record completed sales."
        actions={
          <button className="btn btn-secondary" onClick={exportCsv}>
            <Download size={16} /> Export CSV
          </button>
        }
      />
      <div className="admin-stat-grid compact-stats">
        <StatCard label="All orders" value={items.length} note="Customer order requests" icon={ShoppingCart} />
        <StatCard
          label="Needs review"
          value={items.filter((o) => o.status === 'pending').length}
          note="Newly submitted"
          icon={ClipboardList}
          tone="orange"
        />
        <StatCard
          label="In progress"
          value={items.filter((o) => ['confirmed', 'processing', 'ready'].includes(o.status)).length}
          note="Being fulfilled"
          icon={Warehouse}
          tone="blue"
        />
        <StatCard
          label="Completed"
          value={items.filter((o) => o.status === 'completed').length}
          note="Closed orders"
          icon={CheckCircle2}
          tone="green"
        />
      </div>
      <section className="admin-panel">
        <div className="table-toolbar">
          <TableSearch value={search} onChange={setSearch} placeholder="Search order reference or customer..." />
          <select className="table-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {['pending', 'confirmed', 'processing', 'ready', 'completed', 'cancelled'].map((s) => (
              <option key={s} value={s}>
                {s.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
          <span className="toolbar-count">{filtered.length} orders</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order reference</th>
                <th>Customer</th>
                <th>Date submitted</th>
                <th>Fulfillment</th>
                <th>Total</th>
                <th>Status</th>
                <th>Details</th>
                <th>Update status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id}>
                  <td>
                    <b className="mono">{o.order_number}</b>
                  </td>
                  <td>
                    <b>{o.customer_name}</b>
                    <small>{o.company_name || o.customer_email}</small>
                  </td>
                  <td>{shortDate(o.created_at)}</td>
                  <td>{o.fulfillment || '—'}</td>
                  <td>
                    <b>{money(o.total)}</b>
                  </td>
                  <td>
                    <StatusPill status={o.status} />
                  </td>
                  <td>
                    <button className="table-actions-button" onClick={() => setSelected(o)}>
                      View items
                    </button>
                  </td>
                  <td>
                    <select
                      className="inline-status"
                      value={o.status}
                      onChange={(e) => changeStatus(o, e.target.value)}
                    >
                      <option value={o.status}>{o.status.replaceAll('_', ' ')}</option>
                      {(allowedNext[o.status] || []).map((s) => (
                        <option key={s} value={s}>
                          {s.replaceAll('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && !items.length ? (
            <TableSkeleton />
          ) : filtered.length === 0 ? (
            <TableEmpty text="No orders match your search." />
          ) : null}
        </div>
      </section>
      {message && <div className="form-error">{message}</div>}
      <div className="admin-hint">
        <AlertTriangle size={16} /> Mark an order as completed only after fulfillment and payment have been verified.
        Stock is reserved when a customer submits an order and restored if an order is cancelled.
      </div>
      {selected && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setSelected(null)}>
          <div className="admin-modal order-detail-modal">
            <div className="modal-heading">
              <div>
                <div className="eyebrow">ORDER DETAILS</div>
                <h2>{selected.order_number}</h2>
              </div>
              <button className="icon-button" aria-label="Close" onClick={() => setSelected(null)}>
                <X />
              </button>
            </div>
            <div className="order-customer-summary">
              <div>
                <small>CUSTOMER</small>
                <b>{selected.customer_name}</b>
                <span>{selected.company_name || selected.customer_email}</span>
              </div>
              <div>
                <small>FULFILLMENT</small>
                <b>{selected.fulfillment || '—'}</b>
                <span>
                  {selected.delivery_address ||
                    selected.address ||
                    (selected.fulfillment === 'Pickup' ? 'Customer pickup' : 'Address to be confirmed')}
                </span>
              </div>
              <div>
                <small>PAYMENT</small>
                <b>{selected.payment_method || '—'}</b>
                <span>{shortDate(selected.created_at)}</span>
              </div>
            </div>
            <h3 className="modal-subtitle">Items ordered</h3>
            {selected.items?.length ? (
              <div className="order-detail-items">
                {selected.items.map((it, i) => (
                  <div key={it.id || i}>
                    <span>
                      <b>{it.product_name || it.name}</b>
                      <small>
                        {it.sku || it.brand || ''} · Qty {it.quantity}
                      </small>
                    </span>
                    <strong>
                      {money(it.line_total ?? Number(it.price || it.unit_price) * Number(it.quantity || 1))}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="table-empty">
                This preview record has summary data only; item-level details are not available.
              </div>
            )}
            <div className="order-detail-total">
              <span>Order total</span>
              <b>{money(selected.total)}</b>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
