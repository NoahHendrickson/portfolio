import { Fragment, createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ElementType, type ReactNode } from 'react'
import { Runs } from './ProjectIntro'
import Reveal from './Reveal'
import { PhoneBleed } from './PhoneCrop'
import { Chip } from './Sheet'
import { radius, radiusPx, space, spacePx } from '../design-system/tokens'
import { useFullyInView, useInView } from '../hooks/useInView'
import { useIsMobile } from '../hooks/useIsMobile'
import { PlayGate } from '../hooks/playGate'
import {
  COPY_MEASURE,
  CURVED_BODY_SIZE,
  CURVED_INNER,
  SHEET_BODY,
  SHEET_HEADING,
  TEXT_SOFT,
  curvedInset,
  toParagraphs,
} from '../sheetStyle'
import { getTheme, subscribeToTheme, type Theme } from '../theme'
import type { Prose } from '../data/projects'

/*
  The curved project page's pieces (Nov 9 2026): no3y Code (`ProjectCurved`) and
  the Meridial onboarding study are built from them. Each section is one
  continuous surface: a rounded card holding the media, with the section's
  heading and copy on a tab hanging off its foot, joined by the rail's concave
  curve, so the words and the picture they describe read as one shape.
*/

/**
 * What the cards are made of (on trial). `solid` is the opposite of the page:
 * each card carries the other theme (`useCardTheme`), so its fill, its copy,
 * chips and controls all flip together. `tint` is a faint lift off the page.
 */
const CARD_STYLE: 'solid' | 'tint' = 'solid'
/** Opaque either way, so the curves can overlap the card without doubling up. */
const SURFACE = `var(--curved-surface, ${
  CARD_STYLE === 'solid'
    ? 'var(--color-bg-primary)'
    : 'color-mix(in srgb, var(--color-text-primary) 5%, var(--color-bg-primary))'
})`
/** A faint cream over the dark page, opaque like the others: see `CurvedSoftInDark`. */
const SOFT_SURFACE = 'color-mix(in srgb, var(--color-bg-cream) 14%, var(--color-bg-primary))'
/** A faint black over the light page, opaque like the others: see `CurvedSoftInLight`. */
const SOFT_SURFACE_LIGHT = 'color-mix(in srgb, #000 7%, var(--color-bg-primary))'
const OUTER = radius['2xl']
const MEDIA_INSET = spacePx.sm
/** The concave join where a tab meets its card: the card's own outer corner, so the two curves match. */
const CURVE = radiusPx['2xl']
/** Round the card that stands apart under the media. */
const SIDE_GAP = spacePx.md
const SIDE_RADIUS = radiusPx.xl
/** A step under the sheet's 20 / 16, so a section's copy fits on screen under its media. */
const HEADING: CSSProperties = { ...SHEET_HEADING, fontSize: '18px' }
const BODY: CSSProperties = { ...SHEET_BODY, fontSize: CURVED_BODY_SIZE }
/** The card beside a tab, narrower than the sheet's 390 now the column is. */
const SIDE_WIDTH = 340
/** A tab holds the copy's measure and the padding either side. */
const tabWidth = (inset: number) => COPY_MEASURE + inset * 2

/** The page themes whose cards take a soft surface in place of the opposite theme. */
const SoftIn = createContext<{ dark?: boolean; light?: boolean }>({})

/**
 * Phones (Nov 30 2026): the cards and tabs read as glued on under full-bleed media, so on a phone the
 * copy sits plain on the page, in the page's own theme, on its gutter: 20 under its media, the way
 * designers' case-study pages read on a phone (rauno.me, emilkowal.ski, Linear's and Vercel's posts).
 * Side facts and stacked blocks follow it, each set off by a hairline rather than a card of its own.
 */
const PHONE_COPY_GAP = 20
const PHONE_ASIDE_GAP = 32
const PHONE_RULE = '1px solid var(--color-border-subtle)'

function PhoneCopy({ children }: { children: ReactNode }) {
  return <div style={{ marginTop: PHONE_COPY_GAP, display: 'flex', flexDirection: 'column', gap: space.xl }}>{children}</div>
}

/** Plain copy set off from what's above it by a hairline (a side card's facts, a stacked block). */
function PhoneAside({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ marginTop: PHONE_ASIDE_GAP, paddingTop: space.xl, borderTop: PHONE_RULE, display: 'flex', flexDirection: 'column', gap: space.xl, ...style }}>
      {children}
    </div>
  )
}

/**
 * For a page whose captures are themselves light and cream (Crisp), where a solid
 * cream card clashes with them: in dark mode its cards are a faint cream with the
 * page's own light text. Light mode's dark cards are left alone.
 */
export function CurvedSoftInDark({ children }: { children: ReactNode }) {
  return <SoftIn.Provider value={SOFT_IN_DARK}>{children}</SoftIn.Provider>
}
const SOFT_IN_DARK = { dark: true }

/**
 * The same the other way (D2 Conflux, Dec 5 2026): in light mode its cards are a faint
 * black over the cream page with the page's own dark text, rather than solid black, so
 * the dark browser windows on them don't sit in one big black slab. Dark mode's cream
 * cards are left alone.
 */
export function CurvedSoftInLight({ children }: { children: ReactNode }) {
  return <SoftIn.Provider value={SOFT_IN_LIGHT}>{children}</SoftIn.Provider>
}
const SOFT_IN_LIGHT = { light: true }

/** What a card sets on itself: the opposite theme when `solid`, or the soft surface. */
function useCardTheme(): { theme?: Theme; vars?: CSSProperties } {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme)
  const soft = useContext(SoftIn)
  if (soft.dark && theme === 'dark') return { vars: { '--curved-surface': SOFT_SURFACE } as CSSProperties }
  if (soft.light && theme === 'light') return { vars: { '--curved-surface': SOFT_SURFACE_LIGHT } as CSSProperties }
  if (CARD_STYLE !== 'solid') return {}
  return { theme: theme === 'dark' ? 'light' : 'dark' }
}

/**
 * The concave join where a tab meets its card: the surface's colour with a
 * quarter-disk knocked out, sitting outside the tab. 1 down, for the tab's
 * overlap with the card.
 */
function Curve() {
  return (
    <span
      aria-hidden
      style={{
        position: 'absolute',
        top: 1,
        left: '100%',
        width: CURVE,
        height: CURVE,
        background: `radial-gradient(circle ${CURVE}px at 100% 100%, transparent ${CURVE - 0.5}px, ${SURFACE} ${CURVE}px)`,
      }}
    />
  )
}

/** `.curved-tab-*` in `index.css`: its transition's delay plus its duration. */
const TAB_GROW_MS = 900

/**
 * The concave join under a tab that runs on into the next card (`CurvedChain`): where
 * the tab's right edge meets that card's top, the surface turns the corner.
 */
function CurveBelow() {
  return (
    <span
      aria-hidden
      style={{
        position: 'absolute',
        bottom: 0,
        left: '100%',
        width: CURVE,
        height: CURVE,
        background: `radial-gradient(circle ${CURVE}px at 100% 0, transparent ${CURVE - 0.5}px, ${SURFACE} ${CURVE}px)`,
      }}
    />
  )
}

function Tab({
  flex,
  onGrown,
  joinBelow = false,
  children,
}: {
  flex: string
  onGrown?: () => void
  /** The next card hangs straight off this tab's foot. */
  joinBelow?: boolean
  children: ReactNode
}) {
  const inset = curvedInset(false)
  // Its own moment, after the card has grown: it grows out as it comes into view.
  const [ref, shown] = useInView<HTMLDivElement>()
  useEffect(() => {
    if (!shown || !onGrown) return
    const timer = window.setTimeout(onGrown, TAB_GROW_MS)
    return () => window.clearTimeout(timer)
  }, [shown, onGrown])
  return (
    <div
      ref={ref}
      className="curved-tab"
      data-shown={shown || undefined}
      style={{
        position: 'relative',
        flex,
        minWidth: 0,
        // Over the card's foot by 1, so no hairline can open between them.
        marginTop: -1,
      }}
    >
      <div className="curved-tab-surface" style={{ background: SURFACE, borderRadius: joinBelow ? 0 : `0 0 ${OUTER} ${OUTER}` }}>
        <Curve />
        {joinBelow && <CurveBelow />}
      </div>
      <div
        className="curved-tab-copy"
        style={{
          position: 'relative',
          boxSizing: 'border-box',
          padding: `${spacePx.xl + 1}px ${inset}px ${inset}px`,
          display: 'flex',
          flexDirection: 'column',
          gap: space.xl,
        }}
      >
        {children}
      </div>
    </div>
  )
}

/**
 * A section: its media and its copy on a tab under it. `side` stands apart at the
 * right, under the media. `stack` (`CurvedBlocks`) is a column of cards in its place,
 * wider than `side`, with the tab narrowed beside it to make room; `stackBelow` puts it under the tab
 * at the card's full width instead (Nov 30 2026). `holdClip` keeps a clip in the media still until
 * the whole card is on screen and its tab has finished growing.
 */
export function CurvedCard({
  media,
  copy,
  side,
  stack,
  stackBelow = false,
  holdClip = false,
  tone,
  bleed = false,
}: {
  media: ReactNode
  copy: ReactNode
  side?: ReactNode
  /** Cards stacked beside a narrower tab, for more copy than one side card holds. */
  stack?: ReactNode
  /** With `stack`: put it under the tab, the card's full width, rather than beside a narrowed tab. */
  stackBelow?: boolean
  holdClip?: boolean
  /** A fill of the card's own, and the theme its copy reads in on it. */
  tone?: { surface: string; theme: Theme }
  /**
   * A mockup: on a phone it runs the screen's full width with no corner, its copy plain on the page
   * under it (Nov 30 2026).
   */
  bleed?: boolean
}) {
  const isMobile = useIsMobile()
  const cardDefault = useCardTheme()
  const { theme: cardTheme, vars } = tone
    ? { theme: tone.theme, vars: { '--curved-surface': tone.surface } as CSSProperties }
    : cardDefault
  const rootRef = useRef<HTMLElement>(null)
  const [tabGrown, setTabGrown] = useState(false)
  const markGrown = useCallback(() => setTabGrown(true), [])
  const fullyInView = useFullyInView(rootRef, holdClip)
  // A phone has no tab to wait for.
  const mayPlay = !holdClip || (fullyInView && (isMobile || tabGrown))
  const mediaBox = (
    <div style={{ borderRadius: CURVED_INNER, overflow: 'hidden' }}>
      <PlayGate.Provider value={mayPlay}>{media}</PlayGate.Provider>
    </div>
  )
  const sideCard = (
    <div
      style={{
        background: SURFACE,
        borderRadius: isMobile ? OUTER : SIDE_RADIUS,
        padding: curvedInset(isMobile),
        display: 'flex',
        flexDirection: 'column',
        gap: space.xl,
      }}
    >
      {side}
    </div>
  )

  // A phone: the media (full bleed for a mockup, else on its own rounded box), then the copy plain on
  // the page under it, in the page's theme, and any facts or blocks under a hairline. No card or tab.
  if (isMobile) {
    return (
      <section ref={rootRef} style={{ display: 'flex', flexDirection: 'column' }}>
        {bleed ? (
          <PhoneBleed>
            <PlayGate.Provider value={mayPlay}>{media}</PlayGate.Provider>
          </PhoneBleed>
        ) : (
          mediaBox
        )}
        <PhoneCopy>{copy}</PhoneCopy>
        {side && <PhoneAside>{side}</PhoneAside>}
        {stack && <div style={{ marginTop: PHONE_ASIDE_GAP }}>{stack}</div>}
      </section>
    )
  }

  return (
    <section ref={rootRef} data-theme={cardTheme} style={vars}>
      <div
        style={{
          background: SURFACE,
          padding: MEDIA_INSET,
          // The foot stays square where the tab carries the surface on.
          borderRadius: `${OUTER} ${OUTER} ${OUTER} 0`,
        }}
      >
        {mediaBox}
      </div>
      {stack && stackBelow ? (
        <>
          <div style={{ display: 'flex' }}>
            <Tab onGrown={holdClip ? markGrown : undefined} flex={`0 1 ${tabWidth(curvedInset(false))}px`}>
              {copy}
            </Tab>
          </div>
          <div style={{ marginTop: SIDE_GAP }}>{stack}</div>
        </>
      ) : stack ? (
        // The tab takes 2 parts and the stack 3 (the sidebar row's split), the tab never under a side card's width.
        <div style={{ display: 'grid', gridTemplateColumns: `minmax(${SIDE_WIDTH}px, 2fr) 3fr`, alignItems: 'start', gap: SIDE_GAP }}>
          <Tab onGrown={holdClip ? markGrown : undefined} flex="none">
            {copy}
          </Tab>
          <div style={{ marginTop: SIDE_GAP, minWidth: 0 }}>{stack}</div>
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: SIDE_GAP }}>
          <Tab onGrown={holdClip ? markGrown : undefined} flex={side ? '1 1 0' : `0 1 ${tabWidth(curvedInset(false))}px`}>
            {copy}
          </Tab>
          {side && (
            <div style={{ flex: `0 0 ${SIDE_WIDTH}px`, marginTop: SIDE_GAP }}>
              <Reveal>{sideCard}</Reveal>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

/**
 * Steps that belong together (Crisp's timeline passes) as one shape: each step's media
 * on the card, its copy on a tab, and the next step's media hanging straight off that
 * tab's foot, the surface turning concave where the tab meets it.
 */
export function CurvedChain({ steps, bleed = false }: { steps: { key: string; media: ReactNode; copy: ReactNode }[]; bleed?: boolean }) {
  const isMobile = useIsMobile()
  const { theme: cardTheme, vars } = useCardTheme()
  const box = (media: ReactNode) => <div style={{ borderRadius: CURVED_INNER, overflow: 'hidden' }}>{media}</div>
  const last = steps.length - 1

  // A phone: each step's media (full bleed with `bleed`), its copy plain on the page under it.
  if (isMobile) {
    return (
      <section style={{ display: 'flex', flexDirection: 'column', gap: spacePx['3xl'] }}>
        {steps.map((step) => (
          <div key={step.key}>
            {bleed ? <PhoneBleed>{step.media}</PhoneBleed> : box(step.media)}
            <PhoneCopy>{step.copy}</PhoneCopy>
          </div>
        ))}
      </section>
    )
  }

  return (
    <section data-theme={cardTheme} style={vars}>
      {steps.map((step, i) => (
        <Fragment key={step.key}>
          <div
            style={{
              background: SURFACE,
              padding: MEDIA_INSET,
              // Over the tab above by 1, so no hairline opens at the join.
              marginTop: i > 0 ? -1 : undefined,
              borderRadius: `${i === 0 ? OUTER : 0} ${OUTER} ${OUTER} 0`,
            }}
          >
            {box(step.media)}
          </div>
          <div style={{ display: 'flex' }}>
            <Tab flex={`0 1 ${tabWidth(curvedInset(false))}px`} joinBelow={i < last}>
              {step.copy}
            </Tab>
          </div>
        </Fragment>
      ))}
    </section>
  )
}

/** A plain rounded card on the same surface, for what has no media and tab of its own. */
export function CurvedPanel({
  as: Tag = 'section',
  style,
  children,
}: {
  as?: ElementType
  style?: CSSProperties
  children: ReactNode
}) {
  const { theme: cardTheme, vars } = useCardTheme()
  const isMobile = useIsMobile()
  // A phone: no card, the content plain on the page on its gutter, in the page's theme.
  if (isMobile) return <Tag style={{ ...style, background: 'none', borderRadius: 0, padding: 0 }}>{children}</Tag>
  return (
    <Tag data-theme={cardTheme} style={{ ...vars, background: SURFACE, borderRadius: OUTER, ...style }}>
      {children}
    </Tag>
  )
}

/** Media with no copy of its own, on a plain card: for when the page's intro carries its words. */
export function CurvedMedia({ children, bleed = false }: { children: ReactNode; bleed?: boolean }) {
  const isMobile = useIsMobile()
  // A mockup runs the phone's full width, with no card round it.
  if (isMobile && bleed) return <PhoneBleed>{children}</PhoneBleed>
  if (isMobile) return <div style={{ borderRadius: CURVED_INNER, overflow: 'hidden' }}>{children}</div>
  return (
    <CurvedPanel style={{ padding: MEDIA_INSET }}>
      <div style={{ borderRadius: CURVED_INNER, overflow: 'hidden' }}>{children}</div>
    </CurvedPanel>
  )
}

/**
 * A tab's copy: the heading, a soft line saying what the media shows, then the
 * paragraphs. `children` take anything else on the same measure (links, or
 * paragraphs that need more than `Prose` carries).
 */
export function CurvedCopy({
  heading,
  caption,
  body,
  level = 2,
  children,
}: {
  heading?: ReactNode
  caption?: string
  body?: Prose
  /** The heading's level: 3 for copy that sits under a section's own heading. */
  level?: 2 | 3
  children?: ReactNode
}) {
  const Heading = level === 3 ? 'h3' : 'h2'
  const isMobile = useIsMobile()
  // Plain on a phone's page, the copy steps up a size to read like a case study's (20 / 16).
  const heading_ = isMobile ? { ...HEADING, fontSize: '20px' } : HEADING
  const body_ = isMobile ? { ...BODY, fontSize: '16px', lineHeight: 1.5 } : BODY
  return (
    <>
      {(heading || caption) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: space.xs }}>
          {heading && <Heading style={heading_}>{heading}</Heading>}
          {caption && <p style={{ ...BODY, fontSize: '14px', color: TEXT_SOFT }}>{caption}</p>}
        </div>
      )}
      {(body || children) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: space.lg, maxWidth: COPY_MEASURE }}>
          {body &&
            toParagraphs(body).map((paragraph, i) => (
              <p key={i} style={body_}>
                {typeof paragraph === 'string' ? paragraph : <Runs runs={paragraph} />}
              </p>
            ))}
          {children}
        </div>
      )}
    </>
  )
}

/**
 * Carries the cards' theme (and surface) for curved pieces set outside a `CurvedCard`, such as a
 * `CurvedBlocks` laid among other things (Nov 30 2026), so its fill and copy flip like a card's.
 */
export function CurvedThemed({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  const { theme, vars } = useCardTheme()
  const isMobile = useIsMobile()
  // A phone sets curved pieces plain on the page, in its own theme.
  if (isMobile) return <div style={style}>{children}</div>
  return (
    <div data-theme={theme} style={{ ...vars, ...style }}>
      {children}
    </div>
  )
}

/**
 * Headed paragraphs in the side card's style (16 corners, its padding), for a card's `stack`: more copy
 * than one side card holds. By default each is its own card, stacked 12 apart and springing in on its
 * own. `joined` puts them all in one card instead, split by hairlines, each block with a `step` wearing
 * its number before its heading (Nov 30 2026). `wide` (for a card at its full width) sets each block as
 * a row, its heading in a column on the left and its copy beside it. A block's `extra` sits under its
 * copy, across the whole block. On a phone they're rounded cards like the rest of the page.
 */
export function CurvedBlocks({
  blocks,
  joined = false,
  wide = false,
}: {
  blocks: readonly { heading: string; body: Prose; step?: number; extra?: ReactNode }[]
  joined?: boolean
  wide?: boolean
}) {
  const isMobile = useIsMobile()
  const rows = wide && !isMobile
  const card: CSSProperties = {
    background: SURFACE,
    borderRadius: isMobile ? OUTER : SIDE_RADIUS,
    padding: curvedInset(isMobile),
    display: 'flex',
    flexDirection: 'column',
    gap: space.xl,
  }
  const copy = (block: (typeof blocks)[number]) => (
    <CurvedCopy
      heading={
        block.step === undefined ? (
          block.heading
        ) : (
          <span style={{ display: 'flex', alignItems: 'baseline', gap: space.md }}>
            <span style={{ color: TEXT_SOFT, fontVariantNumeric: 'tabular-nums' }}>{block.step}</span>
            {block.heading}
          </span>
        )
      }
      body={block.body}
      level={3}
    />
  )
  // A phone: plain blocks on the page, each under a hairline.
  if (isMobile) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {blocks.map((block, i) => (
          <PhoneAside key={block.heading} style={i === 0 ? { marginTop: 0 } : undefined}>
            {copy(block)}
            {block.extra}
          </PhoneAside>
        ))}
      </div>
    )
  }
  if (joined) {
    return (
      <Reveal>
        <div style={{ ...card, gap: 0 }}>
          {blocks.map((block, i) => (
            <div
              key={block.heading}
              style={{
                // As a row, CurvedCopy's heading and copy fall into the two columns, and `extra` spans both.
                ...(rows
                  ? { display: 'grid', gridTemplateColumns: '200px minmax(0, 1fr)', columnGap: space['2xl'], rowGap: space.xl }
                  : { display: 'flex', flexDirection: 'column', gap: space.xl }),
                ...(i === 0 ? null : { borderTop: '1px solid var(--color-border-subtle)', marginTop: space.xl, paddingTop: space.xl }),
              }}
            >
              {copy(block)}
              {block.extra && <div style={{ gridColumn: '1 / -1', minWidth: 0 }}>{block.extra}</div>}
            </div>
          ))}
        </div>
      </Reveal>
    )
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: SIDE_GAP }}>
      {blocks.map((block) => (
        <Reveal key={block.heading}>
          <div style={card}>
            {copy(block)}
            {block.extra}
          </div>
        </Reveal>
      ))}
    </div>
  )
}

/** Headed lists of filled chips (Tools / Skills, Role / Team / Partners), for a card's `side`. */
export function CurvedFacts({ facts }: { facts: { heading: string; items: string[] }[] }) {
  return (
    <>
      {facts.map((fact) => (
        <div key={fact.heading} style={{ display: 'flex', flexDirection: 'column', gap: space.lg }}>
          <h2 style={HEADING}>{fact.heading}</h2>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: space.sm }}>
            {fact.items.map((item) => (
              <li key={item}>
                <Chip filled>{item}</Chip>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}
