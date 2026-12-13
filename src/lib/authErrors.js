const ERROR_MESSAGES = [
  ['Invalid login credentials', 'Email atau kata sandi salah.'],
  ['Email not confirmed', 'Email belum dikonfirmasi. Periksa kotak masuk Anda, lalu coba masuk lagi.'],
  ['User already registered', 'Email ini sudah terdaftar. Silakan masuk.'],
  ['Password should be at least 6 characters', 'Kata sandi minimal 6 karakter.'],
  ['Signup requires a valid password', 'Kata sandi belum diisi dengan benar.'],
  ['Unable to validate email address: invalid format', 'Format email tidak valid.'],
  ['Email rate limit exceeded', 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.'],
  ['over_email_send_rate_limit', 'Terlalu banyak email yang dikirim. Tunggu beberapa menit, lalu coba lagi.'],
  ['For security purposes', 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.'],
]

export function translateAuthError(error) {
  const message = error?.message || 'Terjadi kendala. Silakan coba lagi.'

  const known = ERROR_MESSAGES.find(([fragment]) => message.includes(fragment))
  if (known) return known[1]

  if (message === 'Failed to fetch' || message.includes('NetworkError')) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
  }

  return message
}
