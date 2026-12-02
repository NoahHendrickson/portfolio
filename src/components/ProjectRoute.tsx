import { lazy, Suspense } from 'react'
import { projects } from '../data/projects'

const ProjectStory = lazy(() => import('./ProjectStory'))
const ProjectLanding = lazy(() => import('./ProjectLanding'))

const FALLBACK = <div style={{ minHeight: '100vh', background: 'var(--color-bg-primary)' }} />

/** Data-driven `/work/<slug>` page, loaded on demand so `projects.ts` stays out of the home bundle. */
export default function ProjectRoute({ slug }: { slug: string }) {
  const project = projects[slug]
  if (!project) return null
  return (
    <Suspense fallback={FALLBACK}>
      {project.landing ? <ProjectStory project={project} /> : <ProjectLanding project={project} />}
    </Suspense>
  )
}
