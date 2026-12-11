import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const authHeader = req.headers.get('Authorization') || ''
    if (!authHeader.startsWith('Bearer ')) throw new Error('Missing authorization token.')
    const url = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const callerClient = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } })
    const { data: caller, error: callerError } = await callerClient.auth.getUser()
    if (callerError || !caller.user) throw new Error('Unauthorized.')
    const adminClient = createClient(url, serviceKey)
    const { data: profile, error: profileError } = await adminClient.from('profiles').select('role,is_active').eq('id', caller.user.id).single()
    if (profileError || profile.role !== 'admin' || !profile.is_active) throw new Error('Only active administrators can create staff accounts.')

    const body = await req.json()
    const full_name = String(body.full_name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    const role = String(body.role || 'cashier')
    if (!full_name || !email || password.length < 8) throw new Error('Name, email, and a password of at least 8 characters are required.')
    if (!['admin', 'cashier', 'inventory'].includes(role)) throw new Error('Invalid role.')

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { full_name },
    })
    if (createError) throw createError
    const { error: updateError } = await adminClient.from('profiles').upsert({ id: created.user.id, full_name, email, role, is_active: true })
    if (updateError) throw updateError

    return new Response(JSON.stringify({ id: created.user.id, email, full_name, role }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message || 'Unable to create user.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400,
    })
  }
})
