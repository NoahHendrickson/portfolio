import { Children, isValidElement, type ComponentProps, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import Appear from './Appear'
import Header from './Header'
import { PhoneBleed } from './PhoneCrop'
import { SheetLinks } from './Sheet'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { PAGE_BG, TEXT } from '../sheetStyle'
import {
  QUIET_GAP,
  QUIET_INNER_RADIUS,
  QUIET_INSET,
  QUIET_MAX,
  QUIET_PANEL,
  QUIET_RADIUS,
  QUIET_SCROLL_STOP,
  QUIET_SHADOW,
  QUIET_SOFT,
  QUIET_TUCK,
  quietSectionGap,
  splitLead,
} from '../quietStyle'

/*
  The quiet project layout's pieces (values and history in `quietStyle.ts`). A page is a `QuietPage`
  holding `QuietSection`s; each is a `Lead`, its media in `QuietMedia`, then any `TextColumns` and
  `QuietCard`s.
*/

/** The page: the plain shell, one column, with Back and Contact as text. */
export function QuietPage({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  return (
    // `clip`, so the kit board's breakout never adds a sideways scroll.
    <div style={{ position: 'relative', minHeight: '100vh', background: PAGE_BG, color: TEXT, overflowX: 'clip' }}>
      <div style={isMobile ? { paddingInline: space.lg } : { width: QUIET_MAX, margin: '0 auto' }}>
        <div style={{ paddingTop: isMobile ? 0 : 6 }}>
          <Header leading="back" showProfile={false} barInset="0px" quiet />
        </div>
        {children}
        <div aria-hidden style={{ height: quietSectionGap(isMobile) }} />
      </div>
    </div>
  )
}

/** One section: a name for links and screen readers, its parts stacked, each coming in as you reach it. */
export function QuietSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const isMobile = useIsMobile()
  return (
    <section id={id} aria-label={title} style={{ scrollMarginTop: QUIET_SCROLL_STOP - quietSectionGap(isMobile), paddingTop: quietSectionGap(isMobile) }}>
      <h2 className="sr-only">{title}</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? space.xl : QUIET_GAP }}>
        {/* A row of cards brings its own in, one after the other. */}
        {Children.map(children, (child) => (isValidElement(child) && child.type !== CardRow && child.type !== TextCards ? <Appear>{child}</Appear> : child))}
      </div>
    </section>
  )
}

type DuoProps = {
  text: string
  /** Set in the first tone, ahead of `text`, which is then all in the second. */
  head?: string
  /** A phrase to link, in either tone. With `onClick` it is a button instead. */
  link?: { text: string; href?: string; onClick?: (e: MouseEvent<HTMLButtonElement>) => void }
}

/** `text`, with the link's phrase as a link where it holds it. */
function Linked({ text, link }: { text: string; link?: DuoProps['link'] }) {
  const at = link ? text.indexOf(link.text) : -1
  if (!link || at < 0) return text
  // A mailto opens in place.
  const tab = link.href?.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : null
  return (
    <>
      {text.slice(0, at)}
      {link.onClick ? (
        <button type="button" onClick={link.onClick} className="quiet-inline-link">
          {link.text}
        </button>
      ) : (
        <a href={link.href} {...tab} className="quiet-inline-link">
          {link.text}
        </a>
      )}
      {text.slice(at + link.text.length)}
    </>
  )
}

/** Text in two tones: the first sentence in full ink, the rest softer. */
function Duo({ text, head, link }: DuoProps) {
  const [first, rest] = head ? [head, ` ${text}`] : splitLead(text)
  return (
    <>
      <span style={{ color: TEXT }}>
        <Linked text={first} link={link} />
      </span>
      <Linked text={rest} link={link} />
    </>
  )
}

/** A section's opening text, large. */
export function Lead({ max = 820, style, ...duo }: DuoProps & { max?: number; style?: CSSProperties }) {
  const isMobile = useIsMobile()
  return (
    <p
      style={{
        margin: 0,
        maxWidth: max,
        paddingBottom: isMobile ? 0 : space.lg,
        fontSize: isMobile ? 21 : 27,
        lineHeight: 1.3,
        fontWeight: 450,
        letterSpacing: '-0.018em',
        color: QUIET_SOFT,
        textWrap: 'pretty',
        ...style,
      }}
    >
      <Duo {...duo} />
    </p>
  )
}

/** Opening text with its links at the right, or under it on a phone. `children` go under the text. */
export function LeadWithLinks({ links = [], style, children, ...lead }: DuoProps & { max?: number; links?: { label: string; href: string }[]; style?: CSSProperties; children?: ReactNode }) {
  const isMobile = useIsMobile()
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        alignItems: isMobile ? 'flex-start' : 'flex-end',
        justifyContent: 'space-between',
        gap: isMobile ? space.lg : space['3xl'],
        ...style,
      }}
    >
      <div>
        <Lead {...lead} style={{ paddingBottom: 0 }} />
        {children}
      </div>
      {links.length > 0 && (
        <div style={{ flexShrink: 0 }}>
          <SheetLinks links={links} />
        </div>
      )}
    </div>
  )
}

/**
 * A page's opening: its logo, if it has one, then the intro in the two tones with the links beside it.
 * `meta` is the small line under that (what kind of project, and when).
 */
export function QuietIntro({
  title,
  logo,
  meta = [],
  children,
  ...lead
}: Omit<ComponentProps<typeof LeadWithLinks>, 'style'> & { title: string; logo?: ReactNode; meta?: string[] }) {
  const isMobile = useIsMobile()
  return (
    <header style={{ paddingTop: isMobile ? space.xl : space['3xl'], paddingBottom: isMobile ? space['2xl'] : space['4xl'] }}>
      <h1 className="sr-only">{title}</h1>
      {logo}
      <LeadWithLinks max={940} {...lead} style={{ paddingTop: logo ? (isMobile ? space['2xl'] : space['3xl']) : 0 }}>
        {children}
        {meta.length > 0 && <p style={{ margin: `${space.lg} 0 0`, fontSize: 16, lineHeight: 1.5, color: QUIET_SOFT }}>{meta.join(' / ')}</p>}
      </LeadWithLinks>
    </header>
  )
}

/** Body text in the same two tones, all of it regular weight (the user's ask, Dec 7 2026). */
export function Note({ style, ...duo }: DuoProps & { style?: CSSProperties }) {
  return (
    <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: QUIET_SOFT, textWrap: 'pretty', ...style }}>
      <Duo {...duo} />
    </p>
  )
}

/** Notes two across, on the cards' own columns, or three; stacked on a phone. */
export function TextColumns({ columns = 2, children }: { columns?: 2 | 3; children: ReactNode }) {
  const isMobile = useIsMobile()
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : `repeat(${columns}, minmax(0, 1fr))`,
        columnGap: columns === 3 ? space['3xl'] : QUIET_GAP,
        rowGap: isMobile ? space.xl : space['3xl'],
        paddingBlock: isMobile ? 0 : space.lg,
      }}
    >
      {Children.map(children, (child) => (
        <div style={{ maxWidth: 540 }}>{child}</div>
      ))}
    </div>
  )
}

/** A clip or picture on its own backdrop: rounded, with nothing round it. Edge to edge on a phone. */
export function QuietMedia({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  return (
    <PhoneBleed>
      <div style={isMobile ? undefined : { borderRadius: QUIET_RADIUS, overflow: 'hidden' }}>{children}</div>
    </PhoneBleed>
  )
}

/** Cards side by side, or one to a row on a phone. `still` leaves it to the children to come in. */
export function CardRow({ still = false, children }: { still?: boolean; children: ReactNode }) {
  const isMobile = useIsMobile()
  return (
    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))', gap: isMobile ? space.lg : QUIET_GAP }}>
      {still
        ? children
        : Children.map(children, (child, i) => (
            <Appear order={i} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0 }}>
              {child}
            </Appear>
          ))}
    </div>
  )
}

/** Light cards of text alone, up to three across, tucked close under the media they belong to. */
export function TextCards({ columns = 2, children }: { columns?: 1 | 2 | 3; children: ReactNode }) {
  const isMobile = useIsMobile()
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : `repeat(${columns}, minmax(0, 1fr))`,
        gap: QUIET_TUCK,
        paddingTop: QUIET_TUCK,
      }}
    >
      {Children.map(children, (child, i) => (
        <Appear order={i} style={{ background: QUIET_PANEL, borderRadius: QUIET_RADIUS, padding: isMobile ? 20 : 32 }}>
          {child}
        </Appear>
      ))}
    </div>
  )
}

/** A light card: its text inside at the top, a close-up standing under it. */
export function QuietCard({ text, children, style }: { text: ReactNode; children: ReactNode; style?: CSSProperties }) {
  const isMobile = useIsMobile()
  return (
    <figure
      style={{
        margin: 0,
        minWidth: 0,
        boxSizing: 'border-box',
        background: QUIET_PANEL,
        borderRadius: QUIET_RADIUS,
        overflow: 'hidden',
        padding: isMobile ? 20 : 32,
        display: 'flex',
        flexDirection: 'column',
        gap: isMobile ? 20 : 32,
        ...style,
      }}
    >
      <figcaption>{text}</figcaption>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
    </figure>
  )
}

/** A window's light edge, which keeps it off a dark page's card. */
const WINDOW_EDGE = 'inset 0 0 0 1px rgb(255 255 255 / 0.14)'
/** A split card's padding, and how far its window stands in from the right card's right. */
const SPLIT_INSET = 32

type SplitCard = { text: ReactNode; alt: string }
type WindowPicture = { src: string; alt: string; width: number; height: number }

/**
 * A whole app window standing in a light card and running off its foot. `side="right"` has it run off the
 * card's left as well, so its top right shows. `shown` is how much of its height shows at least, as a share
 * of its width; `zoom` draws it wider than its box.
 */
export function CardWindow({ picture, shown, side, zoom = 1 }: { picture: WindowPicture; shown: number; side?: 'right'; zoom?: number }) {
  const isMobile = useIsMobile()
  const pad = isMobile ? 20 : 32
  const radius = side ? '0 14px 0 0' : '14px 14px 0 0'
  return (
    <div
      style={{
        position: 'relative',
        alignSelf: 'stretch',
        flex: 1,
        minWidth: 0,
        marginBottom: -pad,
        marginLeft: side ? -pad : 0,
        borderRadius: radius,
        boxShadow: QUIET_SHADOW,
      }}
    >
      {/* Its least height. An aspect ratio would widen it once the row makes it taller. */}
      <div style={{ paddingTop: `${shown * 100}%` }} />
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: radius }}>
        <img
          src={picture.src}
          alt={picture.alt}
          width={picture.width}
          height={picture.height}
          loading="lazy"
          decoding="async"
          style={{ position: 'absolute', top: 0, right: 0, width: `${zoom * 100}%`, maxWidth: 'none', height: 'auto' }}
        />
        <div style={{ position: 'absolute', inset: side ? '0 0 -2px -2px' : '0 0 -2px', borderRadius: radius, boxShadow: WINDOW_EDGE }} />
      </div>
    </div>
  )
}

/**
 * Two light cards with one app window running behind both: the left card shows its left part and the right
 * card carries on past the gap, as if the two were cut out over one picture. It runs off the left card's left
 * and both cards' feet. `shown` is how much of its height shows, as a share of its width. Desktop only.
 */
export function SplitWindowCards({ cards, src, shown }: { cards: [SplitCard, SplitCard]; src: string; shown: number }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gridTemplateRows: 'auto auto', columnGap: QUIET_GAP }}>
      {cards.map(({ text, alt }, i) => {
        // The picture spans both cards and the gap, less the right card's inset.
        const right = i === 1
        const width = right ? `calc(200% + ${SPLIT_INSET + QUIET_GAP}px)` : `calc(200% + ${QUIET_GAP - SPLIT_INSET}px)`
        const radius = right ? '0 14px 0 0' : undefined
        return (
          <figure
            key={alt}
            style={{ display: 'grid', gridRow: 'span 2', gridTemplateRows: 'subgrid', margin: 0, minWidth: 0, overflow: 'hidden', background: QUIET_PANEL, borderRadius: QUIET_RADIUS }}
          >
            <figcaption style={{ padding: SPLIT_INSET }}>{text}</figcaption>
            <div style={{ position: 'relative', marginRight: right ? SPLIT_INSET : 0, borderRadius: radius, boxShadow: QUIET_SHADOW }}>
              <div style={{ position: 'relative', overflow: 'hidden', borderRadius: radius, height: '100%', paddingTop: right ? 0 : `calc((200% + ${QUIET_GAP - SPLIT_INSET}px) * ${shown})` }}>
                <img src={src} alt={alt} loading="lazy" decoding="async" style={{ position: 'absolute', top: 0, [right ? 'right' : 'left']: 0, width, maxWidth: 'none', height: 'auto' }} />
                <div style={{ position: 'absolute', inset: right ? '0 0 -2px -2px' : '0 -2px -2px', borderRadius: radius, boxShadow: WINDOW_EDGE }} />
              </div>
            </div>
          </figure>
        )
      })}
    </div>
  )
}

/** A close-up cut out of the app, on a light card. `width` is how wide it stands, at most. */
export function Closeup({ src, srcSet, alt, aspect, width }: { src: string; srcSet?: string; alt: string; aspect: string; width?: number }) {
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? 'auto, 620px' : undefined}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={{ display: 'block', width: '100%', maxWidth: width, height: 'auto', aspectRatio: aspect, borderRadius: QUIET_INNER_RADIUS, boxShadow: QUIET_SHADOW }}
    />
  )
}

/** An inset surface's border round its stage, and the concave turn under its card. */
const INSET = { border: QUIET_INSET, curve: 28 }

/**
 * One surface (Dec 7 2026): a card holding the text, only as tall as it is, which runs on as a thin border
 * round the stage beside it and turns concave under the card. The card is on the left, or the right with
 * `flip`. One card on a phone, the stage first. The stage rounds its own corners at
 * `QUIET_INNER_RADIUS`, and is stretched where the text runs taller than it.
 */
export function InsetSurface({ fill = QUIET_PANEL, stage, text, flip = false }: { fill?: string; stage: ReactNode; text: ReactNode; flip?: boolean }) {
  const isMobile = useIsMobile()
  const { border, curve } = INSET
  const r = QUIET_RADIUS
  // Anything muted in the text reads too faint on the fill in dark mode, so it takes the page's second tone.
  const soft = { '--color-text-muted': QUIET_SOFT } as CSSProperties
  if (isMobile) {
    return (
      <div style={{ background: fill, borderRadius: r, padding: border }}>
        {stage}
        <div style={{ ...soft, display: 'flex', flexDirection: 'column', gap: 28, padding: '20px 12px 16px' }}>{text}</div>
      </div>
    )
  }
  const card = (
    // 1 under the border, so no seam shows between the two.
    <div
      key="card"
      style={{
        position: 'relative',
        [flip ? 'marginLeft' : 'marginRight']: -1,
        background: fill,
        borderRadius: flip ? `0 ${r}px ${r}px 0` : `${r}px 0 0 ${r}px`,
        padding: '32px 32px 36px',
        // The stage always runs on past the card, so there's room for the curve under it.
        marginBottom: curve * 2,
      }}
    >
      <div style={{ ...soft, display: 'flex', flexDirection: 'column', gap: 40 }}>{text}</div>
      <span
        aria-hidden
        style={{
          position: 'absolute',
          top: 'calc(100% - 1px)',
          [flip ? 'left' : 'right']: 0,
          width: curve + 1,
          height: curve + 1,
          background: `radial-gradient(circle ${curve}px at ${flip ? '100%' : '0'} 100%, transparent ${curve - 0.5}px, ${fill} ${curve}px)`,
        }}
      />
    </div>
  )
  const frame = (
    <div key="stage" style={{ alignSelf: 'stretch', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', background: fill, borderRadius: flip ? `${r}px 0 ${r}px ${r}px` : `0 ${r}px ${r}px ${r}px`, padding: border }}>
      {stage}
    </div>
  )
  return (
    <div style={{ display: 'grid', gridTemplateColumns: flip ? 'minmax(0, 3fr) minmax(0, 2fr)' : 'minmax(0, 2fr) minmax(0, 3fr)', alignItems: 'start' }}>
      {flip ? [frame, card] : [card, frame]}
    </div>
  )
}
