import { useState } from 'react'
import type { FormEvent } from 'react'
import { parseCloze } from '../domain/cloze'
import { Link } from 'react-router'
import type { Deck, Flashcard } from '../domain/models'

const reviewDateTime = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' })

type CardContent = Pick<Flashcard, 'question' | 'answer'>

interface DeckCardsPageProps {
  readonly deck: Deck
  readonly cards: readonly Flashcard[]
  readonly saveCard: (content: CardContent, editingId: Flashcard['id'] | null) => void
  readonly deleteCard: (id: Flashcard['id']) => void
  readonly saveCloze: (source: string, groupId: string | null) => void
  readonly deleteCloze: (groupId: string) => void
}

export function DeckCardsPage({ deck, cards, saveCard, deleteCard, saveCloze, deleteCloze }: DeckCardsPageProps) {
  const [editingId, setEditingId] = useState<Flashcard['id'] | null>(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [clozeSource, setClozeSource] = useState('')
  const [editingGroup, setEditingGroup] = useState<string | null>(null)
  const [clozeError, setClozeError] = useState(false)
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

  function resetClozeForm() {
    setClozeSource('')
    setEditingGroup(null)
    setClozeError(false)
  }

  function submitCloze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const source = clozeSource.trim()
    if (!parseCloze(source)) {
      setClozeError(true)
      return
    }
    saveCloze(source, editingGroup)
    resetClozeForm()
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
      <form className="entry-form settings-section" onSubmit={submitCloze} noValidate>
        <h2>کارت جای خالی</h2>
        <label htmlFor="cloze-source">متن دارای جای خالی</label>
        <textarea id="cloze-source" value={clozeSource} onChange={event => {
          setClozeSource(event.target.value)
          setClozeError(false)
        }} required aria-invalid={clozeError}
          aria-describedby={clozeError ? 'cloze-hint cloze-error' : 'cloze-hint'} />
        <p id="cloze-hint">واژه‌ها را داخل دو کروشه بگذارید. نمونه: پایتخت ایران [[تهران]] است.</p>
        {clozeError && <p id="cloze-error" role="alert">حداقل یک جای خالی کامل و غیرخالی مانند [[واژه]] وارد کنید.</p>}
        <div className="actions">
          <button type="submit">{editingGroup ? 'ذخیرهٔ متن جای خالی' : 'ساخت کارت‌های جای خالی'}</button>
          {editingGroup && <button type="button" onClick={resetClozeForm}>لغو ویرایش متن</button>}
        </div>
      </form>
      {cards.length === 0 ? <p>هنوز کارتی در این مجموعه وجود ندارد.</p> : (
        <ul className="entries">
          {cards.map(({ cloze, ...card }) => (
            <li key={card.id}>
              <h2>{card.question}</h2>
              <p className="card-text">{card.answer}</p>
              <p>جعبه: {card.box} · مرور بعدی: {reviewDateTime.format(card.dueAt)}</p>
              {cloze ? cloze.index === 0 && (
                <div className="actions">
                  <button type="button" onClick={() => {
                    setEditingGroup(cloze.groupId)
                    setClozeSource(cloze.source)
                    setClozeError(false)
                    document.getElementById('cloze-source')?.focus()
                  }}>ویرایش متن جای خالی</button>
                  <button type="button" onClick={() => {
                    if (!window.confirm('همهٔ کارت‌های این متن حذف شوند؟')) return
                    deleteCloze(cloze.groupId)
                    if (editingGroup === cloze.groupId) resetClozeForm()
                  }}>حذف کارت‌های این متن</button>
                </div>
              ) : <div className="actions">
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
              </div>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
