import { CheckCircle2, Users, Warehouse } from 'lucide-react'
import { useEffect, useState } from 'react'
import { money } from '../../lib/demoData'
import { StatusPill, StatCard } from '../../components/Shared'
import { customersData } from './adminData'
import { PageHeading, TableSearch, TableEmpty, TableSkeleton } from './AdminUI'

export default function AdminCustomers() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    customersData()
      .then(setItems)
      .catch((err) => setMessage(err.message || 'Unable to load customers.'))
      .finally(() => setLoading(false))
  }, [])
  const filtered = items.filter((c) =>
    `${c.full_name || c.name} ${c.company_name || ''} ${c.email || ''}`.toLowerCase().includes(search.toLowerCase()),
  )
  return (
    <>
      <PageHeading
        eyebrow="CUSTOMER DIRECTORY"
        title="Customers"
        description="A shared directory of customers and companies across submitted orders."
      />
      <div className="admin-stat-grid compact-stats">
        <StatCard label="Customer records" value={items.length} note="Unique email addresses" icon={Users} />
        <StatCard
          label="Active customers"
          value={items.filter((x) => x.status !== 'inactive').length}
          note="Available for new orders"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Company accounts"
          value={items.filter((x) => x.company_name).length}
          note="Business customers"
          icon={Warehouse}
          tone="blue"
        />
      </div>
      <section className="admin-panel">
        <div className="table-toolbar">
          <TableSearch value={search} onChange={setSearch} placeholder="Search customer name, company, or email..." />
          <span className="toolbar-count">{filtered.length} customers</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Company</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Total spent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td>
                    <b>{c.full_name || c.name}</b>
                  </td>
                  <td>{c.company_name || '—'}</td>
                  <td>{c.email}</td>
                  <td>{c.phone || '—'}</td>
                  <td>{c.total_orders ?? '—'}</td>
                  <td>
                    <b>{money(c.total_spent || 0)}</b>
                  </td>
                  <td>
                    <StatusPill status={c.status || 'active'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && !items.length ? (
            <TableSkeleton />
          ) : filtered.length === 0 ? (
            <TableEmpty text="No customer records yet. They will appear when customers submit orders." />
          ) : null}
        </div>
      </section>
      {message && <div className="inline-message">{message}</div>}
    </>
  )
}
