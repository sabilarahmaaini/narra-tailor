
import { useState } from 'react'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './hooks/useAuth'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import AdminDashboard from './pages/AdminDashboard'
import CustomerDashboard from './pages/CustomerDashboard'

function AppContent() {
  const { session, loading, profile, profileLoading } = useAuth()
  const [page, setPage] = useState('login')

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
        </main>
      )
    }

    if (profile.role === 'admin') {
      return <AdminDashboard />
    }

    return <CustomerDashboard />
  }

  if (page === 'register') {
    return <RegisterPage onSwitch={() => setPage('login')} />
  }

  return <LoginPage onSwitch={() => setPage('register')} />
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
