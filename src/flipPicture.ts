/**
 * Stands in a `FlipText` string for its `picture` (Unicode's object replacement
 * character), so a picture is one position on the board like any letter. Kept out
 * of `FlipText.tsx`, since Fast Refresh wants a component file to export only components.
 */
export const PICTURE = '\uFFFC'

/** The string's words alone, for a screen reader or a measure. */
export const withoutPicture = (text: string) => text.split(PICTURE).join('')
