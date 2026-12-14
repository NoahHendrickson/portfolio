import type { LandingVideo } from './projects'

/*
  Clipster (`QuickCut.tsx`, `/work/clipster`, Dec 9 2026; the app was Quick Cut until its 1.6
  releases, and the files keep that name): the page's name, copy and media, kept here so the
  words are easy to find and change. The hero's title bar reads the name (`hero-home.webp`,
  baked with `TITLE=Clipster`); the clips' show only the file.

  Media: captures of the real frontend through the app's own UI test harness (a mock Tauri
  bridge running real ffmpeg) in headless Chrome at 2x, frame-stepped on a virtual clock. The features'
  clips and still are the bare window, title bar and all, with no ground (Dec 9 2026, the user's ask;
  `capture/encode-window.sh`, `capture/window-parts.mjs`), and play the user's own Destiny 2 clip (a
  raid boss, Dec 9 2026, the user's ask; a made-up arena shooter before, whose files were
  `<name>-window.*`; these are `<name>-d2-window.*` so cached copies are skipped). Scripts in ~/.t3-fork/scratch/quickcut-page/ (README there).
*/

/** What the page calls the app. */
export const QUICK_CUT_NAME = 'Clipster'

/** The installer from the latest release (the repo is public). */
export const QUICK_CUT_DOWNLOAD = 'https://github.com/NoahHendrickson/quickcut/releases/latest/download/Clipster-Setup.exe'
export const QUICK_CUT_REPO = 'https://github.com/NoahHendrickson/quickcut'

/** The intro: the first part in full ink, the rest softer. */
export const QUICK_CUT_INTRO = {
  // The user's own words (Dec 11 2026); the first sentence is the dark part.
  text: 'Clipster is a super lightweight video player and small video editor that I made for my own personal use. I play a lot of video games, and I like to record funny moments. I just wanted something that was super easy to use and had the exact features I wanted.',
  meta: ['Side project', 'Windows', '2026'],
}

const ASSET = '/work/quick-cut'

/** Every feature's frame: the window alone, its 64 title bar over the 1528 capture (2x). */
export const QUICK_CUT_ASPECT = '2400 / 1592'

export type QuickCutStill = { src: string; srcSet: string; alt: string }

const still = (name: string, alt: string): QuickCutStill => ({
  src: `${ASSET}/${name}-d2-window.webp`,
  srcSet: `${ASSET}/${name}-d2-window-1200.webp 1200w, ${ASSET}/${name}-d2-window.webp 2400w`,
  alt,
})

const clip = (name: string, alt: string): LandingVideo => ({
  src: `${ASSET}/${name}-d2-window.mp4`,
  hevc: `${ASSET}/${name}-d2-window-hevc.mp4`,
  poster: `${ASSET}/${name}-d2-window-poster.jpg`,
  alt,
  aspect: QUICK_CUT_ASPECT,
})

/** The two captures also shown on the combined Glean + Clipster page. */
export const CLIPSTER_TRIM = {
  video: clip(
    'trim',
    'Trim opens on the seek bar of a Destiny 2 clip; both handles are dragged round a few rocket volleys on a raid boss, the selection plays, and Save trim saves it as a new video next to the original',
  ),
}

export const CLIPSTER_EDIT = {
  still: still(
    'edit',
    'Edit mode: the video over a timeline zoomed to the trim, with rows for Trim, Amplitude, Zoom, Speed (a 0.5x slow motion section), Freeze (a two-second hold) and Sounds (a boom)',
  ),
}

/**
 * The hero (Dec 9 2026, the user's ask): the app's own Home screen with no video open (the film
 * tile, "Drop a video to start" and Open video), as a bare window (title bar and all, 2400 x 1592
 * at 2x) standing on the page with a drop the page draws, no ground (`capture/hero-home.mjs`, then
 * `capture/hero-window.mjs`). It was a black player with a film icon until the same evening
 * (`hero-empty.mjs`, `hero-window.webp`, now unreferenced).
 */
export const QUICK_CUT_HERO = {
  src: `${ASSET}/hero-home.webp`,
  srcSet: `${ASSET}/hero-home-1200.webp 1200w, ${ASSET}/hero-home.webp 2400w`,
  width: 2400,
  height: 1592,
  alt: `${QUICK_CUT_NAME} with no video open: a film icon over "Drop a video to start", "Trims keep your original quality, bit for bit." and an Open video button`,
}

/**
 * Trim's timings (Dec 9 2026): Clipster's own stream-copy arguments (`buildExportArgs`, MP4 edit-list
 * path) in ffmpeg on a 2 minute 1080p60 50 Mbps H.264 recording, on the user's Mac: a 20 s cut
 * 0.14 to 0.15 s, 60 s 0.34 s; re-encoding the 20 s took 3.4 s (VideoToolbox) and 11.6 s (x264 medium).
 * Loop's length is 10% of the clip, 1 to 10 s (`defaultLoopLen`).
 */
/**
 * The features, a section each: the text (its first sentence dark, the rest softer) over one clip or
 * still, the bare window. The copy is the user's own (Dec 11 2026), lightly punctuated; each had a
 * short headline of its own (`head`) until then.
 */
export const QUICK_CUT_SECTIONS: { id: string; title: string; head?: string; text: string; media: { video: LandingVideo } | { still: QuickCutStill } }[] = [
  {
    id: 'trim',
    title: 'Trim',
    text: 'The thing I do most with clips is trim them down to the specific part. Clipster does that much faster than any of the other Windows tools I’ve used: a 20-second clip takes under a second to save.',
    media: CLIPSTER_TRIM,
  },
  {
    id: 'speed',
    title: 'Slow-mo',
    text: 'Playback speed was another common feature that I knew I wanted to have here.',
    media: {
      video: clip('slowmo', 'While the clip plays, the speed menu opens and 0.25x is picked, and a super going off on the boss plays in slow motion'),
    },
  },
  {
    id: 'loop',
    title: 'Loop',
    text: 'Loop is very cool. On occasion there’s a specific part I’m trying to look at, and I don’t necessarily want to clip and save it, so I can loop that section and watch it over and over.',
    media: {
      video: clip(
        'loop',
        'Loop is turned on as a super lands, replaying the last second and a half in yellow on the seek bar, then its start is dragged back to take in the rockets before it',
      ),
    },
  },
  {
    id: 'edit',
    title: 'Edit mode',
    text: 'I also like to upload some clips. I don’t need a full-on video editor like Premiere Pro or After Effects, so I built a pretty simple and minimal editor into Clipster.',
    media: CLIPSTER_EDIT,
  },
]
