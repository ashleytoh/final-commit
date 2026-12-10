# final commit.

At Bending Spoons’ First Commit 2026 hackathon in Milan, participants turned their polaroids, certificates, stickers and dinner menus into physical scrapbooks. **final commit.** brings that ritual to the browser. Pick a favourite photo, tuck it behind a corner of the certificate, and take the finished page home as a high-resolution image.

This is an unofficial community project made for fellow committers. It runs entirely in the browser. Your photos stay on your device.

![The homepage shows the original Milan scrapbook collection beside the “create my own” and “try the demo” buttons.](docs/screenshots/landing.webp)

[Run locally](#run-locally) · [Walkthrough](#walkthrough) · [Tech stack](#tech-stack) · [Project structure](#project-structure) · [Deployment](#deployment)

## Run locally

With **Node.js 22.13 or later** and npm installed, clone the repository and start Vite.

```sh
git clone https://github.com/ashleytoh/final-commit.git
cd final-commit
npm install
npm run dev
```

Open the local address printed by Vite, usually `http://127.0.0.1:5173`. The checkout includes the prepared collection. No API keys, environment variables or backend setup are required. To open an editor directly, append `/#demo` or `/#personal` to the site origin.

## Walkthrough

### 1. Choose your starting page

**Try the demo** opens an editable arrangement of the participant certificate, three polaroids and three stickers. The **19-piece library** holds 11 full polaroid scans, five stickers, the certificate, the participant pass and the HQ dinner menu. Each polaroid keeps its original white border.

**Create my own** opens a blank page with the five shared stickers. You can start with a certificate, a photo or a sticker. Switch between the two drafts using the scrapbook name at the top of the editor.

### 2. Bring in a scan

Choose **upload files** to add images or a multi-page PDF. In the example below, pages 1, 2 and 4 are selected. Marking the first page as a certificate places it in the centre of the canvas. The two photos go into the library, ready to place individually. Select **also place on canvas** to lay them down immediately.

![Import dialog showing a four-page Milan scan. The certificate and two polaroids are checked, and each page has its own category and crop control.](docs/screenshots/import-pages.webp)

Use **crop & turn** on an individual page to remove a scanner margin or correct a sideways photo. JPEG, PNG and WebP work directly. HEIC and HEIF use the device’s image decoder when available.

### 3. Arrange the pieces

Click or drag a thumbnail onto the page. Drag a piece to position it, pull a corner handle to resize it proportionally, and use the rotation handle to turn it. If a photo is tucked under the certificate, select it in **layers**. The screenshot shows the trio polaroid selected in both the list and the composition.

![Desktop editor with the seven layers listed on the left and the trio polaroid selected with resize and rotation handles.](docs/screenshots/editor-layers.webp)

The selected-piece toolbar lets you duplicate, lock or delete a piece. **Transform and layer order** also gives you precise rotation, size and stacking controls. Open **paper** to change the background or set the page shape to 4:5, 4:3, 1:1, 9:16 or 16:9. **Fit pieces to page** brings off-page items back inside the composition.

### 4. Take the page home

On a phone, **assets**, **layers** and **paper** open from the bottom bar. Tap a thumbnail to place it and return to the canvas. **Preview** shows the finished page. **Export keepsake** lets you choose PNG or JPEG and a longest edge of **2,000 px** or **3,600 px**. The default portrait PNG shown below is **1,600 × 2,000**, even on a small screen.

<p>
  <a href="docs/screenshots/mobile-library.webp"><img src="docs/screenshots/mobile-library.webp" width="270" alt="Mobile asset drawer open to the five event stickers beneath the canvas."></a>
  <a href="docs/screenshots/mobile-export.webp"><img src="docs/screenshots/mobile-export.webp" width="270" alt="Mobile export sheet with the finished scrapbook, PNG and standard quality selected, and download and share controls."></a>
</p>

Download the watermark-free image, or use **share image** on browsers that support file sharing. **Open full image** also lets phone users press and hold to save where their browser supports it.

<details>
<summary>Desktop keyboard shortcuts</summary>

| Shortcut | Action |
| --- | --- |
| Cmd/Ctrl + Z | Undo |
| Cmd/Ctrl + Shift + Z or Ctrl + Y | Redo |
| Cmd/Ctrl + D | Duplicate the selected piece |
| Delete or Backspace | Delete the unlocked selection |
| Arrow keys / Shift + arrows | Nudge by 1 / 10 logical units |
| Escape | Deselect or dismiss the open dialog |

</details>

## Tech stack

| Part | Technology | Role |
| --- | --- | --- |
| Interface | React 19, TypeScript, Tailwind CSS 4, Lucide React | Responsive editor, asset drawers, dialogs and controls |
| Canvas | Konva 10 and React Konva | Dragging, proportional resizing, rotation, shadows and stacking |
| Editor state | Zustand | Piece properties, selection and a 50-step undo/redo history |
| Imports and drafts | PDF.js, Canvas 2D, IndexedDB | Render selected PDF pages, process local images and persist draft metadata and image bytes |
| Export | Konva, Blob and File APIs, Web Share API | Render a full-resolution artboard, download it or pass it to the native share sheet |
| Build and tests | Vite 7, Vitest, Playwright | Package the static site, test editor logic and exercise Chromium and WebKit |

A piece’s position, size and rotation live in logical page coordinates. The editor scales that page to the screen. Export reads the same piece data into a separate Konva scene at the requested resolution, so the image preserves the layout and paper shadows and excludes the editing handles. [Editor state](src/store/editor.ts) · [Canvas workspace](src/components/canvas/Workspace.tsx) · [Export renderer](src/lib/export.ts)

## Project structure

```text
src/
  components/
    landing/          Homepage and collection preview
    editor/           Editor shell, mode switching and object controls
    canvas/           Artboard, selection, gestures, zoom and pan
    assets/           Library, layers, paper settings and import review
    export/           Preview, download and share sheet
  data/               Manifest loading and the initial demo arrangement
  store/              Editing operations and undo/redo
  lib/                Image and PDF processing, persistence and rendering
  types.ts            Asset, canvas piece and composition models
public/assets/        Demo scans, shared stickers, thumbnails and social preview
docs/screenshots/     Walkthrough images captured from the running application
scripts/              Scan preparation, PDF resources and social URL helpers
tests/                Vitest unit tests and Playwright end-to-end tests
dist/                 Static site generated by npm run build
```

## Build and test

```sh
npm run build
npm run preview
```

The build type-checks the project and writes `dist/`. Preview serves those production files locally, including the bundled PDF worker, fonts and image decoders.

```sh
npx playwright install chromium webkit
npm test
```

On fresh Linux CI runners, use `npx playwright install --with-deps chromium webkit` to install browser system libraries too. Use `npm run test:unit` or `npm run test:e2e` to run a single suite.

The suite covers editor history, layer order, dragging and resizing, PDF page selection, image orientation and transparency, draft restoration and PNG/JPEG export. Responsive checks run in both browser engines at five sizes from 360 × 800 to 1440 × 900. The mobile sharing tests exercise a prepared File, user activation, cancellation and the fallback. Saving to Photos through the native iOS share sheet still needs physical-device verification. [Browser test configuration](playwright.config.ts)

## Deployment

| Setting | Cloudflare Pages Free | Vercel Hobby |
| --- | --- | --- |
| Framework preset | React (Vite) | Vite |
| Root directory | Repository root | Repository root |
| Build command | `npm run build` | `npm run build` |
| Output directory | `dist` | `dist` |

Import the Git repository on either host, use a compatible Node version, apply the settings above and deploy. The build reads the site address supplied by the host for the social preview. [Cloudflare build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)

For **Cloudflare Pages direct upload**, build locally, create a Pages project and choose its hostname. Run `npm run social:url -- https://YOUR-PROJECT.pages.dev/` with that hostname to set the social image URL in the built HTML. Upload the **dist** folder and select **Deploy site**. [Cloudflare direct upload guide](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## Privacy and browser limits

- **Drafts** stay in IndexedDB on this device. Demo and personal drafts are stored separately. Use the scrapbook menu to reset the demo or clear a personal draft and its uploaded files. If storage is unavailable, editing continues in memory. Clearing browser data or ending a private session can erase a draft.
- **Imports** accept up to 48 pieces per batch, 32 pages per PDF, 60 MiB per PDF and 30 MiB per image. The image limit is 65 megapixels. Selected PDF pages render at up to 3,200 px on the longest edge. Unlock encrypted PDFs before importing.
- **Compatibility** depends on the browser for HEIC/HEIF decoding, native sharing and available export memory. Use JPEG or PNG if a HEIC file fails to decode. Serve the site over HTTPS or localhost. Use one editing tab per draft.
- **Network use** is limited to fetching the site’s static resources. Photo processing and export happen on the device. The application has no accounts, analytics or upload endpoints.

## Maintaining the event collection

Each library entry has a stable ID, category, full-size image, thumbnail and intrinsic dimensions. To add a shared sticker, put a transparent PNG or lossless WebP in `public/assets/shared/stickers/`, add a proportional thumbnail in `public/assets/thumbnails/`, and append a `"kind": "sticker"` entry with `"shared": true`. Use the existing entries as examples. Both editor modes read the same manifest. [Asset manifest](public/assets/manifest.json)

<details>
<summary>Source scans and rebuilding the collection</summary>

The project owner approved the event polaroids, participant certificate and pass for the public demo, landing cover and social thumbnail. All 11 polaroids keep the full embedded scan at its original dimensions. The source PDFs and full reference photograph stay outside the published site.

| Memorabilia | Original 11-page PDF | Expanded 17-page PDF |
| --- | --- | --- |
| HQ dinner menu | 1 | 1 |
| Additional portraits and neon-sign photo | — | 2–4 |
| Trio heart pose, including alternate scan | 2–3 | 5 |
| Duo heart pose | 4 | 6 |
| Dinner group, including alternate scan | 5 | 7 |
| Trio and duo portraits | 6–7 | 8–9 |
| Participant certificate | 8 | 10 |
| Holographic wordmark and terminal stickers | 9–10 | 11–12 |
| Large group photo | 11 | 13 |
| I ❤️ BSP, participant pass, black and rainbow infinity stickers | — | 14–17 |

Python is only needed to regenerate the prepared assets. From the repository root, supply the expanded scan and the physical scrapbook photograph. The optional original edition adds the two alternate scans.

```sh
python3 -m venv .local-test/prep
.local-test/prep/bin/pip install pymupdf pillow aggdraw
.local-test/prep/bin/python scripts/prepare_assets.py \
  "/path/to/First Commit (2).pdf" \
  "/path/to/photo_2026-12-10_17-58-41.jpg" \
  --original "/path/to/First Commit.pdf"
```

The script regenerates the library manifest, images, thumbnails, landing covers and social preview. Add new sticker recipes to the script if you want them to survive a full rebuild. The pink/brown and green/blue infinity stickers, dark-backed rainbow, rectangular black wordmark and small holographic heart still need clean front-on scans. [Asset preparation script](scripts/prepare_assets.py)

</details>
