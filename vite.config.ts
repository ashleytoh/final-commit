import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
const host =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.CF_PAGES_URL
const policy = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "connect-src 'self' blob: data:",
  "font-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwind(),
    {
      name: 'static-page-metadata',
      apply: 'build',
      transformIndexHtml(html) {
        if (host)
          html = html.replace(
            'content="./assets/social.jpg"',
            `content="${new URL('/assets/social.jpg', host.startsWith('https://') ? host : 'https://' + host)}"`,
          )
        return html.replace(
          '<head>',
          '<head><meta http-equiv="Content-Security-Policy" content="' +
            policy +
            '"/>',
        )
      },
    },
  ],
  build: { target: 'es2022' },
})
