/**
 * The scrolling home's smaller projects (`SmallProjects.tsx`), in the order the grid shows them.
 * Each has its mark in one color (`public/work/marks/`, drawn as a mask) and that color, taken off
 * the project's own page or logo. `dark` is a lighter step for the dark page, for the ones that
 * would sink into it. A project with no big section of its own on the home page goes here.
 */
export type SmallProject = {
  href: string
  title: string
  line: string
  mark: string
  color: string
  dark?: string
}

const mark = (name: string) => `/work/marks/${name}.svg`

export const SMALL_PROJECTS: SmallProject[] = [
  { href: '/work/cinnabars', title: 'Cinnabars', line: 'iOS workout tracker', mark: mark('cinnabars'), color: '#2f5bff', dark: '#6f8dff' },
  { href: '/work/clipster', title: 'Clipster', line: 'Video editor for game clips', mark: mark('clipster'), color: '#e89b00' },
  { href: '/work/dither-studio', title: 'Dither Studio', line: 'A tool for making wallpapers', mark: mark('dither-studio'), color: '#e5479b' },
  { href: '/work/cinnabar-sans', title: 'Cinnabar Interface', line: 'My own typeface', mark: mark('cinnabar-interface'), color: '#8a1650', dark: '#d4508f' },
  { href: '/work/thinking-states', title: 'Thinking States', line: 'Loading animations', mark: mark('thinking-states'), color: '#12996b', dark: '#22b883' },
  { href: '/work/noey-brand', title: 'Noey brand', line: 'Guidelines and social posts', mark: mark('noey-brand'), color: '#a322dc', dark: '#c266f0' },
  // A pixel glyph standing in for a logo, since the art has none.
  { href: '/work/pixel-art', title: 'Pixel art', line: 'Destiny 2 gear', mark: mark('pixel-art'), color: '#d8382c', dark: '#ee5a4e' },
  // The chip off the packaging's own icon strip, its line thickened to hold at this size.
  { href: '/work/nacho-box', title: 'Nacho Box', line: 'Packaging and graphic design', mark: mark('nacho-box'), color: '#6ba516' },
  // A graphics card, after the one in the infographic.
  { href: '/work/how-to-pc', title: 'How to Build a PC', line: 'Infographic poster', mark: mark('how-to-pc'), color: '#009a9a', dark: '#14b5b5' },
]
