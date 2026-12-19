import { createFlashcard } from './models.ts'
import type { Flashcard } from './models'

export function parseCloze(source: string): Pick<Flashcard, 'question' | 'answer'>[] | null {
  const blanks: { start: number; end: number; answer: string }[] = []
  let opening: number | null = null

  for (const match of source.matchAll(/\[\[|\]\]/g)) {
    if (match[0] === '[[') {
      if (opening !== null) return null
      opening = match.index
      continue
    }

    if (opening === null) return null
    const answer = source.slice(opening + 2, match.index).trim()
    if (!answer) return null
    blanks.push({ start: opening, end: match.index + 2, answer })
    opening = null
  }

  if (opening !== null || !blanks.length) return null

  return blanks.map((target, index) => {
    let cursor = 0
    let question = ''
    for (const [blankIndex, blank] of blanks.entries()) {
      question += source.slice(cursor, blank.start) + (index === blankIndex ? '[…]' : blank.answer)
      cursor = blank.end
    }
    return { question: question + source.slice(cursor), answer: target.answer }
  })
}

export function buildClozeCards(
  deckId: string,
  groupId: string,
  source: string,
  previous: readonly Flashcard[],
  now: number,
  newId: () => string,
): Flashcard[] | null {
  const contents = parseCloze(source)
  if (!contents) return null

  const byAnswer = new Map<string, Flashcard[]>()
  for (const card of [...previous].sort((a, b) => (a.cloze?.index ?? 0) - (b.cloze?.index ?? 0))) {
    const sameAnswer = byAnswer.get(card.answer) ?? []
    sameAnswer.push(card)
    byAnswer.set(card.answer, sameAnswer)
  }

  return contents.map((content, index) => {
    const existing = byAnswer.get(content.answer)?.shift()
    const card = existing ?? createFlashcard({ id: newId(), deckId, ...content }, now)
    return { ...card, ...content, cloze: { groupId, source, index } }
  })
}
