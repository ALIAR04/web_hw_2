import { parseCloze } from './cloze.ts'
import type { AppData, BoxNumber, Deck, Flashcard, StudyReview, StudySession } from './models'

export const STORAGE_KEY = 'leitner-box:v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 8_640_000_000_000_000
}

function isBox(value: unknown): value is BoxNumber {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5
}

function isDeck(value: unknown): value is Deck {
  return isRecord(value) && isText(value.id) && isText(value.name)
}

function hasValidCloze(value: Record<string, unknown>): boolean {
  const cloze = value.cloze
  if (cloze === undefined) return true
  if (!isRecord(cloze) || !isText(cloze.groupId) || !isText(cloze.source)
    || typeof cloze.index !== 'number' || !Number.isSafeInteger(cloze.index) || cloze.index < 0) return false

  const content = parseCloze(cloze.source)?.[cloze.index]
  return content !== undefined && content.question === value.question && content.answer === value.answer
}

function isCard(value: unknown): value is Flashcard {
  return isRecord(value) && isText(value.id) && isText(value.deckId)
    && isText(value.question) && isText(value.answer) && isBox(value.box) && isTimestamp(value.dueAt) && hasValidCloze(value)
}

function isReview(value: unknown): value is StudyReview {
  return isRecord(value) && isText(value.cardId)
    && (value.outcome === 'correct' || value.outcome === 'incorrect' || value.outcome === 'timed-out')
    && isBox(value.previousBox) && isBox(value.nextBox)
}

function arrayItems(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : []
}

function recoverSession(value: unknown, decks: readonly Deck[], cards: readonly Flashcard[]): StudySession | null {
  if (!isRecord(value)) return null
  const { deckId, mode, startedAt, cardIds, reviews } = value
  if (!isText(deckId) || !decks.some(deck => deck.id === deckId)
    || (mode !== 'normal' && mode !== 'timed') || !isTimestamp(startedAt)) return null

  const queue = arrayItems(cardIds).filter(isText)
  const history = arrayItems(reviews).filter(isReview)
  if (!Array.isArray(cardIds) || !Array.isArray(reviews) || queue.length !== cardIds.length
    || history.length !== reviews.length || queue.length === 0 || history.length >= queue.length
    || new Set(queue).size !== queue.length) return null

  const deckCardIds = new Set(cards.filter(card => card.deckId === deckId).map(card => card.id))
  if (!queue.every(id => deckCardIds.has(id))
    || !history.every((review, index) => review.cardId === queue[index]
      && (mode === 'timed' || review.outcome !== 'timed-out'))) return null

  return { deckId, mode, startedAt, cardIds: queue, reviews: history }
}

function recoverCatalog(record: Record<string, unknown>): Catalog {
  const deckIds = new Set<string>()
  const deckNames = new Set<string>()
  const decks = arrayItems(record.decks).filter(isDeck).filter(deck => {
    const name = deck.name.trim().toLowerCase()
    if (deckIds.has(deck.id) || deckNames.has(name)) return false
    deckIds.add(deck.id)
    deckNames.add(name)
    return true
  })

  const cardIds = new Set<string>()
  const cards = arrayItems(record.cards).filter(isCard).filter(card => {
    if (!deckIds.has(card.deckId) || cardIds.has(card.id)) return false
    cardIds.add(card.id)
    return true
  })

  const groups = new Map<string, Flashcard[]>()
  for (const card of cards) {
    if (!card.cloze) continue
    const group = groups.get(card.cloze.groupId) ?? []
    group.push(card)
    groups.set(card.cloze.groupId, group)
  }

  const invalidGroups = new Set<string>()
  for (const [id, group] of groups) {
    const { cloze, deckId } = group[0]
    if (!cloze || parseCloze(cloze.source)?.length !== group.length
      || new Set(group.map(card => card.cloze?.index)).size !== group.length
      || !group.every(card => card.deckId === deckId && card.cloze?.source === cloze.source)) {
      invalidGroups.add(id)
    }
  }

  return { decks, cards: cards.filter(card => !card.cloze || !invalidGroups.has(card.cloze.groupId)) }
}

export type Catalog = Pick<AppData, 'decks' | 'cards'>

export function parseCatalog(source: string): Catalog | null {
  try {
    const parsed: unknown = JSON.parse(source)
    if (!isRecord(parsed) || !Array.isArray(parsed.decks) || !Array.isArray(parsed.cards)) return null

    const catalog = recoverCatalog(parsed)
    const isRouteId = (deck: Deck) => /^[A-Za-z0-9_-]+$/.test(deck.id)
    return catalog.decks.length === parsed.decks.length && catalog.cards.length === parsed.cards.length
      && catalog.decks.every(isRouteId) ? catalog : null
  } catch {
    return null
  }
}

function recoverData(value: unknown): AppData {
  const record = isRecord(value) ? value : {}
  const { decks, cards } = recoverCatalog(record)
  const reviewIntervalUnit = isRecord(record.settings) && record.settings.reviewIntervalUnit === 'minutes'
    ? 'minutes'
    : 'days'

  return {
    decks,
    cards,
    activeSession: recoverSession(record.activeSession, decks, cards),
    settings: { reviewIntervalUnit },
  }
}

export function loadAppData(): AppData {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = stored === null ? null : JSON.parse(stored)
    return recoverData(parsed)
  } catch {
    return recoverData(null)
  }
}

export function saveAppData(data: AppData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
