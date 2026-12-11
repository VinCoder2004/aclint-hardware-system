import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { demoStore } from '../lib/storage'
const CartContext = createContext(null)
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => demoStore.getCart())
  useEffect(() => demoStore.saveCart(items), [items])
  const add = (product, quantity = 1) => setItems((old) => {
    const found = old.find((x) => x.id === product.id)
    return found ? old.map((x) => x.id === product.id ? { ...x, quantity: x.quantity + quantity } : x) : [...old, { ...product, quantity }]
  })
  const update = (id, quantity) => setItems((old) => quantity <= 0 ? old.filter((x) => x.id !== id) : old.map((x) => x.id === id ? { ...x, quantity } : x))
  const remove = (id) => setItems((old) => old.filter((x) => x.id !== id))
  const clear = () => setItems([])
  const count = items.reduce((sum, x) => sum + x.quantity, 0)
  const subtotal = items.reduce((sum, x) => sum + Number(x.price) * x.quantity, 0)
  const value = useMemo(() => ({ items, add, update, remove, clear, count, subtotal }), [items, count, subtotal])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
export const useCart = () => useContext(CartContext)
