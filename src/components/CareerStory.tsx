import type { ReactNode } from 'react'
import { useInView } from '../hooks/useInView'
import { ProjectPreviewLink } from './Hero'
import OnboardingResults from './OnboardingResults'
import { ContactPills } from './ContactButtons'
import './CareerStory.css'

// Each role reveals once, as it reaches the viewport. Keep the content in
// normal flow throughout so the project rail and scroll restoration stay put.
function CareerSection({ children }: { children: ReactNode }) {
  const [ref, shown] = useInView<HTMLElement>('0px')
  return <section ref={ref} data-shown={shown || undefined}>{children}</section>
}

export default function CareerStory() {
  return (
    <article className="career-story" aria-label="Career" data-texture-avoid="text">
      <CareerSection>
        <header>
          <h2>Invisible Technologies</h2>
          <p>Product Designer</p>
          <span>Aug 2022 – Jul 2026</span>
        </header>
        <p>
          In my four years at Invisible, I grew into the lead designer for Meridial, our talent
          marketplace. I also led design for the launch of Synapse, our AI training platform.
        </p>
        <p>
          I was the connective tissue between five teams working on different parts of the
          platform. I made sure those pieces fit together so that signing up, finding a project,
          and applying all felt like part of the same experience.
        </p>
        <p>
          Things moved fast, so I learned to adapt my handoffs to what the team needed. When we
          were short on time, I built a working prototype and handed off front-end code the
          engineers could use.
        </p>
        <p>
          On the design ops side, I maintained Meridial’s Figma library and contributed to
          Storybook. When we started experimenting with AI, I volunteered to walk the other
          designers through my workflow.
        </p>
        <div className="career-highlights">
          <figure className="career-results">
            <figcaption>Meridial onboarding <span>Three-week A/B test</span></figcaption>
            <OnboardingResults />
          </figure>
          <nav className="career-projects" aria-label="Work at Invisible">
            <span>Work at Invisible</span>
            <ProjectPreviewLink project="onboarding">Onboarding</ProjectPreviewLink>
            <ProjectPreviewLink project="apply">Explore &amp; Apply</ProjectPreviewLink>
            <ProjectPreviewLink project="synapse">Synapse</ProjectPreviewLink>
          </nav>
        </div>
      </CareerSection>

      <CareerSection>
        <header>
          <h2>Amazon Logistics</h2>
          <p>Area Manager, L5</p>
          <span>2019 – 2021</span>
        </header>
        <p>
          I went to school for graphic design, so I didn’t exactly picture myself running the night
          shift at Amazon. I took a job there after college and worked my way up to managing
          anywhere from 30 to 150 people. On a busy night,
          we had to get 100,000 packages ready before the drivers showed up.
        </p>
        <p>
          That’s where I learned to make calls off data instead of vibes. In the summer of 2020,
          my team went from sorting 42 to 55 packages per hour per person. The numbers told me
          how we were doing. The people on the floor could tell me why.
        </p>
        <p>
          I had great mentors at Amazon. One of my favorite parts of the job was getting to
          pass that along. I coached four people on my team who went on to earn promotions.
        </p>
      </CareerSection>
      <CareerSection>
        <header><h2>Coaching tennis</h2></header>
        <p>
          When I’m coaching tennis, I love hearing a player talk through a missed shot. Before
          I can say anything, they’re already telling me what they’ll try on the next one.
        </p>
        <p>
          I got that same feeling mentoring people at Amazon. Someone who used to ask me how
          I’d handle a situation would come in with a plan of their own and walk me through it.
          I love seeing people start to trust their own judgment.
        </p>
      </CareerSection>
      <footer><ContactPills /></footer>
    </article>
  )
}
