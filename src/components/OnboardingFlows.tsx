import { useIsMobile } from '../hooks/useIsMobile'
import { MERIDIAL_ACCENT } from '../meridialTheme'
import { QUIET_INNER_RADIUS, QUIET_PANEL, QUIET_RADIUS, QUIET_SOFT } from '../quietStyle'
import { TEXT } from '../sheetStyle'

/*
  The onboarding flow before and after, redrawn from the user's FigJam board of the experiment's two
  variants (`next-variants.webp`, its 1.0 and 1.1 rows; Dec 7 2026). A pair of steps is where the flow
  branched. The homepage stops are the solid ones, since being sent back there is what changed.
  The board leaves out the assessment; it sits where the user's funnel has it, between the profile and the ID check.
  The assessment is red (Dec 9 2026, the user's ask): it lost the most people, and the "Zooming in" text right under
  the board is about removing it.
*/
type Step = string | [string, string]

const FLOWS: { title: string; note: string; steps: Step[] }[] = [
  {
    title: 'Before',
    note: 'Two branches, three stops at the homepage',
    steps: ['Account creation', 'Homepage', ['Profile', 'Project details'], 'Assessment', ['Verify ID', 'Verify ID'], ['Verify address', 'Verify address'], 'Homepage', ['Tax', 'Security'], 'Homepage', 'Bank details'],
  },
  {
    title: 'After',
    note: 'One path',
    steps: ['Account creation', 'About you', 'Verify ID', 'Verify address', 'Security', 'Tax', 'Bank details'],
  },
]

const GAP = 6
/** The step that lost the most people. */
const BAD = 'Assessment'
const BAD_RED = '#e5484d'

export default function OnboardingFlows() {
  const isMobile = useIsMobile()
  return (
    <figure
      style={{
        margin: 0,
        background: QUIET_PANEL,
        borderRadius: QUIET_RADIUS,
        padding: isMobile ? 16 : 32,
        display: 'grid',
        // Side by side on a phone, each running down; one over the other on a desktop, running across.
        gridTemplateColumns: isMobile ? 'minmax(0, 1.25fr) minmax(0, 1fr)' : 'minmax(0, 1fr)',
        gap: isMobile ? 16 : 40,
      }}
    >
      {FLOWS.map(({ title, note, steps }) => (
        <div key={title} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ margin: 0, minHeight: isMobile ? 72 : undefined, fontSize: 16, lineHeight: 1.5, color: QUIET_SOFT }}>
            <span style={{ color: TEXT }}>{title}.</span> {note}
          </p>
          <ol
            style={{
              margin: 0,
              padding: 0,
              listStyle: 'none',
              display: 'grid',
              gap: GAP,
              ...(isMobile ? null : { gridAutoFlow: 'column', gridAutoColumns: 'minmax(0, 1fr)' }),
            }}
          >
            {steps.map((step, i) => (
              <li key={i} style={{ display: 'flex', flexDirection: isMobile ? 'row' : 'column', gap: GAP, minWidth: 0 }}>
                {(Array.isArray(step) ? step : [step]).map((name, lane) => (
                  <Block key={lane} name={name} />
                ))}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </figure>
  )
}

function Block({ name }: { name: string }) {
  const isMobile = useIsMobile()
  const home = name === 'Homepage'
  const bad = name === BAD
  return (
    <span
      style={{
        flex: '1 1 0',
        minWidth: 0,
        minHeight: isMobile ? 44 : 60,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 6,
        borderRadius: QUIET_INNER_RADIUS,
        background: bad ? BAD_RED : home ? MERIDIAL_ACCENT : `color-mix(in srgb, ${MERIDIAL_ACCENT} 16%, transparent)`,
        color: bad || home ? '#ffffff' : TEXT,
        fontSize: isMobile ? 13 : 14,
        lineHeight: 1.25,
        textAlign: 'center',
      }}
    >
      {name}
    </span>
  )
}
