
import './AuthLayout.css'
import narraLogo from '../assets/logo.png'

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="auth-screen">
      <div className="auth-orb auth-orb-one"></div>
      <div className="auth-orb auth-orb-two"></div>
      <div className="auth-orb auth-orb-three"></div>

      <section className="brand-panel">
        <div className="brand-content">
          <div className="brand-logo">
            <img src={narraLogo} alt="Narra Tailor Logo" />
          </div>

          <p className="brand-kicker">WELCOME TO</p>
          <h1>Narra<span>Tailor.</span></h1>

          <div className="brand-line"></div>

          <p className="brand-description">
            Your Style, Our Craft.
          </p>

          <p className="brand-text">
            Kelola data pelanggan dan catatan ukuran jahit
            dengan lebih mudah, rapi, dan praktis.
          </p>

          <div className="brand-footer">
            <span></span>
            <p>MADE WITH CARE · NARRA TAILOR</p>
          </div>
        </div>
      </section>

      <section className="form-panel">
        <div className="form-card">
          <div className="form-brand-mobile">
            <img src={narraLogo} alt="Narra Tailor Logo" />
            <span>Narra Tailor</span>
          </div>

          <div className="form-header">
            <span className="form-eyebrow">ADMIN ACCESS</span>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          {children}

          <div className="form-bottom">
            <span>✳</span>
            <p>NARRA TAILOR MANAGEMENT SYSTEM</p>
          </div>
        </div>
      </section>
    </main>
  )
}
