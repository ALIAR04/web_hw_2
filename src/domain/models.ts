export interface Deck {
  readonly id: string
  readonly name: string
}

export type BoxNumber = 1 | 2 | 3 | 4 | 5

export interface ClozeCard {
  readonly groupId: string
  readonly source: string
  readonly index: number
}

export interface Flashcard {
  readonly id: string
  readonly deckId: Deck['id']
  readonly question: string
  readonly answer: string
  readonly box: BoxNumber
  /** Unix timestamp in milliseconds. */
  readonly dueAt: number
  readonly cloze?: ClozeCard
}

export type StudyMode = 'normal' | 'timed'
export type ReviewOutcome = 'correct' | 'incorrect' | 'timed-out'

export interface StudyReview {
  readonly cardId: Flashcard['id']
  readonly outcome: ReviewOutcome
  readonly previousBox: BoxNumber
  readonly nextBox: BoxNumber
}

export interface StudySession {
  readonly deckId: Deck['id']
  readonly mode: StudyMode
  /** Unix timestamp in milliseconds. */
  readonly startedAt: number
  /** Card IDs in review order. The next card is at the index given by reviews.length. */
  readonly cardIds: readonly Flashcard['id'][]
  readonly reviews: readonly StudyReview[]
}

export interface Settings {
  readonly reviewIntervalUnit: 'days' | 'minutes'
}

export interface AppData {
  readonly decks: readonly Deck[]
  readonly cards: readonly Flashcard[]
  readonly activeSession: StudySession | null
  readonly settings: Settings
}

export function createFlashcard(
  fields: Pick<Flashcard, 'id' | 'deckId' | 'question' | 'answer'>,
  now: number,
): Flashcard {
  return {
    ...fields,
    box: 1,
    dueAt: now,
  }
}
