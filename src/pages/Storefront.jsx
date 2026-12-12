import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ChevronRight, Headphones, PackageCheck, ShieldCheck, Truck } from 'lucide-react'
import StoreHeader from '../components/StoreHeader'
import StoreFooter from '../components/StoreFooter'
import { ProductCard, ProductGridSkeleton, SectionTitle } from '../components/Shared'
import { deriveCategories, slugify, useCatalog } from '../lib/catalog'

export default function Storefront({ catalogOnly = false }) {
  const { products: allProducts, loading, error: loadError } = useCatalog()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const category = searchParams.get('category')
  const query = searchParams.get('q')?.trim().toLowerCase() || ''
  const [sort, setSort] = useState('default')
  const categories = useMemo(() => deriveCategories(allProducts), [allProducts])
  const hasFeatured = allProducts.some(p => p.featured)
  const visible = useMemo(() => {
    let list = allProducts.filter(p => (!category || slugify(p.category_name) === category) && (!query || `${p.name} ${p.sku} ${p.brand} ${p.category_name}`.toLowerCase().includes(query)))
    if (sort === 'price-low') list = [...list].sort((a,b) => a.price-b.price)
    if (sort === 'price-high') list = [...list].sort((a,b) => b.price-a.price)
    if (sort === 'name') list = [...list].sort((a,b) => a.name.localeCompare(b.name))
    if (sort === 'default') list = [...list].sort((a,b) => Number(Boolean(b.featured))-Number(Boolean(a.featured)))
    return list
  }, [allProducts, category, query, sort])
  const activeCategory = categories.find(c => c.id === category)

  if (catalogOnly) return <><StoreHeader/><main className="store-page container">
    <div className="catalog-breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/> {activeCategory ? <><Link to="/products">Products</Link><ChevronRight size={14}/> {activeCategory.name}</> : 'Products'}</div>
    <div className="catalog-header"><div><div className="eyebrow">THE IRONSTOCK CATALOG</div><h1>{query ? `Results for “${searchParams.get('q')}”` : activeCategory ? activeCategory.name : 'Supplies for the job ahead.'}</h1><p>Shop dependable tools, materials, and essentials for every project.</p></div><div className="catalog-count">{visible.length} {visible.length === 1 ? 'product' : 'products'}</div></div>
    <div className="catalog-tools"><div className="filter-pills"><button className={!category ? 'active' : ''} onClick={() => navigate('/products')}>All products</button>{categories.map(c => <button key={c.id} className={category===c.id ? 'active' : ''} onClick={() => navigate(`/products?category=${c.id}`)}>{c.name}</button>)}</div><select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort products"><option value="default">{hasFeatured ? 'Featured first' : 'Newest first'}</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name A–Z</option></select></div>
    {loading ? <ProductGridSkeleton/> : loadError ? <div className="empty-state"><h3>Catalog unavailable</h3><p>{loadError}</p></div> : visible.length ? <div className="product-grid">{visible.map(p => <ProductCard key={p.id} product={p}/>)}</div> : <div className="empty-state"><h3>No products found</h3><p>Try a different search or category.</p><Link className="btn btn-primary" to="/products">Clear filters</Link></div>}
  </main><StoreFooter/></>

  const picks = (allProducts.some(p => p.featured) ? allProducts.filter(p => p.featured) : allProducts).slice(0, 4)
  return <><StoreHeader/><main>
    <section className="hero-section"><div className="container hero-grid"><div className="hero-copy"><div className="hero-kicker"><span/> INDUSTRIAL SUPPLY, MADE SIMPLE</div><h1>Built for the work.<br/><em>Ready for what’s next.</em></h1><p>Tools, materials, and jobsite essentials you can count on. Find what you need and keep every project moving.</p><div className="hero-actions"><Link to="/products" className="btn btn-primary btn-lg">Shop all products <ArrowRight size={17}/></Link><Link to="/track-order" className="hero-secondary">Track an order <ArrowUpRight size={15}/></Link></div></div><div className="hero-art"><div className="hero-image-frame"><img src="https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1500&q=90" alt="Professional tools arranged in a workshop"/><div className="hero-image-overlay"/></div></div></div></section>
    <section className="trust-strip"><div className="container trust-grid"><div><Truck size={20}/><span><b>Reliable fulfillment</b><small>Orders handled with care</small></span></div><div><ShieldCheck size={20}/><span><b>Quality you can trust</b><small>Worksite-ready essentials</small></span></div><div><Headphones size={20}/><span><b>Real support</b><small>Here when you need us</small></span></div><div><PackageCheck size={20}/><span><b>Easy order tracking</b><small>Know where things stand</small></span></div></div></section>
    {categories.length > 0 && <section className="category-section container"><SectionTitle eyebrow="FIND YOUR FIT" title="Shop by category" description="Start with what the job calls for." action="Browse all products" to="/products"/><div className="category-grid">{categories.map((c,i) => <Link className={`category-tile category-tile-${(i % 6)+1}`} key={c.id} to={`/products?category=${c.id}`}><div><b>{c.name}</b><small>{c.count} {c.count === 1 ? 'product' : 'products'} <ArrowUpRight size={13}/></small></div></Link>)}</div></section>}
    {loading && <section className="featured-section"><div className="container"><ProductGridSkeleton count={4}/></div></section>}
    {picks.length > 0 && <section className="featured-section"><div className="container"><SectionTitle eyebrow="READY WHEN YOU ARE" title="Popular picks" description="A few dependable favorites to get you started." action="View full catalog" to="/products"/><div className="product-grid">{picks.map(p => <ProductCard key={p.id} product={p}/>)}</div></div></section>}
    <section className="trade-banner container"><div><div className="eyebrow">FOR BUSINESSES & TRADE TEAMS</div><h2>Keeping your operation<br/>one step ahead.</h2><p>Need quantities for a bigger job? Talk to our team about your supply requirements.</p><a className="btn btn-dark" href="mailto:sales@ironstock.example">Speak with sales <ArrowUpRight size={16}/></a></div><div className="trade-banner-art"><div className="trade-circle"/><img src="https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=85" alt="Industrial workshop tools"/></div></section>
  </main><StoreFooter/></>
}
