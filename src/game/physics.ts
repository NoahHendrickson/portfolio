import { isSolid, TILE, type World } from './level.ts'

/*
  The runner's movement, in px and seconds, y up from the ground's surface. Kept
  free of the page so a script can play the levels through.
*/
export const STEP = 1 / 120
const RUN = 370
const ACCEL = 3400
const AIR_ACCEL = 2400
const FRICTION = 3600
const GRAVITY = 2500
const JUMP = 890
/** Letting go of jump early cuts the climb to this. */
const JUMP_CUT = 340
const FALL_MAX = 1100
/**
 * Pushing into a wall slows a fall to this. A jump while pushing into it hops
 * up it, at most every `CLIMB_EVERY`; any other jump beside a wall kicks off it,
 * up and away (with the keys held off for a moment), which is the quicker way
 * up between two.
 */
const SLIDE_MAX = 150
const WALL_JUMP = 800
const CLIMB_HOP = 540
const CLIMB_EVERY = 0.28
const WALL_KICK = 330
const WALL_LOCK = 0.12
/** A jump still counts this long after running off an edge, or this long before landing. */
const COYOTE = 0.1
const BUFFER = 0.12
export const HALF_W = 12
export const HEIGHT = 68

export type Runner = {
  x: number
  y: number
  vx: number
  vy: number
  dir: 1 | -1
  grounded: boolean
  coyote: number
  buffer: number
  jumping: boolean
  /** The side a wall is on while airborne, 0 for none, and how long a jump off it still counts. */
  wall: -1 | 0 | 1
  wallTime: number
  /** Until the next hop up a wall. */
  rest: number
  lock: number
  sliding: boolean
}
export type Input = { left: boolean; right: boolean; jump: boolean; pressed: boolean }

export const newRunner = (x: number, y = 0): Runner => ({
  x,
  y,
  vx: 0,
  vy: 0,
  dir: 1,
  grounded: true,
  coyote: 0,
  buffer: 0,
  jumping: false,
  wall: 0,
  wallTime: 0,
  rest: 0,
  lock: 0,
  sliding: false,
})

const approach = (from: number, to: number, by: number) => (from < to ? Math.min(to, from + by) : Math.max(to, from - by))

/** Moves the runner one step. `input.pressed` is true only on the step jump went down. */
export function stepRunner(r: Runner, input: Input, world: World, dt = STEP) {
  r.lock = Math.max(0, r.lock - dt)
  r.rest = Math.max(0, r.rest - dt)
  const want = r.lock ? Math.sign(r.vx) : (input.right ? 1 : 0) - (input.left ? 1 : 0)
  if (want) r.dir = want as 1 | -1
  r.vx = approach(r.vx, want * RUN, (want ? (r.grounded ? ACCEL : AIR_ACCEL) : r.grounded ? FRICTION : AIR_ACCEL * 0.6) * dt)

  r.buffer = input.pressed ? BUFFER : Math.max(0, r.buffer - dt)
  r.coyote = r.grounded ? COYOTE : Math.max(0, r.coyote - dt)
  if (r.buffer > 0 && r.coyote > 0) {
    r.vy = JUMP
    r.buffer = r.coyote = 0
    r.grounded = false
    r.jumping = true
  } else if (r.buffer > 0 && !r.grounded && r.wallTime > 0) {
    if (want !== r.wall) {
      r.vy = WALL_JUMP
      r.vx = -r.wall * WALL_KICK
      r.dir = -r.wall as 1 | -1
      r.lock = WALL_LOCK
      r.buffer = r.wallTime = 0
      r.jumping = true
    } else if (r.rest === 0 && r.vy < CLIMB_HOP / 2) {
      r.vy = CLIMB_HOP
      r.rest = CLIMB_EVERY
      r.buffer = 0
      r.jumping = false
    }
  }
  if (r.jumping && !input.jump && r.vy > JUMP_CUT) r.vy = JUMP_CUT
  if (r.vy <= 0) r.jumping = false
  r.vy = Math.max(-FALL_MAX, r.vy - GRAVITY * dt)
  const beside = (way: number) =>
    [r.y + 16, r.y + HEIGHT - 16].some((y) => isSolid(world.at(Math.floor((r.x + way * (HALF_W + 3)) / TILE), Math.floor(y / TILE))))
  const touch = r.grounded ? 0 : want && beside(want) ? want : beside(-1) ? -1 : beside(1) ? 1 : 0
  if (touch) {
    r.wall = touch as -1 | 1
    r.wallTime = BUFFER
  } else r.wallTime = r.grounded ? 0 : Math.max(0, r.wallTime - dt)
  r.sliding = touch !== 0 && touch === want && r.vy < 0
  if (r.sliding) r.vy = Math.max(-SLIDE_MAX, r.vy)

  // Sideways, against anything solid from the feet to the head.
  const nx = r.x + r.vx * dt
  const side = Math.sign(r.vx)
  if (side) {
    const col = Math.floor((nx + side * HALF_W) / TILE)
    let blocked = false
    for (let row = Math.floor((r.y + 1) / TILE); row <= Math.floor((r.y + HEIGHT - 1) / TILE); row++) {
      if (isSolid(world.at(col, row))) blocked = true
    }
    if (blocked) {
      r.x = side > 0 ? col * TILE - HALF_W - 0.01 : (col + 1) * TILE + HALF_W + 0.01
      r.vx = 0
    } else r.x = nx
  }

  // Up and down. A `=` platform only stops a fall that started above it.
  const ny = r.y + r.vy * dt
  const c0 = Math.floor((r.x - HALF_W + 1) / TILE)
  const c1 = Math.floor((r.x + HALF_W - 1) / TILE)
  r.grounded = false
  if (r.vy <= 0) {
    const row = Math.ceil(ny / TILE) - 1
    const top = (row + 1) * TILE
    let floor = false
    for (let c = c0; c <= c1; c++) {
      const ch = world.at(c, row)
      if ((isSolid(ch) || ch === '=') && r.y >= top - 0.01) floor = true
    }
    if (floor) {
      r.y = top
      r.vy = 0
      r.grounded = true
    } else r.y = ny
  } else {
    const row = Math.floor((ny + HEIGHT) / TILE)
    let bumped = false
    for (let c = c0; c <= c1; c++) if (isSolid(world.at(c, row))) bumped = true
    if (bumped) {
      r.y = row * TILE - HEIGHT - 0.01
      r.vy = 0
    } else r.y = ny
  }
}
