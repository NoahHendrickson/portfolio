import { useState, type CSSProperties } from 'react'
import MeridialLogo from './MeridialLogo'
import PhoneCrop from './PhoneCrop'
import PhoneSwipe from './PhoneSwipe'
import { ratioOf, type PhoneCropRect } from '../phoneCrop'
import { InsetSurface, Lead, Note, QuietIntro, QuietMedia, QuietPage, QuietSection, TextCards } from './Quiet'
import WorkGate from './WorkGate'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { QUIET_INNER_RADIUS, QUIET_SOFT, quietCardText } from '../quietStyle'
import { TEXT } from '../sheetStyle'
import { MERIDIAL_PLATE, MERIDIAL_THEME } from '../meridialTheme'
import { isUnlocked } from '../workGate'

/*
  `/work/invisible/apply`, in the quiet layout the onboarding study runs (`Quiet.tsx`, Dec 7 2026; the
  curved cards before): the hero, the problem beside the map of how people applied, the three groups
  and their jobs on light cards, then the screens in the order people meet them.

  The product's color stays inside the media: the windows stand on the
  Meridial plate, as on the onboarding study, while the page is the site's.
*/

/*
  The four product shots come out of the frame whole, each the browser chrome
  plus the Meridial window (`379:24380`, `379:24381`, `379:25622`, `379:26863`).
  The invitations shot is node `338:7979` as drawn (948 × 839, shipped at 2×).
*/
const media = {
  invitations: '/work/invisible/apply/invitations.webp',
  home: '/work/invisible/apply/home.webp',
  explore: '/work/invisible/apply/explore.webp',
  detail: '/work/invisible/apply/detail.webp',
  apply: '/work/invisible/apply/apply.webp',
} as const

const MEDIA_ASPECT = {
  invitations: '1896 / 1678',
  home: '2456 / 1707',
  explore: '2456 / 1707',
  detail: '2454 / 1708',
  apply: '2456 / 1707',
} as const

/*
  The plate is the onboarding study's (`MERIDIAL_PLATE`), with the same lift on
  the windows. It is the
  same product, so it takes the same color.
*/
const PLATE = MERIDIAL_PLATE
const WINDOW_SHADOW = [
  '0 1px 3px rgba(20, 40, 60, 0.08)',
  '0 8px 24px -4px rgba(30, 70, 100, 0.14)',
  '0 28px 56px -16px rgba(30, 70, 100, 0.22)',
].join(', ')
/** The stage the hero's windows are placed on, as on the onboarding study. */
const STAGE = { width: 1160, height: 660 } as const
/**
 * The browser shots bake their window edge in: a 2px grey stroke round a 16px
 * corner, with the dark shell outside it (at the 2456 export). On the light
 * plate the baked corner shows as a dark wedge, so each shot is cropped
 * `SHOT_INSET` px in and rounded at `SHOT_RADIUS` — concentric with the baked
 * curve and clear of its stroke — and `SHOT_STROKE`, the baked stroke's own
 * grey, is drawn back on at 1px (the 2px export stroke at the shot's size on
 * the page). Inset and radius are export px, written as shares so they scale.
 */
const SHOT_INSET = 4
const SHOT_RADIUS = 12
const SHOT_STROKE = '#8b8b8a'

const EXPLORE_ALT = 'Meridial Explore in a browser: a grid of project cards with Best match, Language and Expertise filters'
const DETAIL_ALT = 'Explore split view in a browser: project list on the left, application progress and job details on the right'
const CONFIRM_ALT = 'Thank you for applying modal in a browser: next steps for ID, address and a security video, plus apply to more projects'

/** The three groups the feature affected, on the light cards. */
const USERS = [
  'Experts: People completing AI training tasks, including generalists and specialists in fields such as medicine, finance, and software development.',
  'Delivery managers: People who oversee projects on clients’ behalf and ensure that teams deliver high-quality work on time.',
  'Hiring: The team that supports delivery managers by sourcing talent for projects.',
]

const JOBS = [
  'Experts can explore and apply to AI training projects on Meridial.',
  'Delivery managers can independently source talent by creating and posting projects on Meridial.',
  'The hiring team can focus on external talent and spend less time manually reviewing and deduplicating applicants.',
]

const EXPLORE_COPY = [
  'The Explore page lets users search, filter, and sort projects, then apply to them. By default, projects are sorted by “Best match” based on the user’s profile and each project’s requirements.',
  'I kept the page clean and the controls minimal. I chose the “Language” and “Expertise” filters based on data from the job board on our marketing site, where most users relied on them to search for projects.',
]

const CONFIRM_COPY = 'After a user submits their application, they’ll get a confirmation modal and a quick explainer of what to do next.'

export default function InvisibleApply() {
  const isMobile = useIsMobile()
  const [unlocked, setUnlocked] = useState(isUnlocked)

  if (!unlocked) return <WorkGate onUnlock={() => setUnlocked(true)} />

  const big = quietCardText(isMobile)
  return (
    <div style={MERIDIAL_THEME}>
      <QuietPage>
        <QuietIntro
          title="Users can apply to projects on Meridial"
          logo={<MeridialLogo />}
          max={1080}
          head="Users can apply to projects on Meridial."
          text="Experts on Meridial had no way to find more work on the platform, so staffing every AI training project ran through Greenhouse and external job boards. I designed how experts explore and apply to projects inside Meridial."
        />
        <QuietMedia>
          <Showcase />
        </QuietMedia>

        <QuietSection id="problem" title="The problem">
          <Lead
            max={940}
            text="At Invisible, we used Greenhouse and external job boards to recruit people for AI training projects. This became a prominent bottleneck for our hiring team and a bad experience for our existing users because they could not find new or more work on the platform."
          />
          <InsetSurface
            text={
              <div style={{ display: 'flex', flexDirection: 'column', gap: space.xl }}>
                <Note text="The hiring team had to do a lot of manual work to ensure there weren’t duplicate users applying through Greenhouse who already had accounts." style={big} />
                <Note text="We needed a simple and efficient way for our current users to find and apply to new projects so that we could meet the demand of our clients." style={big} />
              </div>
            }
            stage={
              // Off its foot, which is empty board.
              <div style={{ position: 'relative', borderRadius: QUIET_INNER_RADIUS, overflow: 'hidden' }}>
                <div style={{ paddingTop: '84%' }} />
                <img
                  src={media.invitations}
                  alt="A FigJam map of how people found and applied to projects: LinkedIn posts and Meridial.ai, each leading out to a Greenhouse job board"
                  loading="lazy"
                  decoding="async"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'left top' }}
                />
              </div>
            }
          />
        </QuietSection>

        <QuietSection id="users" title="Users and the jobs to be done">
          <Lead text="This feature significantly affected three user groups." />
          <div>
            <TextCards columns={3}>
              {USERS.map((text) => (
                <Note key={text} text={text} style={big} />
              ))}
            </TextCards>
            <TextCards columns={1}>
              <div>
                <h3 style={{ margin: 0, fontSize: isMobile ? 21 : 27, lineHeight: 1.3, fontWeight: 400, letterSpacing: '-0.018em', color: TEXT }}>The jobs to be done</h3>
                <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'repeat(3, minmax(0, 1fr))', gap: isMobile ? space.lg : space['2xl'], paddingTop: isMobile ? space.md : space.lg }}>
                  {JOBS.map((job) => (
                    <li key={job} style={{ ...big, color: QUIET_SOFT }}>
                      {job}
                    </li>
                  ))}
                </ol>
              </div>
            </TextCards>
          </div>
        </QuietSection>

        <QuietSection id="focus" title="My focus">
          <Lead
            max={940}
            text="My primary focus for the UX and UI was the expert persona. This was a brand-new pattern and object on the platform, so I needed to be involved in the foundation and the conceptual model: what it means to apply to a project, and what a project is. I worked closely with engineering and product to define these new objects and put forth a simple, clear mental model so experts could find and apply to new projects easily."
          />
          <div>
            <MediaPanel
              phoneCrop={{ x: 0.08, y: 0.08, w: 0.86, h: 0.6 }}
              src={media.home}
              alt="Meridial home in a browser: Apply to projects and Refer and earn over a Projects for you row"
              aspect={MEDIA_ASPECT.home}
            />
            <TextCards columns={1}>
              <Note
                text="On the homepage, we wanted to guide new users toward two actions: applying to projects and referring people to them, so even if a user did not find a project they thought they were a good fit for, they could still get value out of the platform."
                style={big}
              />
            </TextCards>
          </div>
        </QuietSection>

        <QuietSection id="explore" title="Explore">
          {isMobile ? (
            <>
              <Lead text={EXPLORE_COPY[0]} />
              <div>
                <MediaPanel phoneCrop={EXPLORE_PHONE_CROP} src={media.explore} alt={EXPLORE_ALT} aspect={MEDIA_ASPECT.explore} />
                <TextCards>
                  <Note text={EXPLORE_COPY[1]} style={big} />
                </TextCards>
              </div>
            </>
          ) : (
            <InsetSurface
              text={
                <div style={{ display: 'flex', flexDirection: 'column', gap: space.xl }}>
                  {EXPLORE_COPY.map((text) => (
                    <Note key={text} text={text} style={big} />
                  ))}
                </div>
              }
              stage={
                // Drawn larger than the stage and running off its right and foot, so the filters and cards read.
                <div style={{ position: 'relative', minHeight: 600, borderRadius: QUIET_INNER_RADIUS, overflow: 'hidden', background: PLATE }}>
                  <div style={{ position: 'absolute', left: 40, top: 40, width: '150%' }}>
                    <ShowcaseWindow src={media.explore} alt={EXPLORE_ALT} aspect={MEDIA_ASPECT.explore} lazy />
                  </div>
                </div>
              }
            />
          )}
        </QuietSection>

        <QuietSection id="split-view" title="The split view">
          <Lead max={940} text="Selecting a project turns the Explore page into a split view, with the project list on the left and project details on the right." />
          <div>
            <MediaPanel phoneCrop={{ x: 0.468, y: 0.1, w: 0.527, h: 0.62 }} src={media.detail} alt={DETAIL_ALT} aspect={MEDIA_ASPECT.detail} />
            <TextCards>
              <Note
                text="I ordered the panel by what we wanted users to do and what they’d want to know: the actions they can take on the project first, then their application progress, then the project description."
                style={big}
              />
              <Note
                text="Progress sits above the description because the assessments and some application steps are shared between projects. A user can be close to finishing an application for a project they’ve never opened, so I wanted them to see that first."
                style={big}
              />
            </TextCards>
          </div>
        </QuietSection>

        <QuietSection id="confirmation" title="After applying">
          <Lead text={CONFIRM_COPY} />
          <MediaPanel phoneCrop={{ x: 0.2, y: 0.18, w: 0.6, h: 0.66 }} src={media.apply} alt={CONFIRM_ALT} aspect={MEDIA_ASPECT.apply} />
        </QuietSection>
      </QuietPage>
    </div>
  )
}

/**
 * The hero: Explore in front and the split view behind it, on the Meridial
 * plate. As on the onboarding study, positions are
 * shares of a 1160 × 660 stage and both windows run off it — the front one past
 * the foot, the back one past the right — so no window shows its lower corners
 * floating short of the edge. Mobile keeps the front window alone.
 */
function Showcase() {
  const isMobile = useIsMobile()

  const front = (
    <ShowcaseWindow
      src={media.explore}
      alt={EXPLORE_ALT}
      aspect={MEDIA_ASPECT.explore}
    />
  )

  if (isMobile) {
    // The window two screens wide to swipe across (`PhoneSwipe`), sliding over the plate, which holds still.
    return (
      <PhoneSwipe
        plate={PLATE}
        pad={PHONE_SWIPE_PAD}
        label="Explore, two screens wide: swipe for the other side"
        fallback={<PhoneWindow src={media.explore} alt={EXPLORE_ALT} aspect={MEDIA_ASPECT.explore} crop={EXPLORE_PHONE_CROP} lazy={false} />}
      >
        <ShowcaseWindow src={media.explore} alt={EXPLORE_ALT} aspect={MEDIA_ASPECT.explore} />
      </PhoneSwipe>
    )
  }

  const at = (left: number, top: number, width: number): CSSProperties => ({
    position: 'absolute',
    left: `${(left / STAGE.width) * 100}%`,
    top: `${(top / STAGE.height) * 100}%`,
    width: `${(width / STAGE.width) * 100}%`,
  })

  return (
    <div
      style={{
        position: 'relative',
        aspectRatio: `${STAGE.width} / ${STAGE.height}`,
        overflow: 'hidden',
        background: PLATE,
      }}
    >
      <div style={at(540, 52, 700)}>
        <ShowcaseWindow
          src={media.detail}
          alt={DETAIL_ALT}
          aspect={MEDIA_ASPECT.detail}
        />
      </div>
      <div style={at(40, 120, 880)}>{front}</div>
    </div>
  )
}

function ShowcaseWindow({
  src,
  alt,
  aspect,
  lazy,
}: {
  src: string
  alt: string
  aspect: string
  /** A row's shot, below the fold: fetched as it nears the viewport. */
  lazy?: boolean
}) {
  const [w, h] = aspect.split('/').map(Number)
  const cropW = w - 2 * SHOT_INSET
  const cropH = h - 2 * SHOT_INSET
  const share = (px: number, of: number) => `${(px / of) * 100}%`

  // The wrapper is the cropped window, so its corner and shadow land inside the baked edge.
  return (
    <div
      style={{
        position: 'relative',
        aspectRatio: `${cropW} / ${cropH}`,
        overflow: 'hidden',
        borderRadius: `${share(SHOT_RADIUS, cropW)} / ${share(SHOT_RADIUS, cropH)}`,
        boxShadow: WINDOW_SHADOW,
      }}
    >
      <img
        src={src}
        alt={alt}
        loading={lazy ? 'lazy' : 'eager'}
        fetchPriority={lazy ? 'auto' : 'high'}
        decoding="async"
        style={{
          position: 'absolute',
          left: `-${share(SHOT_INSET, cropW)}`,
          top: `-${share(SHOT_INSET, cropH)}`,
          width: share(w, cropW),
          height: share(h, cropH),
          maxWidth: 'none',
          display: 'block',
        }}
      />
      {/* The stroke rides over the shot, on the same corner. */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: `inset 0 0 0 1px ${SHOT_STROKE}`,
          pointerEvents: 'none',
        }}
      />
    </div>
  )
}

/** A browser shot on the Meridial plate, whole on a stage its own shape; on a phone, `phoneCrop` of it edge to edge. */
function MediaPanel({ src, alt, aspect, phoneCrop }: { src: string; alt: string; aspect: string; phoneCrop: PhoneCropRect }) {
  const isMobile = useIsMobile()
  return (
    <QuietMedia>
      {isMobile ? (
        <PhoneWindow src={src} alt={alt} aspect={aspect} crop={phoneCrop} />
      ) : (
        <div style={{ display: 'grid', alignItems: 'center', aspectRatio: '3 / 2', background: PLATE }}>
          <div style={{ width: '84%', margin: '0 auto' }}>
            <ShowcaseWindow src={src} alt={alt} aspect={aspect} lazy />
          </div>
        </div>
      )}
    </QuietMedia>
  )
}

/**
 * On a phone a window drops the plate and shows `crop` of its capture edge to edge
 * (`PhoneCrop`; each set off its own screen so what the copy talks about stays in).
 */
function PhoneWindow({ src, alt, aspect, crop, lazy = true }: { src: string; alt: string; aspect: string; crop: PhoneCropRect; lazy?: boolean }) {
  return (
      <PhoneCrop crop={crop} aspect={ratioOf(aspect)}>
        <img
          src={src}
          alt={alt}
          loading={lazy ? 'lazy' : 'eager'}
          fetchPriority={lazy ? 'auto' : 'high'}
          decoding="async"
          style={{ display: 'block', width: '100%', height: 'auto' }}
        />
      </PhoneCrop>
  )
}

/** The plate round the window in the hero's swipe: about the band the other heroes keep. */
const PHONE_SWIPE_PAD = 8

/** Explore on a phone, in the hero and its own card: the title, search, sort and two columns of projects. */
const EXPLORE_PHONE_CROP: PhoneCropRect = { x: 0.075, y: 0.1, w: 0.6, h: 0.62 }
