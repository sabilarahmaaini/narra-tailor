import { AuthProvider } from './context/AuthContext'
import { useAuth } from './hooks/useAuth'
import { supabase } from './lib/supabase'
import LoginPage from './pages/LoginPage'
import AdminDashboard from './pages/AdminDashboard'

function AppContent() {
  const { session, loading, profile, profileLoading } = useAuth()

  if (loading || (session && profileLoading)) {
    return (
      <main className="loading-screen">
        <p>Memuat aplikasi...</p>
      </main>
    )
  }

  if (session) {
    if (!profile) {
      return (
        <main className="loading-screen">
          <p>Data profil belum ditemukan. Silakan hubungi admin.</p>
          <button onClick={() => supabase.auth.signOut()}>
            Keluar
          </button>
        </main>
      )
    }

    if (profile.role === 'admin') {
      return <AdminDashboard />
    }

    return (
      <main className="loading-screen">
        <p>Akses hanya tersedia untuk admin.</p>
        <button onClick={() => supabase.auth.signOut()}>
          Keluar
        </button>
      </main>
    )
  }

  return <LoginPage />
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}