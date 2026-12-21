import { useState } from 'react'
import './SubjectSelect.css'
import { SUBJECT_COUNTS } from '../data/subjects.js'
import { hasProgress } from '../lib/quizProgress.js'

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
  const [canResume] = useState(() => hasProgress('Philosophy'))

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
        <p className="ss-sub">60 seconds per question · progress saved automatically</p>

        <div className="ss-grid">
          {SUBJECTS.map(s => (
            <button
              key={s.id}
              className={`ss-card ss-card--${s.color}`}
              onClick={() => onStart(s.id, false)}
            >
              <span className={`tag tag-${s.id.toLowerCase()}`}>{s.count} questions</span>
              <h2 className="ss-card__title">{s.label}</h2>
              <p className="ss-card__desc">{s.desc}</p>
              <span className="ss-card__cta">Start exam →</span>
            </button>
          ))}
        </div>

        {canResume && (
          <button className="btn btn-primary ss-resume-btn" onClick={() => onStart('Philosophy', true)}>
            Resume saved attempt →
          </button>
        )}

        <button className="btn btn-ghost ss-leaderboard-btn" onClick={onLeaderboard}>
          View leaderboard ↗
        </button>
      </main>
    </div>
  )
}
