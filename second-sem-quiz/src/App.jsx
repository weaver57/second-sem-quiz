import { Component, lazy, Suspense, useState, useEffect } from 'react'
import NameEntry from './components/NameEntry.jsx'
import SubjectSelect from './components/SubjectSelect.jsx'
import ProfileDialog from './components/ProfileDialog.jsx'
import Results from './components/Results.jsx'
import { useAuth } from './hooks/useAuth.js'
import { clearProgress } from './lib/quizProgress.js'

const Quiz = lazy(() => import('./components/Quiz.jsx'))
const Leaderboard = lazy(() => import('./components/Leaderboard.jsx'))

class AppErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('App view failed to render:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="app-error" role="alert">
          <div className="app-error__card">
            <h1>Couldn&apos;t open this screen.</h1>
            <p>Reload to try again. Any saved exam progress is kept.</p>
            <button className="btn btn-primary" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function AppLoading() {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="app-loading" role="status">
      <span>Loading…</span>
      {slow && (
        <button className="btn btn-ghost btn-sm" onClick={() => window.location.reload()}>
          Taking too long? Reload
        </button>
      )}
    </div>
  )
}

// Views: 'name' | 'home' | 'quiz' | 'results' | 'leaderboard'

export default function App() {
  const [userName, setUserName] = useState(() => localStorage.getItem('quiz_user'))
  const [view, setView] = useState(() => (localStorage.getItem('quiz_user') ? 'home' : 'name'))
  const [subject, setSubject] = useState(null)
  const [resume, setResume] = useState(false)
  const [questionCount, setQuestionCount] = useState(null)
  const [lastResults, setLastResults] = useState(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const auth = useAuth()

  // A signed-in profile's display name takes precedence over the local guest name.
  const displayName = auth.user?.user_metadata?.display_name || userName

  useEffect(() => {
    const saved = localStorage.getItem('quiz_theme') || 'light'
    document.documentElement.dataset.theme = saved
  }, [])

  function toggleDark() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    localStorage.setItem('quiz_theme', next)
  }

  function handleNameDone(name) {
    setUserName(name)
    setView('home')
  }

  function handleDisplayNameChange(name) {
    const trimmed = name.trim()
    if (!trimmed) return
    localStorage.setItem('quiz_user', trimmed)
    setUserName(trimmed)
  }

  function handleStart(sub, shouldResume = false, count = null) {
    if (!shouldResume) clearProgress(sub)
    setSubject(sub)
    setResume(shouldResume)
    setQuestionCount(count)
    setView('quiz')
  }

  function handleFinish(results, sub) {
    clearProgress(sub)
    setLastResults(results)
    setSubject(sub)
    setView('results')
  }

  function handleRetry() {
    clearProgress(subject)
    setResume(false)
    setView('quiz')
  }

  return (
    <AppErrorBoundary>
      <Suspense fallback={<AppLoading />}>
        {view === 'name' && (
          <NameEntry
            onDone={handleNameDone}
            onToggleDark={toggleDark}
          />
        )}

        {view === 'home' && (
          <SubjectSelect
            userName={displayName}
            isSignedIn={Boolean(auth.user)}
            onProfile={() => setProfileOpen(true)}
            onStart={handleStart}
            onLeaderboard={() => setView('leaderboard')}
            onToggleDark={toggleDark}
          />
        )}

        {view === 'quiz' && (
          <Quiz
            subject={subject}
            resume={resume}
            count={questionCount}
            onFinish={handleFinish}
            onExit={() => setView('home')}
            onToggleDark={toggleDark}
          />
        )}

        {view === 'results' && lastResults && (
          <Results
            results={lastResults}
            subject={subject}
            userName={displayName}
            onProfile={() => setProfileOpen(true)}
            onRetry={handleRetry}
            onHome={() => setView('home')}
            onToggleDark={toggleDark}
          />
        )}

        {view === 'leaderboard' && (
          <Leaderboard
            userName={displayName}
            isSignedIn={Boolean(auth.user)}
            onProfile={() => setProfileOpen(true)}
            onBack={() => setView('home')}
            onToggleDark={toggleDark}
          />
        )}

        {profileOpen && (
          <ProfileDialog
            auth={auth}
            displayName={displayName || ''}
            onDisplayNameChange={handleDisplayNameChange}
            onClose={() => setProfileOpen(false)}
          />
        )}
      </Suspense>
    </AppErrorBoundary>
  )
}
