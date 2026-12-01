import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowsOutSimple, X } from '@phosphor-icons/react'
import IconButton from '../design-system/IconButton'
import { space } from '../design-system/tokens'
import { useTapToEnlarge } from '../hooks/useTapToEnlarge'
import { KIT_BORDER, KIT_TILE } from '../kitTile'
import { CURVED_INNER } from '../sheetStyle'

export type LightboxImage = {
  src: string
  alt: string
  width?: number
  height?: number
  /**
   * The image's width at 1x, in CSS px. Set, the lightbox shows it at that size, panning sideways
   * where the window is narrower, rather than shrinking it to fit: a wide UI capture fitted to a
   * phone's width is hardly bigger than it was on the page.
   */
  naturalWidth?: number
}

/**
 * The screenshot lightbox (Crisp's, since Nov 30 2026 shared with no3y Code's composer close-ups
 * and kit board on touch): a modal `<dialog>` on the dark backdrop (`.showcase-lightbox` in
 * `index.css`) with a Close button over the image. Escape closes it (the dialog's own), and so does a
 * tap on the backdrop, or anywhere at all with `tapToClose`. Open while `image` is set; `onClose`
 * clears it.
 */
export default function Lightbox({
  image,
  onClose,
  tapToClose = false,
}: {
  image: LightboxImage | null
  onClose: () => void
  tapToClose?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (image && !el.open) el.showModal()
    if (!image && el.open) el.close()
  }, [image])

  const pan = image?.naturalWidth != null
  // Portalled to the body: a shot inside a zoomed tile (the kit board's phone grid) would hand its
  // `zoom` down to the dialog, which the top layer doesn't undo.
  return createPortal(
    <dialog
      ref={dialog}
      data-theme="dark"
      className="showcase-lightbox"
      aria-label="Screenshot detail"
      onClose={onClose}
      onClick={(event) => {
        if (tapToClose || event.target === event.currentTarget) dialog.current?.close()
      }}
      style={{
        margin: 'auto',
        padding: 0,
        border: 0,
        background: 'transparent',
        color: 'var(--color-text-primary)',
        maxWidth: pan ? '100vw' : '94vw',
        maxHeight: '94vh',
        overflow: 'visible',
      }}
    >
      {image && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: space.md, paddingInline: pan ? space.lg : 0 }}>
            <IconButton label="Close screenshot" icon={<X weight="regular" />} size="lg" variant="secondary" onClick={() => dialog.current?.close()} />
          </div>
          {pan ? (
            // Pans sideways where the 1x image is wider than the window; a pan isn't a tap, so it doesn't close.
            <div style={{ display: 'flex', width: '100vw', overflowX: 'auto', overscrollBehaviorX: 'contain' }}>
              {/* auto margins centre it where it fits and keep its left edge reachable where it doesn't. */}
              <div style={{ flexShrink: 0, margin: '0 auto', padding: `0 ${space.lg}` }}>
                <img
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  style={{
                    display: 'block',
                    width: image.naturalWidth,
                    maxWidth: 'none',
                    height: 'auto',
                    // On the kit's tile, ringed by its hairline, so a dark capture doesn't sink into the backdrop.
                    padding: space.lg,
                    boxSizing: 'content-box',
                    background: KIT_TILE,
                    border: `1px solid ${KIT_BORDER}`,
                    borderRadius: CURVED_INNER,
                  }}
                />
              </div>
            </div>
          ) : (
            <img
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              style={{ display: 'block', width: 'auto', height: 'auto', maxWidth: '94vw', maxHeight: '80vh' }}
            />
          )}
        </>
      )}
    </dialog>,
    document.body,
  )
}

/**
 * A shot that opens in the lightbox on a tap, where `useTapToEnlarge` says so; elsewhere it's the
 * shot alone. A small expand badge in its corner says it can be tapped.
 */
export function TapToEnlarge({ image, children, style }: { image: LightboxImage; children: ReactNode; style?: CSSProperties }) {
  const enabled = useTapToEnlarge()
  const [open, setOpen] = useState(false)
  if (!enabled) return <>{children}</>
  return (
    <>
      <button
        type="button"
        aria-label={`Enlarge: ${image.alt}`}
        onClick={() => setOpen(true)}
        style={{
          position: 'relative',
          display: 'block',
          width: '100%',
          padding: 0,
          border: 0,
          background: 'none',
          color: 'inherit',
          font: 'inherit',
          cursor: 'zoom-in',
          ...style,
        }}
      >
        {children}
        <span
          aria-hidden
          style={{
            position: 'absolute',
            top: space.sm,
            right: space.sm,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 28,
            height: 28,
            borderRadius: '50%',
            background: 'rgb(0 0 0 / 0.55)',
            color: '#fff',
            backdropFilter: 'blur(6px)',
          }}
        >
          <ArrowsOutSimple size={16} />
        </span>
      </button>
      <Lightbox image={open ? image : null} onClose={() => setOpen(false)} tapToClose />
    </>
  )
}
