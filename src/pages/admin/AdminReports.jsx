import { useEffect, useState } from 'react'
import { Boxes, CheckCircle2, FileDown, ShoppingCart, TrendingUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { money, shortDate } from '../../lib/demoData'
import { Badge, StatusPill, StatCard } from '../../components/Shared'
import { productsData, ordersData } from './adminData'
import { PageHeading, TableEmpty, moneyAxis } from './AdminUI'

export default function AdminReports() {
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  useEffect(() => {
    Promise.all([ordersData(), productsData()])
      .then(([o, p]) => {
        setOrders(o)
        setProducts(p)
      })
      .catch((err) => setLoadError(err.message || 'Unable to load reports.'))
      .finally(() => setLoading(false))
  }, [])
  const currentYear = new Date().getFullYear()
  const completed = orders.filter(
    (o) => o.status === 'completed' && new Date(o.created_at).getFullYear() === currentYear,
  )
  const revenue = completed.reduce((a, o) => a + Number(o.total || 0), 0)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const revenueByMonth = months.map((month, index) => ({
    month,
    revenue: completed
      .filter((o) => new Date(o.created_at).getMonth() === index)
      .reduce((a, o) => a + Number(o.total || 0), 0),
  }))
  const categoryMap = {}
  products.forEach(
    (p) => (categoryMap[p.category_name || 'Other'] = (categoryMap[p.category_name || 'Other'] || 0) + 1),
  )
  const cats = Object.entries(categoryMap).map(([category, count]) => ({ category, count }))
  const download = () => {
    const csv = [
      'Order,Date,Customer,Total,Status',
      ...orders.map((o) =>
        [o.order_number, o.created_at, o.customer_name, o.total, o.status]
          .map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`)
          .join(','),
      ),
    ].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'ironstock-report.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <>
      {loadError && <div className="inline-message">{loadError}</div>}
      <PageHeading
        eyebrow="BUSINESS INTELLIGENCE"
        title="Reports & analytics"
        description="An operational view of sales, customer demand, and inventory position."
        actions={
          <button className="btn btn-secondary" onClick={download}>
            <FileDown size={16} /> Export report
          </button>
        }
      />
      <div className="admin-stat-grid compact-stats">
        <StatCard label="Completed revenue" value={money(revenue)} note="Completed orders only" icon={TrendingUp} />
        <StatCard
          label="Orders completed"
          value={completed.length}
          note="Closed sales records"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Average order value"
          value={money(completed.length ? revenue / completed.length : 0)}
          note="Completed revenue ÷ orders"
          icon={ShoppingCart}
          tone="blue"
        />
        <StatCard
          label="Catalog categories"
          value={cats.length}
          note="Categories represented"
          icon={Boxes}
          tone="slate"
        />
      </div>
      <div className="dashboard-grid reports-grid">
        <section className="admin-panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Monthly revenue</h3>
              <p>Based on completed orders in the current year</p>
            </div>
          </div>
          {loading ? (
            <div className="chart-empty">Loading report…</div>
          ) : (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByMonth}>
                  <CartesianGrid stroke="#edf0f4" vertical={false} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8490a0', fontSize: 12 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={moneyAxis}
                    tick={{ fill: '#8490a0', fontSize: 11 }}
                    width={62}
                  />
                  <Tooltip formatter={(v) => money(v)} />
                  <Bar dataKey="revenue" fill="#E88724" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
        <section className="admin-panel">
          <div className="panel-heading">
            <div>
              <h3>Products by category</h3>
              <p>Current catalog distribution</p>
            </div>
          </div>
          <div className="category-report-list">
            {cats
              .sort((a, b) => b.count - a.count)
              .map((c) => (
                <div key={c.category}>
                  <div className="category-report-label">
                    <b>{c.category}</b>
                    <span>{c.count} products</span>
                  </div>
                  <div className="report-bar">
                    <i style={{ width: `${products.length ? (c.count / products.length) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>
      <section className="admin-panel">
        <div className="panel-heading">
          <div>
            <h3>Order register</h3>
            <p>All order requests and their current status</p>
          </div>
          <Badge tone="neutral">{orders.length} records</Badge>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="mono">{o.order_number}</td>
                  <td>{o.customer_name}</td>
                  <td>{shortDate(o.created_at)}</td>
                  <td>{money(o.total)}</td>
                  <td>
                    <StatusPill status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!orders.length && <TableEmpty text="Reports will populate as customer orders are processed." />}
        </div>
      </section>
    </>
  )
}
