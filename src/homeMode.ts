import { useSyncExternalStore } from 'react'

/*
  How a visitor sees the home page (Dec 6 2026): the scrolling `site`, or the
  `game`, a platformer whose stops are the same sections. Null until they pick,
  which is what shows `ModeChooser`. Kept in localStorage, so the question is
  asked once per browser; `/?choose` asks again, `/?play` opens the game and
  `/?reset` opens it from scratch, as a first visitor has it (every load, so a
  refresh starts over again).
*/
export type HomeMode = 'site' | 'game'
const KEY = 'home-mode'
/** The game's stops found and towers climbed (`PlatformGame`). */
export const PROGRESS_KEY = 'game-progress'

function read(): HomeMode | null {
  const params = new URLSearchParams(window.location.search)
  if (params.has('reset')) {
    try {
      sessionStorage.removeItem(PROGRESS_KEY)
    } catch {
      // Nothing could have been saved either.
    }
    return 'game'
  }
  if (params.has('play')) return 'game'
  if (params.has('choose')) return null
  try {
    const stored = localStorage.getItem(KEY)
    return stored === 'site' || stored === 'game' ? stored : null
  } catch {
    return null
  }
}

let mode = read()
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setHomeMode(next: HomeMode) {
  mode = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // Blocked storage: the choice just won't outlive the page.
  }
  // A `?play` or `?choose` has done its job: left in the URL, a refresh would undo this choice.
  if (/[?&](play|choose|reset)\b/.test(window.location.search)) window.history.replaceState(null, '', window.location.pathname)
  listeners.forEach((listener) => listener())
}

export function useHomeMode() {
  return useSyncExternalStore(subscribe, () => mode)
}
