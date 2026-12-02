import { startTransition, Suspense, useEffect, useState, type ReactNode, type SyntheticEvent } from 'react'
import PhoneCrop from './PhoneCrop'
import PhoneSwipe from './PhoneSwipe'
import HeroVideo from './HeroVideo'
import { NO3Y_HERO_CROP, ratioOf, type PhoneCropRect } from '../phoneCrop'
import { CurvedCard, CurvedCopy, CurvedFacts, CurvedMedia, CurvedPanel } from './Curved'
import Reveal from './Reveal'
import { SheetClip, SheetImg, SheetIntro, SheetPage } from './Sheet'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { CURVED_BODY_SIZE, CURVED_INNER, LEADING, TEXT_SOFT, accentTheme, curvedInset, sheetGap } from '../sheetStyle'
import type { LandingShot, Project, StorySection } from '../data/projects'
import { ArtGallery, No3yStorySections } from '../routeLoaders'


/** A block: one section, or a `copy` section with the media sections after it. */
type Group = { copy?: Extract<StorySection, { kind: 'copy' }>; media: StorySection[]; section?: StorySection }

const isMedia = (section: StorySection) =>
  section.kind === 'shot' || section.kind === 'columns' || section.kind === 'row'

function groupSections(sections: StorySection[]): Group[] {
  const groups: Group[] = []
  for (const section of sections) {
    const last = groups[groups.length - 1]
    if (section.kind === 'copy') groups.push({ copy: section, media: [] })
    else if (isMedia(section) && last?.copy) last.media.push(section)
    else if (isMedia(section)) groups.push({ media: [section] })
    else groups.push({ media: [], section })
  }
  return groups
}

function Rounded({ corner = CURVED_INNER, children }: { corner?: string; children: ReactNode }) {
  return <div style={{ borderRadius: corner, overflow: 'hidden' }}>{children}</div>
}

function Shot({ shot }: { shot: LandingShot }) {
  return <SheetImg shot={{ src: shot.src, alt: shot.alt, aspect: shot.aspect }} />
}

function Clip({ video, priority = false }: { video: Parameters<typeof SheetClip>[0]['video']; priority?: boolean }) {
  return <SheetClip video={video} priority={priority} />
}

/** A shot with its caption under it, on the card. */
function Figure({ shot, caption }: { shot: LandingShot; caption: string | string[] }) {
  return (
    <figure style={{ margin: 0, minWidth: 0 }}>
      <Rounded>
        <Shot shot={shot} />
      </Rounded>
      <figcaption style={{ display: 'flex', flexDirection: 'column', gap: space.xs, padding: `${space.sm} ${space.xs} 0` }}>
        {(Array.isArray(caption) ? caption : [caption]).map((line) => (
          <span key={line} style={{ fontSize: '14px', lineHeight: LEADING, color: TEXT_SOFT }}>
            {line}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}

function Media({ section }: { section: StorySection }) {
  const isMobile = useIsMobile()
  switch (section.kind) {
    case 'shot': {
      const share = section.frame.width / section.width
      return (
        <div style={{ width: isMobile || share >= 0.99 ? '100%' : `${share * 100}%`, margin: '0 auto' }}>
          <Rounded>
            <Shot shot={section.shot} />
          </Rounded>
        </div>
      )
    }
    case 'columns':
      return (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : section.columns.map((column) => `${column.width}fr`).join(' '),
            gap: space.sm,
          }}
        >
          {section.columns.map((column) => (
            <Figure key={column.shot.src} shot={column.shot} caption={column.caption} />
          ))}
        </div>
      )
    case 'row':
      return <Figure shot={section.shot} caption={section.caption} />
    default:
      return null
  }
}

function MediaStack({ sections }: { sections: StorySection[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: space.sm }}>
      {sections.map((section, i) => (
        <Media key={i} section={section} />
      ))}
    </div>
  )
}

/** The sections that stand as their own block. */
function OwnSection({ section, crop }: { section: StorySection; crop?: PhoneCropRect }) {
  if (section.kind === 'gallery') {
    return (
      <Suspense fallback={null}>
        <ArtGallery heading={section.heading} items={section.items} />
      </Suspense>
    )
  }

  if (section.kind !== 'feature') return null

  const clipOrShot = section.video ? <Clip video={section.video} /> : section.shot ? <Shot shot={section.shot} /> : null
  const ratio = section.video?.aspect ?? section.shot?.aspect
  const media =
    clipOrShot && crop && ratio ? (
      <PhoneCrop crop={crop} aspect={ratioOf(ratio)}>
        {clipOrShot}
      </PhoneCrop>
    ) : (
      clipOrShot
    )
  const tone = section.card && (!section.card.only || section.card.only === 'glass') ? section.card : undefined
  return <CurvedCard bleed={!!crop} media={media} tone={tone} copy={<CurvedCopy heading={section.heading} body={section.body} />} />
}

function Block({ group }: { group: Group }) {
  const isMobile = useIsMobile()
  if (group.section) return <OwnSection section={group.section} />

  if (group.copy) {
    const copy = <CurvedCopy heading={group.copy.heading} body={group.copy.body} />
    if (group.media.length > 0) return <CurvedCard media={<MediaStack sections={group.media} />} copy={copy} />
    return <CurvedPanel style={{ padding: curvedInset(isMobile), display: 'flex', flexDirection: 'column', gap: space.xl }}>{copy}</CurvedPanel>
  }

  return (
    <CurvedMedia>
      <MediaStack sections={group.media} />
    </CurvedMedia>
  )
}

const NO3Y_STORY_HERO = {
  src: '/work/no3y-code/hero-flat-solo.webp',
  srcSet:
    '/work/no3y-code/hero-flat-solo-1280.webp 1280w, /work/no3y-code/hero-flat-solo-1920.webp 1920w, /work/no3y-code/hero-flat-solo.webp 2560w, /work/no3y-code/hero-flat-solo-3840.webp 3840w',
  alt: 'The new agent screen in no3y Code on the Flat Glass theme: the sidebar with three sprints (Loadout page redo, iOS app polish, Export presets), one coordinator (Release bug bash) and the threads grouped by status in compact cards (one needs input, two completed, two working), and the empty glass composer with Choose a project on its project chip, over a card of suggestions to start something new, on the Jolly Petal background, the window standing on the same piece mirrored',
  aspect: '16 / 9',
}

const NO3Y_HERO_LAYERS = {
  window: '/work/no3y-code/hero-flat-window.webp',
  wall: '/work/no3y-code/hero-flat-wall.webp',
  aspect: 1976 / 1283,
}

/** How long no3y Code's sections wait on the hero image before mounting anyway. */
const HERO_WAIT_MAX = 3000

/**
 * no3y Code's story sections mount once the hero image is on screen (or has failed,
 * or `HERO_WAIT_MAX` has passed). They're all below the fold, but mounting them with
 * the hero put their kit wallpapers (CSS backgrounds, fetched however far down they
 * are) and five video posters on the wire beside it, and rendering them held the
 * hero's first paint: on a slow connection the hero came in last of the lot. On a
 * fast one the image loads in a few ms, so mounting on `load` alone still ran their
 * render ahead of its paint: it waits for the decode and a frame, and mounts as a
 * transition so the render yields.
 */
function useHeroSettled() {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (settled) return
    const timer = window.setTimeout(() => setSettled(true), HERO_WAIT_MAX)
    return () => window.clearTimeout(timer)
  }, [settled])
  const settle = (event: SyntheticEvent<HTMLImageElement>) => {
    const after = () => requestAnimationFrame(() => window.setTimeout(() => startTransition(() => setSettled(true))))
    if (event.type === 'load') event.currentTarget.decode().then(after, after)
    else after()
  }
  return [settled, settle] as const
}

export default function ProjectCurved({ project }: { project: Project }) {
  const isMobile = useIsMobile()
  const [heroSettled, settleHero] = useHeroSettled()
  const landing = project.landing
  if (!landing) return null
  const isNo3y = project.slug === 'no3y-code'
  const { sheet, showcase, hero } = landing
  const facts = sheet?.facts ?? []
  const links = [...(hero.cta ? [{ label: hero.cta.label, href: hero.cta.href }] : []), ...(hero.links ?? [])]
  const no3yHero = (sizes: string) => (
    <img
      src={NO3Y_STORY_HERO.src}
      srcSet={NO3Y_STORY_HERO.srcSet}
      sizes={sizes}
      alt={NO3Y_STORY_HERO.alt}
      loading="eager"
      fetchPriority="high"
      decoding="async"
      onLoad={settleHero}
      onError={settleHero}
      style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: NO3Y_STORY_HERO.aspect }}
    />
  )
  const openerMedia = isNo3y ? (
    <PhoneSwipe
      aspect={NO3Y_HERO_LAYERS.aspect}
      backdrop={<img src={NO3Y_HERO_LAYERS.wall} alt="" decoding="async" style={{ display: 'block', width: '100%', height: '100%' }} />}
      label="The new agent screen, two screens wide: swipe for the other side"
      fallback={
        <PhoneCrop crop={NO3Y_HERO_CROP} aspect={16 / 9}>
          {no3yHero('(max-width: 900px) 100vw, 1280px')}
        </PhoneCrop>
      }
    >
      <img
        src={NO3Y_HERO_LAYERS.window}
        alt={NO3Y_STORY_HERO.alt}
        fetchPriority="high"
        decoding="async"
        onLoad={settleHero}
        onError={settleHero}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
    </PhoneSwipe>
  ) : hero.video ? (
    <HeroVideo video={hero.video} maxWidth={hero.shotWidth ?? 1272} radius="0px" style={{ width: '100%' }} />
  ) : hero.shot ? (
    <SheetImg shot={{ src: hero.shot.src, alt: hero.shot.alt, aspect: hero.shot.aspect }} priority />
  ) : null

  const opener =
    openerMedia &&
    (showcase?.copy ? (
      <CurvedCard
        bleed={isNo3y}
        media={openerMedia}
        copy={<CurvedCopy heading={showcase.copy.heading} body={showcase.copy.body} />}
        side={facts.length > 0 ? <CurvedFacts facts={facts} /> : undefined}
      />
    ) : (
      <CurvedMedia>{openerMedia}</CurvedMedia>
    ))

  return (
    <div style={accentTheme(landing.accent)}>
      <SheetPage>
        <SheetIntro
          icon={sheet?.icon}
          iconSize={46}
          lockup={sheet?.lockup}
          title={project.title}
          helper={landing.eyebrow}
          description={hero.body ?? [project.summary]}
          links={links}
          inset={0}
          bodySize={CURVED_BODY_SIZE}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: sheetGap(isMobile) }}>
          {opener}
          {isNo3y ? (
            heroSettled && (
              <Suspense fallback={null}>
                <No3yStorySections sections={landing.sections} compare={showcase?.compare} />
              </Suspense>
            )
          ) : (
            groupSections(landing.sections).map((group, i) =>
              !opener && i === 0 ? (
                <Block key={i} group={group} />
              ) : (
                <Reveal key={i}>
                  <Block group={group} />
                </Reveal>
              ),
            )
          )}
        </div>
      </SheetPage>
    </div>
  )
}
