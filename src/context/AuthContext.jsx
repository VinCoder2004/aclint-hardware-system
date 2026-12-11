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
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      if (data.session?.user) await loadProfile(data.session.user.id)
      setLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user) await loadProfile(nextSession.user.id)
      else setProfile(null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function loadProfile(userId) {
    if (!supabase) return
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    setProfile(data)
  }

  async function signIn(email, password) {
    if (!supabase) {
      const user = { id: 'demo-admin', full_name: 'Alex Mercer', email, role: 'admin', is_active: true }
      setDemoUser(user); localStorage.setItem('ironstock_demo_user', JSON.stringify(user)); return { error: null }
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error }
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut()
    setSession(null); setProfile(null); setDemoUser(null); localStorage.removeItem('ironstock_demo_user')
  }

  const user = session?.user ? { ...session.user, role: profile?.role } : demoUser
  const value = useMemo(() => ({ user, profile, session, loading, isDemo: !isSupabaseConfigured, signIn, signOut, refreshProfile: () => user?.id && loadProfile(user.id) }), [user, profile, session, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
