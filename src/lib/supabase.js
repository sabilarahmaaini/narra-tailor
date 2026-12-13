import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

if (!supabaseUrl || !supabasePublishableKey) {
  console.error('Konfigurasi Supabase belum lengkap. Periksa file .env.')
}

// Hanya publishable key yang dipakai di frontend. Jangan menaruh secret key di sini.
export const supabase = createClient(supabaseUrl, supabasePublishableKey)
