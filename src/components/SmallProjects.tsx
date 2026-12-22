import { Suspense, lazy, useState, type CSSProperties } from 'react'
import { SMALL_PROJECTS, type SmallPreview, type SmallProject } from '../data/smallProjects'
import { useMediaQuery } from '../hooks/useMediaQuery'
import AppLink from '../AppLink'
import Reveal from './Reveal'

/** Neighbors in a row arrive this far apart, ms. */
const STAGGER = 60

/** A phone has nothing to hover with, so it keeps the marks and never fetches the previews. */
const HOVER_QUERY = '(hover: hover) and (pointer: fine)'

const ChipShowcase = lazy(() => import('./thinking/ChipShowcase'))

/** What a tile shows in its mark's place on hover or keyboard focus (`.small-preview` in `index.css`). */
function Preview({ preview, seen }: { preview: SmallPreview; seen: boolean }) {
  if (preview.kind === 'window' || preview.kind === 'chips') {
    return (
      <span className="small-preview" data-kind="window">
        <span className="small-preview-piece">
          {preview.kind === 'window' ? (
            <img src={preview.src} alt="" loading="lazy" decoding="async" draggable={false} />
          ) : (
            // The chips animate all the time, so they only mount once someone has looked.
            seen && (
              <Suspense fallback={null}>
                <ChipShowcase wide />
              </Suspense>
            )
          )}
        </span>
      </span>
    )
  }
  return (
    <span className="small-preview" data-kind={preview.kind}>
      {preview.srcs.map((src) => (
        <span key={src} className="small-preview-piece">
          <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />
        </span>
      ))}
    </span>
  )
}

function Tile({ project, canHover }: { project: SmallProject; canHover: boolean }) {
  const { href, title, line, mark, color, dark, preview } = project
  const [seen, setSeen] = useState(false)
  const see = () => setSeen(true)
  return (
    <span onPointerEnter={see} onFocus={see} style={{ display: 'block' }}>
      <AppLink
        href={href}
        className="small-project"
        style={{ '--tile': color, '--tile-dark': dark ?? color, '--mark': `url(${mark})` } as CSSProperties}
      >
        <span className="small-project-tile" aria-hidden>
          <span className="small-project-mark" />
          {canHover && <Preview preview={preview} seen={seen} />}
        </span>
        <span className="small-project-title">{title}</span>
        <span className="small-project-line">{line}</span>
      </AppLink>
    </span>
  )
}

/**
 * The scrolling home's last section (Dec 19 2026, the user's pick of the mockups, "A2"): each
 * smaller project is a tile washed in its own color with its one-color mark in the middle, its name
 * and what it is under it. Thumbnails with no names, on bright grounds, came before and read as
 * unprofessional. The colors are worked out in `index.css` (`.small-project-*`), so both themes
 * share them. On hover the mark gives way to a small mockup of the project (the user's ask, the same
 * day), so the section stays calm until someone points at a tile.
 */
export default function SmallProjects({ columns, gap }: { columns: number; gap: string }) {
  const canHover = useMediaQuery(HOVER_QUERY)
  return (
    <ul
      style={{
        listStyle: 'none',
        margin: 0,
        padding: 0,
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gap,
        alignItems: 'start',
      }}
    >
      {SMALL_PROJECTS.map((project, i) => (
        <li key={project.href}>
          <Reveal delay={(i % columns) * STAGGER} scale={0.96}>
            <Tile project={project} canHover={canHover} />
          </Reveal>
        </li>
      ))}
    </ul>
  )
}
