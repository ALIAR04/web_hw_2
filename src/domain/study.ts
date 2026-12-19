import type { AppData, Deck, Flashcard, ReviewOutcome, StudyMode, StudySession } from './models'
import { isDue, scheduleReview } from './review.ts'

export const cardTimeLimit = 15_000

export interface StudyResult {
  readonly session: StudySession
  readonly finishedAt: number
}

export interface StudyState {
  readonly data: AppData
  readonly result: StudyResult | null
  readonly deadline: number | null
}

export function startStudy(state: StudyState, deckId: Deck['id'], mode: StudyMode, now: number): StudyState {
  const { data } = state
  if (data.activeSession || !data.decks.some(deck => deck.id === deckId)) return state
  const cardIds = data.cards
    .filter(card => card.deckId === deckId && isDue(card, now))
    .sort((a, b) => a.dueAt - b.dueAt)
    .map(card => card.id)
  if (cardIds.length === 0) return state

  return {
    data: { ...data, activeSession: { deckId, mode, startedAt: now, cardIds, reviews: [] } },
    result: null,
    deadline: mode === 'timed' ? now + cardTimeLimit : null,
  }
}

export function finishStudy(state: StudyState, now: number): StudyState {
  const { data } = state
  if (!data.activeSession) return state
  return {
    data: { ...data, activeSession: null },
    result: { session: data.activeSession, finishedAt: now },
    deadline: null,
  }
}

export function answerStudyCard(
  state: StudyState,
  cardId: Flashcard['id'],
  outcome: ReviewOutcome,
  now: number,
): StudyState {
  const { data, deadline } = state
  const session = data.activeSession
  if (!session || session.cardIds[session.reviews.length] !== cardId) return state

  const expired = deadline !== null && now >= deadline
  if (outcome === 'timed-out' && !expired) return state
  const recordedOutcome = expired ? 'timed-out' : outcome
  const card = data.cards.find(item => item.id === cardId)
  if (!card) return state

  const next = scheduleReview(card, recordedOutcome, now, data.settings.reviewIntervalUnit)
  const reviews = [...session.reviews, {
    cardId, outcome: recordedOutcome, previousBox: card.box, nextBox: next.box,
  }]
  const updated: StudyState = {
    ...state,
    data: {
      ...data,
      cards: data.cards.map(item => item.id === cardId ? next : item),
      activeSession: { ...session, reviews },
    },
    deadline: session.mode === 'timed' ? now + cardTimeLimit : null,
  }
  return reviews.length === session.cardIds.length ? finishStudy(updated, now) : updated
}

export function studyStats(session: StudySession) {
  const correct = session.reviews.filter(review => review.outcome === 'correct').length
  return {
    correct,
    incorrect: session.reviews.length - correct,
    timedOut: session.reviews.filter(review => review.outcome === 'timed-out').length,
    moved: session.reviews.filter(review => review.previousBox !== review.nextBox).length,
    success: session.reviews.length ? Math.round(100 * correct / session.reviews.length) : 0,
  }
}
