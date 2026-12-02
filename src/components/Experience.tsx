import { Fragment } from 'react'
import { color, radius, space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'

const TEXT = color.text.primary
const MUTED = color.text.muted
// The plain accent, in both themes. The darker text step (`accent.text`) read
// brown on cream here (Dec 2 2026); the results are medium weight, which helps.
const ORANGE = color.accent.default
const BORDER = color.border.default
const TINT = color.bg.tint

type Clipping = {
  src: string
  alt: string
  width: number
  aspect: string
  crop: { width: string; left: string; height: string; top: string }
}

const clippings: Clipping[] = [
  {
    src: '/work/llm-wall-claude.jpeg',
    alt: 'Claude replying “Hell yes, that’s the fix.”',
    width: 153,
    aspect: '153 / 46',
    crop: { width: '110.46%', left: '-10.46%', height: '130.43%', top: '-30.43%' },
  },
  {
    src: '/work/llm-wall-protected-by-luck.webp',
    alt: 'An LLM declaring “You were protected by luck:”',
    width: 240,
    aspect: '636 / 92',
    crop: { width: '100%', left: '0%', height: '100%', top: '0%' },
  },
  {
    src: '/work/llm-wall-close-to-fatal.webp',
    alt: 'An LLM saying “The review was right about the thing that mattered, and it was close to fatal.”',
    width: 360,
    aspect: '914 / 118',
    crop: { width: '100%', left: '0%', height: '100%', top: '0%' },
  },
  {
    src: '/work/llm-wall-designer-jargon.webp',
    alt: 'An LLM thinking “Since this person’s a designer, I should keep the explanation simple and avoid technical jargon.”',
    width: 520,
    aspect: '1334 / 80',
    crop: { width: '100%', left: '0%', height: '100%', top: '0%' },
  },
]

function QuoteCard({ clipping }: { clipping: Clipping }) {
  return (
    <div
      style={{
        display: 'flex',
        padding: '4px',
        borderRadius: radius.md,
        background: TINT,
        width: clipping.width + 8,
        maxWidth: '100%',
        flex: `1 1 ${clipping.width + 8}px`,
        minWidth: 0,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          padding: space.sm,
          boxSizing: 'border-box',
          borderRadius: '4px',
          border: `1px solid ${BORDER}`,
          background: '#181818',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: clipping.aspect,
            overflow: 'hidden',
          }}
        >
          <img
            src={clipping.src}
            alt={clipping.alt}
            style={{
              position: 'absolute',
              width: clipping.crop.width,
              left: clipping.crop.left,
              height: clipping.crop.height,
              top: clipping.crop.top,
              maxWidth: 'none',
              display: 'block',
            }}
          />
        </div>
      </div>
    </div>
  )
}

/**
 * A résumé bullet. Amazon's are plain lines; the Invisible role's each land on
 * a measured outcome, which takes the orange the case studies mark their
 * results in rather than reading as another peer bullet under the same dot.
 */
type Bullet = string | { text: string; result: string }

/** A quick-hits line, optionally with a short muted note running on after it. */
type Hit = string | { text: string; note: string }

type Entry = {
  role: string
  detail: string
  /** A short list of what the role touched, after the first paragraph. */
  hits?: { heading: string; items: Hit[] }
  paragraphs: string[]
  bullets?: Bullet[]
}

type DesignNote = {
  title: string
  paragraphs: string[]
}

const designNotes: DesignNote[] = [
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

const entries: Entry[] = [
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

/**
 * A panel's title over its rule. The rule is the plain divider border rather
 * than the accent it used to be — an orange hairline under every section
 * heading read as a highlight on the one thing that needs none, and it spent
 * the accent on chrome that repeats on every tab.
 */
export function SectionHeading({ title }: { title: string }) {
  return (
    <h2
      style={{
        margin: 0,
        width: '100%',
        maxWidth: '700px',
        paddingBottom: '8px',
        borderBottom: `1px solid ${BORDER}`,
        fontSize: '20px',
        fontWeight: 600,
        lineHeight: 1.3,
        letterSpacing: 0,
        color: TEXT,
      }}
    >
      {title}
    </h2>
  )
}

// The role title pair matches the Hero's "Product Designer &" subtitle style.
const roleTitle: React.CSSProperties = {
  margin: 0,
  fontSize: '18px',
  fontWeight: 500,
  lineHeight: 1.3,
  letterSpacing: 0,
}

const body: React.CSSProperties = {
  margin: 0,
  fontSize: '16px',
  fontWeight: 400,
  lineHeight: 1.4,
  letterSpacing: 0,
  color: TEXT,
}

/*
 * These three used to stack as one `Experience` section below the Me tab's
 * fold. The vertical-tab home page splits them across its own tabs — How I
 * design, Where I've been, LOLs — so each exports on its own, with the page
 * column supplying the width and padding they carried themselves before.
 */

/**
 * The "How I design" tab — plain article rhythm: a small heading over its
 * paragraphs, then the next section. Same 700px measure and heading style as
 * the Where I've been entries, so the two tabs read as one voice.
 */
export function DesigningNow() {
  const isMobile = useIsMobile()

  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: isMobile ? space['2xl'] : space['3xl'],
        maxWidth: '700px',
        width: '100%',
      }}
    >
      {designNotes.map((note) => (
        <article key={note.title} style={{ display: 'flex', flexDirection: 'column', gap: space.md }}>
          <h2 style={{ ...roleTitle, color: TEXT }}>{note.title}</h2>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: space.lg,
              // The title leads at full strength; the copy under it is what
              // follows from it.
              opacity: 0.65,
            }}
          >
            {note.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)} style={body}>
                {paragraph}
              </p>
            ))}
          </div>
        </article>
      ))}
    </section>
  )
}

/** The small orange square each quick hit leads with, a pixel like the rail's. */
function HitMark() {
  return (
    <span
      aria-hidden
      style={{
        flex: 'none',
        width: '4px',
        height: '4px',
        marginTop: '8px',
        background: ORANGE,
      }}
    />
  )
}

/**
 * A role's quick hits: a tinted panel with a small label, then the items in
 * one column behind an orange pixel each. An item's note runs on after it on
 * the same line, muted.
 */
function Hits({ hits, isMobile }: { hits: NonNullable<Entry['hits']>; isMobile: boolean }) {
  return (
    <div
      // The home texture keeps off the whole panel, not just its lines of text,
      // and the tint is laid over the page colour so nothing shows through it.
      data-texture-avoid="self"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: space.sm,
        padding: isMobile ? '12px 16px' : '16px 20px',
        borderRadius: radius.lg,
        background: `linear-gradient(${TINT}, ${TINT}) ${color.bg.primary}`,
      }}
    >
      <h4 style={{ ...body, fontSize: '13px', color: MUTED }}>{hits.heading}</h4>
      <ul
        style={{
          margin: 0,
          padding: 0,
          listStyle: 'none',
          display: 'flex',
          flexDirection: 'column',
          gap: space.xs,
        }}
      >
        {hits.items.map((hit) => {
          const text = typeof hit === 'string' ? hit : hit.text
          return (
            <li
              key={text}
              style={{
                display: 'flex',
                gap: space.sm,
              }}
            >
              <HitMark />
              <span style={{ ...body, fontSize: '15px' }}>
                {text}
                {typeof hit !== 'string' && <span style={{ color: MUTED }}>: {hit.note}</span>}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** The "Where I've been" tab — the career entries. */
export function PreviousRoles() {
  const isMobile = useIsMobile()

  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: isMobile ? '48px' : '56px',
          width: '100%',
        }}
      >
          {entries.map((entry) => (
            <div
              key={entry.role}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: isMobile ? '16px' : '24px',
                maxWidth: '700px',
                width: '100%',
                paddingBottom: '24px',
                borderBottom: `1px solid ${BORDER}`,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <h3 style={{ ...roleTitle, color: TEXT }}>{entry.role}</h3>
                <p style={{ ...roleTitle, color: MUTED }}>{entry.detail}</p>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  // One rhythm for everything in the entry — paragraph to
                  // paragraph, and the last paragraph to the bullet list that
                  // closes it.
                  gap: isMobile ? '16px' : '24px',
                }}
              >
                {entry.paragraphs.map((paragraph, i) => (
                  <Fragment key={paragraph}>
                    <p style={body}>{paragraph}</p>
                    {/* The quick hits follow the opening paragraph, ahead of the role detail. */}
                    {i === 0 && entry.hits && <Hits hits={entry.hits} isMobile={isMobile} />}
                  </Fragment>
                ))}
                {entry.bullets && (
                  <ul
                    style={{
                      margin: 0,
                      paddingInlineStart: '24px',
                      listStyleType: 'disc',
                    }}
                  >
                    {entry.bullets.map((item, i) => {
                      const text = typeof item === 'string' ? item : item.text
                      return (
                        <li
                          key={text}
                          style={{
                            ...body,
                            // A plain list runs its lines together, which is right
                            // for Amazon's. Bullets that carry an outcome need air
                            // between them so each result groups with its own
                            // bullet — as a margin rather than the list turning
                            // into a flex column, which would blockify the items
                            // and drop their markers. A plain line in a list of
                            // outcomes keeps the same air, so it doesn't butt up
                            // against the result above it.
                            ...(i > 0 && entry.bullets!.some((b) => typeof b !== 'string')
                              ? { marginTop: space.md }
                              : null),
                          }}
                        >
                          {text}
                          {typeof item !== 'string' && (
                            <span
                              style={{
                                display: 'block',
                                marginTop: space.xs,
                                color: ORANGE,
                                fontWeight: 500,
                              }}
                            >
                              {item.result}
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
          ))}
      </div>
    </section>
  )
}

/** The "LOLs" tab — the LLM quote clippings. */
export function LlmQuotes() {
  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: space.xl,
        width: '100%',
      }}
    >
      <p
        style={{
          margin: 0,
          fontSize: '16px',
          fontWeight: 400,
          lineHeight: 1.4,
          letterSpacing: 0,
          color: MUTED,
        }}
      >
        Enjoy my favorite LLM quotes
      </p>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: space.lg,
          width: '100%',
          minWidth: 0,
          alignItems: 'flex-start',
        }}
      >
        {clippings.map((clipping) => (
          <QuoteCard key={clipping.src} clipping={clipping} />
        ))}
      </div>
    </section>
  )
}
