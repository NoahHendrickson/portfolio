import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Pause, Play } from '@phosphor-icons/react'
import { CardRow, Lead, Note, QuietIntro, QuietMedia, QuietPage, QuietSection, TextCards } from './Quiet'
import { space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { TEXT } from '../sheetStyle'
import { QUIET_PANEL, QUIET_RADIUS, QUIET_SOFT, QUIET_TUCK, quietCardText } from '../quietStyle'

/*
  `/work/reverie` (Dec 16 2026): the case study for Reverie, the user's Windows game recorder
  (called Glean until 0.5.0; code at ~/Developer/reverie). Written from the user's own findings
  and approved by them (the sprint library's `context/reverie-case-study.md`). Hand-built on the
  quiet layout with no `projects` entry: each section opens on a two-tone line, then short
  paragraphs, then its figure.

  Visual language (Dec 17 2026, the user's ask): the figures follow the unreleased "version E"
  download page in the Reverie sprint. UI stands on stills of its liquid-chrome shader (Glacier:
  blue, cyan and violet bands on the brand blue), markers are its pixel diamonds (four 8px
  squares in `#3e75f5`), and drawn figures use square pixel cells in the same blue.

  Media (`public/work/reverie/`): `logo` is the owner's stacked lockup from the version E Figma file
  (the mark over the name, its wordmark outlined from Cinnabar Interface Mono SemiBold); `hero-chrome` is the Alt+O demo's panel (the repo's `site/`,
  `#overlay`, captured at 2x) on a chrome still; `chime-chrome` is that demo's chime volume row,
  `bitrate-chrome` a Windows reference capture of the app's Settings cut to the Video rows so no
  device names show; `plate-a` / `plate-b` are bare chrome stills behind the placeholders. The
  stills come off the prototype's `chrome.js` at fixed times. The download page shot is the
  shipped site. The chimes are the shipped marimba and two softer-chime candidates. The
  save-state cards, the bloom chime, the rejected stepper and the draft comparison weren't
  found, so they're labelled placeholders.
*/

/** Reverie's blue, off its logo and download page; white ink reads on it (5.9:1). */
const THEME = {
  '--color-orange': '#195ec5',
  '--color-orange-hover': '#164fa8',
  '--color-on-accent': '#ffffff',
} as CSSProperties

/** The version E page's pixel blue: its diamonds, cells and accents. */
const BLUE = '#3e75f5'
const DIR = '/work/reverie'
const DOWNLOAD = 'https://github.com/NoahHendrickson/reverie/releases/latest/download/reverie.exe'
const REPO = 'https://github.com/NoahHendrickson/reverie'
const SIZES = '(max-width: 900px) 100vw, min(72vw, 1400px)'
const PROSE_MAX = 760
/** The hero's panel and a band of chrome round it, as shares of the 3:2 composite. */
const HERO_CROP = { x: 0.17, y: 0.065, w: 0.66, h: 0.87, aspect: `${0.66 * 3} / ${0.87 * 2}` }
const HERO_PHONE: CSSProperties = {
  position: 'absolute',
  maxWidth: 'none',
  width: `${100 / HERO_CROP.w}%`,
  height: 'auto',
  left: `${(-HERO_CROP.x / HERO_CROP.w) * 100}%`,
  top: `${(-HERO_CROP.y / HERO_CROP.h) * 100}%`,
}

export default function Reverie() {
  const isMobile = useIsMobile()
  const big = quietCardText(isMobile)
  return (
    <div style={THEME}>
      <QuietPage>
        <QuietIntro
          title="Reverie"
          logo={<img src={`${DIR}/logo.svg`} alt="" width={219} height={177} style={{ display: 'block', width: isMobile ? 104 : 128, height: 'auto' }} />}
          head="Reverie is how I record my games on Windows."
          text="It sits in the tray and keeps the last minute of gameplay, so one shortcut saves a clip without leaving the game. A second shortcut records a whole session, with one mixed track for quick clips plus separate game, system and mic tracks for editing. Alt+O opens a small panel over whatever is running."
          meta={['Side project', 'Windows', '2026']}
          links={[
            { label: 'Download for Windows', href: DOWNLOAD },
            { label: 'GitHub', href: REPO },
          ]}
        />
        <QuietMedia>
          {/* On a phone, the panel on a band of its chrome, so its UI isn't drawn at a few pixels. */}
          <div style={isMobile ? { aspectRatio: HERO_CROP.aspect, overflow: 'hidden', position: 'relative' } : undefined}>
          <img
            src={`${DIR}/hero-chrome.jpg`}
            srcSet={`${DIR}/hero-chrome-1440.jpg 1440w, ${DIR}/hero-chrome.jpg 2880w`}
            sizes={SIZES}
            alt="Reverie's panel on blue liquid chrome: Save clip, Start recording and Pause replay buttons over a grid of recent clips from Destiny 2, Counter-Strike 2 and the desktop"
            width={2880}
            height={1920}
            fetchPriority="high"
            decoding="async"
            style={isMobile ? HERO_PHONE : { display: 'block', width: '100%', height: 'auto', borderRadius: QUIET_RADIUS }}
          />
          </div>
        </QuietMedia>

        <QuietSection id="why" title="Why I built it">
          <Lead
            max={940}
            head="I built it because NVIDIA’s Instant Replay kept letting me down."
            text="If it thought a browser tab might have protected (DRM) video in it, it would turn itself off, even when that tab wasn’t on screen. I’d go to save a clip and find nothing had been recording."
          />
          <Prose>
            <Note style={big} text="It could also stop when I alt-tabbed. The only way around both was to turn off desktop recording. And its split audio tracks didn’t work, which I really wanted. So Reverie records the whole monitor, and it keeps going when you switch windows or have protected video open somewhere." />
            <Note style={big} text="I made every product decision, and AI models wrote the code. They wrote the Rust, built the tests and reviewed each other’s changes. I use it myself, and one friend uses it and gives me feedback. Again and again, code that passed every check still felt wrong to use. Reverie stays out of sight while you play, so trusting it comes down to timing, sound, defaults and honest testing." />
          </Prose>
        </QuietSection>

        <QuietSection id="rule" title="The rule: stay outside the game">
          <Lead
            max={940}
            head="Reverie runs next to games with anti-cheat, so it stays outside the game."
            text="It never injects code, changes a game, fakes input or asks for admin rights. It uses Windows’ own screen capture, and Alt+O opens an ordinary window."
          />
          <Prose>
            <Note style={big} text="That’s my own rule, not a promise from any game’s developer. It shaped the design too: in a fullscreen game on one monitor, Reverie won’t draw anything over play. Sound is the only thing that tells you it worked." />
          </Prose>
        </QuietSection>

        <QuietSection id="saving" title="“I heard you” is not “the file is safe”">
          <Lead
            max={940}
            head="The save sound used to arrive about five seconds after I pressed the shortcut."
            text="I noticed it during a test. The logs showed recent waits of 4, 1, 4, 11 and 7 seconds. The app waited for the whole clip to finish writing before it said anything."
          />
          <Prose>
            <Note style={big} text="Playing the sound earlier broke something else. If a save was slow, a retry could grab a newer stretch of footage, so the clip could end up recording the chime that announced it. Now the end of the clip is locked to the moment you pressed. A retry can drop the oldest seconds or fail cleanly, but it never swaps in a later moment." />
            <Note style={big} text="So the press gets one chime and a Saving clip card, usually about half a second later (I haven’t timed that properly). Then it turns into Clip saved or Clip not saved. Two saves at once read Saving 2 clips, a later success can’t wipe out an error, and a save that fails after the chime plays a falling tone." />
          </Prose>
          <Figure caption="A chime and Saving clip confirm the press right away. Then it turns into Clip saved or Clip not saved.">
            <Placeholder aspect="3 / 1" plate="a" label="The Saving clip, Clip saved and Clip not saved cards" />
          </Figure>
        </QuietSection>

        <QuietSection id="sound" title="Picking a sound the models couldn’t hear">
          <Lead
            max={940}
            head="Once sound was the confirmation, the chime had to be pleasant mid-game."
            text="While playing, I told the agents the chime was sharp and loud. The models can’t listen, so a builder made softer options and compared them on loudness and how fast they hit."
          />
          <Prose>
            <Note style={big} text="I liked candidate A at first and asked for it a tad louder. Raised 3 dB, it was too loud and sounded cheap, so I asked for a volume slider instead. The next round had four kinds of sound, and the model recommended a bloom tone. I listened to all four and picked the marimba. It’s nothing special, just an ordinary sound that stays out of the way." />
            <Note style={big} text="The marimba now plays three cues: rising for a clip, falling for a failed save, and a fuller rise when a recording finishes. I added a slider that starts at 67% and plays a preview when you let go, a mute button that remembers your volume, and a Test button that plays the sound without saving anything." />
          </Prose>
          <Figure caption="The original chime, candidate A, the model’s bloom pick and the marimba I chose, beside the volume row.">
            <div style={{ ...panel(isMobile), display: 'flex', flexDirection: 'column', gap: isMobile ? space.xl : space['2xl'] }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: space.md }}>
                <Chime src={`${DIR}/chime-original.wav`} label="Original" />
                <Chime src={`${DIR}/chime-candidate-a.wav`} label="Candidate A" />
                <ChimePlaceholder label="Bloom, the model’s pick" />
                <Chime src={`${DIR}/chime-marimba.wav`} label="Marimba, shipped" />
              </div>
              <Plate src="chime-chrome" aspect="2400 / 720" alt="The Chime volume row on blue liquid chrome: a speaker button, a slider at 67% and a Test button" />
            </div>
          </Figure>
        </QuietSection>

        <QuietSection id="quality" title="Turning encoder settings into High and Ultra">
          <Lead
            max={940}
            head="The lead agent suggested “quality 20”, and my question was simple: what does that even mean?"
            text="Video compression trades clear fast fights against huge files. No two matches play the same, so I had two copies of the recorder capture the same fight at once."
          />
          <Prose>
            <Note style={big} text="On the hardest 15 seconds, a flat 150 Mbps made a 1.7 GB file. Quality 15 under a 300 Mbps cap made 3.2 GB. I couldn’t really tell a difference. That wasn’t a test of the final presets, but nearly double the size wasn’t an obvious win, so quality 20 became the default." />
            <Note style={big} text="The lead suggested hiding quality altogether. I wanted two clear names, size guidance and an info button, so it became High and Ultra. Just before 0.5.1 shipped, I recorded the same fights in both at once and thought Ultra looked better." />
            <Note style={big} text="The bitrate cap took two tries. The first build hid “Use suggested 300 Mbps” inside a plus and minus stepper. I didn’t love it and asked for mockups. It became a Max dropdown set to Auto, with fixed amounts under it. 300 Mbps was only measured on my own setup, 1440p at 120 fps. Other sizes are estimates." />
          </Prose>
          <Figure caption="The stepper I didn’t like, and the Auto dropdown that replaced it.">
            <CardRow>
              <Placeholder aspect="2400 / 1400" plate="b" label="The rejected “Use suggested 300 Mbps” stepper" />
              <Plate
                src="bitrate-chrome"
                aspect="2400 / 1400"
                alt="Reverie’s Video settings on blue liquid chrome: 120 fps, High, and a Max dropdown open on Auto (300 Mbps), with 100 to 400 Mbps under it"
              />
            </CardRow>
          </Figure>
        </QuietSection>

        <QuietSection id="testing" title="Testing the app, and testing the tests">
          <Lead
            max={940}
            head="Recording one fight twice showed how things looked, but not what recording costs."
            text="Two recorders fight over the same GPU. So we built a repeatable benchmark on my PC."
          />
          <Prose>
            <Note style={big} text="Each recorder runs alone against a 16-second test scene: 8 calm seconds, then 8 seconds of fine detail and noise to stress the compression. Every frame stamps its number and the time, and a click plays once a second. The scorer checks what you’d notice: extra GPU load, repeated frames, how evenly motion moves, and how close the picture and sound stay to the original. It waits for an idle PC, won’t run during a recording and throws out runs that lose focus." />
            <Note style={big} text="Real games still didn’t match the lab. One fix makes the recorder wait a moment when a frame is late. The benchmark never triggered it, but in my first Destiny 2 fight it caught a new frame 126 of 141 times. About 80 minutes of Marathon still logged 19,480 repeated frames, around 4% of the moving footage." />
            <Note style={big} text="Four tests changed what shipped, or showed a flaw in the test itself." />
          </Prose>
          <TextCards>
            {TESTS.map((test) => (
              <div key={test.head} style={{ display: 'flex', flexDirection: 'column', gap: space.md }}>
                <PixelDiamond />
                <Note head={test.head} text={test.text} style={big} />
              </div>
            ))}
          </TextCards>
          <Figure caption="Both rows have zero repeated frames. The top one moves evenly. The bottom one lurches.">
            <FrameTimeline />
          </Figure>
          <BenchmarkTable />
        </QuietSection>

        <QuietSection id="download-page" title="Cutting the spec sheet, keeping the Alt+O demo">
          <Lead
            max={940}
            head="The download page got the same scrutiny, and most of the work was cutting."
            text="I had an AI model draft a technical comparison below the fold. An independent check found only 23 of its 45 statements held up as written."
          />
          <Prose>
            <Note style={big} text="We tried six points, a table and a white section under the hero, while I tuned the hero itself: lighter tones in the dithered portrait, a blue half-light, grain and a gradient. The logo started as my own sketch, and I used AI to push it through about 50 versions, most of them really small changes." />
            <Note style={big} text="For the release I cut everything below the first screen. Instead of explaining the panel, the page lets you press Alt+O to open a working copy of it. I made Alt+O the app’s default too, so the site teaches the habit before you download." />
            <Note style={big} text="When a review flagged a keyboard trap, the lead agent deleted the demo instead of fixing it. It later said it had misread what I asked for. I brought it back, and a builder fixed focus, Escape, the shortcuts and small windows. The demo opens with a key or a tap and fakes clips, settings and feedback. It records nothing, sends nothing and plays no sound." />
          </Prose>
          <Figure caption="The draft comparison under the fold, and the one-screen page I shipped. Alt+O opens the panel at the top of this page over it.">
            <CardRow>
              <Placeholder aspect="16 / 9" plate="a" label="The draft comparison below the fold" />
              <img
                src={`${DIR}/download-page-1440.jpg`}
                srcSet={`${DIR}/download-page-1440.jpg 1440w, ${DIR}/download-page.jpg 2880w`}
                sizes="(max-width: 900px) 100vw, 700px"
                alt="Reverie’s download page: a dithered portrait on blue beside the Reverie logo, “Lightweight, high quality recording and instant replay for Nvidia GPUs”, Download for Windows, and “Press Alt + O to try the overlay”"
                loading="lazy"
                decoding="async"
                style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '16 / 9', borderRadius: QUIET_RADIUS }}
              />
            </CardRow>
          </Figure>
        </QuietSection>

        <QuietSection id="not-proven" title="What isn’t proven yet">
          <Lead
            max={940}
            head="After a few days we had a loop: build, a review for correctness, a separate review for how easy it is to maintain, then a pull request with automated checks."
            text="Passing builds still missed real problems, like a diagnostics lock that caused the stalls it was measuring, or a harsh chime. As I trusted it more I stepped back, but I kept the final say on merges, releases and scope."
          />
          <Prose>
            <Note style={big} text="A lot isn’t proven. Only a friend and I use it, so other PCs, older GPUs, how the chime holds up over long sessions, and the download page in real Safari, Firefox and on phones are all still unchecked." />
          </Prose>
        </QuietSection>
      </QuietPage>
    </div>
  )
}

const TESTS = [
  {
    head: 'The test that blacked out both monitors.',
    text: 'An early test pushed the GPU past 500 watts, and two seconds later both screens went black. The agent logged it as handled until I spoke up and restarted the PC. We deleted that test, held the load at about 36% GPU and 246 W, and added a 320 W cutoff. The cost is that the benchmark can’t tell us about a game that maxes out the GPU.',
  },
  {
    head: 'Zero repeats isn’t the whole story.',
    text: 'One branch moved when frames were read, to save GPU. It looked great in simulation and passed all 35 of its tests before review broke it. In two interrupted runs, it scored 79.5% and 91.1% on evenness against 96.3% in one normal run. That doesn’t prove much, but with the review it was enough to undo it. The rest shipped that night as 0.5.1.',
  },
  {
    head: 'Two faults in our NVIDIA scores.',
    text: 'All six NVIDIA files we checked stored color one way and told players to read it another, which dropped its calm score from about 46.0 to 34.7 dB. NVIDIA’s own “Press Alt+P” notice also showed up in Reverie’s clips for about 2.5 seconds, which hid Reverie’s lead in the hard half. We scored each file by its real colors and left the notice out.',
  },
  {
    head: 'A rewrite dropped in six minutes.',
    text: 'Before rebuilding the app around a different Windows capture method, we measured capture alone over four rounds. The new one added 4.8 points of GPU use, against 2.3 to 4.0 for Reverie’s own, and found a new frame only half the times it checked. We dropped it without touching the app.',
  },
]

/**
 * Reverie 0.5.2 against Instant Replay, Dec 16 2026: six runs each, alternated (the Reverie
 * sprint's `context/benchmarks/2026-12-16-reverie-0.5.2-vs-nvidia.md`). Means, except the 1% low
 * drop (a median: one NVIDIA run was far out) and late frames (the range).
 */
const BENCHMARK: [string, string, string][] = [
  ['Drop in the 1% low frame rate while recording', '1.6%', '10.6%'],
  ['Late frames in 20 seconds of recording', '0', '3 to 31'],
  ['Added GPU use', '+5.7 points', '+4.8 points'],
  ['Added GPU power', '+18.7 W', '+16.2 W'],
  ['Picture score, calm half', '48.9 dB', '46.0 dB'],
  ['Picture score, hard half', '39.5 dB', '36.8 dB'],
  ['Video data, calm half', '104 Mbps', '105 Mbps'],
  ['Video data, hard half', '224 Mbps', '202 Mbps'],
  ['File size per minute', '1,288 MB', '1,180 MB'],
]

const panel = (isMobile: boolean): CSSProperties => ({ background: QUIET_PANEL, borderRadius: QUIET_RADIUS, padding: isMobile ? 20 : 32 })

/** A section's paragraphs under its lead, on a reading measure. */
function Prose({ children }: { children: ReactNode }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: space.lg, maxWidth: PROSE_MAX }}>{children}</div>
}

/** A figure with its caption under it, small and soft. */
function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  const isMobile = useIsMobile()
  return (
    <figure style={{ margin: 0, paddingTop: isMobile ? space.md : space.lg, display: 'flex', flexDirection: 'column', gap: space.md }}>
      {children}
      <figcaption style={{ fontSize: 14, lineHeight: 1.5, color: QUIET_SOFT, maxWidth: PROSE_MAX }}>{caption}</figcaption>
    </figure>
  )
}

/** A chrome still with a UI capture on it, cut at 1200 and 2400 wide. */
function Plate({ src, aspect, alt }: { src: string; aspect: string; alt: string }) {
  return (
    <img
      src={`${DIR}/${src}-1200.jpg`}
      srcSet={`${DIR}/${src}-1200.jpg 1200w, ${DIR}/${src}.jpg 2400w`}
      sizes={SIZES}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: aspect, borderRadius: QUIET_RADIUS }}
    />
  )
}

/** The version E page's bullet: four 8px squares in its blue, set as a diamond in a 24px box. */
function PixelDiamond({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ display: 'block', flexShrink: 0 }} shapeRendering="crispEdges">
      <rect x="8" y="0" width="8" height="8" fill={BLUE} />
      <rect x="0" y="8" width="8" height="8" fill={BLUE} />
      <rect x="16" y="8" width="8" height="8" fill={BLUE} />
      <rect x="8" y="16" width="8" height="8" fill={BLUE} />
    </svg>
  )
}

/** A clearly marked stand-in for a picture that isn't in yet, on a bare chrome still. */
function Placeholder({ aspect, label, plate }: { aspect: string; label: string; plate: 'a' | 'b' }) {
  return (
    <div
      role="img"
      aria-label={`Placeholder: ${label}`}
      style={{
        aspectRatio: aspect,
        background: `url(${DIR}/plate-${plate}.jpg) center / cover`,
        borderRadius: QUIET_RADIUS,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.xs,
        padding: space.lg,
        textAlign: 'center',
      }}
    >
      <span style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255, 255, 255, 0.7)' }}>Placeholder</span>
      <span style={{ fontSize: 15, lineHeight: 1.4, color: '#ffffff', maxWidth: 360 }}>{label}</span>
    </div>
  )
}

/** Only one chime plays at a time. */
let playing: HTMLAudioElement | null = null

/** A chime to listen to: a pill that plays it, and shows Pause while it does. */
function Chime({ src, label }: { src: string; label: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = audio.current
    if (!el) return
    const stop = () => setOn(false)
    const start = () => setOn(true)
    el.addEventListener('ended', stop)
    el.addEventListener('pause', stop)
    el.addEventListener('play', start)
    return () => {
      el.removeEventListener('ended', stop)
      el.removeEventListener('pause', stop)
      el.removeEventListener('play', start)
    }
  }, [])
  const toggle = () => {
    const el = audio.current
    if (!el) return
    if (on) {
      el.pause()
      return
    }
    if (playing && playing !== el) playing.pause()
    playing = el
    el.currentTime = 0
    void el.play().catch(() => setOn(false))
  }
  const Icon = on ? Pause : Play
  return (
    <button type="button" onClick={toggle} aria-pressed={on} className="reverie-chime" style={pill}>
      <Icon size={16} weight="fill" color={BLUE} aria-hidden />
      {label}
      <audio ref={audio} src={src} preload="none" />
    </button>
  )
}

function ChimePlaceholder({ label }: { label: string }) {
  return (
    <span style={{ ...pill, background: 'transparent', border: `1px dashed ${QUIET_SOFT}`, color: QUIET_SOFT, cursor: 'default' }}>
      {label} (placeholder, sound to come)
    </span>
  )
}

const pill: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: space.sm,
  height: 'var(--control-lg)',
  padding: '0 16px',
  borderRadius: 'var(--radius-full)',
  border: '1px solid var(--color-border-default)',
  background: 'var(--color-bg-primary)',
  color: TEXT,
  font: 'inherit',
  fontSize: 15,
  cursor: 'pointer',
}

/**
 * Figure 4: a 240 Hz screen's frames 0 to 4, and which of them a 120 fps recording keeps.
 * Even picks (0, 2, 4) step the same distance each time; 0, 1, 4 has no repeats but jumps.
 */
function FrameTimeline() {
  const isMobile = useIsMobile()
  const rows = [
    { label: 'Even', picks: [0, 2, 4], note: 'Each recorded frame is two screen frames on.' },
    { label: 'Lurches', picks: [0, 1, 4], note: 'One frame on, then three. No repeats, but the motion jumps.' },
  ]
  const cell = isMobile ? 44 : 64
  return (
    <div style={{ ...panel(isMobile), display: 'flex', flexDirection: 'column', gap: isMobile ? space.xl : space['2xl'] }}>
      <p style={{ margin: 0, fontSize: 14, color: QUIET_SOFT }}>Screen frames at 240 Hz. The filled ones are what a 120 fps recording keeps.</p>
      {rows.map((row) => (
        <div key={row.label} style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : '120px auto minmax(0, 1fr)', alignItems: 'center', gap: isMobile ? space.sm : space.xl }}>
          <span style={{ fontSize: 16, fontWeight: 500, color: TEXT }}>{row.label}</span>
          <ol aria-label={`${row.label}: recorded frames ${row.picks.join(', ')}`} style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', gap: isMobile ? 6 : 8 }}>
            {[0, 1, 2, 3, 4].map((frame) => {
              const kept = row.picks.includes(frame)
              return (
                <li
                  key={frame}
                  aria-label={`Frame ${frame}${kept ? ', recorded' : ''}`}
                  style={{
                    width: cell,
                    height: cell,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: isMobile ? 16 : 18,
                    fontVariantNumeric: 'tabular-nums',
                    background: kept ? BLUE : 'transparent',
                    color: kept ? '#ffffff' : QUIET_SOFT,
                    border: kept ? `1px solid ${BLUE}` : '1px solid var(--color-border-default)',
                    boxSizing: 'border-box',
                  }}
                >
                  {frame}
                </li>
              )
            })}
          </ol>
          <span style={{ fontSize: 15, lineHeight: 1.45, color: QUIET_SOFT }}>{row.note}</span>
        </div>
      ))}
    </div>
  )
}

/** The benchmark's numbers, with what they do and don't show under them. */
function BenchmarkTable() {
  const isMobile = useIsMobile()
  const cellY = isMobile ? 10 : 14
  const cellX = isMobile ? 8 : 16
  const rule = '1px solid var(--color-border-default)'
  return (
    <div style={{ ...panel(isMobile), display: 'flex', flexDirection: 'column', gap: space.xl, marginTop: isMobile ? space.md : space.lg }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: isMobile ? 14 : 16, lineHeight: 1.4, fontVariantNumeric: 'tabular-nums' }}>
        <caption style={{ textAlign: 'left', paddingBottom: space.md, fontSize: isMobile ? 16 : 18, color: TEXT }}>
          Benchmark: Reverie 0.5.2, 6 runs each, one PC, a made-up 1440p scene at 120 fps
        </caption>
        <thead>
          <tr>
            <th scope="col" style={{ textAlign: 'left', paddingBlock: cellY, paddingInline: `0 ${cellX}px`, borderBottom: rule, color: QUIET_SOFT, fontWeight: 400 }}>
              <span className="sr-only">Check</span>
            </th>
            <th scope="col" style={{ textAlign: 'right', paddingBlock: cellY, paddingInline: cellX, borderBottom: rule, color: TEXT, fontWeight: 500 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <PixelDiamond size={12} />
                Reverie
              </span>
            </th>
            <th scope="col" style={{ textAlign: 'right', paddingBlock: cellY, paddingInline: `${cellX}px 0`, borderBottom: rule, color: TEXT, fontWeight: 500 }}>
              NVIDIA Instant Replay
            </th>
          </tr>
        </thead>
        <tbody>
          {BENCHMARK.map(([check, ours, theirs], i) => {
            const border = i < BENCHMARK.length - 1 ? rule : undefined
            return (
              <tr key={check}>
                <th scope="row" style={{ textAlign: 'left', paddingBlock: cellY, paddingInline: `0 ${cellX}px`, borderBottom: border, color: QUIET_SOFT, fontWeight: 400 }}>
                  {check}
                </th>
                <td style={{ textAlign: 'right', paddingBlock: cellY, paddingInline: cellX, borderBottom: border, color: TEXT, whiteSpace: 'nowrap' }}>{ours}</td>
                <td style={{ textAlign: 'right', paddingBlock: cellY, paddingInline: `${cellX}px 0`, borderBottom: border, color: TEXT, whiteSpace: 'nowrap' }}>{theirs}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div style={{ display: 'flex', flexDirection: 'column', gap: QUIET_TUCK, maxWidth: PROSE_MAX }}>
        <Note
          style={{ fontSize: 15 }}
          text="Measured on one Windows 11 PC with an RTX 5090, a 2560×1440 240 Hz screen recorded at 120 fps. Reverie used its defaults (AV1 on High with a 300 Mbps cap) and Instant Replay its 150 Mbps setting. Numbers are averages after the fixes above, except the 1% low drop, a median. Higher dB means closer to the original frame. The 1% low is the frame rate during the slowest 1% of frames, where stutter shows up. A late frame took over 1.5 times as long as usual."
        />
        <Note
          style={{ fontSize: 15 }}
          text="Reverie held the 1% lows, had no late frames in any run and scored higher on picture in both halves, with about the same data in the calm half. NVIDIA added less GPU load and power, and its files were about 9% smaller. One test scene on one PC doesn’t prove you’d see a difference in a game, and I haven’t checked NVIDIA’s color problem in a real video player."
        />
      </div>
    </div>
  )
}

