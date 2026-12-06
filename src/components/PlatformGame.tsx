import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import Button from '../design-system/Button'
import { color, space } from '../design-system/tokens'
import { DIFFICULTIES, loadDifficulty, saveDifficulty, type Difficulty } from '../game/difficulty'
import { startGame, type Game } from '../game/engine'
import { buildWorld, DEPTH, MIDDLE, TILE } from '../game/level'
import { PROGRESS_KEY, setHomeMode } from '../homeMode'
import { useTexturePaused } from '../hooks/useTexturePaused'
import { navigate } from '../navigation'
import { HEART_ROWS, pixelPath } from '../pixelFaces'
import { prefetchRoute } from '../routeLoaders'
import { CalmButton } from './ContactButtons'
import LeafMark from './LeafMark'

/*
  The home page as a platformer (Dec 6 2026, an experiment beside the scrolling
  home; `homeMode.ts` picks which): a pixel stick figure starts in the middle
  and runs out to the same sections, over holes and walls and past balls of the
  home texture that come out of them, the sky and the window's edge. A set of
  lives (by difficulty, picked in the middle) from one stop to the next; losing them all goes back to the middle,
  with every stop already found still lit and a click away on the map. A
  project opens through the door at the top of its stop's tower; its links only
  work once you've climbed it.

  The game is `src/game/` (the level, the movement, the drawing); this is the
  page round it. The sections are real DOM on a layer the game slides along, so
  their links, popovers and text work as they do on the site.
*/
export type GameStop = {
  id: string
  label: string
  /** Its headline, lines and body; `shown` flips the headline in. */
  copy: (shown: boolean) => ReactNode
  media: ReactNode
  /** The least height its media needs; a shorter window scales the stop down. */
  mediaHeight?: number
  href?: string
}

/** Room over a stop for the hearts and the map, and under it for the runner. */
const HUD = 76
const HEADROOM = 92
const STOP_MAX = 1320

/** `opened` is the projects whose tower has been climbed. */
type Progress = { at: string; found: string[]; opened: string[] }

function loadProgress(): Progress {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PROGRESS_KEY) ?? '') as Progress
    if (typeof saved.at === 'string' && Array.isArray(saved.found)) return { ...saved, opened: saved.opened ?? [] }
  } catch {
    // Nothing saved, or storage blocked: a fresh run.
  }
  return { at: MIDDLE, found: [], opened: [] }
}

function saveProgress(progress: Progress) {
  try {
    sessionStorage.setItem(PROGRESS_KEY, JSON.stringify(progress))
  } catch {
    // It just won't outlive the page.
  }
}

function useWindowSize() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const read = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  return size
}

/** WASD rather than the arrows (the user's ask), by place on the keyboard, so other layouts keep the shape. */
const KEYS: Record<string, 'left' | 'right' | 'jump'> = {
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'jump',
  Space: 'jump',
}

export default function PlatformGame({ stops }: { stops: GameStop[] }) {
  const { w, h } = useWindowSize()
  const calm = useTexturePaused()
  const canvas = useRef<HTMLCanvasElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const game = useRef<Game | null>(null)

  const [start] = useState(loadProgress)
  const latest = useRef({ stops, found: start.found })
  const [found, setFound] = useState<ReadonlySet<string>>(() => new Set(start.found))
  const [opened] = useState(() => new Set(start.opened))
  const [zone, setZone] = useState<string | null>(null)
  const [startRules] = useState(() => DIFFICULTIES[loadDifficulty()])
  const [difficulty, setDifficulty] = useState(loadDifficulty)
  const rules = DIFFICULTIES[difficulty]
  const [lives, setLives] = useState(rules.lives)
  const [down, setDown] = useState(false)

  // The world's 4px squares land on whole px, and grow with the window's height.
  const scale = Math.max(3, Math.min(7, Math.round(h / 215))) / 4
  const stopWidth = Math.min(w - 2 * 64, STOP_MAX)
  const stopTiles = Math.ceil(stopWidth / scale / TILE) + 4
  const world = useMemo(() => buildWorld(stopTiles), [stopTiles])
  const room = h - DEPTH * TILE * scale - HUD - HEADROOM * scale

  // A layout effect, like the world's below it, which needs the game to be there.
  useLayoutEffect(() => {
    const running = startGame(canvas.current!, layer.current!, start.at, startRules, {
      onZone: (id) => {
        setZone(id)
        if (!id) return
        setDown(false)
        if (id !== MIDDLE) setFound((prev) => (prev.has(id) ? prev : new Set(prev).add(id)))
      },
      onLives: setLives,
      onDown: () => {
        setDown(true)
        setZone(null)
      },
      onDoor: (id) => {
        const { stops, found } = latest.current
        const href = stops.find((stop) => stop.id === id)?.href
        if (!href) return
        saveProgress({ at: id, found, opened: [...new Set([...start.opened, id])] })
        navigate(href)
      },
      onProgress: (at) => marker.current?.style.setProperty('--at', String(at)),
    })
    game.current = running
    return () => {
      running.stop()
      game.current = null
    }
  }, [start, startRules])

  useLayoutEffect(() => {
    game.current?.setWorld(world, scale)
  }, [world, scale, w, h])
  useEffect(() => game.current?.setCalm(calm), [calm])

  // Finding a stop lights its ground and gets its page ready.
  useEffect(() => {
    latest.current = { stops, found: [...found] }
    game.current?.setFound(found)
  }, [stops, found])
  useEffect(() => {
    if (!zone) return
    saveProgress({ at: zone, found: [...found], opened: start.opened })
    const href = stops.find((stop) => stop.id === zone)?.href
    if (href) void prefetchRoute(href)
  }, [zone, found, stops, start])

  // The keys. Anything a section's own control has already used is left alone.
  useEffect(() => {
    const control = () => document.activeElement?.closest<HTMLElement>('a, button') ?? null
    const onDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      if ((event.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]')) return
      const focused = control()
      const key = KEYS[event.code]
      if (!key || (event.code === 'Space' && focused)) return
      event.preventDefault()
      // Running off takes the keys back from whatever was focused.
      focused?.blur()
      game.current?.key(key, true)
    }
    const onUp = (event: KeyboardEvent) => {
      const key = KEYS[event.code]
      if (key) game.current?.key(key, false)
    }
    // A clicked button would keep the focus, and the next jump would press it again.
    const onPointer = () => requestAnimationFrame(() => control()?.blur())
    const release = () => game.current?.releaseKeys()
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('click', onPointer)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('click', onPointer)
      window.removeEventListener('blur', release)
    }
  }, [])

  const pickDifficulty = (next: Difficulty) => {
    setDifficulty(next)
    saveDifficulty(next)
    game.current?.setRules(DIFFICULTIES[next])
  }

  const goTo = useCallback((id: string) => game.current?.goTo(id), [])
  const names = new Map(stops.map((stop) => [stop.id, stop.label]))

  return (
    <div className="game" style={{ position: 'fixed', inset: 0, overflow: 'clip', background: color.bg.primary }}>
      <div ref={layer} style={{ position: 'absolute', top: 0, left: 0, height: '100%', willChange: 'transform' }}>
        {world.zones.map((z) => {
          const stop = stops.find((s) => s.id === z.id)
          const active = zone === z.id
          return (
            <section
              key={z.id}
              aria-label={stop?.label ?? 'The middle'}
              inert={!active}
              data-stop-active={active || undefined}
              data-locked={(z.tower && !opened.has(z.id)) || undefined}
              style={{
                position: 'absolute',
                top: HUD,
                left: ((z.x0 + z.contentX1) / 2) * scale - stopWidth / 2,
                width: stopWidth,
                height: room,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Fit room={room}>
                {stop ? <Stop stop={stop} shown={found.has(stop.id)} locked={!!z.tower && !opened.has(z.id)} width={stopWidth} room={room} /> : <Middle difficulty={difficulty} onPick={pickDifficulty} />}
              </Fit>
            </section>
          )
        })}
        {world.zones.map(
          (z) =>
            z.tower && (
              <span
                key={z.id}
                aria-hidden
                className="game-door-name"
                style={{ left: z.tower.doorX * scale, top: h - (DEPTH * TILE + z.tower.doorY + 112) * scale }}
              >
                {names.get(z.id)}
              </span>
            ),
        )}
      </div>
      <canvas
        ref={canvas}
        role="img"
        aria-label="A pixel stick figure running between the sections of this site"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      />

      <header className="game-hud">
        <span role="img" aria-label={`${lives} of ${rules.lives} lives left`} style={{ display: 'flex', gap: '6px' }}>
          {Array.from({ length: rules.lives }, (_, i) => (
            <Heart key={i} full={i < lives} />
          ))}
        </span>
        <nav aria-label="Map" className="game-map">
          {world.zones.map((z) => {
            const open = z.id === MIDDLE || found.has(z.id)
            const name = names.get(z.id) ?? 'The middle'
            return (
              <button
                key={z.id}
                type="button"
                className="game-map-stop"
                data-open={open || undefined}
                data-middle={z.id === MIDDLE || undefined}
                aria-disabled={!open}
                aria-label={open ? `Go to ${name}` : `${name}, not reached yet`}
                onClick={() => open && goTo(z.id)}
              >
                <span aria-hidden className="game-map-name">
                  {name}
                </span>
              </button>
            )
          })}
          <span ref={marker} aria-hidden className="game-map-marker" />
        </nav>
        <span style={{ display: 'flex', justifyContent: 'flex-end', gap: space.sm }}>
          <CalmButton />
          <Button variant="ghost" onClick={() => setHomeMode('site')}>
            Skip to the site
          </Button>
        </span>
      </header>
      <p role="status" className="game-note" data-shown={down || undefined}>
        {down ? 'Out of hearts. Back to the middle.' : ''}
      </p>
    </div>
  )
}

/** Scales what's in it down to `room` px tall where a short window leaves it less than it needs. */
function Fit({ room, children }: { room: number; children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const fit = () => {
      el.style.zoom = '1'
      el.style.zoom = String(Math.min(1, room / el.offsetHeight))
    }
    fit()
    // Once more when the type is in, since it sets the copy's height.
    let live = true
    void document.fonts?.ready.then(() => live && fit())
    return () => {
      live = false
    }
  }, [room])
  return (
    <div ref={inner} style={{ flexShrink: 0 }}>
      {children}
    </div>
  )
}

function Stop({ stop, shown, locked, width, room }: { stop: GameStop; shown: boolean; locked: boolean; width: number; room: number }) {
  const copy = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {stop.copy(shown)}
      {locked && (
        <p className="game-enter" data-shown={shown || undefined}>
          Climb the tower to get in.
          <ArrowRight size={16} aria-hidden />
        </p>
      )}
    </div>
  )
  if (!stop.media) return copy
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'var(--sh-copy-w) minmax(0, 1fr)',
        alignItems: 'center',
        gap: 'clamp(32px, 4vw, 72px)',
        width,
      }}
    >
      {copy}
      <div
        className="game-media"
        inert={locked}
        data-shown={shown || undefined}
        style={
          {
            height: Math.max(room, stop.mediaHeight ?? 0),
            display: 'grid',
            alignItems: 'center',
            '--sh-float-inset': '0px',
            '--sh-float-max-h': '100cqh',
          } as CSSProperties
        }
      >
        {stop.media}
      </div>
    </div>
  )
}

/** Where a run starts: which way is what, and the keys to run. Jumping and climbing are shown out on the way, by a faint figure doing each. */
function Middle({ difficulty, onPick }: { difficulty: Difficulty; onPick: (next: Difficulty) => void }) {
  return (
    <div className="game-middle">
      <LeafMark size={92} />
      <div className="game-ways">
        <span>
          <ArrowLeft size={20} aria-hidden />
          About me
        </span>
        <span>
          My work
          <ArrowRight size={20} aria-hidden />
        </span>
      </div>
      <p>
        <kbd>A</kbd> <kbd>D</kbd> to run
      </p>
      <div role="group" aria-label="Difficulty" className="game-difficulty">
        {(Object.keys(DIFFICULTIES) as Difficulty[]).map((id) => (
          <button key={id} type="button" aria-pressed={id === difficulty} onClick={() => onPick(id)}>
            {DIFFICULTIES[id].label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Heart({ full }: { full: boolean }) {
  return (
    <svg aria-hidden width={27} height={21} viewBox="0 0 9 7" shapeRendering="crispEdges" className="game-heart" data-full={full || undefined}>
      <path d={pixelPath(HEART_ROWS)} fill="currentColor" />
    </svg>
  )
}
