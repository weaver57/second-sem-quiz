import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase.js'
import './Results.css'


const COLORS = {
  correct:   'oklch(0.58 0.14 150)',
  incorrect: 'oklch(0.56 0.19 27)',
  skipped:   'oklch(0.64 0.01 70)',
}

const DONUT_RADIUS = 60
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS

function ScoreDonut({ data }) {
  const total = data.reduce((sum, d) => sum + d.value, 0)
  const visible = data.filter(d => d.value > 0)
  const gap = visible.length > 1 ? 4 : 0
  const segments = visible.reduce((acc, d) => {
    const previous = acc[acc.length - 1]
    const offset = previous ? previous.offset + previous.rawLength : 0
    const rawLength = (d.value / total) * DONUT_CIRCUMFERENCE
    return [...acc, { d, offset, rawLength }]
  }, [])
  const label = data.map(d => `${d.name}: ${d.value}`).join(', ')

  return (
    <svg
      className="results-chart-svg"
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Score distribution — ${label}`}
    >
      <circle
        cx="100"
        cy="100"
        r={DONUT_RADIUS}
        fill="none"
        strokeWidth="26"
        style={{ stroke: 'var(--canvas-2)' }}
      />
      <g transform="rotate(-90 100 100)">
        {segments.map(({ d, offset, rawLength }) => {
          const dashLength = Math.max(0.01, rawLength - gap)
          return (
            <circle
              key={d.name}
              cx="100"
              cy="100"
              r={DONUT_RADIUS}
              fill="none"
              stroke={d.fill}
              strokeWidth="26"
              strokeDasharray={`${dashLength} ${DONUT_CIRCUMFERENCE - dashLength}`}
              strokeDashoffset={-offset}
            >
              <title>{d.name}: {d.value}</title>
            </circle>
          )
        })}
      </g>
      <text x="100" y="98" textAnchor="middle" className="results-donut__total">{total}</text>
      <text x="100" y="116" textAnchor="middle" className="results-donut__label">QUESTIONS</text>
    </svg>
  )
}

function ScoreBars({ data }) {
  const highest = Math.max(...data.map(d => d.count), 0)
  const step = Math.max(1, Math.ceil(Math.max(highest, 1) / 4))
  const top = step * 4
  const ticks = Array.from({ length: 5 }, (_, i) => i * step)
  const width = 340
  const height = 200
  const pad = { left: 32, right: 10, top: 12, bottom: 28 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom
  const slot = plotW / data.length
  const barWidth = Math.min(46, slot * 0.5)
  const y = value => pad.top + plotH * (1 - value / top)
  const label = data.map(d => `${d.label}: ${d.count}`).join(', ')

  return (
    <svg
      className="results-chart-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`At a glance — ${label}`}
    >
      {ticks.map(tick => (
        <g key={tick}>
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={y(tick)}
            y2={y(tick)}
            strokeDasharray={tick === 0 ? undefined : '3 3'}
            style={{ stroke: 'var(--border)' }}
          />
          <text
            x={pad.left - 8}
            y={y(tick)}
            textAnchor="end"
            dominantBaseline="middle"
            className="results-axis-text"
          >
            {tick}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = pad.left + slot * i + slot / 2
        const barHeight = plotH * (d.count / top)
        return (
          <g key={d.label}>
            <rect
              x={cx - barWidth / 2}
              y={y(d.count)}
              width={barWidth}
              height={barHeight}
              rx="4"
              fill={d.fill}
            >
              <title>{d.label}: {d.count}</title>
            </rect>
            <text
              x={cx}
              y={height - 8}
              textAnchor="middle"
              className="results-axis-text"
            >
              {d.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function fmtTime(s) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}m ${sec.toString().padStart(2, '0')}s`
}

export default function Results({ results, subject, userName, onProfile, onRetry, onHome, onToggleDark }) {
  const { correct, incorrect, skipped, total, percentage, timeTaken, breakdown } = results
  const [saveStatus, setSaveStatus] = useState('saving') // saving | saved | error
  const [tab, setTab] = useState('overview') // overview | breakdown
  const [shareStatus, setShareStatus] = useState('') // '' | 'copied' | 'error'

  const savedRef = useRef(false)

  useEffect(() => {
    if (savedRef.current) return
    savedRef.current = true

    async function save() {
      try {
        const { error } = await supabase.from('scores').insert({
          user_name: userName,
          subject,
          score: correct,
          total,
          percentage,
          time_taken: timeTaken,
          answers: Object.fromEntries(
            breakdown.map(q => [q.id, { chosen: q.chosen, correct: q.answer, status: q.status }])
          ),
        })
        if (error) throw error
        setSaveStatus('saved')
      } catch (e) {
        console.error('Error saving score:', e)
        setSaveStatus('error')
      }
    }
    save()
  }, [breakdown, correct, percentage, subject, timeTaken, total, userName])

  const pieData = [
    { name: 'Correct',   value: correct,   fill: COLORS.correct },
    { name: 'Incorrect', value: incorrect, fill: COLORS.incorrect },
    { name: 'Skipped',   value: skipped,   fill: COLORS.skipped },
  ]

  // Group incorrect by question for bar chart (top 5 most relevant insight)
  // Actually show: score distribution among question positions
  // Better: show breakdown of each status as bar
  const barData = [
    { label: 'Correct',   count: correct,   fill: COLORS.correct },
    { label: 'Incorrect', count: incorrect, fill: COLORS.incorrect },
    { label: 'Skipped',   count: skipped,   fill: COLORS.skipped },
  ]

  const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B'
               : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F'

  function buildShareText() {
    return `${userName} scored ${correct}/${total} (${percentage}%, grade ${grade}) on the ${subject} practice exam in ${fmtTime(timeTaken)}.`
  }

  function downloadCsv() {
    const escape = value => {
      const text = String(value ?? '')
      return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
    }
    const rows = [
      ['Question #', 'Question', 'Status', 'Your answer', 'Your answer text', 'Correct answer', 'Correct answer text'],
      ...breakdown.map((q, i) => [
        i + 1,
        q.question,
        q.status,
        q.chosen || '',
        q.chosen ? q.options[q.chosen] : '',
        q.answer,
        q.options[q.answer],
      ]),
    ]
    // The BOM keeps Excel happy with non-ASCII characters.
    const csv = '\uFEFF' + rows.map(row => row.map(escape).join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${subject.toLowerCase()}-results-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  async function shareResults() {
    const text = buildShareText()
    try {
      if (navigator.share) {
        await navigator.share({ title: `${subject} results`, text })
        return
      }
      if (!navigator.clipboard) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(text)
      setShareStatus('copied')
      setTimeout(() => setShareStatus(''), 2500)
    } catch (e) {
      if (e?.name === 'AbortError') return
      console.error('Could not share results:', e)
      setShareStatus('error')
      setTimeout(() => setShareStatus(''), 2500)
    }
  }

  return (
    <div className="results">
      <header className="results-header">
        <span className={`tag tag-${subject.toLowerCase()}`}>{subject}</span>
        <button
          className="results-header__user"
          onClick={onProfile}
          title="Account settings"
          aria-label={`Account settings for ${userName}`}
        >
          {userName}
        </button>
        <button className="dark-toggle" onClick={onToggleDark} aria-label="Toggle dark mode" />
      </header>

      <main className="results-main">
        {/* Score hero */}
        <div className="results-hero card">
          <div className="results-hero__grade">{grade}</div>
          <div className="results-hero__pct">{percentage}%</div>
          <div className="results-hero__score">{correct} / {total} correct</div>
          <div className="results-hero__time">
            <span>⏱ {fmtTime(timeTaken)}</span>
            {saveStatus === 'saved' && <span className="results-hero__saved">✓ Saved to leaderboard</span>}
            {saveStatus === 'error' && <span className="results-hero__save-error">Could not save score</span>}
          </div>
        </div>

        {/* Tabs */}
        <div className="results-tabs" role="tablist" aria-label="Results views">
          <button
            role="tab"
            aria-selected={tab === 'overview'}
            className={`results-tab ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            Overview
          </button>
          <button
            role="tab"
            aria-selected={tab === 'breakdown'}
            className={`results-tab ${tab === 'breakdown' ? 'active' : ''}`}
            onClick={() => setTab('breakdown')}
          >
            Question Breakdown
          </button>
        </div>

        {tab === 'overview' && (
          <div className="results-charts">
            {/* Pie */}
            <div className="card results-chart-card">
              <h3 className="results-chart-title">Score distribution</h3>
              <ScoreDonut data={pieData} />
              <div className="results-legend">
                {pieData.map(d => (
                  <span key={d.name} className="results-legend__item">
                    <span className="results-legend__dot" style={{ background: d.fill }} />
                    {d.name}: {d.value}
                  </span>
                ))}
              </div>
            </div>

            {/* Bar */}
            <div className="card results-chart-card">
              <h3 className="results-chart-title">At a glance</h3>
              <ScoreBars data={barData} />
            </div>

            {/* Stats row */}
            <div className="results-stats">
              <div className="results-stat">
                <span className="results-stat__val">{correct}</span>
                <span className="results-stat__label">Correct</span>
              </div>
              <div className="results-stat">
                <span className="results-stat__val">{incorrect}</span>
                <span className="results-stat__label">Incorrect</span>
              </div>
              <div className="results-stat">
                <span className="results-stat__val">{skipped}</span>
                <span className="results-stat__label">Skipped</span>
              </div>
              <div className="results-stat">
                <span className="results-stat__val">{fmtTime(timeTaken)}</span>
                <span className="results-stat__label">Time taken</span>
              </div>
              <div className="results-stat">
                <span className="results-stat__val">
                  {timeTaken > 0 ? Math.round(timeTaken / total) : 0}s
                </span>
                <span className="results-stat__label">Avg / question</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'breakdown' && (
          <div className="results-breakdown">
            {breakdown.map((q, i) => (
              <div
                key={q.id}
                className={`rb-item rb-item--${q.status}`}
              >
                <div className="rb-item__header">
                  <span className="rb-item__num">Q{i + 1}</span>
                  <span className={`rb-item__badge rb-badge--${q.status}`}>
                    {q.status}
                  </span>
                </div>
                <p className="rb-item__q">{q.question}</p>
                <div className="rb-item__answers">
                  {q.chosen && (
                    <span className="rb-item__ans rb-item__ans--chosen">
                      Your answer: {q.chosen} — {q.options[q.chosen]}
                    </span>
                  )}
                  {q.status !== 'correct' && (
                    <span className="rb-item__ans rb-item__ans--correct">
                      Correct: {q.answer} — {q.options[q.answer]}
                    </span>
                  )}
                  {!q.chosen && (
                    <span className="rb-item__ans rb-item__ans--skip">Not answered</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="results-actions">
          <button className="btn btn-ghost" onClick={downloadCsv}>Export CSV ↓</button>
          <button className="btn btn-ghost" onClick={shareResults}>Share results</button>
          <button className="btn btn-ghost" onClick={onHome}>← Home</button>
          <button className="btn btn-primary" onClick={onRetry}>Try again →</button>
        </div>
        {shareStatus && (
          <p
            className={`results-share-status results-share-status--${shareStatus}`}
            role="status"
          >
            {shareStatus === 'copied'
              ? 'Summary copied to clipboard.'
              : 'Could not share results. Please try again.'}
          </p>
        )}
      </main>
    </div>
  )
}
