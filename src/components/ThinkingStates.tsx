import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { InsetSurface, Lead, Note, QuietIntro, QuietMedia, QuietPage, QuietSection, TextCards } from './Quiet'
import ChipField from './thinking/ChipField'
import ThinkingChip from './thinking/ThinkingChip'
import { THINKING_STATES_REPO } from '../data/workCards'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { CHIPS, GROUPS, chipById } from '../thinkingStates/chips'
import type { Shape } from '../thinkingStates/engine/types'
import { QUIET_INNER_RADIUS, QUIET_PANEL, QUIET_RADIUS, quietCardText } from '../quietStyle'
import { TEXT_SOFT } from '../sheetStyle'

/*
  `/work/thinking-states`, in the quiet layout (`Quiet.tsx`, Dec 7 2026; the curved cards before): a
  live field of chips as the hero with Tools and Skills under it, then a playground: the project's own
  controls beside one chip, over every chip by family, each a button that picks it. The chips stand on
  dark stages, the project's own ground, in either theme. Every chip is the project's own draw
  function, copied verbatim into `src/thinkingStates/`, running on its shared loop, so nothing here is
  a recording.
*/

/** The project mark's green on Contact, with fixed dark ink: white on it is unreadable. */
const THEME = {
  '--color-orange': '#4ade80',
  '--color-orange-hover': '#3cc96f',
  '--color-on-accent': '#0f0e0e',
} as React.CSSProperties

const FACTS = [
  { head: 'Tools.', text: 'Claude Opus, Figma, Storybook' },
  { head: 'Skills.', text: 'Motion design, Design engineering, Prototyping' },
]

const SHAPES: { id: Shape; label: string }[] = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'square', label: 'Square' },
  { id: 'circle', label: 'Circle' },
  { id: 'diamond', label: 'Diamond' },
]

/** The chips' own colours, once each, as the colour swatches. */
const SWATCHES = [...new Set(CHIPS.map((chip) => chip.color.toUpperCase()))].slice(0, 9)

const PARAGRAPH: React.CSSProperties = { margin: 0, fontSize: 16, lineHeight: 1.5 }

/**
 * The playground's chip, drawn larger than its own size so it reads beside the
 * big icon (Nov 30 2026): 1.75× on a desktop, 1.5× on a phone, less for a long label.
 */
const CHIP_ZOOM = 1.75
const CHIP_ZOOM_MOBILE = 1.5
/** One character of the chip's 14px monospace label, its 0.02em tracking included, with a little spare. */
const MONO_ADVANCE = 8.9

export default function ThinkingStates() {
  const isMobile = useIsMobile()

  return (
    <div style={THEME}>
      <QuietPage>
        <QuietIntro
          title="Thinking States"
          logo={<img src="/work/thinking-states/icon.svg" alt="" style={{ display: 'block', width: 48, height: 48 }} />}
          meta={['Side project', '2026']}
          links={[{ label: 'Repo', href: THINKING_STATES_REPO }]}
          head="Thinking States."
          text="This was an experiment in motion design: some loading and thinking animations for the AI stuff I was working on. I made it all by prompting Claude and never opened a design tool, to see what I could get with minimal hands-on work."
        />
        {/* The hero: a field of chips drawn about 1.4× their own size on a desktop. */}
        <QuietMedia>
          <div data-theme="dark" className="ts-stage" style={{ position: 'relative', overflow: 'hidden', aspectRatio: isMobile ? '4 / 3' : '16 / 7' }}>
            <ChipField designWidth={isMobile ? 340 : 700} />
          </div>
        </QuietMedia>
        <TextCards>
          {FACTS.map((fact) => (
            <Note key={fact.head} {...fact} style={quietCardText(isMobile)} />
          ))}
        </TextCards>

        <QuietSection id="playground" title="What’s in here">
          <Lead text="I wanted a set of variations I could tweak, changing the color, size and shape, and copy straight into other projects." />
          <Playground isMobile={isMobile} />
        </QuietSection>
      </QuietPage>
    </div>
  )
}

/**
 * One chip on the stage, with the project's editor controls beside it, over every
 * chip by family. Picking a chip resets the label and colour to its own and takes
 * its fixed cell shape if it has one; size and speed carry over.
 */
function Playground({ isMobile }: { isMobile: boolean }) {
  const [id, setId] = useState(CHIPS[0].id)
  const chip = chipById(id) ?? CHIPS[0]
  const [label, setLabel] = useState(chip.label)
  const [color, setColor] = useState(chip.color)
  const [shape, setShape] = useState<Shape>(chip.shape ?? 'rounded')
  const [size, setSize] = useState<16 | 24>(16)
  const [speed, setSpeed] = useState(1)

  const pick = (next: string) => {
    const c = chipById(next)
    if (!c) return
    setId(next)
    setLabel(c.label)
    setColor(c.color)
    setShape(c.shape ?? 'rounded')
  }

  // The stage's chip runs CHIP_ZOOM× its own size, or less if a long label would
  // run past the stage's padding: the label is monospace, so its width is known.
  const stage = useRef<HTMLDivElement>(null)
  const [stageWidth, setStageWidth] = useState(0)
  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setStageWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
    // The phone's layout mounts a stage of its own.
  }, [isMobile])
  const shownLabel = label || chip.label
  const chipWidth = size + 10 + shownLabel.length * MONO_ADVANCE
  const target = isMobile ? CHIP_ZOOM_MOBILE : CHIP_ZOOM
  const chipZoom = stageWidth > 0 ? Math.max(1, Math.min(target, stageWidth / chipWidth)) : target

  const swatches = useMemo(
    () => (SWATCHES.includes(chip.color.toUpperCase()) ? SWATCHES : [chip.color.toUpperCase(), ...SWATCHES.slice(0, -1)]),
    [chip.color],
  )

  return (
    <>
      <InsetSurface
        text={
          <div style={{ '--ts-ground': QUIET_PANEL, display: 'flex', flexDirection: 'column', gap: space.xl } as React.CSSProperties}>
            <Control label="Chip">
              <p style={PARAGRAPH}>
                {chip.name} <span style={{ color: TEXT_SOFT }}>/ {GROUPS.find((g) => g.id === chip.group)?.label}</span>
              </p>
            </Control>
            <Control label="Label" htmlFor="ts-label">
              <input id="ts-label" className="ts-label-input" value={label} maxLength={28} onChange={(e) => setLabel(e.target.value)} />
            </Control>
            <Control label="Color">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: space.sm }}>
                {swatches.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    className="ts-swatch hit-40"
                    aria-label={swatch}
                    aria-pressed={color.toUpperCase() === swatch}
                    onClick={() => setColor(swatch)}
                    style={{ background: swatch }}
                  />
                ))}
              </div>
            </Control>
            <Control label="Cell shape">
              <Options options={SHAPES} value={shape} onChange={setShape} />
            </Control>
            <Control label="Icon size">
              <Options
                options={[
                  { id: 16, label: '16px' },
                  { id: 24, label: '24px' },
                ]}
                value={size}
                onChange={setSize}
              />
            </Control>
            <Control label={`Speed ${speed.toFixed(2)}×`} htmlFor="ts-speed">
              <input
                id="ts-speed"
                className="ts-range"
                type="range"
                min={0.25}
                max={2}
                step={0.05}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              />
            </Control>
          </div>
        }
        stage={
          // The icon large, then the chip (icon and label, no pill) enlarged to read.
          <div
            ref={stage}
            data-theme="dark"
            style={{
              background: 'var(--color-bg-primary)',
              borderRadius: QUIET_INNER_RADIUS,
              overflow: 'hidden',
              boxSizing: 'border-box',
              minHeight: isMobile ? 240 : 560,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: space['2xl'],
              padding: space['2xl'],
            }}
          >
            <ThinkingChip chip={chip} color={color} shape={shape} speed={speed} size={96} iconOnly title={chip.name} />
            <div style={{ zoom: chipZoom }}>
              <ThinkingChip chip={chip} label={shownLabel} color={color} shape={shape} speed={speed} size={size} shimmer density={chipZoom} />
            </div>
          </div>
        }
      />

      {/* Every chip, by family; each one picks itself onto the stage. */}
      <div
        data-theme="dark"
        className="ts-stage"
        style={{ borderRadius: QUIET_RADIUS, padding: isMobile ? 20 : 32, display: 'flex', flexDirection: 'column', gap: space['2xl'], color: 'var(--color-text-primary)' }}
      >
        {GROUPS.map((group) => {
          const chips = CHIPS.filter((c) => c.group === group.id)
          return (
            <div key={group.id} style={{ display: 'flex', flexDirection: 'column', gap: space.md }}>
              <p style={PARAGRAPH}>
                {group.label} <span style={{ color: TEXT_SOFT }}>/ {chips.length} / {group.blurb}</span>
              </p>
              <div role="group" aria-label={group.label} style={{ display: 'flex', flexWrap: 'wrap', gap: space.xs }}>
                {chips.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="ts-pick"
                    aria-pressed={c.id === id}
                    aria-label={`${c.name}: ${c.label}`}
                    title={`${c.name}: ${c.label}`}
                    onClick={() => pick(c.id)}
                  >
                    <ThinkingChip chip={c} size={32} iconOnly />
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

/** A control under its name: a `<label>` for an input, a group's name otherwise. */
function Control({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  const name = { fontSize: '14px', lineHeight: 1.3, color: TEXT_SOFT }
  return htmlFor ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: space.sm }}>
      <label htmlFor={htmlFor} style={name}>
        {label}
      </label>
      {children}
    </div>
  ) : (
    <div role="group" aria-label={label} style={{ display: 'flex', flexDirection: 'column', gap: space.sm }}>
      <span style={name}>{label}</span>
      {children}
    </div>
  )
}

function Options<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: space.sm }}>
      {options.map((option) => (
        <button key={option.id} type="button" className="ts-option" aria-pressed={option.id === value} onClick={() => onChange(option.id)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}
