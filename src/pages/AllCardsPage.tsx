import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { Flashcard } from '../domain/models'
import { isDue } from '../domain/review'

type ReviewFilter = 'all' | 'due' | 'upcoming'

export function AllCardsPage({ cards }: { readonly cards: readonly Flashcard[] }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ReviewFilter>('all')
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [])

  const needle = query.trim().toLowerCase()
  const visibleCards = cards.filter(card => {
    const matchesFilter = filter === 'all' || isDue(card, now) === (filter === 'due')
    return matchesFilter && (card.question.toLowerCase().includes(needle) || card.answer.toLowerCase().includes(needle))
  })

  return (
    <>
      <h1>همهٔ کارت‌ها</h1>
      <div className="entry-form card-filters">
        <div className="field">
          <label htmlFor="card-search">جست‌وجوی سؤال یا پاسخ</label>
          <input id="card-search" type="search" value={query} onChange={event => setQuery(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="review-filter">وضعیت مرور</label>
          <select id="review-filter" value={filter} onChange={event => {
            const value = event.target.value
            if (value === 'all' || value === 'due' || value === 'upcoming') setFilter(value)
          }}>
            <option value="all">همه</option>
            <option value="due">سررسیدشده</option>
            <option value="upcoming">هنوز سررسید نشده</option>
          </select>
        </div>
      </div>
      {visibleCards.length === 0 ? (
        <p role="status">{cards.length ? 'کارتی با این جست‌وجو و فیلتر پیدا نشد.' : 'هنوز کارتی وجود ندارد.'}</p>
      ) : (
        <ul className="entries">
          {visibleCards.map(card => (
            <li key={card.id}>
              <h2><Link to={`/decks/${card.deckId}`}>{card.question}</Link></h2>
              <p className="card-text">{card.answer}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
