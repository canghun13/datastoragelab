# Data Storage Lab: handover

Read this before changing anything, and update it with every finished task. Keep it short. Older history is in `docs/handover-archive-2026.md`.

## 1. Facts

| Item | Value |
|---|---|
| Live site | https://datastoragelab.com/ (GitHub Pages, branch `main`, root folder) |
| Repository | https://github.com/canghun13/datastoragelab |
| Stack | Static HTML, CSS, vanilla JavaScript. No framework, build step or dependencies |
| Audience | English, worldwide |
| Analytics | GA4 `G-Z7QV39WJ35`, once on every page |
| DNS | Cloudflare, DNS only. Four GitHub A records and `www` CNAME. Do not change |
| Contact | canghun13@naver.com |
| Maintained by | Claude since 2026-12-28 (Codex before that) |

## 2. Goals, in order

1. Search traffic.
2. Google AdSense, later. Registration is on hold by the owner's decision. Do not ask for a publisher ID or suggest applying until they bring it up.

The owner has delegated day-to-day decisions. Fix problems found along the way without asking. Ask only about money, accounts, DNS or deleting published pages.

## 3. Current state (2026-12-28)

104 public pages: 58 tools, 16 guides, 8 references, 4 comparisons, 13 hubs, 5 basic pages. Plus `404.html`.

AdSense code is not installed, because no publisher ID has been provided. `ads.txt` does not exist for the same reason.

## 4. How the site is put together

- `partials/header.html` and `partials/footer.html` are the only source for the shared layout. `node tools/sync-layout.mjs` writes them into every page as static HTML.
- The same script stamps `?v=` on CSS and JS from their contents, writes breadcrumb JSON-LD, dates `sitemap.xml` and rebuilds `llms.txt`. A page date moves only when its own content changes.
- `assets/js/components.js` only runs the menu. It must not add content or links.
- `_config.yml` keeps internal documents and scripts out of the published site.
- Each tool group has one calculation module in `assets/js/`. The calculation functions are exported and tested by `tools/qa.mjs`.

| Pages | Module |
|---|---|
| Home planner | `planner-core.mjs`, `planner.js` |
| Storage needs | `phase2-tools.mjs` |
| NAS configuration | `phase3-tools.mjs`, `raid-core.mjs` |
| Backup planning | `backup-tools.mjs` |
| Network | `network-tools.mjs` |
| Cost and power | `cost-tools.mjs` |
| Others | file with the matching name |

## 5. Before every push

```bash
git fetch && git status -sb        # must not be behind
node tools/sync-layout.mjs
node tools/qa.mjs && node tools/content-qa.mjs
```

For layout or calculator changes, also open the affected pages in a browser at 360, 390 and 1440 px and press the calculate button. After the push, check the live page.

## 6. Rules

- Never force-push or rewrite history.
- Every input on a tool must change its result.
- Test expectations in `qa.mjs` are worked out by hand, never copied from the tool's output.
- Do not pad text to reach a length. A 400-word minimum once filled 33 tools with sentences that repeated the tool name 26 times. The check now limits repeats instead.
- Prices and failure rates need a date and a linked source. Do not write that we tested a product.
- Expansion stays aggressive (owner's rule): each week look for new long-tail pages. Skip a week only when nothing passes the checks. A new page needs evidence in the owner's Search Console or Bing files, no existing page for the same question, and a search showing no strong page that already answers it.
- Judge indexing only from the coverage files the owner sends. Do not ask them to resubmit the sitemap.
- TBW ratings count host writes. A WAF above 1 is an extra safety case, never the plain answer.
- One page per question. Improve an existing page before adding a new one.

### Protected by the owner

- File: `index.html`, below the footer. Three badge links: boostdomainrating.com, sellwithboost.com, findly.tools. Do not move, restyle or remove them.

## 7. Figures to refresh

| Figure | Where | Checked |
|---|---|---|
| NAS drive price, default $45 per TB | `planner-core.mjs`, home planner form and text | 2026-12 |
| Drive price $480 for 12 TB | defaults in `cost-tools.mjs`, reserve and cost-per-TB pages | 2026-12 |
| $42 per TB examples | `compare/2-bay-vs-4-bay-nas`, `compare/nas-vs-cloud-for-family-photos`, `guides/hdd-vs-ssd-for-bulk-storage`, system budget page | 2026-12 |
| iCloud and Google plan prices | `compare/nas-vs-cloud-for-family-photos`, NAS vs cloud calculator | 2026-10 |
| Backblaze failure rates, Q2 2026 | `guides/nas-drive-replacement-planning`, reserve calculator | 2026-12 |

## 8. Decisions

| Date | Decision | Reason |
|---|---|---|
| 2026-07-30 | Static site on GitHub Pages, no dependencies | Low maintenance |
| 2026-12-28 | Header, footer and related links are static HTML | Links must work without JavaScript |
| 2026-12-28 | Mirror means mirrored pairs (RAID 1 / 10) and needs an even count | It was modeled as one drive copied N times, so 8 drives gave the space of 1 |
| 2026-12-28 | Replacement budget = drives × years ÷ replacement age | The old formula bought fewer drives for longer plans |
| 2026-12-28 | Version history has no hidden 0.55 factor | Nobody could say where it came from. Results now state "no compression" |
| 2026-12-28 | Keep all existing URLs, give overlapping pages different jobs | GitHub Pages has no real redirects, and some pages already get impressions |

Overlapping pages and their jobs: a guide explains how to decide, a tool calculates, a reference page is a lookup table.

## 9. Next

1. AdSense is on hold (section 2). When the owner restarts it: code through `sync-layout.mjs`, `ads.txt`, and Google's consent message for Europe.
2. Nine pages went to "Crawled, not indexed" between 12-19 and 12-25, all last crawled in August. Three were rewritten on 12-28 (RAID decision tool, RAID is not a backup, video editing network). Still in their old form: memory card quantity, memory card rotation, media offload time, VM and container SSD, external storage troubleshooter, USB and Thunderbolt reference. If they are still listed next time, improve these first.
3. 18 pages are "Discovered, not indexed" (21 before). Most were rewritten on 12-28, so wait for the next file before changing them again.
4. 11 hub texts still use the older, stiffer writing.
5. Baseline for the next comparison. Google, 28 days to 2026-12-26: 501 impressions, 1 click, position 38.9 (previous 28 days: 375, 3, 37.2). Bing page report of 12-28: SSD lifespan 199 impressions and 4 clicks, TB vs TiB 129 and 0, enclosure checker 80 and 3, NAS size guide 61 and 0.

### Topics checked and held

| Topic | Date | Why |
|---|---|---|
| Local AI model storage calculator | 2026-12-28 | Several dedicated calculators already exist, and only three of our searches mention it |
| Surveillance recording storage | 2026-08 | Crowded with maker and vendor calculators |

## 10. Work log

Newest first. A few lines each.

### 2026-12-28: calculators open with a result

- All 58 calculators used to open with an empty right half. `components.js` now runs the example values on load, labels the result as an example, and every tool now recalculates while you type. A new calculator gets this if its form and `.results` sit in `.tool-layout` and its example values are valid.
- Rows of fields sit closer together. Do not put a row gap back on `.field-grid` at desktop width: it repeats inside each field.
- Do not ask the owner to check pages. Check them here, at the size people use (about 1450 px wide), above and below the fold.

### 2026-12-28: cut-off drop-downs

- Unit drop-downs on the SSD pages cut "TBW" short on desktop, and ten other calculators cut long choices. Unit lists are now wider, and long lists carry `class="field wide"` to take a full row. Use it for any new drop-down with long choices. On 360 px phones a few very long choices are still shortened in the closed box; the opened list shows them in full.

### 2026-12-28: weekly review, three new pages, six stronger ones

- **What the files showed:** Bing searches cluster on SSD life, TB vs TiB, and which enclosure fits a drive, mostly as very specific questions ("1200 tbw how many years", "95tb in tib", "my ssd health is 86 percent").
- **New:** SSD Health to Remaining Life Calculator (one reading; the older Remaining Endurance Planner needs two readings and gives dates), SSD Over-Provisioning Calculator, and the guide Which Enclosure Fits My Drive.
- **Stronger:** SSD lifespan (TBW to years chart), TB vs TiB (live converter and chart), TBW converter (DWPD and PBW chart), NAS size guide (size chart), USB power (port limits), backup retention (title). The lifespan page and the guide on SSD endurance for cache, VMs and backups were rewritten in full.
- **Fixed:** the SSD lifespan calculator led with a WAF of 1.5, which counted write amplification twice. It now leads with the plain answer, and the first row uses a factor of 1.

### 2026-12-28: remaining 23 calculators checked

- Default results of all 23 were recomputed by hand. 21 were right. The NAS cache and VM planners sized only the first drive when shares were uneven, and now use the busiest one. The cache reserve now works like the lifespan calculator (÷ 0.8, not × 1.2).
- SSD result tables had bare names such as "PER 200". They now have labels and units.

### 2026-12-28: backup and SSD hubs rewritten for search

- These two pages had the most Google impressions and no clicks (148 and 147). The site showed for "how to create a backup plan" but had no steps, and the backup hub linked to only 4 of its 8 tools. It is now a seven-step guide with a template. The SSD hub opens with TBW lifespan and DWPD tables.
- Compare both pages in Search Console after two to four weeks.

### 2026-12-28: takeover, calculator fixes, content rewrite

- **Calculators fixed:** RAID and bay planner (mirrors), replacement reserve, backup retention and snapshots (daily change was multiplied by months), creator archive (counted one year instead of all), computer backup (one input did nothing), office planner (no more than four bays), network tier and shared bandwidth (overhead counted twice), DAS vs NAS (unequal copies), home planner budget ($17 per TB built in, real price about $42 to $47).
- **Two selectors now select.** The 3-2-1 generator and the local/cloud/hybrid selector ran the same code and always gave the same answer. Backup frequency and restore testing now use their inputs too.
- **Content:** 33 tool guides rewritten with tables generated by the calculators. 13 thin guides, comparisons and references rewritten with sources. New titles and descriptions on all of these.
- **AdSense preparation:** Privacy Policy covers advertising cookies and opt-out links. About and Contact rewritten. Visible "future advertisement" placeholder removed.
- **Technical:** static header and footer, all ten tool groups in the footer and on the home page, breadcrumb data, sitemap dates, `404.html`, complete `llms.txt`.
- **Leak closed:** `/handover.html`, `/site-plan.html` and `/README.html` were public web pages, because GitHub Pages converts Markdown. `_config.yml` now excludes them. The repository itself is still public.
- **Checked:** both QA scripts, 102 pages at 360, 390 and 1440 px, and every calculator run at each width, with no overflow or script errors.
