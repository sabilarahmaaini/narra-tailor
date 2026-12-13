
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import './PaymentManagement.css'

const rupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(value) || 0)

export default function PaymentManagement() {
  const { profile } = useAuth()

  const [orders, setOrders] = useState([])
  const [payments, setPayments] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedOrder, setSelectedOrder] = useState('')
  const [amount, setAmount] = useState('')
  const [paymentType, setPaymentType] = useState('dp')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [priceInputs, setPriceInputs] = useState({})

  async function loadData() {
    setLoading(true)
    setError('')

    const [orderResult, paymentResult, customerResult] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('payments').select('*').order('paid_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name, phone')
    ])

    if (orderResult.error || paymentResult.error || customerResult.error) {
      setError(
        orderResult.error?.message ||
        paymentResult.error?.message ||
        customerResult.error?.message
      )
      setLoading(false)
      return
    }

    setOrders(orderResult.data || [])
    setPayments(paymentResult.data || [])
    setCustomers(customerResult.data || [])

    const initialPrices = {}
    ;(orderResult.data || []).forEach((order) => {
      initialPrices[order.id] = order.total_price ?? 0
    })
    setPriceInputs(initialPrices)

    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  function getCustomerName(customerId) {
    return customers.find((customer) => customer.id === customerId)?.full_name || 'Pelanggan'
  }

  function getPaid(orderId) {
    return payments
      .filter((payment) => payment.order_id === orderId)
      .reduce((total, payment) => total + Number(payment.amount), 0)
  }

  function getRemaining(order) {
    return Math.max(0, Number(order.total_price || 0) - getPaid(order.id))
  }

  async function savePrice(order) {
    const newPrice = Number(priceInputs[order.id])

    if (!Number.isFinite(newPrice) || newPrice < 0) {
      alert('Masukkan harga yang valid.')
      return
    }

    if (newPrice < getPaid(order.id)) {
      alert('Harga tidak boleh lebih kecil dari jumlah yang sudah dibayar.')
      return
    }

    const { error } = await supabase
      .from('orders')
      .update({ total_price: newPrice })
      .eq('id', order.id)

    if (error) {
      alert('Gagal mengubah harga: ' + error.message)
      return
    }

    alert('Total harga berhasil diperbarui.')
    loadData()
  }

  async function savePayment(e) {
    e.preventDefault()

    const order = orders.find((item) => item.id === selectedOrder)
    const paymentAmount = Number(amount)

    if (!order) {
      alert('Pilih pesanan terlebih dahulu.')
      return
    }

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      alert('Masukkan jumlah pembayaran yang valid.')
      return
    }

    if (paymentAmount > getRemaining(order)) {
      alert('Jumlah pembayaran melebihi sisa tagihan.')
      return
    }

    setSaving(true)

    const { error } = await supabase.from('payments').insert([{
      order_id: order.id,
      amount: paymentAmount,
      payment_type: paymentType,
      payment_method: paymentMethod,
      notes: notes.trim() || null,
      recorded_by: profile?.id || null
    }])

    setSaving(false)

    if (error) {
      alert('Gagal menyimpan pembayaran: ' + error.message)
      return
    }

    alert('Pembayaran berhasil dicatat.')

    setAmount('')
    setNotes('')
    setSelectedOrder('')
    setPaymentType('dp')
    setPaymentMethod('cash')

    await loadData()
  }

  if (loading) {
    return <div className="payment-page">Memuat data pembayaran...</div>
  }

  return (
    <div className="payment-page">
      <div className="payment-heading">
        <div>
          <h2>Kelola Pembayaran</h2>
          <p>Atur harga jahitan dan catat pembayaran pelanggan.</p>
        </div>

        <button className="payment-refresh" onClick={loadData}>
          Muat Ulang
        </button>
      </div>

      {error && <div className="payment-error">{error}</div>}

      <div className="payment-summary">
        <div>
          <span>Total Pesanan</span>
          <strong>{orders.length}</strong>
        </div>
        <div>
          <span>Total Pembayaran Masuk</span>
          <strong>{rupiah(payments.reduce((sum, item) => sum + Number(item.amount), 0))}</strong>
        </div>
        <div>
          <span>Total Sisa Tagihan</span>
          <strong>
            {rupiah(orders.reduce((sum, order) => sum + getRemaining(order), 0))}
          </strong>
        </div>
      </div>

      <section className="payment-card">
        <h3>Catat Pembayaran Pelanggan</h3>

        <form onSubmit={savePayment}>
          <label>Pilih Pesanan</label>
          <select
            value={selectedOrder}
            onChange={(e) => setSelectedOrder(e.target.value)}
            required
          >
            <option value="">Pilih pesanan pelanggan</option>
            {orders.filter((order) => getRemaining(order) > 0).map((order) => (
              <option key={order.id} value={order.id}>
                {getCustomerName(order.customer_id)} — {order.garment_type} — Sisa {rupiah(getRemaining(order))}
              </option>
            ))}
          </select>

          {selectedOrder && (
            <div className="payment-selected-info">
              <span>Total harga: <strong>{rupiah(orders.find((o) => o.id === selectedOrder)?.total_price)}</strong></span>
              <span>Sudah dibayar: <strong>{rupiah(getPaid(selectedOrder))}</strong></span>
              <span>Sisa tagihan: <strong>{rupiah(getRemaining(orders.find((o) => o.id === selectedOrder)))}</strong></span>
            </div>
          )}

          <div className="payment-form-grid">
            <div>
              <label>Jumlah Pembayaran (Rp)</label>
              <input
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Contoh: 100000"
                required
              />
            </div>

            <div>
              <label>Jenis Pembayaran</label>
              <select value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
                <option value="dp">DP</option>
                <option value="cicilan">Cicilan</option>
                <option value="pelunasan">Pelunasan</option>
              </select>
            </div>

            <div>
              <label>Metode Pembayaran</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="cash">Tunai</option>
                <option value="transfer">Transfer</option>
                <option value="other">Lainnya</option>
              </select>
            </div>

            <div>
              <label>Catatan</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan (opsional)"
              />
            </div>
          </div>

          <button className="payment-submit" type="submit" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Pembayaran'}
          </button>
        </form>
      </section>

      <section className="payment-card">
        <h3>Daftar Tagihan Pesanan</h3>

        <div className="payment-table-wrap">
          <table className="payment-table">
            <thead>
              <tr>
                <th>Pelanggan</th>
                <th>Jenis Jahitan</th>
                <th>Total Harga</th>
                <th>Sudah Dibayar</th>
                <th>Sisa Tagihan</th>
                <th>Status</th>
                <th>Atur Harga</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const paid = getPaid(order.id)
                const remaining = getRemaining(order)
                const total = Number(order.total_price || 0)

                return (
                  <tr key={order.id}>
                    <td>{getCustomerName(order.customer_id)}</td>
                    <td>{order.garment_type}</td>
                    <td>{rupiah(total)}</td>
                    <td>{rupiah(paid)}</td>
                    <td>{rupiah(remaining)}</td>
                    <td>
                      <span className={`payment-status ${remaining === 0 && total > 0 ? 'is-paid' : paid > 0 ? 'is-partial' : 'is-unpaid'}`}>
                        {total > 0 && remaining === 0 ? 'Lunas' : paid > 0 ? 'Belum Lunas' : 'Belum Bayar'}
                      </span>
                    </td>
                    <td>
                      <div className="payment-price-edit">
                        <input
                          type="number"
                          min="0"
                          value={priceInputs[order.id] ?? ''}
                          onChange={(e) => setPriceInputs({
                            ...priceInputs,
                            [order.id]: e.target.value
                          })}
                        />
                        <button onClick={() => savePrice(order)}>Simpan</button>
                      </div>
                    </td>
                  </tr>
                )
              })}

              {orders.length === 0 && (
                <tr>
                  <td colSpan="7">Belum ada pesanan pelanggan.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="payment-card">
        <h3>Riwayat Pembayaran</h3>

        <div className="payment-table-wrap">
          <table className="payment-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Pelanggan</th>
                <th>Jumlah</th>
                <th>Jenis</th>
                <th>Metode</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => {
                const order = orders.find((item) => item.id === payment.order_id)

                return (
                  <tr key={payment.id}>
                    <td>{new Date(payment.paid_at).toLocaleDateString('id-ID')}</td>
                    <td>{order ? getCustomerName(order.customer_id) : '-'}</td>
                    <td>{rupiah(payment.amount)}</td>
                    <td>{payment.payment_type}</td>
                    <td>{payment.payment_method}</td>
                    <td>{payment.notes || '-'}</td>
                  </tr>
                )
              })}

              {payments.length === 0 && (
                <tr>
                  <td colSpan="6">Belum ada riwayat pembayaran.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
