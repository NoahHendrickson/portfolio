import type { CSSProperties } from 'react'
import { WorkflowCarousel, type WorkflowFeature } from './No3yStoryExtras'
import PhoneCrop from './PhoneCrop'
import PhoneSwipe from './PhoneSwipe'
import { Lead, Note, QuietCard, QuietIntro, QuietMedia, QuietPage, QuietSection, TextCards } from './Quiet'
import { cropAspect, cropInner, ratioOf, type PhoneCropRect } from '../phoneCrop'
import ScrubbableClip from './ScrubbableClip'
import { useIsMobile } from '../hooks/useIsMobile'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { QUIET_INNER_RADIUS, quietCardText, splitLead } from '../quietStyle'
import { accentTheme } from '../sheetStyle'
import type { GalleryImage, LandingVideo, Project, ProjectShowcaseContent, ShowcaseCard } from '../data/projects'

/*
  `/work/crisp`, in the quiet layout (`Quiet.tsx`, Dec 7 2026; the curved cards before): the editor on
  a plate in the clips' own wallpaper colors, the two timelines on light cards, the AI editor's clip,
  then the other three clips in the switcher. Clips keep their scrub bar.
*/

/** The editor's plate on a desktop: violet, orange and pink, off the wallpaper in the clips. */
const PLATE =
  'radial-gradient(60% 90% at 46% 0%, #e98032 0%, rgb(233 128 50 / 0) 100%), radial-gradient(70% 110% at 100% 70%, #f8c9d6 0%, rgb(248 201 214 / 0) 100%), linear-gradient(100deg, #8d76f8 0%, #a98bf0 45%, #f3b5b4 100%)'

const slideOf = ({ heading, body, video, shot }: ShowcaseCard): WorkflowFeature => ({
  id: (video ?? shot).src,
  heading,
  body,
  media: video ? <ShowcaseClip video={video} /> : <Still shot={shot} />,
  caption: <Lead max={940} head={heading} text={body} style={{ paddingBottom: 0 }} />,
})

export default function ProjectShowcase({ project, content }: { project: Project; content: ProjectShowcaseContent }) {
  const isMobile = useIsMobile()
  const cta = project.landing?.hero.cta
  const { hero, evolution } = content
  const [first, ...rest] = content.cards
  // The timeline opens on its first pass's first sentence; that pass's card has the rest.
  const [opening, firstPass] = splitLead(evolution?.steps[0].body ?? '')
  const big = quietCardText(isMobile)

  return (
    <div style={accentTheme(content.accent)}>
      <QuietPage>
        <QuietIntro
          title={project.title}
          head={`${project.title}.`}
          text={project.tagline}
          meta={content.meta.split(' · ')}
          links={cta && [{ label: cta.label, href: cta.href }]}
        />
        <QuietMedia>
          <PhoneSwipe
            aspect={hero.width / hero.height}
            crop={CRISP_PHONE_CROPS[hero.src]}
            label="The editor, two screens wide: swipe for the other side"
            fallback={isMobile ? <Still shot={hero} priority /> : <Editor shot={hero} />}
          >
            <img
              src={hero.src}
              alt={hero.alt}
              width={hero.width}
              height={hero.height}
              fetchPriority="high"
              decoding="async"
              style={{ display: 'block', width: '100%', height: 'auto' }}
            />
          </PhoneSwipe>
        </QuietMedia>
        <TextCards>
          <Note head={content.heading} text={content.body[0]} style={big} />
          <Note text={content.body[1]} style={big} />
        </TextCards>

        {evolution && (
          <QuietSection id="timeline" title={evolution.heading}>
            <Lead max={940} head={`${evolution.heading}.`} text={opening} />
            {evolution.steps.map((step, i) => (
              <QuietCard key={step.label} text={<Note head={`${step.label}.`} text={i === 0 ? firstPass.trim() : step.body} style={{ ...big, maxWidth: 820 }} />}>
                <Strip shot={step.shot} />
              </QuietCard>
            ))}
          </QuietSection>
        )}

        <QuietSection id="polish" title={first.heading}>
          <Lead max={940} head={first.heading} text={first.body} />
          <QuietMedia>{first.video ? <ShowcaseClip video={first.video} /> : <Still shot={first.shot} />}</QuietMedia>
        </QuietSection>

        <QuietSection id="editing" title="Pin, speed up and cut clips">
          <WorkflowCarousel features={rest.map(slideOf)} quiet label="Pin, speed up and cut clips" />
        </QuietSection>
      </QuietPage>
    </div>
  )
}

/** The editor on its plate, cut just inside the corners baked into the capture. */
function Editor({ shot }: { shot: GalleryImage }) {
  return (
    <div style={{ display: 'grid', placeItems: 'center', aspectRatio: '16 / 9', background: PLATE }}>
      <div style={{ width: '77%', borderRadius: 12, boxShadow: '0 0 0 1px rgb(0 0 0 / 0.2), 0 30px 60px -20px rgb(50 20 60 / 0.5)' }}>
        <Cut shot={shot} radius={12} priority />
      </div>
    </div>
  )
}

/** A timeline strip on its card. A phone runs it closer to the card's edges. */
function Strip({ shot }: { shot: GalleryImage }) {
  const isMobile = useIsMobile()
  return (
    <div style={{ flex: 1, minWidth: 0, margin: isMobile ? '0 -12px -12px' : 0, borderRadius: QUIET_INNER_RADIUS, boxShadow: '0 0 0 1px rgb(0 0 0 / 0.08)' }}>
      <Cut shot={shot} radius={QUIET_INNER_RADIUS} />
    </div>
  )
}

/** A still cut by its crop, where it has one, at every width. */
function Cut({ shot, radius, priority = false }: { shot: GalleryImage; radius: number; priority?: boolean }) {
  const crop = CRISP_PHONE_CROPS[shot.src] ?? { x: 0, y: 0, w: 1, h: 1 }
  const box: CSSProperties = { position: 'relative', overflow: 'hidden', borderRadius: radius, aspectRatio: String(cropAspect(crop, shot.width / shot.height)) }
  return (
    <div style={box}>
      <div style={cropInner(crop)}>
        <img src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" style={{ display: 'block', width: '100%', height: 'auto' }} />
      </div>
    </div>
  )
}

/**
 * On a phone every capture runs the screen's full width with no corner, so a still with
 * its window's corners baked onto a dark ground is cut just inside them (the editor's ~10px, the V2
 * timeline's 16; a desktop cuts them the same). The clips show their whole frame: their camera moves between framings (a desktop
 * with a menu bar, close-ups, a zoom badge), so no one crop leaves an even band of wallpaper.
 */
const CRISP_PHONE_CROPS: Record<string, PhoneCropRect | undefined> = {
  '/work/crisp/editor-overview.jpg': { x: 0.01, y: 0.016, w: 0.98, h: 0.968 },
  '/work/crisp/timeline.webp': { x: 0.007, y: 0.031, w: 0.986, h: 0.938 },
}

/** A still across its box. */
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
  const fill: CSSProperties = {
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
