import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { translateAuthError } from '../lib/authErrors'
import { useAuth } from '../hooks/useAuth'

const FIELD_LABELS = {
  full_name: 'Nama lengkap',
  nama: 'Nama',
  nama_lengkap: 'Nama lengkap',
  phone: 'Nomor HP',
  phone_number: 'Nomor HP',
  no_hp: 'Nomor HP',
  nomor_hp: 'Nomor HP',
  role: 'Peran',
  email: 'Email',
  created_at: 'Terdaftar pada',
}

const HIDDEN_FIELDS = new Set(['id', 'user_id', 'updated_at', 'email'])

function formatRole(value) {
  if (value === 'admin') return 'Admin'
  if (value === 'pelanggan' || value === 'customer') return 'Pelanggan'
  return String(value)
}

function formatValue(key, value) {
  if (value == null || value === '') return 'Belum terisi'
  if (key === 'role') return formatRole(value)
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return date.toLocaleString('id-ID')
  }
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function profileRows(profile) {
  const preferred = ['full_name', 'nama_lengkap', 'nama', 'phone', 'nomor_hp', 'no_hp', 'phone_number', 'role', 'email', 'created_at']
  const keys = Object.keys(profile).filter((key) => !HIDDEN_FIELDS.has(key))
  const ordered = [
    ...preferred.filter((key) => keys.includes(key)),
    ...keys.filter((key) => !preferred.includes(key)),
  ]

  return ordered.map((key) => ({
    key,
    label: FIELD_LABELS[key] || key,
    value: formatValue(key, profile[key]),
  }))
}

export default function WelcomePage() {
  const { user, profile, profileMessage, profileLoading } = useAuth()
  const [logoutError, setLogoutError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const rows = profile ? profileRows(profile) : []
  const displayName = profile?.full_name || profile?.nama_lengkap || profile?.nama || user?.email

  async function handleLogout() {
    setLogoutError('')
    setSubmitting(true)
    const { error } = await supabase.auth.signOut()
    setSubmitting(false)
    if (error) setLogoutError(translateAuthError(error))
  }

  return (
    <main className="welcome-screen">
      <section className="welcome-card">
        <p className="brand-kicker">Narra Tailor</p>
        <h1>Anda sudah masuk</h1>
        <p className="welcome-lead">
          Halo, {displayName}. Login berhasil. Dashboard akan dibuat pada tahap berikutnya.
        </p>

        {logoutError ? <p className="form-alert" role="alert">{logoutError}</p> : null}
        {profileLoading ? <p className="welcome-lead">Membaca data profil...</p> : null}
        {profileMessage ? <p className="form-alert" role="status">{profileMessage}</p> : null}

        <dl className="profile-list">
          <div>
            <dt>Email akun</dt>
            <dd>{user?.email}</dd>
          </div>
          {rows.map((row) => (
            <div key={row.key}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>

        <button className="primary-button" type="button" onClick={handleLogout} disabled={submitting}>
          {submitting ? 'Keluar...' : 'Keluar'}
        </button>
      </section>
    </main>
  )
}
