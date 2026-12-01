import type { CSSProperties, ReactNode } from 'react'
import { useIsMobile } from '../hooks/useIsMobile'
import { cropAspect, cropInner, type PhoneCropRect } from '../phoneCrop'

/**
 * On a phone, shows `crop` of its child (a still or a clip that fills its own width) filling the
 * frame, zoomed in on the window rather than the wallpaper round it. A desktop, or no `crop`, gets the
 * child as it is. `aspect` is the child's own width / height.
 */
export default function PhoneCrop({
  crop,
  aspect,
  children,
  style,
}: {
  crop?: PhoneCropRect
  aspect: number
  children: ReactNode
  style?: CSSProperties
}) {
  const isMobile = useIsMobile()
  if (!isMobile || !crop) return <>{children}</>
  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: cropAspect(crop, aspect), overflow: 'hidden', ...style }}>
      <div style={cropInner(crop)}>{children}</div>
    </div>
  )
}

/**
 * On a phone, runs its child the full width of the screen, past the page's gutter, with no box,
 * corner or border round it (Nov 30 2026): a mockup in a rounded card had its corners clipped by
 * the card's. Its parent must sit centred on the screen. A desktop gets the child as it is.
 */
export function PhoneBleed({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  const isMobile = useIsMobile()
  if (!isMobile) return <>{children}</>
  return <div style={{ width: '100vw', marginInline: 'calc(50% - 50vw)', ...style }}>{children}</div>
}
