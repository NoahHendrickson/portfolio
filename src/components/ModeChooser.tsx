import { useEffect, useRef, useState } from 'react'
import Button from '../design-system/Button'
import { cellsPath, COLORS, figure, FIGURE_ROWS, RUN_FRAMES } from '../game/art'
import { setHomeMode } from '../homeMode'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { glyphPath } from '../brandArt'
import { FACE_GLYPHS, LEAF_GLYPHS, SHAPE_GLYPHS } from '../pixelTexture'

/** A frame of the run (ms). */
const FRAME = 70
const GROUND = [...FACE_GLYPHS.slice(0, 3), ...LEAF_GLYPHS.slice(0, 2), ...SHAPE_GLYPHS.slice(6, 9)].map(glyphPath)

/**
 * The first visit's question (Dec 6 2026): play the site as a platformer, or
 * just see it. Over the scrolling home and under the logo intro, so it's what
 * the intro lifts off. The stick figure runs while the game's button is hovered
 * or focused. Escape picks the site.
 */
export default function ModeChooser({ onReady }: { onReady: () => void }) {
  const [eager, setEager] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // Get the game while they decide, so "Sure" starts at once.
  useEffect(onReady, [onReady])

  useEffect(() => {
    box.current?.focus({ preventScroll: true })
    const { overflow } = document.documentElement.style
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = overflow
    }
  }, [])

  return (
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mode-title"
      tabIndex={-1}
      className="mode-chooser"
      onKeyDown={(event) => event.key === 'Escape' && setHomeMode('site')}
    >
      <Runner running={eager} />
      <h2 id="mode-title">Want to play a game?</h2>
      <p>You can run and jump through my site as a stick figure, or just scroll through it.</p>
      <div className="mode-chooser-actions">
        <Button
          variant="secondary"
          size="lg"
          onClick={() => setHomeMode('game')}
          onMouseEnter={() => setEager(true)}
          onMouseLeave={() => setEager(false)}
          onFocus={() => setEager(true)}
          onBlur={() => setEager(false)}
        >
          Sure, I’ll play
        </Button>
        <Button variant="ghost" size="lg" onClick={() => setHomeMode('site')}>
          Just show me the site
        </Button>
      </div>
    </div>
  )
}

/** The game's figure on a strip of the texture, the strip rolling under it as it runs. */
function Runner({ running }: { running: boolean }) {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const moving = running && !still
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    if (!moving) return
    const timer = setInterval(() => setFrame((f) => f + 1), FRAME)
    return () => clearInterval(timer)
  }, [moving])

  const body = figure(moving ? 'run' : 'idle', frame % RUN_FRAMES)
  // The ground is 8 tiles of 10 squares; it rolls 4 squares a frame and wraps.
  const roll = (frame * 4) % (GROUND.length * 10)
  return (
    <svg aria-hidden width={240} height={4 * (FIGURE_ROWS + 10)} viewBox={`-30 0 60 ${FIGURE_ROWS + 10}`} shapeRendering="crispEdges">
      <path d={cellsPath(body.ink)} fill="var(--color-text-primary)" />
      {[0, 1].flatMap((lap) =>
        GROUND.map((d, i) => (
          <g key={`${lap}-${i}`} transform={`translate(${-30 + (lap * GROUND.length + i) * 10 - roll} ${FIGURE_ROWS}) scale(0.5)`}>
            <rect x={1} y={1} width={18} height={18} fill={COLORS[(i * 3) % COLORS.length]} />
            <path d={d} transform="translate(2 2)" fill="var(--color-bg-primary)" />
          </g>
        )),
      )}
    </svg>
  )
}
