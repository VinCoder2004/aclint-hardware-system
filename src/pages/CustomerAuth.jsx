import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff, UserRound } from 'lucide-react'
import { Brand } from '../components/Shared'
import { useAuth } from '../context/AuthContext'

export default function CustomerAuth() {
  const { user, signIn, signUpCustomer, loading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') === '/checkout' ? '/checkout' : '/'
  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (user && user.role === 'customer') navigate(next, { replace: true })
    if (user && ['admin','cashier','inventory'].includes(user.role)) navigate('/admin', { replace: true })
  }, [user, navigate, next])

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      if (mode === 'register') {
        const { data, error: err } = await signUpCustomer({ full_name: name.trim(), email: email.trim(), password })
        if (err) throw err
        if (data?.session) navigate(next, { replace: true })
        else setMessage('Account created. Check your email to confirm your account, then sign in to continue checkout.')
      } else {
        const { error: err } = await signIn(email.trim(), password)
        if (err) throw err
      }
    } catch (err) { setError(err.message || 'Unable to continue. Please try again.') }
    finally { setBusy(false) }
  }

  return <div className="login-shell customer-auth-shell"><div className="login-left"><Brand light sub="CUSTOMER ACCOUNT"/><div className="login-message"><div className="eyebrow">IRONSTOCK ONLINE STORE</div><h1>Your projects.<br/><em>Ready to build.</em></h1><p>Sign in or create an account to complete your order and keep your purchases in one place.</p></div></div><div className="login-right"><Link to="/cart" className="login-back"><ArrowLeft size={15}/> Back to cart</Link><div className="login-form-wrap"><div className="eyebrow">CUSTOMER CHECKOUT</div><h2>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h2><p>{mode === 'login' ? 'Sign in to continue to checkout.' : 'A few details to get your account started.'}</p><div className="auth-mode-switch"><button type="button" className={mode==='login'?'active':''} onClick={()=>{setMode('login');setError('');setMessage('')}}>Sign in</button><button type="button" className={mode==='register'?'active':''} onClick={()=>{setMode('register');setError('');setMessage('')}}>Create account</button></div><form onSubmit={submit}>{mode==='register'&&<label className="field"><span>Full name</span><input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name" placeholder="Your full name"/></label>}<label className="field"><span>Email address</span><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com"/></label><label className="field"><span>Password</span><div className="password-wrap"><input type={show?'text':'password'} required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='login'?'current-password':'new-password'} placeholder="At least 8 characters"/><button type="button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>{error&&<div className="form-error">{error}</div>}{message&&<div className="form-success">{message}</div>}<button className="btn btn-primary btn-full btn-lg" disabled={busy||loading}>{busy?'Please wait…':mode==='login'?'Sign in and continue':'Create account'} <ArrowRight size={17}/></button></form><div className="customer-auth-note"><UserRound size={16}/><span>Your customer account is separate from staff and administrator access.</span></div></div><div className="login-right-footer">© {new Date().getFullYear()} IronStock Supply</div></div></div>
}
