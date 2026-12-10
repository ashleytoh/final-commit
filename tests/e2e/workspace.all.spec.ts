import {
  test,
  expect,
  button,
  closeDrawer,
  decoded,
  draft,
  panel,
} from './helpers'
test('landing, both modes, separate drafts, layer selection and sharp viewport-independent export', async ({
  page: p,
}) => {
  await p.goto('/')
  await expect(p.getByRole('heading', { level: 1 })).toHaveText(
    /one last\s*commit\./,
  )
  expect((await decoded(p, '.cover-link img'))[0]).toBeGreaterThan(300)
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true)
  expect(
    await p.evaluate(
      () => document.documentElement.scrollHeight <= innerHeight + 1,
    ),
  ).toBe(true)
  await button(p, 'about the project').click()
  await expect(p.getByText(/independent of Bending Spoons/)).toBeVisible()
  await button(p, 'close dialog').click()
  await button(p, 'enlarge scrapbook preview').click()
  expect(await decoded(p, '.expanded-cover')).toEqual([1440, 1080])
  await button(p, 'close dialog').click()
  await p.getByRole('link', { name: 'try the demo', exact: true }).click()
  await expect(
    p.getByRole('heading', { name: 'demo composition' }),
  ).toBeVisible()
  await panel(p, 'layers')
  await expect(p.locator('.layer-row')).toHaveCount(7)
  await button(p, 'select participant certificate').click()
  await expect(button(p, 'duplicate selected')).toBeVisible()
  await button(p, 'duplicate selected').click()
  await expect.poll(async () => (await draft(p, 'demo'))?.pieces.length).toBe(8)
  await button(p, 'undo').click()
  await panel(p, 'layers')
  await expect(p.locator('.layer-row')).toHaveCount(7)
  await closeDrawer(p)
  await button(p, 'demo scrapbook').click()
  await p.getByRole('link', { name: 'my scrapbook open' }).click()
  await expect(
    button(
      p,
      'start with a certificate or add a photo or sticker from your library.',
    ),
  ).toBeVisible()
  await panel(p, 'assets')
  await expect(p.locator('.asset-tile')).toHaveCount(5)
  await button(p, 'add rainbow spoons').click()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces.length)
    .toBe(1)
  await button(p, 'export keepsake').click()
  await expect(p.getByRole('link', { name: 'download image' })).toBeVisible()
  expect(await decoded(p, '.export-image')).toEqual([1600, 2000])
  await button(p, 'close dialog').click()
  await p.reload()
  await expect(p.getByRole('heading', { name: 'my composition' })).toBeVisible()
  await panel(p, 'layers')
  await expect(button(p, 'select rainbow spoons')).toBeVisible()
  await closeDrawer(p)
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true)
})
