import { Suspense } from 'react'
import HeroVideo from './HeroVideo'
import { CardRow, Lead, Note, QuietCard, QuietIntro, QuietMedia, QuietPage, QuietSection } from './Quiet'
import { SheetImg } from './Sheet'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { QUIET_INNER_RADIUS, quietCardText } from '../quietStyle'
import { accentTheme } from '../sheetStyle'
import type { LandingShot, Project, StorySection } from '../data/projects'
import { ArtGallery } from '../routeLoaders'

/*
  The small data-driven pages in the quiet layout (`Quiet.tsx`, Dec 7 2026; the curved cards before):
  Moonfang Armory, Pixel art, How to Build a PC and Nacho Box. A `copy` section opens a section as its
  `Lead` and takes the media after it; media before any `copy` stands under the intro as the hero.
*/

type Copy = Extract<StorySection, { kind: 'copy' }>
type Shot = Extract<StorySection, { kind: 'shot' }>
type Columns = Extract<StorySection, { kind: 'columns' }>
/** A row of cards, or pictures on one plate: neighbors with the same `ground` share it. */
type Media = Columns | { kind: 'plate'; ground?: string; shots: Shot[] }

function mediaOf(sections: StorySection[]): Media[] {
  const media: Media[] = []
  for (const section of sections) {
    const last = media[media.length - 1]
    if (section.kind === 'columns') media.push(section)
    else if (section.kind !== 'shot') continue
    else if (section.ground && last?.kind === 'plate' && last.ground === section.ground) last.shots.push(section)
    else media.push({ kind: 'plate', ground: section.ground, shots: [section] })
  }
  return media
}

/** The sections split at each `copy`, what comes before the first one on its own. */
function groupsOf(sections: StorySection[]) {
  const opener: StorySection[] = []
  const groups: { copy: Copy; media: StorySection[] }[] = []
  for (const section of sections) {
    if (section.kind === 'copy') groups.push({ copy: section, media: [] })
    else (groups[groups.length - 1]?.media ?? opener).push(section)
  }
  return { opener, groups }
}

const plain = (text: unknown) => (typeof text === 'string' ? text : '')

export default function ProjectQuiet({ project }: { project: Project }) {
  const landing = project.landing
  if (!landing) return null
  const { hero } = landing
  const { opener, groups } = groupsOf(landing.sections)
  const text = hero.body?.[0] ?? project.summary
  const links = [...(hero.cta ? [hero.cta] : []), ...(hero.links ?? [])].map(({ label, href }) => ({ label, href }))

  return (
    <div style={accentTheme(landing.accent)}>
      <QuietPage>
        <QuietIntro
          title={project.title}
          // An intro that already opens on the name doesn't say it twice.
          head={text.startsWith(project.title) ? undefined : `${project.title}.`}
          text={text}
          meta={[landing.eyebrow].flat().map(plain).filter(Boolean)}
          links={links}
        />
        {hero.video && (
          <QuietMedia>
            <HeroVideo video={hero.video} maxWidth={hero.shotWidth ?? 1272} radius="0px" style={{ width: '100%' }} />
          </QuietMedia>
        )}
        {hero.shot && (
          <QuietMedia>
            <Picture shot={hero.shot} priority />
          </QuietMedia>
        )}
        {opener.map(
          (section) =>
            section.kind === 'gallery' && (
              <Suspense key={section.heading} fallback={null}>
                <ArtGallery heading={section.heading} items={section.items} />
              </Suspense>
            ),
        )}
        <MediaStack sections={opener} priority />

        {groups.map(({ copy, media }) => (
          <QuietSection key={copy.heading} id={copy.heading.toLowerCase().replace(/[^a-z]+/g, '-')} title={copy.heading}>
            <Lead max={940} head={`${copy.heading}.`} text={plain(copy.body)} />
            <MediaStack sections={media} />
          </QuietSection>
        ))}
      </QuietPage>
    </div>
  )
}

function Picture({ shot, priority = false }: { shot: LandingShot; priority?: boolean }) {
  return <SheetImg shot={{ src: shot.src, alt: shot.alt, aspect: shot.aspect }} priority={priority} />
}

function MediaStack({ sections, priority = false }: { sections: StorySection[]; priority?: boolean }) {
  const isMobile = useIsMobile()
  const big = quietCardText(isMobile)
  return mediaOf(sections).map((media) =>
    media.kind === 'columns' ? (
      <CardRow key={media.columns[0].shot.src}>
        {media.columns.map(({ shot, caption }) => (
          <QuietCard key={shot.src} text={<Note text={[caption].flat().join(' ')} style={big} />}>
            <div style={{ flex: 1, minWidth: 0, borderRadius: QUIET_INNER_RADIUS, overflow: 'hidden' }}>
              <Picture shot={shot} />
            </div>
          </QuietCard>
        ))}
      </CardRow>
    ) : (
      <QuietMedia key={media.shots[0].shot.src}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isMobile ? space.xl : space['3xl'],
            padding: media.ground ? (isMobile ? `${space.xl} ${space.lg}` : space['3xl']) : 0,
            background: media.ground,
          }}
        >
          {media.shots.map(({ shot, frame, width }) => (
            // Drawn narrower than its row, it keeps that share of the plate. A phone gives it the width.
            <div key={shot.src} style={{ width: isMobile ? '100%' : `${(frame.width / width) * 100}%` }}>
              <Picture shot={shot} priority={priority} />
            </div>
          ))}
        </div>
      </QuietMedia>
    ),
  )
}
