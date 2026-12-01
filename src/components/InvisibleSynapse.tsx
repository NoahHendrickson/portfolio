import { useState } from 'react'
import PhoneCrop from './PhoneCrop'
import PhoneSwipe from './PhoneSwipe'
import { TapToEnlarge } from './Lightbox'
import { PHONE_ENLARGE_WIDTH, bandAround, type PhoneCropRect } from '../phoneCrop'
import { CurvedCard, CurvedCopy } from './Curved'
import Reveal from './Reveal'
import { SheetImg, SheetIntro, SheetPage } from './Sheet'
import WorkGate from './WorkGate'
import { useIsMobile } from '../hooks/useIsMobile'
import { CURVED_BODY_SIZE, sheetGap } from '../sheetStyle'
import { isUnlocked } from '../workGate'

/*
  `/work/invisible/synapse`, on the curved cards no3y Code runs (`Curved.tsx`, Nov 9
  2026): the intro, the blueprint on a rounded card with "The process" on a tab
  hanging off its foot, then the library with "Make it reusable" the same way.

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

  if (!unlocked) return <WorkGate onUnlock={() => setUnlocked(true)} />

  return (
    <div style={THEME}>
      <SheetPage>
        <SheetIntro
          title="Launching New AI Training Interfaces"
          helper="Invisible Technologies"
          description={[
            'I led design for the launch of Synapse, Invisible’s annotation platform. I created reusable components for AI training tasks and directed the experience through high-fidelity mockups tailored to specific client requirements.',
            'The small team included me, three to four engineers, and a product manager. The project did not follow a traditional product roadmap or launch process: the foundation was built before I joined to define and direct the UX.',
          ]}
          inset={0}
          bodySize={CURVED_BODY_SIZE}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: sheetGap(isMobile) }}>
          {/*
            The problem, the process and the blueprint told as one story: a single
            paragraph under the blueprint, which opens the page as its hero.
          */}
          <CurvedCard
            bleed
            media={
              <PhoneSwipe
                aspect={1328 / 586}
                crop={BLUEPRINT_SWIPE}
                // The windows slide over the wallpaper, which holds still: the windows are the blueprint
                // clipped to their own boxes, the wallpaper the blueprint with them filled in.
                backdrop={<img src={media.blueprintPlate} alt="" decoding="async" style={{ display: 'block', width: '100%', height: 'auto' }} />}
                label="The two task windows, one to a screen: swipe for the other"
                fallback={
                <TapToEnlarge image={{ src: media.blueprint, alt: BLUEPRINT_ALT, naturalWidth: PHONE_ENLARGE_WIDTH }}>
                  {isMobile ? (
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
                  )}
                </TapToEnlarge>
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
            }
            copy={
              <CurvedCopy
                heading="The process"
                body="Our legacy platform was not designed for AI training tasks, so it was too rigid to support the range of client use cases we needed. We couldn’t quickly show clients we were capable of the work, building interfaces was extremely complicated, spinning up an interface and its data schema took weeks, and the UX for our experts was very poor. I met with the team that built the foundation of our “next-gen” annotation platform to ask questions, offer suggestions, and understand what they needed from design, and I interviewed subject-matter experts, users, and operations managers to learn what an AI training interface needed to support. From there, I started with an RLHF interface to establish the product’s foundation. One clear UX improvement was adding in-context instructions to guide users through each task: the right panel housed those instructions, while tooltips pointed to the elements that required input."
              />
            }
          />

          <Reveal>
            <CurvedCard
              bleed
              media={
                <TapToEnlarge image={{ src: media.library, alt: LIBRARY_ALT, naturalWidth: PHONE_ENLARGE_WIDTH }}>
                <PhoneCrop crop={LIBRARY_PHONE_CROP} aspect={(2554 - 2 * LIBRARY_INSET) / (1682 - 2 * LIBRARY_INSET)}>
                <InsetImg
                  src={media.library}
                  alt={LIBRARY_ALT}
                  width={2554}
                  height={1682}
                  inset={LIBRARY_INSET}
                />
                </PhoneCrop>
                </TapToEnlarge>
              }
              copy={
                <CurvedCopy
                  heading="Make it reusable"
                  body="I created reusable Figma components so designing interfaces for new use cases and clients was faster and more consistent."
                />
              }
            />
          </Reveal>
        </div>
      </SheetPage>
    </div>
  )
}

/** A still across its card, cropped `inset` export px in on every side. */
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
