const read = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback } catch { return fallback }
}
export const demoStore = {
  getProducts: () => read('ironstock_products', null),
  saveProducts: (items) => localStorage.setItem('ironstock_products', JSON.stringify(items)),
  getOrders: () => read('ironstock_orders', null),
  saveOrders: (items) => localStorage.setItem('ironstock_orders', JSON.stringify(items)),
  getCart: () => read('ironstock_cart', []),
  saveCart: (items) => localStorage.setItem('ironstock_cart', JSON.stringify(items)),
}
