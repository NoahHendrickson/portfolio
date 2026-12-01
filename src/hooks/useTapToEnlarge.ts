import { useIsMobile } from './useIsMobile'
import { useMediaQuery } from './useMediaQuery'

/** Tap to enlarge (`TapToEnlarge`) is for touch and phone widths; a desktop keeps the shot as it is. */
export function useTapToEnlarge(): boolean {
  const isMobile = useIsMobile()
  const coarse = useMediaQuery('(pointer: coarse)')
  return isMobile || coarse
}
