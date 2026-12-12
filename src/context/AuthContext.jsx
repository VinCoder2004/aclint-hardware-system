import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const AuthContext = createContext(null)
const STAFF_ROLES = ['admin', 'cashier', 'inventory']

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const profileRequestId = useRef(0)
  const [demoUser, setDemoUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ironstock_demo_user') || 'null') } catch { return null }
  })

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    let mounted = true

    const clearProfile = () => {
      profileRequestId.current += 1
      setProfile(null)
      setProfileError(null)
      setProfileLoading(false)
    }

    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return
      if (error) setProfileError(error)
      setSession(data?.session || null)
      if (data?.session?.user) {
        setProfile(null)
        setProfileLoading(true)
        await loadProfile(data.session.user.id)
      } else clearProfile()
      if (mounted) setLoading(false)
    }).catch((error) => {
      if (!mounted) return
      setProfileError(error)
      clearProfile()
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      if (!nextSession?.user) clearProfile()
      else {
        setProfile(null)
        setProfileError(null)
        setProfileLoading(true)
        queueMicrotask(() => {
          if (mounted) loadProfile(nextSession.user.id)
        })
      }
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
      profileRequestId.current += 1
    }
  }, [])

  async function loadProfile(userId) {
    if (!supabase || !userId) return { data: null, error: new Error('No authenticated user.') }
    const requestId = ++profileRequestId.current
    setProfileLoading(true)
    setProfileError(null)

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, role, is_active')
        .eq('id', userId)
        .maybeSingle()

      if (requestId === profileRequestId.current) {
        setProfile(error ? null : data)
        setProfileError(error || (!data ? new Error('Your account profile was not found.') : null))
        setProfileLoading(false)
      }
      return { data, error: error || (!data ? new Error('Your account profile was not found.') : null) }
    } catch (error) {
      if (requestId === profileRequestId.current) {
        setProfile(null)
        setProfileError(error)
        setProfileLoading(false)
      }
      return { data: null, error }
    }
  }

  async function signIn(email, password) {
    if (!supabase) {
      const user = { id: 'demo-admin', full_name: 'Alex Mercer', email, role: 'admin', is_active: true }
      setDemoUser(user)
      localStorage.setItem('ironstock_demo_user', JSON.stringify(user))
      return { error: null, user }
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error }
    const result = await loadProfile(data.user.id)
    if (result.error) {
      return { error: new Error('You signed in, but your IronStock profile could not be loaded. Please contact the administrator.') }
    }
    return { error: null, user: data.user, profile: result.data }
  }

  async function signUpCustomer({ full_name, email, password }) {
    if (!supabase) return { error: new Error('Connect Supabase to create customer accounts.') }
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name, requested_role: 'customer' } },
    })
  }

  // Staff sign-in is a separate authentication path. A valid Supabase password
  // is not enough: the authoritative public.profiles role must be a staff role.
  async function signInStaff(email, password) {
    const result = await signIn(email, password)
    if (result.error) return result
    // Preserve the local demo-preview sign-in when Supabase is not configured.
    if (!supabase) return result

    const role = result.profile?.role
    const isCustomerSignup = result.user?.user_metadata?.requested_role === 'customer'
    const isActive = result.profile?.is_active === true

    if (isCustomerSignup || !STAFF_ROLES.includes(role) || !isActive) {
      // Do not leave a customer session active in the staff portal after a
      // failed staff-login attempt. This also clears the profile in AuthContext.
      await signOut()
      return {
        error: new Error(
          isCustomerSignup || role === 'customer'
            ? 'This is a customer account. Customer accounts cannot access the staff portal. Use the customer sign-in instead.'
            : 'This account does not have an active staff role. Please contact your administrator.'
        ),
      }
    }

    return result
  }

  async function signOut() {
    profileRequestId.current += 1
    if (supabase) {
      const { error } = await supabase.auth.signOut()
      if (error) return { error }
    }
    setSession(null)
    setProfile(null)
    setProfileError(null)
    setProfileLoading(false)
    setDemoUser(null)
    localStorage.removeItem('ironstock_demo_user')
    return { error: null }
  }

  const currentProfile = session?.user?.id && profile?.id === session.user.id ? profile : null
  const user = session?.user
    ? {
        ...session.user,
        role: currentProfile?.role,
        full_name: currentProfile?.full_name || session.user.user_metadata?.full_name,
        is_active: currentProfile?.is_active,
      }
    : demoUser

  const value = useMemo(() => ({
    user,
    profile: currentProfile,
    profileLoading,
    profileError,
    session,
    loading,
    isDemo: !isSupabaseConfigured,
    signIn,
    signInStaff,
    signUpCustomer,
    signOut,
    refreshProfile: () => user?.id ? loadProfile(user.id) : Promise.resolve({ data: null, error: null }),
  }), [user, currentProfile, profileLoading, profileError, session, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
