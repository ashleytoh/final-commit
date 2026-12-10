import { readFileSync, writeFileSync } from 'node:fs'
const site = new URL(process.argv[2])
if (site.protocol !== 'https:' || site.search || site.hash)
  throw new Error('use the final HTTPS site or subdirectory URL')
if (!site.pathname.endsWith('/')) site.pathname += '/'
const path = 'dist/index.html'
const html = readFileSync(path, 'utf8').replace(
  /(<meta property="og:image" content=")[^"]+(")/,
  (_, open, close) => open + new URL('assets/social.jpg', site).href + close,
)
writeFileSync(path, html)
console.log('Updated social image for ' + site.href)
