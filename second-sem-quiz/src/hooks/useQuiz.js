import { useState, useEffect, useCallback, useRef } from 'react'
import { loadProgress, saveProgress, clearProgress } from '../lib/quizProgress.js'
import { prepareQuestion, randomOptionOrder, resolveOptionOrder, shuffle } from '../lib/optionOrder.js'

const QUESTION_TIME = 60
const TIMEOUT_EXIT_LIMIT = 5
const OPTION_KEYS = new Set(['A', 'B', 'C', 'D', 'E'])

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function buildInitialState(questions, subject, resume, count) {
  const byId = new Map(questions.map(q => [q.id, q]))
  const saved = resume && subject ? loadProgress(subject) : null

  if (saved) {
    const rawQuestions = saved.questionIds.map(id => byId.get(id))
    if (rawQuestions.every(Boolean)) {
      const savedOrders = saved.optionOrders && typeof saved.optionOrders === 'object'
        ? saved.optionOrders
        : {}
      // Rebuild each question in the exact option layout it had when progress was saved.
      const ordered = rawQuestions.map(q =>
        prepareQuestion(q, resolveOptionOrder(savedOrders[q.id], q))
      )
      const sessionById = new Map(ordered.map(q => [q.id, q]))
      const answers = {}
      for (const [id, choice] of Object.entries(saved.answers || {})) {
        const q = sessionById.get(id)
        if (q && OPTION_KEYS.has(choice) && q.options[choice]) answers[id] = choice
      }
      const marked = new Set((saved.marked || []).filter(id => byId.has(id)))
      const locked = new Set((saved.locked || []).filter(id => byId.has(id)))
      const index = clamp(Number(saved.index) || 0, 0, ordered.length - 1)
      const rawTime = Number(saved.timeLeft)
      const timeLeft = Number.isFinite(rawTime) ? clamp(rawTime, 0, QUESTION_TIME) : QUESTION_TIME
      const current = ordered[index]
      return {
        shuffled: ordered,
        index,
        answers,
        marked,
        locked,
        timeLeft,
        elapsed: Math.max(0, Number(saved.elapsed) || 0),
        timedOut: timeLeft === 0 && !answers[current.id] && !locked.has(current.id),
      }
    }
  }

  // Always shuffle a fresh attempt (questions and each question's options).
  // A resumed attempt keeps its saved question and option order.
  const pool = shuffle(questions)
  const limit = Number(count)
  const selected = Number.isFinite(limit) && limit > 0
    ? pool.slice(0, Math.min(limit, pool.length))
    : pool
  const sessionQuestions = selected.map(q => prepareQuestion(q, randomOptionOrder(q)))

  return {
    shuffled: sessionQuestions,
    index: 0,
    answers: {},
    marked: new Set(),
    locked: new Set(),
    timeLeft: QUESTION_TIME,
    elapsed: 0,
    timedOut: false,
  }
}

export function useQuiz(questions, { subject, resume = false, count = null } = {}) {
  const [initial] = useState(() => buildInitialState(questions, subject, resume, count))
  const [shuffled] = useState(initial.shuffled)
  const [index, setIndex] = useState(initial.index)
  const [answers, setAnswers] = useState(initial.answers)
  const [marked, setMarked] = useState(initial.marked)
  const [lockedQuestions, setLockedQuestions] = useState(initial.locked)
  const [timeLeft, setTimeLeft] = useState(initial.timeLeft)
  const [finished, setFinished] = useState(false)
  const [timeTaken, setTimeTaken] = useState(0)

  const timerRef = useRef(null)
  const deadlineRef = useRef(null)
  const timedOutRef = useRef(initial.timedOut)
  const consecutiveTimeoutsRef = useRef(0)
  const startTimeRef = useRef(null)
  const elapsedBeforeRef = useRef(initial.elapsed)

  const current = shuffled[index]
  const currentId = current?.id
  const currentAnswered = currentId ? Boolean(answers[currentId]) : false
  const currentTimedOut = currentId ? lockedQuestions.has(currentId) : false
  const currentLocked = currentAnswered || currentTimedOut

  const elapsedNow = useCallback(() => {
    const sessionStart = startTimeRef.current ?? Date.now()
    return Math.max(0, Math.round(elapsedBeforeRef.current + (Date.now() - sessionStart) / 1000))
  }, [])

  const finish = useCallback(() => {
    clearInterval(timerRef.current)
    setTimeTaken(elapsedNow())
    setFinished(true)
  }, [elapsedNow])

  const goNext = useCallback((fromTimer = false) => {
    if (!fromTimer) consecutiveTimeoutsRef.current = 0
    if (index >= shuffled.length - 1) {
      finish()
      return
    }
    timedOutRef.current = false
    setIndex(index + 1)
    setTimeLeft(QUESTION_TIME)
  }, [index, shuffled.length, finish])

  const goPrev = useCallback(() => {
    if (index <= 0) return
    consecutiveTimeoutsRef.current = 0
    timedOutRef.current = false
    setIndex(index - 1)
    setTimeLeft(QUESTION_TIME)
  }, [index])

  const goTo = useCallback((i) => {
    if (i < 0 || i >= shuffled.length || i === index) return
    consecutiveTimeoutsRef.current = 0
    timedOutRef.current = false
    setIndex(i)
    setTimeLeft(QUESTION_TIME)
  }, [index, shuffled.length])

  // Record the session start time once; also clean up the interval on unmount.
  useEffect(() => {
    startTimeRef.current = Date.now()
    return () => clearInterval(timerRef.current)
  }, [])

  // Persist progress so a reload/exit can be resumed later.
  useEffect(() => {
    if (!subject) return
    if (finished) {
      clearProgress(subject)
      return
    }
    if (!startTimeRef.current) return
    saveProgress(subject, {
      questionIds: shuffled.map(q => q.id),
      optionOrders: Object.fromEntries(shuffled.map(q => [q.id, q.optionOrder])),
      index,
      answers,
      marked: [...marked],
      locked: [...lockedQuestions],
      timeLeft,
      elapsed: elapsedNow(),
    })
  }, [subject, shuffled, index, answers, marked, lockedQuestions, timeLeft, finished, elapsedNow])

  // Countdown based on an absolute deadline, so throttled background tabs cannot drift.
  // `timeLeft` is intentionally read only as the starting value for this question.
  useEffect(() => {
    if (finished || shuffled.length === 0 || currentLocked) return

    deadlineRef.current = Date.now() + Math.max(0, timeLeft) * 1000

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
      setTimeLeft(remaining)
      if (remaining <= 0) {
        clearInterval(timerRef.current)
        timedOutRef.current = true
      }
    }

    timerRef.current = setInterval(tick, 250)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      clearInterval(timerRef.current)
      document.removeEventListener('visibilitychange', onVisibility)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, shuffled.length, index, currentLocked])

  // Handle a question timing out: lock it, skip it, or end the exam after 5 in a row.
  useEffect(() => {
    if (finished || timeLeft !== 0 || !timedOutRef.current || !current) return
    timedOutRef.current = false

    setLockedQuestions(prev => {
      if (prev.has(current.id)) return prev
      const next = new Set(prev)
      next.add(current.id)
      return next
    })

    consecutiveTimeoutsRef.current += 1
    if (consecutiveTimeoutsRef.current >= TIMEOUT_EXIT_LIMIT) {
      finish()
      return
    }
    goNext(true)
  }, [finished, timeLeft, current, finish, goNext])

  const answer = useCallback((option) => {
    if (!current) return
    if (timedOutRef.current) return // clock hit zero before the timeout lock rendered
    if (lockedQuestions.has(current.id)) return
    if (answers[current.id]) return // an answered question is final
    consecutiveTimeoutsRef.current = 0
    setAnswers(prev => ({ ...prev, [current.id]: option }))
  }, [current, lockedQuestions, answers])

  const toggleMark = useCallback(() => {
    if (!current) return
    setMarked(prev => {
      const next = new Set(prev)
      if (next.has(current.id)) next.delete(current.id)
      else next.add(current.id)
      return next
    })
  }, [current])

  const finishEarly = useCallback(() => {
    finish()
  }, [finish])

  const results = finished ? computeResults(shuffled, answers, timeTaken) : null

  return {
    questions: shuffled,
    current,
    index,
    total: shuffled.length,
    answers,
    marked,
    timeLeft,
    finished,
    results,
    answer,
    toggleMark,
    goNext,
    goPrev,
    goTo,
    finishEarly,
    lockedQuestions,
  }
}

function computeResults(questions, answers, timeTaken) {
  let correct = 0
  let incorrect = 0
  let skipped = 0
  const breakdown = questions.map(q => {
    const chosen = answers[q.id]
    if (!chosen) { skipped++; return { ...q, chosen: null, status: 'skipped' } }
    if (chosen === q.answer) { correct++; return { ...q, chosen, status: 'correct' } }
    incorrect++
    return { ...q, chosen, status: 'incorrect' }
  })
  const score = correct
  const total = questions.length
  const percentage = Math.round((correct / total) * 100)
  return { correct, incorrect, skipped, score, total, percentage, timeTaken, breakdown }
}
