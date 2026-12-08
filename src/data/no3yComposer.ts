/** A composer close-up's srcSet: its 1020 and 1360 cuts and the 2040 (3x) bake, drawn 680 wide. */
const composerCuts = (name: string) =>
  `/work/no3y-code/composer/${name}-1020.webp 1020w, /work/no3y-code/composer/${name}-1360.webp 1360w, /work/no3y-code/composer/${name}.webp 2040w`
const composerShot = (name: string, alt: string, height: number) => ({
  src: `/work/no3y-code/composer/${name}.webp`,
  srcSet: composerCuts(name),
  alt,
  aspect: `680 / ${height}`,
})

/** The "Inside the composer" close-ups, shared by the curved and quiet layouts. */
export const NO3Y_COMPOSER = {
  background: composerShot(
    'background-tasks',
    'The composer with its background work popover open over the chips: a dev server (vp dev --filter=@acme/web) and a watch on pull request #401, beside the green #401 pill and the Monitoring pill, over the empty composer on chore/bundle-audit with Opus 5.5 High and the usage ring',
    303,
  ),
  model: composerShot(
    'model',
    'The model menu open over the composer: provider tabs with Claude selected, a model search, then Fable 5.2, Opus 5.5 checked with its reasoning at High in its row, Sonnet 5.5 and Haiku 5.5, and ten legacy models folded away',
    342,
  ),
  usage: composerShot(
    'usage',
    'The usage menu open from the ring at the composer’s bottom right: Codex with 78% of its session and 53% of its week left, Claude with 66% of its session, 42% of its week and 59% of its Fable week left, each with when it resets, and Antigravity folded to one row at 38%',
    403,
  ),
  queue: composerShot(
    'queue',
    'A follow-up queued above the composer while the agent works: "once it\'s green, split out the stripe step" in the Queued card, with promote, edit, stash and remove buttons, under the green #412 pill and a "2 subagents" pill',
    258,
  ),
  question: composerShot(
    'question',
    'An agent question in place of the composer: fix just the test, or the store too, with two options, a Submit button and a field for your own answer, on fix/cart-hydration-test',
    437,
  ),
  pullRequests: composerShot(
    'pr-pills',
    'The composer’s pull request pill in its four states: open #412 in green, draft #431 in grey, merged #186 in purple and closed #395 in red',
    166,
  ),
  dictation: composerShot(
    'dictation',
    'The composer while dictating: a white capsule with a live level meter and a blue check to finish, beside a close button, under the green #409 pill and a Babysit PR pill',
    170,
  ),
}

export const COMPOSER_COPY =
  'This long rectangle does a lot. Basically anything and everything you want starts in this box. The composer: keeping an eye on background work, subagents, pull requests, picking models, checking usage limits, queuing follow-ups, answering clarifying questions inline, and dictating locally.'
