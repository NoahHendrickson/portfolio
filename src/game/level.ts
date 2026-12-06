/*
  The game's world: one long strip of ground that starts in the middle. Me-stuff
  is to the left of it and the projects to the right, each a flat, safe stop with
  a stretch of holes, walls and shots before it. A project's stop ends in a
  tower, and the door at its top is the way into the project.

  Both are drawn as text, a character a tile. A stretch runs outward from the
  middle (the left side's are mirrored), and its last row is the ground:

    #  solid         =  a platform you can jump up through
    s  a wall tile that shoots straight across
    a  one that aims at the runner        b  one that lobs a ball that bounces
    g  (in a hole) a ball leaps out of it r  a ball drops out of the sky here
    D  a tower's door, standing on the tile under it

  Heights run up from the ground's surface (y 0). A running jump clears 3 tiles
  up and 6 across, so keep a platform within 3 up and 4 across of somewhere to
  stand; a wall taller than that has to be climbed.
*/
export const TILE = 40
/** Rows of ground under the surface. */
export const DEPTH = 3

type Stretch = { to: string; rows: string[]; tower?: string[] }

const LEFT: Stretch[] = [
  {
    to: 'hi',
    rows: [
      '                        r',
      '             ===',
      '      #                       s',
      '      #                       #',
      '##########   g  #######  g  ############',
    ],
  },
  {
    to: 'about',
    rows: [
      '                    a',
      '                  ####             #',
      '            ===             r      #',
      '      s                            s',
      '      #                            #',
      '##########   g  ##  g  #######  g ############',
    ],
  },
  {
    to: 'more',
    rows: [
      '                             #',
      '                             #',
      '                  ===        #',
      '             ===        ===  s        b',
      '      s                      #        #',
      '      #         r            #   r    #',
      '###########   g     g     ###################',
    ],
  },
]

const RIGHT: Stretch[] = [
  {
    to: 'no3y-code',
    rows: [
      '                          r      #',
      '              ===                #',
      '      s                          s',
      '      #                          #',
      '###########   g  ########  g  ###############',
    ],
    tower: [
      '#   D    #',
      '#========#',
      '#        #',
      '#        #',
      '###    ###',
      '###    ###',
      '##s    ###',
      '###    ###',
      '###    ###',
      '#        #',
      '#   ==== #',
      '#        #',
      '#        s',
      '# ===    #',
      '#        #',
      '#        #',
      '#    === #',
      '#        #',
      '#        #',
      '   ===    ',
      '          ',
      '          ',
    ],
  },
  {
    to: 'meridial-onboarding',
    rows: [
      '                                #',
      '                                #',
      '                                #',
      '             ===       a        s',
      '      s               ===       #          b',
      '      #           r             #     r    #',
      '###########   g   ###   g   #####################',
    ],
    tower: [
      '#    D   #',
      '#========#',
      '#        #',
      '#        s',
      '# ==     #',
      '#        #',
      '#        #',
      '#    #####',
      '#    #####',
      's    #####',
      '#    #####',
      '#    ####s',
      '#        #',
      '#        #',
      '#####    #',
      '#####    #',
      '####s    #',
      '#####    #',
      '#        #',
      '#     == #',
      '#        #',
      '#        #',
      '   ===    ',
      '          ',
      '          ',
    ],
  },
  {
    to: 'd2-conflux',
    rows: [
      '                                       #',
      '                    ===                #',
      '                                       #',
      '             ===           ===         s       a',
      '      s           r     r              #       #',
      '      ##                               #   r   #',
      '############    g    g     g    ####################',
    ],
    tower: [
      '#   D    #',
      '#========#',
      '#        #',
      '#        #',
      '####  ####',
      '####  ####',
      '###s  ####',
      '####  ####',
      '####  s###',
      '####  ####',
      '#        #',
      '#        a',
      '#  ====  #',
      '#        #',
      '#        #',
      '#==    ==#',
      '#        #',
      's        s',
      '#   ==   #',
      '#        #',
      '#        #',
      '# ==  == #',
      '#        #',
      '          ',
      '          ',
      '          ',
    ],
  },
  {
    to: 'meridial-apply',
    rows: [
      '                    #                   #',
      '                    #                   #',
      '                    #                   s',
      '                    s                   #',
      '      a      ===    #    ===   ===      #     b',
      '      s             #             r     #     #',
      '      #       r     #                   #  r  #',
      '##########    g   #####    g    g    ####################',
    ],
    tower: [
      '#    D   #',
      '#========#',
      '#        #',
      '#        #',
      's    ==  #',
      '#        #',
      '#        #',
      '###    ###',
      '###    s##',
      '###    ###',
      '##s    ###',
      '###    ###',
      '###    s##',
      '###    ###',
      '#        #',
      '#        a',
      '# ==     #',
      '#        #',
      '#        #',
      '#     == #',
      '#        #',
      's        #',
      '#  ==    #',
      '#        #',
      '#        #',
      '     ==   ',
      '          ',
      '          ',
    ],
  },
  {
    to: 'synapse',
    rows: [
      '                                     #          #',
      '                                     #          #',
      '                     ===             s          s',
      '                                     #          #',
      '      a       ===          ====      #    b     #       a',
      '      s          r     r       r     #    #     #       #',
      '      ##                             #          #   r   #',
      '############    g    g     g   g  ####    g   #####################',
    ],
    tower: [
      '#   D    #',
      '#========#',
      '#        #',
      'a        #',
      '#    ==  #',
      '#        #',
      '#        #',
      '######   #',
      '#####s   #',
      '######   #',
      '######   s',
      '######   #',
      '#        #',
      '#        #',
      '#   ######',
      '#   s#####',
      '#   ######',
      's   ######',
      '#   ######',
      '#        #',
      '#        a',
      '#  ==    #',
      '#        #',
      '#        #',
      '#     == #',
      '#        #',
      '#        #',
      '   ==     ',
      '          ',
      '          ',
    ],
  },
]

/** The middle, where a run starts and where three hits send you back to. */
export const MIDDLE = 'middle'
const MIDDLE_TILES = 24
/** Open ground either side of a tower. */
const TOWER_GAP = 2
/** Solid tiles past the last stop on each side, so the world ends in a wall. */
const END_TILES = 2

/** A tower's columns, and its door's feet. */
export type Tower = { x0: number; x1: number; doorX: number; doorY: number }
/** `x0` to `contentX1` holds the section; a tower, if it has one, is past that. */
export type Zone = { id: string; x0: number; x1: number; contentX1: number; tower?: Tower }
/**
 * A faint figure showing the move a spot needs: over the first hole out from
 * the middle on each side, and up against the first wall too tall to jump.
 * `past` is where you've done it.
 */
export type Hint = { move: 'hole' | 'wall'; x: number; y: number; dir: 1 | -1; past: number }
export type ShotKind = 's' | 'a' | 'b' | 'g' | 'r'
/** Something that shoots: the middle of its tile. */
export type Shooter = { kind: ShotKind; x: number; y: number; index: number; tower: boolean }
export type World = {
  cols: number
  width: number
  /** The safe flats, left to right: every stop and the middle. */
  zones: Zone[]
  shooters: Shooter[]
  hints: Hint[]
  /** What's at a tile; row 0 sits on the ground, row -1 is the ground itself. */
  at: (col: number, row: number) => string
}

const SHOTS = 'sabgr'
export const isSolid = (ch: string) => ch === '#' || ch === 's' || ch === 'a' || ch === 'b'

/** Builds the world with each section's flat `stopTiles` wide (it follows the window, so it holds a whole section). */
export function buildWorld(stopTiles: number): World {
  // Each column as a string from the ground up.
  const columns: string[] = []
  const zones: Zone[] = []
  const draw = (rows: string[], ground = '') => {
    const wide = Math.max(...rows.map((row) => row.length))
    for (let x = 0; x < wide; x++) columns.push(ground + rows.map((row) => row[x] ?? ' ').reverse().join(''))
  }
  const flat = (tiles: number) => {
    for (let i = 0; i < tiles; i++) columns.push('#')
  }
  const wall = () => {
    for (let i = 0; i < END_TILES; i++) columns.push('#'.repeat(60))
  }
  const zone = (id: string, tiles: number, tower?: string[]) => {
    const x0 = columns.length * TILE
    flat(tiles)
    const contentX1 = columns.length * TILE
    let built: Tower | undefined
    if (tower) {
      flat(TOWER_GAP)
      const t0 = columns.length * TILE
      draw(tower, '#')
      const doorRow = tower.findIndex((row) => row.includes('D'))
      built = {
        x0: t0,
        x1: columns.length * TILE,
        doorX: t0 + (tower[doorRow].indexOf('D') + 0.5) * TILE,
        doorY: (tower.length - 1 - doorRow) * TILE,
      }
      flat(TOWER_GAP)
    }
    zones.push({ id, x0, x1: columns.length * TILE, contentX1, tower: built })
  }
  const mirror = (rows: string[]) => {
    const wide = Math.max(...rows.map((row) => row.length))
    return rows.map((row) => [...row.padEnd(wide)].reverse().join(''))
  }

  wall()
  for (const { to, rows } of [...LEFT].reverse()) {
    zone(to, stopTiles)
    draw(mirror(rows))
  }
  zone(MIDDLE, MIDDLE_TILES)
  for (const { to, rows, tower } of RIGHT) {
    draw(rows)
    zone(to, stopTiles, tower)
  }
  wall()

  const shooters: Shooter[] = []
  columns.forEach((column, c) =>
    [...column].forEach((ch, i) => {
      if (!SHOTS.includes(ch)) return
      const x = (c + 0.5) * TILE
      const tower = zones.some((z) => z.tower && x > z.tower.x0 && x < z.tower.x1)
      shooters.push({ kind: ch as ShotKind, x, y: (i - 0.5) * TILE, index: shooters.length, tower })
    }),
  )
  const at = (col: number, row: number) => {
    if (col < 0 || col >= columns.length) return '#'
    return columns[col][Math.max(0, row + 1)] ?? ' '
  }

  const hints: Hint[] = []
  const start = zones.find((z) => z.id === MIDDLE)!
  for (const dir of [-1, 1] as const) {
    const from = dir > 0 ? start.x1 / TILE : start.x0 / TILE - 1
    /** The near side of a column, coming from the middle. */
    const edge = (col: number) => (dir > 0 ? col : col + 1) * TILE
    let hole = from
    while (isSolid(at(hole, -1))) hole += dir
    let far = hole
    while (!isSolid(at(far, -1))) far += dir
    hints.push({ move: 'hole', x: edge(hole) + dir * TILE * 1.4, y: TILE * 2.4, dir, past: edge(far) })
    let wall = from
    while (![0, 1, 2, 3].every((row) => isSolid(at(wall, row)))) wall += dir
    hints.push({ move: 'wall', x: edge(wall) - dir * 12, y: TILE * 1.6, dir, past: edge(wall) + dir * TILE })
  }
  return { cols: columns.length, width: columns.length * TILE, zones, shooters, hints, at }
}
