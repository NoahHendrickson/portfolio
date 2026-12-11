import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import MeridialLogo from './MeridialLogo'
import PhoneCrop from './PhoneCrop'
import PhoneSwipe from './PhoneSwipe'
import type { PhoneCropRect } from '../phoneCrop'
import OnboardingFlows from './OnboardingFlows'
import { CardRow, CardWindow, InsetSurface, Lead, Note, QuietCard, QuietMedia, QuietPage, QuietSection, TextCards } from './Quiet'
import WorkGate from './WorkGate'
import { radius, space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { QUIET_INNER_RADIUS, QUIET_PANEL, QUIET_RADIUS, QUIET_SOFT, QUIET_TUCK, quietCardText } from '../quietStyle'
import { TEXT } from '../sheetStyle'
import { MERIDIAL_ACCENT, MERIDIAL_PLATE, MERIDIAL_THEME } from '../meridialTheme'
import { isUnlocked } from '../workGate'

/*
  `/work/invisible/onboarding`, in the quiet layout no3y Code runs (`Quiet.tsx`, Dec 7 2026; the curved
  cards before): big two-tone text in place of headings, the shipped screens on Meridial's gradient, and
  the charts, boards and close-ups on the light cards.

  Told as a case study (Dec 7 2026, the user's ask to get the story right): the problem, the research, four
  findings, then what changed for each in the same order, how it was built, the experiment and what's next.
  The words are the user's, from the page before and their Figma draft (`110:4308`). The three design
  decisions were a carousel until then, and the removed assessment, the biggest win, only came up in the results.

  What it shows takes its color from the product it describes (the pale blue, white and magenta read off
  the prototype captures), so those stay hexes here. It borrows the palette, not the product's UI.
*/
const MERIDIAL = {
  canvas: '#ffffff',
  surface: '#f7f7f7',
  border: '#ececec',
  ink: '#141414',
  accent: MERIDIAL_ACCENT,
} as const

const PLATE = MERIDIAL_PLATE

const DIR = '/work/invisible/onboarding'
const media = {
  research: `${DIR}/research.webp`,
  prototypeProfile: `${DIR}/prototype-profile.webp`,
  /** The profile page before the redesign, from the user's screenshot (962 x 972, cut to the app inside its frame). */
  profileBefore: `${DIR}/profile-before.webp`,
  prototypeAddress: `${DIR}/prototype-address.webp`,
} as const

const PROTOTYPE_ASPECT = '1620 / 1089'

/** Who worked on it, and what with: the two cards under the hero's results. */
const FACTS = [
  [
    { head: 'Role.', text: 'Design Lead' },
    { head: 'Team.', text: '1.5 designers, 1 PM, 5 engineers' },
    { head: 'Partners.', text: 'Legal, Compliance, Hiring, Operations' },
  ],
  [
    { head: 'Tools.', text: 'Figma, Cursor, Claude Code, Mixpanel, Microsoft Clarity' },
    {
      head: 'Skills.',
      text: 'A/B testing, user research, user testing, journey mapping, wireframes, data interpretation, competitor analysis, cross-functional facilitation',
    },
  ],
]

export default function InvisibleOnboarding() {
  const isMobile = useIsMobile()
  const [unlocked, setUnlocked] = useState(isUnlocked)

  if (!unlocked) return <WorkGate onUnlock={() => setUnlocked(true)} />

  const big = quietCardText(isMobile)
  const panel: CSSProperties = { background: QUIET_PANEL, borderRadius: QUIET_RADIUS, padding: isMobile ? 20 : 32 }
  return (
    <div style={MERIDIAL_THEME}>
      <QuietPage>
        <div id="overview">
          <header style={{ paddingTop: isMobile ? space.xl : space['3xl'], paddingBottom: isMobile ? space['2xl'] : space['4xl'] }}>
            <h1 className="sr-only">Revitalizing Meridial’s onboarding flow</h1>
            <MeridialLogo />
            <Lead
              max={1080}
              head="Revitalizing Meridial’s onboarding flow."
              text="Meridial is Invisible’s talent marketplace for AI training projects. It’s where users sign up and onboard and actually complete tasks. I led the research and redesign of this platform to improve our onboarding metrics as they were straining business and operational needs."
              style={{ paddingTop: isMobile ? space['2xl'] : space['3xl'], paddingBottom: 0 }}
            />
          </header>
          <QuietMedia>
            <Showcase />
          </QuietMedia>
          <TextCards columns={3}>
            {HEADLINES.map(({ figure, label }) => (
              <div key={label}>
                <Figure>{figure}</Figure>
                <p style={{ ...big, margin: `${space.sm} 0 0`, color: QUIET_SOFT }}>{label}</p>
              </div>
            ))}
          </TextCards>
          <TextCards>
            {FACTS.map((facts) => (
              <div key={facts[0].head} style={{ display: 'flex', flexDirection: 'column', gap: space.md }}>
                {facts.map((fact) => (
                  <Note key={fact.head} {...fact} style={big} />
                ))}
              </div>
            ))}
          </TextCards>
        </div>

        <QuietSection id="problem" title="The problem">
          <Lead
            max={940}
            head="The problem."
            text="A large portion of Invisible’s business relied on Meridial to onboard users and get them ready to work on AI training projects for various clients. As we began scaling up our AI training business, we saw large bottlenecks and user drop-off at various points during the onboarding process that were inhibiting our ability to scale and to staff projects for clients adequately. We needed to create a trustworthy, secure, and quick onboarding process for users to meet the needs of our clients’ AI training projects."
          />
          <Funnel />
        </QuietSection>

        <QuietSection id="competitors" title="Starting with competitors">
          <Lead
            max={940}
            head="Starting with competitors."
            text="We needed to move fast to identify where users were getting stuck. To figure out where the biggest opportunities were, one of our marketing designers and I kicked things off by studying how our competitors handled their own onboarding."
          />
          <InsetSurface
            text={
              // The board's own text (Dec 7 2026): loose under the board, it read as belonging to nothing.
              <div style={{ display: 'flex', flexDirection: 'column', gap: space.xl }}>
                <Note text="I immediately started to collaborate with the marketing team as our marketing site served as one of the main introductions to our product and our company. We documented and dissected competitor flows inside a shared FigJam board that quickly became the foundation for the entire initiative." style={{ ...big, fontSize: 18 }} />
                <Note text="We wanted to understand what made each experience work well or feel painful. We looked at the exact information they asked for upfront, how they ordered and paced the steps, how long it realistically took to finish, and how strict they were with requirements and form validation." style={{ ...big, fontSize: 18 }} />
              </div>
            }
            stage={
              // Whole, or cropped at the sides where the text runs taller than it.
              <div style={{ position: 'relative', borderRadius: QUIET_INNER_RADIUS, overflow: 'hidden' }}>
                <div style={{ paddingTop: `${(1622 / 1742) * 100}%` }} />
                <img
                  src={media.research}
                  alt="Competitor onboarding flows, collected and grouped in FigJam"
                  loading="lazy"
                  decoding="async"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'left top' }}
                />
              </div>
            }
          />
        </QuietSection>

        <QuietSection id="journey" title="Then our own journey">
          <Lead
            max={940}
            head="Then our own journey."
            text="With that baseline in place, it was time to turn the mirror on ourselves and map out what our own process actually looked like, from finding Meridial to setting up an account."
          />
          <FlowMap src={`${DIR}/journey-map.webp`} width={2436} height={718} alt="The onboarding journey as it stood, from discovery to account setup, mapped in FigJam" />
          <CardRow>
            <BoardCard
              text="As we walked through the journey, we annotated friction points, open questions, and early ideas. Then we layered those risks over our drop-off data so we could spend our design energy where it would move the needle most."
              picture={{ src: `${DIR}/journey-risks.webp`, alt: 'Sticky notes of high-risk areas, questions and ideas from the journey map', width: 750, height: 342 }}
            />
            <BoardCard
              text="I also diagrammed the important actions people take and what each one requires. Just because five steps are needed to get verified for work doesn’t mean they should all happen in the same place in the flow."
              picture={{ src: `${DIR}/journey-entry.webp`, alt: 'A diagram of the ways into the product, and what each one asks for', width: 1300, height: 894 }}
            />
          </CardRow>
        </QuietSection>

        <QuietSection id="findings" title="What we found">
          <Lead
            max={940}
            head="What we found."
            text="Four things stood out, and they gave us two fronts to work on: zooming out to clean up the overall flow and sequence, and zooming in to strip away friction on the specific steps where we were losing the most people."
          />
          <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))', gap: QUIET_TUCK }}>
            {FINDINGS.map((finding, i) => (
              <li key={finding.title} style={{ ...panel, display: 'flex', gap: isMobile ? space.md : space.lg }}>
                <span style={{ ...big, minWidth: 12, color: MERIDIAL.accent }}>{i + 1}</span>
                <Note head={`${finding.title}.`} text={finding.body} style={big} />
              </li>
            ))}
          </ol>
        </QuietSection>

        <QuietSection id="flow" title="Zooming out: one path for everyone">
          <Lead
            max={940}
            head="Zooming out: one path for everyone."
            text="People were landing in different places depending on how they came in, then dropped on the homepage with a list of “optional” setup steps. I replaced that with a directive, sequential flow: a standard onboarding wizard that takes everyone through the same steps in the same order."
          />
          <OnboardingFlows />
          {/* Zooming in follows the board in the same section, a short step under it rather than a section
              away, so it reads as a closer look at the red assessment just above (Dec 9 2026, the user's ask). */}
          <div style={{ paddingTop: isMobile ? space.lg : space['4xl'] }}>
          <Lead
            max={940}
            head="Zooming in: removing the step that lost the most people."
            text="The largest impact didn’t require me to make designs. My design manager and I took the initial assessment that we require every user to take during onboarding. We came away realizing that this test was incredibly rigorous and quite time-consuming. So we asked the question: do we need this? The answer we got from the relevant stakeholders and parties was that they were not using the results or information from that assessment. This is a great example of how product design is so much more than just making something look better. We were able to cut across multiple departments and working silos to figure out we had a low-value step that was drastically hurting our numbers."
          />
          </div>
          <Step
            step="profile"
            before
            notes={[
              { head: 'Only what we use.', text: 'I cut profile details back to what our sourcing tools actually read: a resume, skills, and languages. Everything else came out of the flow.' },
              { head: 'Better on a phone.', text: 'Roughly 35% of our users were onboarding on mobile, so I took a close look at our mobile screens and redesigned them.' },
            ]}
          />
          <div style={{ paddingTop: isMobile ? space['2xl'] : space['4xl'] }}>
            <Step
              step="address"
              notes={[
                {
                  head: 'Say why, and what to have ready.',
                  text: 'Verification was the strictest part of the flow, and it showed up with no warning. Now each of those steps starts with a short tip on why we need it and what to have ready, so people can gather everything before they begin.',
                },
              ]}
            />
          </div>
        </QuietSection>

        <QuietSection id="build" title="Building it">
          <Lead
            max={940}
            head="Building it."
            text="Given the short timeline, and the direction the industry was moving, I suggested we use a vibe-coded prototype as the design source of truth. We could iterate quickly, then hand engineers working frontend code to accelerate the build."
          />
          {/* The two shorter ones stacked beside the taxonomy, which runs about as tall as both. */}
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))', gap: QUIET_TUCK }}>
            {CRAFT.map((part, i) => (
              <div key={part.head} style={{ ...panel, ...(i === 2 && !isMobile ? { gridColumn: 2, gridRow: '1 / span 2' } : null) }}>
                <Note {...part} style={big} />
              </div>
            ))}
          </div>
        </QuietSection>

        <QuietSection id="outcomes" title="The experiment">
          <Lead
            max={940}
            head="The experiment."
            text="We placed the new flow behind a feature flag and ran a 50/50 experiment against the existing onboarding experience, tracking results with Mixpanel and Microsoft Clarity. After three weeks, the results supported our original hypotheses about the high-risk areas we targeted."
          />
          <InsetSurface
            flip
            stage={<Experiment />}
            text={
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: space['2xl'] }}>
                {RESULTS.map(({ figure, title, body }) => (
                  <li key={title} style={{ display: 'flex', flexDirection: 'column', gap: space.sm }}>
                    <Figure>{figure}</Figure>
                    <Note head={`${title}.`} text={body} style={{ ...big, fontSize: 18 }} />
                  </li>
                ))}
              </ul>
            }
          />
        </QuietSection>

        <QuietSection id="next" title="What’s next">
          <Lead
            max={940}
            head="What’s next."
            text="I wanted to carry the experiment’s momentum into the next onboarding improvements. I went through both variants step by step and documented why I thought one outperformed the other. The flow still contained legacy requirements we could not address in this release, so I returned to research to identify the next risks that needed design attention."
          />
          <FlowMap src={`${DIR}/next-variants.webp`} width={2610} height={530} alt="Every screen of both variants laid out in FigJam: the new flow, 1.1, over the old one, 1.0" />
        </QuietSection>
      </QuietPage>
    </div>
  )
}

/** A result's number, in the product's magenta. */
function Figure({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  return (
    <span style={{ display: 'block', fontSize: isMobile ? 40 : 48, fontWeight: 400, lineHeight: 1, letterSpacing: '-0.03em', color: MERIDIAL.accent }}>
      {children}
    </span>
  )
}

/** A wide FigJam map, whole. A phone, where that would be a thin strip, shows its left part at a size that reads. */
function FlowMap({ src, width, height, alt }: { src: string; width: number; height: number; alt: string }) {
  const isMobile = useIsMobile()
  return (
    <QuietMedia>
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: isMobile ? '4 / 3' : `${width} / ${height}`, objectFit: 'cover', objectPosition: 'left top' }}
      />
    </QuietMedia>
  )
}

/** A light card with a piece of the board standing in it, running off its foot. */
function BoardCard({ text, picture }: { text: string; picture: { src: string; alt: string; width: number; height: number } }) {
  return (
    <QuietCard text={<Note text={text} />}>
      <CardWindow picture={picture} shown={0.45} />
    </QuietCard>
  )
}

const HEADLINES = [
  { figure: '2×', label: 'overall funnel conversion' },
  { figure: '4×', label: 'from removing the highest-friction step' },
  { figure: '+50%', label: 'profile completion on mobile' },
]

const RESULTS = [
  {
    figure: '2×',
    title: 'Overall funnel conversion',
    body: 'The new design increased the number of users completing the flow by 100%.',
  },
  {
    figure: '4×',
    title: 'Conversion at our highest-friction step',
    body: 'This came from removing the initial assessment.',
  },
  {
    figure: '+50%',
    title: 'Profile completion for mobile users',
    body: 'This came from redesigning our mobile screens.',
  },
]

const CRAFT = [
  {
    head: 'Owning the design system.',
    text: 'We used shadcn for our component library. I created and managed Meridial’s design system and component library in Figma and contributed to the Storybook as well. I worked with marketing on the brand, and carried that design language into the product.',
  },
  {
    head: 'Writing the product copy.',
    text: 'I worked with product marketing on the copy across the flow. Some of the old copy set the wrong expectations, especially around verification, so we went through it screen by screen. We needed to get rid of internal jargon that had crept its way into the product.',
  },
  {
    head: 'Taxonomy.',
    text: 'I worked closely with leadership, engineering and PMs to make sure our taxonomy was as simple and familiar as it could be. This was particularly challenging due to some constraints to remain legal and compliant. We worked with independent contractors during the huge boom of AI training projects. To people, this felt like applying for a job (whether they were working with us or our competitors), but we could not compliantly use those words. So it was a real challenge choosing the correct taxonomy to not confuse or deter people.',
  },
]

/** The four findings. What changed for each follows in this order. */
const FINDINGS = [
  {
    title: 'Our entry points were fragmented',
    body: 'Instead of a single, coherent path, users coming from different campaigns or pages were dropped into completely different experiences.',
  },
  {
    title: 'The assessment lost the most people',
    body: 'The initial assessment had the biggest drop-off in the flow, and teams barely used the results.',
  },
  {
    title: 'We asked for data no one used',
    body: 'The profile asked for far more than our internal teams needed, and almost none of it fed into how we sourced people for projects.',
  },
  {
    title: 'Verification came out of nowhere',
    body: "Verification was very tedious and a little ominous. We weren’t setting users up for success before the process started by letting them know the documents they might need and general tips for success. We also didn’t explain why this step was important: it protects their privacy and security, and our clients’.",
  },
]

/** The page's entrance: the windows rise into place. */
const SHOWCASE_KEYFRAMES = `
@keyframes onb-rise {
  from { opacity: 0; transform: translateY(40px); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .onb-enter { animation: none !important; }
}
`

const enter = (delay: number): CSSProperties => ({ animation: `onb-rise 900ms cubic-bezier(0.2, 0.8, 0.2, 1) ${delay}ms both` })

/**
 * The shipped flow on its plate: the profile step in front, address
 * verification behind it. On a phone the front window stands alone.
 *
 * Positions are shares of a 1160 × 660 stage, so the composition scales with
 * the stage; both windows run off its edges — the front one past the foot,
 * the back one past the right — and are clipped there, so no window ever shows
 * its lower corners floating short of the edge.
 */
/**
 * On a phone the prototype screens show their form (the right of the window, where both steps keep
 * it) filling the width, top to the Next button.
 */
const PROTOTYPE_PHONE_CROP: PhoneCropRect = { x: 0.4, y: 0, w: 0.58, h: 0.96 }
const PROTOTYPE_RATIO = 1620 / 1089

function Showcase() {
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <div>
        <style>{SHOWCASE_KEYFRAMES}</style>
        {/* The profile step's form edge to edge, rather than the whole window small on the plate. */}
        <div className="onb-enter" style={{ position: 'relative', ...enter(0) }}>
          {/* The whole step two screens wide (`PhoneSwipe`), the Meridial panel then the form, its window sliding over the plate, which holds still. */}
          <PhoneSwipe
            plate={PLATE}
            pad={8}
            label="The profile step, two screens wide: swipe for the form"
            fallback={
                <PhoneCrop crop={PROTOTYPE_PHONE_CROP} aspect={PROTOTYPE_RATIO}>
                  <img src={media.prototypeProfile} alt={SHOWCASE_ALT.profile} style={{ display: 'block', width: '100%', aspectRatio: PROTOTYPE_ASPECT }} />
                </PhoneCrop>
            }
          >
            <BrowserWindow src={media.prototypeProfile} alt={SHOWCASE_ALT.profile} />
          </PhoneSwipe>
        </div>
      </div>
    )
  }

  const at = (left: number, top: number, width?: number): CSSProperties => ({
    position: 'absolute',
    left: `${(left / 1160) * 100}%`,
    top: `${(top / 660) * 100}%`,
    width: width ? `${(width / 1160) * 100}%` : undefined,
  })

  return (
    <div>
      <style>{SHOWCASE_KEYFRAMES}</style>
      <div
        style={{
          position: 'relative',
          aspectRatio: '1160 / 660',
          overflow: 'hidden',
          background: PLATE,
        }}
      >
        <div className="onb-enter" style={{ ...at(540, 52, 700), ...enter(120) }}>
          <BrowserWindow src={media.prototypeAddress} alt={SHOWCASE_ALT.address} />
        </div>
        <div className="onb-enter" style={{ ...at(40, 120, 880), ...enter(0) }}>
          <BrowserWindow src={media.prototypeProfile} alt={SHOWCASE_ALT.profile} />
        </div>
      </div>
    </div>
  )
}

const SHOWCASE_ALT = {
  profile: 'The redesigned Meridial onboarding: the profile details step, with resume upload, skills and languages',
  address: 'The redesigned Meridial onboarding: the address verification step, with tips for the documents to have ready',
  profileBefore: 'The Meridial profile before the redesign: a long page of optional sections, with a seven-item checklist to become an expert',
} as const

const BEFORE_ASPECT = '962 / 972'

/**
 * The screenshot windows' lift: a tight contact shadow, a soft ambient one that
 * shows on every edge, and a deeper drop below, all tinted toward the plate's
 * blue rather than grey so they read as light on the plate, not dirt on it.
 * The hairline ring keeps a white window's edge off the pale plate.
 */
const WINDOW_SHADOW = [
  '0 1px 3px rgba(20, 40, 60, 0.08)',
  '0 8px 24px -4px rgba(30, 70, 100, 0.14)',
  '0 28px 56px -16px rgba(30, 70, 100, 0.22)',
  '0 0 0 1px rgba(20, 20, 20, 0.06)',
].join(', ')

/** A screenshot in a plain window frame — three dots and nothing product-specific. */
function BrowserWindow({ src, alt, aspect = PROTOTYPE_ASPECT }: { src: string; alt: string; aspect?: string }) {
  return (
    <div
      style={{
        overflow: 'hidden',
        borderRadius: radius.lg,
        background: MERIDIAL.canvas,
        boxShadow: WINDOW_SHADOW,
      }}
    >
      <div
        style={{
          height: '24px',
          display: 'flex',
          alignItems: 'center',
          padding: '0 10px',
          background: MERIDIAL.surface,
          borderBottom: `1px solid ${MERIDIAL.border}`,
        }}
      >
        <div aria-hidden style={{ display: 'flex', gap: '6px' }}>
          {[0, 1, 2].map((dot) => (
            <span key={dot} style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#dcdcdc' }} />
          ))}
        </div>
      </div>
      <img
        src={src}
        alt={alt}
        style={{ display: 'block', width: '100%', aspectRatio: aspect }}
      />
    </div>
  )
}

/**
 * A redesigned step: its whole window on the gradient, with its text on light cards under it (Dec 7 2026, the user's
 * ask for a simpler layout that shows more of the screens; two inset surfaces with cropped windows before).
 */
function Step({ step, notes, before = false }: { step: 'profile' | 'address'; notes: { head: string; text: string }[]; before?: boolean }) {
  const isMobile = useIsMobile()
  const [showBefore, setShowBefore] = useState(before)
  // The switch turns to After on its own 4s after the plate is on screen (Dec 9 2026, the user's ask), shown as the
  // Before pill filling up; it waits while the plate is off screen, and a press on either side stops it.
  const [auto, setAuto] = useState(before)
  const [inView, setInView] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = stageRef.current
    if (!auto || !el) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [auto])
  const pick = (b: boolean) => {
    setAuto(false)
    setShowBefore(b)
  }
  const shot = <BrowserWindow src={step === 'profile' ? media.prototypeProfile : media.prototypeAddress} alt={SHOWCASE_ALT[step]} />
  const old = <BrowserWindow src={media.profileBefore} alt={SHOWCASE_ALT.profileBefore} aspect={BEFORE_ASPECT} />
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? space.lg : QUIET_TUCK }}>
      {before && <BeforeAfter before={showBefore} onChange={pick} timer={auto && showBefore ? (inView ? 'running' : 'paused') : null} onTimer={() => pick(false)} />}
      <div ref={stageRef}>
      <QuietMedia>
        {before ? (
          <BeforeAfterStage before={showBefore} oldShot={old} newShot={shot} />
        ) : isMobile ? (
          // Two screens wide like the hero, so the type reads: the blue panel, then the form.
          <PhoneSwipe plate={PLATE} pad={8} label={`The ${step} step, two screens wide: swipe for the form`} fallback={shot}>
            {shot}
          </PhoneSwipe>
        ) : (
          <div style={{ padding: '56px 11%', background: PLATE }}>{shot}</div>
        )}
      </QuietMedia>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : `repeat(${notes.length}, minmax(0, 1fr))`, gap: QUIET_TUCK }}>
        {notes.map((note) => (
          <div key={note.head} style={{ background: QUIET_PANEL, borderRadius: QUIET_RADIUS, padding: isMobile ? 20 : 32 }}>
            <Note {...note} style={{ ...quietCardText(isMobile), maxWidth: 860 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

/** The Before / After switch over a step that has an old version (the profile). */
function BeforeAfter({
  before,
  onChange,
  timer,
  onTimer,
}: {
  before: boolean
  onChange: (before: boolean) => void
  /** The auto-switch's fill in the Before pill: running, paused off screen, or none. */
  timer: 'running' | 'paused' | null
  onTimer: () => void
}) {
  return (
    <div role="group" aria-label="Show the profile before or after the redesign" style={{ display: 'flex', gap: 4, alignSelf: 'flex-start', padding: 4, borderRadius: 999, background: QUIET_PANEL }}>
      {[true, false].map((b) => (
        <button
          key={String(b)}
          type="button"
          aria-pressed={before === b}
          onClick={() => onChange(b)}
          className="hit-40"
          style={{
            position: 'relative',
            border: 0,
            cursor: 'pointer',
            height: 32,
            padding: '0 16px',
            borderRadius: 999,
            font: 'inherit',
            fontSize: 15,
            background: before === b ? 'var(--color-bg-inverse)' : 'transparent',
            color: before === b ? 'var(--color-text-inverse)' : QUIET_SOFT,
            transition: 'background-color 200ms ease, color 200ms ease',
          }}
        >
          {b && timer && (
            <span
              aria-hidden
              className="before-after-timer"
              onAnimationEnd={onTimer}
              style={{ animationPlayState: timer }}
            />
          )}
          <span style={{ position: 'relative' }}>{b ? 'Before' : 'After'}</span>
        </button>
      ))}
    </div>
  )
}

/**
 * The profile before and after on one plate, cross-fading (Dec 9 2026, the user's ask). Both windows stand at the
 * same height, centred, so the switch doesn't move the page: the old page is about square, the new step wide.
 */
function BeforeAfterStage({ before, oldShot, newShot }: { before: boolean; oldShot: ReactNode; newShot: ReactNode }) {
  const isMobile = useIsMobile()
  const layer = (shown: boolean): CSSProperties => ({
    gridArea: '1 / 1',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    opacity: shown ? 1 : 0,
    transition: 'opacity 320ms ease',
    pointerEvents: shown ? 'auto' : 'none',
  })
  // The new window's height at 78% of the plate's width sets both; the old one takes that height at its own ratio.
  const newWidth = isMobile ? 'calc(100% - 16px)' : '78%'
  return (
    <div style={{ display: 'grid', padding: isMobile ? '8px 0' : '56px 0', background: PLATE }}>
      <div style={layer(!before)} aria-hidden={before}>
        <div style={{ width: newWidth }}>{newShot}</div>
      </div>
      <div style={layer(before)} aria-hidden={!before}>
        {/* The same picture height as the new window (1089 / 1620 of its width), at the old page's 962 / 972. */}
        <div style={{ width: `calc((${newWidth}) * ${(1089 / 1620) * (962 / 972)})` }}>{oldShot}</div>
      </div>
    </div>
  )
}

/** A chart's name and what it counts. */
function ChartHead({ title, unit, color, soft }: { title: string; unit: string; color: string; soft: string }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: space.lg, fontSize: 16, lineHeight: 1.5 }}>
      <figcaption style={{ color }}>{title}</figcaption>
      <span style={{ color: soft }}>{unit}</span>
    </div>
  )
}

/**
 * The original funnel. The steps and their order are the user's, from memory (Dec 7 2026). The shares are made up
 * to show the shape of the drop, steepest at the assessment, which is why the chart says illustrative and has no numbers.
 */
const FUNNEL = [
  { step: 'Email', share: 100 },
  { step: 'Terms of service', share: 86 },
  { step: 'Phone verification', share: 72 },
  { step: 'Profile', share: 54 },
  { step: 'Assessment', share: 18 },
  { step: 'ID and address verification', share: 11 },
  { step: 'Bank and payment details', share: 8 },
  { step: 'Ready for work', share: 4 },
]

/** Each bar is the people still in the flow after that step, straight on a light card. Eight don't fit across a phone, so there they run down it. */
function Funnel() {
  const isMobile = useIsMobile()
  const track: CSSProperties = { display: 'flex', alignItems: 'flex-end', borderRadius: isMobile ? 8 : QUIET_INNER_RADIUS, background: `color-mix(in srgb, ${MERIDIAL.accent} 14%, transparent)`, overflow: 'hidden' }
  const bar: CSSProperties = { borderRadius: 'inherit', background: MERIDIAL.accent }
  return (
    <figure style={{ margin: 0, background: QUIET_PANEL, borderRadius: QUIET_RADIUS, padding: isMobile ? 20 : 32 }}>
      <ChartHead title="Original onboarding funnel" unit="Users remaining, illustrative" color={TEXT} soft={QUIET_SOFT} />
      <ol
        style={{
          margin: `${isMobile ? 20 : 32}px 0 0`,
          padding: 0,
          listStyle: 'none',
          display: 'grid',
          gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : `repeat(${FUNNEL.length}, minmax(0, 1fr))`,
          gap: isMobile ? space.lg : QUIET_TUCK,
        }}
      >
        {FUNNEL.map(({ step, share }) => (
          <li key={step} style={{ display: 'flex', flexDirection: isMobile ? 'column-reverse' : 'column', gap: isMobile ? 6 : space.md }}>
            <div aria-hidden style={{ ...track, height: isMobile ? 24 : 320 }}>
              <div style={{ ...bar, width: isMobile ? `${share}%` : '100%', height: isMobile ? '100%' : `${share}%` }} />
            </div>
            <span style={{ fontSize: 16, lineHeight: 1.35, color: QUIET_SOFT }}>{step}</span>
          </li>
        ))}
      </ol>
    </figure>
  )
}

/** The 50/50 experiment: the old flow against the new, at the old frame's 132 / 288 bar heights, rising off the gradient's foot. */
function Experiment() {
  const isMobile = useIsMobile()
  const pad = isMobile ? 20 : 32
  const bars = [
    { label: 'Existing flow', value: 132, fill: 'rgb(255 255 255 / 0.72)', ink: MERIDIAL.ink },
    { label: 'New flow', value: 288, fill: MERIDIAL.accent, ink: '#ffffff', figure: '2×' },
  ]
  return (
    <figure
      style={{
        margin: 0,
        boxSizing: 'border-box',
        [isMobile ? 'height' : 'minHeight']: isMobile ? 380 : 660,
        display: 'flex',
        flexDirection: 'column',
        gap: pad,
        padding: `${pad}px ${pad}px 0`,
        borderRadius: QUIET_INNER_RADIUS,
        background: PLATE,
        overflow: 'hidden',
      }}
    >
      <ChartHead title="Funnel conversion, after three weeks" unit="50/50 experiment" color={MERIDIAL.ink} soft="rgb(20 20 20 / 0.62)" />
      <div
        role="img"
        aria-label="New onboarding conversion substantially outperforming the old flow"
        style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: QUIET_TUCK, alignItems: 'end' }}
      >
        {bars.map(({ label, value, fill, ink, figure }) => (
          <div
            key={label}
            style={{
              boxSizing: 'border-box',
              height: `${(value / 288) * 100}%`,
              display: 'flex',
              flexDirection: 'column',
              padding: isMobile ? 16 : 24,
              borderRadius: `${QUIET_INNER_RADIUS}px ${QUIET_INNER_RADIUS}px 0 0`,
              background: fill,
              color: ink,
              fontSize: 16,
              lineHeight: 1.5,
            }}
          >
            {figure && <span style={{ fontSize: isMobile ? 48 : 72, lineHeight: 1, letterSpacing: '-0.03em', marginBottom: space.sm }}>{figure}</span>}
            {label}
          </div>
        ))}
      </div>
    </figure>
  )
}
