import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { demoStore } from '../lib/storage'
const CartContext = createContext(null)

// Known stock only exists in demo mode; live catalog hides exact counts (the server validates at checkout).
export const maxQuantity = (product) => {
  const q = product?.quantity_on_hand
  return q === null || q === undefined || q === '' || !Number.isFinite(Number(q)) ? Infinity : Math.max(0, Number(q))
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => demoStore.getCart())
  useEffect(() => { demoStore.saveCart(items) }, [items])
  const add = (product, quantity = 1) => setItems((old) => {
    const found = old.find((x) => x.id === product.id)
    const cap = maxQuantity(product)
    return found
      ? old.map((x) => x.id === product.id ? { ...x, quantity: Math.min(x.quantity + quantity, cap) } : x)
      : [...old, { ...product, quantity: Math.min(quantity, cap) }]
  })
  const update = (id, quantity) => setItems((old) => quantity <= 0
    ? old.filter((x) => x.id !== id)
    : old.map((x) => x.id === id ? { ...x, quantity: Math.min(quantity, maxQuantity(x)) } : x))
  const remove = (id) => setItems((old) => old.filter((x) => x.id !== id))
  const clear = () => setItems([])
  const count = items.reduce((sum, x) => sum + x.quantity, 0)
  const subtotal = items.reduce((sum, x) => sum + Number(x.price) * x.quantity, 0)
  const value = useMemo(() => ({ items, add, update, remove, clear, count, subtotal }), [items, count, subtotal])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
export const useCart = () => useContext(CartContext)
