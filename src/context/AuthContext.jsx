import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [demoUser, setDemoUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ironstock_demo_user') || 'null') } catch { return null }
  })

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    let mounted = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      setSession(data.session)
      if (data.session?.user) await loadProfile(data.session.user.id)
      if (mounted) setLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (!nextSession?.user) setProfile(null)
      else queueMicrotask(() => loadProfile(nextSession.user.id))
    })
    return () => { mounted = false; listener.subscription.unsubscribe() }
  }, [])

  async function loadProfile(userId) {
    if (!supabase) return null
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    if (!error) setProfile(data)
    return data
  }
  async function signIn(email, password) {
    if (!supabase) {
      const user = { id: 'demo-admin', full_name: 'Alex Mercer', email, role: 'admin', is_active: true }
      setDemoUser(user); localStorage.setItem('ironstock_demo_user', JSON.stringify(user)); return { error: null }
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error }
  }
  async function signUpCustomer({ full_name, email, password }) {
    if (!supabase) return { error: new Error('Connect Supabase to create customer accounts.') }
    return supabase.auth.signUp({
      email, password,
      options: { data: { full_name, requested_role: 'customer' } },
    })
  }
  async function signOut() {
    if (supabase) await supabase.auth.signOut()
    setSession(null); setProfile(null); setDemoUser(null); localStorage.removeItem('ironstock_demo_user')
  }
  const user = session?.user ? { ...session.user, role: profile?.role, full_name: profile?.full_name || session.user.user_metadata?.full_name, is_active: profile?.is_active } : demoUser
  const value = useMemo(() => ({ user, profile, session, loading, isDemo: !isSupabaseConfigured, signIn, signUpCustomer, signOut, refreshProfile: () => user?.id && loadProfile(user.id) }), [user, profile, session, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
