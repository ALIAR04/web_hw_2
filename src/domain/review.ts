import type { BoxNumber, Flashcard, ReviewOutcome, Settings } from './models'

const intervals: Record<BoxNumber, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 }
const nextBox: Record<BoxNumber, BoxNumber> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 5 }
const millisecondsPerMinute = 60_000
const millisecondsPerDay = 24 * 60 * millisecondsPerMinute

export function isDue(card: Pick<Flashcard, 'dueAt'>, now: number): boolean {
  return card.dueAt <= now
}

export function scheduleReview(
  card: Flashcard,
  outcome: ReviewOutcome,
  reviewedAt: number,
  unit: Settings['reviewIntervalUnit'],
): Flashcard {
  const box = outcome === 'correct' ? nextBox[card.box] : 1
  const unitDuration = unit === 'minutes' ? millisecondsPerMinute : millisecondsPerDay
  return { ...card, box, dueAt: reviewedAt + intervals[box] * unitDuration }
}
