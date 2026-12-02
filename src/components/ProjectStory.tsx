import { lazy, Suspense } from 'react'
import type { Project } from '../data/projects'

const ProjectShowcase = lazy(() => import('./ProjectShowcase'))
const ProjectCurved = lazy(() => import('./ProjectCurved'))

const FALLBACK = <div style={{ minHeight: '100vh', background: 'var(--color-bg-primary)' }} />

/**
 * Every `/work/<slug>` page with `landing` data, on the curved cards (`Curved.tsx`):
 * Crisp through its own `showcasePage` layout (`ProjectShowcase`), the rest through
 * `ProjectCurved`.
 */
export default function ProjectStory({ project }: { project: Project }) {
  const landing = project.landing
  if (!landing) return null
  return (
    <Suspense fallback={FALLBACK}>
      {landing.showcasePage ? (
        <ProjectShowcase project={project} content={landing.showcasePage} />
      ) : (
        <ProjectCurved project={project} />
      )}
    </Suspense>
  )
}
