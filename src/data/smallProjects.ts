/** What a tile shows on hover. */
export type SmallPreview =
  /** One 3 / 2 picture, run off the tile's foot like a window. */
  | { kind: 'window'; src: string }
  /** Three pieces side by side. `phones` run off the foot, the middle one higher. */
  | { kind: 'phones' | 'cards' | 'pixels'; srcs: [string, string, string] }
  /** Thinking States' own chips, live. */
  | { kind: 'chips' }

/**
 * The scrolling home's smaller projects (`SmallProjects.tsx`), in the order the grid shows them.
 * Each has its mark in one color (`public/work/marks/`, drawn as a mask) and that color, taken off
 * the project's own page or logo. `dark` is a lighter step for the dark page, for the ones that
 * would sink into it. `preview` is what the tile shows on hover in the mark's place. A project with
 * no big section of its own on the home page goes here.
 */
export type SmallProject = {
  href: string
  title: string
  line: string
  mark: string
  color: string
  dark?: string
  preview: SmallPreview
}

const mark = (name: string) => `/work/marks/${name}.svg`
/** Small cuts of each project's own screens and art, made for these tiles. */
const cut = (name: string) => `/work/previews/${name}.webp`
const pixel = (name: string) => `/work/pixel-art/${name}.webp`

export const SMALL_PROJECTS: SmallProject[] = [
  {
    href: '/work/cinnabars',
    title: 'Cinnabars',
    line: 'iOS workout tracker',
    mark: mark('cinnabars'),
    color: '#2f5bff',
    dark: '#6f8dff',
    preview: { kind: 'phones', srcs: [cut('cinnabars-history'), cut('cinnabars-log'), cut('cinnabars-timer')] },
  },
  {
    href: '/work/clipster',
    title: 'Clipster',
    line: 'Video editor for game clips',
    mark: mark('clipster'),
    color: '#e89b00',
    preview: { kind: 'window', src: cut('clipster') },
  },
  {
    href: '/work/dither-studio',
    title: 'Dither Studio',
    line: 'A tool for making wallpapers',
    mark: mark('dither-studio'),
    color: '#e5479b',
    preview: { kind: 'window', src: cut('dither-studio') },
  },
  {
    href: '/work/cinnabar-sans',
    title: 'Cinnabar Interface',
    line: 'My own typeface',
    mark: mark('cinnabar-interface'),
    color: '#8a1650',
    dark: '#d4508f',
    preview: { kind: 'window', src: cut('cinnabar-interface') },
  },
  {
    href: '/work/thinking-states',
    title: 'Thinking States',
    line: 'Loading animations',
    mark: mark('thinking-states'),
    color: '#12996b',
    dark: '#22b883',
    preview: { kind: 'chips' },
  },
  {
    href: '/work/noey-brand',
    title: 'Noey brand',
    line: 'Guidelines and social posts',
    mark: mark('noey-brand'),
    color: '#a322dc',
    dark: '#c266f0',
    preview: { kind: 'cards', srcs: [cut('noey-brand-a'), cut('noey-brand-b'), cut('noey-brand-c')] },
  },
  // A pixel glyph standing in for a logo, since the art has none.
  {
    href: '/work/pixel-art',
    title: 'Pixel art',
    line: 'Destiny 2 gear',
    mark: mark('pixel-art'),
    color: '#d8382c',
    dark: '#ee5a4e',
    preview: { kind: 'pixels', srcs: [pixel('speaker-s-sight'), pixel('mint-retrograde'), pixel('cenotaph')] },
  },
  // The chip off the packaging's own icon strip, its line thickened to hold at this size.
  {
    href: '/work/nacho-box',
    title: 'Nacho Box',
    line: 'Packaging and graphic design',
    mark: mark('nacho-box'),
    color: '#6ba516',
    preview: { kind: 'cards', srcs: [cut('nacho-lime'), cut('nacho-original'), cut('nacho-chile')] },
  },
  // A graphics card, after the one in the infographic.
  {
    href: '/work/how-to-pc',
    title: 'How to Build a PC',
    line: 'Infographic poster',
    mark: mark('how-to-pc'),
    color: '#009a9a',
    dark: '#14b5b5',
    preview: { kind: 'window', src: cut('how-to-pc') },
  },
]
