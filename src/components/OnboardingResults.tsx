import { ArrowUp } from '@phosphor-icons/react'
import { color, space } from '../design-system/tokens'

const results = [
  '2x overall onboarding conversion',
  '50% higher mobile profile completion',
  '4x conversion past the biggest drop-off',
]

export default function OnboardingResults() {
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: space.sm }}>
      {results.map((result) => (
        <li key={result} style={{
          display: 'flex', alignItems: 'center', gap: space.sm, color: color.text.secondary,
          fontSize: 'var(--sh-body)', fontWeight: 400, lineHeight: 1.5,
        }}>
          <ArrowUp size={16} aria-hidden="true" color={color.accent.default} style={{ flexShrink: 0 }} />
          {result}
        </li>
      ))}
    </ul>
  )
}
