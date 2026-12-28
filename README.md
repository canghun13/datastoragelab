# Data Storage Lab

Static site at https://datastoragelab.com/ with free storage, NAS, RAID, backup, network and SSD calculators. Plain HTML, CSS and JavaScript on GitHub Pages. No build step and no dependencies.

101 public pages: 56 tools, 15 guides, 8 references, 4 comparisons, 13 hubs and 5 basic pages, plus `404.html`.

## Working on it

Needs Node 18 or later.

```bash
node tools/serve.mjs             # local preview
node tools/sync-layout.mjs       # run after editing partials/, assets/ or any page
node tools/qa.mjs                # links, metadata, calculations
node tools/content-qa.mjs        # page content
```

`sync-layout.mjs` writes the header and footer into every page, stamps asset versions, and refreshes breadcrumbs, `sitemap.xml` and `llms.txt`. Do not edit those by hand.

Read `handover.md` before changing anything. Older records are in `docs/`.

Contact: canghun13@naver.com
