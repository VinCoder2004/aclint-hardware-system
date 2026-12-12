import { Search } from 'lucide-react'

export const moneyAxis = (v) => `₱${Number(v).toLocaleString('en-PH')}`

export function PageHeading({ title, description, actions }) {
  return (
    <div className="admin-page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  )
}

export function TableSearch({ value, onChange, placeholder = 'Search records...' }) {
  return (
    <label className="table-search">
      <Search size={15} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </label>
  )
}

export function TableEmpty({ text = 'No records found.' }) {
  return <div className="table-empty">{text}</div>
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="skeleton-rows" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton-row">
          <span className="skeleton" style={{ width: '28%' }} />
          <span className="skeleton" style={{ width: '16%' }} />
          <span className="skeleton" style={{ width: '12%' }} />
          <span className="skeleton" style={{ width: '10%' }} />
        </div>
      ))}
    </div>
  )
}
