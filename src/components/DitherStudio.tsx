import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { DownloadSimple } from '@phosphor-icons/react'
import { QuietIntro, QuietPage } from './Quiet'
import Appear from './Appear'
import { useIsMobile } from '../hooks/useIsMobile'
import { ICON_SIZE, VARIANTS } from '../design-system/buttonStyles'
import { control, radius, space, type } from '../design-system/tokens'

/*
  `/work/dither-studio` (Dec 6 2026), hand-built with no `projects` entry: a short intro
  over a wall of the wallpapers, with no copy of their own (the user's ask: very simple,
  the many wallpapers). Only the user's own pieces from their Dither Studio cloud; the
  photo conversions and near-duplicates are left out. No link to the painter, which only
  lets the user's own account in.

  Some are smooth: the ones the user saved with the dither hidden, rendered as the painter
  exports them (`smooth.mjs` there), as plain JPEGs. Each dithered file is its cells, one pixel a cell (`cells.mjs` in
  `~/.t3-fork/scratch/dither-page/`, off the `.dither.json`), lossless: a dither shrunk by
  the browser goes to mush and moire. `Wallpaper` draws a cell as a whole number of the
  screen's own pixels, the fewest that fill the box, and crops the rest.

  Hovering a wallpaper (a tap, on a touch screen) brings up Download, which saves its
  full-size PNG from `full/` (Dec 7 2026, the user's ask; `download.mjs` there makes them).
*/

const ASSET = '/work/dither-studio'

/** The first wallpaper's violet, on Contact with white ink. */
const THEME = {
  '--color-orange': '#7c4ddb',
  '--color-orange-hover': '#6a3cc6',
  '--color-on-accent': '#ffffff',
} as CSSProperties

type Piece = { name: string; cols: number; rows: number; alt: string; smooth?: boolean }

const piece = (name: string, cols: number, rows: number, alt: string): Piece => ({ name, cols, rows, alt })
/** One with its dither off. */
const smooth = (name: string, cols: number, rows: number, alt: string): Piece => ({ name, cols, rows, alt, smooth: true })

const HERO = smooth('violet-bend', 692, 447, 'a yellow and pink ribbon bending round a field of violet')

/** The wall on a desktop: each row one height, its pieces at their own shapes (MacBook, phone or square). */
const ROWS: Piece[][] = [
  [
    smooth('blue-green-cross', 576, 373, 'bright green and cyan ribbons crossing between navy and deep green'),
    piece('magenta-sun', 864, 559, 'a thin gold ribbon arching over magenta'),
  ],
  [
    piece('cobalt-cream', 384, 249, 'a cream band of light rising across plum and cobalt'),
    smooth('orchid-lime', 258, 560, 'a lime and orange ribbon winding down a purple phone wallpaper'),
    piece('orange-pool', 692, 447, 'a pool of sky blue in orange'),
  ],
  [
    smooth('green-bend', 692, 447, 'a lime ribbon bending through greens'),
    piece('blue-and-purple', 576, 373, 'orange and purple ribbons curving across blue'),
  ],
  [
    piece('neon-dusk', 512, 512, 'a pink and orange ribbon winding through near black purple'),
    smooth('teal-bend', 692, 447, 'a cream and green ribbon bending round bright blue'),
    piece('sunset-ribbon', 512, 512, 'a gold ribbon dipping across orchid'),
  ],
  [
    piece('yellow-fork', 692, 447, 'a wide yellow ribbon forking across indigo'),
    piece('blue-hour', 864, 559, 'a peach ribbon falling through indigo and plum'),
  ],
  [
    piece('jolly-petal-phone', 162, 350, 'gold and violet ribbons on a phone wallpaper'),
    piece('green-violet', 864, 559, 'green and orange ribbons meeting between violet shapes'),
    smooth('teal-phone', 129, 280, 'a cream and green arch over blue on a phone wallpaper'),
  ],
  [
    smooth('blue-dune', 864, 559, 'a peach curve against cobalt seen through fluted glass'),
    piece('glacier', 512, 512, 'a white ribbon over icy blues'),
  ],
  [
    piece('gold-on-violet', 692, 447, 'a soft gold fork on violet'),
    piece('green-dune', 432, 280, 'green dunes edged in lime on amber'),
  ],
  [
    piece('candy', 692, 447, 'blue, mint and pink clouds on white'),
    piece('candy-phone', 129, 280, 'a blue shape with a green edge on pink and white, on a phone wallpaper'),
    piece('rays', 864, 559, 'rays of teal and violet light on midnight blue'),
  ],
  [
    smooth('rainbow-bend', 692, 447, 'a rainbow ribbon bending round violet'),
    piece('amber-wave', 692, 447, 'a yellow ribbon through amber and orange'),
  ],
  [
    piece('blue-peach', 864, 559, 'a peach ribbon rising across periwinkle'),
    piece('jolly-petal', 576, 373, 'gold ribbons joining across violet'),
  ],
]

/** Between wallpapers. */
const GAP = { desktop: 12, phone: 8 }
/**
 * The wall breaks out of the page's column to this: twice the 692 cells most pieces are
 * wide, so any two of them side by side show whole at a whole number of pixels
 * a cell (at 1560 they had to step up a size and lost half their area to the crop).
 */
const WALL = 'min(100vw - 48px, 1384px)'
const WALL_SIZES = '(min-width: 1432px) 1384px, 100vw'

export default function DitherStudio() {
  const isMobile = useIsMobile()

  return (
    <div style={THEME}>
      <QuietPage>
        <QuietIntro
          title="Dither Studio"
          meta={['Side project', '2026']}
          head="Dither Studio."
          text="A tool I built for making wallpapers, dithered or smooth. I can paint them, start from a photo, or shuffle swirls until I get one I like. These are some of the ones I’ve made."
        />
        {isMobile ? <PhoneWall /> : <Wall />}
      </QuietPage>
    </div>
  )
}

function Wall() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: GAP.desktop,
        width: WALL,
        marginInline: `calc((100% - ${WALL}) / 2)`,
      }}
    >
      <Wallpaper piece={HERO} ratio={2} eager />
      {ROWS.map((row) => (
        <Appear key={row[0].name}>
          <div style={{ display: 'flex', gap: GAP.desktop }}>
            {row.map((p) => (
              // Sharing the row by shape gives every piece in it the same height.
              <Cell key={p.name} grow={p.cols / p.rows}>
                <Wallpaper piece={p} ratio={p.cols / p.rows} />
              </Cell>
            ))}
          </div>
        </Appear>
      ))}
    </div>
  )
}

function Cell({ grow, children }: { grow: number; children: ReactNode }) {
  return <div style={{ flex: `${grow} 1 0`, minWidth: 0 }}>{children}</div>
}

/** The order a phone takes them in: tall pieces and squares in twos, so each pair shares a row. */
const PHONE_ORDER = (() => {
  const pieces = ROWS.flat()
  const wide = pieces.filter((p) => p.cols > p.rows)
  const phones = pieces.filter((p) => p.cols < p.rows)
  const squares = pieces.filter((p) => p.cols === p.rows).slice(0, 2)
  const rest = pieces.filter((p) => p.cols === p.rows).slice(2)
  return [...wide.slice(0, 4), ...phones.slice(0, 2), ...wide.slice(4, 8), ...squares, ...wide.slice(8, 12), ...phones.slice(2), ...wide.slice(12), ...rest]
})()

/** On a phone a landscape piece takes the width and the others go two across. */
function PhoneWall() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: GAP.phone }}>
      {[HERO, ...PHONE_ORDER].map((p, i) => (
        <div key={p.name} style={{ gridColumn: p.cols > p.rows || p.name === 'glacier' ? '1 / -1' : undefined }}>
          <Wallpaper piece={p} ratio={p.cols / p.rows} eager={i === 0} />
        </div>
      ))}
    </div>
  )
}

const FRAME: CSSProperties = { position: 'relative', overflow: 'hidden', borderRadius: 'var(--radius-xl)' }

function Wallpaper(props: { piece: Piece; ratio: number; eager?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  // Touch has no hover, so a tap on the wallpaper shows its button and a tap anywhere else puts it away.
  const [tapped, setTapped] = useState(false)
  useEffect(() => {
    if (!tapped) return
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setTapped(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [tapped])

  return (
    <div
      ref={box}
      className="wallpaper"
      data-tapped={tapped || undefined}
      onClick={() => {
        if (window.matchMedia('(hover: none)').matches) setTapped(true)
      }}
    >
      <Picture {...props} />
      <Download piece={props.piece} />
    </div>
  )
}

/** The `secondary` button at `sm`, as a link to the full-size PNG; a narrow wallpaper keeps only the icon. */
function Download({ piece: { name, alt } }: { piece: Piece }) {
  const colors = VARIANTS.secondary.default
  return (
    <a
      className="wallpaper-download hit-40"
      href={`${ASSET}/full/${name}.png`}
      download={`${name}.png`}
      aria-label={`Download PNG: ${alt}`}
      style={{
        position: 'absolute',
        right: space.md,
        bottom: space.md,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        height: control.sm,
        boxSizing: 'border-box',
        borderRadius: radius.full,
        background: colors.background,
        color: colors.color,
        ...type['label-m'],
        whiteSpace: 'nowrap',
        textDecoration: 'none',
      }}
    >
      <DownloadSimple size={ICON_SIZE.sm} />
      <span className="wallpaper-download-label">Download</span>
    </a>
  )
}

function Picture({ piece, ratio, eager = false }: { piece: Piece; ratio: number; eager?: boolean }) {
  if (!piece.smooth) return <Dithered piece={piece} ratio={ratio} />
  const src = `${ASSET}/${piece.name}.jpg`
  return (
    <div style={{ ...FRAME, aspectRatio: String(ratio) }}>
      <img
        // Only the first is drawn wide enough to need two sizes.
        srcSet={eager ? `${ASSET}/${piece.name}-1400.jpg 1400w, ${src} 2768w` : undefined}
        sizes={eager ? WALL_SIZES : undefined}
        src={src}
        alt={`Wallpaper: ${piece.alt}`}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </div>
  )
}

function Dithered({ piece: { name, cols, rows, alt }, ratio }: { piece: Piece; ratio: number }) {
  const box = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => {
      if (!img.current) return
      const dpr = window.devicePixelRatio || 1
      const w = el.clientWidth * dpr
      const h = el.clientHeight * dpr
      const cell = Math.max(1, Math.ceil(Math.max(w / cols, h / rows)))
      const { style } = img.current
      style.width = `${(cols * cell) / dpr}px`
      style.height = `${(rows * cell) / dpr}px`
      style.left = `${Math.round((w - cols * cell) / 2) / dpr}px`
      style.top = `${Math.round((h - rows * cell) / 2) / dpr}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [cols, rows])

  return (
    <div
      ref={box}
      style={{ ...FRAME, aspectRatio: String(ratio) }}
    >
      <img
        ref={img}
        src={`${ASSET}/${name}.webp`}
        alt={`Dithered wallpaper: ${alt}`}
        loading="lazy"
        decoding="async"
        style={{ position: 'absolute', maxWidth: 'none', imageRendering: 'pixelated' }}
      />
    </div>
  )
}
