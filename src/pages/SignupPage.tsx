import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { isPasswordCharsetError, passwordIsReady, PasswordRules } from '../components/PasswordRules'
import { PasswordInput } from '../components/PasswordInput'
import { useApp } from '../context/AppContext'

export function SignupPage() {
  const { currentUser, signup, branding } = useApp()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [passwordChecked, setPasswordChecked] = useState(false)

  if (currentUser) return <Navigate to="/" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setPasswordChecked(true)
    if (!passwordIsReady(password)) {
      setError(null)
      setBusy(false)
      return
    }
    setError(await signup(firstName, lastName, email, password))
    setBusy(false)
  }

  return (
    <div className="auth-page auth-page-centered auth-signup">
      <div className="auth-atmosphere" aria-hidden>
        <span className="auth-orb auth-orb-a" />
        <span className="auth-orb auth-orb-b" />
        <span className="auth-orb auth-orb-c" />
        <span className="auth-grain" />
      </div>

      <div className="auth-center">
        <header className="auth-hero">
          <div className="auth-logo-wrap auth-logo-hero">
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.appName} className="auth-logo" />
            ) : (
              <div className="auth-logo-fallback" aria-hidden>
                {branding.appName.slice(0, 1)}
              </div>
            )}
          </div>
          <h1 className="auth-brand-name">{branding.appName}</h1>
          <p className="auth-brand-tag">{branding.tagline || 'Management System'}</p>
        </header>

        <div className="auth-form-card auth-form-card-solo">
          <header className="auth-card-head">
            <p className="auth-signup-kicker">New account</p>
            <h2>Create Account</h2>
            <p className="auth-form-lead">
              Join <strong>{branding.appName}</strong> to pick treats and track your payable.
            </p>
          </header>

          <form onSubmit={onSubmit} className="stack auth-form">
            <div className="signup-names">
              <label>
                First name
                <input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  minLength={1}
                  maxLength={40}
                  autoComplete="given-name"
                  placeholder="First name"
                />
              </label>
              <label>
                Last name
                <input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  maxLength={40}
                  autoComplete="family-name"
                  placeholder="Last name"
                />
              </label>
            </div>
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="you@company.com"
              />
            </label>
            <label>
              Password
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                placeholder="At least 8 characters"
              />
            </label>
            <PasswordRules value={password} submitted={passwordChecked} />
            {error && !isPasswordCharsetError(error) && <p className="error">{error}</p>}
            <button type="submit" className="btn primary auth-submit" disabled={busy}>
              {busy ? 'Creating…' : 'Create account'}
            </button>
          </form>

          <p className="auth-switch muted">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
