
import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

export default function CustomerDashboard() {
  const { profile, user } = useAuth()
  const [menu, setMenu] = useState('beranda')
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')

  const [form, setForm] = useState({
    service_type: 'vermak',
    garment_type: '',
    quantity: 1,
    description: '',
    desired_date: '',
  })

  async function loadOrders() {
    if (!user?.id) return

    setLoadingOrders(true)
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false })

    if (error) setMessage(error.message)
    else setOrders(data || [])

    setLoadingOrders(false)
  }

  useEffect(() => {
    loadOrders()
  }, [user?.id])

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setMessage('')

    const { error } = await supabase.from('orders').insert({
      customer_id: user.id,
      service_type: form.service_type,
      garment_type: form.garment_type,
      quantity: Number(form.quantity),
      description: form.description,
      desired_date: form.desired_date || null,
    })

    setSubmitting(false)

    if (error) {
      setMessage('Pesanan gagal dikirim: ' + error.message)
      return
    }

    setMessage('Pesanan berhasil dikirim! Tunggu konfirmasi dari Narra Tailor.')
    setForm({
      service_type: 'vermak',
      garment_type: '',
      quantity: 1,
      description: '',
      desired_date: '',
    })

    await loadOrders()
    setMenu('pesanan')
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  const displayName = profile?.full_name || user?.email
  const activeOrders = orders.filter(
    o => !['selesai_diambil', 'dibatalkan'].includes(o.status)
  )

  const navItems = [
    { id: 'beranda', icon: '⌂', label: 'Beranda' },
    { id: 'buat', icon: '＋', label: 'Buat Pesanan' },
    { id: 'pesanan', icon: '▤', label: 'Pesanan Saya' },
  ]

  return (
    <div className="customer-layout">
      <aside className="customer-sidebar">
        <div className="customer-brand">
          <div className="brand-symbol">N</div>
          <div>
            <strong>Narra Tailor</strong>
            <span>Ruang Pelanggan</span>
          </div>
        </div>

        <p className="sidebar-caption">MENU UTAMA</p>

        <nav className="customer-menu">
          {navItems.map(item => (
            <button
              key={item.id}
              className={menu === item.id ? 'customer-nav active' : 'customer-nav'}
              onClick={() => {
                setMenu(item.id)
                setMessage('')
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-help">
          <span>Butuh bantuan?</span>
          <p>Hubungi Narra Tailor untuk informasi pesananmu.</p>
        </div>

        <button className="customer-logout" onClick={handleLogout}>
          ↪ Keluar
        </button>
      </aside>

      <main className="customer-main">
        <header className="customer-topbar">
          <div>
            <span className="topbar-label">NARRA TAILOR / PELANGGAN</span>
            <h1>
              {menu === 'beranda' ? 'Beranda' :
               menu === 'buat' ? 'Buat Pesanan' : 'Pesanan Saya'}
            </h1>
          </div>

          <div className="customer-account">
            <div className="account-avatar">
              {(displayName || 'P').charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{displayName}</strong>
              <span>Pelanggan</span>
            </div>
          </div>
        </header>

        <div className="customer-content">
          {menu === 'beranda' && (
            <>
              <section className="customer-welcome">
                <div className="welcome-copy">
                  <span className="welcome-tag">SELAMAT DATANG DI NARRA TAILOR</span>
                  <h2>Wujudkan pakaian yang nyaman dan sesuai gayamu.</h2>
                  <p>
                    Butuh memperbaiki pakaian atau membuat jahitan baru?
                    Kami siap membantu kebutuhan jahitmu.
                  </p>
                  <button
                    className="customer-primary"
                    onClick={() => setMenu('buat')}
                  >
                    Mulai Buat Pesanan <span>→</span>
                  </button>
                </div>
                <div className="welcome-decoration">
                  <span>✂</span>
                  <small>Made with care</small>
                </div>
              </section>

              <div className="section-heading">
                <div>
                  <h2>Layanan Kami</h2>
                  <p>Pilih layanan sesuai kebutuhan pakaianmu.</p>
                </div>
              </div>

              <div className="service-grid">
                <button
                  className="service-card"
                  onClick={() => {
                    setForm({ ...form, service_type: 'vermak' })
                    setMenu('buat')
                  }}
                >
                  <div className="service-icon">✂</div>
                  <span className="service-label">LAYANAN 01</span>
                  <h3>Vermak Pakaian</h3>
                  <p>Perbaikan ukuran, panjang, dan bagian pakaian agar lebih pas.</p>
                  <span className="service-link">Pesan layanan →</span>
                </button>

                <button
                  className="service-card"
                  onClick={() => {
                    setForm({ ...form, service_type: 'jahit_baru' })
                    setMenu('buat')
                  }}
                >
                  <div className="service-icon">♧</div>
                  <span className="service-label">LAYANAN 02</span>
                  <h3>Jahit Pakaian Baru</h3>
                  <p>Buat pakaian sesuai model, ukuran, dan keinginanmu.</p>
                  <span className="service-link">Pesan layanan →</span>
                </button>
              </div>

              <div className="section-heading">
                <div>
                  <h2>Ringkasan Pesanan</h2>
                  <p>Pantau pesanan jahitmu di sini.</p>
                </div>
                <button className="customer-text-link" onClick={() => setMenu('pesanan')}>
                  Lihat semua →
                </button>
              </div>

              <div className="summary-grid">
                <div className="summary-card">
                  <span>Total Pesanan</span>
                  <strong>{orders.length}</strong>
                  <small>Pesanan tercatat</small>
                </div>
                <div className="summary-card">
                  <span>Pesanan Berjalan</span>
                  <strong>{activeOrders.length}</strong>
                  <small>Masih dalam proses</small>
                </div>
              </div>
            </>
          )}

          {menu === 'buat' && (
            <section className="customer-panel">
              <div className="section-heading">
                <div>
                  <span className="welcome-tag">FORMULIR LAYANAN</span>
                  <h2>Pesan Jahitanmu</h2>
                  <p>Lengkapi informasi berikut agar kami memahami kebutuhanmu.</p>
                </div>
              </div>

              <div className="form-service-choice">
                <button
                  type="button"
                  className={form.service_type === 'vermak' ? 'choice-card selected' : 'choice-card'}
                  onClick={() => setForm({ ...form, service_type: 'vermak' })}
                >
                  <span>✂</span>
                  <strong>Vermak Pakaian</strong>
                  <small>Perbaikan pakaian</small>
                </button>
                <button
                  type="button"
                  className={form.service_type === 'jahit_baru' ? 'choice-card selected' : 'choice-card'}
                  onClick={() => setForm({ ...form, service_type: 'jahit_baru' })}
                >
                  <span>♧</span>
                  <strong>Jahit Pakaian Baru</strong>
                  <small>Pembuatan pakaian</small>
                </button>
              </div>

              <form className="customer-order-form" onSubmit={handleSubmit}>
                <div className="form-field">
                  <label>Jenis Pakaian</label>
                  <input
                    name="garment_type"
                    value={form.garment_type}
                    onChange={handleChange}
                    placeholder="Contoh: Celana panjang, kemeja, gamis"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Jumlah Pakaian</label>
                  <input
                    type="number"
                    name="quantity"
                    min="1"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field full-field">
                  <label>Detail Pesanan</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Ceritakan model atau bagian pakaian yang ingin diperbaiki..."
                    rows="4"
                  />
                </div>

                <div className="form-field full-field">
                  <label>Tanggal yang Diinginkan</label>
                  <input
                    type="date"
                    name="desired_date"
                    min={new Date().toISOString().split('T')[0]}
                    value={form.desired_date}
                    onChange={handleChange}
                  />
                </div>

                <div className="customer-info-note">
                  Harga akan ditentukan oleh admin setelah memeriksa detail pesanan.
                  Pesanan belum dianggap dikonfirmasi sebelum diperiksa admin.
                </div>

                {message && <p className="customer-message">{message}</p>}

                <button className="customer-primary submit-order" disabled={submitting}>
                  {submitting ? 'Mengirim...' : 'Kirim Pesanan →'}
                </button>
              </form>
            </section>
          )}

          {menu === 'pesanan' && (
            <section className="customer-panel">
              <div className="section-heading">
                <div>
                  <span className="welcome-tag">RIWAYAT LAYANAN</span>
                  <h2>Pesanan Saya</h2>
                  <p>Daftar pesanan dan perkembangan pengerjaan pakaianmu.</p>
                </div>
                <button
                  className="customer-primary"
                  onClick={() => setMenu('buat')}
                >
                  + Pesanan Baru
                </button>
              </div>

              {message && <p className="customer-message">{message}</p>}

              {loadingOrders ? (
                <p>Memuat pesanan...</p>
              ) : orders.length === 0 ? (
                <div className="empty-orders">
                  <span>✂</span>
                  <h3>Belum ada pesanan</h3>
                  <p>Pesanan yang kamu buat akan muncul di halaman ini.</p>
                  <button className="customer-primary" onClick={() => setMenu('buat')}>
                    Buat Pesanan Pertama
                  </button>
                </div>
              ) : (
                <div className="customer-order-list">
                  {orders.map(order => (
                    <article className="customer-order-card" key={order.id}>
                      <div>
                        <span className="service-label">
                          {order.service_type === 'vermak' ? 'VERMAK PAKAIAN' : 'JAHIT BARU'}
                        </span>
                        <h3>{order.garment_type}</h3>
                        <p>Jumlah: {order.quantity} pakaian</p>
                        <p>
                          Tanggal: {order.desired_date || 'Belum ditentukan'}
                        </p>
                      </div>
                      <div className="order-status-area">
                        <span className="order-status">
                          {order.status.replaceAll('_', ' ')}
                        </span>
                        <strong>
                          Rp{Number(order.total_price).toLocaleString('id-ID')}
                        </strong>
                        <small>
                          Sisa: Rp{(Number(order.total_price) - Number(order.dp_amount)).toLocaleString('id-ID')}
                        </small>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {message && menu !== 'buat' && menu !== 'pesanan' && (
            <p className="customer-message">{message}</p>
          )}
        </div>

        <footer className="customer-footer">
          © {new Date().getFullYear()} Narra Tailor · Dibuat dengan perhatian.
        </footer>
      </main>
    </div>
  )
}
