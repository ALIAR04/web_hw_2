import { useState } from 'react'
import type { FormEvent } from 'react'
import { gradeQuizAnswer } from '../domain/quiz'
import type { QuizCard, QuizResponse } from '../domain/quiz'

interface WrittenQuizProps {
  readonly deckName: string
  readonly cards: readonly QuizCard[]
  readonly onExit: () => void
}

export function WrittenQuiz({ deckName, cards, onExit }: WrittenQuizProps) {
  const [responses, setResponses] = useState<readonly QuizResponse[]>([])
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const card = cards[index]
  const response = responses[index]

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!card) return
    setResponses(current => current.length === index ? [...current, gradeQuizAnswer(card, answer)] : current)
  }

  if (!card) {
    const wrong = responses.filter(item => !item.correct)
    return (
      <>
        <h1>نتیجهٔ آزمون نوشتاری</h1>
        <p>درست: {responses.length - wrong.length} · غلط: {wrong.length}</p>
        {wrong.length > 0 && (
          <ul className="entries">
            {wrong.map(item => (
              <li key={item.card.id}>
                <h2 className="card-text">{item.card.question}</h2>
                <p className="card-text">پاسخ شما: {item.entered || '—'}</p>
                <p className="card-text">پاسخ درست: {item.card.answer}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="actions"><button onClick={onExit}>بازگشت به انتخاب مجموعه</button></div>
      </>
    )
  }

  return (
    <>
      <h1>آزمون نوشتاری</h1>
      <p>{deckName} · سؤال {index + 1} از {cards.length}</p>
      <section className="study-card">
        <h2 className="card-text">{card.question}</h2>
        {response ? (
          <>
            <p role="status">{response.correct ? 'پاسخ درست بود.' : 'پاسخ نادرست بود.'}</p>
            <p className="card-text">پاسخ درست: {response.card.answer}</p>
            <div className="actions">
              <button onClick={() => { setAnswer(''); setIndex(index + 1) }}>
                {index + 1 === cards.length ? 'نمایش نتیجهٔ آزمون' : 'سؤال بعدی'}
              </button>
            </div>
          </>
        ) : (
          <form className="quiz-form" onSubmit={submit}>
            <label htmlFor="quiz-answer">پاسخ شما</label>
            <textarea id="quiz-answer" value={answer} onChange={event => setAnswer(event.target.value)} />
            <div className="actions"><button type="submit">بررسی پاسخ</button></div>
          </form>
        )}
      </section>
      <div className="actions study-actions"><button onClick={onExit}>خروج از آزمون</button></div>
    </>
  )
}
