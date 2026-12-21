import { useRef, useState } from 'react'
import './SubjectSelect.css'
import { SUBJECT_COUNTS } from '../data/subjects.js'
import { loadProgress } from '../lib/quizProgress.js'

const COUNT_STORAGE_KEY = 'quiz_question_count'
const PRESET_COUNTS = [10, 25, 50, 100]

function loadCountChoice(total) {
  const saved = localStorage.getItem(COUNT_STORAGE_KEY)
  if (saved === 'all') return { selected: 'all', custom: '' }
  const n = Number(saved)
  if (Number.isInteger(n) && n >= 1 && n <= total) {
    if (n === total) return { selected: 'all', custom: '' }
    return {
      selected: n,
      custom: PRESET_COUNTS.includes(n) ? '' : String(n),
    }
  }
  return { selected: 'all', custom: '' }
}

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
  const total = SUBJECT_COUNTS.Philosophy || 0
  const [choice, setChoice] = useState(() => loadCountChoice(total))
  const [error, setError] = useState('')
  const customRef = useRef(null)
  const [savedAttempt] = useState(() => {
    const progress = loadProgress('Philosophy')
    return progress ? progress.questionIds.length : 0
  })

  const customFilled = choice.custom !== ''
  const customNumber = Number(choice.custom)
  const customValid = !customFilled || (Number.isInteger(customNumber) && customNumber >= 1 && customNumber <= total)
  const startCount = customFilled
    ? (customValid ? customNumber : null)
    : (choice.selected === 'all' ? total : choice.selected)

  function pickCount(value) {
    setChoice({ selected: value, custom: '' })
    localStorage.setItem(COUNT_STORAGE_KEY, String(value))
    setError('')
  }

  function handleCustomChange(e) {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 3)
    const n = Number(raw)
    const valid = raw !== '' && Number.isInteger(n) && n >= 1 && n <= total
    setChoice(prev => ({ selected: valid ? n : prev.selected, custom: raw }))
    if (valid) localStorage.setItem(COUNT_STORAGE_KEY, String(n))
    setError('')
  }

  function startFresh() {
    if (!startCount) {
      setError(`Enter a number between 1 and ${total}.`)
      customRef.current?.focus()
      return
    }
    onStart('Philosophy', false, startCount)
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
                className={`ss-count__btn ${choice.selected === n && !customFilled ? 'active' : ''}`}
                aria-pressed={choice.selected === n && !customFilled}
                onClick={() => pickCount(n)}
                disabled={n > total}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className={`ss-count__btn ${choice.selected === 'all' && !customFilled ? 'active' : ''}`}
              aria-pressed={choice.selected === 'all' && !customFilled}
              onClick={() => pickCount('all')}
            >
              All {total}
            </button>
          </div>

          <div className="ss-count__custom">
            <label className="ss-count__custom-label" htmlFor="ss-custom-count">Custom</label>
            <input
              ref={customRef}
              id="ss-custom-count"
              className="ss-count__input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={`1–${total}`}
              value={choice.custom}
              onChange={handleCustomChange}
              aria-invalid={customFilled && !customValid}
              aria-describedby={error ? 'ss-count-error' : undefined}
            />
            <span className="ss-count__custom-suffix">questions</span>
          </div>

          {error && (
            <p id="ss-count-error" className="ss-count__error" role="alert">{error}</p>
          )}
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
                {startCount
                  ? `Start exam · ${startCount} questions →`
                  : 'Enter a valid question count'}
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
