import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseCatalog } from '../src/domain/storage.ts'

const deck = { id: 'deck-1', name: 'زبان' }
const card = { id: 'card-1', deckId: deck.id, question: 'Hello', answer: 'سلام', box: 3, dueAt: 1_800_000_000_000 }
const catalog = { decks: [deck], cards: [card] }

test('accepts an exported catalog and retains review scheduling', () => {
  assert.deepEqual(parseCatalog(JSON.stringify(catalog)), catalog)
  assert.deepEqual(parseCatalog('{"decks":[],"cards":[]}'), { decks: [], cards: [] })
})

test('rejects the whole file if one record is invalid', () => {
  for (const invalid of [
    '{"decks":',
    '{}',
    JSON.stringify({ ...catalog, cards: [card, { ...card, id: 'card-2', box: 6 }] }),
    JSON.stringify({ ...catalog, cards: [{ ...card, deckId: 'missing' }] }),
    JSON.stringify({ ...catalog, cards: [card, card] }),
    JSON.stringify({ ...catalog, decks: [deck, { ...deck, id: 'deck-2' }] }),
    JSON.stringify({ decks: [{ ...deck, id: 'invalid/deck' }], cards: [] }),
  ]) {
    assert.equal(parseCatalog(invalid), null, invalid)
  }
})
