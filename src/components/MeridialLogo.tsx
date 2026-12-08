import { useIsMobile } from '../hooks/useIsMobile'
import { TEXT } from '../sheetStyle'

const MASK = 'url(/work/invisible/onboarding/logo.svg) left center / contain no-repeat'

/** "Meridial by Invisible", in the page's ink, over the two Meridial studies. Figma `331:47671`. */
export default function MeridialLogo() {
  const isMobile = useIsMobile()
  return <div aria-hidden style={{ height: isMobile ? 40 : 48, aspectRatio: '174 / 64', background: TEXT, mask: MASK, WebkitMask: MASK }} />
}
