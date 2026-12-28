// Copies the shared header and footer into every page, stamps asset versions from
// file contents, writes breadcrumb data and refreshes sitemap dates.
// Run after editing partials/, assets/ or any page:  node tools/sync-layout.mjs
// Check only (exit 1 if anything is out of date):    node tools/sync-layout.mjs --check
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');
const site = 'https://datastoragelab.com';
const read = (path) => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
  if (entry.name === '.git' || entry.name === 'node_modules') return [];
  const path = dir ? `${dir}/${entry.name}` : entry.name;
  return entry.isDirectory() ? walk(path) : [path];
});
const git = (...args) => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };

const pages = walk('').filter((path) => path === 'index.html' || path.endsWith('/index.html')).sort();
const header = read('partials/header.html').trim();
const footer = read('partials/footer.html').trim();
const jsFiles = walk('assets/js');
const hash = (...paths) => createHash('sha256').update(paths.map(read).join('\n')).digest('hex').slice(0, 10);
// Modules import each other, so one shared version covers all of them.
const version = { css: hash('assets/css/styles.css'), js: hash(...jsFiles.sort()) };
const mainOf = (html) => (html.match(/<main\b[\s\S]*<\/main>/)?.[0] ?? '').replace(/<(p|nav) class="breadcrumb"[\s\S]*?<\/\1>/, '').replace(/\?v=[\w-]+/g, '').replace(/\s+/g, ' ');
const heading = (html) => html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim() ?? '';
const urlOf = (path) => `${site}/${path.replace(/index\.html$/, '')}`;
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const stale = [];
const save = (path, next) => { if (read(path) === next) return; stale.push(path); if (!checkOnly) writeFileSync(join(root, path), next); };

const sources = Object.fromEntries(pages.map((path) => [path, read(path)]));
const crumbs = (path) => {
  const parts = path.split('/').slice(0, -1);
  return [['Home', `${site}/`], ...parts.map((_, index) => {
    const file = `${parts.slice(0, index + 1).join('/')}/index.html`;
    return sources[file] ? [heading(sources[file]), urlOf(file)] : null;
  }).filter(Boolean)];
};

function layout(html, path) {
  let next = html
    .replace(/<div data-header>(?:(?!<main)[\s\S])*<\/div>\s*(?=<main)/, () => `<div data-header>${header}</div>\n`)
    .replace(/<div data-footer>\s*(?:<footer[\s\S]*?<\/footer>)?\s*<\/div>/, () => `<div data-footer>${footer}</div>`)
    .replace(/(\/assets\/css\/[\w-]+\.css)(?:\?v=[\w-]+)?/g, `$1?v=${version.css}`)
    .replace(/(\/assets\/js\/[\w-]+\.m?js)(?:\?v=[\w-]+)?/g, `$1?v=${version.js}`)
    .replace(/<script type="application\/ld\+json" data-breadcrumb>[\s\S]*?<\/script>\n?/, '');
  if (path !== 'index.html' && path !== '404.html') {
    const data = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs(path).map(([name, item], index) => ({ '@type': 'ListItem', position: index + 1, name, item })) };
    next = next.replace('</head>', () => `<script type="application/ld+json" data-breadcrumb>${JSON.stringify(data)}</script>\n</head>`);
  }
  return next;
}
for (const path of [...pages, '404.html']) save(path, layout(read(path), path));

// A page date moves only when its own content changes, not when shared layout does.
const old = Object.fromEntries([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)</g)].map((match) => [match[1], match[2]]));
const order = [...read('sitemap.xml').matchAll(/<loc>([^<]+)</g)].map((match) => match[1]);
const urls = pages.map((path) => [urlOf(path), path]).sort(([a], [b]) => (order.indexOf(a) + 1 || 1e9) - (order.indexOf(b) + 1 || 1e9));
const entries = urls.map(([url, path]) => {
  const committed = git('show', `HEAD:${path}`);
  const changed = mainOf(committed) !== mainOf(sources[path]);
  const date = changed ? (checkOnly ? old[url] : today) : old[url] ?? (git('log', '-1', '--format=%cs', '--', path).trim() || today);
  return `  <url><loc>${url}</loc><lastmod>${date}</lastmod></url>`;
});
save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`);

// llms.txt lists every page with its description, grouped by section.
const unescapeHtml = (text) => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const metaOf = (path) => unescapeHtml(sources[path].match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
const groups = [['Site', /^(?:[^/]+\/)?index\.html$/], ['Tool topics', /^tools\/[^/]+\/index\.html$/], ['Tools', /^tools\/[^/]+\/[^/]+\//], ['Guides', /^guides\/[^/]+\//], ['Comparisons', /^compare\/[^/]+\//], ['Reference', /^reference\/[^/]+\//]];
save('llms.txt', `# Data Storage Lab\n\n> Free, vendor-neutral calculators and guides for planning storage, NAS, RAID, backups, networks and SSD life.\n\n${groups.map(([name, pattern]) => `## ${name}\n\n${pages.filter((path) => pattern.test(path)).map((path) => `- [${heading(sources[path])}](${urlOf(path)}): ${metaOf(path)}`).join('\n')}`).join('\n\n')}\n`);

if (checkOnly && stale.length) { console.error(`Out of date (${stale.length}): ${stale.slice(0, 10).join(', ')}\nRun: node tools/sync-layout.mjs`); process.exit(1); }
console.log(checkOnly ? `Layout is in sync on ${pages.length} pages.` : `Updated ${stale.length} files across ${pages.length} pages.`);
