import { startTransition, Suspense, useEffect, useState, type SyntheticEvent } from 'react'
import PhoneCrop from './PhoneCrop'
import PhoneSwipe from './PhoneSwipe'
import No3yQuietPage from './No3yQuietPage'
import { NO3Y_HERO_CROP } from '../phoneCrop'
import { CurvedCard, CurvedCopy, CurvedFacts } from './Curved'
import { SheetIntro, SheetPage } from './Sheet'
import { useIsMobile } from '../hooks/useIsMobile'
import { NO3Y_STYLE } from '../layout'
import { CURVED_BODY_SIZE, accentTheme, sheetGap } from '../sheetStyle'
import type { Project } from '../data/projects'
import { No3yStorySections } from '../routeLoaders'

/*
  no3y Code's page: the hero and its sections, in the quiet layout (`No3yQuietPage`) or, behind
  `NO3Y_STYLE`, on the curved cards.
*/

// Since Dec 7 2026 on the user's fluted blue and green piece, off custom cd4081e726 (hero/shoot-dec7.sh in the
// capture folder). The home page's card shows it too. The theme slider keeps `hero-flat-*`, the same shot on the Jolly Petal.
const NO3Y_STORY_HERO = {
  src: '/work/no3y-code/hero-fluted.webp',
  srcSet:
    '/work/no3y-code/hero-fluted-1280.webp 1280w, /work/no3y-code/hero-fluted-1920.webp 1920w, /work/no3y-code/hero-fluted.webp 2560w, /work/no3y-code/hero-fluted-3840.webp 3840w',
  alt: 'The new agent screen in no3y Code on the Flat Glass theme: the sidebar with three projects (D2 Conflux, Cinnabar IF, no3y code) and the threads grouped by status in compact cards (one needs input, two completed, two working), and the empty glass composer with Choose a folder on its folder chip, over a card of suggestions to start something new, on a dithered blue background with a fluted green and pale yellow wave, the window standing on a fluted blue, green and yellow gradient',
  aspect: '16 / 9',
}

const NO3Y_HERO_LAYERS = {
  window: '/work/no3y-code/hero-fluted-window.webp',
  wall: '/work/no3y-code/hero-fluted-wall.webp',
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
  const openerMedia = (
    <PhoneSwipe
      aspect={NO3Y_HERO_LAYERS.aspect}
      backdrop={<img src={NO3Y_HERO_LAYERS.wall} alt="" decoding="async" style={{ display: 'block', width: '100%', height: '100%' }} />}
      label="The new agent screen, two screens wide: swipe for the other side"
      fallback={
        <PhoneCrop crop={NO3Y_HERO_CROP} aspect={16 / 9}>
          {no3yHero('(max-width: 900px) 100vw, 1400px')}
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
  )

  const story = heroSettled && (
    <Suspense fallback={null}>
      <No3yStorySections sections={landing.sections} compare={showcase?.compare} />
    </Suspense>
  )

  if (NO3Y_STYLE === 'quiet') {
    return (
      <div style={accentTheme(landing.accent)}>
        <No3yQuietPage project={project} hero={openerMedia}>
          {story}
        </No3yQuietPage>
      </div>
    )
  }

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
          <CurvedCard
            bleed
            media={openerMedia}
            copy={showcase?.copy && <CurvedCopy heading={showcase.copy.heading} body={showcase.copy.body} />}
            side={facts.length > 0 ? <CurvedFacts facts={facts} /> : undefined}
          />
          {story}
        </div>
      </SheetPage>
    </div>
  )
}
