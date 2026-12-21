const KEY_PREFIX = 'cbt_prep_progress_v1_'

function key(subject) {
  return `${KEY_PREFIX}${subject}`
}

export function loadProgress(subject) {
  try {
    const raw = localStorage.getItem(key(subject))
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || !Array.isArray(data.questionIds) || data.questionIds.length === 0) return null
    return data
  } catch {
    return null
  }
}

export function saveProgress(subject, progress) {
  try {
    localStorage.setItem(key(subject), JSON.stringify({ ...progress, savedAt: Date.now() }))
  } catch {
    // Storage can be unavailable (private mode/quota); progress is best-effort.
  }
}

export function clearProgress(subject) {
  try {
    localStorage.removeItem(key(subject))
  } catch {
    // Ignore unavailable storage.
  }
}

export function hasProgress(subject) {
  return loadProgress(subject) !== null
}
