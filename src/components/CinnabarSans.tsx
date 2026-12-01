import Reveal from './Reveal'
import PhoneCrop, { PhoneBleed } from './PhoneCrop'
import { TapToEnlarge } from './Lightbox'
import { PHONE_ENLARGE_WIDTH } from '../phoneCrop'
import { SheetClip, SheetImg, SheetIntro, SheetPage } from './Sheet'
import { useIsMobile } from '../hooks/useIsMobile'
import { CURVED_BODY_SIZE, sheetGap } from '../sheetStyle'

const KERN_ALT =
  'Cinnabar Studio: “Typography, by hand” set large at Medium with kerning values under each pair, the T and y pair selected, and its kerning panel showing the value at every weight beside the x-height, cap height, weight and tracking controls'

/*
  `/work/cinnabar-sans` (Nov 25 2026), hand-built with no `projects` entry, like Thinking
  States. Since Nov 30 2026 it follows the user's Figma frame (c5pOqfKDL2HZC17LHHZFVT,
  node 7:2, drawn over a capture of this page): the intro, then three bands that run the
  window's full width with no copy of their own (the weights stacked on the plum, the
  shape editor clip, the kerning still), and the g stack standing on the page at the foot.
  The Studio media was captured off a throwaway copy of the Studio on its own port, so the
  running one's unsaved edits were never at risk; the clip is frame-stepped (Playwright at
  2x), the cursor drawn into the page.
*/

const ASSET = '/work/cinnabar'

/** Cinnabar's magenta, the font repo's own (its icon, `brand/icon.svg`): on Contact with white ink. */
const MAGENTA = '#d6268f'
const THEME = {
  '--color-orange': MAGENTA,
  '--color-orange-hover': '#bc217e',
  '--color-on-accent': '#ffffff',
} as React.CSSProperties

/** The weights band's ground, the g art's plum. Fixed in both themes. */
const PLUM = '#771345'
/** The Studio bands' ground, the editor's own side panel, so the shots run on to the window's edges. */
const STUDIO_BAND = '#1d1f1e'

/** Paints a block's background out to the window's edges while its content keeps the column. */
const bleed = (background: string): React.CSSProperties => ({
  background,
  boxShadow: `0 0 0 100vmax ${background}`,
  clipPath: 'inset(0 -100vmax)',
})

const NAME = 'Cinnabar Interface'

/** Thin to heavy and back, brightest at Medium in the middle (the frame's seven lines). */
const WEIGHTS = [
  { weight: 200, alpha: 0.25 },
  { weight: 300, alpha: 0.45 },
  { weight: 400, alpha: 0.65 },
  { weight: 500, alpha: 1 },
  { weight: 600, alpha: 0.65 },
  { weight: 700, alpha: 0.45 },
  { weight: 800, alpha: 0.25 },
]

export default function CinnabarSans() {
  const isMobile = useIsMobile()
  const gap = sheetGap(isMobile)

  return (
    <div style={THEME}>
      <SheetPage>
        <SheetIntro
          icon={`${ASSET}/icon.svg`}
          title={NAME}
          titleWeight={400}
          helper={['Typeface', '2026']}
          description={[
            'Cuz ya know, why not? Now that anyone can do anything, I wanted to make my own font. Started with a single prompt of inspiration and what I was looking for and made it to an interface that I can tweak it by hand. Type design takes perfectionism to a whole new level. I’ve never stared at letters for so long making 1px adjustments.',
          ]}
          inset={0}
          bodySize={CURVED_BODY_SIZE}
        />

        <Weights />

        <div aria-hidden style={{ height: gap / 2 }} />
        <Reveal>
          <div style={bleed(STUDIO_BAND)}>
            {/* On a phone the clip zooms onto the g and the weight row it steps through (`PhoneCrop`). */}
            <PhoneBleed>
            <PhoneCrop crop={{ x: 0, y: 0, w: 0.7, h: 0.9 }} aspect={2880 / 1800}>
            <SheetClip
              video={{
                src: `${ASSET}/studio-shape.mp4`,
                hevc: `${ASSET}/studio-shape-hevc.mp4`,
                poster: `${ASSET}/studio-shape-poster.jpg`,
                alt: 'Cinnabar Studio’s shape editor: two points on the g’s ear are selected and dragged out, then the g is shown at Thin, Regular, Bold and Black with the ear moved in each',
                aspect: '2880 / 1800',
              }}
            />
            </PhoneCrop>
            </PhoneBleed>
          </div>
        </Reveal>

        <div aria-hidden style={{ height: gap }} />
        <Reveal>
          <div style={bleed(STUDIO_BAND)}>
            {/* On a phone, the set line and its kerning values fill the band; a tap opens the whole window. */}
            <PhoneBleed>
            <TapToEnlarge image={{ src: `${ASSET}/studio-kern.webp`, alt: KERN_ALT, naturalWidth: PHONE_ENLARGE_WIDTH }}>
            <PhoneCrop crop={{ x: 0.16, y: 0, w: 0.63, h: 1 }} aspect={3200 / 2000}>
            <SheetImg
              shot={{
                src: `${ASSET}/studio-kern.webp`,
                alt: KERN_ALT,
                aspect: '3200 / 2000',
              }}
            />
            </PhoneCrop>
            </TapToEnlarge>
            </PhoneBleed>
          </div>
        </Reveal>

        {/* The g over its stacked shadow (frame 9:139), standing on the page with no ground of
            its own: the front g is the light page's cream, so in light it reads cut out. */}
        <div aria-hidden style={{ height: isMobile ? 48 : 100 }} />
        <Reveal>
          <img
            src={`${ASSET}/g-stack-bare.svg`}
            alt="A lowercase g in Cinnabar Interface over a stacked shadow of magenta, teal and orange layers stepping down to the left"
            width={479}
            height={632}
            loading="lazy"
            decoding="async"
            style={{ display: 'block', margin: '0 auto', width: isMobile ? '60%' : 479, height: 'auto' }}
          />
        </Reveal>
      </SheetPage>
    </div>
  )
}

/**
 * The family's name seven times on the plum, Extra Light to Extra Bold with Medium brightest
 * in the middle: live type rather than a picture. 80 on the frame's 1512 window, smaller on a
 * narrow one; each line steps 1em, the font's normal leading pulled in by 0.3em, so the
 * lines sit close.
 */
function Weights() {
  const isMobile = useIsMobile()
  return (
    <div
      role="img"
      aria-label={`${NAME} in seven weights, Extra Light to Extra Bold`}
      style={{
        ...bleed(PLUM),
        display: 'flex',
        justifyContent: 'center',
        paddingBlock: isMobile ? 32 : 64,
      }}
    >
      <div aria-hidden style={{ fontFamily: "'Cinnabar Interface', sans-serif", fontSize: 'min(80px, 9vw)', color: '#ffffff' }}>
        {WEIGHTS.map(({ weight, alpha }, i) => (
          <p
            key={weight}
            style={{
              margin: 0,
              marginBottom: i < WEIGHTS.length - 1 ? '-0.3em' : 0,
              lineHeight: 1.3,
              fontWeight: weight,
              opacity: alpha,
              whiteSpace: 'nowrap',
            }}
          >
            {NAME}
          </p>
        ))}
      </div>
    </div>
  )
}
