import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import narraLogo from '../assets/logo.png'
import './AdminDashboard.css'

const menus = [
  { id: 'overview', icon: '⌂', label: 'Ringkasan' },
  { id: 'customers', icon: '♙', label: 'Data Pelanggan' },
  { id: 'measurements', icon: '⌁', label: 'Data Ukuran' },
]

const formatDate = (value) => {
  if (!value) return '-'

  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export default function AdminDashboard() {
  const { profile, user } = useAuth()

  const [activeMenu, setActiveMenu] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(
  () => window.innerWidth > 700
)

  const [stats, setStats] = useState({
    customers: 0,
    measurements: 0,
  })

  const [latestMeasurements, setLatestMeasurements] = useState([])
  const [loadingData, setLoadingData] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  // DATA PELANGGAN
  const [customers, setCustomers] = useState([])
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerError, setCustomerError] = useState('')
  const [showCustomerForm, setShowCustomerForm] = useState(false)
  const [savingCustomer, setSavingCustomer] = useState(false)
  const [editingCustomerId, setEditingCustomerId] = useState(null)

  const [customerForm, setCustomerForm] = useState({
    full_name: '',
    phone: '',
    address: '',
    notes: '',
  })

  // DATA UKURAN
  const [measurements, setMeasurements] = useState([])
  const [loadingMeasurements, setLoadingMeasurements] = useState(false)
  const [measurementError, setMeasurementError] = useState('')
  const [measurementSearch, setMeasurementSearch] = useState('')

  const [showMeasurementForm, setShowMeasurementForm] = useState(false)
  const [savingMeasurement, setSavingMeasurement] = useState(false)
  const [editingMeasurementId, setEditingMeasurementId] = useState(null)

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

  const adminName = profile?.full_name || user?.email || 'Admin'

  // MEMUAT DATA DASHBOARD
  async function loadDashboard() {
    setLoadingData(true)
    setErrorMessage('')

    const [
      customersResult,
      measurementsResult,
      latestResult,
    ] = await Promise.all([
      supabase
        .from('customers')
        .select('id', { count: 'exact', head: true }),

      supabase
        .from('measurements')
        .select('id', { count: 'exact', head: true }),

      supabase
        .from('measurements')
        .select('id, customer_id, chest, waist, hips, created_at')
        .order('created_at', { ascending: false })
        .limit(5),
    ])

    const firstError = [
      customersResult,
      measurementsResult,
      latestResult,
    ].find(result => result.error)

    if (firstError) {
      setErrorMessage(firstError.error.message)
      setLoadingData(false)
      return
    }

    setStats({
      customers: customersResult.count ?? 0,
      measurements: measurementsResult.count ?? 0,
    })

    const measurementData = latestResult.data ?? []
    const customerIds = [
      ...new Set(measurementData.map(item => item.customer_id)),
    ]

    let customerMap = {}

    if (customerIds.length > 0) {
      const { data: customerData } = await supabase
        .from('customers')
        .select('id, full_name')
        .in('id', customerIds)

      customerMap = Object.fromEntries(
        (customerData ?? []).map(customer => [
          customer.id,
          customer.full_name || 'Pelanggan',
        ])
      )
    }

    setLatestMeasurements(
      measurementData.map(item => ({
        ...item,
        customerName: customerMap[item.customer_id] || 'Pelanggan',
      }))
    )

    setLoadingData(false)
  }

  // MEMUAT DATA PELANGGAN
 async function loadCustomers() {
  setLoadingCustomers(true)
  setCustomerError('')

  const { data, error } = await supabase
    .from('customers')
    .select('*')

  if (error) {
    setCustomerError(error.message)
    setCustomers([])
  } else {
    const sortedCustomers = (data || []).sort((a, b) => {
      return new Date(b.created_at) - new Date(a.created_at)
    })

    setCustomers(sortedCustomers)
  }

  setLoadingCustomers(false)
}
  // RESET FORM PELANGGAN
  function resetCustomerForm() {
    setCustomerForm({
      full_name: '',
      phone: '',
      address: '',
      notes: '',
    })

    setEditingCustomerId(null)
    setShowCustomerForm(false)
  }

  // EDIT PELANGGAN
  function handleEditCustomer(customer) {
    setCustomerForm({
      full_name: customer.full_name || '',
      phone: customer.phone || '',
      address: customer.address || '',
      notes: customer.notes || '',
    })

    setEditingCustomerId(customer.id)
    setShowCustomerForm(true)
  }

  // TAMBAH DAN UPDATE PELANGGAN
  async function handleSaveCustomer(e) {
    e.preventDefault()

    if (!customerForm.full_name.trim()) {
      alert('Nama pelanggan wajib diisi.')
      return
    }

    if (!customerForm.phone.trim()) {
      alert('Nomor HP pelanggan wajib diisi.')
      return
    }

    setSavingCustomer(true)

    const payload = {
      full_name: customerForm.full_name.trim(),
      phone: customerForm.phone.trim(),
      address: customerForm.address.trim() || null,
      notes: customerForm.notes.trim() || null,
    }

    let result

    if (editingCustomerId) {
      result = await supabase
        .from('customers')
        .update(payload)
        .eq('id', editingCustomerId)
    } else {
      result = await supabase
        .from('customers')
        .insert([payload])
    }

    setSavingCustomer(false)

    if (result.error) {
      alert('Gagal menyimpan pelanggan: ' + result.error.message)
      return
    }

    alert(
      editingCustomerId
        ? 'Data pelanggan berhasil diperbarui!'
        : 'Pelanggan berhasil ditambahkan!'
    )

    resetCustomerForm()

    await Promise.all([
      loadCustomers(),
      loadDashboard(),
    ])
  }

  // HAPUS PELANGGAN
  async function handleDeleteCustomer(id) {
    const confirmed = window.confirm(
      'Yakin ingin menghapus pelanggan ini?'
    )

    if (!confirmed) return

    // Periksa apakah pelanggan masih memiliki data ukuran
    const { count, error: checkError } = await supabase
      .from('measurements')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', id)

    if (checkError) {
      alert('Gagal memeriksa data ukuran: ' + checkError.message)
      return
    }

    if (count > 0) {
      alert(
        'Pelanggan ini masih memiliki data ukuran. Hapus data ukurannya terlebih dahulu sebelum menghapus pelanggan.'
      )
      return
    }

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Gagal menghapus pelanggan: ' + error.message)
      return
    }

    alert('Data pelanggan berhasil dihapus!')

    await Promise.all([
      loadCustomers(),
      loadDashboard(),
    ])
  }

  // MEMUAT DATA UKURAN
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
          .from('customers')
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

  // RESET FORM UKURAN
  function resetMeasurementForm() {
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

    setEditingMeasurementId(null)
    setShowMeasurementForm(false)
  }

  // EDIT UKURAN
  function handleEditMeasurement(item) {
    setMeasurementForm({
      customer_id: item.customer_id,
      chest: item.chest ?? '',
      waist: item.waist ?? '',
      hips: item.hips ?? '',
      shoulder: item.shoulder ?? '',
      sleeve_length: item.sleeve_length ?? '',
      garment_length: item.garment_length ?? '',
      notes: item.notes || '',
    })

    setEditingMeasurementId(item.id)
    setShowMeasurementForm(true)
  }

  // TAMBAH DAN UPDATE UKURAN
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

      return (
        !measurementForm[field] ||
        !Number.isFinite(value) ||
        value <= 0
      )
    })

    if (invalidField) {
      alert('Lengkapi semua ukuran dengan angka lebih dari 0.')
      return
    }

    setSavingMeasurement(true)

    const payload = {
      customer_id: measurementForm.customer_id,
      chest: Number(measurementForm.chest),
      waist: Number(measurementForm.waist),
      hips: Number(measurementForm.hips),
      shoulder: Number(measurementForm.shoulder),
      sleeve_length: Number(measurementForm.sleeve_length),
      garment_length: Number(measurementForm.garment_length),
      notes: measurementForm.notes.trim() || null,
    }

    let result

    if (editingMeasurementId) {
      result = await supabase
        .from('measurements')
        .update(payload)
        .eq('id', editingMeasurementId)
    } else {
      result = await supabase
        .from('measurements')
        .insert([payload])
    }

    setSavingMeasurement(false)

    if (result.error) {
      alert('Gagal menyimpan ukuran: ' + result.error.message)
      return
    }

    alert(
      editingMeasurementId
        ? 'Data ukuran berhasil diperbarui!'
        : 'Data ukuran berhasil ditambahkan!'
    )

    resetMeasurementForm()

    await Promise.all([
      loadMeasurements(),
      loadDashboard(),
    ])
  }

  // HAPUS UKURAN
  async function handleDeleteMeasurement(id) {
    const confirmed = window.confirm(
      'Yakin ingin menghapus data ukuran ini?'
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('measurements')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Gagal menghapus data: ' + error.message)
      return
    }

    alert('Data ukuran berhasil dihapus!')

    await Promise.all([
      loadMeasurements(),
      loadDashboard(),
    ])
  }

  // MEMUAT DATA SESUAI MENU
  useEffect(() => {
    if (activeMenu === 'overview') {
      loadDashboard()
    }

    if (activeMenu === 'customers') {
      loadCustomers()
    }

    if (activeMenu === 'measurements') {
      loadMeasurements()
      loadCustomers()
    }
  }, [activeMenu])

  // LOGOUT
  async function handleLogout() {
    const confirmed = window.confirm('Yakin ingin keluar dari akun?')

    if (!confirmed) return

    await supabase.auth.signOut()
  }

  // FILTER PENCARIAN
  const filteredCustomers = [...customers]
  .filter(customer => {
    const keyword = customerSearch.toLowerCase()

    return (
      (customer.full_name || '').toLowerCase().includes(keyword) ||
      (customer.phone || '').toLowerCase().includes(keyword) ||
      (customer.address || '').toLowerCase().includes(keyword)
    )
  })
  .sort((a, b) => {
    return new Date(b.created_at).getTime() -
           new Date(a.created_at).getTime()
  })

  const filteredMeasurements = measurements.filter(item => {
    const keyword = measurementSearch.toLowerCase()

    return (
      (item.customerName || '').toLowerCase().includes(keyword) ||
      (item.customerPhone || '').toLowerCase().includes(keyword)
    )
  })
  console.log(
  'URUTAN PELANGGAN:',
  customers.map(customer => ({
    nama: customer.full_name,
    tanggal: customer.created_at,
  }))
)

  return (
   <main className={`admin-layout ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>

      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <img src={narraLogo} alt="Logo Narra Tailor" />
          </div>

          <div>
            <h2>Narra Tailor</h2>
            <p>ADMIN WORKSPACE</p>
          </div>
        </div>

        <div className="admin-menu-label">WORKSPACE</div>

        <nav className="admin-nav">
          {menus.map(menu => (
            <button
              key={menu.id}
              className={`admin-nav-item ${
                activeMenu === menu.id ? 'active' : ''
              }`}
            onClick={() => {
  setActiveMenu(menu.id)

  if (window.innerWidth <= 700) {
    setSidebarOpen(false)
  }
}}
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
            <span>↗</span> Keluar
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          className="admin-sidebar-overlay"
          aria-label="Tutup sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <section className="admin-main">
       <header className="admin-mobile-header">
  <button
    type="button"
    className="admin-menu-toggle"
    onClick={() => setSidebarOpen(!sidebarOpen)}
    aria-label={sidebarOpen ? 'Tutup sidebar' : 'Buka sidebar'}
    aria-expanded={sidebarOpen}
  >
    <span className="admin-toggle-logo-box">
      <img src={narraLogo} alt="Logo Narra Tailor" />
    </span>
    <span className="admin-toggle-brand-text">Narra Tailor</span>
    <span className="admin-menu-toggle-symbol" aria-hidden="true">
      {sidebarOpen ? '×' : '☰'}
    </span>
  </button>
</header>

        {/* HALAMAN RINGKASAN */}
        {activeMenu === 'overview' && (
          <div className="admin-content">
            <section className="admin-welcome">
              <div>
                <p className="admin-eyebrow">YOUR TAILORING WORKSPACE</p>
                <h2>Selamat datang, {adminName}.</h2>
                <span>
                  Semua data pelanggan dan ukuran tersimpan rapi
                  dalam satu tempat.
                </span>
              </div>

              <div className="admin-welcome-mark">N.</div>
            </section>

            <section className="admin-section-heading">
              <div>
                <p className="admin-eyebrow">OVERVIEW</p>
                <h2>Ringkasan data</h2>
              </div>
            </section>

            {errorMessage && (
              <div className="admin-error">
                Gagal memuat data: {errorMessage}
              </div>
            )}

            <section className="admin-stat-grid">
              <article className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Total pelanggan</span>
                  <span className="admin-stat-symbol">♙</span>
                </div>

                <h3>{loadingData ? '...' : stats.customers}</h3>
                <p>Data pelanggan tersimpan</p>
              </article>

              <article className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Total data ukuran</span>
                  <span className="admin-stat-symbol">⌁</span>
                </div>

                <h3>{loadingData ? '...' : stats.measurements}</h3>
                <p>Catatan ukuran badan tersimpan</p>
              </article>
            </section>

            <section className="admin-table-card">
              <div className="admin-table-heading">
                <div>
                  <p className="admin-eyebrow">RECENT ACTIVITY</p>
                  <h2>Ukuran terbaru</h2>
                  <p>Catatan ukuran yang terakhir ditambahkan.</p>
                </div>

                <button
                  className="admin-text-button"
                  onClick={() => setActiveMenu('measurements')}
                >
                  Lihat semua <span>↗</span>
                </button>
              </div>

              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Nama pelanggan</th>
                      <th>Dada</th>
                      <th>Pinggang</th>
                      <th>Pinggul</th>
                      <th>Tanggal dicatat</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loadingData ? (
                      <tr>
                        <td colSpan="6" className="admin-table-empty">
                          Memuat data...
                        </td>
                      </tr>
                    ) : latestMeasurements.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="admin-table-empty">
                          Belum ada data ukuran yang tersimpan.
                        </td>
                      </tr>
                    ) : (
                      latestMeasurements.map((item, index) => (
                        <tr key={item.id}>
                          <td>{String(index + 1).padStart(2, '0')}</td>
                          <td className="admin-customer-cell">
                            {item.customerName}
                          </td>
                          <td>{item.chest ?? '-'} cm</td>
                          <td>{item.waist ?? '-'} cm</td>
                          <td>{item.hips ?? '-'} cm</td>
                          <td>{formatDate(item.created_at)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* HALAMAN DATA PELANGGAN */}
        {activeMenu === 'customers' && (
          <div className="admin-content">
            <section className="admin-page-intro">
              <div>
                <p className="admin-eyebrow">CUSTOMER DIRECTORY</p>
                <h2>Data pelanggan</h2>
                <p>
                  Informasi pelanggan yang tersimpan di Narra Tailor.
                </p>
              </div>

              <button
                className="admin-outline-button"
                onClick={loadCustomers}
                disabled={loadingCustomers}
              >
                ↻ {loadingCustomers ? 'Memuat...' : 'Muat ulang'}
              </button>
            </section>

            <section className="admin-customer-summary">
              <div>
                <p>Total pelanggan</p>
                <h2>{customers.length}</h2>
                <span>Pelanggan terdaftar</span>
              </div>

              <div className="admin-summary-mark">♙</div>
            </section>

            <section className="admin-table-card">
              <div className="admin-table-heading">
                <div>
                  <p className="admin-eyebrow">DIRECTORY</p>
                  <h2>Daftar pelanggan</h2>
                </div>

                <button
                  className="admin-primary-button"
                  onClick={() => {
                    if (showCustomerForm) {
                      resetCustomerForm()
                    } else {
                      setEditingCustomerId(null)
                      setCustomerForm({
                        full_name: '',
                        phone: '',
                        address: '',
                        notes: '',
                      })
                      setShowCustomerForm(true)
                    }
                  }}
                >
                  {showCustomerForm ? 'Tutup form' : '+ Tambah pelanggan'}
                </button>
              </div>

              {/* FORM TAMBAH DAN EDIT PELANGGAN */}
              {showCustomerForm && (
                <form
                  onSubmit={handleSaveCustomer}
                  className="admin-form"
                >
                  <div className="admin-form-heading">
                    <p className="admin-eyebrow">CUSTOMER DETAILS</p>
                    <h3>
                      {editingCustomerId
                        ? 'Edit data pelanggan'
                        : 'Tambah pelanggan baru'}
                    </h3>
                  </div>

                  <label>Nama lengkap</label>
                  <input
                    type="text"
                    value={customerForm.full_name}
                    onChange={e => setCustomerForm({
                      ...customerForm,
                      full_name: e.target.value,
                    })}
                    placeholder="Masukkan nama pelanggan"
                    required
                  />

                  <label>Nomor HP</label>
                  <input
                    type="tel"
                    value={customerForm.phone}
                    onChange={e => setCustomerForm({
                      ...customerForm,
                      phone: e.target.value,
                    })}
                    placeholder="Contoh: 081234567890"
                    required
                  />

                  <label>Alamat</label>
                  <textarea
                    value={customerForm.address}
                    onChange={e => setCustomerForm({
                      ...customerForm,
                      address: e.target.value,
                    })}
                    placeholder="Masukkan alamat pelanggan"
                  />

                  <label>Catatan tambahan</label>
                  <textarea
                    value={customerForm.notes}
                    onChange={e => setCustomerForm({
                      ...customerForm,
                      notes: e.target.value,
                    })}
                    placeholder="Catatan tambahan jika diperlukan..."
                  />

                  <div className="admin-form-actions">
                    <button
                      type="button"
                      className="admin-cancel-button"
                      onClick={resetCustomerForm}
                    >
                      Batal
                    </button>

                    <button
                      type="submit"
                      className="admin-primary-button"
                      disabled={savingCustomer}
                    >
                      {savingCustomer
                        ? 'Menyimpan...'
                        : editingCustomerId
                          ? 'Simpan perubahan'
                          : 'Simpan pelanggan'}
                    </button>
                  </div>
                </form>
              )}

              <div className="admin-search-wrapper">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Cari nama atau nomor HP..."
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
                      <th>Nama pelanggan</th>
                      <th>Nomor HP</th>
                      <th>Tanggal terdaftar</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loadingCustomers ? (
                      <tr>
                        <td colSpan="6" className="admin-table-empty">
                          Memuat data pelanggan...
                        </td>
                      </tr>
                    ) : filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="admin-table-empty">
                          {customerSearch
                            ? 'Pelanggan tidak ditemukan.'
                            : 'Belum ada pelanggan terdaftar.'}
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((customer, index) => (
                        <tr key={customer.id}>
                          <td>{String(index + 1).padStart(2, '0')}</td>

                          <td className="admin-customer-cell">
                            {customer.full_name || 'Belum ada nama'}
                          </td>

                          <td>{customer.phone || '-'}</td>

                          <td>{formatDate(customer.created_at)}</td>

                          <td>
                            <span className="admin-status">
                              Aktif
                            </span>
                          </td>

                          <td>
                            <div className="admin-measurement-actions">
                              <button
                                type="button"
                                className="admin-edit-button"
                                onClick={() => handleEditCustomer(customer)}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className="admin-delete-button"
                                onClick={() => handleDeleteCustomer(customer.id)}
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* HALAMAN DATA UKURAN */}
        {activeMenu === 'measurements' && (
          <div className="admin-content">
            <section className="admin-page-intro">
              <div>
                <p className="admin-eyebrow">MEASUREMENT RECORDS</p>
                <h2>Data ukuran</h2>
                <p>
                  Catat dan kelola ukuran badan setiap pelanggan.
                </p>
              </div>

              <button
                className="admin-outline-button"
                onClick={() => {
                  loadMeasurements()
                  loadCustomers()
                }}
                disabled={loadingMeasurements}
              >
                ↻ {loadingMeasurements ? 'Memuat...' : 'Muat ulang'}
              </button>
            </section>

            <section className="admin-table-card">
              <div className="admin-table-heading">
                <div>
                  <p className="admin-eyebrow">MEASUREMENT DIRECTORY</p>
                  <h2>Catatan ukuran badan</h2>
                  <p>Seluruh ukuran pelanggan yang telah dicatat.</p>
                </div>

                <button
                  className="admin-primary-button"
                  onClick={() => {
                    if (showMeasurementForm) {
                      resetMeasurementForm()
                    } else {
                      setShowMeasurementForm(true)
                    }
                  }}
                >
                  {showMeasurementForm ? 'Tutup form' : '+ Tambah ukuran'}
                </button>
              </div>

              {showMeasurementForm && (
                <form
                  onSubmit={handleSaveMeasurement}
                  className="admin-form"
                >
                  <div className="admin-form-heading">
                    <p className="admin-eyebrow">MEASUREMENT DETAILS</p>
                    <h3>
                      {editingMeasurementId
                        ? 'Edit ukuran pelanggan'
                        : 'Tambah ukuran pelanggan'}
                    </h3>
                  </div>

                  <label>Nama pelanggan</label>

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
                      ['chest', 'Lingkar dada'],
                      ['waist', 'Lingkar pinggang'],
                      ['hips', 'Lingkar pinggul'],
                      ['shoulder', 'Lebar bahu'],
                      ['sleeve_length', 'Panjang lengan'],
                      ['garment_length', 'Panjang baju'],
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
                          placeholder="0.0"
                          required
                        />
                      </div>
                    ))}
                  </div>

                  <label>Catatan tambahan</label>

                  <textarea
                    value={measurementForm.notes}
                    onChange={e => setMeasurementForm({
                      ...measurementForm,
                      notes: e.target.value,
                    })}
                    placeholder="Catatan tambahan jika diperlukan..."
                  />

                  <div className="admin-form-actions">
                    <button
                      type="button"
                      className="admin-cancel-button"
                      onClick={resetMeasurementForm}
                    >
                      Batal
                    </button>

                    <button
                      type="submit"
                      className="admin-primary-button"
                      disabled={savingMeasurement}
                    >
                      {savingMeasurement
                        ? 'Menyimpan...'
                        : editingMeasurementId
                          ? 'Simpan perubahan'
                          : 'Simpan ukuran'}
                    </button>
                  </div>
                </form>
              )}

              <div className="admin-search-wrapper">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Cari nama atau nomor HP..."
                  value={measurementSearch}
                  onChange={e => setMeasurementSearch(e.target.value)}
                />
              </div>

              {measurementError && (
                <div className="admin-error">
                  Gagal memuat data ukuran: {measurementError}
                </div>
              )}

              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Nama pelanggan</th>
                      <th>Dada</th>
                      <th>Pinggang</th>
                      <th>Pinggul</th>
                      <th>Bahu</th>
                      <th>Lengan</th>
                      <th>Panjang</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loadingMeasurements ? (
                      <tr>
                        <td colSpan="9" className="admin-table-empty">
                          Memuat data ukuran...
                        </td>
                      </tr>
                    ) : filteredMeasurements.length === 0 ? (
                      <tr>
                        <td colSpan="9" className="admin-table-empty">
                          {measurementSearch
                            ? 'Data ukuran tidak ditemukan.'
                            : 'Belum ada data ukuran tersimpan.'}
                        </td>
                      </tr>
                    ) : (
                      filteredMeasurements.map((item, index) => (
                        <tr key={item.id}>
                          <td>{String(index + 1).padStart(2, '0')}</td>
                          <td className="admin-customer-cell">
                            {item.customerName}
                          </td>
                          <td>{item.chest ?? '-'} cm</td>
                          <td>{item.waist ?? '-'} cm</td>
                          <td>{item.hips ?? '-'} cm</td>
                          <td>{item.shoulder ?? '-'} cm</td>
                          <td>{item.sleeve_length ?? '-'} cm</td>
                          <td>{item.garment_length ?? '-'} cm</td>
                          <td>
                            <div className="admin-measurement-actions">
                              <button
                                type="button"
                                className="admin-edit-button"
                                onClick={() => handleEditMeasurement(item)}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className="admin-delete-button"
                                onClick={() => handleDeleteMeasurement(item.id)}
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </section>
    </main>
  )
}