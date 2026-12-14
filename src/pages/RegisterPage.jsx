
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { translateAuthError } from '../lib/authErrors'
import { validateRegister } from '../lib/validation'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'

export default function RegisterPage({ onSwitch }) {
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setSuccess('')

    const nextErrors = validateRegister({
      fullName,
      phone,
      email,
      password,
      confirmPassword,
    })

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: fullName.trim(),
          nama_lengkap: fullName.trim(),
          phone: phone.trim(),
          nomor_hp: phone.trim(),
        },
      },
    })

    setSubmitting(false)

    if (error) {
      setFormError(translateAuthError(error))
      return
    }

    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      setFormError('Email ini sudah terdaftar. Silakan masuk.')
      return
    }

    setSuccess(
      data.session
        ? 'Pendaftaran berhasil. Akun pelanggan Anda sudah dapat digunakan.'
        : 'Pendaftaran berhasil. Periksa email Anda dan klik tautan konfirmasi sebelum masuk.'
    )

    setPassword('')
    setConfirmPassword('')
  }

  return (
    <AuthLayout
      title="Daftar pelanggan"
      subtitle="Buat akun Narra Tailor untuk memesan layanan jahit dan mengelola informasi ukuranmu."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="form-alert" role="alert">
            {formError}
          </p>
        )}

        {success && (
          <p className="form-success" role="status">
            {success}
          </p>
        )}

        <div className="field">
          <label htmlFor="fullName">Nama lengkap</label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'fullName-error' : undefined}
          />
          {errors.fullName && (
            <p className="field-error" id="fullName-error">
              {errors.fullName}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="phone">Nomor HP</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="08xxxxxxxxxx"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'phone-error' : undefined}
          />
          {errors.phone && (
            <p className="field-error" id="phone-error">
              {errors.phone}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
          {errors.email && (
            <p className="field-error" id="email-error">
              {errors.email}
            </p>
          )}
        </div>

        <PasswordField
          id="password"
          label="Kata sandi"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          error={errors.password}
        />

        <PasswordField
          id="confirmPassword"
          label="Ulangi kata sandi"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
          error={errors.confirmPassword}
        />

        <button
          className="primary-button"
          type="submit"
          disabled={submitting}
        >
          {submitting ? 'Mendaftarkan...' : 'Daftar'}
        </button>
      </form>

      <p className="switch-text">
        Sudah punya akun?{' '}
        <button
          type="button"
          className="link-button"
          onClick={onSwitch}
        >
          Masuk
        </button>
      </p>
    </AuthLayout>
  )
}
