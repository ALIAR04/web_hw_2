import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildClozeCards, parseCloze } from '../src/domain/cloze.ts'
import { parseCatalog } from '../src/domain/storage.ts'

test('hides only the targeted blank, including repeated answers', () => {
  assert.deepEqual(parseCloze('[[A]] and [[A]] in [[B]]'), [
    { question: '[…] and A in B', answer: 'A' },
    { question: 'A and […] in B', answer: 'A' },
    { question: 'A and A in […]', answer: 'B' },
  ])
})

test('rejects missing, open, unmatched, nested and empty blanks', () => {
  for (const source of ['plain', '[[open', '[[valid]] ]]', '[[a [[b]]]]', '[[ ]]']) {
    assert.equal(parseCloze(source), null, source)
  }
})

test('preserves existing identities and schedules and starts only added blanks in box one', () => {
  let generated = 0
  const id = () => `card-${++generated}`
  const previous = buildClozeCards('deck', 'group', '[[A]] [[B]] [[A]]', [], 100, id)
  const reviewed = previous.map((card, index) => ({ ...card, box: index + 2, dueAt: 200 + index }))
  const updated = buildClozeCards('deck', 'group', '[[C]] then [[A]] and [[A]]', reviewed, 300, id)
  assert.deepEqual(updated.map(({ id, box, dueAt }) => [id, box, dueAt]), [
    ['card-4', 1, 300], ['card-1', 2, 200], ['card-3', 4, 202],
  ])
  assert.equal(updated[1].question, 'C then […] and A')

  const complete = { decks: [{ id: 'deck', name: 'Demo' }], cards: updated }
  assert.deepEqual(parseCatalog(JSON.stringify(complete)), complete)
  assert.equal(parseCatalog(JSON.stringify({ ...complete, cards: updated.slice(1) })), null)
})
