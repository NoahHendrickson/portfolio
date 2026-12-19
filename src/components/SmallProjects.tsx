import type { CSSProperties } from 'react'
import { SMALL_PROJECTS } from '../data/smallProjects'
import AppLink from '../AppLink'
import Reveal from './Reveal'

/** Neighbors in a row arrive this far apart, ms. */
const STAGGER = 60

/**
 * The scrolling home's last section (Dec 19 2026, the user's pick of the mockups, "A2"): each
 * smaller project is a tile washed in its own color with its one-color mark in the middle, its name
 * and what it is under it. Thumbnails with no names, on bright grounds, came before and read as
 * unprofessional. The colors are worked out in `index.css` (`.small-project-*`), so both themes
 * share them.
 */
export default function SmallProjects({ columns, gap }: { columns: number; gap: string }) {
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
      {SMALL_PROJECTS.map(({ href, title, line, mark, color, dark }, i) => (
        <li key={href}>
          <Reveal delay={(i % columns) * STAGGER} scale={0.96}>
            <AppLink
              href={href}
              className="small-project"
              style={{ '--tile': color, '--tile-dark': dark ?? color, '--mark': `url(${mark})` } as CSSProperties}
            >
              <span className="small-project-tile" aria-hidden>
                <span className="small-project-mark" />
              </span>
              <span className="small-project-title">{title}</span>
              <span className="small-project-line">{line}</span>
            </AppLink>
          </Reveal>
        </li>
      ))}
    </ul>
  )
}
