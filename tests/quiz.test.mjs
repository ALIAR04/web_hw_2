import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gradeQuizAnswer } from '../src/domain/quiz.ts'

test('written grading trims edges, preserves case and internal spacing, and leaves the card unchanged', () => {
  const card = Object.freeze({ id: '1', question: 'Capital?', answer: 'New Delhi', box: 2, dueAt: 42 })
  assert.equal(gradeQuizAnswer(card, '  New Delhi\n').correct, true)
  assert.equal(gradeQuizAnswer(card, 'new Delhi').correct, false)
  assert.equal(gradeQuizAnswer(card, 'New  Delhi').correct, false)
  assert.deepEqual(gradeQuizAnswer(card, 'wrong'), { card, entered: 'wrong', correct: false })
  assert.equal(card.box, 2)
  assert.equal(card.dueAt, 42)
})
