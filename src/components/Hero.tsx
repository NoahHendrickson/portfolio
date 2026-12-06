import { useEffect, useState, type ReactNode } from 'react'
import { Check, Copy, LinkedinLogo } from '@phosphor-icons/react'
import { color, control, radius, space, type } from '../design-system/tokens'
import AppLink from '../AppLink'
import {
  NO3Y_CARD,
  ONBOARDING_CARD,
  STAT_BUILDER_CARD,
  type WorkCard,
} from '../data/workCards'
import { useIsMobile } from '../hooks/useIsMobile'
import { HEART_ROWS } from '../pixelFaces'
import LeafMark from './LeafMark'
import Popover from './Popover'

const EMAIL = 'noahjames017@gmail.com'
const LINKEDIN_URL = 'https://www.linkedin.com/in/noah-hendrickson-808959192/'

const TEXT = color.text.primary
const MUTED = color.text.muted
const AVATAR = 26
/**
 * The name popover's photo, and so its width: wide enough that the email row
 * (icon, gap and 170 of address) clears the hairline's 8 margins with a couple
 * of px to spare, rather than running past them to the panel's edge.
 */
const PREVIEW = 212
/** A card thumbnail's width in its popover. */
const THUMB = 360
/**
 * A card popover's caption row: inset 4 all round inside the panel's cream
 * and 4 under the art, so the View button has 8 above it and 8 below — 12
 * above read as the button sitting low. The name sits a further `CAPTION_LEAD` in, 12 off the panel's edge.
 */
const CAPTION_INSET = 4
const CAPTION_GAP = 4
const CAPTION_LEAD = 4

/** A box out of a card's art, which is `size` (its master's pixels) whole. */
type Crop = { size: [number, number]; x: number; y: number; w: number; h: number }

/**
 * Onboarding's thumbnail is a crop of its 1810 × 1000 card, tight round the
 * window so it fills the frame, still running off the foot as it does on the
 * Work tab: 60 either side of the window (the export sits it 27px right of
 * centre, so the crop recentres it) and 60 above.
 */
const ONBOARDING_CROP: Crop = { size: [1810, 1000], x: 148, y: 82, w: 1568, h: 918 }
/**
 * no3y Code's thumbnail, behind "AI every day": its card art whole (the Flat
 * Glass new agent screen, 16:9). It used to share a fanned pair of cards with
 * Crisp; the user dropped Crisp (Nov 30 2026).
 */
const NO3Y_CROP: Crop = { size: [2560, 1440], x: 0, y: 0, w: 2560, h: 1440 }
/** D2 Conflux's card is a zoomed cut, shown whole. */
const STAT_BUILDER_CROP: Crop = { size: [1392, 769], x: 0, y: 0, w: 1392, h: 769 }
/** The Psychespeeders icon beside "built a tool", off the pixel-art set. */
const GEAR_ICON = 20
/** The leaf mark beside "AI every day". */
const LEAF_ICON = 20

/**
 * For an icon leading a trigger set with `iconAlign="baseline"`: sat on the
 * baseline, an icon taller than the capitals towers over them, so this drops
 * it by half its overhang to centre it on the cap height (Geist's ~0.7em).
 * In `em`, so it holds if the body size changes.
 */
function capCentre(size: number) {
  return `translateY(calc((${size}px - 0.7em) / 2))`
}

/**
 * A little more room before an icon-led trigger than a plain space, so the
 * icon reads with the words after it rather than the one before — and the
 * open tab, which reaches 8 past the icon, clears that word.
 */
const LEAD_ROOM = '4px'

/**
 * The pixel heart beside "using data, UX research, and empathy": 9 × 7
 * squares (18 × 14), drawn at 2px a square like the rail's glyphs, in Meridial's
 * magenta (the onboarding page's accent) with two lighter squares for a shine.
 */
const HEART = HEART_ROWS
const HEART_INK: Record<string, string> = { '#': '#cb52b9', '+': '#e5a8dc' }
const HEART_SQUARE = 2

/** As `LeafMark`, one path per colour so no seams show between squares. */
const HEART_PATHS = (() => {
  const byInk = new Map<string, string>()
  HEART.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const ink = HEART_INK[ch]
      if (ink) byInk.set(ink, `${byInk.get(ink) ?? ''}M${x} ${y}h1v1h-1z`)
    }),
  )
  return [...byInk]
})()

function PixelHeart() {
  const w = HEART[0].length
  const h = HEART.length
  return (
    <svg
      aria-hidden
      width={w * HEART_SQUARE}
      height={h * HEART_SQUARE}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      style={{ display: 'block', flexShrink: 0, transform: capCentre(h * HEART_SQUARE) }}
    >
      {HEART_PATHS.map(([ink, d]) => (
        <path key={ink} d={d} fill={ink} />
      ))}
    </svg>
  )
}

const CONTACT_ROW: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: space.sm,
  padding: 0,
  border: 'none',
  background: 'none',
  color: color.ink.secondary,
  fontFamily: 'inherit',
  ...type['body-s'],
  whiteSpace: 'nowrap',
  textDecoration: 'underline',
  textUnderlineOffset: '3px',
  cursor: 'pointer',
}

/**
 * The name popover's contact rows, under a hairline: the email copies and
 * confirms with a check, as the Contact tab's does, and LinkedIn opens a tab.
 */
function ContactRows() {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timeout = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timeout)
  }, [copied])

  return (
    <span
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: space.sm,
        margin: '0 8px',
        padding: '12px 0 8px',
        borderTop: `1px solid ${color.border.ink}`,
      }}
    >
      <button
        type="button"
        style={CONTACT_ROW}
        onClick={() => {
          navigator.clipboard?.writeText(EMAIL)
          setCopied(true)
        }}
      >
        {copied ? <Check size={16} color={color.accent.default} /> : <Copy size={16} />}
        <span>{copied ? 'Copied!' : EMAIL}</span>
      </button>
      <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" style={CONTACT_ROW}>
        <LinkedinLogo size={16} />
        <span>LinkedIn</span>
      </a>
    </span>
  )
}

/**
 * The avatar and the name in the title, opening a larger copy of the photo, a line about
 * me and how to reach me. The scrolling home passes its own avatar and name (`children`).
 */
export function NameTag({ children, gap }: { children?: ReactNode; gap?: number }) {
  return (
    <Popover
      gap={gap}
      content={(opened) => (
        // The headline's tracking is inherited in px, so the panel sets its own.
        <span style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: `${PREVIEW}px`, letterSpacing: 0 }}>
          {opened ? (
            <img
              src="/profile.webp"
              alt="Noah"
              width={PREVIEW}
              height={PREVIEW}
              decoding="async"
              style={{
                display: 'block',
                width: `${PREVIEW}px`,
                height: `${PREVIEW}px`,
                borderRadius: radius.md,
                objectFit: 'cover',
              }}
            />
          ) : (
            <span
              aria-hidden
              style={{
                display: 'block',
                width: `${PREVIEW}px`,
                height: `${PREVIEW}px`,
                borderRadius: radius.md,
              }}
            />
          )}
          {/* The copy sits 12 in from the panel's edge (its own 8 and the
              panel's 4) and 12 under the photo, a step looser than the
              photo's thin 4 of cream. */}
          <span style={{ ...type['body-m'], padding: '4px 8px 0' }}>
            I&rsquo;m a gamer, athlete, and listen to the same song on repeat for weeks.
          </span>
          <ContactRows />
        </span>
      )}
    >
      {children ?? (
        <>
          <img
            src="/profile-avatar.webp"
            alt=""
            width={AVATAR}
            height={AVATAR}
            decoding="async"
            style={{
              width: `${AVATAR}px`,
              height: `${AVATAR}px`,
              borderRadius: '50%',
              objectFit: 'cover',
              flexShrink: 0,
            }}
          />
          Noah
        </>
      )}
    </Popover>
  )
}

/**
 * The row under a card popover's art: its name and View. Inset 4 inside the
 * panel's own 4 of cream, so the button sits 8 off the panel's right and
 * bottom edges, clear of its corner, and 8 under the art; the name sits 12
 * off the panel's left edge.
 */
function CardCaption({ card }: { card: WorkCard }) {
  return (
    <span
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: CAPTION_INSET,
      }}
    >
      <span style={{ ...type['label-m'], paddingLeft: CAPTION_LEAD }}>{card.title}</span>
      <ViewLink href={card.href} />
    </span>
  )
}

/**
 * The popover's View button: an in-app link on the system's button shape,
 * hand-built because `Button` renders a `<button>` (as `OutLink` is). It is
 * ink on the cream panel rather than the orange accent, and eases to the
 * secondary ink on hover.
 */
function ViewLink({ href }: { href: string }) {
  const [hovered, setHovered] = useState(false)
  const fill = hovered ? color.ink.secondary : color.ink.default

  return (
    <AppLink
      href={href}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        flexShrink: 0,
        height: control.sm,
        boxSizing: 'border-box',
        padding: `0 ${space.lg}`,
        borderRadius: radius.full,
        border: 'none',
        background: fill,
        color: color.bg.cream,
        ...type['label-m'],
        textDecoration: 'none',
        whiteSpace: 'nowrap',
        transition: 'background 150ms ease',
      }}
    >
      View
    </AppLink>
  )
}

/**
 * A phrase in the copy that opens a project as its Work card thumbnail,
 * linking to its page: "using data, UX research, and empathy" opens the
 * Meridial onboarding study (the research-led one) and "built a tool" opens
 * D2 Conflux, and "AI every day" opens no3y Code.
 */
function CardTag({
  card,
  crop,
  gap,
  iconAlign,
  thumb = THUMB,
  children,
}: {
  card: WorkCard
  crop: Crop
  gap?: number
  iconAlign?: 'center' | 'baseline'
  /**
   * The thumbnail's least width. A long trigger wants a wider one, or the
   * panel only just clears the tab and the tab reads as the panel's whole
   * top edge rather than a tab sat in its middle.
   */
  thumb?: number
  children: ReactNode
}) {
  return (
    <Popover
      content={(opened) => (
        <span
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: CAPTION_GAP,
            // At least the thumbnail's width, and otherwise filling the panel:
            // a long trigger holds the panel wider than that (it has to clear
            // the tab and its fillet), and fixed at the thumbnail's width the
            // spare width all landed on the right.
            minWidth: `min(${thumb}px, calc(100vw - 64px))`,
          }}
        >
          {/* The art links too, but only View takes a tab stop. */}
          <AppLink
            href={card.href}
            tabIndex={-1}
            style={{
              position: 'relative',
              display: 'block',
              aspectRatio: `${crop.w} / ${crop.h}`,
              overflow: 'hidden',
              borderRadius: radius.md,
              // An outline paints over the art, where an inset shadow would sit under it.
              outline: `1px solid ${color.border.ink}`,
              outlineOffset: '-1px',
            }}
          >
            {opened && (
              <img
                src={card.art.src}
                srcSet={card.art.srcSet}
                sizes={`${Math.round((thumb * crop.size[0]) / crop.w)}px`}
                alt={card.art.alt}
                width={crop.size[0]}
                height={crop.size[1]}
                decoding="async"
                style={{
                  position: 'absolute',
                  left: `${(-crop.x / crop.w) * 100}%`,
                  top: `${(-crop.y / crop.h) * 100}%`,
                  width: `${(crop.size[0] / crop.w) * 100}%`,
                  height: `${(crop.size[1] / crop.h) * 100}%`,
                  maxWidth: 'none',
                }}
              />
            )}
          </AppLink>
          <CardCaption card={card} />
        </span>
      )}
      gap={gap}
      iconAlign={iconAlign}
    >
      {children}
    </Popover>
  )
}

/**
 * The Me tab's opening block. The sizes sit off the shared type ramp — the
 * Figma frame (`320:30805`) sets them directly: a 24px medium title over an
 * 18px subtitle, then 16px body copy (the frame's 18 until Nov 9 2026), all
 * small enough now that nothing needs to clamp with the column.
 */
export default function Hero() {
  const isMobile = useIsMobile()

  const subtitle: React.CSSProperties = {
    margin: 0,
    fontSize: '18px',
    fontWeight: 500,
    lineHeight: 1.3,
    letterSpacing: 0,
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '16px' : '24px' }}>
      <h1
        style={{
          margin: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '24px',
          fontWeight: 500,
          lineHeight: 1.1,
          letterSpacing: 0,
          color: TEXT,
        }}
      >
        Hi, I&rsquo;m
        <NameTag />
      </h1>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <p style={{ ...subtitle, color: TEXT }}>Product Designer &amp;</p>
        <p style={{ ...subtitle, color: MUTED }}>Design Engineer x Builder x Diva</p>
      </div>

      <HeroParagraphs />
    </div>
  )
}

/**
 * Hi's three paragraphs, shared by the tabbed home's `Hero` and the scrolling
 * home's intro (`ScrollHome`), which can show only some of them (`include`, by
 * index) and at its own size.
 */
export function HeroParagraphs({
  maxWidth = 700,
  include = [0, 1, 2],
  fontSize = 16,
  color: ink = TEXT,
}: {
  maxWidth?: number | string
  include?: number[]
  fontSize?: number | string
  color?: string
}) {
  const body: React.CSSProperties = {
    margin: 0,
    maxWidth: typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
    fontSize: typeof fontSize === 'number' ? `${fontSize}px` : fontSize,
    fontWeight: 400,
    lineHeight: 1.4,
    letterSpacing: 0,
  }
  const show = (index: number) => include.includes(index)

  return (
    <>
      {show(0) && (
        <p style={{ ...body, color: ink }}>
          I&rsquo;m a super fast learner and eager to explore and embrace new tech, ideas
          and workflows to hone my craft. I design with{' '}
          <span style={{ marginLeft: LEAD_ROOM }}>
            <CardTag card={NO3Y_CARD} crop={NO3Y_CROP} gap={4} iconAlign="baseline">
              <span style={{ display: 'block', transform: capCentre(LEAF_ICON) }}>
                <LeafMark size={LEAF_ICON} />
              </span>
              AI every day
            </CardTag>
          </span>
          , and I&rsquo;m comfortable in this evolving era of the industry because it
          empowers me to explore, design, build and iterate faster than ever before. I
          have multiple years of experience{' '}
          <span style={{ marginLeft: LEAD_ROOM }}>
            <CardTag card={ONBOARDING_CARD} crop={ONBOARDING_CROP} gap={4} iconAlign="baseline">
              <PixelHeart />
              using data, UX research, and empathy
            </CardTag>
          </span>{' '}
          to solve business problems with product design.
        </p>
      )}
      {show(1) && (
        <p style={{ ...body, color: ink }}>
          I&rsquo;ve worked on consumer-facing products and features like onboarding
          users, driving engagement and simple flows. I also got to design
          complex workflows, admin tools and user management systems. Using words,
          diagrams and research, I laid out clear conceptual models that served as
          the blueprint for the UX/UI.
        </p>
      )}
      {show(2) && (
        <p style={{ ...body, color: ink }}>
          I spend much of my free time gaming, hanging with friends and exercising. I
          have been a hardcore gamer for more than a decade. My most played and
          favorite game is Destiny 2. Participating in World First races and other PvE
          challenges requires a lot of optimization. So I designed and{' '}
          <span style={{ marginLeft: LEAD_ROOM }}>
            <CardTag card={STAT_BUILDER_CARD} crop={STAT_BUILDER_CROP} gap={4} iconAlign="baseline">
              <img
                src="/work/pixel-art/psyche-speeders.webp"
                alt=""
                width={GEAR_ICON}
                height={GEAR_ICON}
                style={{
                  display: 'block',
                  width: `${GEAR_ICON}px`,
                  height: `${GEAR_ICON}px`,
                  flexShrink: 0,
                  transform: capCentre(GEAR_ICON),
                }}
              />
              built a tool
            </CardTag>
          </span>{' '}
          to help with that.
        </p>
      )}
    </>
  )
}
