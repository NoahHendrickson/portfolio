import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check } from '@phosphor-icons/react'

/** How long the pill stands in for the cursor before the cursor comes back. */
const HOLD_MS = 1400
/** Its fade out, in `.copied-cursor` in `index.css`. */
const OUT_MS = 200

type Shown = { x: number; y: number; key: number; pointer: boolean }

/**
 * After a click that copied something, the cursor turns into a small pill
 * saying so (Dec 10 2026, the password page's Email me), which follows the
 * pointer for a moment and then gives the cursor back. A keyboard press has
 * no pointer, so the pill sits under the control instead and the cursor is
 * left alone.
 */
export function useCopiedCursor(label = 'Email copied') {
  const [shown, setShown] = useState<Shown | null>(null)
  const [leaving, setLeaving] = useState(false)
  const pill = useRef<HTMLDivElement>(null)

  function show(e: MouseEvent<HTMLElement>) {
    // `detail` is 0 for a click that came from the keyboard.
    const pointer = e.detail > 0
    const box = e.currentTarget.getBoundingClientRect()
    setLeaving(false)
    setShown((prev) => ({
      x: pointer ? e.clientX : box.left,
      y: pointer ? e.clientY : box.bottom + 8,
      key: (prev?.key ?? 0) + 1,
      pointer,
    }))
  }

  // Follows the pointer and hides the real cursor while it shows.
  useEffect(() => {
    if (!shown?.pointer) return
    const root = document.documentElement
    root.classList.add('copied-cursor-on')
    const move = (e: PointerEvent) => {
      if (pill.current) pill.current.style.translate = `${e.clientX}px ${e.clientY}px`
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      root.classList.remove('copied-cursor-on')
    }
  }, [shown])

  // Each click starts the hold over.
  useEffect(() => {
    if (!shown) return
    const out = window.setTimeout(() => setLeaving(true), HOLD_MS)
    const gone = window.setTimeout(() => setShown(null), HOLD_MS + OUT_MS)
    return () => {
      window.clearTimeout(out)
      window.clearTimeout(gone)
    }
  }, [shown])

  const node = shown
    ? createPortal(
        <div
          ref={pill}
          aria-hidden
          className="copied-cursor"
          data-leaving={leaving || undefined}
          style={{ translate: `${shown.x}px ${shown.y}px` }}
        >
          <span key={shown.key} className="copied-cursor-pill">
            <Check size={14} weight="bold" />
            {label}
          </span>
        </div>,
        document.body,
      )
    : null

  return { show, node, copied: shown !== null }
}
