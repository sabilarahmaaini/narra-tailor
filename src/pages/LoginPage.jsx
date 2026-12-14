
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { translateAuthError } from '../lib/authErrors'
import { validateLogin } from '../lib/validation'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'
import RegisterPage from './RegisterPage'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showRegister, setShowRegister] = useState(false)

  // Berpindah ke halaman pendaftaran
  if (showRegister) {
    return (
      <RegisterPage
        onSwitch={() => setShowRegister(false)}
      />
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const nextErrors = validateLogin({ email, password })
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    setSubmitting(false)

    if (error) {
      setFormError(translateAuthError(error))
    }
  }

  return (
    <AuthLayout
      title="Selamat Datang Kembali"
      subtitle="Masuk ke akun Narra Tailor untuk mengelola informasi dan kebutuhan jahitmu."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="form-alert" role="alert">
            {formError}
          </p>
        )}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Masukkan email"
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
          autoComplete="current-password"
          error={errors.password}
        />

        <button
          className="primary-button"
          type="submit"
          disabled={submitting}
        >
          {submitting ? 'Sedang masuk...' : 'Masuk'}
        </button>
      </form>

      <div className="auth-register-link">
        <span>Belum punya akun?</span>
        <button
          type="button"
          onClick={() => setShowRegister(true)}
        >
          Daftar sekarang
        </button>
      </div>
    </AuthLayout>
  )
}
