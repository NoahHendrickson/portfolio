import { Suspense } from 'react'
import type { Project } from '../data/projects'
import { ProjectCurved, ProjectQuiet, ProjectShowcase } from '../routeLoaders'

const FALLBACK = <div style={{ minHeight: '100vh', background: 'var(--color-bg-primary)' }} />

/**
 * Every `/work/<slug>` page with `landing` data, in the quiet layout (`Quiet.tsx`): Crisp through its
 * own `showcasePage` layout (`ProjectShowcase`), no3y Code through `ProjectCurved`, the rest through
 * `ProjectQuiet`.
 */
export default function ProjectStory({ project }: { project: Project }) {
  const landing = project.landing
  if (!landing) return null
  return (
    <Suspense fallback={FALLBACK}>
      {landing.showcasePage ? (
        <ProjectShowcase project={project} content={landing.showcasePage} />
      ) : project.slug === 'no3y-code' ? (
        <ProjectCurved project={project} />
      ) : (
        <ProjectQuiet project={project} />
      )}
    </Suspense>
  )
}
