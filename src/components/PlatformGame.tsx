import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import Button from '../design-system/Button'
import { color, space } from '../design-system/tokens'
import { DIFFICULTIES, loadDifficulty, saveDifficulty, type Difficulty } from '../game/difficulty'
import { startGame, type DoorNode, type Game, type StopNode } from '../game/engine'
import { buildWorld, DEPTH, MIDDLE, TILE } from '../game/level'
import { PROGRESS_KEY, setHomeMode } from '../homeMode'
import { useTexturePaused } from '../hooks/useTexturePaused'
import { navigate } from '../navigation'
import { HEART_ROWS, pixelPath } from '../pixelFaces'
import { decodeImage } from '../decodeImage'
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
  page round it. The sections are real DOM the game moves one by one, so their
  links, popovers and text work as they do on the site; the ones out of view
  wait just under the window, already drawn, so going to one never stutters.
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

/** Schedules work during an idle window so background warming stays off active frames. */
function runIdle(fn: () => void, timeout = 300): () => void {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(fn, { timeout })
    return () => cancelIdleCallback(id)
  }
  const id = window.setTimeout(fn, 32)
  return () => clearTimeout(id)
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
  const marker = useRef<HTMLSpanElement>(null)
  const game = useRef<Game | null>(null)
  const stopEls = useRef(new Map<string, HTMLElement>())
  const doorEls = useRef(new Map<string, HTMLElement>())
  const warmed = useRef(new Set<string>())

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

  const stopById = useMemo(() => new Map(stops.map((stop) => [stop.id, stop])), [stops])

  const warmStop = useCallback((id: string): Promise<void> => {
    if (warmed.current.has(id)) return Promise.resolve()
    warmed.current.add(id)
    const el = stopEls.current.get(id)
    if (!el) return Promise.resolve()
    const imgs = Array.from(el.querySelectorAll('img'))
    if (!imgs.length) return Promise.resolve()
    return Promise.all(imgs.map(decodeImage)).then(() => {})
  }, [])

  const registerStop = useCallback((id: string, el: HTMLElement | null) => {
    if (el) stopEls.current.set(id, el)
    else stopEls.current.delete(id)
  }, [])

  const registerDoor = useCallback((id: string, el: HTMLElement | null) => {
    if (el) doorEls.current.set(id, el)
    else doorEls.current.delete(id)
  }, [])

  // A layout effect, like the world's below it, which needs the game to be there.
  useLayoutEffect(() => {
    const running = startGame(canvas.current!, start.at, startRules, {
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
        const { stops: curStops, found: curFound } = latest.current
        const href = curStops.find((stop) => stop.id === id)?.href
        if (!href) return
        saveProgress({ at: id, found: curFound, opened: [...new Set([...start.opened, id])] })
        navigate(href)
      },
      onProgress: (at) => {
        const el = marker.current
        if (!el) return
        const dpr = window.devicePixelRatio || 1
        const px = Math.round(at * 28 * dpr) / dpr
        el.style.transform = `translate3d(${px}px, 0, 0)`
      },
      onApproach: (id) => {
        void warmStop(id)
      },
      onEntering: (id) => {
        const href = latest.current.stops.find((stop) => stop.id === id)?.href
        if (href) void prefetchRoute(href)
      },
    })
    game.current = running
    return () => {
      running.stop()
      game.current = null
    }
  }, [start, startRules, warmStop])

  useLayoutEffect(() => {
    const stopNodes: StopNode[] = []
    const doorNodes: DoorNode[] = []
    for (const z of world.zones) {
      const el = stopEls.current.get(z.id)
      if (el) {
        stopNodes.push({
          id: z.id,
          el,
          worldX: ((z.x0 + z.contentX1) / 2) * scale - stopWidth / 2,
          width: stopWidth,
        })
      }
      if (z.tower) {
        const doorEl = doorEls.current.get(z.id)
        if (doorEl) {
          doorNodes.push({
            id: z.id,
            el: doorEl,
            worldX: z.tower.doorX * scale,
            worldY: h - (DEPTH * TILE + z.tower.doorY + 112) * scale,
          })
        }
      }
    }
    game.current?.setWorld(world, scale, stopNodes, doorNodes)
  }, [world, scale, stopWidth, w, h])
  useEffect(() => game.current?.setCalm(calm), [calm])

  // Preload and decode stop mockups in the background from nearest to farthest, so stops never decode on arrival.
  useEffect(() => {
    let live = true
    let cancelIdle: (() => void) | null = null
    let timer = 0
    const startIdx = Math.max(0, world.zones.findIndex((z) => z.id === start.at))
    const queue = world.zones
      .map((z, i) => ({ id: z.id, dist: Math.abs(i - startIdx) }))
      .sort((a, b) => a.dist - b.dist)
      .map((item) => item.id)

    let cursor = 0
    const step = () => {
      if (!live || cursor >= queue.length) return
      const id = queue[cursor++]
      void warmStop(id).then(() => {
        if (!live) return
        timer = window.setTimeout(() => {
          if (live) cancelIdle = runIdle(step, 400)
        }, 30)
      })
    }
    timer = window.setTimeout(() => {
      if (live) cancelIdle = runIdle(step, 400)
    }, 150)

    return () => {
      live = false
      clearTimeout(timer)
      cancelIdle?.()
    }
  }, [world, start.at, warmStop])

  // Finding a stop lights its ground; its page's code loads as the runner goes through its door (`onEntering`).
  useEffect(() => {
    latest.current = { stops, found: [...found] }
    game.current?.setFound(found)
  }, [stops, found])
  useEffect(() => {
    if (!zone) return
    saveProgress({ at: zone, found: [...found], opened: start.opened })
  }, [zone, found, start])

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

  const pickDifficulty = useCallback((next: Difficulty) => {
    setDifficulty(next)
    saveDifficulty(next)
    game.current?.setRules(DIFFICULTIES[next])
  }, [])

  const goTo = useCallback((id: string) => {
    void warmStop(id)
    game.current?.goTo(id)
  }, [warmStop])

  return (
    <div className="game" style={{ position: 'fixed', inset: 0, overflow: 'clip', background: color.bg.primary }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {world.zones.map((z) => {
          const stop = stopById.get(z.id)
          return (
            <StopSlot
              key={z.id}
              id={z.id}
              stop={stop}
              active={zone === z.id}
              shown={found.has(z.id)}
              locked={!!z.tower && !opened.has(z.id)}
              width={stopWidth}
              room={room}
              difficulty={stop ? undefined : difficulty}
              onPick={stop ? undefined : pickDifficulty}
              onRegister={registerStop}
            />
          )
        })}
        {world.zones.map(
          (z) =>
            z.tower && (
              <DoorLabel
                key={z.id}
                id={z.id}
                label={stopById.get(z.id)?.label ?? ''}
                onRegister={registerDoor}
              />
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
            const name = stopById.get(z.id)?.label ?? 'The middle'
            return (
              <button
                key={z.id}
                type="button"
                className="game-map-stop"
                data-open={open || undefined}
                data-middle={z.id === MIDDLE || undefined}
                aria-disabled={!open}
                aria-label={open ? `Go to ${name}` : `${name}, not reached yet`}
                onMouseEnter={() => open && void warmStop(z.id)}
                onFocus={() => open && void warmStop(z.id)}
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

const StopSlot = memo(function StopSlot({
  id,
  stop,
  active,
  shown,
  locked,
  width,
  room,
  difficulty,
  onPick,
  onRegister,
}: {
  id: string
  stop?: GameStop
  active: boolean
  shown: boolean
  locked: boolean
  width: number
  room: number
  difficulty?: Difficulty
  onPick?: (next: Difficulty) => void
  onRegister: (id: string, el: HTMLElement | null) => void
}) {
  const ref = useCallback((el: HTMLElement | null) => onRegister(id, el), [id, onRegister])
  return (
    <section
      ref={ref}
      aria-label={stop?.label ?? 'The middle'}
      className="game-stop"
      inert={!active}
      data-stop-active={active || undefined}
      data-locked={locked || undefined}
      style={{
        width,
        height: room,
        pointerEvents: active ? 'auto' : 'none',
      }}
    >
      <Fit room={room}>
        {stop ? (
          <Stop stop={stop} shown={shown} locked={locked} width={width} room={room} />
        ) : (
          <Middle difficulty={difficulty!} onPick={onPick!} />
        )}
      </Fit>
    </section>
  )
})

const DoorLabel = memo(function DoorLabel({
  id,
  label,
  onRegister,
}: {
  id: string
  label: string
  onRegister: (id: string, el: HTMLElement | null) => void
}) {
  const ref = useCallback((el: HTMLSpanElement | null) => onRegister(id, el), [id, onRegister])
  return (
    <span ref={ref} aria-hidden className="game-door-name">
      {label}
    </span>
  )
})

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
