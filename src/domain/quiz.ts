import type { Flashcard } from './models'

export type QuizCard = Pick<Flashcard, 'id' | 'question' | 'answer'>

export interface QuizResponse {
  readonly card: QuizCard
  readonly entered: string
  readonly correct: boolean
}

export function gradeQuizAnswer(card: QuizCard, entered: string): QuizResponse {
  return { card, entered, correct: entered.trim() === card.answer.trim() }
}
