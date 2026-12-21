import { useState, useEffect, useRef } from 'react'
import { QUESTIONS } from '../data/questions.js'
import { useQuiz } from '../hooks/useQuiz.js'
import Timer from './Timer.jsx'
import QuestionCard from './QuestionCard.jsx'
import ReviewPanel from './ReviewPanel.jsx'
import './Quiz.css'

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E']

export default function Quiz({ subject, resume, count, onFinish, onExit, onToggleDark }) {
  const filtered = QUESTIONS[subject] || []
  const quiz = useQuiz(filtered, { subject, resume, count })
  const [showPanel, setShowPanel] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const keepGoingRef = useRef(null)
  const stateRef = useRef(null)

  useEffect(() => {
    if (quiz.finished && quiz.results) {
      onFinish(quiz.results, subject)
    }
  }, [quiz.finished]) // eslint-disable-line react-hooks/exhaustive-deps

  const current = quiz.current
  const chosen = current ? quiz.answers[current.id] ?? null : null
  const isTimedOut = current ? quiz.lockedQuestions.has(current.id) : false

  useEffect(() => {
    stateRef.current = { quiz, showPanel, confirmExit, current, chosen, isTimedOut }
  })

  // Keyboard shortcuts: A–E / 1–5 answer, ←/→ navigate, M mark, Esc close.
  useEffect(() => {
    function onKeyDown(e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return

      const state = stateRef.current
      if (!state) return
      const { quiz: q, showPanel: panelOpen, confirmExit: exitOpen, current: qCurrent, chosen: picked, isTimedOut: timedOut } = state

      if (e.key === 'Escape') {
        if (exitOpen) {
          e.preventDefault()
          setConfirmExit(false)
          return
        }
        if (panelOpen) {
          e.preventDefault()
          setShowPanel(false)
        }
        return
      }

      if (exitOpen || panelOpen || !qCurrent) return

      const key = e.key.toUpperCase()
      const option = OPTION_LETTERS.includes(key)
        ? key
        : /^[1-5]$/.test(key)
          ? OPTION_LETTERS[Number(key) - 1]
          : null

      if (option) {
        if (!qCurrent.options[option] || picked || timedOut) return
        e.preventDefault()
        q.answer(option)
        return
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        q.goPrev()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        q.goNext()
      } else if (key === 'M') {
        e.preventDefault()
        q.toggleMark()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Move focus into the exit dialog so keyboard users can act on it immediately.
  useEffect(() => {
    if (confirmExit) keepGoingRef.current?.focus()
  }, [confirmExit])

  if (quiz.finished) return null

  const answeredCount = Object.keys(quiz.answers).length
  const markedArr = Array.from(quiz.marked)
  const isMarked = Boolean(current && quiz.marked.has(current.id))

  function handleGoTo(i) {
    quiz.goTo(i)
    setShowPanel(false)
  }

  return (
    <div className="quiz">
      {/* Top bar */}
      <header className="quiz-bar">
        <div className="quiz-bar__left">
          <button className="btn btn-ghost btn-sm" onClick={() => setConfirmExit(true)}>
            ← Exit
          </button>
          <span className={`tag tag-${subject.toLowerCase()}`}>{subject}</span>
        </div>

        <div className="quiz-bar__center">
          <span className="quiz-bar__progress">
            {quiz.index + 1} <span className="quiz-bar__sep">/</span> {quiz.total}
          </span>
        </div>

        <div className="quiz-bar__right">
          <button
            className={`btn btn-sm ${isMarked ? 'btn-amber' : 'btn-ghost'}`}
            onClick={quiz.toggleMark}
            title="Mark for review (M)"
            aria-pressed={isMarked}
            aria-label={isMarked ? 'Unmark question for review' : 'Mark question for review'}
          >
            <span key={isMarked ? 'marked' : 'unmarked'} className="quiz-bar__icon" aria-hidden="true">
              {isMarked ? '★' : '☆'}
            </span>
            <span className="quiz-bar__label">{isMarked ? 'Marked' : 'Mark'}</span>
          </button>
          <button
            className="btn btn-ghost btn-sm quiz-bar__map-btn"
            onClick={() => setShowPanel(p => !p)}
            aria-expanded={showPanel}
            aria-label="Question map"
            title="Question map"
          >
            <span className="quiz-bar__label">Map</span>
            {markedArr.length > 0 && <span className="quiz-bar__badge">{markedArr.length}</span>}
          </button>
          <button className="dark-toggle" onClick={onToggleDark} aria-label="Toggle dark mode" />
          <Timer timeLeft={quiz.timeLeft} />
        </div>
      </header>

      {/* Progress bar */}
      <div
        className="quiz-progress"
        role="progressbar"
        aria-label="Exam progress"
        aria-valuemin={1}
        aria-valuemax={quiz.total}
        aria-valuenow={quiz.index + 1}
      >
        <div
          className="quiz-progress__fill"
          style={{ width: `${((quiz.index + 1) / quiz.total) * 100}%` }}
        />
      </div>

      {/* Main content */}
      <main className="quiz-main">
        <div className="quiz-content">
          <div className="quiz-qnum" aria-live="polite">Question {quiz.index + 1} of {quiz.total}</div>
          <QuestionCard
            key={current?.id}
            question={current}
            chosen={chosen}
            onAnswer={quiz.answer}
            isTimedOut={isTimedOut}
          />
        </div>

        {/* Nav */}
        <div className="quiz-nav">
          <button
            className="btn btn-ghost"
            onClick={quiz.goPrev}
            disabled={quiz.index === 0}
          >
            ← Previous
          </button>

          <div className="quiz-nav__stats">
            <span>{answeredCount} answered</span>
            {markedArr.length > 0 && <span>{markedArr.length} marked</span>}
          </div>

          {quiz.index < quiz.total - 1 ? (
            <button className="btn btn-primary" onClick={() => quiz.goNext()}>Next →</button>
          ) : (
            <button className="btn btn-amber" onClick={quiz.finishEarly}>Submit Exam</button>
          )}
        </div>

        <p className="quiz-shortcuts" aria-hidden="true">
          Shortcuts: <kbd>A</kbd>–<kbd>E</kbd> or <kbd>1</kbd>–<kbd>5</kbd> answer ·{' '}
          <kbd>←</kbd>/<kbd>→</kbd> navigate · <kbd>M</kbd> mark · <kbd>Esc</kbd> close
        </p>
      </main>

      {/* Review panel */}
      {showPanel && (
        <ReviewPanel
          questions={quiz.questions}
          answers={quiz.answers}
          marked={quiz.marked}
          lockedQuestions={quiz.lockedQuestions}
          currentIndex={quiz.index}
          onGoTo={handleGoTo}
          onClose={() => setShowPanel(false)}
        />
      )}

      {/* Exit confirm */}
      {confirmExit && (
        <div className="quiz-overlay">
          <div
            className="quiz-dialog card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="exit-dialog-title"
          >
            <h3 id="exit-dialog-title">Exit exam?</h3>
            <p>Your progress is saved automatically, so you can resume this attempt later.</p>
            <div className="quiz-dialog__btns">
              <button
                ref={keepGoingRef}
                className="btn btn-ghost"
                onClick={() => setConfirmExit(false)}
              >
                Keep going
              </button>
              <button className="btn btn-danger" onClick={onExit}>
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
