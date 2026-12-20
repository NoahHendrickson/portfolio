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
  // Rewritten Dec 11 2026 by Gemini 4 Neon at the user's ask: shorter, no tool names, the
  // multiple-agents note dropped as a repeat, and a new note on automated feedback; then
  // revised the same day to bring back more of the user's own phrasing.
  {
    title: 'Designing with AI tools',
    paragraphs: [
      'Jumping between Figma and AI coding tools lets me iterate much faster. Instead of making assumptions, I can actually see and feel designs in the environment users experience them in. Figma continues to be a staple for me, from lo-fi designs that test interactions to high-fidelity mockups an agent can implement. Beautiful design requires Figma (and a human) most of the time.',
    ],
  },
  {
    title: 'Automating feedback',
    paragraphs: [
      'I’ve automated feedback with agentic tools so I don’t have to go and triage stuff myself. Instead of digging through everything and sorting it out by hand, I can just review PRs and review the UX as changes come in. That way my time goes into actually working on the product.',
    ],
  },
  {
    title: 'Is this code slop?',
    paragraphs: [
      'As a designer, I can’t actually judge the code these agents are writing. I’ve been watching YouTube videos and copying patterns from the labs and prominent AI devs to create loops that strengthen their outputs. At the end of the day, I have agents reviewing and verifying other agents, but it seems like for the most part, they know what they’re doing. :p',
    ],
  },
  {
    title: 'Start with the concept model',
    paragraphs: [
      'A lot of my work at Invisible went into the model underneath: who can see what and who can do what. I start that work before Figma, mapping out users, roles, groups, and how they relate, then testing the model against the weird cases. Getting the UI right is a lot easier when the foundation is as clear and simple as it can be.',
    ],
  },
]

/** A strength: its opening, shown in full ink, and the rest, softer, read as one run of text. */
export type Strength = { lead: string; rest: string }

// The user's own words (Dec 20 2026), only their typos fixed.
export const strengths: Strength[] = [
  {
    lead: 'I’ve contributed to and built design systems and Figma kits around MUI, shadcn and fully custom kits.',
    rest: 'Recently I have been making design systems optimized for coding agents to use, maintain and improve automatically.',
  },
  {
    lead: 'AI is core to my process now.',
    rest: 'Automating feedback and research loops with AI has allowed me to be more creative and strategic with UX solutions and improvements.',
  },
  {
    lead: 'I’m a constant learner, trying to stay up to date with the industry and where it’s going.',
    rest: 'Adjusting and changing my patterns and workflows as the AI landscape changes every month.',
  },
  {
    lead: 'I drive design team culture toward honesty and care.',
    rest: 'I can maintain a high level of humility through stressful deadlines or harsh critiques.',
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
