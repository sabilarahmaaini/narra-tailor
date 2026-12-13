import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { translateAuthError } from '../lib/authErrors'
import { validateLogin } from '../lib/validation'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'

export default function LoginPage({ onSwitch }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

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
      title="Masuk"
      subtitle="Gunakan email dan kata sandi akun Narra Tailor Anda."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError ? <p className="form-alert" role="alert">{formError}</p> : null}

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
          {errors.email ? <p className="field-error" id="email-error">{errors.email}</p> : null}
        </div>

        <PasswordField
          id="password"
          label="Kata sandi"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          error={errors.password}
        />

        <button className="primary-button" type="submit" disabled={submitting}>
          {submitting ? 'Sedang masuk...' : 'Masuk'}
        </button>
      </form>

      <p className="switch-text">
        Belum punya akun?{' '}
        <button type="button" className="link-button" onClick={onSwitch}>
          Daftar 
        </button>
      </p>
    </AuthLayout>
  )
}
