import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import type { Deck, Flashcard } from '../domain/models'

const reviewDateTime = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' })

type CardContent = Pick<Flashcard, 'question' | 'answer'>

interface DeckCardsPageProps {
  readonly deck: Deck
  readonly cards: readonly Flashcard[]
  readonly saveCard: (content: CardContent, editingId: Flashcard['id'] | null) => void
  readonly deleteCard: (id: Flashcard['id']) => void
}

export function DeckCardsPage({ deck, cards, saveCard, deleteCard }: DeckCardsPageProps) {
  const [editingId, setEditingId] = useState<Flashcard['id'] | null>(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const questionMissing = submitted && !question.trim()
  const answerMissing = submitted && !answer.trim()

  function resetForm() {
    setEditingId(null)
    setQuestion('')
    setAnswer('')
    setSubmitted(false)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    const content = { question: question.trim(), answer: answer.trim() }
    if (!content.question || !content.answer) return

    saveCard(content, editingId)
    resetForm()
  }

  return (
    <>
      <Link to="/decks">بازگشت به مجموعه‌ها</Link>
      <h1>{deck.name}</h1>
      <form className="entry-form" onSubmit={submit} noValidate>
        <label htmlFor="card-question">سؤال</label>
        <textarea id="card-question" value={question} onChange={event => setQuestion(event.target.value)} required
          aria-invalid={questionMissing} aria-describedby={questionMissing ? 'question-error' : undefined} />
        {questionMissing && <p id="question-error" role="alert">سؤال را وارد کنید.</p>}
        <label htmlFor="card-answer">پاسخ</label>
        <textarea id="card-answer" value={answer} onChange={event => setAnswer(event.target.value)} required
          aria-invalid={answerMissing} aria-describedby={answerMissing ? 'answer-error' : undefined} />
        {answerMissing && <p id="answer-error" role="alert">پاسخ را وارد کنید.</p>}
        <div className="actions">
          <button type="submit">{editingId ? 'ذخیرهٔ کارت' : 'افزودن فلش‌کارت'}</button>
          {editingId && <button type="button" onClick={resetForm}>لغو ویرایش</button>}
        </div>
      </form>
      {cards.length === 0 ? <p>هنوز کارتی در این مجموعه وجود ندارد.</p> : (
        <ul className="entries">
          {cards.map(card => (
            <li key={card.id}>
              <h2>{card.question}</h2>
              <p className="card-text">{card.answer}</p>
              <p>جعبه: {card.box} · مرور بعدی: {reviewDateTime.format(card.dueAt)}</p>
              <div className="actions">
                <button type="button" aria-label={`ویرایش کارت ${card.question}`} onClick={() => {
                  setEditingId(card.id)
                  setQuestion(card.question)
                  setAnswer(card.answer)
                  setSubmitted(false)
                  document.getElementById('card-question')?.focus()
                }}>ویرایش</button>
                <button type="button" aria-label={`حذف کارت ${card.question}`} onClick={() => {
                  deleteCard(card.id)
                  if (editingId === card.id) resetForm()
                }}>حذف</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
