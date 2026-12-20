import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { designNotes, entries, strengths, type Entry } from '../data/experience'

/*
  Hi's Career, Thoughts and Strengths tabs on the scrolling home (Dec 9 2026, the user's ask:
  show all of it on one screen, no scrolling, no list that opens pages). On a
  desktop each takes the place of Hi's headline and lines (`.hi-wide` in
  `ScrollHome`) and runs wider than Hi's copy, in two columns. Career is a role
  switch (company, then the role and dates on one line under it) over that
  role's story on the left and its results, then what it touched (Worked on, a plain list), on the right, all at one size;
  Thoughts is the four ideas two by two, each its number and title in full ink
  over its paragraphs, softer; Strengths (Dec 20 2026, the user's ask) is a short bulleted
  list in one column, each line's opening in full ink. A phone stacks it all in one column. The copy is
  `data/experience.ts`; the look is `.hi-career-*` / `.hi-thoughts-*` / `.hi-strengths` in `index.css`.
*/

function roleOf(entry: Entry) {
  const [company, dates] = entry.detail.split(' / ')
  return { company, dates, role: entry.role.replace(' @', '').trim() }
}

const ROLES = entries.map((entry) => ({ entry, ...roleOf(entry) }))

export function CareerPanel({ phone = false }: { phone?: boolean }) {
  const [picked, setPicked] = useState(0)
  const id = useId()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  // Arrows, Home and End walk the roles, as a tab list should; only the picked one is in the Tab order.
  function onKeyDown(e: KeyboardEvent) {
    const last = ROLES.length - 1
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (picked === last ? 0 : picked + 1)
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (picked === 0 ? last : picked - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : null
    if (next === null) return
    e.preventDefault()
    setPicked(next)
    tabs.current[next]?.focus()
  }
  return (
    <div className="hi-career" data-phone={phone || undefined}>
      <div className="hi-career-roles" role="tablist" aria-label="Roles" onKeyDown={onKeyDown}>
        {ROLES.map((r, i) => (
          <button
            key={r.company}
            ref={(el) => {
              tabs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === picked}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={i === picked ? 0 : -1}
            className="hi-career-role hit-40"
            onClick={() => setPicked(i)}
          >
            <span className="hi-career-company">{r.company}</span>
            <span className="hi-career-meta">
              {r.role}
              <span aria-hidden> · </span>
              <span className="hi-career-dates">{r.dates}</span>
            </span>
          </button>
        ))}
      </div>
      {/* Both roles laid out in one cell, so the panel is as tall as the longer and nothing jumps on a switch. */}
      <div className="hi-career-views">
        {ROLES.map((r, i) => (
          <div
            key={r.company}
            role="tabpanel"
            id={`${id}-panel-${i}`}
            aria-labelledby={`${id}-tab-${i}`}
            className="hi-career-view"
            data-shown={i === picked || undefined}
            aria-hidden={i !== picked}
            inert={i !== picked}
          >
            <RoleStory entry={r.entry} />
          </div>
        ))}
      </div>
    </div>
  )
}

function RoleStory({ entry }: { entry: Entry }) {
  const results = (entry.bullets ?? []).filter((b) => typeof b !== 'string')
  const plain = (entry.bullets ?? []).filter((b) => typeof b === 'string')
  return (
    <>
      <div className="hi-career-story">
        {entry.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <div className="hi-career-side">
        {results.length > 0 && (
          <section>
            <h4 className="hi-small-label">Results</h4>
            <ul className="hi-career-results">
              {results.map((b) => (
                <li key={b.text}>
                  <span className="hi-career-result">{b.result}</span>
                  <span>{b.text}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {/* What the role touched, then anything that isn't a result, under one heading. */}
        {(entry.hits || plain.length > 0) && (
          <section className="hi-career-hits">
            <h4 className="hi-small-label">{entry.hits || results.length > 0 ? 'Worked on' : 'What I did'}</h4>
            <ul className="hi-dots">
              {(entry.hits?.items ?? []).map((hit) => {
                const { text, note } = typeof hit === 'string' ? { text: hit, note: '' } : hit
                return <li key={text}>{note ? `${text} (${note})` : text}</li>
              })}
              {plain.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}

export function ThoughtsPanel({ phone = false }: { phone?: boolean }) {
  return (
    <div className="hi-thoughts" data-phone={phone || undefined}>
      {designNotes.map((note, i) => (
        <article key={note.title} className="hi-thought">
          <h3 className="hi-thought-title">
            <span className="hi-thought-number" aria-hidden>
              {String(i + 1).padStart(2, '0')}
            </span>
            {note.title}
          </h3>
          {note.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </article>
      ))}
    </div>
  )
}

export function StrengthsPanel({ phone = false }: { phone?: boolean }) {
  return (
    <ul className="hi-strengths hi-dots" data-phone={phone || undefined}>
      {strengths.map(({ lead, rest }) => (
        <li key={lead}>
          <span className="hi-ink">{lead}</span> {rest}
        </li>
      ))}
    </ul>
  )
}
