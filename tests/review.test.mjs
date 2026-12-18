import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isDue, scheduleReview } from '../src/domain/review.ts'

const reviewedAt = 1_800_000_000_000
const originalCard = {
  id: 'card-1',
  deckId: 'deck-1',
  question: 'Question',
  answer: 'Answer',
  box: 1,
  dueAt: reviewedAt - 1000,
}

const transitions = [
  [1, 2, 2],
  [2, 3, 4],
  [3, 4, 8],
  [4, 5, 16],
  [5, 5, 16],
]

for (const [unit, duration] of [['days', 86_400_000], ['minutes', 60_000]]) {
  test(`correct reviews use the destination box interval in ${unit}`, () => {
    for (const [previous, next, interval] of transitions) {
      const card = { ...originalCard, box: previous }
      const before = { ...card }
      assert.deepEqual(scheduleReview(card, 'correct', reviewedAt, unit), {
        ...before,
        box: next,
        dueAt: reviewedAt + interval * duration,
      })
      assert.deepEqual(card, before)
    }
  })

  test(`incorrect and timed-out reviews return every box to box 1 in ${unit}`, () => {
    for (const [previous] of transitions) {
      const card = { ...originalCard, box: previous }
      for (const outcome of ['incorrect', 'timed-out']) {
        assert.deepEqual(scheduleReview(card, outcome, reviewedAt, unit), {
          ...card,
          box: 1,
          dueAt: reviewedAt + duration,
        })
      }
    }
  })
}

test('cards become due at their scheduled timestamp, including new cards due now', () => {
  const card = { dueAt: reviewedAt }
  assert.equal(isDue(card, reviewedAt - 1), false)
  assert.equal(isDue(card, reviewedAt), true)
  assert.equal(isDue(card, reviewedAt + 1), true)
})
