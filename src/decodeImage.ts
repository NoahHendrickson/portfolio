/** Loads and decodes an image off the main thread, ahead of it being shown (a game stop, a carousel's next slide). */
export function decodeImage(img: HTMLImageElement): Promise<void> {
  if (img.loading === 'lazy') img.loading = 'eager'
  img.decoding = 'async'
  if (img.complete && img.naturalWidth > 0) {
    return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve()
  }
  return new Promise((resolve) => {
    const done = () => {
      img.removeEventListener('load', done)
      img.removeEventListener('error', done)
      if (img.naturalWidth > 0 && typeof img.decode === 'function') {
        void img.decode().catch(() => {}).finally(resolve)
      } else {
        resolve()
      }
    }
    img.addEventListener('load', done, { once: true })
    img.addEventListener('error', done, { once: true })
  })
}
