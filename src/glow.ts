/**
 * The home cards' ground (Dec 19 2026, the user's ask: no flat colors): a soft radial glow easing
 * from a neighboring hue through the card's own color to a deeper step of another. `at` is where
 * the light sits, and each card has its own so a grid of them doesn't look lit from one corner (the
 * first pass was lighter and darker steps of one color, all from the top left). Art on it has to be
 * on transparency.
 */
export const glow = (light: string, base: string, deep: string, at: string) =>
  `radial-gradient(120% 100% at ${at}, ${light}, ${base} 55%, ${deep})`
