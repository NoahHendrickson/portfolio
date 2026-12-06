import { getTheme, subscribeToTheme } from '../theme'
import {
  BALL_SPANS,
  BALL_SQUARES,
  ballSkin,
  cellSprite,
  COLORS,
  figure,
  GLYPHS,
  hash,
  RUN_FRAMES,
  SQUARE,
  type Figure,
  type Pose,
} from './art'
import type { Rules } from './difficulty'
import { DEPTH, isSolid, MIDDLE, TILE, type Hint, type Shooter, type ShotKind, type World, type Zone } from './level'
import { HALF_W, HEIGHT, newRunner, STEP, stepRunner, type Input } from './physics'

/*
  The game itself, apart from React: one canvas over the window draws the
  ground, shots and the runner, and the page's own sections ride a DOM
  layer moved to match (`layer`). Lengths are world px (y up from the ground)
  until they're drawn; `scale` turns them into the window's.
*/
/* What comes at you, at Hard; `Rules` eases it off from there. */

/** Between a tile's shots (s), and how long it flashes before one. */
const EVERY: Record<ShotKind, number> = { s: 1.8, a: 2.3, b: 2.4, g: 2, r: 1.9 }
const WARN = 0.45
/** A tile only shoots at a runner this close (world px, across then up and down), and never point-blank. */
const RANGE = 760
const RANGE_Y = 300
const POINT_BLANK = 100
const SPEED = 330
const AIM_SPEED = 300
const LOB = { vx: 260, vy: 600, bounce: 560 }
const GRAVITY = 1500
/** How high a ball leaps out of a hole, from the pit's floor. */
const LEAP = Math.sqrt(2 * GRAVITY * 370)
const DROP = 360
/** Between stops, a ball also weaves in from the window's far edge this often (s), quicker the further out you are. */
const EDGE_EVERY: [near: number, far: number] = [3.2, 1.9]
const EDGE_WARN = 0.7
const EDGE_SPEED = 290
const EDGE_WEAVE = 34
const BALL_LIFE = 7
const BALL_R = (BALL_SQUARES * SQUARE) / 2
/** Smaller than the ball looks, so a near miss misses. */
const HIT_R = BALL_R * 0.72
/** A trail is dropped on a grid this coarse (world px), like the texture's own cells. */
const TRAIL = 16

/** Blinking and unhittable after losing a life (s), and how long the knock takes the controls. */
const SAFE_FOR = 1.4
const KNOCK_FOR = 0.3
/** The pause before the last life's loss puts the runner back in the middle. */
const DOWN_FOR = 1
/** A door's burst, before its project opens (s). */
const ENTER_FOR = 0.5
/** The runner climbs to here before the view starts to follow (world px). */
const CLIMB_VIEW = 290
/** How strong the figures that show a move are, and how long they take to go once you've done it (s). */
const GHOST = 0.32
const GHOST_FADE = 0.4

type Ball = {
  x: number
  y: number
  vx: number
  vy: number
  kind: ShotKind | 'edge'
  /** An edge ball weaves about this height. */
  mid: number
  turn: number
  life: number
  skin: number
  trail: string
}
/** A cell of the texture left behind a ball: a tile, then its bare glyph, then a speck, then gone. */
type Crumb = { x: number; y: number; life: number; full: number; glyph: number; color: string }
type Bit = { x: number; y: number; vx: number; vy: number; life: number; glyph: number; color: string }

export type GameEvents = {
  /** The stop the runner is in (or null between them). */
  onZone: (id: string | null) => void
  onLives: (lives: number) => void
  /** All three lives went. */
  onDown: () => void
  /** The runner went through a stop's door. */
  onDoor: (id: string) => void
  /** Where the runner is along the world, as zone index and the share of the way to the next. */
  onProgress: (at: number) => void
}

export type Game = {
  setWorld: (world: World, scale: number) => void
  setFound: (found: ReadonlySet<string>) => void
  setCalm: (calm: boolean) => void
  /** Changes the difficulty, with a full set of hearts. */
  setRules: (rules: Rules) => void
  goTo: (id: string) => void
  key: (which: 'left' | 'right' | 'jump', down: boolean) => void
  releaseKeys: () => void
  stop: () => void
}

export function startGame(canvas: HTMLCanvasElement, layer: HTMLElement, startAt: string, startRules: Rules, events: GameEvents): Game {
  const ctx = canvas.getContext('2d')!
  let world: World | null = null
  let scale = 1
  let dpr = 1
  let found: ReadonlySet<string> = new Set()
  let calm = false

  let runner = newRunner(0)
  const input: Input = { left: false, right: false, jump: false, pressed: false }
  let rules = startRules
  let lives = rules.lives
  let safe = 0
  let knock = 0
  let down = 0
  let footing = 0
  let zone: string | null = null
  let camera = 0
  let lift = 0
  let entering = 0
  let edge = 0
  let edgeShot: { y: number; side: number } | null = null
  let distance = 0
  let clock = 0
  let balls: Ball[] = []
  let bits: Bit[] = []
  let crumbs: Crumb[] = []
  /** What's left of each move's ghost: 1 until it's been done once, then down to 0. */
  const ghosts: Record<Hint['move'], number> = { hole: 1, wall: 1 }
  const learned: Record<Hint['move'], boolean> = { hole: false, wall: false }

  let ink = '#000'
  let page = '#fff'
  let skins: HTMLCanvasElement[] = []
  const sprites = new Map<string, HTMLCanvasElement>()

  const readColors = () => {
    const style = getComputedStyle(document.documentElement)
    ink = style.getPropertyValue('--color-text-primary').trim()
    page = style.getPropertyValue('--color-bg-primary').trim()
    sprites.clear()
    const size = Math.round(BALL_R * 2 * 1.45 * scale * dpr)
    // Dark between the cells in both themes, so a ball reads as one solid thing.
    const ground = getTheme() === 'dark' ? '#000' : ink
    skins = Array.from({ length: 4 }, () => ballSkin(size, ground))
  }

  const sprite = (glyph: number, color: string, size: number, bare = false) => {
    const key = `${glyph} ${color} ${size} ${bare}`
    let cell = sprites.get(key)
    if (!cell) sprites.set(key, (cell = cellSprite(glyph, color, size, bare)))
    return cell
  }

  const zoneAt = (x: number) => world?.zones.find((z) => x >= z.x0 && x < z.x1)

  /** In a stop the camera eases onto its section's middle (or its tower's), so it sits still while you move about in it. */
  const cameraFor = (x: number) => {
    const z = zoneAt(x)
    if (!z) return x
    const [from, to] = x < z.contentX1 ? [z.x0, z.contentX1] : [z.contentX1, z.x1]
    const half = (to - from) / 2
    return from + half + half * ((x - from - half) / half) ** 3
  }

  /** Stops are safe, apart from up inside a tower. */
  const isSafe = (x: number, y: number) => {
    const z = zoneAt(x)
    return !!z && !(z.tower && x > z.tower.x0 && x < z.tower.x1 && y > TILE * 2.5)
  }

  const burst = (x: number, y: number, count = 10) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 80 + Math.random() * 260
      bits.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 140,
        life: 0.4 + Math.random() * 0.4,
        glyph: Math.floor(Math.random() * GLYPHS.length),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      })
    }
  }

  const place = (x: number, y = 0) => {
    const dir = runner.dir
    runner = newRunner(x, y)
    runner.dir = dir
    footing = x
  }

  const goTo = (id: string) => {
    const z = world?.zones.find((other) => other.id === id) ?? world?.zones.find((other) => other.id === MIDDLE)
    if (!z) return
    place((z.x0 + z.contentX1) / 2)
    camera = runner.x
    lift = 0
    balls = []
    crumbs = []
    edgeShot = null
    entering = 0
    down = 0
    safe = 0
    knock = 0
  }

  const loseLife = () => {
    lives -= 1
    events.onLives(lives)
    if (lives > 0) return true
    down = DOWN_FOR
    burst(runner.x, Math.max(0, runner.y) + HEIGHT / 2, 26)
    events.onDown()
    return false
  }

  const random = (count: number) => Math.floor(Math.random() * count)

  /** The way a wall tile would shoot at the runner, or 0 if that side of it is blocked. */
  const facing = (w: World, shooter: Shooter) => {
    const way = runner.x < shooter.x ? -1 : 1
    return isSolid(w.at(Math.floor(shooter.x / TILE) + way, Math.floor(shooter.y / TILE))) ? 0 : way
  }

  /** Whether a tile shoots at all at this difficulty: always the same ones. */
  const isArmed = (shooter: Shooter) => (hash(shooter.index, 7) % 1000) / 1000 < rules.armed

  /** Whether a tile has the runner in its sights. */
  const live = (w: World, shooter: Shooter) => {
    if (calm || down || entering || !isArmed(shooter)) return false
    // A tower's walls leave you alone until you're up inside it, and the stretches' while you're in a stop.
    if (shooter.tower ? isSafe(runner.x, runner.y) : !!zoneAt(runner.x)) return false
    const dx = Math.abs(runner.x - shooter.x)
    const dy = Math.abs(runner.y + HEIGHT / 2 - shooter.y)
    if (dx > RANGE) return false
    if (shooter.kind === 'g' || shooter.kind === 'r') return true
    return dy < RANGE_Y && Math.hypot(dx, dy) > POINT_BLANK && facing(w, shooter) !== 0
  }

  /** How long until a tile's next shot (s). */
  const next = (shooter: Shooter) => {
    const every = EVERY[shooter.kind] * rules.wait
    return every - ((clock + shooter.index * 0.77) % every)
  }

  /** The top of the window, in world px. */
  const ceiling = () => canvas.height / (scale * dpr) - DEPTH * TILE + lift

  const launch = (kind: Ball['kind'], x: number, y: number, vx: number, vy: number) =>
    balls.push({ kind, x, y, vx, vy, mid: y, turn: 0, life: BALL_LIFE, skin: random(skins.length), trail: '' })

  const shoot = (w: World, shooter: Shooter) => {
    const { kind, x, y } = shooter
    if (kind === 'g') return launch(kind, x, -DEPTH * TILE - BALL_R, 0, LEAP)
    if (kind === 'r') return launch(kind, x, ceiling() + BALL_R, 0, -DROP * rules.speed)
    const way = facing(w, shooter)
    const ox = x + way * (TILE / 2 + BALL_R)
    if (kind === 's') return launch(kind, ox, y, way * SPEED * rules.speed, 0)
    if (kind === 'b') return launch(kind, ox, y + 8, way * LOB.vx * rules.speed, LOB.vy)
    const dx = runner.x - ox
    const dy = runner.y + HEIGHT / 2 - y
    const speed = (AIM_SPEED * rules.speed) / (Math.hypot(dx, dy) || 1)
    launch(kind, ox, y, dx * speed, dy * speed)
  }

  /** The balls that weave in from the window's edge while you're out between stops. */
  const stepEdge = (w: World, dt: number) => {
    if (calm || down || entering || !rules.edge || zoneAt(runner.x)) {
      edge = 0
      edgeShot = null
      return
    }
    edge += dt
    const middle = (w.zones.find((z) => z.id === MIDDLE)!.x0 + w.zones.find((z) => z.id === MIDDLE)!.x1) / 2
    const out = Math.min(1, Math.abs(runner.x - middle) / (w.width * 0.5))
    const every = (EDGE_EVERY[0] + (EDGE_EVERY[1] - EDGE_EVERY[0]) * out) * rules.edge
    // From the side away from the middle, at the height the runner was when its warning came up.
    if (!edgeShot && edge > every - EDGE_WARN) {
      edgeShot = { y: Math.max(BALL_R + 4, runner.y + HEIGHT / 2), side: runner.x > middle ? 1 : -1 }
    }
    if (!edgeShot || edge < every) return
    const half = canvas.width / (scale * dpr) / 2
    launch('edge', camera + edgeShot.side * (half + BALL_R), edgeShot.y, -edgeShot.side * EDGE_SPEED * rules.speed, 0)
    edge = 0
    edgeShot = null
  }

  const dropCrumbs = (ball: Ball) => {
    const gx = Math.floor(ball.x / TRAIL)
    const gy = Math.floor(ball.y / TRAIL)
    const key = `${gx} ${gy}`
    if (key === ball.trail) return
    ball.trail = key
    const across = Math.abs(ball.vx) > Math.abs(ball.vy)
    for (const side of [0, -1, 1]) {
      if (side && Math.random() > 0.45) continue
      // The middle of the trail lasts longest, so it thins to a point.
      const full = (side ? 0.2 : 0.35) + Math.random() * (side ? 0.3 : 0.45)
      crumbs.push({
        x: (gx + (across ? 0 : side) + 0.5) * TRAIL,
        y: (gy + (across ? side : 0) + 0.5) * TRAIL,
        life: full,
        full,
        glyph: random(GLYPHS.length),
        color: COLORS[random(COLORS.length)],
      })
    }
  }

  const stepBalls = (w: World, dt: number) => {
    for (const shooter of w.shooters) {
      if (next(shooter) <= dt && live(w, shooter)) shoot(w, shooter)
    }
    stepEdge(w, dt)
    crumbs = crumbs.filter((crumb) => (crumb.life -= dt) > 0)
    balls = balls.filter((ball) => {
      ball.life -= dt
      ball.turn += ((ball.vx || ball.vy) * dt) / BALL_R
      ball.x += ball.vx * dt
      ball.y += ball.vy * dt
      if (ball.kind === 'edge') ball.y = Math.max(BALL_R, ball.mid + Math.sin((BALL_LIFE - ball.life) * 4.5) * EDGE_WEAVE)
      if (ball.kind === 'g' || ball.kind === 'b') ball.vy -= GRAVITY * dt
      if (ball.kind === 'b') {
        const row = Math.floor((ball.y - BALL_R) / TILE)
        if (ball.vy < 0 && ball.y > 0 && isSolid(w.at(Math.floor(ball.x / TILE), row))) {
          ball.y = (row + 1) * TILE + BALL_R
          ball.vy = LOB.bounce
        }
      }
      dropCrumbs(ball)
      if (ball.vy < 0 && ball.y < -DEPTH * TILE - 60) return false
      // Edge balls and the ones out of the holes go through walls; the rest burst on them.
      const along = Math.hypot(ball.vx, ball.vy) || 1
      const ahead = w.at(
        Math.floor((ball.x + (ball.kind === 'b' ? Math.sign(ball.vx) : ball.vx / along) * BALL_R) / TILE),
        Math.floor((ball.y + (ball.kind === 'b' ? 0 : ball.vy / along) * BALL_R) / TILE),
      )
      const stopped = ball.kind !== 'edge' && ball.kind !== 'g' && isSolid(ahead)
      if (ball.life <= 0 || stopped || isSafe(ball.x, ball.y)) {
        burst(ball.x, ball.y, 7)
        return false
      }
      if (down || entering || safe > 0) return true
      const dx = ball.x - Math.max(runner.x - HALF_W, Math.min(runner.x + HALF_W, ball.x))
      const dy = ball.y - Math.max(runner.y + 4, Math.min(runner.y + HEIGHT - 4, ball.y))
      if (dx * dx + dy * dy > HIT_R * HIT_R) return true
      burst(ball.x, ball.y, 14)
      safe = SAFE_FOR
      if (loseLife()) {
        knock = KNOCK_FOR
        runner.vx = (Math.sign(ball.vx) || -runner.dir) * 260
        runner.vy = 380
        runner.lock = 0
        runner.grounded = false
        runner.jumping = false
      }
      return false
    })
  }

  const NO_INPUT: Input = { left: false, right: false, jump: false, pressed: false }
  const step = (w: World, dt: number) => {
    clock += dt
    safe = Math.max(0, safe - dt)
    knock = Math.max(0, knock - dt)
    bits = bits.filter((bit) => {
      bit.life -= dt
      bit.vy -= 900 * dt
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
      return bit.life > 0
    })
    for (const move of ['hole', 'wall'] as const) {
      if (learned[move]) ghosts[move] = Math.max(0, ghosts[move] - dt / GHOST_FADE)
    }
    stepBalls(w, dt)
    if (down > 0) {
      down = Math.max(0, down - dt)
      if (down > 0) return
      lives = rules.lives
      events.onLives(lives)
      goTo(MIDDLE)
      return
    }
    if (entering > 0) {
      entering = Math.max(0, entering - dt)
      if (!entering && zone) {
        events.onDoor(zone)
        goTo(zone)
      }
      return
    }
    const before = runner.x
    if (knock > 0) {
      // Thrown: keep the knock's own speed rather than braking in the air.
      const vx = runner.vx
      const dir = runner.dir
      stepRunner(runner, { ...NO_INPUT, left: vx < 0, right: vx > 0 }, w, dt)
      runner.dir = dir
    } else {
      stepRunner(runner, input, w, dt)
    }
    input.pressed = false
    distance += Math.abs(runner.x - before)

    const tower = zoneAt(runner.x)?.tower
    if (tower && runner.grounded && runner.y === tower.doorY && Math.abs(runner.x - tower.doorX) < 20) {
      entering = ENTER_FOR
      balls = []
      burst(tower.doorX, tower.doorY + HEIGHT / 2, 60)
    }

    for (const hint of w.hints) {
      if (runner.grounded && (runner.x - hint.past) * hint.dir > 0 && (runner.x - hint.past) * hint.dir < TILE * 6) learned[hint.move] = true
    }

    // The last spot with ground well under both feet, which a fall goes back to.
    const col = Math.floor(runner.x / TILE)
    if (runner.grounded && runner.y === 0 && [-1, 0, 1].every((i) => isSolid(w.at(col + i, -1)) && !isSolid(w.at(col + i, 0)))) {
      footing = runner.x
    }
    if (runner.y < -DEPTH * TILE - HEIGHT) {
      if (!rules.holesHurt || loseLife()) {
        place(footing)
        safe = SAFE_FOR
      }
    }
  }

  const report = (w: World) => {
    const z = zoneAt(runner.x)
    // A few steps in, so clipping a stop's edge doesn't open it.
    const inside = z && runner.x > z.x0 + TILE && runner.x < z.x1 - TILE ? z.id : null
    if (inside !== zone && !down) {
      // Coming in off a stretch fills the hearts: three hits is what you get from one stop to the next.
      if (inside && lives < rules.lives) {
        lives = rules.lives
        events.onLives(lives)
      }
      zone = inside
      events.onZone(zone)
    }
    const centre = (other: Zone) => (other.x0 + other.contentX1) / 2
    let i = 0
    while (i < w.zones.length - 2 && runner.x > centre(w.zones[i + 1])) i++
    const share = (runner.x - centre(w.zones[i])) / (centre(w.zones[i + 1]) - centre(w.zones[i]))
    events.onProgress(Math.max(0, Math.min(w.zones.length - 1, i + share)))
  }

  /* ---------------------------------------------------------------- draw -- */

  /** The stick figure with its feet at `ox`, `oy`. A `ghost` is its lines alone, faint. */
  const drawFigure = (body: Figure, ox: number, oy: number, dir: 1 | -1, q: number, ghost = 0) => {
    const cell = (x: number, y: number, grow: number) =>
      ctx.fillRect(
        Math.round(ox + ((dir > 0 ? x : -x) - 0.5) * q) - grow,
        Math.round(oy - (17 - y) * q) - grow,
        Math.ceil(q) + grow * 2,
        Math.ceil(q) + grow * 2,
      )
    if (ghost) {
      ctx.globalAlpha = ghost
      ctx.fillStyle = ink
      // Each square once: where two limbs share one, it would come out darker.
      new Map(body.ink.map((at) => [at.join(), at])).forEach(([x, y]) => cell(x, y, 0))
      ctx.globalAlpha = 1
      return
    }
    // A rim in the page's color keeps the figure readable over a section it jumps in front of.
    ctx.fillStyle = page
    body.ink.forEach(([x, y]) => cell(x, y, Math.round(q / 2)))
    body.face.forEach(([x, y]) => cell(x, y, 0))
    ctx.fillStyle = ink
    body.ink.forEach(([x, y]) => cell(x, y, 0))
  }

  const draw = (w: World) => {
    const k = scale * dpr
    const width = canvas.width
    const height = canvas.height
    const floor = height - DEPTH * TILE * k + Math.round(lift * k)
    const left = Math.round(camera * k - width / 2)
    const sx = (x: number) => Math.round(x * k) - left
    const sy = (y: number) => Math.round(floor - y * k)
    layer.style.transform = `translate3d(${-left / dpr}px, ${Math.round(lift * k) / dpr}px, 0)`
    ctx.clearRect(0, 0, width, height)

    const size = TILE * k
    const c0 = Math.floor(left / size)
    const c1 = Math.ceil((left + width) / size)
    const bottom = Math.max(-DEPTH, Math.floor((floor - height) / size))
    const rows = Math.ceil(floor / size)
    // Only the tiles that shoot at this difficulty are colored.
    const tileOf = (shooter: Shooter) => `${Math.floor(shooter.x / TILE)} ${Math.floor(shooter.y / TILE)}`
    const armedTiles = new Set(w.shooters.filter(isArmed).map(tileOf))
    // A wall tile about to shoot: it flashes through the colors and shakes.
    const hot = new Set(
      w.shooters
        .filter((shooter) => 'sab'.includes(shooter.kind) && next(shooter) < WARN * rules.warn && live(w, shooter))
        .map(tileOf),
    )
    const beat = Math.floor(clock * 16)
    for (let c = c0; c <= c1; c++) {
      const z = zoneAt((c + 0.5) * TILE)
      const lit = z && (z.id === MIDDLE || found.has(z.id))
      for (let row = bottom; row < rows; row++) {
        const ch = w.at(c, row)
        if (ch === '=') {
          ctx.fillStyle = ink
          ctx.fillRect(sx(c * TILE), sy((row + 1) * TILE), Math.ceil(size), Math.round(3 * SQUARE * k))
        } else if (isSolid(ch)) {
          const armed = ch !== '#' && armedTiles.has(`${c} ${row}`)
          const firing = armed && hot.has(`${c} ${row}`)
          const h = firing ? hash(c + beat, row) : hash(c, row)
          // A stop you've found lights its ground up in the texture's colors.
          const color = (lit && row === -1) || armed ? COLORS[h % COLORS.length] : ink
          // The ground fades out under its top row.
          ctx.globalAlpha = row === -2 ? 0.22 : row < -2 ? 0.1 : 1
          ctx.drawImage(sprite((h >>> 8) % GLYPHS.length, color, Math.round(size)), sx(c * TILE + (firing ? (beat % 2) * 4 - 2 : 0)), sy((row + 1) * TILE))
          ctx.globalAlpha = 1
        }
      }
    }

    const q = SQUARE * k
    const stamp = (x: number, y: number, units: number, seed: number, bare = false) => {
      const cell = sprite((seed >>> 8) % GLYPHS.length, COLORS[seed % COLORS.length], Math.round(units * k), bare)
      ctx.drawImage(cell, sx(x) - Math.round(cell.width / 2), sy(y) - Math.round(cell.height / 2))
    }

    // Each tower's door: a frame of the texture, always turning over, round a dark way in.
    for (const z of w.zones) {
      if (!z.tower) continue
      const { doorX, doorY } = z.tower
      if (Math.abs(sx(doorX) - width / 2) > width / 2 + size * 3) continue
      ctx.fillStyle = ink
      ctx.fillRect(sx(doorX - 30), sy(doorY + 90), Math.round(60 * k), Math.round(90 * k))
      for (let y = 0; y < 5; y++) {
        for (const x of y === 4 ? [-2, -1, 0, 1, 2] : [-2, 2]) {
          stamp(doorX + x * 20, doorY + 10 + y * 20, 20, hash(x + Math.floor(clock * 3 + hash(x, y) % 7), y))
        }
      }
    }

    // What's about to come out of the holes, the sky and the window's edge.
    for (const shooter of w.shooters) {
      if (shooter.kind !== 'g' && shooter.kind !== 'r') continue
      if (next(shooter) > WARN * rules.warn || beat % 2 || !live(w, shooter)) continue
      stamp(shooter.x, shooter.kind === 'g' ? -24 : ceiling() - 100, 28, hash(beat, shooter.index), true)
    }
    if (edgeShot && beat % 2) {
      const half = width / k / 2
      stamp(camera + edgeShot.side * (half - 24), edgeShot.y, 36, hash(beat, 1))
    }

    for (const hint of w.hints) {
      if (!ghosts[hint.move]) continue
      drawFigure(figure(hint.move === 'hole' ? 'jump' : 'wall'), sx(hint.x), sy(hint.y), hint.dir, q, GHOST * ghosts[hint.move])
    }

    for (const crumb of crumbs) {
      const left = crumb.life / crumb.full
      const cell = sprite(crumb.glyph, crumb.color, Math.round((left > 0.2 ? TRAIL : TRAIL / 2) * k), left < 0.55 && left > 0.2)
      ctx.drawImage(cell, sx(crumb.x) - Math.round(cell.width / 2), sy(crumb.y) - Math.round(cell.height / 2))
    }

    for (const ball of balls) {
      const skin = skins[ball.skin]
      const x = sx(ball.x) - Math.round(BALL_R * k)
      const y = sy(ball.y) - Math.round(BALL_R * k)
      ctx.save()
      ctx.beginPath()
      BALL_SPANS.forEach(([from, to], row) => ctx.rect(x + from * q, y + row * q, (to - from) * q, q))
      ctx.clip()
      ctx.translate(sx(ball.x), sy(ball.y))
      // Turned in eighths, so it ticks over like the rest of the pixel art.
      ctx.rotate((Math.round(ball.turn / (Math.PI / 4)) * Math.PI) / 4)
      ctx.drawImage(skin, -skin.width / 2, -skin.height / 2)
      ctx.restore()
    }

    for (const bit of bits) {
      const cell = sprite(bit.glyph, bit.color, Math.round(16 * k))
      ctx.globalAlpha = Math.min(1, bit.life * 4)
      ctx.drawImage(cell, sx(bit.x) - cell.width / 2, sy(bit.y) - cell.height / 2)
    }
    ctx.globalAlpha = 1

    if (down > 0 || entering > 0 || (safe > 0 && Math.floor(safe * 11) % 2 === 1)) return
    const pose: Pose =
      knock > 0 ? 'hit' : runner.sliding ? 'wall' : !runner.grounded ? (runner.vy > 0 ? 'jump' : 'fall') : Math.abs(runner.vx) > 30 ? 'run' : 'idle'
    const body = figure(pose, Math.floor(distance / 17) % RUN_FRAMES, clock % 3.2 < 0.13)
    drawFigure(body, sx(runner.x), sy(runner.y), runner.dir, q)
  }

  let frame = 0
  let last = performance.now()
  let owed = 0
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (!world) return
    owed += dt
    while (owed >= STEP) {
      step(world, STEP)
      owed -= STEP
    }
    camera += (cameraFor(runner.x) - camera) * (1 - Math.exp(-9 * dt))
    const climbing = Math.max(0, runner.y - CLIMB_VIEW)
    lift += (climbing - lift) * (1 - Math.exp(-7 * dt))
    if (climbing === 0 && lift < 0.5) lift = 0
    report(world)
    draw(world)
  }
  frame = requestAnimationFrame(tick)
  const stopTheme = subscribeToTheme(readColors)

  return {
    setWorld(next, nextScale) {
      const previous = world
      const at = previous && zoneAt(runner.x)
      const behind = previous?.zones.filter((z) => z.x1 <= runner.x).pop()
      const past = behind ? runner.x - behind.x1 : 0
      world = next
      scale = nextScale
      dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(window.innerWidth * dpr)
      canvas.height = Math.round(window.innerHeight * dpr)
      readColors()
      balls = []
      if (!previous) goTo(startAt)
      else if (at || !behind) goTo(at?.id ?? MIDDLE)
      else {
        // Between stops: the stretches don't change size, only the stops do.
        place(next.zones.find((z) => z.id === behind.id)!.x1 + past, Math.max(0, runner.y))
        camera = runner.x
        safe = SAFE_FOR
      }
    },
    setFound: (next) => {
      found = next
      // Getting to any stop took a jump over a hole, and to any but Hi a climb.
      if (found.size) learned.hole = true
      if ([...found].some((id) => id !== 'hi')) learned.wall = true
    },
    setCalm: (next) => {
      calm = next
      if (!calm) return
      balls.forEach((ball) => burst(ball.x, ball.y))
      balls = []
    },
    setRules: (next) => {
      rules = next
      lives = rules.lives
      balls = []
      edgeShot = null
      events.onLives(lives)
    },
    goTo: (id) => {
      burst(runner.x, runner.y + HEIGHT / 2)
      if (lives <= 0) {
        lives = rules.lives
        events.onLives(lives)
      }
      goTo(id)
    },
    key(which, isDown) {
      if (which === 'jump' && isDown && !input.jump) input.pressed = true
      input[which] = isDown
    },
    releaseKeys: () => {
      input.left = input.right = input.jump = input.pressed = false
    },
    stop() {
      cancelAnimationFrame(frame)
      stopTheme()
    },
  }
}
