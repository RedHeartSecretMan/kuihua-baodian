<h1 align="center">Kuihua Baodian · The Sunflower Manual</h1>

<p align="center"><b>An offline, interactive anthology of AI prompts.</b></p>

<p align="center">
  <a href="https://redheartsecretman.github.io/kuihua-baodian/">Read online</a> ·
  <a href="https://github.com/RedHeartSecretMan/kuihua-baodian">GitHub</a> ·
  <a href="README.md">简体中文</a> ·
  <a href="docs/sources.md">Sources &amp; provenance</a>
</p>

<p align="center">
  <a href="https://redheartsecretman.github.io/kuihua-baodian/"><img src="docs/preview.jpg" alt="Kuihua Baodian cover: a dark lacquer field, gold title and four volume cards" width="800"></a>
</p>

*Kuihua Baodian* is a self-contained, offline interactive anthology featuring **25 masters and 81 esoteric moves** — **67 published between 2026-09-27 and 2026-12-27**. Open from the lacquer cover, browse the four-volume Master Directory, then step through one page per master with biographies, guiding principles, and bilingual prompts ready to copy per language.

## What is inside

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://redheartsecretman.github.io/kuihua-baodian/#directory"><img src="docs/preview-zh-CN.jpg" alt="The 25-master directory with four volumes and a recent-trends board" width="100%"></a><br>
      <sub><b>Master Directory</b> · Four volumes, 25 masters and search</sub>
    </td>
    <td align="center" width="50%">
      <a href="https://redheartsecretman.github.io/kuihua-baodian/#theo"><img src="docs/preview-master.jpg" alt="Master leaf showing the move directory, bilingual prompt cards and single-line metric footers" width="100%"></a><br>
      <sub><b>Master Leaf</b> · Move directory, bilingual cards and single-line footers</sub>
    </td>
  </tr>
</table>

- **One master per page (25 leaves).** Cinnabar seal, handle and role, a one-line Xinfa (guiding principle), a two-paragraph biography, and three working principles introducing every move collected for that master.
- **81 bilingual prompts, 162 clean copy actions, and full-site language switch.** Chinese and English each copy independently with headings, lists, and inline emphasis preserved — never dragging in titles, dates, metrics, or editor's notes. A persistent `[ 中 | EN ]` toggle in the bottom bar keeps Chinese primary by default and switches the entire interface and editorial content (cover, directory, dossiers, move titles, editor's notes, book bar, search command bar, copy feedback, and tab titles) into English primary / Chinese secondary, persisted in `localStorage`. The five longest prompts fold cleanly via CSS while staying 100% copyable and searchable.
- **Four volumes and directory overview.** Organized into Engineering Delivery, Context & Verification, Product & Collaboration, and Knowledge & Expression. The Master Directory pairs the 25-entry index with five recent-practice currents and six sourced notes from Anthropic, OpenAI, Google DeepMind, Microsoft Research, Ethan Mollick, and Simon Willison.
- **Traceable sources and boundaries.** 67 cards carry a recent-window badge, all 81 show their original date, source link, and a uniform single-line public metric or explicit "no public counter" label, and 54 editor's notes document adaptations, shared credits, tool dependencies, and caveats.
- **Full-text search and deep links.** Accessible from the cover, directory, and bottom bar (or press `/`) as a single-row command bar, searching bilingual names, aliases (such as `Tibo` and `steipete`), handles, roles, creeds, notes, and both prompt bodies with highlighted snippets. Multi-move pages (≥ 2 moves, 16 total) add a horizontal move directory rail, the bottom bar keeps a `Home` button on inner pages, and `#prompt-*` deep links jump straight to any card.
- **Self-hosted offline fonts across devices and print.** Bundles `STIX Two Text` and a book-subsetted `LXGW Neo ZhiSong` WOFF2 set (~332 KB total) from the same origin with zero third-party runtime requests, keeping Latin/CJK baselines and lining numerals aligned across macOS, Windows, and Linux. The directory footer links to `licenses.html` with full licence texts and a local original-IPA-font toggle. Primary mobile actions meet 44px touch targets, and printing reveals all 27 leaves unfolded.

## The four volumes

| Volume | Masters | Moves |
| --- | --- | ---: |
| I · Engineering Delivery | Theo, steipete, DHH, Addy Osmani, Bruno Volpato, Emil Kowalski | 23 |
| II · Context & Verification | poteto, Tibo, Dex Horthy, Matt Pocock, Vox, Steve Ruiz | 21 |
| III · Product & Collaboration | Boris Cherny, Cat Wu, Thariq, Corey Ganim, David Attias, Riley Brown | 14 |
| IV · Knowledge & Expression | Andrej Karpathy, 数字生命卡兹克, Ethan Mollick, 宝玉, 歸藏, Jane Street, Alex Albert | 23 |

Each move appears in its original language alongside a reference translation. Complete source links, public snapshots, attribution notes, and usage boundaries appear in every card footer and [`docs/sources.md`](docs/sources.md).

## Quick start

No install or build step required. Open `index.html` directly, or serve the folder locally:

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173/>.

## Files

| Path | Responsibility |
| --- | --- |
| `index.html` | Generated single-file interactive book with inline styles, markup, scripts, and content |
| `src/` | SSOT JSON data (`src/data/`, including English locale `src/data/en/`), modular CSS (`src/styles/`), scripts (`src/scripts/`), and HTML template (`src/template.mjs`) |
| `fonts/` | Self-hosted `STIX Two Text` and `LXGW Neo ZhiSong` subset WOFF2 files, `charset.txt`, and licence texts |
| `licenses.html` | Font and code licence page with a toggle for local original IPA fonts (`IPAexMincho` / `IPAmjMincho`) |
| `scripts/` | Build/freshness checker (`build.mjs`), preview generator (`preview.mjs`), and font subsetter (`subset-fonts.mjs`) |
| `package.json` | Common Node 24 task scripts (`build`, `build:check`, `preview`, `test`) |
| `favicon.svg` | Lacquer-red and gold sunflower favicon echoing the cover sigil |
| `docs/architecture.md` | Source layout, leaf model, routing, search, copy logic, and publishing contracts |
| `docs/sources.md` | Complete provenance index for all 25 masters and 81 moves with snapshots and boundaries |
| `docs/preview.jpg`, `docs/preview-zh-CN.jpg`, `docs/preview-master.jpg` | Cover, directory, and master-leaf previews (1280×800) |
| `tests/lib/cdp.mjs` | Zero-dependency Chrome CDP harness shared by browser tests and preview generation |
| `tests/book.test.mjs` | Static content contract: build freshness, 27 leaves, 25 masters, 81 moves, and style constraints |
| `tests/release.test.mjs` | Release contract: version, docs, preview order, source index completeness, workflow, and licence |
| `tests/browser.test.mjs` | Optional real-Chromium regression: copy, search, alignment, single-line footers, deep links, folding, and print |
| `.github/workflows/deploy.yml` | Test, build `_site/`, and deploy to GitHub Pages |
| `CHANGELOG.md`, `VERSION` | Release notes and current version |
| `LICENSE`, `NOTICE` | Code licence and ownership boundaries for third-party prompts and editorial work |

See [`docs/architecture.md`](docs/architecture.md) for the leaf model, event flow, and publishing contracts.

## Verification

Requires Node.js 24:

```bash
node scripts/build.mjs --check
node --test tests/book.test.mjs tests/release.test.mjs
node --test tests/browser.test.mjs
git diff --check
```

The first two suites are dependency-free static tests run on every push. The browser regression uses a system Chrome with no `npm install`, skipping automatically when absent (set `CHROME_PATH` to specify one). It verifies all 162 copy round-trips, keyboard navigation and focus loops, invalid hash fallbacks, seven viewports, touch targets, and print output.

## Deploy

Pushing to `main` or dispatching the workflow publishes to <https://redheartsecretman.github.io/kuihua-baodian/>:

```bash
gh workflow run deploy.yml --ref main -R RedHeartSecretMan/kuihua-baodian
```

The workflow runs three stages:

1. **test** — checks `index.html` matches `src/`, then runs static contract and browser tests;
2. **build** — copies `index.html`, `favicon.svg`, `licenses.html`, `fonts/`, `LICENSE`, `NOTICE`, `.nojekyll`, all three previews, and `docs/sources.md` into `_site/`;
3. **deploy** — publishes through the official GitHub Pages actions.

## Sources, attribution and licence

- **Originals and translations.** English prompts are transcribed from authors' public posts, blogs, papers, or repositories with reference Chinese translations; Chinese prompts carry reference English translations. Original links and dates appear in each card footer and [`docs/sources.md`](docs/sources.md).
- **Boundaries.** This project is independent of all included authors. Authors retain rights to their original prompts; translations, biographies, editor's notes, and layout are editorial work. Confirm each author's terms before republishing or commercial use.
- **No third-party runtime assets.** The page makes no external requests for fonts, scripts, or images, loading only same-origin webfonts from `./fonts/`.

Licence scope:

- HTML structure, CSS, JavaScript, templates, build scripts, tests, and deployment configuration: [MIT](LICENSE).
- Third-party prompt texts, names, handles, and quotations remain with their authors and are excluded from MIT.
- Original editorial writing, translations, preview images, and brand marks: see [`NOTICE`](NOTICE).

## Version

The current release is **0.1.1**. See [`CHANGELOG.md`](CHANGELOG.md).
