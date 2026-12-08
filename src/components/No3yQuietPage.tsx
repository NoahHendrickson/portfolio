import type { ReactNode } from 'react'
import { Lead, Note, QuietMedia, QuietPage, TextCards } from './Quiet'
import { SheetLinks } from './Sheet'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { quietCardText } from '../quietStyle'
import { toParagraphs } from '../sheetStyle'
import type { Project } from '../data/projects'

/** no3y Code's page in the quiet layout: "What I wanted" as the intro, the hero with the rest of it on cards tucked under, then `children`, its sections. */
export default function No3yQuietPage({ project, hero, children }: { project: Project; hero: ReactNode; children: ReactNode }) {
  const isMobile = useIsMobile()
  const landing = project.landing!
  const lockup = landing.sheet?.lockup
  const [wanted, ...more] = toParagraphs(landing.showcase?.copy?.body ?? []).filter((p): p is string => typeof p === 'string')
  const cardText = quietCardText(isMobile)
  // The lockup's letter blocks are 5 / 36 of its height: 15 device px on a laptop's 2x, 20 on a phone's 3x.
  const height = isMobile ? 48 : 54
  return (
    <QuietPage>
      <div id="overview">
        <header style={{ paddingTop: isMobile ? space.xl : space['3xl'], paddingBottom: isMobile ? space['2xl'] : space['4xl'] }}>
          <h1 className="sr-only">{project.title}</h1>
          {lockup &&
            (['light', 'dark'] as const).map((tone) => (
              <img
                key={tone}
                className={`sheet-lockup-${tone}`}
                src={lockup[tone]}
                alt=""
                fetchPriority="high"
                style={{ width: height * lockup.aspect, height }}
              />
            ))}
          <div
            style={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'flex-start' : 'flex-end',
              justifyContent: 'space-between',
              gap: isMobile ? space.lg : space['3xl'],
              paddingTop: isMobile ? space['2xl'] : space['3xl'],
            }}
          >
            <Lead
              max={940}
              text={wanted}
              link={{ text: 'an open source project', href: 'https://github.com/pingdotgg/t3code' }}
              style={{ paddingBottom: 0 }}
            />
            {!!landing.hero.links?.length && (
              <div style={{ flexShrink: 0 }}>
                <SheetLinks links={landing.hero.links} />
              </div>
            )}
          </div>
        </header>
        <QuietMedia>{hero}</QuietMedia>
        <TextCards>
          {more.map((text) => (
            <Note key={text} text={text} style={cardText} />
          ))}
          {(landing.sheet?.facts ?? []).map((fact) => (
            <Note key={fact.heading} head={`${fact.heading}.`} text={fact.items.join(', ')} style={cardText} />
          ))}
        </TextCards>
      </div>
      {children}
    </QuietPage>
  )
}
