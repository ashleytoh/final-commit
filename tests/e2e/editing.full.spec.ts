import {
  test,
  expect,
  button,
  draft,
  panel,
  decoded,
  pdfFixture,
} from './helpers'
import { readFile } from 'node:fs/promises'
test('pointer drag, proportional corner resize and free rotation, keyboard history and order', async ({
  page: p,
}) => {
  await p.goto('/#personal')
  await button(p, 'add i love bsp').click()
  await button(p, 'add rainbow spoons').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces.length)
    .toBe(2)
  const original = (await draft(p, 'personal'))!,
    id = original.pieces[0].id
  await panel(p, 'layers')
  await button(p, 'select i love bsp').click()
  await button(p, 'transform and layer order').click()
  await button(p, 'move left').click()
  await button(p, 'front').click()
  await button(p, 'done').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces.at(-1)?.id)
    .toBe(id)
  const rect = (await p.getByTestId('artboard').boundingBox())!,
    k = rect.width / 960
  const piece = (await draft(p, 'personal'))!.pieces.at(-1)!
  const x = rect.x + piece.x * k,
    y = rect.y + piece.y * k
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + 58, y + 32, { steps: 11 })
  await p.mouse.up()
  await expect
    .poll(async () => (await draft(p, 'personal'))!.pieces.at(-1)!.x)
    .toBeGreaterThan(piece.x + 20)
  await button(p, 'undo').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))!.pieces.at(-1)!.x)
    .toBe(piece.x)
  const right = x + (piece.width * k) / 2 + 2,
    bottom = y + (piece.height * k) / 2 + 2
  await p.mouse.move(right, bottom)
  await p.mouse.down()
  await p.mouse.move(right + 32, bottom + 25, { steps: 9 })
  await p.mouse.up()
  await expect
    .poll(async () => (await draft(p, 'personal'))!.pieces.at(-1)!.width)
    .toBeGreaterThan(piece.width + 12)
  const scaled = (await draft(p, 'personal'))!.pieces.at(-1)!
  expect(scaled.width / scaled.height).toBeCloseTo(piece.width / piece.height)
  const rx = rect.x + scaled.x * k,
    ry = rect.y + (scaled.y - scaled.height / 2) * k - 26
  await p.mouse.move(rx, ry)
  await p.mouse.down()
  await p.mouse.move(rx + 65, ry + 20, { steps: 12 })
  await p.mouse.up()
  await expect
    .poll(async () =>
      Math.abs((await draft(p, 'personal'))!.pieces.at(-1)!.rotation),
    )
    .toBeGreaterThan(5)
  await button(p, 'lock selected').click()
  await expect(button(p, 'delete selected')).toBeDisabled()
  await button(p, 'unlock selected').click()
  await p.keyboard.press('Control+d')
  await expect
    .poll(async () => (await draft(p, 'personal'))!.pieces.length)
    .toBe(3)
  await p.keyboard.press('Delete')
  await p.keyboard.press('Control+z')
  await expect
    .poll(async () => (await draft(p, 'personal'))!.pieces.length)
    .toBe(3)
  await p.keyboard.press('Control+Shift+z')
  await expect
    .poll(async () => (await draft(p, 'personal'))!.pieces.length)
    .toBe(2)
  await panel(p, 'paper')
  await p.getByLabel('page format').selectOption('16:9')
  await button(p, 'charcoal background').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))!.background)
    .toBe('#35323b')
  await button(p, 'preview').click()
  expect(await decoded(p, '.clean-preview img')).toEqual([2000, 1125])
  await button(p, 'back to editing').click()
  await button(p, 'export keepsake').click()
  await p.getByLabel('export quality').selectOption('3600')
  await p.getByLabel('export format').selectOption('jpeg')
  const download = p.waitForEvent('download')
  await p.getByRole('link', { name: 'download image' }).click()
  const d = await download,
    bytes = await readFile((await d.path())!)
  expect([...bytes.subarray(0, 3)]).toEqual([255, 216, 255])
  expect(d.suggestedFilename()).toBe('final-commit-2026.jpg')
  expect(await decoded(p, '.export-image')).toEqual([3600, 2025])
})
test('scanned and vector pages, selected-page import, crop, rotation, file drops, persistence and erasure', async ({
  page: p,
}) => {
  await p.goto('/#personal')
  await expect(button(p, 'upload files')).toBeVisible()
  await p.locator('input[type=file]').setInputFiles({
    name: 'memories.pdf',
    mimeType: 'application/pdf',
    buffer: pdfFixture(),
  })
  await expect(button(p, 'import 2 pieces')).toBeEnabled()
  await button(p, 'clear selection').click()
  await p.getByLabel('import memories · p2', { exact: true }).check()
  await expect(button(p, 'import 1 piece')).toBeEnabled()
  await button(p, 'select all').click()
  await p
    .getByLabel('category for memories · p1', { exact: true })
    .selectOption('certificate')
  await p
    .locator('.import-grid article')
    .last()
    .getByRole('button', { name: 'crop & turn' })
    .click()
  await button(p, 'turn 90°').click()
  await p.getByLabel('crop left').fill('10')
  await button(p, 'import 2 pieces').click()
  await expect(button(p, 'add memories · p2')).toBeVisible()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces.length)
    .toBe(1)
  const c = (await draft(p, 'personal'))!.pieces[0]
  expect([c.x, c.y]).toEqual([480, 600])
  await button(p, 'add memories · p2').dragTo(p.getByTestId('artboard'))
  await expect
    .poll(async () => (await draft(p, 'personal'))!.pieces.length)
    .toBe(2)
  const added = (await draft(p, 'personal'))!.pieces[1]
  expect(added.width / added.height).toBeCloseTo(120 / 180, 2)
  await p
    .locator('input[type=file]')
    .setInputFiles([
      'public/assets/shared/stickers/love.webp',
      'public/assets/shared/stickers/rainbow.webp',
    ])
  await p.getByLabel('also place on canvas').check()
  await button(p, 'import 2 pieces').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))!.pieces.length)
    .toBe(4)
  await p.reload()
  await panel(p, 'layers')
  await expect(p.locator('.layer-row')).toHaveCount(4)
  await button(p, 'my scrapbook').click()
  await button(p, 'clear personal draft').click()
  await button(p, 'clear draft').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces.length)
    .toBe(0)
  const count = await p.evaluate(
    async () =>
      new Promise<number>((res) => {
        const r = indexedDB.open('final-commit-keepsakes')
        r.onsuccess = () => {
          const db = r.result,
            g = db.transaction('images').objectStore('images').count()
          g.onsuccess = () => {
            res(g.result)
            db.close()
          }
        }
      }),
  )
  expect(count).toBe(0)
})
test('exports exact layer pixels and excludes the selected handles; edge clipping and recovery', async ({
  page: p,
}) => {
  await p.goto('/#personal')
  await expect(button(p, 'upload files')).toBeVisible()
  await p.locator('input[type=file]').setInputFiles({
    name: 'swatches.pdf',
    mimeType: 'application/pdf',
    buffer: pdfFixture(),
  })
  await p.getByLabel('also place on canvas').check()
  await button(p, 'import 2 pieces').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces.length)
    .toBe(2)
  await button(p, 'export keepsake').click()
  await expect(p.getByRole('link', { name: 'download image' })).toBeVisible()
  const sample = () =>
    p.locator('.export-image').evaluate(async (el) => {
      const im = el as HTMLImageElement
      await im.decode()
      const c = document.createElement('canvas')
      c.width = im.naturalWidth
      c.height = im.naturalHeight
      const ctx = c.getContext('2d')!
      ctx.drawImage(im, 0, 0)
      return [
        [0, 0],
        [800, 1000],
      ].map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data))
    })
  expect(await sample()).toEqual([
    [248, 247, 245, 255],
    [0, 0, 255, 255],
  ])
  const original = await p
    .locator('.export-image')
    .evaluate(async (el) =>
      Array.from(
        new Uint8Array(
          await (await fetch((el as HTMLImageElement).src)).arrayBuffer(),
        ).slice(0, 8),
      ),
    )
  expect(original).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
  await button(p, 'close dialog').click()
  await button(p, 'transform and layer order').click()
  await button(p, 'back').click()
  await button(p, 'done').click()
  await button(p, 'export keepsake').click()
  await expect(p.getByRole('link', { name: 'download image' })).toBeVisible()
  const [red, green, blue, alpha] = (await sample())[1]
  expect(red).toBeGreaterThan(252)
  expect(green + blue).toBeLessThan(4)
  expect(alpha).toBe(255)
})
test('handles unsupported input, corrupt files and unavailable draft storage', async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw Error('unavailable')
      },
    }),
  )
  await p.goto('/#personal')
  await button(p, 'add rainbow spoons').click()
  await expect(
    p.getByRole('status').filter({ hasText: 'session only' }),
  ).toBeVisible()
  await p.locator('input[type=file]').setInputFiles([
    {
      name: 'bad.heic',
      mimeType: 'image/heic',
      buffer: Buffer.from('corrupt'),
    },
    { name: 'bad.xyz', mimeType: 'text/plain', buffer: Buffer.from('?') },
  ])
  await expect(p.getByRole('alert')).toContainText(
    'export the photo as JPEG or PNG',
  )
  await expect(p.getByRole('alert')).toContainText('use a JPG')
  await button(p, 'close dialog').click()
  await expect(button(p, 'duplicate selected')).toBeVisible()
})
test('retains orientation and alpha on dropped JPEG and PNG images and imports only chosen PDF pages', async ({
  page: p,
}) => {
  await p.goto('/#personal')
  await expect(button(p, 'upload files')).toBeVisible()
  const transfer = await p.evaluateHandle(async () => {
    const c = document.createElement('canvas')
    c.width = 120
    c.height = 80
    const ctx = c.getContext('2d')!
    ctx.fillStyle = 'rgb(20,190,40)'
    ctx.fillRect(0, 0, 60, 80)
    const encode = (type: string) =>
      new Promise<Blob>((res) => c.toBlob((b) => res(b!), type))
    const jpg = new Uint8Array(await (await encode('image/jpeg')).arrayBuffer())
    // EXIF IFD0 orientation = 6. This landscape JPEG displays as portrait.
    const exif = Uint8Array.from([
      255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 8, 0, 0, 0, 1, 0,
      18, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0,
    ])
    const dt = new DataTransfer()
    dt.items.add(
      new File([jpg.slice(0, 2), exif, jpg.slice(2)], 'portrait.jpg', {
        type: 'image/jpeg',
      }),
    )
    dt.items.add(
      new File([await encode('image/png')], 'cutout.png', {
        type: 'image/png',
      }),
    )
    return dt
  })
  await p.locator('.viewport').dispatchEvent('drop', { dataTransfer: transfer })
  await p.getByLabel('also place on canvas').check()
  await button(p, 'import 2 pieces').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces.length)
    .toBe(2)
  const [photo, cutout] = (await draft(p, 'personal'))!.pieces
  expect(photo.width / photo.height).toBeCloseTo(80 / 120)
  expect(cutout.width / cutout.height).toBeCloseTo(120 / 80)
  const alpha = await p.evaluate(async (id) => {
    const entry = await new Promise<{ bytes: ArrayBuffer; mime: string }>(
      (resolve, reject) => {
        const r = indexedDB.open('final-commit-keepsakes')
        r.onsuccess = () => {
          const db = r.result
          const g = db
            .transaction('images')
            .objectStore('images')
            .get('public/personal/' + id)
          g.onsuccess = () => {
            db.close()
            resolve(g.result)
          }
          g.onerror = () => reject(g.error)
        }
      },
    )
    const url = URL.createObjectURL(
        new Blob([entry.bytes], { type: entry.mime }),
      ),
      im = new Image()
    im.src = url
    await im.decode()
    const c = document.createElement('canvas')
    c.width = 120
    c.height = 80
    const ctx = c.getContext('2d')!
    ctx.drawImage(im, 0, 0)
    URL.revokeObjectURL(url)
    return ctx.getImageData(110, 40, 1, 1).data[3]
  }, cutout.assetId)
  expect(alpha).toBe(0)
  await p.locator('input[type=file]').setInputFiles({
    name: 'choose.pdf',
    mimeType: 'application/pdf',
    buffer: pdfFixture(),
  })
  await expect(button(p, 'import 2 pieces')).toBeEnabled()
  await button(p, 'clear selection').click()
  await p.getByLabel('import choose · p2', { exact: true }).check()
  await button(p, 'import 1 piece').click()
  await expect(button(p, 'add choose · p2')).toBeVisible()
  await expect(button(p, 'add choose · p1')).toHaveCount(0)
})
test('recovers an off-page piece through layers and preserves the composition across viewport changes', async ({
  page: p,
}) => {
  await p.goto('/#personal')
  await button(p, 'add rainbow spoons').click()
  const r = (await p.getByTestId('artboard').boundingBox())!,
    cy = r.y + r.height / 2
  await p.mouse.move(r.x + r.width / 2, cy)
  await p.mouse.down()
  await p.mouse.move(r.x - 75, cy, { steps: 15 })
  await p.mouse.up()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces[0].x)
    .toBeLessThan(0)
  await p.keyboard.press('Escape')
  await panel(p, 'layers')
  await button(p, 'select rainbow spoons').click()
  await button(p, 'transform and layer order').click()
  await button(p, 'centre on page').click()
  await button(p, 'done').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces[0].x)
    .toBe(480)
  const hash = async () =>
    p.locator('.export-image').evaluate(async (el) => {
      const bytes = await (
        await fetch((el as HTMLImageElement).src)
      ).arrayBuffer()
      return Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      )
    })
  await button(p, 'export keepsake').click()
  await expect(p.getByRole('link', { name: 'download image' })).toBeVisible()
  const selectedExport = await hash()
  await button(p, 'close dialog').click()
  await button(p, 'deselect').click()
  const before = await draft(p, 'personal')
  await p.setViewportSize({ width: 390, height: 844 })
  await button(p, 'zoom in').click()
  await button(p, 'pan tool').click()
  await button(p, 'fit to canvas').click()
  await button(p, 'preview').click()
  await p.locator('.clean-preview img').waitFor()
  expect(await hash()).toEqual(selectedExport)
  expect(await draft(p, 'personal')).toEqual(before)
})
test('resets the demo only after confirmation and serves every production image', async ({
  page: p,
}) => {
  await p.goto('/#demo')
  await button(p, 'add hq dinner menu').click()
  await expect.poll(async () => (await draft(p, 'demo'))?.pieces.length).toBe(8)
  await button(p, 'demo scrapbook').click()
  await button(p, 'reset demo').click()
  await button(p, 'cancel').click()
  expect((await draft(p, 'demo'))?.pieces.length).toBe(8)
  await button(p, 'demo scrapbook').click()
  await button(p, 'reset demo').click()
  await button(p, 'reset demo').click()
  await expect.poll(async () => (await draft(p, 'demo'))?.pieces.length).toBe(7)
  const sizes = await p.evaluate(async () => {
    const a = (await (await fetch('./assets/manifest.json')).json()) as {
      src: string
      thumb: string
    }[]
    const urls = a
      .flatMap((a) => [a.src, a.thumb])
      .concat(
        './assets/social.jpg',
        './assets/cover.webp',
        './assets/cover-small.webp',
      )
    return Promise.all(
      urls.map(async (src) => {
        const i = new Image()
        i.src = src
        await i.decode()
        return i.naturalWidth
      }),
    )
  })
  expect(sizes.every((w) => w > 0)).toBe(true)
})
test('renders the tabletop paper in the editor and the exported keepsake', async ({
  page: p,
}) => {
  await p.goto('/#personal')
  await panel(p, 'paper')
  await button(p, 'black wood background').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.background)
    .toBe('black-wood')
  await button(p, 'export keepsake').click()
  await expect(p.getByRole('link', { name: 'download image' })).toBeVisible()
  const tones = await p.locator('.export-image').evaluate(async (el) => {
    const im = el as HTMLImageElement
    await im.decode()
    const c = document.createElement('canvas')
    c.width = c.height = 160
    const ctx = c.getContext('2d')!
    ctx.drawImage(im, 0, 0)
    const px = ctx.getImageData(0, 0, 160, 160).data
    const tones = new Set<number>()
    for (let i = 0; i < px.length; i += 4) tones.add(px[i])
    return Array.from(tones)
  })
  expect(tones.length).toBeGreaterThan(5)
  expect(Math.max(...tones)).toBeLessThan(110)
})
test('restores an older demo draft with full scans and preserves its edits', async ({
  page: p,
}) => {
  await p.goto('/#demo')
  await button(p, 'add trio heart pose').click()
  await expect.poll(async () => (await draft(p, 'demo'))?.pieces.length).toBe(8)
  await p.evaluate(async () => {
    await new Promise<void>((yes, no) => {
      const open = indexedDB.open('final-commit-keepsakes')
      open.onsuccess = () => {
        const db = open.result,
          tx = db.transaction('drafts', 'readwrite'),
          store = tx.objectStore('drafts')
        const r = store.get('public/demo')
        r.onsuccess = () => {
          const value = r.result,
            original = value.doc.pieces[0]
          value.doc.pieces = [
            {
              ...original,
              id: 'existing-piece',
              assetId: 'photo-neon',
              kind: 'photo',
              source: './assets/demo/studies/photo-neon.webp',
              x: 345,
              y: 579,
              width: 231,
              height: 280,
              rotation: -17,
              z: 0,
            },
            {
              ...original,
              id: 'retired-piece',
              assetId: 'photo-room',
              source: './assets/demo/studies/photo-room.webp',
              z: 1,
            },
          ]
          store.put(value, 'public/demo')
        }
        tx.oncomplete = () => {
          db.close()
          yes()
        }
        tx.onabort = () => no(tx.error)
      }
    })
  })
  await p.reload()
  await panel(p, 'layers')
  await expect(p.locator('.layer-row')).toHaveCount(1)
  await button(p, 'select under the neon').click()
  await button(p, 'lock selected').click()
  await expect
    .poll(async () => (await draft(p, 'demo'))?.pieces[0].source)
    .toBe('./assets/demo/polaroids/photo-neon.webp')
  const piece = (await draft(p, 'demo'))!.pieces[0]
  expect([piece.id, piece.x, piece.y, piece.width, piece.rotation]).toEqual([
    'existing-piece',
    345,
    579,
    231,
    -17,
  ])
  expect(piece.width / piece.height).toBeCloseTo(1460 / 1810)
})
