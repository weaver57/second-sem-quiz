import { useState } from 'react'
import './SubjectSelect.css'
import { SUBJECT_COUNTS } from '../data/subjects.js'
import { loadProgress } from '../lib/quizProgress.js'

const COUNT_STORAGE_KEY = 'quiz_question_count'
const PRESET_COUNTS = [10, 25, 50, 100]

const SUBJECTS = [
  {
    id: 'Philosophy',
    label: 'Philosophy',
    desc: 'Key thinkers, schools, and ideas from antiquity to the modern era.',
    color: 'purple',
    count: SUBJECT_COUNTS.Philosophy || 0,
  },
]

export default function SubjectSelect({ userName, isSignedIn, onProfile, onStart, onLeaderboard, onToggleDark }) {
  const [selectedCount, setSelectedCount] = useState(() => {
    const saved = Number(localStorage.getItem(COUNT_STORAGE_KEY))
    return PRESET_COUNTS.includes(saved) ? saved : 'all'
  })
  const [savedAttempt] = useState(() => {
    const progress = loadProgress('Philosophy')
    return progress ? progress.questionIds.length : 0
  })

  const total = SUBJECT_COUNTS.Philosophy || 0

  function pickCount(value) {
    setSelectedCount(value)
    localStorage.setItem(COUNT_STORAGE_KEY, String(value))
  }

  function startFresh() {
    onStart('Philosophy', false, selectedCount === 'all' ? total : selectedCount)
  }

  return (
    <div className="subject-select">
      <header className="ss-header">
        <span className="ss-logo">CBT PREP</span>
        <div className="ss-header__right">
          <button
            className="ss-account"
            onClick={onProfile}
            title="Account settings"
            aria-label={`Account settings for ${userName}`}
          >
            <span className="ss-user__label">{isSignedIn ? 'Signed in as' : 'Guest'}</span>
            <span className="ss-user__name">{userName}</span>
          </button>
          <button className="dark-toggle" onClick={onToggleDark} aria-label="Toggle dark mode" />
        </div>
      </header>

      <main className="ss-main">
        <h1 className="ss-title">Choose a subject.</h1>
        <p className="ss-sub">60 seconds per question · randomized order · progress saved automatically</p>

        <div className="ss-count">
          <span className="ss-count__label">Questions per attempt</span>
          <div className="ss-count__options" role="group" aria-label="Number of questions per attempt">
            {PRESET_COUNTS.map(n => (
              <button
                key={n}
                type="button"
                className={`ss-count__btn ${selectedCount === n ? 'active' : ''}`}
                aria-pressed={selectedCount === n}
                onClick={() => pickCount(n)}
                disabled={n > total}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className={`ss-count__btn ${selectedCount === 'all' ? 'active' : ''}`}
              aria-pressed={selectedCount === 'all'}
              onClick={() => pickCount('all')}
            >
              All {total}
            </button>
          </div>
        </div>

        <div className="ss-grid">
          {SUBJECTS.map(s => (
            <button
              key={s.id}
              className={`ss-card ss-card--${s.color}`}
              onClick={startFresh}
            >
              <span className={`tag tag-${s.id.toLowerCase()}`}>{s.count} questions in bank</span>
              <h2 className="ss-card__title">{s.label}</h2>
              <p className="ss-card__desc">{s.desc}</p>
              <span className="ss-card__cta">
                Start exam · {selectedCount === 'all' ? total : selectedCount} questions →
              </span>
            </button>
          ))}
        </div>

        {savedAttempt > 0 && (
          <button
            className="btn btn-primary ss-resume-btn"
            onClick={() => onStart('Philosophy', true, savedAttempt)}
          >
            Resume saved attempt · {savedAttempt} questions →
          </button>
        )}

        <button className="btn btn-ghost ss-leaderboard-btn" onClick={onLeaderboard}>
          View leaderboard ↗
        </button>
      </main>
    </div>
  )
}
