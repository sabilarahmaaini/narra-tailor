import './AuthLayout.css'

 
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="auth-screen">
      <section className="brand-panel" aria-label="Narra Tailor">
        <div className="brand-copy">
          <p className="brand-kicker">Usaha jahit</p>
          <p className="brand-name">Narra Tailor</p>
          <span className="brand-accent" aria-hidden="true" />
          <h1>Your Style, Our Craft.</h1>
          <p className="brand-text">
            Sistem informasi untuk mengelola pelanggan, pesanan, dan pembayaran usaha jahit.
          </p>
        </div>
      </section>

      <section className="form-panel">
        <div className="form-card">
          <header className="form-header">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </header>
          {children}
        </div>
      </section>
    </main>
  )
}
