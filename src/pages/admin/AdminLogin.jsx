import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdmin } from '../../context/AdminContext'
import '../Login.css'

export default function AdminLogin() {
  const { login } = useAdmin()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.email || !form.password) {
      setError('Email and password are both required.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await login(form.email, form.password)
      navigate('/admin')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-layout">
      <aside className="auth-panel">
        <div className="auth-panel-top">
          <img className="brand-mark-img brand-mark-img--light" src="/branding/myhourly-mark.png" alt="MyHourly" />
          <span className="brand-name brand-name--light">MyHourly Admin</span>
        </div>

        <div className="auth-panel-copy">
          <h2>Manage the assessment from one place.</h2>
          <p>Review candidate results and keep the question bank current across every domain.</p>
          <ul className="auth-feature-list">
            <li>
              <span className="feature-icon">✓</span>
              View every candidate's score and answers
            </li>
            <li>
              <span className="feature-icon">✓</span>
              Add, edit, or remove questions per domain
            </li>
            <li>
              <span className="feature-icon">✓</span>
              Not visible or linked anywhere in the candidate app
            </li>
          </ul>
        </div>

        <p className="auth-panel-footnote">Internal use only.</p>
      </aside>

      <section className="auth-form-side">
        <div className="auth-form-card">
          <div className="role-toggle">
            <button type="button" className="role-toggle-btn" onClick={() => navigate('/')}>
              Candidate
            </button>
            <button type="button" className="role-toggle-btn role-toggle-btn--active">
              Admin
            </button>
          </div>

          <p className="eyebrow">Admin access</p>
          <h1>Sign in</h1>
          <p className="subtitle">Enter your admin credentials to continue.</p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                value={form.email}
                onChange={handleChange}
                placeholder="admin@myhourly.com"
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
              />
            </div>

            {error && <p className="form-error">{error}</p>}

            <button type="submit" className="btn-primary btn-block" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="auth-form-legal">Demo credentials: admin@myhourly.com / Admin@123</p>
        </div>
      </section>
    </div>
  )
}
