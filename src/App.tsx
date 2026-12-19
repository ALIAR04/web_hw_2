import { useCallback, useEffect, useState } from 'react'
import { removeDeck } from './domain/decks'
import { createFlashcard } from './domain/models'
import { loadAppData, saveAppData } from './domain/storage'
import { answerStudyCard, cardTimeLimit, finishStudy, startStudy } from './domain/study'
import type { StudyState } from './domain/study'
import type { AppData, Deck, Flashcard, ReviewOutcome, Settings, StudyMode } from './domain/models'
import { DeckCardsPage } from './pages/DeckCardsPage'
import { DecksPage } from './pages/DecksPage'
import { StudyPage } from './pages/StudyPage'
import { Link, Navigate, NavLink, Route, Routes, useParams } from 'react-router'

const navigation = [
  { path: '/decks', label: 'مجموعه‌ها' },
  { path: '/study', label: 'جلسهٔ مطالعه' },
  { path: '/cards', label: 'همهٔ کارت‌ها' },
  { path: '/settings', label: 'تنظیمات' },
]

interface DeckCardsRouteProps {
  readonly data: AppData
  readonly saveCard: (deckId: Deck['id'], content: Pick<Flashcard, 'question' | 'answer'>, id: Flashcard['id'] | null) => void
  readonly deleteCard: (id: Flashcard['id']) => void
}

function DeckCardsRoute({ data, saveCard, deleteCard }: DeckCardsRouteProps) {
  const { deckId } = useParams()
  const deck = data.decks.find(item => item.id === deckId)
  if (!deck) {
    return <><h1>مجموعه پیدا نشد</h1><Link to="/decks">بازگشت به مجموعه‌ها</Link></>
  }

  return (
    <DeckCardsPage key={deck.id} deck={deck} cards={data.cards.filter(card => card.deckId === deck.id)}
      saveCard={(content, id) => saveCard(deck.id, content, id)} deleteCard={deleteCard} />
  )
}

export function App() {
  const [study, setStudy] = useState<StudyState>(() => {
    const data = loadAppData()
    return {
      data,
      result: null,
      deadline: data.activeSession?.mode === 'timed' ? Date.now() + cardTimeLimit : null,
    }
  })
  const { data } = study
  const [storageFailed, setStorageFailed] = useState(false)

  useEffect(() => {
    setStorageFailed(!saveAppData(data))
  }, [data])

  function setData(update: (current: AppData) => AppData) {
    setStudy(current => ({ ...current, data: update(current.data) }))
  }

  function beginStudy(deckId: Deck['id'], mode: StudyMode) {
    const now = Date.now()
    setStudy(current => startStudy(current, deckId, mode, now))
  }

  const answerCard = useCallback((cardId: Flashcard['id'], outcome: ReviewOutcome) => {
    const now = Date.now()
    setStudy(current => answerStudyCard(current, cardId, outcome, now))
  }, [])

  function endStudy() {
    const now = Date.now()
    setStudy(current => finishStudy(current, now))
  }

  function setReviewIntervalUnit(reviewIntervalUnit: Settings['reviewIntervalUnit']) {
    setData(current => ({ ...current, settings: { ...current.settings, reviewIntervalUnit } }))
  }

  function saveDeck(deck: Deck) {
    setData(current => ({
      ...current,
      decks: current.decks.some(item => item.id === deck.id)
        ? current.decks.map(item => item.id === deck.id ? deck : item)
        : [...current.decks, deck],
    }))
  }

  function deleteDeck(id: Deck['id']) {
    setData(current => removeDeck(current, id))
  }

  function saveCard(deckId: Deck['id'], content: Pick<Flashcard, 'question' | 'answer'>, id: Flashcard['id'] | null) {
    if (id !== null) {
      setData(current => ({
        ...current,
        cards: current.cards.map(card => card.id === id && card.deckId === deckId ? { ...card, ...content } : card),
      }))
      return
    }

    const card = createFlashcard({ id: crypto.randomUUID(), deckId, ...content }, Date.now())
    setData(current => ({ ...current, cards: [...current.cards, card] }))
  }

  function deleteCard(id: Flashcard['id']) {
    setData(current => ({
      ...current,
      cards: current.cards.filter(card => card.id !== id),
      activeSession: current.activeSession?.cardIds.includes(id) ? null : current.activeSession,
    }))
  }

  return (
    <>
      <header className="site-header">
        <div className="container">
          <Link className="brand" to="/decks">جعبهٔ لایتنر</Link>
          <nav aria-label="ناوبری اصلی">
            {navigation.map(({ path, label }) => (
              <NavLink key={path} to={path}>{label}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="container">
        {storageFailed && <p role="alert">ذخیره در مرورگر ممکن نیست. تغییرات با بستن یا بارگذاری دوبارهٔ صفحه از بین می‌روند.</p>}
        <Routes>
          <Route index element={<Navigate to="/decks" replace />} />
          <Route path="/decks" element={<DecksPage data={data} saveDeck={saveDeck} deleteDeck={deleteDeck} />} />
          <Route path="/decks/:deckId" element={<DeckCardsRoute data={data} saveCard={saveCard} deleteCard={deleteCard} />} />
          <Route path="/study" element={<StudyPage state={study} onStart={beginStudy} onAnswer={answerCard} onFinish={endStudy}
            onDismissResult={() => setStudy(current => ({ ...current, result: null }))} />} />
          <Route path="/cards" element={<><h1>همهٔ کارت‌ها</h1>
            {data.cards.length === 0 ? <p>هنوز کارتی وجود ندارد.</p> : (
              <ul className="entries">
                {data.cards.map(card => (
                  <li key={card.id}>
                    <h2><Link to={`/decks/${card.deckId}`}>{card.question}</Link></h2>
                    <p className="card-text">{card.answer}</p>
                  </li>
                ))}
              </ul>
            )}</>} />
          <Route path="/settings" element={
            <>
              <h1>تنظیمات</h1>
              <label>
                <input type="checkbox" checked={data.settings.reviewIntervalUnit === 'minutes'}
                  onChange={event => setReviewIntervalUnit(event.target.checked ? 'minutes' : 'days')}
                  aria-describedby="interval-mode-description" />
                حالت آزمایشی دقیقه‌ای
              </label>
              <p id="interval-mode-description">
                فاصلهٔ مرور بعد از پاسخ جدید برحسب {data.settings.reviewIntervalUnit === 'minutes' ? 'دقیقه' : 'روز'} محاسبه می‌شود.
              </p>
            </>
          } />
          <Route path="*" element={<><h1>صفحه پیدا نشد</h1><Link to="/decks">بازگشت به مجموعه‌ها</Link></>} />
        </Routes>
      </main>
    </>
  )
}
