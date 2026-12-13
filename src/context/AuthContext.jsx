import { useEffect, useState, useContext } from 'react'
import { supabase } from '../lib/supabase'
import { AuthContext } from './auth-context'

async function loadOwnProfile(userId) {
  const byId = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (!byId.error || !/column .* does not exist/i.test(byId.error.message)) {
    return byId
  }

  return supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileMessage, setProfileMessage] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) {
        console.error('Gagal membaca sesi:', error.message)
      }
      const nextSession = data.session ?? null
      setSession(nextSession)
      setProfileLoading(Boolean(nextSession))
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setProfile(null)
      setProfileMessage('')
      setProfileLoading(Boolean(nextSession))
      setLoading(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session?.user) {
      return
    }

    let active = true
    const userId = session.user.id

    loadOwnProfile(userId).then(({ data, error }) => {
      if (!active) return
      setProfileLoading(false)

      if (error) {
        setProfile(null)
        setProfileMessage('Profil belum dapat dibaca. Periksa kebijakan akses tabel profiles.')
        console.error('Gagal membaca profil:', error.message)
        return
      }

      if (!data) {
        setProfile(null)
        setProfileMessage('Akun berhasil masuk, tetapi data profil belum ditemukan.')
        return
      }

      setProfile(data)
      setProfileMessage('')
    })

    return () => {
      active = false
    }
  }, [session])

  const value = {
    session,
    user: session?.user ?? null,
    profile: session ? profile : null,
    profileMessage: session ? profileMessage : '',
    profileLoading: session ? profileLoading : false,
    loading,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export function useAuth() {
  return useContext(AuthContext)
}
