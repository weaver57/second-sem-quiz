import { useRef, useState } from 'react'
import './SubjectSelect.css'
import { SUBJECTS as SUBJECT_NAMES, SUBJECT_COUNTS } from '../data/subjects.js'
import { loadProgress } from '../lib/quizProgress.js'

const COUNT_STORAGE_KEY = 'quiz_question_count'
const PRESET_COUNTS = [10, 25, 50, 100]

const SUBJECT_META = {
  Philosophy: {
    desc: 'Key thinkers, schools, and ideas from antiquity to the modern era.',
    color: 'purple',
  },
  Ethics: {
    desc: 'Moral theories, values, and the foundations of ethical reasoning.',
    color: 'blue',
  },
  Economics: {
    desc: 'Micro and macroeconomics, markets, money, and economic policy.',
    color: 'green',
  },
}

const SUBJECTS = SUBJECT_NAMES.map(id => ({
  id,
  label: id,
  desc: SUBJECT_META[id]?.desc || '',
  color: SUBJECT_META[id]?.color || 'purple',
  count: SUBJECT_COUNTS[id] || 0,
}))

const MAX_COUNT = Math.max(...SUBJECTS.map(s => s.count), 0)

function loadCountChoice(max) {
  const saved = localStorage.getItem(COUNT_STORAGE_KEY)
  if (saved === 'all') return { selected: 'all', custom: '' }
  const n = Number(saved)
  if (Number.isInteger(n) && n >= 1 && n <= max) {
    if (PRESET_COUNTS.includes(n)) return { selected: n, custom: '' }
    return { selected: n, custom: String(n) }
  }
  return { selected: 'all', custom: '' }
}

export default function SubjectSelect({ userName, isSignedIn, onProfile, onStart, onLeaderboard, onToggleDark }) {
  const [choice, setChoice] = useState(() => loadCountChoice(MAX_COUNT))
  const [error, setError] = useState('')
  const customRef = useRef(null)
  const [savedAttempts] = useState(() =>
    Object.fromEntries(
      SUBJECTS.map(s => {
        const progress = loadProgress(s.id)
        return [s.id, progress ? progress.questionIds.length : 0]
      }),
    ),
  )

  const customFilled = choice.custom !== ''
  const customNumber = Number(choice.custom)
  const customValid = !customFilled || (Number.isInteger(customNumber) && customNumber >= 1 && customNumber <= MAX_COUNT)
  const chosenCount = customFilled
    ? (customValid ? customNumber : null)
    : (choice.selected === 'all' ? MAX_COUNT : choice.selected)
  const countFor = subjectCount => (chosenCount ? Math.min(chosenCount, subjectCount) : null)
  const resumable = SUBJECTS.filter(s => savedAttempts[s.id] > 0)

  function pickCount(value) {
    setChoice({ selected: value, custom: '' })
    localStorage.setItem(COUNT_STORAGE_KEY, String(value))
    setError('')
  }

  function handleCustomChange(e) {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 3)
    const n = Number(raw)
    const valid = raw !== '' && Number.isInteger(n) && n >= 1 && n <= MAX_COUNT
    setChoice(prev => ({ selected: valid ? n : prev.selected, custom: raw }))
    if (valid) localStorage.setItem(COUNT_STORAGE_KEY, String(n))
    setError('')
  }

  function startFresh(subject) {
    const count = countFor(subject.count)
    if (!count) {
      setError(`Enter a number between 1 and ${MAX_COUNT}.`)
      customRef.current?.focus()
      return
    }
    onStart(subject.id, false, count)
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
                disabled={n > MAX_COUNT}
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
              All questions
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
              placeholder={`1–${MAX_COUNT}`}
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
          {SUBJECTS.map(s => {
            const count = countFor(s.count)
            return (
              <button
                key={s.id}
                className={`ss-card ss-card--${s.color}`}
                onClick={() => startFresh(s)}
              >
                <span className={`tag tag-${s.id.toLowerCase()}`}>{s.count} questions in bank</span>
                <h2 className="ss-card__title">{s.label}</h2>
                <p className="ss-card__desc">{s.desc}</p>
                <span className="ss-card__cta">
                  {count
                    ? `Start exam · ${count} questions →`
                    : 'Enter a valid question count'}
                </span>
              </button>
            )
          })}
        </div>

        {resumable.length > 0 && (
          <div className="ss-resume">
            {resumable.map(s => (
              <button
                key={s.id}
                className="btn btn-primary ss-resume-btn"
                onClick={() => onStart(s.id, true, savedAttempts[s.id])}
              >
                Resume {s.label} · {savedAttempts[s.id]} questions →
              </button>
            ))}
          </div>
        )}

        <button className="btn btn-ghost ss-leaderboard-btn" onClick={onLeaderboard}>
          View leaderboard ↗
        </button>
      </main>
    </div>
  )
}
