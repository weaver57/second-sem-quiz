import { useEffect, useRef, useState } from 'react'
import './ProfileDialog.css'

const EMAIL_RE = /^\S+@\S+\.\S+$/

export default function ProfileDialog({ auth, displayName, onDisplayNameChange, onClose }) {
  const { user, signIn, signUp, signOut, updateDisplayName } = auth
  const [mode, setMode] = useState('signin') // signin | signup
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState(displayName || '')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const closeRef = useRef(null)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function switchMode(next) {
    setMode(next)
    setError('')
    setNotice('')
  }

  async function handleAuthSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    const trimmedEmail = email.trim()
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'signin') {
        await signIn(trimmedEmail, password)
        onClose()
        return
      }
      const data = await signUp(trimmedEmail, password)
      if (data?.session) {
        onClose()
        return
      }
      // Email confirmation is enabled on the Supabase project.
      setPassword('')
      setMode('signin')
      setNotice('Check your email to confirm your account, then sign in.')
    } catch (err) {
      setError(err?.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveName(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    const trimmed = name.trim()
    if (trimmed.length < 2) {
      setError('Display name must be at least 2 characters.')
      return
    }
    if (trimmed.length > 40) {
      setError('Display name must be 40 characters or fewer.')
      return
    }
    setBusy(true)
    try {
      if (user) {
        await updateDisplayName(trimmed)
      }
      onDisplayNameChange(trimmed)
      setNotice(user ? 'Display name updated.' : 'Display name saved.')
    } catch (err) {
      setError(err?.message || 'Could not save your display name.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await signOut()
      setNotice("Signed out. You're browsing as a guest.")
    } catch (err) {
      setError(err?.message || 'Could not sign out.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="profile-overlay"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="profile-dialog card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
      >
        <div className="profile-dialog__header">
          <h2 id="profile-dialog-title" className="profile-dialog__title">
            {user ? 'Your profile' : 'Sign in'}
          </h2>
          <button
            ref={closeRef}
            className="profile-dialog__close"
            onClick={onClose}
            aria-label="Close profile dialog"
          >
            ✕
          </button>
        </div>

        {user ? (
          <div className="profile-dialog__body">
            <div className="profile-dialog__account">
              <span className="profile-dialog__label">Signed in as</span>
              <span className="profile-dialog__email">{user.email}</span>
            </div>
            <p className="profile-dialog__hint">
              Your display name is shown on the leaderboard and attached to saved scores.
            </p>
            <form className="profile-dialog__form" onSubmit={handleSaveName}>
              <label className="profile-dialog__label" htmlFor="profile-display-name">
                Display name
              </label>
              <input
                id="profile-display-name"
                className="profile-dialog__input"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                maxLength={40}
                autoComplete="nickname"
              />
              <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>
                Save name
              </button>
            </form>
            <button className="btn btn-ghost btn-sm" onClick={handleSignOut} disabled={busy}>
              Sign out
            </button>
          </div>
        ) : (
          <div className="profile-dialog__body">
            <div className="profile-dialog__tabs" role="tablist" aria-label="Account mode">
              <button
                role="tab"
                aria-selected={mode === 'signin'}
                className={`profile-dialog__tab ${mode === 'signin' ? 'active' : ''}`}
                onClick={() => switchMode('signin')}
              >
                Sign in
              </button>
              <button
                role="tab"
                aria-selected={mode === 'signup'}
                className={`profile-dialog__tab ${mode === 'signup' ? 'active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                Create account
              </button>
            </div>

            <p className="profile-dialog__hint">
              Accounts are optional. You can keep practicing as a guest.
            </p>

            <form className="profile-dialog__form" onSubmit={handleAuthSubmit}>
              <label className="profile-dialog__label" htmlFor="profile-email">Email</label>
              <input
                id="profile-email"
                className="profile-dialog__input"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <label className="profile-dialog__label" htmlFor="profile-password">Password</label>
              <input
                id="profile-password"
                className="profile-dialog__input"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                minLength={6}
                required
              />
              <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>
                {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            </form>

            <div className="profile-dialog__guest">
              <label className="profile-dialog__label" htmlFor="profile-guest-name">
                Guest display name
              </label>
              <form className="profile-dialog__guest-row" onSubmit={handleSaveName}>
                <input
                  id="profile-guest-name"
                  className="profile-dialog__input"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  maxLength={40}
                  autoComplete="nickname"
                />
                <button className="btn btn-ghost btn-sm" type="submit" disabled={busy}>
                  Save
                </button>
              </form>
            </div>
          </div>
        )}

        {notice && <p className="profile-dialog__notice" role="status">{notice}</p>}
        {error && <p className="profile-dialog__error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
