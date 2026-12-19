import { useEffect, useState } from 'react'
import { WrittenQuiz } from './WrittenQuiz'
import { Link } from 'react-router'
import type { Deck, Flashcard, ReviewOutcome, StudyMode } from '../domain/models'
import { isDue } from '../domain/review'
import { studyStats } from '../domain/study'
import type { StudyState } from '../domain/study'

interface StudyPageProps {
  readonly state: StudyState
  readonly onStart: (deckId: Deck['id'], mode: StudyMode) => void
  readonly onAnswer: (cardId: Flashcard['id'], outcome: ReviewOutcome) => void
  readonly onFinish: () => void
  readonly onDismissResult: () => void
  readonly onMoveHistory: (direction: 'undo' | 'redo') => void
}

const dateTime = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' })

interface CurrentCardProps {
  readonly card: Flashcard
  readonly deadline: number | null
  readonly onAnswer: StudyPageProps['onAnswer']
}

function CurrentCard({ card, deadline, onAnswer }: CurrentCardProps) {
  const [answerVisible, setAnswerVisible] = useState(false)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (deadline === null) return

    function tick() {
      const time = Date.now()
      setNow(time)
      if (deadline !== null && time >= deadline) onAnswer(card.id, 'timed-out')
    }

    tick()
    const interval = window.setInterval(tick, 100)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [card.id, deadline, onAnswer])

  const seconds = deadline === null ? null : Math.max(0, Math.ceil((deadline - now) / 1000))

  return (
    <section className="study-card" aria-label="کارت جاری">
      {seconds !== null && (
        <p role="timer" className={seconds <= 5 ? 'timer-warning' : undefined}>
          زمان باقی‌مانده: {seconds} ثانیه
        </p>
      )}
      <h2 className="card-text">{card.question}</h2>
      {answerVisible ? (
        <>
          <p className="card-text">{card.answer}</p>
          <div className="actions">
            <button onClick={() => onAnswer(card.id, 'correct')}>بلد بودم</button>
            <button onClick={() => onAnswer(card.id, 'incorrect')}>بلد نبودم</button>
          </div>
        </>
      ) : <div className="actions"><button onClick={() => setAnswerVisible(true)}>نمایش پاسخ</button></div>}
    </section>
  )
}

export function StudyPage({ state, onStart, onAnswer, onFinish, onDismissResult, onMoveHistory }: StudyPageProps) {
  const { data, result, deadline, history } = state
  const session = data.activeSession
  const [quiz, setQuiz] = useState<{ deckName: string; cards: readonly Flashcard[] } | null>(null)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (session || result || quiz) return
    const update = () => setNow(Date.now())
    update()
    const interval = window.setInterval(update, 1000)
    return () => window.clearInterval(interval)
  }, [session, result, quiz])

  if (session) {
    const deck = data.decks.find(item => item.id === session.deckId)
    const card = data.cards.find(item => item.id === session.cardIds[session.reviews.length])
    const stats = studyStats(session)

    return (
      <>
        <h1>جلسهٔ مطالعه</h1>
        <p>{deck?.name} · کارت {session.reviews.length + 1} از {session.cardIds.length}</p>
        <p>درست: {stats.correct} · غلط: {stats.incorrect}</p>
        {card && <CurrentCard key={card.id} card={card} deadline={deadline} onAnswer={onAnswer} />}
        <div className="actions study-actions">
          {session.mode === 'normal' && <>
            <button disabled={history.undo.length === 0} onClick={() => onMoveHistory('undo')}>واگرد پاسخ</button>
            <button disabled={history.redo.length === 0} onClick={() => onMoveHistory('redo')}>انجام دوبارهٔ پاسخ</button>
          </>}
          <button onClick={onFinish}>پایان جلسه</button>
        </div>
      </>
    )
  }

  if (quiz) return <WrittenQuiz deckName={quiz.deckName} cards={quiz.cards} onExit={() => setQuiz(null)} />

  if (result) {
    const stats = studyStats(result.session)
    const seconds = Math.max(0, Math.floor((result.finishedAt - result.session.startedAt) / 1000))
    return (
      <>
        <h1>نتیجهٔ جلسه</h1>
        <dl>
          <dt>درست</dt><dd>{stats.correct}</dd>
          <dt>غلط</dt><dd>{stats.incorrect}</dd>
          <dt>درصد موفقیت</dt><dd>{stats.success}٪</dd>
          <dt>مدت جلسه</dt><dd>{seconds} ثانیه</dd>
          <dt>کارت‌هایی که جعبه‌شان تغییر کرد</dt><dd>{stats.moved}</dd>
          {result.session.mode === 'timed' && <><dt>کارت‌های اتمام زمان</dt><dd>{stats.timedOut}</dd></>}
        </dl>
        <div className="actions"><button onClick={onDismissResult}>بازگشت به انتخاب مجموعه</button></div>
      </>
    )
  }

  return (
    <>
      <h1>جلسهٔ مطالعه</h1>
      {data.decks.length === 0 ? <Link to="/decks">برای مطالعه یک مجموعه بسازید</Link> : (
        <ul className="entries">
          {data.decks.map(deck => {
            const cards = data.cards.filter(card => card.deckId === deck.id)
            const due = cards.filter(card => isDue(card, now)).length
            const next = cards.reduce((earliest, card) => Math.min(earliest, card.dueAt), Infinity)
            return (
              <li key={deck.id}>
                <h2>{deck.name}</h2>
                <p>{due ? `آمادهٔ مرور: ${due}` : cards.length ? `نزدیک‌ترین مرور: ${dateTime.format(next)}` : 'این مجموعه کارتی ندارد.'}</p>
                {cards.length > 0 && (
                  <div className="actions">
                    {due > 0 && <>
                      <button onClick={() => onStart(deck.id, 'normal')}>شروع جلسهٔ عادی</button>
                      <button onClick={() => onStart(deck.id, 'timed')}>شروع جلسهٔ زمان‌دار</button>
                    </>}
                    <button onClick={() => setQuiz({ deckName: deck.name, cards })}>شروع آزمون نوشتاری</button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
