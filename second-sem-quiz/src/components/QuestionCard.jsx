import './QuestionCard.css'

const OPTS = ['A', 'B', 'C', 'D', 'E']

export default function QuestionCard({ question, chosen, onAnswer, isTimedOut = false }) {
  if (!question) return null

  const correct = question.answer
  const revealed = chosen != null || isTimedOut
  const isCorrect = chosen === correct

  return (
    <div className="qcard">
      <p className="qcard__text" id={`qcard-question-${question.id}`}>{question.question}</p>
      <div className="qcard__options" role="group" aria-labelledby={`qcard-question-${question.id}`}>
        {OPTS.map(opt => {
          const val = question.options[opt]
          if (!val) return null
          const selected = chosen === opt
          const showCorrect = revealed && opt === correct
          const showWrong = revealed && selected && !isCorrect
          const cls = [
            'qcard__opt',
            showCorrect ? 'qcard__opt--correct' : '',
            showWrong ? 'qcard__opt--wrong' : '',
            revealed ? 'qcard__opt--locked' : '',
          ].filter(Boolean).join(' ')

          return (
            <button
              key={opt}
              className={cls}
              onClick={() => !revealed && onAnswer(opt)}
              disabled={revealed}
              aria-pressed={selected}
            >
              <span className="qcard__opt-key">{opt}</span>
              <span className="qcard__opt-val">{val}</span>
              {showCorrect && <span className="qcard__opt-mark" aria-hidden="true">✓</span>}
              {showWrong && <span className="qcard__opt-mark" aria-hidden="true">✗</span>}
            </button>
          )
        })}
      </div>

      {revealed && (
        <div
          className={`qcard__feedback ${isCorrect ? 'qcard__feedback--correct' : 'qcard__feedback--wrong'}`}
          role="status"
          aria-live="polite"
        >
          {chosen == null ? (
            <>
              <strong>Time&apos;s up.</strong> Correct answer: <strong>{correct}</strong> — {question.options[correct]}
            </>
          ) : isCorrect ? (
            <>
              <strong>Correct!</strong> Well done.
            </>
          ) : (
            <>
              <strong>Incorrect.</strong> Correct answer: <strong>{correct}</strong> — {question.options[correct]}
            </>
          )}
        </div>
      )}
    </div>
  )
}
