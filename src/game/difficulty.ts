/*
  How hard the game is (Dec 6 2026). Hard is the game as it was first tuned, and
  the hardest it goes; the other two leave the level alone and ease off what
  comes at you.
*/
export type Difficulty = 'easy' | 'medium' | 'hard'

export type Rules = {
  label: string
  lives: number
  /** Whether falling in a hole costs a heart, or only puts you back. */
  holesHurt: boolean
  /** The share of the wall tiles, holes and sky spots that shoot at all. */
  armed: number
  /** How much longer each waits between shots, and how much longer it flashes first. */
  wait: number
  warn: number
  /** The balls' speed, as a share of Hard's. */
  speed: number
  /** The same wait for the balls off the window's edge; 0 for none. */
  edge: number
}

export const DIFFICULTIES: Record<Difficulty, Rules> = {
  easy: { label: 'Easy', lives: 5, holesHurt: false, armed: 0.45, wait: 1.8, warn: 1.7, speed: 0.65, edge: 0 },
  medium: { label: 'Medium', lives: 4, holesHurt: true, armed: 0.7, wait: 1.35, warn: 1.3, speed: 0.82, edge: 1.8 },
  hard: { label: 'Hard', lives: 3, holesHurt: true, armed: 1, wait: 1, warn: 1, speed: 1, edge: 1 },
}

const KEY = 'game-difficulty'
const DEFAULT: Difficulty = 'medium'

export function loadDifficulty(): Difficulty {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'easy' || saved === 'medium' || saved === 'hard' ? saved : DEFAULT
  } catch {
    return DEFAULT
  }
}

export function saveDifficulty(difficulty: Difficulty) {
  try {
    localStorage.setItem(KEY, difficulty)
  } catch {
    // It just won't outlive the page.
  }
}
