import { CLIPSTER_EDIT, CLIPSTER_TRIM } from '../data/quickCut'
import { color, radius, space, type } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { QUIET_PANEL } from '../quietStyle'
import { QuietIntro, QuietPage } from './Quiet'
import { ClipsterWindow } from './QuickCut'

/** Reserve the overlay's native aspect ratio until the Windows captures are available. */
function OverlayPlaceholder({ tab }: { tab: 'Clips' | 'Settings' }) {
  return (
    <div
      role="img"
      aria-label={`Glean overlay, ${tab} tab (placeholder)`}
      style={{
        display: 'grid',
        justifyItems: 'center',
        alignContent: 'center',
        aspectRatio: '920 / 784',
        background: QUIET_PANEL,
        borderRadius: radius.xl,
        gap: space.xs,
      }}
    >
      <img src="/work/glean-clipster/glean.svg" alt="" width={48} height={48} />
      <span style={type['label-m']}>Glean / {tab}</span>
      <span style={{ ...type.caption, color: color.text.secondary }}>Placeholder</span>
    </div>
  )
}

export default function GleanClipster() {
  const isMobile = useIsMobile()
  const gap = isMobile ? space.md : space.xl
  return (
    <QuietPage>
      <QuietIntro
        title="Glean + Clipster"
        head="Glean + Clipster."
        meta={['Side project', 'Windows', '2026']}
        text="Glean is what I use to record my gameplay. I was using NVIDIA’s software, but it had some annoying quirks I didn’t like. It would turn off Instant Replay if it thought there MIGHT be DRM content on my screen (there usually wasn’t). Clipster is how I view and edit the recordings and replays I make with Glean."
      />
      <div style={{ display: 'grid', gap }}>
        <ClipsterWindow media={CLIPSTER_TRIM} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap }}>
          <OverlayPlaceholder tab="Clips" />
          <OverlayPlaceholder tab="Settings" />
        </div>
        <ClipsterWindow media={CLIPSTER_EDIT} />
      </div>
    </QuietPage>
  )
}
