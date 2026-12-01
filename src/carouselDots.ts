/**
 * The dots sit 6 apart (`.wf-dot` in `index.css`), too close for each to have a 24 wide target of
 * its own, so a click or tap anywhere on the group that misses a dot's own box goes to the dot
 * nearest it along the row. Returns -1 when the click landed on a dot (its own handler has it).
 */
export function nearestDot(event: { target: EventTarget; currentTarget: HTMLElement; clientX: number }) {
  if (event.target !== event.currentTarget) return -1
  const dots = [...event.currentTarget.querySelectorAll<HTMLElement>('.wf-dot')]
  let best = -1
  let gap = Infinity
  dots.forEach((dot, i) => {
    const box = dot.getBoundingClientRect()
    const d = Math.abs(event.clientX - (box.left + box.width / 2))
    if (d < gap) {
      gap = d
      best = i
    }
  })
  return best
}
