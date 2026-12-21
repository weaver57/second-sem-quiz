import { lazy, Suspense, useState, useEffect } from 'react'
import NameEntry from './components/NameEntry.jsx'
import SubjectSelect from './components/SubjectSelect.jsx'
import { clearProgress } from './lib/quizProgress.js'

const Quiz = lazy(() => import('./components/Quiz.jsx'))
const Results = lazy(() => import('./components/Results.jsx'))
const Leaderboard = lazy(() => import('./components/Leaderboard.jsx'))

// Views: 'name' | 'home' | 'quiz' | 'results' | 'leaderboard'

export default function App() {
  const [userName, setUserName] = useState(() => localStorage.getItem('quiz_user'))
  const [view, setView] = useState(() => (localStorage.getItem('quiz_user') ? 'home' : 'name'))
  const [subject, setSubject] = useState(null)
  const [resume, setResume] = useState(false)
  const [lastResults, setLastResults] = useState(null)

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

  function handleStart(sub, shouldResume = false) {
    if (!shouldResume) clearProgress(sub)
    setSubject(sub)
    setResume(shouldResume)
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
    <Suspense fallback={<div className="app-loading">Loading…</div>}>
      {view === 'name' && (
        <NameEntry onDone={handleNameDone}
        onToggleDark={toggleDark}
        />
      )}

      {view === 'home' && (
        <SubjectSelect
          userName={userName}
          onStart={handleStart}
          onLeaderboard={() => setView('leaderboard')}
          onToggleDark={toggleDark}
        />
      )}

      {view === 'quiz' && (
        <Quiz
          subject={subject}
          resume={resume}
          onFinish={handleFinish}
          onExit={() => setView('home')}
          onToggleDark={toggleDark}
        />
      )}

      {view === 'results' && lastResults && (
        <Results
          results={lastResults}
          subject={subject}
          userName={userName}
          onRetry={handleRetry}
          onHome={() => setView('home')}
          onToggleDark={toggleDark}
        />
      )}

      {view === 'leaderboard' && (
        <Leaderboard
          userName={userName}
          onBack={() => setView('home')}
          onToggleDark={toggleDark}
        />
      )}
    </Suspense>
  )
}
