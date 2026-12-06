import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react'
import { ArrowLeft, ArrowRight, CaretLeft, CaretRight } from '@phosphor-icons/react'
import { designNotes, entries, type Bullet, type Entry } from '../data/experience'

/*
  About me's right side on the scrolling home, its last section (Dec 6 2026; Hi's at first): a plain list of text, no
  card. Where I've been is a row per role, its dates faint and the role and
  company at full strength; How I design is a row per idea. A row opens its
  page in the same spot: Back at the top, the copy (`data/experience.ts`, the
  tabbed home's) under it, and arrows that turn a long role's pages and then run
  on to the next row. Escape goes back; the arrow keys and a sideways swipe turn
  pages. On a desktop the list and every page are mounted and stacked in one
  cell, so the controls never move. The look is `.intro-*` in `index.css`.
*/

type Page = {
  paragraphs?: string[]
  hits?: Entry['hits']
  bullets?: Bullet[]
}

/** A row in the list, and the pages it opens. */
type Item = {
  /** The faint words a row opens on: a role's dates, an idea's number. */
  aside: string
  /** The row's words. */
  title: string
  /** After the title in the row, under it on the page. */
  company?: string
  /** The page's heading, where it says more than the row. */
  heading?: string
  pages: Page[]
}

function role(entry: Entry, pages: Page[]): Item {
  const [company, dates] = entry.detail.split(' / ')
  return { aside: dates, title: entry.role.replace(' @', ''), company, pages }
}

const [invisible, amazon] = entries

/** The ideas' short names for the list, in `designNotes` order; each page opens on its note's full title. */
const NOTE_NAMES = ['AI tools, every day', 'Multiple agents at once', 'Copying patterns from the labs', 'Clear, simple concept models']

const GROUPS: { label: string; numbered?: boolean; items: Item[] }[] = [
  {
    label: 'Where I’ve been',
    items: [
      role(invisible, [
        { paragraphs: invisible.paragraphs.slice(0, 1), hits: invisible.hits },
        { paragraphs: invisible.paragraphs.slice(1) },
        { bullets: invisible.bullets },
      ]),
      role(amazon, [{ paragraphs: amazon.paragraphs }, { bullets: amazon.bullets }]),
    ],
  },
  {
    label: 'How I design',
    numbered: true,
    items: designNotes.map((note, i) => ({
      aside: String(i + 1).padStart(2, '0'),
      title: NOTE_NAMES[i],
      heading: note.title,
      pages: [{ paragraphs: note.paragraphs }],
    })),
  },
]

/** Every page in order, so the arrows can run from one row's last page to the next row's first. */
const STOPS = GROUPS.flatMap((group) =>
  group.items.flatMap((item) => item.pages.map((page, index) => ({ group, item, page, index }))),
)
const firstStop = (item: Item) => STOPS.findIndex((stop) => stop.item === item)

/** px of sideways trackpad travel that turns a page, and the quiet that ends a swipe's inertia. */
const WHEEL_STEP = 40
const WHEEL_REST_MS = 140
/** px a touch has to travel sideways to turn a page. */
const SWIPE = 44

function PageCopy({ item, page }: { item: Item; page: Page }) {
  return (
    <>
      <header>
        {item.company && <p className="intro-dates">{item.aside}</p>}
        <h3 className="intro-title">{item.heading ?? item.title}</h3>
        {item.company && <p className="intro-title">{item.company}</p>}
      </header>
      <div className="intro-body">
        {page.paragraphs?.map((p) => <p key={p}>{p}</p>)}
        {page.hits && (
          <div>
            <h4>{page.hits.heading}</h4>
            <ul>
              {page.hits.items.map((hit) => {
                const { text, note } = typeof hit === 'string' ? { text: hit, note: '' } : hit
                return (
                  <li key={text}>
                    {text}
                    {note && <span className="intro-note">: {note}</span>}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        {page.bullets && (
          <ul className="intro-bullets">
            {page.bullets.map((bullet) => {
              const { text, result } = typeof bullet === 'string' ? { text: bullet, result: '' } : bullet
              return (
                <li key={text}>
                  {text}
                  {result && <span className="intro-result">{result}</span>}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}

type Props = {
  /** A phone's layout: only what's showing is laid out, so the page is as tall as it. */
  phone?: boolean
}

export default function IntroPager({ phone = false }: Props) {
  /** The open page in `STOPS`, or -1 on the list. */
  const [stop, setStop] = useState(-1)
  const root = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  /** The row that opened the page, which takes the focus again on Back. */
  const opener = useRef<HTMLButtonElement | null>(null)
  const reading = stop >= 0
  // The controls keep the last page's count while they fade out.
  const [last, setLast] = useState(0)
  if (reading && stop !== last) setLast(stop)
  const { item, index, group } = STOPS[last]
  // A role counts its own pages; the ideas are a page each, so they count together.
  const count = group.numbered ? group.items.length : item.pages.length
  const at = group.numbered ? group.items.indexOf(item) : index

  const wasReading = useRef(false)
  useEffect(() => {
    if (wasReading.current === reading) return
    wasReading.current = reading
    ;(reading ? back.current : opener.current)?.focus({ preventScroll: true })
  }, [reading])

  /** Turns from an open page; back past the first one is the list. */
  const turn = useCallback((by: number) => setStop((s) => (s < 0 ? s : Math.min(STOPS.length - 1, s + by))), [])

  // A trackpad's sideways swipe turns one page, its inertia swallowed, so the browser's own
  // back / forward swipe doesn't fire. Up-and-down scrolling passes through.
  useEffect(() => {
    const el = root.current
    if (!el || !reading) return
    let run = 0
    let locked = false
    let rest = 0
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      window.clearTimeout(rest)
      rest = window.setTimeout(() => {
        locked = false
        run = 0
      }, WHEEL_REST_MS)
      if (locked) return
      run += event.deltaX
      if (Math.abs(run) < WHEEL_STEP) return
      turn(Math.sign(run))
      locked = true
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      window.clearTimeout(rest)
    }
  }, [turn, reading])

  const onKeyDown = (event: KeyboardEvent) => {
    if (!reading || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === 'Escape') setStop(-1)
    else if (event.key === 'ArrowRight') turn(1)
    else if (event.key === 'ArrowLeft') turn(-1)
    else return
    event.preventDefault()
  }
  const onTouchStart = (event: TouchEvent) => {
    touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }
  }
  const onTouchEnd = (event: TouchEvent) => {
    const from = touch.current
    touch.current = null
    if (!from) return
    const dx = event.changedTouches[0].clientX - from.x
    const dy = event.changedTouches[0].clientY - from.y
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) turn(-Math.sign(dx))
  }

  return (
    <div
      ref={root}
      className="intro-pager"
      data-phone={phone || undefined}
      role="group"
      aria-label="About me"
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {(!phone || !reading) && (
        <div className="intro-layer intro-list" data-side={reading ? 'before' : undefined}>
          {GROUPS.map((g) => (
            <section key={g.label} className="intro-group">
              <h3 className="intro-label">{g.label}</h3>
              {g.items.map((row) => (
                <button
                  key={row.title}
                  type="button"
                  className="intro-row"
                  onClick={(event) => {
                    opener.current = event.currentTarget
                    setStop(firstStop(row))
                  }}
                >
                  <span className="intro-aside">{row.aside}</span> {row.title}
                  {row.company && `, ${row.company}`}
                  <span className="intro-go" aria-hidden>
                    <ArrowRight size="0.9em" />
                  </span>
                </button>
              ))}
            </section>
          ))}
        </div>
      )}

      {(!phone || reading) && (
        <div className="intro-layer intro-reader" data-side={reading ? undefined : 'after'}>
          <div className="intro-controls">
            <button ref={back} type="button" className="intro-back hit-40" onClick={() => setStop(-1)}>
              <ArrowLeft size={16} />
              Back
            </button>
            <span className="intro-count">
              {at + 1} / {count}
            </span>
            <button type="button" className="intro-arrow hit-40" aria-label="Previous page" aria-disabled={last === 0} onClick={() => last > 0 && turn(-1)}>
              <CaretLeft size={16} weight="bold" />
            </button>
            <button type="button" className="intro-arrow hit-40" aria-label="Next page" aria-disabled={last === STOPS.length - 1} onClick={() => turn(1)}>
              <CaretRight size={16} weight="bold" />
            </button>
          </div>
          <div className="intro-pages" aria-live="polite">
            {STOPS.map((s, i) =>
              phone && i !== last ? null : (
                <article
                  key={i}
                  className="intro-page"
                  data-side={i === last ? undefined : i < last ? 'before' : 'after'}
                  aria-hidden={i !== last}
                >
                  <PageCopy item={s.item} page={s.page} />
                </article>
              ),
            )}
          </div>
        </div>
      )}
    </div>
  )
}
