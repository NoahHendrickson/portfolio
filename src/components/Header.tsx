import { ArrowLeft } from '@phosphor-icons/react'
import TabBar, { type Tab } from './TabBar'
import ContactMenu from './ContactMenu'
import ThemeToggle from './ThemeToggle'
import { VARIANTS } from '../design-system/buttonStyles'
import { control, radius, space, type } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import AppLink from '../AppLink'

type Props = {
  active?: Tab
  /**
   * `tabs` is the Me / Design chrome. `back` swaps them for a Back pill — used
   * on project pages so the tab bar doesn't sit above a second Back.
   */
  leading?: 'tabs' | 'back'
  /** Horizontal inset for the tab bar row. Honoured on mobile too — pass '0' when the parent already pads the page. */
  barInset?: string
  /** Horizontal inset for the profile row. Honoured on mobile too — pass '0' when the parent already pads the page. */
  contentInset?: string
  /**
   * Right-side inset for the pinned Contact menu and the rows' right padding.
   * Defaults to `barInset` — right for full-width pages, where the shared
   * gutter is symmetric. The tabs pass the fixed page gutter instead, because
   * their header sits inside a column narrower than the viewport and the
   * growing left inset would drag Contact toward the column's centre.
   */
  trailingInset?: string
  /** Pass `false` on pages whose design is just the tab bar. */
  showProfile?: boolean
  /** Back and Contact as plain text, the quiet project layout's (`Quiet.tsx`). */
  quiet?: boolean
}

export default function Header({
  active = 'me',
  leading = 'tabs',
  barInset,
  contentInset,
  trailingInset,
  showProfile = true,
  quiet = false,
}: Props) {
  const isMobile = useIsMobile()
  const bar = barInset ?? (isMobile ? '20px' : '120px')
  const content = contentInset ?? (isMobile ? '20px' : '120px')
  const trailing = trailingInset ?? bar

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Leading control left-aligned with page content, Contact pinned right */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          padding: isMobile ? `12px ${trailing} 12px ${bar}` : `16px ${trailing} 16px ${bar}`,
        }}
      >
        {leading === 'back' ? <BackLink quiet={quiet} /> : <TabBar active={active} />}
        {/* On the same top as the leading pill, so the two sit on one line. On a phone the
            light / dark switch sits beside Contact rather than floating over the copy. */}
        <div
          style={{
            position: 'absolute',
            right: trailing,
            top: isMobile ? '12px' : '16px',
            display: 'flex',
            alignItems: 'center',
            gap: space.md,
          }}
        >
          <ThemeToggle inline />
          <ContactMenu quiet={quiet} />
        </div>
      </div>

      {/* Profile row */}
      {showProfile && (
        <div
          style={{
            padding: isMobile
              ? `20px ${content}`
              : `32px ${trailing} 32px ${content}`,
          }}
        >
          <ProfileRow />
        </div>
      )}
    </div>
  )
}

/**
 * A pill on the low-opacity tint, like the curved pages' filled chips (Nov 9 2026;
 * it was the ghost outline until then); its fill and hover are `.back-pill` in
 * `index.css`. Kept as an `<a>` — `Button` renders a <button>, and nesting one
 * inside a link is invalid.
 */
function BackLink({ quiet }: { quiet: boolean }) {
  return (
    <AppLink
      href="/work"
      className={quiet ? 'quiet-pill hit-40' : 'back-pill hit-40'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: space.sm,
        height: control.sm,
        boxSizing: 'border-box',
        // 12 a side rather than the `sm` button's 16 — matched by Contact (Nov 4 2026).
        // Quiet: plain text at rest with its label on the column's edge, a pill on hover (Dec 9 2026).
        padding: `0 ${space.md}`,
        marginLeft: quiet ? `calc(-1 * ${space.md})` : undefined,
        borderRadius: radius.full,
        color: VARIANTS.ghost.default.color,
        fontSize: type['label-m'].fontSize,
        fontWeight: type['label-m'].fontWeight,
        lineHeight: type['label-m'].lineHeight,
        textDecoration: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      {!quiet && <ArrowLeft size={16} />}
      Back
    </AppLink>
  )
}

/** Four dots in a diamond, sitting between the two profile images. */
function DiamondDots() {
  const dotStyle: React.CSSProperties = {
    position: 'absolute',
    width: '4px',
    height: '4px',
    backgroundColor: 'rgba(236,237,230,0.16)',
  }
  return (
    <div style={{ position: 'relative', width: '12px', height: '12px', transform: 'rotate(45deg)' }}>
      <div style={{ ...dotStyle, top: '4px', left: '0' }} />
      <div style={{ ...dotStyle, top: '0', left: '4px' }} />
      <div style={{ ...dotStyle, top: '4px', left: '8px' }} />
      <div style={{ ...dotStyle, top: '8px', left: '4px' }} />
    </div>
  )
}

export function ProfileRow() {
  const isMobile = useIsMobile()
  const profileSize = isMobile ? 56 : 80

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '12px' : '16px' }}>
      <img
        src="/profile.jpg"
        alt="Noah"
        style={{
          width: `${profileSize}px`,
          height: `${profileSize}px`,
          borderRadius: isMobile ? 'var(--radius-lg)' : '20px',
          objectFit: 'cover',
        }}
      />
      {!isMobile && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: `${profileSize}px`,
          }}
        >
          <DiamondDots />
        </div>
      )}
      <img
        src="/pixel-flower.png"
        alt=""
        style={{ width: `${profileSize}px`, height: `${profileSize}px`, objectFit: 'contain' }}
      />
    </div>
  )
}
