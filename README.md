# final commit.

A freeform digital scrapbook for First Commit 2026 in Milan. Arrange scanned memorabilia, add your own photos, and download a watermark-free keepsake. This is an unofficial community project independent of Bending Spoons.

## Run locally

Use Node.js 22.13 or later and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. The home page links to `#demo` and `#personal`. The development server binds to loopback. In this workspace the local demo includes the original participant collection.

```sh
npm run build
npm run preview
```

The build type-checks the project and writes a standalone static site to `dist/`. Preview serves the same approved collection that visitors will receive. All fonts, photos, thumbnails, PDF decoders and workers are served locally by the site. A fresh checkout builds from the checked-in public assets. Python is only needed to reprocess the original scans.

## Using the scrapbook

- **Demo** opens with a certificate, three polaroids and three stickers. The remaining photos, menu and stickers live in the library. **Personal** opens with blank paper and five shared stickers.
- **Upload files** accepts multiple images or PDFs. The certificate prompt sets the initial category to certificate. The importer also recognises “certificate” in image filenames. Review categories, select PDF pages, turn them in 90° steps or crop their edges. The first imported certificate goes in the middle. Other imports stay in the library unless **also place on canvas** is checked.
- **Place and arrange** by clicking a thumbnail or dragging it onto the page. Move a piece with one finger or a mouse. Corner handles preserve proportions. The rotation handle allows free rotation. Selecting or dragging a piece preserves its stacking order.
- **Layers** lists pieces front to back. Select a hidden piece and open **transform and layer order** to move, resize, set an angle, reorder, or centre it. The contextual toolbar also duplicates, locks and deletes pieces.
- **Paper** offers five solid papers, a black tabletop texture from the reference photograph, a custom colour and five page ratios. Format changes scale the layout uniformly. **Fit pieces to page** brings the whole arrangement within the artboard. The workspace fit button resets viewing zoom.
- **Mobile** has a collapsible bottom library and explicit zoom controls. Use the hand tool to pan a zoomed page. Editing gestures are confined to the workspace.
- **Switch drafts** using the scrapbook name in the top bar. That menu also contains the confirmation-protected demo reset and personal draft erasure.
- **Preview** renders the finished page. **Export keepsake** prepares an actual PNG or JPEG file, with a 2,000 or 3,600 pixel longest edge. The default portrait PNG is 1,600 × 2,000. Export uses the logical artboard and clips content at its edges. Desktop downloads and mobile sharing both use this renderer.

| Shortcut | Action |
| --- | --- |
| Cmd/Ctrl + Z | Undo |
| Cmd/Ctrl + Shift + Z or Ctrl + Y | Redo |
| Cmd/Ctrl + D | Duplicate selection |
| Delete or Backspace | Delete unlocked selection |
| Escape | Deselect or dismiss the open dialog |
| Arrow keys / Shift + arrows | Move by 1 / 10 logical units |

Keyboard shortcuts yield to text fields, select controls and dialogs. History retains the last 50 composition changes and stores image references. A drag or transform creates one entry on release. Reloading restores the composition and library and starts a new undo history.

## Collections and asset preparation

Two editions were present. The supplied `First Commit (2).pdf` has 17 pages. The original `First Commit.pdf` has 11. Both editions and the physical arrangement photograph were inspected visually. The following map uses actual embedded imagery.

| Memorabilia | 11-page edition | 17-page edition |
| --- | --- | --- |
| HQ dinner menu | 1 | 1 |
| Extra group, duo and neon-sign photos | — | 2–4 |
| Trio heart pose, including alternate scan | 2–3 | 5 |
| Duo heart pose | 4 | 6 |
| Dinner group, including alternate scan | 5 | 7 |
| Trio and duo portraits | 6–7 | 8–9 |
| Participant certificate | 8 | 10 |
| Holographic FirstCommit and terminal stickers | 9–10 | 11–12 |
| Large group photo | 11 | 13 |
| I ❤️ BSP, participant pass, black infinity, rainbow infinity | — | 14–17 |

**Approved demo collection.** The project owner approved the supplied polaroids, participant certificate and pass for the public demo, cover and social thumbnail. The public and development builds use the same 19-item manifest. It includes 11 complete polaroid scans, the participant certificate, the pass, the dinner menu and five shared stickers. Personal mode starts with only those five stickers.

**Source quality.** Every demo polaroid uses the full embedded image at its source dimensions, including all four paper edges and the original white border. There is no added frame, reframing, face processing or colour treatment. The preparation script corrects document orientation, trims scanner edges from the other printed items and uses traced alpha masks and lossless WebP for the die-cut stickers. It produces proportional library thumbnails, two responsive covers and the 1,200 × 630 social image. The cover is a layered arrangement of the real trio, duo and dinner polaroids with the certificate, pass, menu and stickers. All editor pieces remain individually editable.

**Additional scans needed.** The reference photograph also shows pink/brown and green/blue infinity stickers, a dark-backed rainbow variant, a rectangular black Bending Spoons wordmark and a small holographic heart variant. The photo shows these at an angle and at low resolution. The library includes the scanned white I ❤️ BSP and rainbow infinity variants. Supply front-on scans to add the remaining variants faithfully.

To regenerate the collection from the inspected sources, run from the project root. The optional original edition adds the two alternate scans.

```sh
python3 -m venv .local-test/prep
.local-test/prep/bin/pip install pymupdf pillow aggdraw
.local-test/prep/bin/python scripts/prepare_assets.py \
  "/path/to/First Commit (2).pdf" \
  "/path/to/photo_2026-12-10_17-58-41.jpg" \
  --original "/path/to/First Commit.pdf"
```

Keep the generated assets and manifest in version control. The original PDFs and full reference photograph stay outside the deployable site.

### Adding a sticker

1. Save a clean transparent PNG or lossless WebP in `public/assets/shared/stickers/`. Preserve its intrinsic proportions and the original printed colours.
2. Put a smaller version, up to 320 pixels on its longest edge, in `public/assets/thumbnails/`.
3. Add an entry to `public/assets/manifest.json`. Use a unique stable ID and the real pixel dimensions. Both modes discover shared entries automatically.

```json
{
  "id": "my-sticker",
  "name": "my sticker",
  "kind": "sticker",
  "src": "./assets/shared/stickers/my-sticker.webp",
  "thumb": "./assets/thumbnails/my-sticker.webp",
  "width": 800,
  "height": 440,
  "shared": true
}
```

The dimensions above are an example. The original-scan prep script regenerates the manifest. Keep any new source recipes alongside it if you plan to rerun the full extraction.

## Free static deployment

### Cloudflare Pages, direct upload

1. Run `npm install` and `npm run build`.
2. In your free Cloudflare account, open **Workers & Pages → Create application → Pages → Get started → Drag and drop your files**. Choose an available project name.
3. Set the social image’s absolute URL using the actual public site address. For example, substitute your chosen hostname in `npm run social:url -- https://YOUR-PROJECT.pages.dev/`. This updates the built HTML for link-preview crawlers.
4. Drag the **dist folder** into the upload area and select **Deploy site**. Open the assigned HTTPS address and follow both home-page links. To update the site later, build again and create a new production deployment with the new `dist/`.

The site operates as static files within the hosting plan’s limits. Runtime configuration, functions, API keys, databases and billable integrations are unnecessary. [Cloudflare direct upload instructions](https://developers.cloudflare.com/pages/get-started/direct-upload/)

### Git-based hosting

Commit the source, lockfile and `public/assets/` to your own repository. Keep the source PDFs and full reference photograph outside the repository.

| Setting | Cloudflare Pages Free | Vercel Hobby |
| --- | --- | --- |
| Start | Workers & Pages → Pages → connect a Git repository | Add New → Project → import repository |
| Framework | React (Vite) | Vite |
| Root | Repository root | Repository root |
| Install | npm from package-lock | npm from package-lock |
| Build | `npm run build` | `npm run build` |
| Output | `dist` | `dist` |
| Environment variables to enter | None | None |

Choose a supported Node version, then deploy. The build picks up the platform-provided site address for the social image when available. For a manual build or subdirectory deployment, `npm run social:url -- https://your-domain.example/scrapbook/` sets the actual URL after building. Hash routes and relative asset paths support static hosting under a directory. [Cloudflare build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Vercel Hobby](https://vercel.com/docs/plans/hobby)

## Privacy, compatibility and limits

**Your photos stay on your device.** The browser handles decoding, page rendering, cropping, composition and export. IndexedDB stores metadata and encoded image bytes plus their MIME types. Demo and personal data are separate. Existing drafts resolve asset IDs against the current collection when reopened. Storage failure falls back to in-memory editing, with a visible status. Clearing browser data or ending a private session may erase drafts. A downloaded keepsake is independent of draft storage.

The application makes same-origin requests for static resources. It includes a production content security policy, self-hosted Geist, and no analytics, trackers, accounts or upload endpoints. Hosting providers may retain ordinary static request logs. Sharing an exported file invokes the destination the visitor chooses in their operating system.

- Use a modern browser with Canvas 2D, WebAssembly, modules and IndexedDB. Serve over HTTPS or localhost.
- JPEG, PNG and WebP use browser-native decoding and orientation handling. HEIC/HEIF is attempted through the device’s native decoder. Devices without a decoder receive JPEG/PNG conversion instructions.
- Per import, the limits are 48 pieces, 32 pages per PDF, 60 MiB per PDF, 30 MiB per image and 65 megapixels per image. PDF thumbnails render sequentially. Selected pages render at up to 3,200 pixels on the longest edge. Large raster images are downsampled locally. Unlock encrypted PDFs before importing.
- Native OS sharing requires file support in both Web Share APIs. The preview is generated before the final share gesture. Full-image viewing and normal downloads are available on mobile. The OS controls “Save Image”, the destination and the long-press menu.
- Large exports depend on free device memory. Standard quality uses less memory. Source resolution still sets the available detail when a small scan is enlarged.
- Keep a draft in one editing tab. Separate tabs can write to the same local draft. The application has no collaborative merge or cross-device synchronisation.

## Implementation

```text
src/
  components/landing/         responsive homepage and collection preview
  components/editor/          workspace shell, menus, accessible transform controls
  components/canvas/          Konva scene, gestures, selection, zoom and pan
  components/assets/          thumbnail library, layers, paper and import review
  components/export/          clean preview, share and download
  data/                       collection loading and curated arrangements
  store/                      Zustand editor state and bounded undo/redo
  lib/                        IndexedDB, image processing, PDF.js and rendering
  types.ts                    asset, piece and composition contracts
public/assets/                public edition, shared stickers, thumbnails and social image
scripts/                      scan preparation, local PDF resources, social URL
tests/                        Vitest logic tests and Playwright browser tests
dist/                         deployable static files
```

React 19, TypeScript, Vite 7, Tailwind CSS 4, Konva 10, React Konva, Zustand, Lucide React and PDF.js are pinned in `package.json` and `package-lock.json`. The editor and PDF parser load on demand. PDF.js uses a bundled worker and same-origin font, colour and decoding resources copied from its installed package during development and builds.

## Verification

```sh
npx playwright install chromium webkit
npm run test
```

On a fresh Linux CI machine, use `npx playwright install --with-deps chromium webkit`. The complete test command runs Vitest, builds for production and launches a temporary preview server on port 4183 for Playwright. Use `npm run test:unit` or `npm run test:e2e` for a single suite.

The verified suite contains **15 unit tests and 32 browser tests**. The responsive mode-switch, draft, export and overflow checks run in both Chromium and WebKit at 1440 × 900, 1280 × 800, 768 × 1024, 390 × 844 and 360 × 800. Detailed desktop tests cover pointer transforms, locking, history, stacking, PDF selection and cropping, EXIF orientation, PNG alpha, file drops, IndexedDB readback and erasure, PNG/JPEG encoding and layer pixels. Re-exporting at mobile width produced identical PNG bytes after deselection. Browser tests check for uncaught errors, console errors, outgoing requests to other origins and HTTP writes.

The supplied 17-page PDF was also imported in its entirety in both engines. Its certificate was exported at 1,600 × 2,000 and all 17 imported items reopened after refresh. The release check compared each published polaroid against its embedded source image, checked all four edges and dimensions, and verified that obsolete detail crops and original PDFs are absent from the build.

**Real-device checks still pending:** open the HTTPS site on an iPhone and an Android phone. Import a camera-library image, try a native HEIC on a capable device, open the OS share sheet, cancel and reopen it, and save/open the exported file in Photos or the destination app. The automated mobile tests exercise user activation, File payloads, cancellation and the full-image fallback with an instrumented share API. Hardware camera-roll writes and native share destinations require a physical-device test.
