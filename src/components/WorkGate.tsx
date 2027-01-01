import { useState, type FormEvent } from 'react'
import { PetalBot } from './brand/PetalBot'
import { Lead, QuietPage } from './Quiet'
import { EMAIL, LINKEDIN_URL } from '../data/contact'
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

/** Sakura, in `BOT_ART`'s order. */
const BOT = 0

/** About the header's height. */
const HEADER = 80

/**
 * Password form shown in place of a locked Invisible case study, in the middle of the page (Dec 8 2026)
 * under one of the brand's bots, which watches the pointer and shuts its eyes while you type.
 */
const summaries = {
  onboarding: ['Meridial onboarding.', 'I led the redesign that doubled onboarding conversion at Invisible Technologies.'],
  synapse: ['Synapse.', 'I led design for the launch of Invisible’s platform for experts who review AI responses.'],
  apply: ['Explore and apply.', 'I designed a way for returning experts to find their next project inside Meridial.'],
} as const

export default function WorkGate({ onUnlock, project }: { onUnlock: () => void; project?: keyof typeof summaries }) {
  const [heading, summary] = project ? summaries[project] : ['Need the password?', '']
  const isMobile = useIsMobile()
  const [input, setInput] = useState('')
  const [error, setError] = useState(false)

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
        <h1 className="sr-only">{heading}</h1>
        {/* The bots are drawn for cream: their outline is black. In light mode the tile is the page's color. */}
        <div aria-hidden style={{ padding: 4, borderRadius: QUIET_RADIUS, background: SHINE }}>
          <PetalBot index={BOT} square={isMobile ? 5 : 6} shut={input !== '' && !error} />
        </div>
        <Lead
          head={heading}
          max={isMobile ? 350 : 440}
          style={{ paddingTop: space.xl, paddingBottom: space['2xl'], textWrap: 'balance' }}
        >
          {summary && summary + ' '}
          <a className="quiet-inline-link" href={`mailto:${EMAIL}`}>
            Email me
          </a>{' '}
          or message me on{' '}
          <a className="quiet-inline-link" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          {summary ? ' for the password.' : '.'}
        </Lead>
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
      </form>
    </QuietPage>
  )
}
