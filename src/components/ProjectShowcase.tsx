import { useState } from 'react'
import Lightbox, { type LightboxImage } from './Lightbox'
import PhoneCrop from './PhoneCrop'
import PhoneSwipe from './PhoneSwipe'
import { useTapToEnlarge } from '../hooks/useTapToEnlarge'
import { PHONE_ENLARGE_WIDTH, ratioOf, type PhoneCropRect } from '../phoneCrop'
import ScrubbableClip from './ScrubbableClip'
import { CurvedCard, CurvedChain, CurvedCopy, CurvedSoftInDark } from './Curved'
import Reveal from './Reveal'
import { SheetIntro, SheetPage } from './Sheet'
import { useIsMobile } from '../hooks/useIsMobile'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { CURVED_BODY_SIZE, TEXT_SOFT, accentTheme, sheetGap } from '../sheetStyle'
import type { GalleryImage, LandingVideo, Project, ProjectShowcaseContent } from '../data/projects'

/*
  `/work/crisp`, on the curved cards no3y Code runs (`Curved.tsx`, Nov 9 2026): the
  intro (the tagline as its description, the `meta` as its helper, the download as a
  label-only link), then the editor, each pass of the timeline and each card as their
  media on a rounded card with the copy on a tab hanging off its foot. Stills open in
  the lightbox; clips keep their scrub bar.
*/

/** The page: a short overview and the product captures, each over its copy. */
export default function ProjectShowcase({ project, content }: { project: Project; content: ProjectShowcaseContent }) {
  const isMobile = useIsMobile()
  const [selected, setSelected] = useState<LightboxImage | null>(null)
  const cta = project.landing?.hero.cta
  const evolution = content.evolution

  // On a phone the lightbox shows the capture at about a laptop's size, to pan, rather than fitted.
  const tapToEnlarge = useTapToEnlarge()
  function enlarge(shot: GalleryImage) {
    setSelected(tapToEnlarge ? { ...shot, naturalWidth: Math.min(shot.width, PHONE_ENLARGE_WIDTH) } : shot)
  }

  const theme = accentTheme(content.accent)

  return (
    <div style={theme}>
      <SheetPage>
        <SheetIntro
          title={project.title}
          helper={content.meta.split(' · ')}
          description={[project.tagline]}
          links={cta && [{ label: cta.label, href: cta.href }]}
          inset={0}
          bodySize={CURVED_BODY_SIZE}
        />

        <CurvedSoftInDark>
        <div style={{ display: 'flex', flexDirection: 'column', gap: sheetGap(isMobile) }}>
          <CurvedCard
            bleed
            media={
              <PhoneSwipe
                aspect={content.hero.width / content.hero.height}
                crop={CRISP_PHONE_CROPS[content.hero.src]}
                label="The editor, two screens wide: swipe for the other side"
                fallback={<Enlargeable shot={content.hero} onEnlarge={enlarge} priority />}
              >
                <img
                  src={content.hero.src}
                  alt={content.hero.alt}
                  width={content.hero.width}
                  height={content.hero.height}
                  fetchPriority="high"
                  decoding="async"
                  style={{ display: 'block', width: '100%', height: 'auto' }}
                />
              </PhoneSwipe>
            }
            copy={<CurvedCopy heading={content.heading} body={content.body} />}
          />

          {/* The passes as one shape, the second hanging off the first's copy. */}
          {evolution && (
            <Reveal>
              <CurvedChain
                bleed
                steps={evolution.steps.map((step) => ({
                  key: step.label,
                  media: <Enlargeable shot={step.shot} onEnlarge={enlarge} />,
                  copy: (
                    <CurvedCopy
                      heading={
                        <>
                          {evolution.heading}
                          <span style={{ color: TEXT_SOFT }}> / {step.label}</span>
                        </>
                      }
                      body={step.body}
                    />
                  ),
                }))}
              />
            </Reveal>
          )}

          {content.cards.map((card) => (
            <Reveal key={card.heading}>
              <CurvedCard
                bleed
                holdClip
                media={card.video ? <ShowcaseClip video={card.video} /> : <Enlargeable shot={card.shot} onEnlarge={enlarge} />}
                copy={<CurvedCopy heading={card.heading} body={card.body} />}
              />
            </Reveal>
          ))}
        </div>
        </CurvedSoftInDark>

        <Lightbox image={selected} onClose={() => setSelected(null)} tapToClose={tapToEnlarge} />
      </SheetPage>
    </div>
  )
}

/**
 * On a phone every capture runs the screen's full width with no corner (`bleed`), so a still with
 * its window's corners baked onto a dark ground is cut just inside them (the editor's ~10px, the V2
 * timeline's 16). The clips show their whole frame: their camera moves between framings (a desktop
 * with a menu bar, close-ups, a zoom badge), so no one crop leaves an even band of wallpaper.
 */
const CRISP_PHONE_CROPS: Record<string, PhoneCropRect | undefined> = {
  '/work/crisp/editor-overview.jpg': { x: 0.01, y: 0.016, w: 0.98, h: 0.968 },
  '/work/crisp/timeline.webp': { x: 0.007, y: 0.031, w: 0.986, h: 0.938 },
}

/** A still that opens in the lightbox, filling its card's media box, which rounds it. */
function Enlargeable({
  shot,
  onEnlarge,
  priority = false,
}: {
  shot: GalleryImage
  onEnlarge: (shot: GalleryImage) => void
  priority?: boolean
}) {
  const [focused, setFocused] = useState(false)
  return (
    <button
      type="button"
      aria-label={`Enlarge: ${shot.alt}`}
      onClick={() => onEnlarge(shot)}
      onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      style={{
        display: 'block',
        padding: 0,
        border: 0,
        background: 'none',
        width: '100%',
        cursor: 'zoom-in',
        // Inside the shot: the media box clips anything outside it.
        outline: focused ? '3px solid var(--color-orange)' : 'none',
        outlineOffset: '-6px',
      }}
    >
      <PhoneCrop crop={CRISP_PHONE_CROPS[shot.src]} aspect={shot.width / shot.height}>
        <img
          src={shot.src}
          alt={shot.alt}
          width={shot.width}
          height={shot.height}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          style={{ display: 'block', width: '100%', height: 'auto' }}
        />
      </PhoneCrop>
    </button>
  )
}

/**
 * A looping clip across its box, with its scrub bar (`ScrubbableClip`) — the
 * recording's own wallpaper is the backdrop. Reduced motion gets the poster.
 */
function ShowcaseClip({ video }: { video: LandingVideo }) {
  const stillOnly = useMediaQuery('(prefers-reduced-motion: reduce)')
  const fill: React.CSSProperties = {
    display: 'block',
    width: '100%',
    objectFit: 'cover',
    aspectRatio: video.aspect.replace(/\s/g, ''),
  }

  return stillOnly ? (
    <PhoneCrop crop={CRISP_PHONE_CROPS[video.src]} aspect={ratioOf(video.aspect)}>
      <img src={video.poster} alt={video.alt} loading="lazy" decoding="async" style={fill} />
    </PhoneCrop>
  ) : (
    <ScrubbableClip
      poster={video.poster}
      aria-label={video.alt}
      style={fill}
      phoneCrop={CRISP_PHONE_CROPS[video.src] && { rect: CRISP_PHONE_CROPS[video.src]!, aspect: ratioOf(video.aspect) }}
    >
      {video.hevc && <source src={video.hevc} type='video/mp4; codecs="hvc1"' />}
      <source src={video.src} type="video/mp4" />
    </ScrubbableClip>
  )
}
