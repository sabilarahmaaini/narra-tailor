export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function isValidPhone(value) {
  const digits = value.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15
}

export function validateLogin({ email, password }) {
  const errors = {}

  if (!email.trim()) {
    errors.email = 'Email wajib diisi.'
  } else if (!isValidEmail(email)) {
    errors.email = 'Format email tidak valid.'
  }

  if (!password) {
    errors.password = 'Kata sandi wajib diisi.'
  }

  return errors
}

export function validateRegister({ fullName, phone, email, password, confirmPassword }) {
  const errors = {}

  if (!fullName.trim()) {
    errors.fullName = 'Nama lengkap wajib diisi.'
  } else if (fullName.trim().length < 3) {
    errors.fullName = 'Nama lengkap minimal 3 karakter.'
  }

  if (!phone.trim()) {
    errors.phone = 'Nomor HP wajib diisi.'
  } else if (!isValidPhone(phone)) {
    errors.phone = 'Nomor HP harus 10 sampai 15 digit.'
  }

  if (!email.trim()) {
    errors.email = 'Email wajib diisi.'
  } else if (!isValidEmail(email)) {
    errors.email = 'Format email tidak valid.'
  }

  if (!password) {
    errors.password = 'Kata sandi wajib diisi.'
  } else if (password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.'
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Ulangi kata sandi wajib diisi.'
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Kata sandi dan ulangan kata sandi tidak sama.'
  }

  return errors
}
