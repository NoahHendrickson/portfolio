import { type ComponentProps } from 'react'
import PhoneCrop from './PhoneCrop'
import { NO3Y_WINDOW_CROP, ratioOf, type PhoneCropRect } from '../phoneCrop'
import SidebarPlayground from './No3ySidebar'
import { CurvedCard, CurvedCopy, CurvedPanel } from './Curved'
import type CompareSlider from './CompareSlider'
import No3yDesignSystemStory from './No3yDesignSystemStory'
import {
  ComposerShowcase,
  ParallelWorkflowCard,
  WorkflowCarousel,
  type ComposerStateItem,
  type WorkflowFeature,
} from './No3yStoryExtras'
import Reveal from './Reveal'
import { SheetClip, SheetImg } from './Sheet'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { CURVED_INNER, curvedInset } from '../sheetStyle'
import { NO3Y_COMPOSER } from '../data/no3yComposer'
import type { LandingShot, StorySection } from '../data/projects'

const WORKFLOW_LAYOUT: 'carousel' | 'bentos' = 'carousel'

function Shot({ shot }: { shot: LandingShot }) {
  return <SheetImg shot={{ src: shot.src, alt: shot.alt, aspect: shot.aspect }} />
}

function Clip({ video, priority = false }: { video: Parameters<typeof SheetClip>[0]['video']; priority?: boolean }) {
  return <SheetClip video={video} priority={priority} />
}

function Img({ shot, priority = false }: { shot: Parameters<typeof SheetImg>[0]['shot']; priority?: boolean }) {
  return <SheetImg shot={shot} priority={priority} />
}

function No3yFeatureSection({ section, crop }: { section: Extract<StorySection, { kind: 'feature' }>; crop?: PhoneCropRect }) {
  const isMobile = useIsMobile()

  if (section.sidebarPlayground) {
    return (
      <CurvedPanel style={{ padding: curvedInset(isMobile) }}>
        <SidebarPlayground
          options={section.sidebarPlayground}
          copy={
            <div style={{ display: 'flex', flexDirection: 'column', gap: space.xl }}>
              <CurvedCopy heading={section.heading} body={section.body} />
            </div>
          }
          radius={CURVED_INNER}
          isMobile={isMobile}
        />
      </CurvedPanel>
    )
  }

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

/** no3y Code's story layout, split into its own chunk so other project pages don't load the live kit & sidebar demos. */
export default function No3yStorySections({
  sections,
  compare,
}: {
  sections: StorySection[]
  compare?: ComponentProps<typeof CompareSlider>
}) {
  const isMobile = useIsMobile()
  const features = sections.filter((s): s is Extract<StorySection, { kind: 'feature' }> => s.kind === 'feature')
  const byHeading = (heading: string) => features.find((s) => s.heading === heading)

  const projects = byHeading('Projects')
  const sidebar = byHeading('Customize your sidebar')
  const focus = byHeading('Focus mode')
  const split = byHeading('Quickly start a new agent in the same branch or worktree')
  const scheduled = byHeading('Scheduled tasks')
  const designMode = byHeading('Design mode')

  const workflowFeatures: WorkflowFeature[] = []
  const labels = { focus: 'Focus mode', split: 'Split agent', scheduled: 'Scheduled tasks' } as const
  for (const [id, section] of [
    ['focus', focus],
    ['split', split],
    ['scheduled', scheduled],
  ] as const) {
    if (!section || !(section.video || section.shot)) continue
    const media = section.video ? <Clip video={section.video} /> : <Shot shot={section.shot!} />
    workflowFeatures.push({
      id,
      heading: section.heading,
      body: section.body ?? '',
      media,
      wide: true,
      label: labels[id],
      aspect: section.video?.aspect ?? section.shot?.aspect,
    })
  }

  const composerStates: ComposerStateItem[] = [
    { id: 'background', label: 'Background work', media: <Img shot={NO3Y_COMPOSER.background} /> },
    { id: 'queue', label: 'Queue & steer', media: <Img shot={NO3Y_COMPOSER.queue} /> },
    { id: 'model', label: 'Model & reasoning', media: <Img shot={NO3Y_COMPOSER.model} /> },
    { id: 'usage', label: 'Usage limits', media: <Img shot={NO3Y_COMPOSER.usage} /> },
    { id: 'question', label: 'Agent questions', media: <Img shot={NO3Y_COMPOSER.question} /> },
    { id: 'pull-requests', label: 'Pull requests', media: <Img shot={NO3Y_COMPOSER.pullRequests} /> },
    { id: 'dictation', label: 'Local dictation', media: <Img shot={NO3Y_COMPOSER.dictation} /> },
  ]

  return (
    <>
      {projects && (
        <Reveal>
          <No3yFeatureSection section={projects} crop={NO3Y_WINDOW_CROP} />
        </Reveal>
      )}
      <Reveal>
        <No3yDesignSystemStory compare={compare} />
      </Reveal>
      {sidebar && (
        <Reveal>
          <No3yFeatureSection section={sidebar} />
        </Reveal>
      )}
      {WORKFLOW_LAYOUT === 'carousel'
        ? workflowFeatures.length > 0 && (
            <Reveal>
              <WorkflowCarousel features={workflowFeatures} />
            </Reveal>
          )
        : workflowFeatures.map((feature) => (
            <Reveal key={feature.id}>
              <ParallelWorkflowCard features={[feature]} />
            </Reveal>
          ))}
      {!isMobile && (
        <Reveal>
          <ComposerShowcase states={composerStates} />
        </Reveal>
      )}
      {designMode && (
        <Reveal>
          <No3yFeatureSection section={designMode} crop={NO3Y_WINDOW_CROP} />
        </Reveal>
      )}
    </>
  )
}
