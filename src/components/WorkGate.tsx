import { useState, type FormEvent } from 'react'
import { PetalBot } from './brand/PetalBot'
import { useCopiedCursor } from './CopiedCursor'
import { Lead, QuietPage } from './Quiet'
import Button from '../design-system/Button'
import { color, space, type } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { SHINE } from '../petalBots'
import { QUIET_RADIUS, quietSectionGap } from '../quietStyle'
import { TEXT } from '../sheetStyle'
import { unlock } from '../workGate'

// Text, so the readable accent: the plain one is too light on cream.
const ORANGE = color.accent.text

const WORK_PASSWORD = 'noah2026'

const EMAIL = 'noahjames017@gmail.com'

/** Sakura, in `BOT_ART`'s order. */
const BOT = 0

/** About the header's height. */
const HEADER = 80

/**
 * Password form shown in place of a locked Invisible case study, in the middle of the page (Dec 8 2026)
 * under one of the brand's bots, which watches the pointer and shuts its eyes while you type. It asks for an email rather than a LinkedIn message (Nov 5 2026);
 * Email me copies the address, and the cursor turns into an "Email copied" pill for a moment (Dec 10 2026).
 */
export default function WorkGate({ onUnlock }: { onUnlock: () => void }) {
  const isMobile = useIsMobile()
  const [input, setInput] = useState('')
  const [error, setError] = useState(false)
  const copied = useCopiedCursor()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (input !== WORK_PASSWORD) {
      setError(true)
      return
    }
    unlock()
    onUnlock()
  }

  return (
    <QuietPage>
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          // The window less the header and the page's own foot, so it stands in the middle with no scroll.
          minHeight: `calc(100svh - ${HEADER}px - ${quietSectionGap(isMobile)}px)`,
          boxSizing: 'border-box',
          // Most of the way back down from the room the foot takes.
          paddingTop: isMobile ? 40 : 96,
          textAlign: 'center',
        }}
      >
        <h1 className="sr-only">This one needs a password</h1>
        {/* The bots are drawn for cream: their outline is black. In light mode the tile is the page's color. */}
        <div aria-hidden style={{ padding: 4, borderRadius: QUIET_RADIUS, background: SHINE }}>
          <PetalBot index={BOT} square={isMobile ? 5 : 6} shut={input !== '' && !error} />
        </div>
        <Lead
          head="This one needs a password."
          text="Email me and I’ll send it your way."
          link={{
            text: 'Email me',
            onClick: (e) => {
              // Where the clipboard is refused, open an email instead.
              void copied.copy(e, EMAIL).then((ok) => {
                if (!ok) window.location.href = `mailto:${EMAIL}`
              })
            },
          }}
          style={{ maxWidth: isMobile ? 350 : 440, padding: `${space.xl} 0 ${space['2xl']}`, textWrap: 'balance' }}
        />
        <label htmlFor="work-password" className="sr-only">
          Password
        </label>
        <div className="gate-field" data-error={error || undefined}>
          <input
            id="work-password"
            type="password"
            placeholder="Password"
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setError(false)
            }}
            autoFocus
            aria-invalid={error}
            style={{
              flex: 1,
              minWidth: 0,
              height: 40,
              boxSizing: 'border-box',
              padding: `0 ${space.lg}`,
              // 16 everywhere: iOS Safari zooms the page into any field under
              // 16px when it takes focus, and leaves it zoomed after it unlocks.
              fontSize: '16px',
              fontFamily: 'inherit',
              border: 'none',
              background: 'none',
              color: TEXT,
              outline: 'none',
            }}
          />
          <Button type="submit" variant="secondary" size="lg">
            Unlock
          </Button>
        </div>
        {/* Keeps its line, so a wrong password doesn't move the page. */}
        <span role="alert" style={{ height: 32, boxSizing: 'border-box', paddingTop: space.md, color: ORANGE, fontSize: type['body-s'].fontSize }}>
          {error && 'Not quite. Try again?'}
        </span>
        <span role="status" className="sr-only">
          {copied.copied && 'Email copied'}
        </span>
        {copied.node}
      </form>
    </QuietPage>
  )
}
