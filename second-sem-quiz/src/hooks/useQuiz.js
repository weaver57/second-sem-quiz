import { useState, useEffect, useCallback, useRef } from 'react'

const QUESTION_TIME = 60
const TIMEOUT_EXIT_LIMIT = 5

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function useQuiz(questions) {
  // Shuffle once per quiz attempt (Quiz remounts on retry)
  const [shuffled] = useState(() => shuffle(questions))
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})       // { questionId: 'A'|'B'|'C'|'D'|'E' }
  const [marked, setMarked] = useState(new Set())  // Set of question ids
  const [lockedQuestions, setLockedQuestions] = useState(new Set()) // timed-out question ids
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME)
  const [finished, setFinished] = useState(false)
  const [timeTaken, setTimeTaken] = useState(0)

  const timerRef = useRef(null)
  const timedOutRef = useRef(false)
  const consecutiveTimeoutsRef = useRef(0)
  const startTimeRef = useRef(null)

  useEffect(() => {
    startTimeRef.current = Date.now()
    return () => clearInterval(timerRef.current)
  }, [])

  const current = shuffled[index]
  const currentId = current?.id
  const currentAnswered = currentId ? Boolean(answers[currentId]) : false
  const currentTimedOut = currentId ? lockedQuestions.has(currentId) : false
  const currentLocked = currentAnswered || currentTimedOut

  const finish = useCallback(() => {
    clearInterval(timerRef.current)
    const startedAt = startTimeRef.current ?? Date.now()
    setTimeTaken(Math.round((Date.now() - startedAt) / 1000))
    setFinished(true)
  }, [])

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

  // Countdown: paused as soon as the current question is answered or times out
  useEffect(() => {
    if (finished || shuffled.length === 0 || currentLocked) return
    const id = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(id)
          timedOutRef.current = true
          return 0
        }
        return t - 1
      })
    }, 1000)
    timerRef.current = id
    return () => clearInterval(id)
  }, [finished, shuffled.length, index, currentLocked])

  // Handle a question timing out: lock it, skip it, or end the exam after 5 in a row
  useEffect(() => {
    if (timeLeft !== 0 || !timedOutRef.current || !current) return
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
  }, [timeLeft, current, finish, goNext])

  const answer = useCallback((option) => {
    if (!current) return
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
