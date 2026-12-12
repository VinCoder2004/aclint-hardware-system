import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { Badge, toast } from '../../components/Shared'
import { PageHeading } from './AdminUI'

export default function AdminSettings() {
  const { user, profile, isDemo, refreshProfile } = useAuth()
  const [name, setName] = useState(profile?.full_name || user?.full_name || '')
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (profile?.full_name) setName(profile.full_name)
  }, [profile?.full_name])
  return (
    <>
      <PageHeading
        eyebrow="SYSTEM CONFIGURATION"
        title="Settings"
        description="Manage your operator profile and core store preferences."
      />
      <div className="settings-layout">
        <section className="admin-panel settings-panel">
          <div className="settings-section-title">
            <div>
              <h3>Operator profile</h3>
              <p>Basic information for your admin account.</p>
            </div>
            <div className="avatar avatar-large">{name.slice(0, 1) || 'A'}</div>
          </div>
          <label className="field">
            <span>Full name</span>
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setSaved(false)
              }}
            />
          </label>
          <label className="field">
            <span>Email address</span>
            <input value={user?.email || ''} disabled />
          </label>
          <label className="field">
            <span>Account role</span>
            <input value={user?.role || 'admin'} disabled />
          </label>
          <button
            className="btn btn-primary"
            onClick={async () => {
              if (supabase && user?.id) {
                const { error } = await supabase.rpc('update_my_profile', { p_full_name: name })
                if (error) {
                  setSaved(false)
                  toast(error.message || 'Could not save profile', 'error')
                  return
                }
                refreshProfile?.()
              }
              setSaved(true)
              toast('Profile saved')
            }}
          >
            Save profile
          </button>
          {saved && (
            <span className="save-success">
              <Check size={14} /> Profile saved
            </span>
          )}
        </section>
        <section className="admin-panel settings-panel">
          <div className="settings-section-title">
            <div>
              <h3>Store preferences</h3>
              <p>Display and operational defaults.</p>
            </div>
          </div>
          <div className="setting-row">
            <span>
              <b>Store name</b>
              <small>Customer-facing business identity</small>
            </span>
            <strong>IronStock Supply</strong>
          </div>
          <div className="setting-row">
            <span>
              <b>Trading currency</b>
              <small>Prices and report totals</small>
            </span>
            <strong>PHP (₱)</strong>
          </div>
          <div className="setting-row">
            <span>
              <b>Customer registration</b>
              <small>Public browsing and guest ordering</small>
            </span>
            <Badge tone="success">Guest checkout</Badge>
          </div>
          <div className="setting-row">
            <span>
              <b>Backend connection</b>
              <small>Database and authentication status</small>
            </span>
            <Badge tone={isDemo ? 'warning' : 'success'}>{isDemo ? 'Demo mode' : 'Supabase connected'}</Badge>
          </div>
        </section>
      </div>
    </>
  )
}
