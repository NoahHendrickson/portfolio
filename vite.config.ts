import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const FIGMA_CAPTURE_SRC = 'https://mcp.figma.com/mcp/html-to-design/capture.js'

/**
 * Loads Figma's html-to-design capture script, which backs the `/send-to-figma`
 * workflow. It's only useful against the dev server, so it's injected here rather
 * than sitting in `index.html` — that keeps a third-party script off the deployed
 * site instead of shipping it to every visitor.
 */
function figmaCapture(): Plugin {
  return {
    name: 'figma-capture-dev-only',
    apply: 'serve',
    transformIndexHtml: () => [
      { tag: 'script', attrs: { src: FIGMA_CAPTURE_SRC, async: true }, injectTo: 'head' },
    ],
  }
}

/**
 * Preloads the primary variable typeface (`CinnabarInterface-Variable-*.woff2`)
 * in the built HTML so it downloads in parallel with JS/CSS instead of waiting
 * for stylesheet parse + layout.
 */
function preloadPrimaryFont(): Plugin {
  return {
    name: 'preload-primary-font',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const font = Object.keys(ctx.bundle ?? {}).find(
          (file) => file.includes('CinnabarInterface-Variable') && file.endsWith('.woff2'),
        )
        if (!font) return []
        return [
          {
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${font}`, crossorigin: '' },
            injectTo: 'head',
          },
        ]
      },
    },
  }
}

export default defineConfig({
  plugins: [figmaCapture(), preloadPrimaryFont(), react(), tailwindcss()],
})
