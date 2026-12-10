import { test as base, expect, type Page } from '@playwright/test'
import type { Composition, Mode } from '../../src/types'
export { expect }
export const test = base.extend<{ watch: void }>({
  watch: [
    async ({ page }, use) => {
      const failures: string[] = []
      page.on('pageerror', (e) => failures.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') failures.push(m.text())
      })
      page.on('request', (r) => {
        const url = new URL(r.url())
        if (
          (url.protocol === 'http:' || url.protocol === 'https:') &&
          (url.hostname !== '127.0.0.1' || r.method() !== 'GET')
        )
          failures.push(r.method() + ' ' + r.url())
      })
      await use()
      expect(failures).toEqual([])
    },
    { auto: true },
  ],
})
export const button = (p: Page, name: string) =>
  p.getByRole('button', { name, exact: true })
export async function panel(p: Page, name: 'assets' | 'layers' | 'paper') {
  if (
    p.viewportSize()!.width <= 760 &&
    !(await p.locator('.drawer-open').isVisible())
  )
    await p
      .locator('.mobile-panel-bar')
      .getByRole('button', { name, exact: true })
      .click()
  else await button(p, 'show ' + name).click()
}
export async function closeDrawer(p: Page) {
  if (await button(p, 'collapse drawer').isVisible())
    await button(p, 'collapse drawer').click()
}
export async function draft(
  p: Page,
  mode: Mode,
): Promise<Composition | undefined> {
  return p.evaluate(
    async (m) =>
      new Promise((res, rej) => {
        const r = indexedDB.open('final-commit-keepsakes', 1)
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction('drafts'),
            g = tx.objectStore('drafts').get('public/' + m)
          g.onsuccess = () => res(g.result?.doc)
          g.onerror = () => rej(g.error)
          tx.oncomplete = () => db.close()
        }
        r.onerror = () => rej(r.error)
      }),
    mode,
  )
}
export async function decoded(p: Page, selector: string) {
  return p.locator(selector).evaluate(async (el) => {
    const im = el as HTMLImageElement
    await im.decode()
    return [im.naturalWidth, im.naturalHeight]
  })
}
export function pdfFixture() {
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 2 /Kids [3 0 R 5 0 R] >>',
  ]
  for (const [idx, color] of [
    [4, '1 0 0'],
    [6, '0 0 1'],
  ]) {
    const stream = color + ' rg 0 0 200 120 re f\n'
    objs.push(
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 120] /Resources << >> /Contents ' +
        idx +
        ' 0 R >>',
      '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream',
    )
  }
  let body = '%PDF-1.4\n'
  const offsets = [0]
  objs.forEach((o, i) => {
    offsets.push(body.length)
    body += i + 1 + ' 0 obj\n' + o + '\nendobj\n'
  })
  const xref = body.length
  body +=
    'xref\n0 ' +
    offsets.length +
    '\n0000000000 65535 f \n' +
    offsets
      .slice(1)
      .map((n) => String(n).padStart(10, '0') + ' 00000 n \n')
      .join('') +
    'trailer\n<< /Size ' +
    offsets.length +
    ' /Root 1 0 R >>\nstartxref\n' +
    xref +
    '\n%%EOF'
  return Buffer.from(body)
}
