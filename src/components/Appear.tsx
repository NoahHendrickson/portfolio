import type { CSSProperties, ReactNode } from 'react'
import { useInView } from '../hooks/useInView'

/**
 * The project pages' scroll-in (`.appear` in `index.css`): it rises into place once, as it
 * comes into view, media growing a little too. `order` is its place in a row, so cards that arrive together follow each other.
 */
export default function Appear({ children, order = 0, style }: { children: ReactNode; order?: number; style?: CSSProperties }) {
  const [ref, shown] = useInView<HTMLDivElement>()
  return (
    <div ref={ref} className="appear" data-shown={shown || undefined} style={order ? { ...style, transitionDelay: `${order * 70}ms` } : style}>
      {children}
    </div>
  )
}
