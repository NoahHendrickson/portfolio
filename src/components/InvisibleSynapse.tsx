import { useState } from 'react'
import PhoneCrop from './PhoneCrop'
import PhoneSwipe from './PhoneSwipe'
import { bandAround, type PhoneCropRect } from '../phoneCrop'
import { InsetSurface, Lead, Note, QuietIntro, QuietMedia, QuietPage, QuietSection, TextCards } from './Quiet'
import { SheetImg } from './Sheet'
import WorkGate from './WorkGate'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { QUIET_INNER_RADIUS, quietCardText } from '../quietStyle'
import { isUnlocked } from '../workGate'

/*
  `/work/invisible/synapse`, in the quiet layout (`Quiet.tsx`, Dec 7 2026; the curved cards before):
  the blueprint as the hero with the team on cards under it, the process beside the second task
  window, then the component library.

  Both screenshots come out of section `319:30670` whole rather than as loose
  captures the page composes. The blueprint is two task windows on a Monterey
  gradient (the wallpaper is a Figma gradient, so there is nothing to rebuild in
  CSS) and the library is its own dark panel — the frame's 32px pad, 36px column
  gap and 24px row gap are all inside the export.
*/
const media = {
  blueprint: '/work/invisible/synapse/blueprint.jpg',
  /** The blueprint with its two windows filled in from the wallpaper round them (the phone swipe's ground). */
  blueprintPlate: '/work/invisible/synapse/blueprint-plate.jpg',
  library: '/work/invisible/synapse/library.webp',
} as const

/**
 * The library export bakes Figma's `#1e1e1e` canvas outside its panel's ~25px
 * corner (export px), so it is cropped this far in on every side — past the
 * whole corner, and well inside the panel's 64px pad.
 */
const LIBRARY_INSET = 26

/**
 * The page re-points the accent to a purplish pink off the blueprint's
 * Monterey wallpaper — its magenta waves (~#9e2e92) brightened to read as a
 * button — so Contact matches the hero, as onboarding and D2 Conflux do with
 * their products' colours (Nov 5 2026). White ink holds on it (~4.6:1).
 */
const THEME = {
  '--color-orange': '#c03fb4',
  '--color-orange-hover': '#a3339a',
  '--color-on-accent': '#ffffff',
} as React.CSSProperties

const BLUEPRINT_ALT =
  'Two RLHF task windows side by side: a Step 1 tooltip on the prompt composer, a Step 2 tooltip on annotating a pair of model responses'
const LIBRARY_ALT =
  'The Figma component library: header, tooling group and panel components beside the prompt, response and review-response sets, over a board of task composites'
/** On a phone, each task window on its own (Step 1's, then Step 2's) on an even band of its gradient, stacked. */
const BLUEPRINT_WINDOWS: PhoneCropRect[] = [
  bandAround({ x: 0.06, y: 0.201, w: 0.431, h: 0.598 }, 1328 / 586),
  bandAround({ x: 0.509, y: 0.201, w: 0.431, h: 0.598 }, 1328 / 586),
]
/** In the hero's swipe (`PhoneSwipe`), both windows on their band, so each half of it is one window. */
const BLUEPRINT_SWIPE: PhoneCropRect = bandAround({ x: 0.06, y: 0.201, w: 0.88, h: 0.598 }, 1328 / 586, 2)
/**
 * Each task window alone, clipped out of the blueprint to its own box (2656 × 1172 export: x 160 to
 * 1304 and 1352 to 2496, y 236 to 936, 10 px corners), so it can slide over the still wallpaper.
 */
const BLUEPRINT_PANES = [
  'inset(20.137% 50.904% 20.137% 6.024% round 0.3765% / 0.8532%)',
  'inset(20.137% 6.024% 20.137% 50.904% round 0.3765% / 0.8532%)',
]
/** On a phone, the library's top-left: the header, tooling and panel components. */
const LIBRARY_PHONE_CROP: PhoneCropRect = { x: 0, y: 0, w: 0.52, h: 0.56 }

export default function InvisibleSynapse() {
  const isMobile = useIsMobile()
  const [unlocked, setUnlocked] = useState(isUnlocked)

  if (!unlocked) return <WorkGate project="synapse" onUnlock={() => setUnlocked(true)} />

  const big = quietCardText(isMobile)
  return (
    <div style={THEME}>
      <QuietPage>
        <QuietIntro
          title="Launching New AI Training Interfaces"
          meta={['Invisible Technologies']}
          max={1080}
          head={copy.title}
          text={copy.intro}
        />
        <QuietMedia>
          <PhoneSwipe
            aspect={1328 / 586}
            crop={BLUEPRINT_SWIPE}
            // The windows slide over the wallpaper, which holds still: the windows are the blueprint
            // clipped to their own boxes, the wallpaper the blueprint with them filled in.
            backdrop={<img src={media.blueprintPlate} alt="" decoding="async" style={{ display: 'block', width: '100%', height: 'auto' }} />}
            label="The two task windows, one to a screen: swipe for the other"
            fallback={
              isMobile ? (
                // A phone stacks the two windows, each cropped off the picture to fill the width.
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {BLUEPRINT_WINDOWS.map((crop, i) => (
                    <PhoneCrop key={i} crop={crop} aspect={1328 / 586}>
                      <SheetImg priority shot={{ src: media.blueprint, alt: i === 0 ? BLUEPRINT_ALT : '', aspect: '1328 / 586' }} />
                    </PhoneCrop>
                  ))}
                </div>
              ) : (
                <SheetImg priority shot={{ src: media.blueprint, alt: BLUEPRINT_ALT, aspect: '1328 / 586' }} />
              )
            }
          >
            <div style={{ position: 'relative' }}>
              {BLUEPRINT_PANES.map((clip, i) => (
                <img
                  key={clip}
                  src={media.blueprint}
                  alt={i === 0 ? BLUEPRINT_ALT : ''}
                  fetchPriority="high"
                  decoding="async"
                  style={{
                    display: 'block',
                    width: '100%',
                    height: 'auto',
                    aspectRatio: '1328 / 586',
                    clipPath: clip,
                    ...(i ? { position: 'absolute', inset: 0 } : {}),
                  }}
                />
              ))}
            </div>
          </PhoneSwipe>
        </QuietMedia>
        <TextCards>
          <Note text={copy.team} style={big} />
          <Note text={copy.foundation} style={big} />
        </TextCards>

        <QuietSection id="process" title="The process">
          <Lead
            max={940}
            text={copy.problem}
          />
          <InsetSurface
            text={
              <div style={{ display: 'flex', flexDirection: 'column', gap: space.xl }}>
                <Note text={copy.research} style={{ ...big, fontSize: 18 }} />
                <Note text={copy.decision} style={{ ...big, fontSize: 18 }} />
              </div>
            }
            stage={<SecondTask />}
          />
        </QuietSection>

        <QuietSection id="reusable" title="Make it reusable">
          <Lead head={copy.libraryTitle} text={copy.library} />
          <QuietMedia>
            <PhoneCrop crop={LIBRARY_PHONE_CROP} aspect={(2554 - 2 * LIBRARY_INSET) / (1682 - 2 * LIBRARY_INSET)}>
              <InsetImg src={media.library} alt={LIBRARY_ALT} width={2554} height={1682} inset={LIBRARY_INSET} />
            </PhoneCrop>
          </QuietMedia>
        </QuietSection>
      </QuietPage>
    </div>
  )
}

/** The blueprint's second task window, large on its wallpaper: the instructions panel and a tooltip. */
function SecondTask() {
  // The part of the picture that fills the stage's width: the window and a band either side of it.
  const { x, w } = { x: 0.4925, w: 0.4645 }
  return (
    <div style={{ position: 'relative', borderRadius: QUIET_INNER_RADIUS, overflow: 'hidden' }}>
      <div style={{ paddingTop: '82%' }} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${(-x / w) * 100}%`, width: `${100 / w}%` }}>
        <img
          src={media.blueprint}
          alt="The second task step: the task panel’s instructions on the right, and a tooltip pointing at a response’s annotate button"
          loading="lazy"
          decoding="async"
          // Where the text makes the stage taller, the picture grows about the window's middle.
          style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '72% 50%' }}
        />
      </div>
    </div>
  )
}

/** A still across its box, cropped `inset` export px in on every side. */
function InsetImg({
  src,
  alt,
  width,
  height,
  inset,
}: {
  src: string
  alt: string
  width: number
  height: number
  inset: number
}) {
  const cropW = width - 2 * inset
  const cropH = height - 2 * inset
  const share = (px: number, of: number) => `${(px / of) * 100}%`

  return (
    <div style={{ position: 'relative', aspectRatio: `${cropW} / ${cropH}`, overflow: 'hidden' }}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        style={{
          position: 'absolute',
          left: `-${share(inset, cropW)}`,
          top: `-${share(inset, cropH)}`,
          width: share(width, cropW),
          height: share(height, cropH),
          maxWidth: 'none',
          display: 'block',
        }}
      />
    </div>
  )
}

const copy = {
  title: "One platform for very different AI training tasks.",
  intro: "I led UX and visual design for the launch of Synapse at Invisible. An expert comparing two answers and an engineer reviewing code need different tools. My job was to figure out which parts of the experience they could share.",
  team: "I was the designer on a team with one PM and three to four engineers.",
  foundation: "Engineering had already built the foundation when I joined. I took ownership of how experts would understand and complete each task.",
  problem: "A new client request could take weeks to turn into a working interface and data schema. That made it hard to demonstrate what we could do. I started with one common task and looked for patterns we could reuse across clients.",
  research: "I sat down with the engineers to understand what the platform could support. Then I interviewed experts, users, and operations managers about what people needed to see as they worked.",
  decision: "Take a task where an expert compares two AI responses. They need the instructions in reach, but they also need to know which part to act on. I kept the instructions in a side panel and used tooltips to point to the exact input.",
  libraryTitle: "What could carry over to the next task?",
  library: "I turned the recurring parts of that first interface into Figma components. That gave me a common starting point for client mockups while leaving room to change what the expert was reviewing and how they responded.",
}
