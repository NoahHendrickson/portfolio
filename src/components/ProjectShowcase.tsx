import PhoneCrop from './PhoneCrop'
import PhoneSwipe from './PhoneSwipe'
import { ratioOf, type PhoneCropRect } from '../phoneCrop'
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
  media on a rounded card with the copy on a tab hanging off its foot. Clips keep their
  scrub bar.
*/

/** The page: a short overview and the product captures, each over its copy. */
export default function ProjectShowcase({ project, content }: { project: Project; content: ProjectShowcaseContent }) {
  const isMobile = useIsMobile()
  const cta = project.landing?.hero.cta
  const evolution = content.evolution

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
                fallback={<Still shot={content.hero} priority />}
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
                  media: <Still shot={step.shot} />,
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
                media={card.video ? <ShowcaseClip video={card.video} /> : <Still shot={card.shot} />}
                copy={<CurvedCopy heading={card.heading} body={card.body} />}
              />
            </Reveal>
          ))}
        </div>
        </CurvedSoftInDark>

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

/** A still filling its card's media box, which rounds it. */
function Still({ shot, priority = false }: { shot: GalleryImage; priority?: boolean }) {
  return (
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
