import type { AppData, Deck } from './models'

export function removeDeck(data: AppData, id: Deck['id']): AppData {
  return {
    ...data,
    decks: data.decks.filter(deck => deck.id !== id),
    cards: data.cards.filter(card => card.deckId !== id),
    activeSession: data.activeSession?.deckId === id ? null : data.activeSession,
  }
}
