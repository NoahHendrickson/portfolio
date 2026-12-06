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
  {
    title: 'AI tools have become a core part of my design process. I use Claude Code, Cursor, and Codex every day when building and designing.',
    paragraphs: [
      'Jumping between Figma and these AI coding tools allows me to iterate much faster. In the past, as a designer you needed to make assumptions when designing in Figma. You couldn’t actually see or feel the designs in the environment that your users would experience them in.',
      'Figma continues to be a staple for me as it is so useful across the different phases. From lo-fi designs that test interactions to high-fidelity mockups an agent can implement. Beautiful design requires Figma (and a human) most of the time.',
    ],
  },
  {
    title: 'Sending off multiple agents to update, test and implement my Figma designs is the best kind of addiction',
    paragraphs: [
      'I’m regularly working in multiple threads and multiple projects. To some extent I can design as fast as I can think of what I want. I can test multiple variations nearly as fast as I can think of them. Once I build out my taste/style, shared taxonomy, design language and design system, I can literally just watch what’s in my head appear on my screen after some words and mockups.',
    ],
  },
  {
    title: 'Copying patterns from the labs and from prominent AI devs',
    paragraphs: [
      'As a designer, I’m not able to actually judge the code that any of these agents are writing. I’ve been doing research, watching YouTube videos and trying to copy and learn how AI engineers are managing their agents and creating loops to strengthen the outputs that these agents give. At the end of the day, I have agents reviewing and verifying other agents, but it seems like for the most part, they know what they’re doing. :p',
    ],
  },
  {
    title: 'Making sure the concept model is clear and as simple as possible puts the UI design on autopilot',
    paragraphs: [
      'A lot of my work at Invisible went into the model underneath our internal management tool: who can see what, who can do what, and how that changes as people move between teams, projects and roles. Permission structures, user management, user groups.',
      'I start that work before Figma, mapping out the users, roles and groups and how they relate, then testing the model against the weird cases. Getting the UI right is a lot easier when the foundation underneath it is as clear and simple as it can be.',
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
          note: 'agentic systems, MUI and shadcn Figma kits, and one consistent visual language',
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
      'Increased my sort shift’s productivity by 31% from 42 to 55 units per hour in summer 2020.',
      'Maintained 62 UPH against a goal of 58, approximately 7% above target, for the first 18 weeks of 2021.',
    ],
  },
]
