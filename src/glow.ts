/**
 * The home cards' ground (Dec 19 2026, the user's ask: no flat colors): a soft radial glow lit from
 * the card's top left, easing from a lighter step of its color through the color itself to a deeper
 * one at the far corner. First drawn for D2 Conflux's card. Art on it has to be on transparency.
 */
export const glow = (light: string, base: string, deep: string) =>
  `radial-gradient(120% 100% at 25% 15%, ${light}, ${base} 55%, ${deep})`
