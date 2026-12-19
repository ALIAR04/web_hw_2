import { isDue } from '../domain/review'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import type { AppData, Deck } from '../domain/models'

interface DecksPageProps {
  readonly data: AppData
  readonly saveDeck: (deck: Deck) => void
  readonly deleteDeck: (id: Deck['id']) => void
}

export function DecksPage({ data, saveDeck, deleteDeck }: DecksPageProps) {
  const [editingId, setEditingId] = useState<Deck['id'] | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const now = Date.now()

  function resetForm() {
    setEditingId(null)
    setName('')
    setError('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('نام مجموعه را وارد کنید.')
      return
    }
    if (data.decks.some(deck => deck.id !== editingId && deck.name.trim().toLowerCase() === trimmedName.toLowerCase())) {
      setError('مجموعه‌ای با این نام وجود دارد.')
      return
    }

    saveDeck({ id: editingId ?? crypto.randomUUID(), name: trimmedName })
    resetForm()
  }

  return (
    <>
      <h1>مجموعه‌ها</h1>
      <form className="entry-form" onSubmit={submit} noValidate>
        <label htmlFor="deck-name">نام مجموعه</label>
        <input id="deck-name" value={name} onChange={event => { setName(event.target.value); setError('') }} required
          aria-invalid={Boolean(error)} aria-describedby={error ? 'deck-error' : undefined} />
        {error && <p id="deck-error" role="alert">{error}</p>}
        <div className="actions">
          <button type="submit">{editingId ? 'ذخیرهٔ نام' : 'افزودن مجموعه'}</button>
          {editingId && <button type="button" onClick={resetForm}>لغو ویرایش</button>}
        </div>
      </form>

      {data.decks.length === 0 ? <p>هنوز مجموعه‌ای وجود ندارد.</p> : (
        <ul className="entries">
          {data.decks.map(deck => {
            const cards = data.cards.filter(card => card.deckId === deck.id)
            const dueCount = cards.filter(card => isDue(card, now)).length
            return (
              <li key={deck.id}>
                <h2><Link to={`/decks/${deck.id}`}>{deck.name}</Link></h2>
                <p>کل کارت‌ها: {cards.length} · آمادهٔ مرور: {dueCount}</p>
                <div className="actions">
                  <button type="button" aria-label={`ویرایش مجموعهٔ ${deck.name}`} onClick={() => {
                    setEditingId(deck.id)
                    setName(deck.name)
                    setError('')
                    document.getElementById('deck-name')?.focus()
                  }}>ویرایش</button>
                  <button type="button" aria-label={`حذف مجموعهٔ ${deck.name}`} onClick={() => {
                    if (window.confirm(`مجموعهٔ «${deck.name}» و کارت‌های آن حذف شوند؟`)) {
                      deleteDeck(deck.id)
                      if (editingId === deck.id) resetForm()
                    }
                  }}>حذف</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
