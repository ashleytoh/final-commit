import { test, expect, button, panel, decoded, draft } from './helpers'
test('prepares a real file for gesture-driven share, tolerates cancellation and provides the full image fallback', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const record: object[] = []
    Object.assign(window, { shareCalls: record })
    Object.defineProperties(navigator, {
      canShare: {
        configurable: true,
        value: ({ files }: ShareData) => files?.[0] instanceof File,
      },
      share: {
        configurable: true,
        value: async ({ files }: ShareData) => {
          const f = files![0]
          record.push([
            f.name,
            f.type,
            f.size,
            navigator.userActivation.isActive,
          ])
          throw new DOMException('cancelled', 'AbortError')
        },
      },
    })
  })
  await p.goto('/#personal')
  await panel(p, 'assets')
  await button(p, 'add rainbow spoons').tap()
  await button(p, 'export keepsake').tap()
  await button(p, 'share image').tap()
  const calls = await p.evaluate(
    () =>
      (window as unknown as { shareCalls: [string, string, number, boolean][] })
        .shareCalls,
  )
  expect(calls[0].slice(0, 2)).toEqual(['final-commit-2026.png', 'image/png'])
  expect(calls[0][2]).toBeGreaterThan(2000)
  expect(calls[0][3]).toBe(true)
  await expect(p.getByRole('alert')).toHaveCount(0)
  const opened = p.waitForEvent('popup')
  await p.getByRole('link', { name: 'open full image' }).tap()
  const popup = await opened
  expect(await decoded(popup, 'img')).toEqual([1600, 2000])
  await popup.close()
  await button(p, 'close dialog').tap()
  await p.evaluate(() =>
    Object.defineProperty(navigator, 'canShare', { value: () => false }),
  )
  await button(p, 'export keepsake').tap()
  await expect(p.getByRole('link', { name: 'download image' })).toBeVisible()
  await expect(button(p, 'share image')).toHaveCount(0)
  await expect(p.getByText(/press and hold/)).toBeVisible()
})
test('moves an item with touch and offers tap-operated size and rotation controls', async ({
  page: p,
  browserName,
  context,
}) => {
  await p.goto('/#personal')
  await panel(p, 'assets')
  await button(p, 'add i love bsp').tap()
  const r = (await p.getByTestId('artboard').boundingBox())!,
    x = r.x + r.width / 2,
    y = r.y + r.height / 2
  if (browserName === 'chromium') {
    const client = await context.newCDPSession(p)
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    })
    for (let i = 1; i <= 8; i++)
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + i * 4, y: y + i * 2 }],
      })
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
    await client.detach()
  } else {
    // Playwright WebKit has native taps but no swipe injection API.
    await p.touchscreen.tap(x, y)
    await button(p, 'transform and layer order').tap()
    await button(p, 'move right').tap()
    await button(p, 'done').tap()
  }
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces[0].x)
    .toBeGreaterThan(480)
  await button(p, 'transform and layer order').tap()
  await button(p, 'enlarge piece').tap()
  await p.getByLabel('rotation angle').fill('37')
  await p.getByLabel('rotation angle').press('Enter')
  await button(p, 'done').tap()
  await expect
    .poll(async () => (await draft(p, 'personal'))?.pieces[0].rotation)
    .toBe(37)
})
