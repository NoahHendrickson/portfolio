/*
  Where I've been and How I design: the copy the tabbed home's two tabs
  (`Experience.tsx`) and the scrolling home's pages (`IntroPager.tsx`) share.
*/

/**
 * A résumé bullet. Amazon's are plain lines; the Invisible role's each land on
 * a measured outcome, which takes the orange the case studies mark their
 * results in rather than reading as another peer bullet under the same dot.
 */
export type Bullet = string | { text: string; result: string }

/** A quick-hits line, optionally with a short muted note running on after it. */
export type Hit = string | { text: string; note: string }

export type Entry = {
  role: string
  detail: string
  /** A short list of what the role touched, after the first paragraph. */
  hits?: { heading: string; items: Hit[] }
  paragraphs: string[]
  bullets?: Bullet[]
}

export type DesignNote = {
  title: string
  paragraphs: string[]
}

export const designNotes: DesignNote[] = [
  // Thoughts (four notes) and Strengths (four bullets) combined, Dec 21 2026, the user's ask: drafted
  // by Gemini 4 Neon from the user's own words, then edited closer to them.
  {
    title: 'Getting the foundation right',
    paragraphs: [
      'Diving into the mind and motivations of users is a strength I’m passionate about. I strive to become an expert in the underlying concepts and reasons that shape the blueprint of the UI. I love sharing it and iterating on what I hear.',
    ],
  },
  {
    title: 'Figma and coding tools',
    paragraphs: [
      'AI is a force multiplier that handles a lot of tedious, repetitive tasks, so I get more time to be creative and strategic. I iterate faster with coding tools, but beautiful design still requires Figma (and a human) most of the time.',
    ],
  },
  {
    title: 'Design systems',
    paragraphs: [
      'I’ve contributed to and built design systems and Figma kits around MUI, shadcn and fully custom kits. Recently I’ve been making ones optimized for coding agents to use, maintain and improve automatically.',
    ],
  },
  {
    title: 'Automating feedback',
    paragraphs: [
      'I’ve automated feedback and research loops with AI to speed up the time from a bug, idea or piece of feedback to actual designs and features. I don’t have to triage stuff myself, and changes show up ready for a UX review.',
    ],
  },
  {
    title: 'Keeping up with AI',
    paragraphs: [
      'I’m a constant learner, and my workflows change as AI does every month. I can’t judge the code agents write, so I copy patterns from the labs and prominent AI devs to have agents review each other’s work.',
    ],
  },
  {
    title: 'Team culture',
    paragraphs: [
      'I drive design team culture toward honesty and care. I keep the energy steady on tight deadlines, respond to harsh critiques with humility, and believe the best work comes from ego-free teams.',
    ],
  },
]

export const entries: Entry[] = [
  {
    role: 'Product Designer @',
    detail: 'Invisible Technologies / Aug 2022 - July 2026',
    hits: {
      heading: 'Products, surfaces and features I worked on',
      items: [
        {
          text: 'Design systems',
          note: 'agentic systems, MUI and shadcn Figma kits',
        },
        'Onboarding flows and user activation',
        'Workflow builder platform',
        'AI training interfaces',
        'Marketing website',
        'Operations management platforms',
      ],
    },
    paragraphs: [
      'I joined Invisible as a Product Designer, working across a range of surfaces and products with very different users. I grew into owning design for one of our core platforms, contributing to our design ops, driving adoption of new AI tools and workflows, and serving as the connective tissue for 5+ teams.',
      "As Design Lead on Meridial, Invisible’s talent marketplace for AI training projects, I owned end-to-end user flows, research, wireframes, and high-fidelity specs alongside multiple PMs and engineers. The product cut across the business, so I partnered closely with Legal, Compliance, Hiring & Recruiting, and Operations.",
      'I led the design effort for launching our new AI training interfaces. The team had built the foundation in a scrappy sprint, then brought me in to own the UX and visual design. I created reusable components and high-fidelity mockups for several AI training use cases.',
    ],
    bullets: [
      {
        text: 'Users were stuck in our initial assessment stage for days, limiting the business’s ability to scale. I designed an in-app assessment flow to remove that bottleneck.',
        result: 'Reduced assessment completion time from 72 hours to less than 24 hours',
      },
      {
        text: 'Led the research and redesign of our onboarding funnel',
        result: 'Doubled the overall conversion rate',
      },
      {
        text: 'Redesigned the mobile experience for onboarding',
        result: '50% increase in profile completion on mobile',
      },
      'Designed the permission structures and user group models behind our internal management tool, mapping roles, access and inheritance across teams before any UI was drawn.',
    ],
  },
  {
    role: 'Area Manager L5 @',
    detail: 'Amazon Logistics / 2019 - 2021',
    paragraphs: [
      "I started at Amazon just to get a job after college. I didn’t really have any expectations, but my work ethic said otherwise and I left as an L5 Area Manager. What got me there was learning to make calls off data instead of vibes, and finding out I could pick up something completely foreign and get good at it fast. That’s the confidence I still run on. I had mentors who invested in me, and I learned to pass that down as well, helping four members of my team earn promotions.",
    ],
    bullets: [
      'Led nightly shifts of 30 to 150 associates unloading, sorting, and staging 20,000 to 100,000 packages for driver dispatch.',
      'Coached and promoted 4 associates and shift assistants into higher-level roles.',
      'Owned hard deadlines where every miss meant a customer did not receive a package.',
      'Increased my sort shift’s productivity by 31%, from 42 to 55 units per hour in summer 2020.',
      'Maintained 62 UPH against a goal of 58, approximately 7% above target, for the first 18 weeks of 2021.',
    ],
  },
]
