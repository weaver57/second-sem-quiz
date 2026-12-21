export const DISPLAY_OPTION_KEYS = ['A', 'B', 'C', 'D', 'E']

export function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function isCompleteOptionOrder(order, question) {
  if (!Array.isArray(order)) return false
  const sourceKeys = Object.keys(question.options)
  if (order.length !== sourceKeys.length) return false
  const allowed = new Set(sourceKeys)
  const seen = new Set()
  for (const key of order) {
    if (!allowed.has(key) || seen.has(key)) return false
    seen.add(key)
  }
  return true
}

// Fresh attempt: shuffle each question's options and avoid landing on the original order.
export function randomOptionOrder(question) {
  const sourceKeys = Object.keys(question.options)
  if (sourceKeys.length < 2) return sourceKeys
  let order = shuffle(sourceKeys)
  while (order.every((key, i) => key === sourceKeys[i])) {
    order = shuffle(sourceKeys)
  }
  return order
}

// Resume: keep the saved layout so previously chosen answers still point to the same text.
export function resolveOptionOrder(savedOrder, question) {
  if (isCompleteOptionOrder(savedOrder, question)) return [...savedOrder]
  return Object.keys(question.options)
}

// Create a session-only copy of a question with its options re-lettered for display.
// The source question and answer key are never mutated; the correct answer is remapped
// to the displayed letter that now holds the original correct option.
export function prepareQuestion(question, order = randomOptionOrder(question)) {
  const optionOrder = resolveOptionOrder(order, question)
  const options = {}
  let answer = null
  optionOrder.forEach((sourceKey, i) => {
    const displayKey = DISPLAY_OPTION_KEYS[i]
    if (!displayKey) return
    options[displayKey] = question.options[sourceKey]
    if (sourceKey === question.answer) answer = displayKey
  })
  return {
    ...question,
    options,
    answer,
    optionOrder,
    sourceAnswer: question.answer,
  }
}
