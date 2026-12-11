/** What the quiet layout's section leads with, after "Building my agentic design system." (Dec 7 2026, Noey's own). */
export const STORY_GOAL =
  'I wanted to build a design language and system that agents could maintain, improve and use efficiently. I can leave the tedious parts to my agents so I can focus on the craft and fine details of my components and patterns.'

/** The themes card's copy (Nov 28 2026, Noey's own): the three styles, and why scaling them needed a system. */
export const STORY_INTRO = [
  'I designed no3y Code with 3 main themes/styles in mind: Glass, what I call “Basic” and something called Inlet, which is much more stylized. Creating and seeing these different UI styles was cheap, but scaling them was not.',
  'I needed a system that could maintain, improve and verify itself. Agents are very good at matching UI styles and components, which made it very easy to experiment fast with wholly customized designs. Scaling and managing was not something my agents were excelling at.',
]

/**
 * Stacked beside the themes card's tab (Nov 28 2026, Noey's copy): the goal the system is built around,
 * then its four parts.
 */
export const STORY_STEPS: readonly { heading: string; step?: number; body: string }[] = [
  {
    heading: 'Maintenance',
    body: 'Design in the past required a lot of manual work to ensure our Figma kits stayed up to date with the code. This is the part I really wanted to get right. I needed agents to keep the App ↔ Storybook ↔ Figma all in sync for me and use those components when building.',
  },
  {
    heading: 'Figma UI kit',
    step: 1,
    body: 'Used mostly by me to explore new designs and UX patterns. Agents also use Figma when I ask them to build me a screen from the app in Figma, going from code → canvas.',
  },
  {
    heading: 'Code Connect',
    step: 2,
    body: 'Select a component in Figma and you see its real React code, so agents get the right imports when they read my designs. Keeping the two in sync is simple on purpose: agents update Figma when they change a component, and a Monday report lists anything that drifted for me to approve.',
  },
  {
    heading: 'Storybook',
    step: 3,
    body: 'Every story renders the real component with the app’s own styles and themes, so Storybook can’t drift from what ships.',
  },
  {
    heading: 'Design lint',
    step: 4,
    body: 'The rules that verify and maintain my design system and UI kits. These force agents to use components correctly and to update them when necessary, in both code and Figma. Not every new design or component starts on a canvas for me anymore. Many times they start in code, and now my rules tell an agent to build that component in Figma for me.',
  },
]

/**
 * The design lint's 17 rules (`.fork/DESIGN-RULES.md` in the fork), under the Design lint step (Nov 30
 * 2026): a callout for the rules that tie every component to Storybook and Figma (B5 and B6), then the
 * three groups side by side, as the lint reports them (stacked on a phone). On the kit's fixed dark.
 */
export const LINT_GROUPS = [
  {
    id: 'A',
    title: 'Values come from tokens',
    rules: ['Raw colors', 'Raw radii', 'Off-scale spacing', 'Raw type sizes', 'Arbitrary Tailwind values'],
  },
  {
    id: 'B',
    title: 'Reuse components',
    rules: ['Restyled primitives', 'Hand-built menus and dialogs', 'Home-made status marks', 'Icons around the icon set', 'Every component has a story', 'A changed story gets its Figma check'],
  },
  {
    id: 'C',
    title: 'Theme CSS stays clean',
    rules: ['Geometry on primitives', 'Cancelled paint', 'Tokens a theme leaves undefined', 'Heavy :has()', 'Dead selectors', 'Rules restated per theme'],
  },
] as const
/** The rules shown under each group, three of each (the user wanted less shown, Nov 30 2026); the group's
    count still says how many it has. */
export const LINT_SHOWN = new Set(['A1', 'A2', 'A3', 'B2', 'B5', 'B6', 'C1', 'C3', 'C5'])
