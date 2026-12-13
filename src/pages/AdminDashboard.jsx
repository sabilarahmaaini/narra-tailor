
import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import PaymentManagement from '../components/PaymentManagement'
import './AdminDashboard.css'

const menus = [
  { id: 'overview', icon: '⌂', label: 'Ringkasan' },
  { id: 'customers', icon: '♙', label: 'Data Pelanggan' },
  { id: 'orders', icon: '▤', label: 'Kelola Pesanan' },
  { id: 'measurements', icon: '⌁', label: 'Data Ukuran' },
  { id: 'payments', icon: '▣', label: 'Pembayaran' },
  { id: 'status', icon: '◷', label: 'Status Pengerjaan' },
]

const pageTitles = {
  overview: 'Ringkasan',
  customers: 'Data Pelanggan',
  orders: 'Kelola Pesanan',
  measurements: 'Data Ukuran',
  payments: 'Kelola Pembayaran',
  status: 'Status Pengerjaan',
}

const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0)

const formatDate = (value) =>
  new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

const statusLabels = {
  menunggu_konfirmasi: 'Menunggu Konfirmasi',
  menunggu_pengukuran: 'Menunggu Pengukuran',
  sedang_dikerjakan: 'Sedang Dikerjakan',
  siap_diambil: 'Siap Diambil',
  selesai_diambil: 'Selesai Diambil',
  dibatalkan: 'Dibatalkan',
}

export default function AdminDashboard() {
  const { profile, user } = useAuth()

  const [activeMenu, setActiveMenu] = useState('overview')

  const [stats, setStats] = useState({
    customers: 0,
    orders: 0,
    working: 0,
    ready: 0,
  })

  const [latestOrders, setLatestOrders] = useState([])
  const [loadingData, setLoadingData] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  const [customers, setCustomers] = useState([])
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerError, setCustomerError] = useState('')

  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [savingOrder, setSavingOrder] = useState('')
  const [orderSearch, setOrderSearch] = useState('')

  const [measurements, setMeasurements] = useState([])
  const [loadingMeasurements, setLoadingMeasurements] = useState(false)
  const [measurementError, setMeasurementError] = useState('')
  const [measurementSearch, setMeasurementSearch] = useState('')
  const [showMeasurementForm, setShowMeasurementForm] = useState(false)
  const [savingMeasurement, setSavingMeasurement] = useState(false)

  const [measurementForm, setMeasurementForm] = useState({
    customer_id: '',
    chest: '',
    waist: '',
    hips: '',
    shoulder: '',
    sleeve_length: '',
    garment_length: '',
    notes: '',
  })

  // ===== MEMUAT RINGKASAN DASHBOARD =====
  useEffect(() => {
    async function loadDashboard() {
      setLoadingData(true)
      setErrorMessage('')

      const [
        customersResult,
        ordersResult,
        workingResult,
        readyResult,
        latestResult,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'customer'),

        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true }),

        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'sedang_dikerjakan'),

        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'siap_diambil'),

        supabase
          .from('orders')
          .select('id, customer_id, service_type, garment_type, status, total_price, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
      ])

      const firstError = [
        customersResult,
        ordersResult,
        workingResult,
        readyResult,
        latestResult,
      ].find(result => result.error)

      if (firstError) {
        setErrorMessage(firstError.error.message)
        setLoadingData(false)
        return
      }

      setStats({
        customers: customersResult.count ?? 0,
        orders: ordersResult.count ?? 0,
        working: workingResult.count ?? 0,
        ready: readyResult.count ?? 0,
      })

      const orderData = latestResult.data ?? []
      const customerIds = [
        ...new Set(orderData.map(order => order.customer_id)),
      ]

      let customerMap = {}

      if (customerIds.length > 0) {
        const { data: customerData } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', customerIds)

        customerMap = Object.fromEntries(
          (customerData ?? []).map(customer => [
            customer.id,
            customer.full_name || 'Pelanggan',
          ])
        )
      }

      setLatestOrders(
        orderData.map(order => ({
          ...order,
          customerName: customerMap[order.customer_id] || 'Pelanggan',
        }))
      )

      setLoadingData(false)
    }

    loadDashboard()
  }, [])

  // ===== MEMUAT DATA PELANGGAN =====
  async function loadCustomers() {
    setLoadingCustomers(true)
    setCustomerError('')

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, phone, role, created_at')
      .eq('role', 'customer')
      .order('created_at', { ascending: false })

    if (error) {
      setCustomerError(error.message)
      setCustomers([])
    } else {
      setCustomers(data || [])
    }

    setLoadingCustomers(false)
  }

  // ===== MEMUAT DATA PESANAN =====
  async function loadOrders() {
    setLoadingOrders(true)
    setOrderError('')

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setOrderError(error.message)
      setOrders([])
      setLoadingOrders(false)
      return
    }

    const customerIds = [
      ...new Set((data || []).map(order => order.customer_id)),
    ]

    let customerMap = {}

    if (customerIds.length > 0) {
      const {
        data: customerData,
        error: customerError,
      } = await supabase
        .from('profiles')
        .select('id, full_name, phone')
        .in('id', customerIds)

      if (customerError) {
        setOrderError(customerError.message)
      } else {
        customerMap = Object.fromEntries(
          (customerData || []).map(customer => [
            customer.id,
            {
              name: customer.full_name || 'Pelanggan',
              phone: customer.phone || '-',
            },
          ])
        )
      }
    }

    setOrders(
      (data || []).map(order => ({
        ...order,
        customerName: customerMap[order.customer_id]?.name || 'Pelanggan',
        customerPhone: customerMap[order.customer_id]?.phone || '-',
      }))
    )

    setLoadingOrders(false)
  }

  // ===== MEMUAT DATA UKURAN =====
  async function loadMeasurements() {
    setLoadingMeasurements(true)
    setMeasurementError('')

    const { data, error } = await supabase
      .from('measurements')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setMeasurementError(error.message)
      setMeasurements([])
      setLoadingMeasurements(false)
      return
    }

    const customerIds = [
      ...new Set((data || []).map(item => item.customer_id)),
    ]

    let customerMap = {}

    if (customerIds.length > 0) {
      const { data: customerData, error: customerError } =
        await supabase
          .from('profiles')
          .select('id, full_name, phone')
          .in('id', customerIds)

      if (customerError) {
        setMeasurementError(customerError.message)
      } else {
        customerMap = Object.fromEntries(
          (customerData || []).map(customer => [
            customer.id,
            {
              name: customer.full_name || 'Pelanggan',
              phone: customer.phone || '-',
            },
          ])
        )
      }
    }

    setMeasurements(
      (data || []).map(item => ({
        ...item,
        customerName: customerMap[item.customer_id]?.name || 'Pelanggan',
        customerPhone: customerMap[item.customer_id]?.phone || '-',
      }))
    )

    setLoadingMeasurements(false)
  }

  // ===== SIMPAN DATA UKURAN =====
  async function handleSaveMeasurement(e) {
    e.preventDefault()

    if (!measurementForm.customer_id) {
      alert('Pilih pelanggan terlebih dahulu.')
      return
    }

    const fields = [
      'chest',
      'waist',
      'hips',
      'shoulder',
      'sleeve_length',
      'garment_length',
    ]

    const invalidField = fields.some(field => {
      const value = Number(measurementForm[field])
      return !measurementForm[field] || !Number.isFinite(value) || value <= 0
    })

    if (invalidField) {
      alert('Lengkapi semua ukuran dengan angka lebih dari 0.')
      return
    }

    setSavingMeasurement(true)

    const { error } = await supabase
      .from('measurements')
      .insert([{
        customer_id: measurementForm.customer_id,
        chest: Number(measurementForm.chest),
        waist: Number(measurementForm.waist),
        hips: Number(measurementForm.hips),
        shoulder: Number(measurementForm.shoulder),
        sleeve_length: Number(measurementForm.sleeve_length),
        garment_length: Number(measurementForm.garment_length),
        notes: measurementForm.notes.trim() || null,
      }])

    setSavingMeasurement(false)

    if (error) {
      alert('Gagal menyimpan ukuran: ' + error.message)
      return
    }

    alert('Data ukuran berhasil disimpan!')

    setMeasurementForm({
      customer_id: '',
      chest: '',
      waist: '',
      hips: '',
      shoulder: '',
      sleeve_length: '',
      garment_length: '',
      notes: '',
    })

    setShowMeasurementForm(false)
    await loadMeasurements()
  }

  // ===== MEMUAT DATA SAAT MENU DIBUKA =====
  useEffect(() => {
    if (activeMenu === 'customers') {
      loadCustomers()
    }

    if (activeMenu === 'orders') {
      loadOrders()
    }

    if (activeMenu === 'measurements') {
      loadMeasurements()
      loadCustomers()
    }
  }, [activeMenu])

  // ===== MENYIMPAN PERUBAHAN PESANAN =====
  async function saveOrderChanges(order) {
    setSavingOrder(order.id)
    setOrderError('')

    const { error } = await supabase
      .from('orders')
      .update({
        total_price: Number(order.total_price),
        status: order.status,
      })
      .eq('id', order.id)

    if (error) {
      setOrderError(error.message)
    } else {
      await loadOrders()
    }

    setSavingOrder('')
  }

  // ===== MENGUBAH HARGA DAN STATUS =====
  function updateOrderField(orderId, field, value) {
    setOrders(current =>
      current.map(order =>
        order.id === orderId
          ? { ...order, [field]: value }
          : order
      )
    )
  }

  // ===== KELUAR DARI AKUN =====
  async function handleLogout() {
    await supabase.auth.signOut()
  }

  const adminName = profile?.full_name || user?.email || 'Admin'

  const filteredCustomers = customers.filter(customer => {
    const keyword = customerSearch.toLowerCase()

    return (
      (customer.full_name || '').toLowerCase().includes(keyword) ||
      (customer.phone || '').toLowerCase().includes(keyword)
    )
  })

  const filteredOrders = orders.filter(order => {
    const keyword = orderSearch.toLowerCase()

    return (
      (order.customerName || '').toLowerCase().includes(keyword) ||
      (order.garment_type || '').toLowerCase().includes(keyword)
    )
  })

  const filteredMeasurements = measurements.filter(item => {
    const keyword = measurementSearch.toLowerCase()

    return (
      (item.customerName || '').toLowerCase().includes(keyword) ||
      (item.customerPhone || '').toLowerCase().includes(keyword)
    )
  })

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">NT</div>
          <div>
            <h2>Narra Tailor</h2>
            <p>ADMIN PANEL</p>
          </div>
        </div>

        <div className="admin-menu-label">MENU UTAMA</div>

        <nav className="admin-nav">
          {menus.map(menu => (
            <button
              key={menu.id}
              className={`admin-nav-item ${activeMenu === menu.id ? 'active' : ''}`}
              onClick={() => setActiveMenu(menu.id)}
            >
              <span className="admin-nav-icon">{menu.icon}</span>
              <span>{menu.label}</span>
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-account">
            <div className="admin-avatar">
              {adminName.charAt(0).toUpperCase()}
            </div>

            <div className="admin-account-info">
              <strong>{adminName}</strong>
              <span>Administrator</span>
            </div>
          </div>

          <button className="admin-logout" onClick={handleLogout}>
            <span>↪</span> Keluar
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="admin-breadcrumb">NARRA TAILOR / ADMIN</p>
            <h1>{pageTitles[activeMenu]}</h1>
          </div>

          <div className="admin-topbar-date">
            <span>◷</span>
            {new Date().toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </div>
        </header>

        {/* ===== RINGKASAN ===== */}
        {activeMenu === 'overview' ? (
          <div className="admin-content">
            <section className="admin-welcome">
              <div>
                <p>SELAMAT DATANG</p>
                <h2>Halo, {adminName}!</h2>
                <span>
                  Berikut ringkasan aktivitas usaha jahit Narra Tailor.
                </span>
              </div>

              <div className="admin-welcome-decoration">✦</div>
            </section>

            <div className="admin-section-heading">
              <div>
                <h2>Ringkasan Usaha</h2>
                <p> Pantau aktivitas usaha melalui informasi berikut.</p>
              </div>
            </div>

            {errorMessage && (
              <div className="admin-error">
                Gagal memuat data: {errorMessage}
              </div>
            )}

            <section className="admin-stat-grid">
              <article className="admin-stat-card">
                <div className="admin-stat-icon sage">♙</div>
                <div>
                  <p>Total Pelanggan</p>
                  <h3>{loadingData ? '...' : stats.customers}</h3>
                  <span>Data pelanggan terdaftar</span>
                </div>
              </article>

              <article className="admin-stat-card">
                <div className="admin-stat-icon cream">▤</div>
                <div>
                  <p>Total Pesanan</p>
                  <h3>{loadingData ? '...' : stats.orders}</h3>
                  <span>Seluruh pesanan masuk</span>
                </div>
              </article>

              <article className="admin-stat-card">
                <div className="admin-stat-icon blue">✂</div>
                <div>
                  <p>Sedang Dikerjakan</p>
                  <h3>{loadingData ? '...' : stats.working}</h3>
                  <span>Pesanan dalam pengerjaan</span>
                </div>
              </article>

              <article className="admin-stat-card">
                <div className="admin-stat-icon green">✓</div>
                <div>
                  <p>Siap Diambil</p>
                  <h3>{loadingData ? '...' : stats.ready}</h3>
                  <span>Pesanan selesai dijahit</span>
                </div>
              </article>
            </section>

            <section className="admin-table-card">
              <div className="admin-table-heading">
                <div>
                  <h2>Pesanan Terbaru</h2>
                  <p>Lima pesanan terakhir dari pelanggan.</p>
                </div>

                <button
                  className="admin-view-all"
                  onClick={() => setActiveMenu('orders')}
                >
                  Lihat Pesanan <span>→</span>
                </button>
              </div>

              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Pelanggan</th>
                      <th>Jenis Layanan</th>
                      <th>Pakaian</th>
                      <th>Tanggal</th>
                      <th>Status</th>
                      <th>Harga</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loadingData ? (
                      <tr>
                        <td colSpan="6" className="admin-table-empty">
                          Memuat data pesanan...
                        </td>
                      </tr>
                    ) : latestOrders.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="admin-table-empty">
                          Belum ada pesanan masuk.
                        </td>
                      </tr>
                    ) : (
                      latestOrders.map(order => (
                        <tr key={order.id}>
                          <td className="admin-customer-cell">
                            {order.customerName}
                          </td>
                          <td>
                            {order.service_type === 'vermak' ? 'Vermak' : 'Jahit Baru'}
                          </td>
                          <td>{order.garment_type}</td>
                          <td>{formatDate(order.created_at)}</td>
                          <td>
                            <span className={`admin-status status-${order.status}`}>
                              {statusLabels[order.status] || order.status}
                            </span>
                          </td>
                          <td>{formatRupiah(order.total_price)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

        ) : activeMenu === 'customers' ? (
          /* ===== DATA PELANGGAN ===== */
          <div className="admin-content">
            <section className="admin-section-heading">
              <div>
                <h2>Daftar Pelanggan</h2>
                <p>Informasi pelanggan yang sudah terdaftar di Narra Tailor.</p>
              </div>

              <button
                className="admin-refresh-button"
                onClick={loadCustomers}
                disabled={loadingCustomers}
              >
                ↻ {loadingCustomers ? 'Memuat...' : 'Muat Ulang'}
              </button>
            </section>

            <section className="admin-customer-summary">
              <div>
                <span>Total Pelanggan</span>
                <h2>{customers.length}</h2>
                <p>Pelanggan terdaftar</p>
              </div>
              <div className="admin-customer-summary-icon">♙</div>
            </section>

            <section className="admin-table-card">
              <div className="admin-table-heading">
                <div>
                  <h2>Data Pelanggan</h2>
                  <p>Daftar akun pelanggan Narra Tailor.</p>
                </div>
              </div>

              <div className="admin-search-wrapper">
                <input
                  type="text"
                  className="admin-search-input"
                  placeholder="Cari nama atau nomor HP pelanggan..."
                  value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                />
              </div>

              {customerError && (
                <div className="admin-error">
                  Gagal memuat pelanggan: {customerError}
                </div>
              )}

              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Nama Pelanggan</th>
                      <th>Nomor HP</th>
                      <th>Tanggal Bergabung</th>
                      <th>Status Akun</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loadingCustomers ? (
                      <tr>
                        <td colSpan="5" className="admin-table-empty">
                          Memuat data pelanggan...
                        </td>
                      </tr>
                    ) : filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="admin-table-empty">
                          {customerSearch ? 'Pelanggan tidak ditemukan.' : 'Belum ada pelanggan terdaftar.'}
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((customer, index) => (
                        <tr key={customer.id}>
                          <td>{index + 1}</td>
                          <td className="admin-customer-cell">
                            {customer.full_name || 'Belum ada nama'}
                          </td>
                          <td>{customer.phone || '-'}</td>
                          <td>{customer.created_at ? formatDate(customer.created_at) : '-'}</td>
                          <td><span className="admin-customer-active">Aktif</span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

        ) : activeMenu === 'orders' ? (
          /* ===== KELOLA PESANAN ===== */
          <div className="admin-content">
            <section className="admin-section-heading">
              <div>
                <h2>Daftar Pesanan</h2>
                <p>Kelola pesanan yang masuk dari pelanggan Narra Tailor.</p>
              </div>

              <button
                className="admin-refresh-button"
                onClick={loadOrders}
                disabled={loadingOrders}
              >
                ↻ {loadingOrders ? 'Memuat...' : 'Muat Ulang'}
              </button>
            </section>

            <section className="admin-customer-summary">
              <div>
                <span>Total Pesanan</span>
                <h2>{orders.length}</h2>
                <p>Seluruh pesanan pelanggan</p>
              </div>
              <div className="admin-customer-summary-icon">▤</div>
            </section>

            <section className="admin-table-card">
              <div className="admin-table-heading">
                <div>
                  <h2>Data Pesanan Masuk</h2>
                  <p>Atur harga dan status setiap pesanan.</p>
                </div>
              </div>

              <div className="admin-search-wrapper">
                <input
                  className="admin-search-input"
                  type="text"
                  placeholder="Cari nama pelanggan atau pakaian..."
                  value={orderSearch}
                  onChange={e => setOrderSearch(e.target.value)}
                />
              </div>

              {orderError && <div className="admin-error">{orderError}</div>}

              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Pelanggan</th>
                      <th>Layanan</th>
                      <th>Jenis Pakaian</th>
                      <th>Jumlah</th>
                      <th>Tanggal Pesanan</th>
                      <th>Harga (Rp)</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loadingOrders ? (
                      <tr><td colSpan="8" className="admin-table-empty">Memuat data pesanan...</td></tr>
                    ) : filteredOrders.length === 0 ? (
                      <tr><td colSpan="8" className="admin-table-empty">Belum ada pesanan yang ditemukan.</td></tr>
                    ) : (
                      filteredOrders.map(order => (
                        <tr key={order.id}>
                          <td>
                            <strong>{order.customerName}</strong>
                            <br />
                            <small>{order.customerPhone}</small>
                          </td>
                          <td>{order.service_type === 'vermak' ? 'Vermak' : 'Jahit Baru'}</td>
                          <td>
                            {order.garment_type}
                            {order.description && (
                              <small className="admin-order-description">{order.description}</small>
                            )}
                          </td>
                          <td>{order.quantity}</td>
                          <td>{formatDate(order.created_at)}</td>
                          <td>
                            <input
                              className="admin-order-price"
                              type="number"
                              min="0"
                              value={order.total_price ?? 0}
                              onChange={e => updateOrderField(order.id, 'total_price', e.target.value)}
                            />
                          </td>
                          <td>
                            <select
                              className="admin-order-status"
                              value={order.status}
                              onChange={e => updateOrderField(order.id, 'status', e.target.value)}
                            >
                              {Object.entries(statusLabels).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <button
                              className="admin-save-order"
                              onClick={() => saveOrderChanges(order)}
                              disabled={savingOrder === order.id}
                            >
                              {savingOrder === order.id ? 'Menyimpan...' : 'Simpan'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

        ) : activeMenu === 'measurements' ? (
          /* ===== DATA UKURAN ===== */
          <div className="admin-content">
            <section className="admin-section-heading">
              <div>
                <h2>Data Ukuran Pelanggan</h2>
                <p>Kelola ukuran badan pelanggan untuk kebutuhan jahit.</p>
              </div>

              <button
                className="admin-refresh-button"
                onClick={() => {
                  loadMeasurements()
                  loadCustomers()
                }}
                disabled={loadingMeasurements}
              >
                ↻ {loadingMeasurements ? 'Memuat...' : 'Muat Ulang'}
              </button>
            </section>

            <section className="admin-table-card">
              <div className="admin-table-heading">
                <div>
                  <h2>Daftar Ukuran Badan</h2>
                  <p>Ukuran pelanggan disimpan untuk kebutuhan jahit berikutnya.</p>
                </div>

                <button
                  className="admin-view-all"
                  onClick={() => setShowMeasurementForm(!showMeasurementForm)}
                >
                  {showMeasurementForm ? 'Tutup Form' : '+ Tambah Ukuran'}
                </button>
              </div>

              {showMeasurementForm && (
                <form onSubmit={handleSaveMeasurement} className="admin-form">
                  <h3>Input Ukuran Badan Pelanggan</h3>

                  <label>Nama Pelanggan</label>
                  <select
                    value={measurementForm.customer_id}
                    onChange={e => setMeasurementForm({
                      ...measurementForm,
                      customer_id: e.target.value,
                    })}
                    required
                  >
                    <option value="">Pilih pelanggan</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>
                        {customer.full_name || 'Tanpa Nama'}
                      </option>
                    ))}
                  </select>

                  <div className="admin-measurement-grid">
                    {[
                      ['chest', 'Lingkar Dada'],
                      ['waist', 'Lingkar Pinggang'],
                      ['hips', 'Lingkar Pinggul'],
                      ['shoulder', 'Lebar Bahu'],
                      ['sleeve_length', 'Panjang Lengan'],
                      ['garment_length', 'Panjang Baju'],
                    ].map(([key, label]) => (
                      <div key={key}>
                        <label>{label} (cm)</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          value={measurementForm[key]}
                          onChange={e => setMeasurementForm({
                            ...measurementForm,
                            [key]: e.target.value,
                          })}
                          placeholder="Masukkan ukuran"
                          required
                        />
                      </div>
                    ))}
                  </div>

                  <label>Catatan Tambahan</label>
                  <textarea
                    value={measurementForm.notes}
                    onChange={e => setMeasurementForm({
                      ...measurementForm,
                      notes: e.target.value,
                    })}
                    placeholder="Catatan ukuran (opsional)"
                  />

                  <button
                    type="submit"
                    className="admin-primary-btn"
                    disabled={savingMeasurement}
                  >
                    {savingMeasurement ? 'Menyimpan...' : 'Simpan Data Ukuran'}
                  </button>
                </form>
              )}

              {measurementError && (
                <div className="admin-error">
                  Gagal memuat data ukuran: {measurementError}
                </div>
              )}

              <div className="admin-search-wrapper">
                <input
                  className="admin-search-input"
                  type="text"
                  placeholder="Cari nama atau nomor HP pelanggan..."
                  value={measurementSearch}
                  onChange={e => setMeasurementSearch(e.target.value)}
                />
              </div>

              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Nama Pelanggan</th>
                      <th>Dada</th>
                      <th>Pinggang</th>
                      <th>Pinggul</th>
                      <th>Bahu</th>
                      <th>Lengan</th>
                      <th>Panjang Baju</th>
                      <th>Catatan</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loadingMeasurements ? (
                      <tr><td colSpan="9" className="admin-table-empty">Memuat data ukuran...</td></tr>
                    ) : filteredMeasurements.length === 0 ? (
                      <tr><td colSpan="9" className="admin-table-empty">Belum ada data ukuran pelanggan.</td></tr>
                    ) : (
                      filteredMeasurements.map((item, index) => (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td className="admin-customer-cell">{item.customerName}</td>
                          <td>{item.chest ?? '-'} cm</td>
                          <td>{item.waist ?? '-'} cm</td>
                          <td>{item.hips ?? '-'} cm</td>
                          <td>{item.shoulder ?? '-'} cm</td>
                          <td>{item.sleeve_length ?? '-'} cm</td>
                          <td>{item.garment_length ?? '-'} cm</td>
                          <td>{item.notes || '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

        ) : activeMenu === 'payments' ? (
          /* ===== KELOLA PEMBAYARAN ===== */
          <div className="admin-content">
            <PaymentManagement />
          </div>

        ) : (
          /* ===== MENU YANG BELUM DIBANGUN ===== */
          <div className="admin-content">
            <section className="admin-placeholder">
              <div className="admin-placeholder-icon">
                {menus.find(menu => menu.id === activeMenu)?.icon}
              </div>

              <h2>{pageTitles[activeMenu]}</h2>

              <p>
                Bagian ini akan kita bangun selanjutnya agar admin dapat
                mengelola {pageTitles[activeMenu].toLowerCase()} dengan mudah.
              </p>

              <span className="admin-coming-soon">
                DALAM TAHAP PENGEMBANGAN
              </span>

              <button
                className="admin-back-button"
                onClick={() => setActiveMenu('overview')}
              >
                ← Kembali ke Ringkasan
              </button>
            </section>
          </div>
        )}
      </section>
    </main>
  )
}
