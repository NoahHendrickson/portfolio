import type { ComponentProps } from 'react'
import PhoneCrop, { PhoneBleed } from './PhoneCrop'
import { NO3Y_HERO_CROP, NO3Y_WINDOW_CROP, ratioOf, type PhoneCropRect } from '../phoneCrop'
import Appear from './Appear'
import CompareSlider from './CompareSlider'
import SidebarPlayground from './No3ySidebar'
import { KitQuietBoard } from './No3yDesignSystemStory'
import { CardRow, CardWindow, Closeup, Lead, Note, QuietCard, QuietMedia, QuietSection, SplitWindowCards, TextCards } from './Quiet'
import { WorkflowCarousel, type WorkflowFeature } from './No3yStoryExtras'
import { SheetClip } from './Sheet'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { TEXT, toParagraphs } from '../sheetStyle'
import { QUIET_GAP, QUIET_INNER_RADIUS, QUIET_PANEL, QUIET_RADIUS, QUIET_SOFT, quietCardText } from '../quietStyle'
import { COMPOSER_COPY, NO3Y_COMPOSER } from '../data/no3yComposer'
import { LINT_GROUPS, LINT_SHOWN, STORY_GOAL, STORY_INTRO, STORY_STEPS } from '../data/no3yDesignStory'
import type { LandingVideo, StorySection } from '../data/projects'

type Feature = Extract<StorySection, { kind: 'feature' }>

/** The section's paragraphs as plain strings (no3y Code's carry no runs). */
const paragraphs = (section: Feature) => toParagraphs(section.body ?? []).filter((p): p is string => typeof p === 'string')

function Clip({ video, crop }: { video: LandingVideo; crop?: PhoneCropRect }) {
  return (
    <QuietMedia>
      <PhoneCrop crop={crop} aspect={ratioOf(video.aspect)}>
        <SheetClip video={video} />
      </PhoneCrop>
    </QuietMedia>
  )
}

/** The D2 Conflux project's window, less its sidebar (~/.t3-fork/scratch/project-layouts-dec6/closeups/windows.mjs). */
const CLOSEUPS = '/work/no3y-code/closeups'
const QUESTION_ALT =
  'The D2 Conflux project’s chat: the loadout layout’s PR is ready to merge, and under it a thread asks how the six stat sliders should work on a phone. Swap them for steppers is picked, between stacking them full width and a bottom sheet'
const QUESTION_PHONE = { src: `${CLOSEUPS}/project-question-phone.webp`, alt: QUESTION_ALT, width: 880, height: 1640 }
const PROJECT_WINDOW = {
  src: `${CLOSEUPS}/project-window.webp`,
  alt: 'The D2 Conflux project’s Threads panel: the stat sliders need input, the loadout layout is ready to merge, set bonuses and weapon search filters are working, and the empty vault screen is done',
  width: 2634,
  height: 1548,
}

/** Two columns of close-ups, split so they end level. */
const COMPOSER_COLUMNS = [
  [
    ['Background work', NO3Y_COMPOSER.background],
    ['Usage limits', NO3Y_COMPOSER.usage],
    ['Agent questions', NO3Y_COMPOSER.question],
  ],
  [
    ['Model & reasoning', NO3Y_COMPOSER.model],
    ['Queue & steer', NO3Y_COMPOSER.queue],
    ['Pull requests', NO3Y_COMPOSER.pullRequests],
    ['Local dictation', NO3Y_COMPOSER.dictation],
  ],
] as const

/** The design lint's rules, on the card that hangs off the kit board. */
function LintList() {
  return (
    <div style={{ fontSize: 16, lineHeight: 1.5 }}>
      <h3 style={{ margin: 0, paddingBottom: space.lg, fontSize: 20, fontWeight: 450, lineHeight: 1.45, letterSpacing: '-0.01em', color: TEXT }}>Design lint rules</h3>
      {LINT_GROUPS.map((group, g) => (
        <div key={group.id} style={{ borderTop: '1px solid var(--color-border-default)', paddingTop: space.lg, paddingBottom: g < LINT_GROUPS.length - 1 ? space.lg : 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: space.md, paddingBottom: space.sm }}>
            <span style={{ color: TEXT }}>{group.title}</span>
            <span style={{ color: QUIET_SOFT, whiteSpace: 'nowrap' }}>{group.rules.length} rules</span>
          </div>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', color: QUIET_SOFT }}>
            {group.rules.map((rule, i) => (LINT_SHOWN.has(`${group.id}${i + 1}`) ? <li key={rule}>{rule}</li> : null))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** no3y Code's sections in the quiet layout, a chunk of their own like `No3yStorySections`. */
export default function No3yQuietSections({ sections, compare }: { sections: StorySection[]; compare?: ComponentProps<typeof CompareSlider> }) {
  const isMobile = useIsMobile()
  const byHeading = (heading: string) => sections.find((s): s is Feature => s.kind === 'feature' && s.heading === heading)

  const projects = byHeading('Projects')
  const sidebar = byHeading('Customize your sidebar')
  const focus = byHeading('Focus mode')
  const split = byHeading('Quickly start a new agent in the same branch or worktree')
  const scheduled = byHeading('Scheduled tasks')
  const designMode = byHeading('Design mode')

  const [jobs, surfaced, ways] = projects ? paragraphs(projects) : []
  const [layouts, original, ...newer] = sidebar ? paragraphs(sidebar).join(' ').split(/(?<=\.) /) : []
  const [why, ...hands] = designMode ? paragraphs(designMode) : []
  const [maintenance, ...parts] = STORY_STEPS
  const cardText = quietCardText(isMobile)
  const leadStack = { display: 'flex', flexDirection: 'column', gap: isMobile ? space['2xl'] : space['3xl'] } as const

  // One switcher (Dec 7 2026, the user's ask), its text above the clip changing with it.
  const workflow: WorkflowFeature[] = []
  for (const [label, section, head] of [
    ['Focus mode', focus, undefined],
    ['Split agent', split, split?.heading],
    ['Scheduled tasks', scheduled, scheduled?.heading],
  ] as const) {
    if (!section?.video) continue
    workflow.push({
      id: label.toLowerCase().replace(' ', '-'),
      label,
      heading: section.heading,
      body: section.body ?? '',
      media: <SheetClip video={section.video} />,
      caption: <Lead max={940} head={head && `${head}.`} text={paragraphs(section)[0]} />,
    })
  }

  return (
    <>
      {projects?.video && (
        <QuietSection id="projects" title="Projects">
          <Lead text={jobs} />
          <Clip video={projects.video} crop={NO3Y_WINDOW_CROP} />
          {isMobile ? (
            <CardRow>
              <QuietCard text={<Note text={surfaced} style={cardText} />}>
                <CardWindow picture={QUESTION_PHONE} shown={1.46} />
              </QuietCard>
              <QuietCard text={<Note text={ways} style={cardText} />}>
                <CardWindow picture={PROJECT_WINDOW} side="right" shown={1.18} zoom={2.65} />
              </QuietCard>
            </CardRow>
          ) : (
            <SplitWindowCards
              src={PROJECT_WINDOW.src}
              shown={0.557}
              cards={[
                { text: <Note text={surfaced} style={cardText} />, alt: QUESTION_ALT },
                { text: <Note text={ways} style={cardText} />, alt: PROJECT_WINDOW.alt },
              ]}
            />
          )}
        </QuietSection>
      )}

      <QuietSection id="design-system" title="Building my agentic design system">
        <Lead max={940} head="Building my agentic design system." text={STORY_GOAL} />
        {compare && (
          <PhoneBleed>
            <CompareSlider {...compare} phoneCrop={NO3Y_HERO_CROP} radius={isMobile ? undefined : `${QUIET_RADIUS}px`} />
          </PhoneBleed>
        )}
        {/* At the leads' size like the kit's parts (Dec 7 2026, the user's ask); the themes paragraph is left out here. */}
        <div style={{ ...leadStack, padding: isMobile ? `${space.lg} 0` : `${space['4xl']} 0` }}>
          {[STORY_INTRO[1], maintenance.body].map((text) => (
            <Lead key={text} max={940} text={text} style={{ paddingBottom: 0 }} />
          ))}
        </div>
        <KitQuietBoard
          card={<LintList />}
          // At the leads' size, one after another (Dec 7 2026, the user's ask; small and two across before).
          text={
            <div style={{ ...leadStack, paddingTop: isMobile ? space.lg : space['4xl'], paddingBottom: isMobile ? space.lg : 0 }}>
              {parts.map((part) => (
                <Appear key={part.heading}>
                  <Lead max={940} head={`${part.heading}.`} text={part.body} style={{ paddingBottom: 0 }} />
                </Appear>
              ))}
            </div>
          }
        />
      </QuietSection>

      {sidebar?.sidebarPlayground && (
        <QuietSection id="sidebar" title={sidebar.heading}>
          <Lead text={`${layouts} ${original}`} />
          <SidebarPlayground
            options={sidebar.sidebarPlayground}
            copy={<Note text={newer.join(' ')} />}
            radius={`${QUIET_INNER_RADIUS}px`}
            surface={QUIET_PANEL}
            isMobile={isMobile}
          />
        </QuietSection>
      )}

      {workflow.length > 0 && (
        <QuietSection id="workflow" title="Focus mode, Split agent and Scheduled tasks">
          <WorkflowCarousel features={workflow} quiet />
        </QuietSection>
      )}

      {/* Not on a phone, at the user's ask (Nov 30 2026). */}
      {!isMobile && (
        <QuietSection id="composer" title="Inside the composer">
          <Lead max={940} text={COMPOSER_COPY} />
          <CardRow still>
            {COMPOSER_COLUMNS.map((column, c) => (
              <div key={column[0][0]} style={{ display: 'flex', flexDirection: 'column', gap: QUIET_GAP, minWidth: 0 }}>
                {column.map(([label, shot]) => (
                  <Appear key={label} order={c} style={{ flex: '1 0 auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' }}>
                    <QuietCard text={<span style={{ fontSize: 16, lineHeight: 1.5 }}>{label}</span>} style={{ padding: 28, gap: 20 }}>
                      <Closeup {...shot} />
                    </QuietCard>
                  </Appear>
                ))}
              </div>
            ))}
          </CardRow>
        </QuietSection>
      )}

      {designMode?.video && (
        <QuietSection id="design-mode" title={designMode.heading}>
          <Lead text={why} />
          {/* The rest on light cards tucked under the clip, like the hero's (Dec 10 2026, the user's ask). */}
          <div>
            <Clip video={designMode.video} crop={NO3Y_WINDOW_CROP} />
            <TextCards>
              {hands.map((text) => (
                <Note key={text} text={text} style={cardText} />
              ))}
            </TextCards>
          </div>
        </QuietSection>
      )}
    </>
  )
}
