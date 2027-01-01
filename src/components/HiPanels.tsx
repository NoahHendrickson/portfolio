import { storyNotes } from '../data/story'

export function ThoughtsPanel({ phone = false }: { phone?: boolean }) {
  return (
    <div className="hi-thoughts" data-phone={phone || undefined}>
      {storyNotes.map((note, i) => (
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
