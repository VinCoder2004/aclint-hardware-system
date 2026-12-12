import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Boxes, ClipboardList, Package, ShoppingCart, TrendingUp, Users, Warehouse } from 'lucide-react'
import { CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from 'recharts'
import { money, shortDate } from '../../lib/demoData'
import { useAuth } from '../../context/AuthContext'
import { Badge, StatusPill, StatCard } from '../../components/Shared'
import { productsData, ordersData, customersData } from './adminData'
import { PageHeading, TableEmpty, moneyAxis } from './AdminUI'

export default function AdminDashboard() {
  const { user, profile } = useAuth()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = (profile?.full_name || user?.full_name || '').split(' ')[0]
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  useEffect(() => {
    const inventoryOnly = user?.role === 'inventory'
    const jobs = inventoryOnly ? [productsData()] : [productsData(), ordersData(), customersData()]
    Promise.all(jobs)
      .then((values) => {
        setProducts(values[0])
        setOrders(values[1] || [])
        setCustomers(values[2] || [])
      })
      .catch((err) => setLoadError(err.message || 'Unable to load dashboard data.'))
      .finally(() => setLoading(false))
  }, [user?.role])
  const revenue = orders.filter((o) => o.status === 'completed').reduce((a, o) => a + Number(o.total || 0), 0)
  const pending = orders.filter((o) => o.status === 'pending').length
  const low =
    user?.role === 'cashier'
      ? null
      : products.filter(
          (p) =>
            p.quantity_on_hand !== null &&
            p.reorder_level !== null &&
            Number(p.quantity_on_hand) <= Number(p.reorder_level),
        ).length
  const now = new Date()
  const trend = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
    return {
      month: d.toLocaleString('en', { month: 'short' }),
      revenue: orders
        .filter(
          (o) =>
            o.status === 'completed' &&
            new Date(o.created_at).getFullYear() === d.getFullYear() &&
            new Date(o.created_at).getMonth() === d.getMonth(),
        )
        .reduce((s, o) => s + Number(o.total || 0), 0),
    }
  })
  return (
    <>
      <PageHeading
        eyebrow="OPERATIONS OVERVIEW"
        title={firstName ? `${greeting}, ${firstName}.` : `${greeting}.`}
        description="Here's what's happening across your supply operation today."
        actions={
          user?.role === 'inventory' ? (
            <Link to="/admin/inventory" className="btn btn-primary">
              <Warehouse size={16} /> Review inventory
            </Link>
          ) : (
            <Link to="/admin/orders" className="btn btn-primary">
              <ClipboardList size={16} /> Review orders
            </Link>
          )
        }
      />
      {loadError && <div className="inline-message">{loadError}</div>}
      <div className="admin-stat-grid">
        <StatCard
          label="Recorded revenue"
          value={user?.role === 'inventory' ? '—' : money(revenue)}
          note={user?.role === 'inventory' ? 'Not available for this role' : 'Completed and paid orders'}
          icon={TrendingUp}
        />
        <StatCard
          label="Total orders"
          value={user?.role === 'inventory' ? '—' : orders.length.toLocaleString()}
          note={user?.role === 'inventory' ? 'Not available for this role' : `${pending} awaiting action`}
          icon={ShoppingCart}
          tone="blue"
        />
        <StatCard
          label="Active products"
          value={products.filter((p) => p.is_active !== false).length.toLocaleString()}
          note="Published in catalog"
          icon={Package}
          tone="slate"
        />
        <StatCard
          label="Registered customers"
          value={user?.role === 'inventory' ? '—' : customers.length.toLocaleString()}
          note={user?.role === 'inventory' ? 'Not available for this role' : 'Unique customer records'}
          icon={Users}
          tone="green"
        />
      </div>
      <div className="dashboard-grid">
        <section className="admin-panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Sales activity</h3>
              <p>Order value from current records</p>
            </div>
            <Badge tone="neutral">6-month view</Badge>
          </div>
          {user?.role === 'inventory' ? (
            <div className="chart-empty">Sales analytics are restricted for this role.</div>
          ) : loading ? (
            <div className="chart-empty">Loading sales activity…</div>
          ) : orders.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#E88724" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#E88724" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#edf0f4" vertical={false} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8490a0', fontSize: 12 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={moneyAxis}
                    tick={{ fill: '#8490a0', fontSize: 11 }}
                    width={62}
                  />
                  <Tooltip
                    formatter={(v) => money(v)}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e8ebf0', boxShadow: '0 8px 24px #14203312' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#E88724" strokeWidth={2.5} fill="url(#revFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">
              No completed sales data yet. Activity will appear here as orders are processed.
            </div>
          )}
        </section>
        <section className="admin-panel priority-panel">
          <div className="panel-heading">
            <div>
              <h3>Needs attention</h3>
              <p>Items that may need a follow-up</p>
            </div>
          </div>
          {user?.role !== 'inventory' && (
            <div className="priority-row">
              <span className="priority-icon warning">
                <ClipboardList size={17} />
              </span>
              <div>
                <b>{pending} {pending === 1 ? 'order' : 'orders'} to review</b>
                <small>Check new requests and confirm fulfillment</small>
              </div>
              <Link to="/admin/orders">View</Link>
            </div>
          )}
          <div className="priority-row">
            <span className="priority-icon danger">
              <Boxes size={17} />
            </span>
            <div>
              <b>{low === null ? 'Inventory health restricted' : `${low} low-stock ${low === 1 ? 'product' : 'products'}`}</b>
              <small>{low === null ? 'Not available for this role' : 'At or below their reorder point'}</small>
            </div>
            {user?.role !== 'cashier' && <Link to="/admin/inventory">Review</Link>}
          </div>
          {user?.role !== 'inventory' && (
            <div className="priority-row">
              <span className="priority-icon info">
                <Users size={17} />
              </span>
              <div>
                <b>{customers.length} customer {customers.length === 1 ? 'record' : 'records'}</b>
                <small>Customer information and purchase history</small>
              </div>
              <Link to="/admin/customers">Open</Link>
            </div>
          )}
          <div className="panel-footer-note">Keep product availability and order statuses up to date.</div>
        </section>
      </div>
      {user?.role !== 'inventory' && (
        <section className="admin-panel recent-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent orders</h3>
              <p>Latest requests across customer channels</p>
            </div>
            <Link className="text-link" to="/admin/orders">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order reference</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Order total</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td>
                      <b className="mono">{o.order_number}</b>
                    </td>
                    <td>
                      <b>{o.customer_name}</b>
                      <small>{o.company_name || o.customer_email}</small>
                    </td>
                    <td>{shortDate(o.created_at)}</td>
                    <td>{o.items_count || o.items?.length || 1}</td>
                    <td>
                      <b>{money(o.total)}</b>
                    </td>
                    <td>
                      <StatusPill status={o.status} />
                    </td>
                    <td>
                      <Link className="row-more" to="/admin/orders">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!orders.length && <TableEmpty text="No orders have been submitted yet." />}
          </div>
        </section>
      )}
    </>
  )
}
