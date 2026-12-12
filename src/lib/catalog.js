import { useEffect, useState } from 'react'
import { demoStore } from './storage'
import { products as demoProducts } from './demoData'
import { supabase } from './supabase'

export const slugify = (s = '') => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

let cache = null
let cacheAt = 0
export async function fetchCatalog() {
  if (!supabase) return (demoStore.getProducts() || demoProducts).filter(p => p.is_active !== false)
  if (cache && Date.now() - cacheAt < 30000) return cache
  const { data, error } = await supabase.rpc('get_public_catalog')
  if (error) throw error
  cache = (data || []).filter(p => p.is_active !== false)
  cacheAt = Date.now()
  return cache
}

export function deriveCategories(products) {
  const map = new Map()
  products.forEach(p => {
    if (!p.category_name) return
    const id = slugify(p.category_name)
    const entry = map.get(id) || { id, name: p.category_name, count: 0 }
    entry.count++
    map.set(id, entry)
  })
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function useCatalog() {
  const [state, setState] = useState({ products: [], loading: true, error: '' })
  useEffect(() => {
    let alive = true
    fetchCatalog()
      .then(products => alive && setState({ products, loading: false, error: '' }))
      .catch(err => alive && setState({ products: [], loading: false, error: err.message || 'Unable to load the catalog.' }))
    return () => { alive = false }
  }, [])
  return state
}
