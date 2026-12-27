import React, { useEffect, useMemo, useState } from 'react'
import {
  collection, addDoc, getDocs, query, orderBy, doc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp
} from 'firebase/firestore'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import {
  Search, ShoppingBag, Menu, X, Plus, Minus, Trash2, ShieldCheck,
  Package, Tag, LogOut, ImagePlus, CheckCircle2, Clock, Truck, XCircle,
  LayoutDashboard, Boxes, ShoppingCart, Smartphone, ChevronRight
} from 'lucide-react'
import { auth, db, storage, firebaseReady } from './firebase'

const categories = ['All', 'Electronics', 'Mobiles', 'Fashion', 'Shoes', 'Books', 'Home & Kitchen', 'Accessories', 'Beauty', 'Other']
const demoProducts = [
  { id:'p1', name:'Wireless Bluetooth Earbuds', category:'Electronics', price:3499, discount:15, stock:18, image:'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=900', description:'Compact wireless earbuds with a charging case.' },
  { id:'p2', name:'Everyday Running Shoes', category:'Shoes', price:5999, discount:10, stock:12, image:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900', description:'Comfortable everyday sneakers.' },
  { id:'p3', name:'Classic Wrist Watch', category:'Accessories', price:4200, discount:20, stock:9, image:'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=900', description:'A clean, versatile everyday watch.' },
  { id:'p4', name:'The Great Novel Collection', category:'Books', price:1800, discount:0, stock:25, image:'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=900', description:'A hand-picked collection for book lovers.' },
  { id:'p5', name:'Minimal Travel Backpack', category:'Fashion', price:2800, discount:12, stock:14, image:'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900', description:'A practical backpack for daily use.' },
  { id:'p6', name:'Home Coffee Maker', category:'Home & Kitchen', price:7500, discount:8, stock:6, image:'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900', description:'Brew your favourite coffee at home.' }
]
const money = n => `Rs. ${Number(n || 0).toLocaleString('en-PK')}`
const discounted = p => Math.round(p.price * (1 - (p.discount || 0) / 100))
const readLocal = () => { try { return JSON.parse(localStorage.getItem('safora-products')) || demoProducts } catch { return demoProducts } }

export default function App() {
  const [products, setProducts] = useState(readLocal)
  const [orders, setOrders] = useState([])
  const [cart, setCart] = useState(() => { try { return JSON.parse(localStorage.getItem('safora-cart')) || [] } catch { return [] } })
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState('shop')
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [adminOpen, setAdminOpen] = useState(new URLSearchParams(window.location.search).get('admin') === '1')
  const [user, setUser] = useState(null)
  const [adminTab, setAdminTab] = useState('overview')
  const [toast, setToast] = useState('')
  const [whatsapp, setWhatsapp] = useState(localStorage.getItem('safora-whatsapp') || '')
  const [delivery, setDelivery] = useState(Number(localStorage.getItem('safora-delivery') || 200))
  const [form, setForm] = useState({ name:'', phone:'', address:'', city:'', notes:'' })
  const [login, setLogin] = useState({ email:'', password:'' })
  const [productForm, setProductForm] = useState({ name:'', category:'Electronics', price:'', discount:'0', stock:'', image:'', description:'' })
  const [editingId, setEditingId] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { localStorage.setItem('safora-cart', JSON.stringify(cart)) }, [cart])
  useEffect(() => { localStorage.setItem('safora-products', JSON.stringify(products)) }, [products])
  useEffect(() => {
    if (!firebaseReady) return
    const unsubAuth = onAuthStateChanged(auth, setUser)
    const unsubProducts = onSnapshot(query(collection(db, 'products'), orderBy('createdAt', 'desc')), snap => {
      if (!snap.empty) setProducts(snap.docs.map(d => ({ id:d.id, ...d.data() })))
    })
    const unsubOrders = onSnapshot(query(collection(db, 'orders'), orderBy('createdAt', 'desc')), snap => setOrders(snap.docs.map(d => ({ id:d.id, ...d.data() }))))
    return () => { unsubAuth(); unsubProducts(); unsubOrders() }
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2800)
    return () => clearTimeout(t)
  }, [toast])

  const visible = useMemo(() => products.filter(p =>
    (category === 'All' || p.category === category) &&
    `${p.name} ${p.category} ${p.description || ''}`.toLowerCase().includes(search.toLowerCase())
  ), [products, category, search])
  const subtotal = cart.reduce((s, item) => s + discounted(item) * item.qty, 0)
  const total = subtotal + delivery
  const cartCount = cart.reduce((s, i) => s + i.qty, 0)

  const addToCart = p => {
    setCart(old => {
      const found = old.find(i => i.id === p.id)
      return found ? old.map(i => i.id === p.id ? { ...i, qty: Math.min(i.qty + 1, Number(p.stock || 99)) } : i) : [...old, { ...p, qty:1 }]
    })
    setToast('Added to your cart')
  }
  const changeQty = (id, delta) => setCart(old => old.map(i => i.id === id ? { ...i, qty: i.qty + delta } : i).filter(i => i.qty > 0))
  const saveOrder = async e => {
    e.preventDefault()
    if (!form.name || !form.phone || !form.address || !form.city) return setToast('Please complete all required details')
    const order = {
      customer: form.name, phone: form.phone, address: form.address, city: form.city,
      notes: form.notes, items: cart.map(i => ({ id:i.id, name:i.name, qty:i.qty, price:discounted(i), image:i.image })),
      subtotal, delivery, total, status:'Pending', createdAt: firebaseReady ? serverTimestamp() : new Date().toISOString()
    }
    try {
      if (firebaseReady) await addDoc(collection(db, 'orders'), order)
      else {
        const localOrders = JSON.parse(localStorage.getItem('safora-orders') || '[]')
        localOrders.unshift({ ...order, id:`local-${Date.now()}` })
        localStorage.setItem('safora-orders', JSON.stringify(localOrders))
        setOrders(localOrders)
      }
      const lines = order.items.map(i => `• ${i.name} x${i.qty} — ${money(i.price * i.qty)}`).join('\n')
      const msg = `New SAFORA Order%0A%0AOrder details:%0A${encodeURIComponent(lines)}%0A%0ASubtotal: ${money(subtotal)}%0ADelivery: ${money(delivery)}%0ATotal: ${money(total)}%0A%0ACustomer: ${encodeURIComponent(form.name)}%0APhone: ${encodeURIComponent(form.phone)}%0AAddress: ${encodeURIComponent(form.address + ', ' + form.city)}%0ANotes: ${encodeURIComponent(form.notes || '-')}`
      const number = whatsapp.replace(/\D/g, '')
      setCart([]); setCheckoutOpen(false); setCartOpen(false)
      setForm({ name:'', phone:'', address:'', city:'', notes:'' })
      setToast('Order placed successfully')
      if (number) window.open(`https://wa.me/${number}?text=${msg}`, '_blank', 'noopener,noreferrer')
    } catch (err) { setToast(`Order could not be saved: ${err.message}`) }
  }

  const doLogin = async e => {
    e.preventDefault()
    if (!firebaseReady) return setToast('Connect Firebase first. See README.md')
    try { await signInWithEmailAndPassword(auth, login.email, login.password); setToast('Admin signed in') }
    catch (err) { setToast('Login failed: check your email and password') }
  }
  const doLogout = async () => { if (firebaseReady) await signOut(auth); setAdminOpen(false); setToast('Signed out') }
  const saveProduct = async e => {
    e.preventDefault()
    if (!productForm.name || !productForm.price) return setToast('Enter product name and price')
    setSaving(true)
    try {
      let image = productForm.image
      if (imageFile && firebaseReady) {
        const imageRef = ref(storage, `products/${Date.now()}-${imageFile.name}`)
        await uploadBytes(imageRef, imageFile)
        image = await getDownloadURL(imageRef)
      }
      const data = { ...productForm, price:Number(productForm.price), discount:Number(productForm.discount || 0), stock:Number(productForm.stock || 0), image:image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900', updatedAt:serverTimestamp() }
      if (firebaseReady) {
        if (editingId) await updateDoc(doc(db, 'products', editingId), data)
        else await addDoc(collection(db, 'products'), { ...data, createdAt:serverTimestamp() })
      } else {
        setProducts(old => editingId ? old.map(p => p.id === editingId ? { ...p, ...data } : p) : [{ ...data, id:`local-${Date.now()}` }, ...old])
      }
      setProductForm({ name:'', category:'Electronics', price:'', discount:'0', stock:'', image:'', description:'' })
      setEditingId(null); setImageFile(null); setToast('Product saved')
    } catch (err) { setToast(`Could not save product: ${err.message}`) }
    finally { setSaving(false) }
  }
  const editProduct = p => {
    setEditingId(p.id); setProductForm({ name:p.name, category:p.category, price:String(p.price), discount:String(p.discount || 0), stock:String(p.stock || 0), image:p.image || '', description:p.description || '' })
    setAdminTab('products'); window.scrollTo({ top:0, behavior:'smooth' })
  }
  const removeProduct = async id => {
    if (!confirm('Delete this product?')) return
    if (firebaseReady) await deleteDoc(doc(db, 'products', id))
    else setProducts(old => old.filter(p => p.id !== id))
    setToast('Product deleted')
  }
  const updateStatus = async (id, status) => {
    if (firebaseReady) await updateDoc(doc(db, 'orders', id), { status })
    else {
      const next = orders.map(o => o.id === id ? { ...o, status } : o)
      setOrders(next); localStorage.setItem('safora-orders', JSON.stringify(next))
    }
  }
  const saveSettings = () => {
    localStorage.setItem('safora-whatsapp', whatsapp)
    localStorage.setItem('safora-delivery', String(delivery))
    setToast('Settings saved on this device')
  }

  return <div className="app">
    <header className="topbar">
      <button className="icon-btn mobile-only" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Menu">{mobileMenu ? <X/> : <Menu/>}</button>
      <button className="brand" onClick={() => { setPage('shop'); setAdminOpen(false) }}><span className="brand-mark">S</span><span>SAFORA<small>EVERYTHING IN ONE PLACE</small></span></button>
      <div className="searchbox"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products, brands and more..."/></div>
      <div className="header-actions">
        <button className="cart-button" onClick={() => setCartOpen(true)}><ShoppingBag size={19}/><span>Cart</span><b>{cartCount}</b></button>
      </div>
    </header>
    {mobileMenu && <div className="mobile-nav">{categories.map(c=><button key={c} onClick={()=>{setCategory(c);setMobileMenu(false)}}>{c}</button>)}</div>}
    {!adminOpen ? <>
      <section className="hero">
        <div className="hero-copy"><span className="eyebrow">WELCOME TO SAFORA</span><h1>Find your next<br/><em>favourite thing.</em></h1><p>Everyday essentials, smart finds and little joys — all in one place.</p><button className="primary-btn" onClick={()=>document.getElementById('products')?.scrollIntoView({behavior:'smooth'})}>Shop now <ChevronRight size={18}/></button></div>
        <div className="hero-art"><div className="hero-circle"></div><div className="hero-label">GOOD FINDS.<br/>GREAT PRICES.</div><div className="hero-bag"><ShoppingBag size={100} strokeWidth={1}/></div></div>
      </section>
      <main className="content" id="products">
        <div className="section-heading"><div><span className="eyebrow">THE COLLECTION</span><h2>Shop by category</h2></div><span className="muted">{products.length} products</span></div>
        <div className="category-row">{categories.map(c=><button key={c} className={category===c?'category active':'category'} onClick={()=>setCategory(c)}>{c}</button>)}</div>
        <div className="section-heading product-heading"><div><span className="eyebrow">CURATED FOR YOU</span><h2>{category==='All'?'Popular products':category}</h2></div><span className="muted">{visible.length} results</span></div>
        {visible.length ? <div className="product-grid">{visible.map(p=><article className="product-card" key={p.id}>
          <div className="product-image"><img src={p.image} alt={p.name} onError={e=>e.currentTarget.src='https://placehold.co/600x600/f3f0e9/222?text=SAFORA'}/>{p.discount>0&&<span className="discount">-{p.discount}%</span>}<button className="quick-add" onClick={()=>addToCart(p)} aria-label="Add to cart"><Plus/></button></div>
          <div className="product-info"><span className="product-category">{p.category}</span><h3>{p.name}</h3><div className="price-line"><strong>{money(discounted(p))}</strong>{p.discount>0&&<del>{money(p.price)}</del>}</div><span className="stock">{p.stock>0?`${p.stock} in stock`:'Out of stock'}</span></div>
          <button className="add-btn" disabled={p.stock<=0} onClick={()=>addToCart(p)}>Add to cart</button>
        </article>)}</div> : <div className="empty"><Package size={34}/><h3>No products found</h3><p>Try another search or category.</p></div>}
      </main>
      <footer><div className="footer-brand">SAFORA</div><p>Everything you need, one place.</p><span>© {new Date().getFullYear()} SAFORA. All rights reserved.</span></footer>
    </> : <main className="admin-shell">
      {!user ? <div className="login-card"><div className="login-icon"><ShieldCheck/></div><span className="eyebrow">PRIVATE AREA</span><h2>Admin sign in</h2><p>This area is for the store owner only.</p>
        {!firebaseReady && <div className="notice">Firebase is not connected yet. Follow the setup guide in README.md to activate secure admin login and cloud orders.</div>}
        <form onSubmit={doLogin}><label>Email address<input type="email" required value={login.email} onChange={e=>setLogin({...login,email:e.target.value})} placeholder="admin@example.com"/></label><label>Password<input type="password" required value={login.password} onChange={e=>setLogin({...login,password:e.target.value})} placeholder="Your password"/></label><button className="primary-btn full" disabled={!firebaseReady}>Sign in securely</button></form>
        <button className="text-btn" onClick={()=>{setAdminOpen(false);setPage('shop');window.history.replaceState({}, '', window.location.pathname)}}>← Back to store</button>
      </div> : <div className="dashboard">
        <aside className="admin-sidebar"><div className="side-brand">SAFORA <small>ADMIN</small></div>{[['overview',LayoutDashboard,'Overview'],['products',Boxes,'Products'],['orders',ShoppingCart,'Orders'],['settings',Tag,'Settings']].map(([id,Icon,label])=><button key={id} className={adminTab===id?'side-item selected':'side-item'} onClick={()=>setAdminTab(id)}><Icon size={18}/>{label}</button>)}<button className="side-item logout" onClick={doLogout}><LogOut size={18}/>Sign out</button></aside>
        <section className="admin-main">
          <div className="admin-title"><div><span className="eyebrow">STORE MANAGEMENT</span><h1>{adminTab==='overview'?'Overview':adminTab==='products'?'Products':adminTab==='orders'?'Orders':'Store settings'}</h1></div><span className="admin-email">{user.email}</span></div>
          {adminTab==='overview'&&<><div className="stats"><div className="stat"><Package/><span>Products</span><strong>{products.length}</strong></div><div className="stat"><ShoppingCart/><span>Total orders</span><strong>{orders.length}</strong></div><div className="stat"><Clock/><span>Pending</span><strong>{orders.filter(o=>o.status==='Pending').length}</strong></div></div><div className="panel"><h3>Recent orders</h3><OrderList orders={orders.slice(0,5)} updateStatus={updateStatus}/></div></>}
          {adminTab==='products'&&<><div className="panel"><h3>{editingId?'Edit product':'Add a new product'}</h3><form className="product-form" onSubmit={saveProduct}><label>Product name<input required value={productForm.name} onChange={e=>setProductForm({...productForm,name:e.target.value})}/></label><label>Category<select value={productForm.category} onChange={e=>setProductForm({...productForm,category:e.target.value})}>{categories.filter(c=>c!=='All').map(c=><option key={c}>{c}</option>)}</select></label><label>Price (PKR)<input required type="number" min="0" value={productForm.price} onChange={e=>setProductForm({...productForm,price:e.target.value})}/></label><label>Discount (%)<input type="number" min="0" max="90" value={productForm.discount} onChange={e=>setProductForm({...productForm,discount:e.target.value})}/></label><label>Stock quantity<input type="number" min="0" value={productForm.stock} onChange={e=>setProductForm({...productForm,stock:e.target.value})}/></label><label>Product image URL<input value={productForm.image} onChange={e=>setProductForm({...productForm,image:e.target.value})} placeholder="https://..."/></label><label className="wide">Or upload image<input type="file" accept="image/*" onChange={e=>setImageFile(e.target.files?.[0] || null)}/></label><label className="wide">Description<textarea rows="3" value={productForm.description} onChange={e=>setProductForm({...productForm,description:e.target.value})}/></label><div className="form-actions"><button className="primary-btn" disabled={saving}>{saving?'Saving...':editingId?'Update product':'Add product'}</button>{editingId&&<button type="button" className="secondary-btn" onClick={()=>{setEditingId(null);setProductForm({name:'',category:'Electronics',price:'',discount:'0',stock:'',image:'',description:''})}}>Cancel</button>}</div></form></div><div className="panel"><h3>All products ({products.length})</h3><div className="admin-products">{products.map(p=><div className="admin-product" key={p.id}><img src={p.image} alt=""/><div><b>{p.name}</b><span>{p.category} · {money(discounted(p))}</span></div><button onClick={()=>editProduct(p)}>Edit</button><button className="danger-icon" onClick={()=>removeProduct(p.id)}><Trash2 size={16}/></button></div>)}</div></div></>}
          {adminTab==='orders'&&<div className="panel"><h3>Customer orders ({orders.length})</h3><OrderList orders={orders} updateStatus={updateStatus}/></div>}
          {adminTab==='settings'&&<div className="panel settings-form"><h3>Store settings</h3><label>WhatsApp number (with country code)<input value={whatsapp} onChange={e=>setWhatsapp(e.target.value)} placeholder="923001234567"/></label><p className="hint">Use Pakistan country code 92, without + or spaces. Orders will open a WhatsApp message to this number after checkout.</p><label>Delivery charges (PKR)<input type="number" min="0" value={delivery} onChange={e=>setDelivery(Number(e.target.value))}/></label><button className="primary-btn" onClick={saveSettings}>Save settings</button></div>}
        </section>
      </div>}
    </main>}
    {cartOpen&&<div className="overlay" onClick={()=>setCartOpen(false)}><div className="drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><h2>Your cart ({cartCount})</h2><button className="icon-btn" onClick={()=>setCartOpen(false)}><X/></button></div>{cart.length===0?<div className="empty"><ShoppingBag/><h3>Your cart is empty</h3><p>Add something you love.</p></div>:<><div className="cart-items">{cart.map(i=><div className="cart-item" key={i.id}><img src={i.image} alt=""/><div className="cart-detail"><b>{i.name}</b><strong>{money(discounted(i))}</strong><div className="qty"><button onClick={()=>changeQty(i.id,-1)}><Minus size={14}/></button><span>{i.qty}</span><button onClick={()=>changeQty(i.id,1)}><Plus size={14}/></button></div></div><button className="remove" onClick={()=>setCart(old=>old.filter(x=>x.id!==i.id))}><Trash2 size={17}/></button></div>)}</div><div className="cart-summary"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Delivery</span><b>{money(delivery)}</b></div><div className="total"><span>Total</span><b>{money(total)}</b></div><button className="primary-btn full" onClick={()=>{setCartOpen(false);setCheckoutOpen(true)}}>Proceed to checkout</button></div></>}</div></div>}
    {checkoutOpen&&<div className="overlay" onClick={()=>setCheckoutOpen(false)}><div className="checkout-modal" onClick={e=>e.stopPropagation()}><div className="drawer-head"><h2>Checkout</h2><button className="icon-btn" onClick={()=>setCheckoutOpen(false)}><X/></button></div><form onSubmit={saveOrder}><label>Full name *<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Mobile number *<input required type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label>Full address *<textarea required rows="2" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label>City *<input required value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label><label>Order notes (optional)<textarea rows="2" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label><div className="checkout-total"><span>Cash on Delivery · Total</span><b>{money(total)}</b></div><button className="primary-btn full">Place order</button><p className="hint">Payment method: Cash on Delivery. Your order details will be sent to the store.</p></form></div></div>}
    {toast&&<div className="toast"><CheckCircle2 size={18}/>{toast}</div>}
  </div>
}

function OrderList({ orders, updateStatus }) {
  if (!orders.length) return <div className="empty small"><ShoppingCart/><p>No orders yet.</p></div>
  return <div className="orders-list">{orders.map(o=><div className="order-card" key={o.id}><div className="order-top"><b>{o.customer}</b><span className={`status ${String(o.status).toLowerCase()}`}>{o.status}</span></div><span className="order-meta">{o.phone} · {o.city}</span><p>{(o.items || []).map(i=>`${i.name} × ${i.qty}`).join(', ')}</p><div className="order-bottom"><b>{money(o.total)}</b><span>{o.address}</span></div><div className="order-controls"><button onClick={()=>updateStatus(o.id,'Confirmed')}><CheckCircle2 size={15}/> Confirm</button><button onClick={()=>updateStatus(o.id,'Shipped')}><Truck size={15}/> Shipped</button><button onClick={()=>updateStatus(o.id,'Cancelled')}><XCircle size={15}/> Cancel</button></div></div>)}</div>
}
