import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerStudyCard, emptyStudyHistory, finishStudy, moveStudyHistory, startStudy, studyStats } from '../src/domain/study.ts'

const now = 1_800_000_000_000
const card = (id, dueAt, deckId = 'a') => ({ id, deckId, dueAt, box: 1, question: id, answer: id })
const initial = {
  data: {
    decks: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
    cards: [card('second', now), card('first', now - 1), card('future', now + 1), card('other', now, 'b')],
    activeSession: null,
    settings: { reviewIntervalUnit: 'minutes' },
  },
  deadline: null,
  result: null,
  history: emptyStudyHistory,
}

test('starts only due cards of the selected deck in timestamp order and allows only one session', () => {
  const state = startStudy(initial, 'a', 'normal', now)
  assert.deepEqual(state.data.activeSession.cardIds, ['first', 'second'])
  assert.equal(startStudy(state, 'b', 'normal', now), state)
  assert.equal(startStudy(initial, 'a', 'normal', now - 2), initial)
})

test('updates scheduling and progress together, ignoring repeated answers and preserving unanswered cards', () => {
  const state = startStudy(initial, 'a', 'normal', now)
  const answered = answerStudyCard(state, 'first', 'correct', now)
  assert.equal(answerStudyCard(answered, 'first', 'incorrect', now), answered)
  const finished = finishStudy(answered, now + 1)
  assert.equal(finished.data.activeSession, null)
  assert.deepEqual(finished.data.cards[0], initial.data.cards[0])
  assert.equal(finished.data.cards[1].box, 2)
  assert.equal(finished.data.cards[1].dueAt, now + 120_000)
  assert.deepEqual(studyStats(finished.result.session), { correct: 1, incorrect: 0, timedOut: 0, moved: 1, success: 100 })
})

test('scores an answer at the deadline as timed out exactly once and gives the next card a fresh deadline', () => {
  const state = startStudy(initial, 'a', 'timed', now)
  const deadline = now + 15_000
  assert.equal(state.deadline, deadline)
  assert.equal(answerStudyCard(state, 'first', 'timed-out', deadline - 1), state)
  const expired = answerStudyCard(state, 'first', 'correct', deadline)
  assert.equal(expired.deadline, deadline + 15_000)
  assert.equal(answerStudyCard(expired, 'first', 'timed-out', deadline), expired)
  const finished = answerStudyCard(expired, 'second', 'correct', deadline + 1)
  assert.equal(finished.data.activeSession, null)
  assert.equal(finished.deadline, null)
  assert.deepEqual(studyStats(finished.result.session), { correct: 1, incorrect: 1, timedOut: 1, moved: 1, success: 50 })
})

test('undo and redo restore session position and exact schedules, and a new answer invalidates redo', () => {
  const started = startStudy(initial, 'a', 'normal', now)
  const answered = answerStudyCard(started, 'first', 'correct', now)
  const undone = moveStudyHistory(answered, 'undo')
  assert.deepEqual(undone.data, started.data)
  assert.deepEqual(moveStudyHistory(undone, 'redo'), answered)
  const corrected = answerStudyCard(undone, 'first', 'incorrect', now + 1)
  assert.equal(moveStudyHistory(corrected, 'redo'), corrected)
  assert.deepEqual(finishStudy(corrected, now + 2).history, emptyStudyHistory)

  const timed = answerStudyCard(startStudy(initial, 'a', 'timed', now), 'first', 'correct', now + 1)
  assert.equal(moveStudyHistory(timed, 'undo'), timed)
})
