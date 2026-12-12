import { useEffect, useState } from 'react'
import { CheckCircle2, Plus, ShieldCheck, Users, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { Badge, StatusPill, StatCard, toast, useEscape } from '../../components/Shared'
import { PageHeading, TableSkeleton } from './AdminUI'

export default function AdminUsers() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'cashier' })
  useEscape(() => setModal(false), modal)
  const refresh = async () => {
    if (supabase) {
      const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
      if (error) setMessage(error.message)
      else setItems(data || [])
    } else
      setItems([
        { id: 'demo-admin', full_name: 'Alex Mercer', email: 'admin@ironstock.demo', role: 'admin', is_active: true },
        {
          id: 'demo-cashier',
          full_name: 'Sarah Connor',
          email: 'sarah@ironstock.demo',
          role: 'cashier',
          is_active: true,
        },
        {
          id: 'demo-inventory',
          full_name: 'John Davis',
          email: 'john@ironstock.demo',
          role: 'inventory',
          is_active: true,
        },
      ])
    setLoading(false)
  }
  useEffect(() => {
    refresh()
  }, [])
  const create = async (e) => {
    e.preventDefault()
    setMessage('')
    if (supabase) {
      const { error } = await supabase.functions.invoke('create-user', { body: form })
      if (error) {
        setMessage(error.message)
        return
      }
    } else {
      setItems((old) => [{ id: `demo-${Date.now()}`, ...form, is_active: true }, ...old])
    }
    setModal(false)
    setForm({ full_name: '', email: '', password: '', role: 'cashier' })
    toast('Operator account created')
    if (supabase) refresh()
  }
  const toggle = async (p) => {
    if (p.id === user?.id) {
      setMessage('You cannot deactivate your own account.')
      return
    }
    if (p.role === 'admin') {
      setMessage('Administrator accounts cannot be deactivated from this screen.')
      return
    }
    if (supabase) {
      const { error } = await supabase.from('profiles').update({ is_active: !p.is_active }).eq('id', p.id)
      if (error) {
        setMessage(error.message)
        return
      }
    } else setItems((old) => old.map((x) => (x.id === p.id ? { ...x, is_active: !x.is_active } : x)))
  }
  return (
    <>
      <PageHeading
        eyebrow="ACCESS & PERMISSIONS"
        title="User management"
        description="Create staff accounts and control access to the IronStock console."
        actions={
          <button className="btn btn-primary" onClick={() => setModal(true)}>
            <Plus size={16} /> Add operator
          </button>
        }
      />
      <div className="admin-stat-grid compact-stats">
        <StatCard label="Total accounts" value={items.length} note="Registered operators" icon={Users} />
        <StatCard
          label="Administrators"
          value={items.filter((x) => x.role === 'admin').length}
          note="Full system access"
          icon={ShieldCheck}
          tone="blue"
        />
        <StatCard
          label="Active staff"
          value={items.filter((x) => x.is_active && x.role !== 'admin').length}
          note="Cashier and inventory roles"
          icon={CheckCircle2}
          tone="green"
        />
      </div>
      <section className="admin-panel">
        <div className="table-toolbar">
          <b className="toolbar-title">Operator directory</b>
          <span className="toolbar-count">Role-based access control</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Operator</th>
                <th>Email address</th>
                <th>Role</th>
                <th>Status</th>
                <th>Access control</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="user-table-cell">
                      <span className="avatar">{p.full_name?.slice(0, 1) || 'U'}</span>
                      <b>{p.full_name}</b>
                    </div>
                  </td>
                  <td>{p.email || '—'}</td>
                  <td>
                    <Badge tone={p.role === 'admin' ? 'info' : 'neutral'}>
                      {p.role === 'admin' ? 'Administrator' : p.role === 'inventory' ? 'Inventory Staff' : 'Cashier'}
                    </Badge>
                  </td>
                  <td>
                    <StatusPill status={p.is_active ? 'active' : 'inactive'} />
                  </td>
                  <td>
                    {p.role === 'admin' ? (
                      <span className="subtle">Protected admin</span>
                    ) : (
                      <button className="table-actions-button" onClick={() => toggle(p)}>
                        {p.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && !items.length && <TableSkeleton />}
        </div>
      </section>
      <div className="role-note">
        <ShieldCheck size={18} />
        <div>
          <b>Permission boundaries are enforced by Supabase RLS.</b>
          <p>
            Cashiers manage customers and sales. Inventory staff manage catalog and stock. Administrators manage all
            modules and accounts.
          </p>
        </div>
      </div>
      {message && <div className="inline-message">{message}</div>}
      {modal && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModal(false)}>
          <form className="admin-modal modal-small" onSubmit={create}>
            <div className="modal-heading">
              <div>
                <div className="eyebrow">TEAM ACCESS</div>
                <h2>Create operator account</h2>
              </div>
              <button type="button" className="icon-button" aria-label="Close" onClick={() => setModal(false)}>
                <X />
              </button>
            </div>
            <div className="modal-grid single">
              <label className="field">
                <span>Full name</span>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Email address</span>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Temporary password</span>
                <input
                  required
                  minLength="8"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Role</span>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="cashier">Cashier</option>
                  <option value="inventory">Inventory Staff</option>
                  <option value="admin">Administrator</option>
                </select>
              </label>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary">Create account</button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
