import { capCentre, PIXEL_SQUARE, type PixelIconArt } from '../pixelIcons'

/** One path per colour so no seams show between squares. */
export default function PixelIcon({ art, inline = false }: { art: PixelIconArt; inline?: boolean }) {
  const w = art.rows[0].length
  const h = art.rows.length
  const paths = new Map<string, string>()
  art.rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const ink = art.ink[ch]
      if (ink) paths.set(ink, `${paths.get(ink) ?? ''}M${x} ${y}h1v1h-1z`)
    }),
  )
  return (
    <svg
      aria-hidden
      width={w * PIXEL_SQUARE}
      height={h * PIXEL_SQUARE}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      style={{ display: 'block', flexShrink: 0, transform: inline ? capCentre(h * PIXEL_SQUARE) : undefined }}
    >
      {[...paths].map(([ink, d]) => (
        <path key={ink} d={d} fill={ink} />
      ))}
    </svg>
  )
}
