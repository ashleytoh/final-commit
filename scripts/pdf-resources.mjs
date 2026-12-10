// PDF.js requests these resources only for pages whose encodings need them.
import { cpSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
const root = 'public/pdf-resources'
mkdirSync(root, { recursive: true })
for (const name of ['cmaps', 'standard_fonts', 'wasm', 'iccs', 'LICENSE']) {
  cpSync(join('node_modules/pdfjs-dist', name), join(root, name), {
    recursive: true,
  })
}
