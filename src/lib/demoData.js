export const categories = [
  { id: 'power-tools', name: 'Power Tools', icon: 'Hammer' },
  { id: 'hand-tools', name: 'Hand Tools', icon: 'Wrench' },
  { id: 'fasteners', name: 'Fasteners', icon: 'Nut' },
  { id: 'safety', name: 'Safety Equipment', icon: 'ShieldCheck' },
  { id: 'electrical', name: 'Electrical', icon: 'Zap' },
  { id: 'storage', name: 'Storage & Ladders', icon: 'Package' },
]

export const products = [
  { id: 'p1', name: '20V Cordless Drill Driver Kit', sku: 'IS-PT-2048', brand: 'IronClad', category_id: 'power-tools', category_name: 'Power Tools', description: 'A dependable 20V drill driver with variable speed, a compact body, and a two-battery kit for demanding jobs.', price: 4290, cost_price: 3180, unit: 'set', quantity_on_hand: 23, reorder_level: 12, image_url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=85', is_active: true, featured: true },
  { id: 'p2', name: 'Premium Impact Socket Set', sku: 'IS-HT-0091', brand: 'IronClad', category_id: 'hand-tools', category_name: 'Hand Tools', description: 'Chrome-moly impact sockets with a durable case. Built for shop and site use.', price: 2490, cost_price: 1750, unit: 'set', quantity_on_hand: 48, reorder_level: 15, image_url: 'https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?auto=format&fit=crop&w=900&q=85', is_active: true, featured: true },
  { id: 'p3', name: 'Heavy-Duty Masonry Drill Bit', sku: 'IS-PT-0312', brand: 'BuildPro', category_id: 'power-tools', category_name: 'Power Tools', description: 'Carbide-tipped masonry bit designed for reliable drilling into concrete and block.', price: 385, cost_price: 210, unit: 'pc', quantity_on_hand: 86, reorder_level: 20, image_url: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=85', is_active: true },
  { id: 'p4', name: 'High-Tensile Hex Bolt M12', sku: 'IS-FS-M1201', brand: 'FixRight', category_id: 'fasteners', category_name: 'Fasteners', description: 'Zinc-finished high-tensile hex bolts for structural and general fastening applications.', price: 18, cost_price: 9.5, unit: 'pc', quantity_on_hand: 1240, reorder_level: 250, image_url: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=900&q=85', is_active: true },
  { id: 'p5', name: 'Industrial Safety Helmet', sku: 'IS-SF-0024', brand: 'SafeSite', category_id: 'safety', category_name: 'Safety Equipment', description: 'Adjustable industrial hard hat with a comfortable harness and impact-resistant shell.', price: 560, cost_price: 330, unit: 'pc', quantity_on_hand: 34, reorder_level: 20, image_url: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=900&q=85', is_active: true, featured: true },
  { id: 'p6', name: 'Professional Combination Wrench Set', sku: 'IS-HT-0068', brand: 'IronClad', category_id: 'hand-tools', category_name: 'Hand Tools', description: 'A versatile metric wrench set with a polished finish and organized roll pouch.', price: 1790, cost_price: 1120, unit: 'set', quantity_on_hand: 16, reorder_level: 10, image_url: 'https://images.unsplash.com/photo-1581147036324-c1c89c2c8b5c?auto=format&fit=crop&w=900&q=85', is_active: true },
  { id: 'p7', name: 'Heavy-Duty Extension Cord 15m', sku: 'IS-EL-1507', brand: 'VoltEdge', category_id: 'electrical', category_name: 'Electrical', description: 'Rugged extension cord for workshops and job sites with a reinforced outer jacket.', price: 980, cost_price: 610, unit: 'pc', quantity_on_hand: 9, reorder_level: 12, image_url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=900&q=85', is_active: true },
  { id: 'p8', name: 'Foldable Aluminum Step Ladder', sku: 'IS-ST-0406', brand: 'BuildPro', category_id: 'storage', category_name: 'Storage & Ladders', description: 'Lightweight folding ladder with anti-slip steps for maintenance and installation.', price: 3250, cost_price: 2480, unit: 'pc', quantity_on_hand: 6, reorder_level: 5, image_url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=85', is_active: true },
]

export const demoOrders = [
  { id: 'o1', order_number: 'IS-261211-A82F', customer_name: 'Jonathan Miller', customer_email: 'john@example.com', company_name: "John's Construction", total: 8580, status: 'confirmed', payment_method: 'Cash on delivery', created_at: new Date(Date.now() - 1000 * 60 * 48).toISOString(), items_count: 2 },
  { id: 'o2', order_number: 'IS-261210-D19C', customer_name: 'Sarah Jenkins', customer_email: 'sarah@example.com', company_name: 'Metro Rail Corp', total: 2490, status: 'pending', payment_method: 'Bank transfer', created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), items_count: 1 },
  { id: 'o3', order_number: 'IS-261209-F04B', customer_name: 'Alex Mercer', customer_email: 'alex@example.com', company_name: 'Apex Structural', total: 5600, status: 'completed', payment_method: 'Cash on pickup', created_at: new Date(Date.now() - 1000 * 60 * 60 * 27).toISOString(), items_count: 3 },
]

export const money = (value) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 }).format(Number(value || 0))
export const shortDate = (value) => new Intl.DateTimeFormat('en-PH', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date(value))
