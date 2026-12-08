import { getTheme, subscribeToTheme } from '../theme'
import {
  BALL_SQUARES,
  ballStrip,
  COLORS,
  figure,
  ghostInk,
  GLYPHS,
  hash,
  RUN_FRAMES,
  SpriteAtlas,
  SQUARE,
  type BallStrip,
  type Figure,
  type Pose,
} from './art'
import type { Rules } from './difficulty'
import { DEPTH, isSolid, MIDDLE, TILE, type Hint, type Shooter, type ShotKind, type World, type Zone } from './level'
import { HALF_W, HEIGHT, newRunner, STEP, stepRunner, type Input } from './physics'

/*
  The game itself, apart from React: one canvas over the window draws the
  ground, shots and the runner, and only the stops and door labels near the
  viewport are positioned and visible on the DOM layer (`StopNode`, `DoorNode`).
  Lengths are world px (y up from the ground) until they're drawn; `scale`
  turns them into the window's.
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
/** CSS px off either side of the window where a stop leaves its parking spot for its place in the world. */
const PRELOAD_MARGIN = 360
const DOOR_MARGIN = 240
const INK_COLOR_IDX = COLORS.length
const QUARTER_PI = Math.PI / 4

const tileKey = (col: number, row: number) => (col << 8) | (row + 16)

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
  trailX: number
  trailY: number
}
/** A cell of the texture left behind a ball: a tile, then its bare glyph, then a speck, then gone. */
type Crumb = { x: number; y: number; life: number; full: number; glyph: number; colorIdx: number }
type Bit = { x: number; y: number; vx: number; vy: number; life: number; glyph: number; colorIdx: number }

export type StopNode = { id: string; el: HTMLElement; worldX: number; width: number }
export type DoorNode = { id: string; el: HTMLElement; worldX: number; worldY: number }

type TrackedStop = StopNode & { lastX: number; lastY: number }
type TrackedDoor = DoorNode & { visible: boolean; lastX: number; lastY: number }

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
  /** Called once when the camera gets within two viewports of a stop, so its images can be warmed early. */
  onApproach?: (id: string) => void
  /** Called when the runner enters a tower's door, 500ms before navigating. */
  onEntering?: (id: string) => void
}

export type Game = {
  setWorld: (world: World, scale: number, stops: StopNode[], doors: DoorNode[]) => void
  setFound: (found: ReadonlySet<string>) => void
  setCalm: (calm: boolean) => void
  /** Changes the difficulty, with a full set of hearts. */
  setRules: (rules: Rules) => void
  goTo: (id: string) => void
  key: (which: 'left' | 'right' | 'jump', down: boolean) => void
  releaseKeys: () => void
  stop: () => void
}

export function startGame(canvas: HTMLCanvasElement, startAt: string, startRules: Rules, events: GameEvents): Game {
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
  const balls: Ball[] = []
  const bits: Bit[] = []
  const crumbs: Crumb[] = []
  /** What's left of each move's ghost: 1 until it's been done once, then down to 0. */
  const ghosts: Record<Hint['move'], number> = { hole: 1, wall: 1 }
  const learned: Record<Hint['move'], boolean> = { hole: false, wall: false }

  let ink = '#000'
  let page = '#fff'
  let strips: BallStrip[] = []
  const atlas = new SpriteAtlas()

  // Precomputed per-world / per-rules lookup tables to avoid per-frame allocations and scans.
  let zoneByCol: (Zone | undefined)[] = []
  let zoneLit = new Uint8Array(0)
  let zoneCenters = new Float64Array(0)
  let middleCenterX = 0
  let armedShooters: Shooter[] = []
  let armedTileSet = new Set<number>()
  const hotSet = new Set<number>()

  let stopNodes: TrackedStop[] = []
  let doorNodes: TrackedDoor[] = []
  const approached = new Set<string>()

  // Dirty-tracking state so idle frames skip DOM writes and full-canvas clears.
  let visualVer = 0
  let lastVisualVer = -1
  let sceneDirty = true
  let lastSceneLeft = NaN
  let lastSceneLift = NaN
  let lastProgressPx = NaN
  let lastDrawLeft = NaN
  let lastDrawLift = NaN
  let lastRx = NaN
  let lastRy = NaN
  let lastPose: Pose | '' = ''
  let lastRunPhase = -1
  let lastBlink = false
  let lastDir: 1 | -1 = 1
  let lastHidden = false
  let lastDoorTick = -1

  const readColors = () => {
    const style = getComputedStyle(document.documentElement)
    ink = style.getPropertyValue('--color-text-primary').trim()
    page = style.getPropertyValue('--color-bg-primary').trim()
    atlas.clear()
    const k = scale * dpr
    const skinSize = Math.round(BALL_R * 2 * 1.45 * k)
    const q = SQUARE * k
    const half = Math.round(BALL_R * k)
    // Dark between the cells in both themes, so a ball reads as one solid thing.
    const ground = getTheme() === 'dark' ? '#000' : ink
    strips = Array.from({ length: 4 }, () => ballStrip(skinSize, q, half, ground))
    visualVer++
  }

  const refreshZoneLit = () => {
    if (!world) return
    for (let c = 0; c < world.cols; c++) {
      const z = zoneByCol[c]
      zoneLit[c] = z && (z.id === MIDDLE || found.has(z.id)) ? 1 : 0
    }
    visualVer++
  }

  /** Whether a tile shoots at all at this difficulty: always the same ones. */
  const isArmed = (shooter: Shooter) => (hash(shooter.index, 7) % 1000) / 1000 < rules.armed

  const rebuildArmed = () => {
    armedShooters = []
    armedTileSet = new Set<number>()
    if (!world) return
    for (const shooter of world.shooters) {
      if (!isArmed(shooter)) continue
      armedShooters.push(shooter)
      armedTileSet.add(tileKey(Math.floor(shooter.x / TILE), Math.floor(shooter.y / TILE)))
    }
    visualVer++
  }

  const zoneAt = (x: number): Zone | undefined => {
    const col = Math.floor(x / TILE)
    if (col < 0 || col >= zoneByCol.length) return undefined
    return zoneByCol[col]
  }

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
        colorIdx: Math.floor(Math.random() * COLORS.length),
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
    balls.length = 0
    crumbs.length = 0
    edgeShot = null
    entering = 0
    down = 0
    safe = 0
    knock = 0
    sceneDirty = true
    visualVer++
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

  /** Whether an armed tile has the runner in its sights. */
  const live = (w: World, shooter: Shooter) => {
    if (calm || down || entering) return false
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
    balls.push({ kind, x, y, vx, vy, mid: y, turn: 0, life: BALL_LIFE, skin: random(strips.length), trailX: NaN, trailY: NaN })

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
    const out = Math.min(1, Math.abs(runner.x - middleCenterX) / (w.width * 0.5))
    const every = (EDGE_EVERY[0] + (EDGE_EVERY[1] - EDGE_EVERY[0]) * out) * rules.edge
    // From the side away from the middle, at the height the runner was when its warning came up.
    if (!edgeShot && edge > every - EDGE_WARN) {
      edgeShot = { y: Math.max(BALL_R + 4, runner.y + HEIGHT / 2), side: runner.x > middleCenterX ? 1 : -1 }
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
    if (gx === ball.trailX && gy === ball.trailY) return
    ball.trailX = gx
    ball.trailY = gy
    const across = Math.abs(ball.vx) > Math.abs(ball.vy)
    for (let s = 0; s < 3; s++) {
      const side = s === 0 ? 0 : s === 1 ? -1 : 1
      if (side && Math.random() > 0.45) continue
      // The middle of the trail lasts longest, so it thins to a point.
      const full = (side ? 0.2 : 0.35) + Math.random() * (side ? 0.3 : 0.45)
      crumbs.push({
        x: (gx + (across ? 0 : side) + 0.5) * TRAIL,
        y: (gy + (across ? side : 0) + 0.5) * TRAIL,
        life: full,
        full,
        glyph: random(GLYPHS.length),
        colorIdx: random(COLORS.length),
      })
    }
  }

  const stepBalls = (w: World, dt: number) => {
    for (let i = 0; i < armedShooters.length; i++) {
      const shooter = armedShooters[i]
      if (next(shooter) <= dt && live(w, shooter)) shoot(w, shooter)
    }
    stepEdge(w, dt)

    // Compact crumbs in place.
    let cw = 0
    for (let i = 0; i < crumbs.length; i++) {
      const crumb = crumbs[i]
      crumb.life -= dt
      if (crumb.life > 0) crumbs[cw++] = crumb
    }
    crumbs.length = cw

    // Compact balls in place.
    let bw = 0
    for (let i = 0; i < balls.length; i++) {
      const ball = balls[i]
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
      if (ball.vy < 0 && ball.y < -DEPTH * TILE - 60) continue
      // Edge balls and the ones out of the holes go through walls; the rest burst on them.
      const along = Math.hypot(ball.vx, ball.vy) || 1
      const ahead = w.at(
        Math.floor((ball.x + (ball.kind === 'b' ? Math.sign(ball.vx) : ball.vx / along) * BALL_R) / TILE),
        Math.floor((ball.y + (ball.kind === 'b' ? 0 : ball.vy / along) * BALL_R) / TILE),
      )
      const stopped = ball.kind !== 'edge' && ball.kind !== 'g' && isSolid(ahead)
      if (ball.life <= 0 || stopped || isSafe(ball.x, ball.y)) {
        burst(ball.x, ball.y, 7)
        continue
      }
      if (!down && !entering && safe <= 0) {
        const dx = ball.x - Math.max(runner.x - HALF_W, Math.min(runner.x + HALF_W, ball.x))
        const dy = ball.y - Math.max(runner.y + 4, Math.min(runner.y + HEIGHT - 4, ball.y))
        if (dx * dx + dy * dy <= HIT_R * HIT_R) {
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
          continue
        }
      }
      balls[bw++] = ball
    }
    balls.length = bw
  }

  const knockInput: Input = { left: false, right: false, jump: false, pressed: false }
  const step = (w: World, dt: number) => {
    clock += dt
    safe = Math.max(0, safe - dt)
    knock = Math.max(0, knock - dt)

    let bitW = 0
    for (let i = 0; i < bits.length; i++) {
      const bit = bits[i]
      bit.life -= dt
      if (bit.life <= 0) continue
      bit.vy -= 900 * dt
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
      bits[bitW++] = bit
    }
    bits.length = bitW

    if (learned.hole && ghosts.hole > 0) ghosts.hole = Math.max(0, ghosts.hole - dt / GHOST_FADE)
    if (learned.wall && ghosts.wall > 0) ghosts.wall = Math.max(0, ghosts.wall - dt / GHOST_FADE)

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
      const dir = runner.dir
      knockInput.left = runner.vx < 0
      knockInput.right = runner.vx > 0
      stepRunner(runner, knockInput, w, dt)
      runner.dir = dir
    } else {
      stepRunner(runner, input, w, dt)
    }
    input.pressed = false
    distance += Math.abs(runner.x - before)

    const zHere = zoneAt(runner.x)
    const tower = zHere?.tower
    if (tower && runner.grounded && runner.y === tower.doorY && Math.abs(runner.x - tower.doorX) < 20) {
      entering = ENTER_FOR
      balls.length = 0
      burst(tower.doorX, tower.doorY + HEIGHT / 2, 60)
      if (zHere) events.onEntering?.(zHere.id)
    }

    for (let i = 0; i < w.hints.length; i++) {
      const hint = w.hints[i]
      const past = (runner.x - hint.past) * hint.dir
      if (runner.grounded && past > 0 && past < TILE * 6) learned[hint.move] = true
    }

    // The last spot with ground well under both feet, which a fall goes back to.
    const col = Math.floor(runner.x / TILE)
    if (
      runner.grounded &&
      runner.y === 0 &&
      isSolid(w.at(col - 1, -1)) &&
      !isSolid(w.at(col - 1, 0)) &&
      isSolid(w.at(col, -1)) &&
      !isSolid(w.at(col, 0)) &&
      isSolid(w.at(col + 1, -1)) &&
      !isSolid(w.at(col + 1, 0))
    ) {
      footing = runner.x
    }
    if (runner.y < -DEPTH * TILE - HEIGHT) {
      if (!rules.holesHurt || loseLife()) {
        place(footing)
        safe = SAFE_FOR
      }
    }
  }

  const report = () => {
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
    const len = zoneCenters.length
    if (len < 2) return
    let i = 0
    while (i < len - 2 && runner.x > zoneCenters[i + 1]) i++
    const share = (runner.x - zoneCenters[i]) / (zoneCenters[i + 1] - zoneCenters[i])
    const at = Math.max(0, Math.min(len - 1, i + share))
    const px = Math.round(at * 28 * dpr)
    if (px !== lastProgressPx) {
      lastProgressPx = px
      events.onProgress(at)
    }
  }

  /* ---------------------------------------------------------------- scene -- */

  /** Places the stops and door labels near the window; the other stops park under it and the other labels hide. */
  const syncScene = (left: number, liftPx: number, width: number, height: number) => {
    if (!sceneDirty && left === lastSceneLeft && liftPx === lastSceneLift) return
    sceneDirty = false
    lastSceneLeft = left
    lastSceneLift = liftPx
    const camLeftCss = left / dpr
    const liftCss = liftPx / dpr
    const viewW = width / dpr
    const viewH = height / dpr

    for (let i = 0; i < stopNodes.length; i++) {
      const node = stopNodes[i]
      const screenX = node.worldX - camLeftCss
      if (!approached.has(node.id) && screenX + node.width >= -viewW && screenX <= viewW * 2) {
        approached.add(node.id)
        events.onApproach?.(node.id)
      }
      // Out of view it waits just under the window, still drawn, so a jump to it only has to move it. Hiding it
      // would throw its drawing away, and the big mockups then decode again right as it lands.
      const inRange = screenX + node.width >= -PRELOAD_MARGIN && screenX <= viewW + PRELOAD_MARGIN
      // Whole device px, so its text and mockups stay sharp.
      const x = inRange ? Math.round(screenX * dpr) / dpr : 0
      const y = inRange ? liftCss : viewH
      if (x !== node.lastX || y !== node.lastY) {
        node.el.style.transform = `translate3d(${x}px, ${y}px, 0)`
        node.lastX = x
        node.lastY = y
      }
    }

    for (let i = 0; i < doorNodes.length; i++) {
      const node = doorNodes[i]
      const dx = node.worldX - camLeftCss
      const dy = node.worldY + liftCss
      const inRange = dx >= -DOOR_MARGIN && dx <= viewW + DOOR_MARGIN && dy >= -100 && dy <= viewH + 200
      if (inRange) {
        if (!node.visible) {
          node.visible = true
          node.el.style.visibility = 'visible'
          node.el.style.willChange = 'transform'
        }
        if (dx !== node.lastX || dy !== node.lastY) {
          node.el.style.transform = `translate3d(${dx}px, ${dy}px, 0) translate(-50%, -100%)`
          node.lastX = dx
          node.lastY = dy
        }
      } else if (node.visible || node.lastX !== -99999) {
        node.visible = false
        node.el.style.visibility = 'hidden'
        node.el.style.willChange = 'auto'
        node.el.style.transform = 'translate3d(-99999px, 0, 0)'
        node.lastX = -99999
        node.lastY = 0
      }
    }
  }

  /* ---------------------------------------------------------------- draw -- */

  /** The stick figure with its feet at `ox`, `oy`. A `ghost` is its lines alone, faint. */
  const drawFigure = (body: Figure, ox: number, oy: number, dir: 1 | -1, q: number, ghost = 0) => {
    const qCeil = Math.ceil(q)
    const rim = Math.round(q / 2)
    if (ghost) {
      ctx.globalAlpha = ghost
      ctx.fillStyle = ink
      const cells = ghostInk(body)
      for (let i = 0; i < cells.length; i++) {
        const [x, y] = cells[i]
        ctx.fillRect(Math.round(ox + ((dir > 0 ? x : -x) - 0.5) * q), Math.round(oy - (17 - y) * q), qCeil, qCeil)
      }
      ctx.globalAlpha = 1
      return
    }
    // A rim in the page's color keeps the figure readable over a section it jumps in front of.
    ctx.fillStyle = page
    const rimSize = qCeil + rim * 2
    for (let i = 0; i < body.ink.length; i++) {
      const [x, y] = body.ink[i]
      ctx.fillRect(Math.round(ox + ((dir > 0 ? x : -x) - 0.5) * q) - rim, Math.round(oy - (17 - y) * q) - rim, rimSize, rimSize)
    }
    for (let i = 0; i < body.face.length; i++) {
      const [x, y] = body.face[i]
      ctx.fillRect(Math.round(ox + ((dir > 0 ? x : -x) - 0.5) * q), Math.round(oy - (17 - y) * q), qCeil, qCeil)
    }
    ctx.fillStyle = ink
    for (let i = 0; i < body.ink.length; i++) {
      const [x, y] = body.ink[i]
      ctx.fillRect(Math.round(ox + ((dir > 0 ? x : -x) - 0.5) * q), Math.round(oy - (17 - y) * q), qCeil, qCeil)
    }
  }

  const draw = (w: World) => {
    const k = scale * dpr
    const width = canvas.width
    const height = canvas.height
    const liftPx = Math.round(lift * k)
    const floor = height - DEPTH * TILE * k + liftPx
    const left = Math.round(camera * k - width / 2)

    syncScene(left, liftPx, width, height)

    const size = TILE * k
    const beat = Math.floor(clock * 16)
    const doorTick = Math.floor(clock * 3)

    // Collect flashing wall shooters and sky/hole warnings from armed shooters only.
    hotSet.clear()
    let skyHoleWarn = false
    const warnLimit = WARN * rules.warn
    for (let i = 0; i < armedShooters.length; i++) {
      const shooter = armedShooters[i]
      if (Math.abs(runner.x - shooter.x) > RANGE) continue
      if (shooter.kind === 'g' || shooter.kind === 'r') {
        if (beat % 2 === 0 && next(shooter) <= warnLimit && live(w, shooter)) skyHoleWarn = true
      } else if (next(shooter) < warnLimit && live(w, shooter)) {
        hotSet.add(tileKey(Math.floor(shooter.x / TILE), Math.floor(shooter.y / TILE)))
      }
    }

    let doorVisible = false
    for (let i = 0; i < w.zones.length; i++) {
      const tower = w.zones[i].tower
      if (!tower) continue
      if (Math.abs(Math.round(tower.doorX * k) - left - width / 2) <= width / 2 + size * 3) {
        doorVisible = true
        break
      }
    }

    const runnerHidden = down > 0 || entering > 0 || (safe > 0 && Math.floor(safe * 11) % 2 === 1)
    const pose: Pose =
      knock > 0 ? 'hit' : runner.sliding ? 'wall' : !runner.grounded ? (runner.vy > 0 ? 'jump' : 'fall') : Math.abs(runner.vx) > 30 ? 'run' : 'idle'
    const runPhase = Math.floor(distance / 17) % RUN_FRAMES
    const blink = clock % 3.2 < 0.13
    const rx = Math.round(runner.x * k) - left
    const ry = Math.round(floor - runner.y * k)

    const dynamic =
      balls.length > 0 ||
      crumbs.length > 0 ||
      bits.length > 0 ||
      hotSet.size > 0 ||
      edgeShot !== null ||
      skyHoleWarn ||
      (learned.hole && ghosts.hole > 0) ||
      (learned.wall && ghosts.wall > 0)

    // Skip clearing and redrawing the full-window canvas when nothing visible changed.
    if (
      !dynamic &&
      visualVer === lastVisualVer &&
      left === lastDrawLeft &&
      liftPx === lastDrawLift &&
      rx === lastRx &&
      ry === lastRy &&
      pose === lastPose &&
      runPhase === lastRunPhase &&
      blink === lastBlink &&
      runner.dir === lastDir &&
      runnerHidden === lastHidden &&
      (!doorVisible || doorTick === lastDoorTick)
    ) {
      return
    }

    lastVisualVer = visualVer
    lastDrawLeft = left
    lastDrawLift = liftPx
    lastRx = rx
    lastRy = ry
    lastPose = pose
    lastRunPhase = runPhase
    lastBlink = blink
    lastDir = runner.dir
    lastHidden = runnerHidden
    lastDoorTick = doorTick

    const sx = (x: number) => Math.round(x * k) - left
    const sy = (y: number) => Math.round(floor - y * k)
    ctx.clearRect(0, 0, width, height)

    const c0 = Math.floor(left / size)
    const c1 = Math.ceil((left + width) / size)
    const bottom = Math.max(-DEPTH, Math.floor((floor - height) / size))
    const rows = Math.ceil(floor / size)
    const tilePx = Math.round(size)
    const platW = Math.ceil(size)
    const platH = Math.round(3 * SQUARE * k)
    let curAlpha = 1

    for (let c = c0; c <= c1; c++) {
      const lit = c >= 0 && c < zoneLit.length && zoneLit[c] === 1
      for (let row = bottom; row < rows; row++) {
        const ch = w.at(c, row)
        if (ch === '=') {
          if (curAlpha !== 1) {
            ctx.globalAlpha = 1
            curAlpha = 1
          }
          ctx.fillStyle = ink
          ctx.fillRect(sx(c * TILE), sy((row + 1) * TILE), platW, platH)
        } else if (isSolid(ch)) {
          const tk = tileKey(c, row)
          const armed = ch !== '#' && armedTileSet.has(tk)
          const firing = armed && hotSet.has(tk)
          const h = firing ? hash(c + beat, row) : hash(c, row)
          // A stop you've found lights its ground up in the texture's colors.
          const colored = (lit && row === -1) || armed
          const colorIdx = colored ? h % COLORS.length : INK_COLOR_IDX
          const color = colored ? COLORS[colorIdx] : ink
          // The ground fades out under its top row.
          const alpha = row === -2 ? 0.22 : row < -2 ? 0.1 : 1
          if (alpha !== curAlpha) {
            ctx.globalAlpha = alpha
            curAlpha = alpha
          }
          const cell = atlas.get((h >>> 8) % GLYPHS.length, colorIdx, color, tilePx, false)
          ctx.drawImage(cell.canvas, cell.sx, cell.sy, cell.size, cell.size, sx(c * TILE + (firing ? (beat % 2) * 4 - 2 : 0)), sy((row + 1) * TILE), cell.size, cell.size)
        }
      }
    }
    if (curAlpha !== 1) {
      ctx.globalAlpha = 1
      curAlpha = 1
    }

    const q = SQUARE * k
    const stamp = (x: number, y: number, units: number, seed: number, bare = false) => {
      const colorIdx = seed % COLORS.length
      const cell = atlas.get((seed >>> 8) % GLYPHS.length, colorIdx, COLORS[colorIdx], Math.round(units * k), bare)
      const half = Math.round(cell.size / 2)
      ctx.drawImage(cell.canvas, cell.sx, cell.sy, cell.size, cell.size, sx(x) - half, sy(y) - half, cell.size, cell.size)
    }

    // Each tower's door: a frame of the texture, always turning over, round a dark way in.
    if (doorVisible) {
      const doorW = Math.round(60 * k)
      const doorH = Math.round(90 * k)
      for (let i = 0; i < w.zones.length; i++) {
        const tower = w.zones[i].tower
        if (!tower) continue
        const { doorX, doorY } = tower
        if (Math.abs(sx(doorX) - width / 2) > width / 2 + size * 3) continue
        ctx.fillStyle = ink
        ctx.fillRect(sx(doorX - 30), sy(doorY + 90), doorW, doorH)
        for (let y = 0; y < 5; y++) {
          const xs = y === 4 ? [-2, -1, 0, 1, 2] : [-2, 2]
          for (let j = 0; j < xs.length; j++) {
            const x = xs[j]
            stamp(doorX + x * 20, doorY + 10 + y * 20, 20, hash(x + Math.floor(clock * 3 + (hash(x, y) % 7)), y))
          }
        }
      }
    }

    // What's about to come out of the holes, the sky and the window's edge.
    if (skyHoleWarn) {
      for (let i = 0; i < armedShooters.length; i++) {
        const shooter = armedShooters[i]
        if (shooter.kind !== 'g' && shooter.kind !== 'r') continue
        if (next(shooter) > warnLimit || beat % 2 || !live(w, shooter)) continue
        stamp(shooter.x, shooter.kind === 'g' ? -24 : ceiling() - 100, 28, hash(beat, shooter.index), true)
      }
    }
    if (edgeShot && beat % 2 === 0) {
      const half = width / k / 2
      stamp(camera + edgeShot.side * (half - 24), edgeShot.y, 36, hash(beat, 1))
    }

    for (let i = 0; i < w.hints.length; i++) {
      const hint = w.hints[i]
      if (!ghosts[hint.move]) continue
      const hx = sx(hint.x)
      if (hx < -size * 2 || hx > width + size * 2) continue
      drawFigure(figure(hint.move === 'hole' ? 'jump' : 'wall'), hx, sy(hint.y), hint.dir, q, GHOST * ghosts[hint.move])
    }

    const trailBig = Math.round(TRAIL * k)
    const trailSmall = Math.round((TRAIL / 2) * k)
    for (let i = 0; i < crumbs.length; i++) {
      const crumb = crumbs[i]
      const frac = crumb.life / crumb.full
      const cell = atlas.get(crumb.glyph, crumb.colorIdx, COLORS[crumb.colorIdx], frac > 0.2 ? trailBig : trailSmall, frac < 0.55 && frac > 0.2)
      const half = Math.round(cell.size / 2)
      ctx.drawImage(cell.canvas, cell.sx, cell.sy, cell.size, cell.size, sx(crumb.x) - half, sy(crumb.y) - half, cell.size, cell.size)
    }

    for (let i = 0; i < balls.length; i++) {
      const ball = balls[i]
      const strip = strips[ball.skin]
      if (!strip) continue
      const step = ((Math.round(ball.turn / QUARTER_PI) % 8) + 8) % 8
      const x = sx(ball.x) - strip.half
      const y = sy(ball.y) - strip.half
      ctx.drawImage(strip.canvas, step * strip.frameSize, 0, strip.frameSize, strip.frameSize, x, y, strip.frameSize, strip.frameSize)
    }

    const bitSize = Math.round(16 * k)
    for (let i = 0; i < bits.length; i++) {
      const bit = bits[i]
      const cell = atlas.get(bit.glyph, bit.colorIdx, COLORS[bit.colorIdx], bitSize, false)
      ctx.globalAlpha = Math.min(1, bit.life * 4)
      ctx.drawImage(cell.canvas, cell.sx, cell.sy, cell.size, cell.size, sx(bit.x) - cell.size / 2, sy(bit.y) - cell.size / 2, cell.size, cell.size)
    }
    if (bits.length > 0) ctx.globalAlpha = 1

    if (runnerHidden) return
    const body = figure(pose, runPhase, blink)
    drawFigure(body, rx, ry, runner.dir, q)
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
    report()
    draw(world)
  }
  frame = requestAnimationFrame(tick)
  const stopTheme = subscribeToTheme(readColors)

  return {
    setWorld(nextWorld, nextScale, nextStops, nextDoors) {
      const previous = world
      const at = previous && zoneAt(runner.x)
      const behind = previous?.zones.filter((z) => z.x1 <= runner.x).pop()
      const past = behind ? runner.x - behind.x1 : 0
      world = nextWorld
      scale = nextScale
      dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(window.innerWidth * dpr)
      canvas.height = Math.round(window.innerHeight * dpr)

      zoneByCol = new Array(nextWorld.cols)
      zoneLit = new Uint8Array(nextWorld.cols)
      zoneCenters = new Float64Array(nextWorld.zones.length)
      for (let i = 0; i < nextWorld.zones.length; i++) {
        const z = nextWorld.zones[i]
        zoneCenters[i] = (z.x0 + z.contentX1) / 2
        if (z.id === MIDDLE) middleCenterX = (z.x0 + z.x1) / 2
        const c0 = Math.max(0, Math.floor(z.x0 / TILE))
        const c1 = Math.min(nextWorld.cols, Math.ceil(z.x1 / TILE))
        for (let c = c0; c < c1; c++) zoneByCol[c] = z
      }
      stopNodes = nextStops.map((s) => ({ ...s, lastX: NaN, lastY: NaN }))
      doorNodes = nextDoors.map((d) => ({ ...d, visible: false, lastX: NaN, lastY: NaN }))
      refreshZoneLit()
      rebuildArmed()
      readColors()
      balls.length = 0
      if (!previous) goTo(startAt)
      else if (at || !behind) goTo(at?.id ?? MIDDLE)
      else {
        // Between stops: the stretches don't change size, only the stops do.
        place(nextWorld.zones.find((z) => z.id === behind.id)!.x1 + past, Math.max(0, runner.y))
        camera = runner.x
        safe = SAFE_FOR
      }
      sceneDirty = true
      lastProgressPx = NaN
      report()
      draw(nextWorld)
    },
    setFound: (nextFound) => {
      found = nextFound
      refreshZoneLit()
      // Getting to any stop took a jump over a hole, and to any but Hi a climb.
      if (found.size) learned.hole = true
      if ([...found].some((id) => id !== 'hi')) learned.wall = true
    },
    setCalm: (nextCalm) => {
      calm = nextCalm
      if (!calm) return
      for (let i = 0; i < balls.length; i++) burst(balls[i].x, balls[i].y)
      balls.length = 0
      visualVer++
    },
    setRules: (nextRules) => {
      rules = nextRules
      lives = rules.lives
      balls.length = 0
      edgeShot = null
      rebuildArmed()
      events.onLives(lives)
    },
    goTo: (id) => {
      burst(runner.x, runner.y + HEIGHT / 2)
      if (lives <= 0) {
        lives = rules.lives
        events.onLives(lives)
      }
      goTo(id)
      if (world) {
        report()
        draw(world)
      }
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
