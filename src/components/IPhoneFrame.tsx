import type { CSSProperties, ReactNode } from 'react'

/**
 * A modern iPhone Pro body round a screen (Nov 30 2026), drawn in CSS so it stays sharp at any size
 * and holds a still or a clip alike. Every length is in points on the device, turned into `cqw` of
 * the body's width, so the whole thing scales with its box.
 *
 * Proportions off Apple's published figures for the 6.3" Pro: a 402 × 874 pt screen (1206 × 2622 at
 * 3x, 460 ppi, so a point is about 0.166 mm) in a body about 71.9 × 150 mm, which leaves 16 pt round
 * the screen on every side. Of that, about 6.5 pt is the metal rail seen from the front and 9.5 pt the
 * black border under the glass. The screen's corners are 62 pt and the body's are 16 more (78), with
 * the border's in between, so all three are concentric. The Dynamic Island is measured off the iPhone
 * 18 Pro simulator's own capture (the model-picker recording, which has it baked in): 94.5 × 36.5 pt,
 * 14 pt from the screen's top. It is drawn over every screen, half a point larger all round, so it
 * covers a recording's baked island exactly and a still (whose capture leaves it out) gets the same
 * one. The buttons sit where they do on the Pro: the Action button and the two volume keys on the
 * left, the side button and Camera Control on the right, stood half behind the rail.
 */
const SCREEN_W = 402
const SCREEN_H = 874
const MARGIN = 16
const RAIL = 6.5
const SCREEN_RADIUS = 62
const BODY_W = SCREEN_W + MARGIN * 2
const BODY_H = SCREEN_H + MARGIN * 2

/** Points on the device as a share of the body's width. */
const pt = (n: number) => `${(n * 100) / BODY_W}cqw`

const ISLAND = { width: 95.5, height: 37.5, top: 13.5 }

/** Buttons by side: top and length in points down the body, and how far each stands proud of the rail. */
const BUTTONS: readonly { side: 'left' | 'right'; top: number; length: number; proud: number; kind?: 'camera' }[] = [
  { side: 'left', top: 182, length: 42, proud: 2.2 }, // Action button
  { side: 'left', top: 270, length: 68, proud: 2.2 }, // volume up
  { side: 'left', top: 356, length: 68, proud: 2.2 }, // volume down
  { side: 'right', top: 280, length: 108, proud: 2.2 }, // side button
  { side: 'right', top: 520, length: 88, proud: 1.1, kind: 'camera' }, // Camera Control, nearly flush
]

/** A graphite finish: dark enough to frame a dark UI, with a lit edge so it holds off a dark ground too. */
const METAL = 'linear-gradient(155deg, #74747b 0%, #3a3a40 9%, #1f1f23 32%, #18181b 55%, #26262b 78%, #5d5d64 100%)'
const BUTTON_METAL = {
  left: 'linear-gradient(90deg, #5b5b62 0%, #34343a 45%, #1c1c20 100%)',
  right: 'linear-gradient(270deg, #5b5b62 0%, #34343a 45%, #1c1c20 100%)',
}
const BORDER = '#030303'

export function IPhoneFrame({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ containerType: 'inline-size', width: '100%', ...style }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: `${BODY_W} / ${BODY_H}` }}>
        {BUTTONS.map((button, i) => (
          <span
            key={i}
            aria-hidden
            style={{
              position: 'absolute',
              top: pt(button.top),
              height: pt(button.length),
              [button.side]: `calc(${pt(button.proud)} * -1)`,
              width: pt(button.proud + 3),
              borderRadius: button.side === 'left' ? `${pt(1.6)} 0 0 ${pt(1.6)}` : `0 ${pt(1.6)} ${pt(1.6)} 0`,
              background: button.kind === 'camera' ? '#141417' : BUTTON_METAL[button.side],
              boxShadow:
                button.kind === 'camera'
                  ? `inset 0 0 0 ${pt(0.5)} rgb(255 255 255 / 0.22)`
                  : `inset 0 ${pt(0.6)} 0 rgb(255 255 255 / 0.18), inset 0 -${pt(0.6)} 0 rgb(0 0 0 / 0.4)`,
            }}
          />
        ))}
        {/* The body: the metal rail, its lit outer edge, and the shadow it throws. */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: pt(SCREEN_RADIUS + MARGIN),
            background: METAL,
            boxShadow: [
              `inset 0 0 0 ${pt(0.6)} rgb(255 255 255 / 0.2)`,
              `inset 0 ${pt(1.2)} ${pt(0.8)} rgb(255 255 255 / 0.12)`,
              `inset 0 -${pt(1.2)} ${pt(1.6)} rgb(0 0 0 / 0.45)`,
              `0 ${pt(1)} ${pt(2)} rgb(0 0 0 / 0.22)`,
              `0 ${pt(14)} ${pt(28)} -${pt(6)} rgb(0 0 0 / 0.28)`,
              `0 ${pt(44)} ${pt(80)} -${pt(24)} rgb(0 0 0 / 0.34)`,
            ].join(', '),
          }}
        >
          {/* The front glass over the black border, a dark seam where it meets the rail. */}
          <div
            style={{
              position: 'absolute',
              inset: pt(RAIL),
              borderRadius: pt(SCREEN_RADIUS + MARGIN - RAIL),
              background: BORDER,
              boxShadow: `0 0 0 ${pt(0.9)} rgb(0 0 0 / 0.7), inset 0 0 0 ${pt(0.5)} rgb(255 255 255 / 0.07)`,
            }}
          />
          {/* The screen, cut to its own corners. */}
          <div
            style={{
              position: 'absolute',
              inset: pt(MARGIN),
              borderRadius: pt(SCREEN_RADIUS),
              overflow: 'hidden',
              background: '#1d1d1d',
              // Keeps the rounded clip on a playing video in Safari.
              isolation: 'isolate',
            }}
          >
            {children}
            {/* The display's edge sinking under the glass. */}
            <div
              aria-hidden
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
                boxShadow: `inset 0 0 ${pt(1.5)} ${pt(0.5)} rgb(0 0 0 / 0.55)`,
                pointerEvents: 'none',
              }}
            />
          </div>
          {/* The Dynamic Island, with the front camera's lens just showing at its right end. */}
          <div
            aria-hidden
            style={{
              position: 'absolute',
              top: pt(MARGIN + ISLAND.top),
              left: '50%',
              width: pt(ISLAND.width),
              height: pt(ISLAND.height),
              transform: 'translateX(-50%)',
              borderRadius: 999,
              background: '#000',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: '50%',
                right: pt(10),
                width: pt(11),
                height: pt(11),
                transform: 'translateY(-50%)',
                borderRadius: '50%',
                background: 'radial-gradient(circle at 38% 36%, #2c3550 0%, #121729 32%, #07080d 62%, #000 100%)',
                opacity: 0.85,
              }}
            />
          </div>
          {/* A faint sheen across the glass from the upper left. */}
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: pt(RAIL),
              borderRadius: pt(SCREEN_RADIUS + MARGIN - RAIL),
              background: 'linear-gradient(118deg, rgb(255 255 255 / 0.07) 0%, rgb(255 255 255 / 0.025) 22%, transparent 38%)',
              pointerEvents: 'none',
            }}
          />
        </div>
      </div>
    </div>
  )
}
