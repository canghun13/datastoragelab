import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { calculatePlan } from '../assets/js/planner-core.mjs';
import { calculateTool } from '../assets/js/phase2-tools.mjs';
import { calculateNasTool } from '../assets/js/phase3-tools.mjs';
import { calculateBackup, changedShare } from '../assets/js/backup-tools.mjs';
import { calculateNetwork } from '../assets/js/network-tools.mjs';
import { calculateCost } from '../assets/js/cost-tools.mjs';
import { convertUnits } from '../assets/js/unit-converter.mjs';
import { calculateHealth, calculateOverprovisioning, headline, labeledRows, calculateLifespan, calculateConverter, calculateCache, calculateVm, calculateRemaining, normalizeCapacityToGB, normalizeEnduranceToTBW, normalizeExistingWritesToTBW } from '../assets/js/ssd-endurance-tools.mjs';
import { calculateCards, calculateOffload, calculateDriveKit, calculateRotation } from '../assets/js/field-media-tools.mjs';
import { calculateCompatibility, calculateBottleneck, calculatePower, calculateTopology, calculateTroubleshooter } from '../assets/js/external-storage-tools.mjs';
import { calculateLfs, calculateArtifacts, calculateCache as calculateBuildCache, calculateRegistry, calculateRunner } from '../assets/js/developer-storage-tools.mjs';
import { calculateVacuum, calculateIndex, calculateWal, calculateBaseBackup } from '../assets/js/postgresql-storage-tools.mjs';

const root = process.cwd();
const baseUrl = 'https://datastoragelab.com';
const expected = [
  'index.html', 'tools/index.html',
  'tools/storage-needs/index.html', 'tools/storage-needs/home-storage-backup-planner/index.html', 'tools/storage-needs/annual-storage-growth-calculator/index.html', 'tools/storage-needs/creator-media-storage-planner/index.html', 'tools/storage-needs/computer-backup-storage-planner/index.html', 'tools/storage-needs/small-office-storage-planner/index.html', 'tools/storage-needs/media-library-storage-planner/index.html',
  'tools/nas-configuration/index.html', 'tools/nas-configuration/nas-bay-drive-capacity-planner/index.html', 'tools/nas-configuration/raid-capacity-calculator/index.html', 'tools/nas-configuration/raid-protection-decision-tool/index.html', 'tools/nas-configuration/nas-expansion-headroom-planner/index.html', 'tools/nas-configuration/hdd-vs-ssd-storage-planner/index.html', 'tools/nas-configuration/cmr-vs-smr-suitability-checker/index.html',
  'tools/backup-planning/index.html', 'tools/backup-planning/3-2-1-backup-plan-generator/index.html', 'tools/backup-planning/local-cloud-hybrid-backup-selector/index.html', 'tools/backup-planning/backup-retention-calculator/index.html', 'tools/backup-planning/snapshot-storage-planner/index.html', 'tools/backup-planning/offsite-backup-capacity-planner/index.html', 'tools/backup-planning/backup-frequency-selector/index.html', 'tools/backup-planning/recovery-time-estimator/index.html', 'tools/backup-planning/backup-verification-schedule-planner/index.html',
  'tools/network-performance/index.html', 'tools/network-performance/cloud-backup-transfer-time-calculator/index.html', 'tools/network-performance/local-network-transfer-time-calculator/index.html', 'tools/network-performance/backup-window-calculator/index.html', 'tools/network-performance/network-tier-selector/index.html', 'tools/network-performance/concurrent-user-bandwidth-planner/index.html', 'tools/network-performance/video-editing-network-planner/index.html',
  'tools/cost-power/index.html', 'tools/cost-power/nas-vs-cloud-five-year-cost-calculator/index.html', 'tools/cost-power/das-vs-nas-cost-calculator/index.html', 'tools/cost-power/drive-cost-per-usable-tb-calculator/index.html', 'tools/cost-power/storage-electricity-cost-calculator/index.html', 'tools/cost-power/drive-replacement-reserve-calculator/index.html', 'tools/cost-power/ups-size-runtime-calculator/index.html', 'tools/cost-power/full-storage-system-budget-planner/index.html',
  'tools/ssd-endurance/ssd-health-remaining-life-calculator/index.html', 'tools/ssd-endurance/ssd-overprovisioning-calculator/index.html', 'guides/which-enclosure-fits-my-drive/index.html',
  'tools/ssd-endurance/index.html', 'tools/ssd-endurance/ssd-endurance-lifespan-calculator/index.html', 'tools/ssd-endurance/tbw-dwpd-converter/index.html', 'tools/ssd-endurance/nas-ssd-cache-endurance-planner/index.html', 'tools/ssd-endurance/vm-container-ssd-endurance-planner/index.html', 'tools/ssd-endurance/ssd-remaining-endurance-planner/index.html',
  'tools/field-media/index.html', 'tools/field-media/memory-card-quantity-planner/index.html', 'tools/field-media/media-offload-time-planner/index.html', 'tools/field-media/field-backup-drive-planner/index.html', 'tools/field-media/memory-card-rotation-planner/index.html',
  'tools/external-storage/index.html', 'tools/external-storage/drive-enclosure-compatibility-checker/index.html', 'tools/external-storage/connection-bottleneck-planner/index.html', 'tools/external-storage/usb-power-budget-checker/index.html', 'tools/external-storage/port-topology-planner/index.html', 'tools/external-storage/performance-troubleshooter/index.html',
  'tools/developer-storage/index.html', 'tools/developer-storage/git-lfs-storage-bandwidth-planner/index.html', 'tools/developer-storage/ci-artifact-retention-planner/index.html', 'tools/developer-storage/build-cache-capacity-planner/index.html', 'tools/developer-storage/container-registry-retention-planner/index.html', 'tools/developer-storage/runner-disk-capacity-checker/index.html',
  'tools/postgresql-storage/index.html', 'tools/postgresql-storage/vacuum-full-disk-space-checker/index.html', 'tools/postgresql-storage/index-build-reindex-space-planner/index.html', 'tools/postgresql-storage/wal-retention-replication-slot-planner/index.html', 'tools/postgresql-storage/base-backup-storage-transfer-planner/index.html',
  'guides/index.html', 'guides/how-much-nas-storage-do-i-need/index.html', 'guides/raid-is-not-a-backup/index.html', 'guides/cmr-vs-smr-for-nas/index.html', 'guides/nas-drive-replacement-planning/index.html', 'guides/hdd-vs-ssd-for-bulk-storage/index.html', 'guides/backup-retention-basics/index.html', 'guides/3-2-1-backup-explained/index.html', 'guides/local-backup-vs-offsite-backup/index.html', 'guides/snapshots-vs-backups/index.html', 'guides/how-to-size-a-ups-for-a-nas/index.html', 'guides/ssd-endurance-for-nas-cache-vms-backups/index.html', 'guides/field-media-offload-verification-workflow/index.html', 'guides/how-to-plan-an-external-storage-connection/index.html', 'guides/how-to-plan-storage-for-git-lfs-ci-builds/index.html', 'guides/how-to-plan-postgresql-maintenance-storage/index.html',
  'reference/index.html', 'reference/tb-vs-tib/index.html', 'reference/storage-raid-capacity-formulas/index.html', 'reference/backup-transfer-time-bandwidth/index.html', 'reference/ups-watts-va-runtime/index.html', 'reference/field-media-copy-verification-checklist/index.html', 'reference/usb-thunderbolt-storage-path-reference/index.html', 'reference/developer-build-storage-formulas/index.html', 'reference/postgresql-maintenance-storage-formulas/index.html', 'compare/index.html', 'compare/2-bay-vs-4-bay-nas/index.html', 'compare/nas-vs-cloud-for-family-photos/index.html', 'compare/2-5gbe-vs-10gbe-for-nas/index.html', 'compare/consumer-vs-nas-vs-enterprise-ssd-endurance/index.html', 'about/index.html', 'contact/index.html', 'privacy/index.html'
];
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const near = (actual, expectedValue, label) => check(Math.abs(actual - expectedValue) < 1e-6, `${label}: expected ${expectedValue}, got ${actual}`);
const file = (path) => readFileSync(join(root, path), 'utf8');
const layoutCheck = spawnSync(process.execPath, ['tools/sync-layout.mjs', '--check'], { cwd: root, encoding: 'utf8' });
check(layoutCheck.status === 0, layoutCheck.stderr.trim());
function allFiles(dir) { return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? allFiles(join(dir, entry.name)) : [join(dir, entry.name)]); }

for (const relativePath of expected) {
  check(existsSync(join(root, relativePath)), `${relativePath}: expected public page missing`);
  const html = file(relativePath);
  check((html.match(/<header class="site-header"/g) ?? []).length === 1 && (html.match(/<footer class="site-footer"/g) ?? []).length === 1, `${relativePath}: static header or footer missing`);
  check(!/TODO|Lorem ipsum|placeholder text|href=["']#["']/i.test(html), `${relativePath}: placeholder, TODO, or empty anchor found`);
  check(!/�/.test(html), `${relativePath}: encoding replacement character found`);
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i)?.[1];
  const canonical = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1];
  check(Boolean(title) && Boolean(description) && Boolean(canonical), `${relativePath}: missing metadata`);
  check(canonical === `${baseUrl}/${relativePath === 'index.html' ? '' : relativePath.replace(/index\.html$/, '')}`, `${relativePath}: incorrect canonical`);
  check((html.match(/<h1(?:\s[^>]*)?>/gi) ?? []).length === 1, `${relativePath}: requires exactly one H1`);
  check((html.match(/googletagmanager\.com\/gtag\/js\?id=G-Z7QV39WJ35/g) ?? []).length === 1, `${relativePath}: GA4 missing or duplicated`);
  check((html.match(/gtag\('config','G-Z7QV39WJ35'\)/g) ?? []).length === 1, `${relativePath}: GA4 config missing or duplicated`);
  const ids = [...html.matchAll(/\sid=["']([^"']+)["']/g)].map((match) => match[1]); check(new Set(ids).size === ids.length, `${relativePath}: duplicate HTML id`);
  for (const match of html.matchAll(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi)) { try { JSON.parse(match[1]); } catch { check(false, `${relativePath}: invalid JSON-LD`); } }
  check(/<script\s+type=["']application\/ld\+json["']>/.test(html), `${relativePath}: JSON-LD missing`);
  for (const match of html.matchAll(/(?:href|src)=["']([^"']+)["']/gi)) { const target = match[1]; if (/^(https?:|mailto:|tel:|#|data:)/.test(target) || target.includes('#')) continue; const fileTarget = target.split('?')[0]; const diskPath = fileTarget.startsWith('/') ? (fileTarget.endsWith('/') ? join(root, fileTarget.slice(1), 'index.html') : join(root, fileTarget.slice(1))) : join(root, relativePath.includes('/') ? relativePath.slice(0, relativePath.lastIndexOf('/')) : '', fileTarget); check(existsSync(diskPath), `${relativePath}: missing internal target ${target}`); }
}
const values = (pattern) => expected.map((path) => file(path).match(pattern)?.[1]);
for (const [label, pattern] of [['title', /<title>([^<]+)<\/title>/i], ['description', /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i], ['canonical', /<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i]]) { const value = values(pattern); check(new Set(value).size === value.length, `Duplicate ${label}`); }
const sitemapUrls = [...file('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const expectedUrls = expected.map((path) => `${baseUrl}/${path === 'index.html' ? '' : path.replace(/index\.html$/, '')}`);
check(JSON.stringify([...sitemapUrls].sort()) === JSON.stringify([...expectedUrls].sort()), 'Sitemap URLs do not match public pages');
check(file('robots.txt').includes('Sitemap: https://datastoragelab.com/sitemap.xml'), 'robots.txt sitemap URL is incorrect'); check(file('CNAME').trim() === 'datastoragelab.com', 'CNAME must be datastoragelab.com');
check(/\.tool-layout\s*>\s*\*\s*\{[^}]*min-width\s*:\s*0/.test(file('assets/css/styles.css')), 'Tool layout children must allow narrow result grids');
check(/\.results\s*\{[^}]*grid-template-columns\s*:\s*minmax\(0,\s*1fr\)/.test(file('assets/css/styles.css')), 'Result grids must contain wide result content on narrow screens');
const hddSsdPlanner = file('tools/nas-configuration/hdd-vs-ssd-storage-planner/index.html');
const cmrSmrChecker = file('tools/nas-configuration/cmr-vs-smr-suitability-checker/index.html');
const nasToolCss = file('assets/css/styles.css');
const calculatorPages = expected.filter((path) => /^tools\/[^/]+\/[^/]+\/index\.html$/.test(path));
const staticFormPages = calculatorPages.filter((path) => file(path).includes('<form'));
check(hddSsdPlanner.includes('data-tool="media"') && hddSsdPlanner.includes('<th>Factor</th><th>Recommendation</th><th>Reason</th>'), 'HDD vs SSD specification table shell is incomplete');
check(/\.form-card\[data-tool="media"\]\s*\+\s*\.results\s+table\s*\{[^}]*width\s*:\s*max\(100%,\s*42rem\)[^}]*table-layout\s*:\s*fixed/.test(nasToolCss), 'HDD vs SSD mobile table must reserve readable table-wide width');
check(/data-tool="media"[^\n]*nth-child\(1\)[^}]*width\s*:\s*23%/.test(nasToolCss) && /data-tool="media"[^\n]*nth-child\(2\)[^}]*width\s*:\s*27%/.test(nasToolCss) && /data-tool="media"[^\n]*nth-child\(3\)[^}]*width\s*:\s*50%/.test(nasToolCss), 'HDD vs SSD mobile columns must retain factor, recommendation, and reason allocation');
check(/@media\s*\(min-width:\s*901px\)\s*\{[\s\S]*?\.field-grid\s*\{[^}]*align-items\s*:\s*stretch/.test(nasToolCss), 'Two-column field grids must use shared row tracks above the single-column breakpoint');
check(/\.field-grid\s*>\s*\.field\s*\{[^}]*display\s*:\s*grid[^}]*grid-template-rows\s*:\s*subgrid[^}]*grid-row\s*:\s*span\s*4/.test(nasToolCss), 'Two-column fields must span the shared label, control, helper, and error tracks');
check(/\.field-grid\s*>\s*\.field\s*>\s*:is\([^}]*\)\s*\{[^}]*grid-row\s*:\s*2/.test(nasToolCss) && /\.field-grid\s*>\s*\.field\s*>\s*\.error\s*\{[^}]*grid-row\s*:\s*4/.test(nasToolCss), 'Field controls and errors must retain their shared grid tracks');
check(staticFormPages.length === 51 && staticFormPages.every((path) => file(path).includes('class="field-grid"')), 'Every static calculator form must use the shared field-grid alignment pattern');
check(calculatorPages.length === 58 && file('assets/js/cost-tools.mjs').includes('class="field-grid"'), 'Every calculator, including runtime cost forms, must use the shared alignment pattern');
check(cmrSmrChecker.includes('data-tool="cmr"'), 'CMR vs SMR checker shell is incomplete');
check(/\.form-card\[data-tool="cmr"\]\s*\+\s*\.results\s+table\s*\{[^}]*width\s*:\s*max\(100%,\s*42rem\)[^}]*table-layout\s*:\s*fixed/.test(nasToolCss), 'CMR vs SMR mobile table must reserve readable table-wide width');
check(/data-tool="cmr"[^\n]*nth-child\(1\)[^}]*width\s*:\s*22%/.test(nasToolCss) && /data-tool="cmr"[^\n]*nth-child\(2\)[^}]*width\s*:\s*30%/.test(nasToolCss) && /data-tool="cmr"[^\n]*nth-child\(3\)[^}]*width\s*:\s*48%/.test(nasToolCss), 'CMR vs SMR mobile columns must retain area, requirement, and why allocation');
const ssdHub = '/tools/ssd-endurance/';
const ssdTools = ['ssd-endurance-lifespan-calculator','tbw-dwpd-converter','nas-ssd-cache-endurance-planner','vm-container-ssd-endurance-planner','ssd-remaining-endurance-planner'];
check(/\.ssd-unit-group\s*\{[^}]*flex-wrap:\s*wrap/.test(nasToolCss), 'SSD unit groups must wrap instead of crushing numeric input space');
check(/\.ssd-unit-group\s*>\s*input[^}]*min-width:\s*min\(100%,\s*7\.5rem\)/.test(nasToolCss), 'SSD numeric controls must retain minimum editing space');
check(!/\.ssd-unit-select,\s*\.ssd-unit-addon\s*\{[^}]*108px/.test(nasToolCss), 'SSD units must not monopolize a narrow field with a fixed 108px width');

check(file('partials/header.html').includes(`href="${ssdHub}"`), 'Header Tools menu is missing SSD Endurance');
check(file('tools/index.html').includes(`href="${ssdHub}"`), 'Tools directory is missing SSD Endurance');
check(file('guides/index.html').includes('/guides/ssd-endurance-for-nas-cache-vms-backups/'), 'Guides index is missing G11');
check(file('compare/index.html').includes('/compare/consumer-vs-nas-vs-enterprise-ssd-endurance/'), 'Comparisons index is missing C04');
const h09 = file('tools/ssd-endurance/index.html');
for (const slug of ssdTools) check(h09.includes(`/tools/ssd-endurance/${slug}/`), `H09 is missing ${slug}`);
check(h09.includes('/guides/ssd-endurance-for-nas-cache-vms-backups/') && h09.includes('/compare/consumer-vs-nas-vs-enterprise-ssd-endurance/'), 'H09 is missing its guide or comparison');
for (const slug of ssdTools) { const page = file(`tools/ssd-endurance/${slug}/index.html`); check(page.includes('data-ssd-form') && page.includes('data-ssd-results') && page.includes('data-copy-results') && page.includes('data-print-results') && page.includes('data-reset-tool'), `${slug}: SSD calculator shell or actions missing`); check(page.includes(ssdHub), `${slug}: return link to H09 missing`); }
for (const slug of ssdTools) {
  const page = file(`tools/ssd-endurance/${slug}/index.html`);
  check((page.match(/class="ssd-unit-group"/g) ?? []).length >= 3, `${slug}: compact unit input groups are missing`);
  check(!/years\s*<\/span>\s*<\/div>\s*<p[^>]*>\s*years/i.test(page), `${slug}: duplicate years suffix found`);
  check(!/>\s*(?:GB\/day|Days|Percent of rated TBW|Decimal GB)\.\s*</i.test(page), `${slug}: standalone unit helper found`);
}
const fieldHub = '/tools/field-media/';
const fieldTools = ['memory-card-quantity-planner', 'media-offload-time-planner', 'field-backup-drive-planner', 'memory-card-rotation-planner'];
check(file('partials/header.html').includes(`href="${fieldHub}"`), 'Header Tools menu is missing Field Media');
check(file('tools/index.html').includes(`href="${fieldHub}"`), 'Tools directory is missing Field Media');
check(file('guides/index.html').includes('/guides/field-media-offload-verification-workflow/'), 'Guides index is missing G12');
check(file('reference/index.html').includes('/reference/field-media-copy-verification-checklist/'), 'Reference index is missing R05');
const h10 = file('tools/field-media/index.html');
for (const slug of fieldTools) {
  check(h10.includes(`/tools/field-media/${slug}/`), `H10 is missing ${slug}`);
  const page = file(`tools/field-media/${slug}/index.html`);
  check(page.includes('data-field-media-form') && page.includes('data-field-media-results') && page.includes('data-copy-results') && page.includes('data-print-results') && page.includes('data-reset-tool'), `${slug}: field media calculator shell or actions missing`);
  check(page.includes(fieldHub), `${slug}: return link to H10 missing`);
}
check(h10.includes('/guides/field-media-offload-verification-workflow/') && h10.includes('/reference/field-media-copy-verification-checklist/'), 'H10 is missing its guide or reference');
const externalHub = '/tools/external-storage/';
const externalTools = ['drive-enclosure-compatibility-checker', 'connection-bottleneck-planner', 'usb-power-budget-checker', 'port-topology-planner', 'performance-troubleshooter'];
check(file('partials/header.html').includes(`href="${externalHub}"`), 'Header Tools menu is missing External Storage');
check(file('tools/index.html').includes(`href="${externalHub}"`), 'Tools directory is missing External Storage');
check(file('guides/index.html').includes('/guides/how-to-plan-an-external-storage-connection/'), 'Guides index is missing G13');
check(file('reference/index.html').includes('/reference/usb-thunderbolt-storage-path-reference/'), 'Reference index is missing R06');
const h11 = file('tools/external-storage/index.html');
for (const slug of externalTools) {
  check(h11.includes(`/tools/external-storage/${slug}/`), `H11 is missing ${slug}`);
  const page = file(`tools/external-storage/${slug}/index.html`);
  check(page.includes('data-external-storage-form') && page.includes('data-external-storage-results') && page.includes('data-copy-results') && page.includes('data-print-results') && page.includes('data-reset-tool'), `${slug}: external storage tool shell or actions missing`);
  check(page.includes(externalHub), `${slug}: return link to H11 missing`);
}
check(h11.includes('/guides/how-to-plan-an-external-storage-connection/') && h11.includes('/reference/usb-thunderbolt-storage-path-reference/'), 'H11 is missing its guide or reference');


const developerHub = '/tools/developer-storage/';
const developerTools = ['git-lfs-storage-bandwidth-planner', 'ci-artifact-retention-planner', 'build-cache-capacity-planner', 'container-registry-retention-planner', 'runner-disk-capacity-checker'];
check(file('partials/header.html').includes(`href="${developerHub}"`), 'Header Tools menu is missing Developer Build Storage');
check(file('tools/index.html').includes(`href="${developerHub}"`), 'Tools directory is missing Developer Build Storage');
check(file('guides/index.html').includes('/guides/how-to-plan-storage-for-git-lfs-ci-builds/'), 'Guides index is missing G14');
check(file('reference/index.html').includes('/reference/developer-build-storage-formulas/'), 'Reference index is missing R07');
const h12 = file('tools/developer-storage/index.html');
for (const slug of developerTools) {
  check(h12.includes(`/tools/developer-storage/${slug}/`), `H12 is missing ${slug}`);
  const page = file(`tools/developer-storage/${slug}/index.html`);
  check(page.includes('data-developer-storage-form') && page.includes('data-developer-storage-results') && page.includes('data-copy-results') && page.includes('data-print-results') && page.includes('data-reset-tool'), `${slug}: developer storage tool shell or actions missing`);
  check(page.includes(developerHub), `${slug}: return link to H12 missing`);
}
check(h12.includes('/guides/how-to-plan-storage-for-git-lfs-ci-builds/') && h12.includes('/reference/developer-build-storage-formulas/'), 'H12 is missing its guide or reference');

const postgresqlHub = '/tools/postgresql-storage/';
const postgresqlTools = ['vacuum-full-disk-space-checker', 'index-build-reindex-space-planner', 'wal-retention-replication-slot-planner', 'base-backup-storage-transfer-planner'];
check(file('partials/header.html').includes(`href="${postgresqlHub}"`), 'Header Tools menu is missing PostgreSQL Maintenance Storage');
check(file('tools/index.html').includes(`href="${postgresqlHub}"`), 'Tools directory is missing PostgreSQL Maintenance Storage');
check(file('guides/index.html').includes('/guides/how-to-plan-postgresql-maintenance-storage/'), 'Guides index is missing G15');
check(file('reference/index.html').includes('/reference/postgresql-maintenance-storage-formulas/'), 'Reference index is missing R08');
const h13 = file('tools/postgresql-storage/index.html');
for (const slug of postgresqlTools) {
  check(h13.includes(`/tools/postgresql-storage/${slug}/`), `H13 is missing ${slug}`);
  const page = file(`tools/postgresql-storage/${slug}/index.html`);
  check(page.includes('data-postgresql-storage-form') && page.includes('data-postgresql-storage-results') && page.includes('data-copy-results') && page.includes('data-print-results') && page.includes('data-reset-tool'), `${slug}: PostgreSQL tool shell or actions missing`);
  check(page.includes(postgresqlHub), `${slug}: return link to H13 missing`);
}
check(h13.includes('/guides/how-to-plan-postgresql-maintenance-storage/') && h13.includes('/reference/postgresql-maintenance-storage-formulas/'), 'H13 is missing its guide or reference');

const cachePage = file('tools/ssd-endurance/nas-ssd-cache-endurance-planner/index.html');
check(cachePage.includes('data-mode-field="measured"') && cachePage.includes('data-mode-field="estimated"') && cachePage.includes('Measured cache host writes') && cachePage.includes('Estimated NAS ingest'), 'Cache planner mode controls are incomplete');
for (const jsPath of allFiles(join(root, 'assets', 'js')).filter((path) => /\.m?js$/.test(path))) { const result = spawnSync(process.execPath, ['--check', jsPath], { encoding: 'utf8' }); check(result.status === 0, `JavaScript syntax error in ${relative(root, jsPath)}: ${result.stderr}`); }
const baseInput = { dataSize: 4, growthRate: 20, years: 5, devices: 3, users: 2, importantData: 85, retention: 'balanced', localCopies: '1', offsite: 'yes', tolerance: 'single', budget: 'balanced', uploadMbps: 20, lanMbps: '1000', headroom: 25 };
check(calculatePlan(baseInput).plan?.usableTb > 4, 'Phase 1 normal household calculation failed'); const pricedPlan = calculatePlan({ ...baseInput, pricePerTb: 45 }).plan;
near(pricedPlan.budget.low, 2490, 'Planner budget: 800 + (24 + 13.536) x 45');
check(calculatePlan({ ...baseInput, pricePerTb: '' }).errors.pricePerTb && calculatePlan({ ...baseInput, pricePerTb: 0 }).errors.pricePerTb, 'Planner accepted an empty or zero drive price');
check(calculatePlan({ ...baseInput, dataSize: -1 }).errors.dataSize, 'Phase 1 invalid input validation failed');
const cases = [
  ['growth', { current: 4, rate: 20, years: 5, headroom: 25, method: 'percent', amount: 0 }], ['growth', { current: .01, rate: 0, years: 1, headroom: 0, method: 'amount', amount: 0 }], ['growth', { current: 1000, rate: 50, years: 10, headroom: 50, method: 'percent', amount: 0 }],
  ['creator', { current: 120, work: 30, rate: 15, years: 5, headroom: 25, copies: 2, mode: 'video' }], ['creator', { current: 1, work: 1, rate: 0, years: 1, headroom: 0, copies: 1, mode: 'photo' }], ['creator', { current: 500, work: 100, rate: 30, years: 10, headroom: 50, copies: 3, mode: 'video' }],
  ['backup', { current: .8, work: 3, rate: 8, years: 3, retention: 12, headroom: 30 }], ['backup', { current: .01, work: 1, rate: 0, years: 1, retention: 1, headroom: 0 }], ['backup', { current: 10, work: 20, rate: 20, years: 5, retention: 36, headroom: 50 }],
  ['office', { current: 8, work: 10, concurrent: 5, rate: 20, years: 5, headroom: 30 }], ['office', { current: .01, work: 1, concurrent: 1, rate: 0, years: 1, headroom: 0 }], ['office', { current: 100, work: 50, concurrent: 20, rate: 50, years: 10, headroom: 50 }],
  ['media', { current: 3500, work: 600, rate: 0, years: 5, headroom: 25, copies: 2 }], ['media', { current: 1, work: 0, rate: 0, years: 1, headroom: 0, copies: 1 }], ['media', { current: 50000, work: 5000, rate: 0, years: 10, headroom: 50, copies: 3 }]
];
for (const [kind, input] of cases) check(calculateTool(kind, input).result, `${kind}: valid calculation failed`);
for (const kind of ['growth','creator','backup','office','media']) check(Object.keys(calculateTool(kind, { current: -1, rate: 0, years: 1, headroom: 0, work: 1, retention: 1, copies: 1, concurrent: 1 }).errors).length, `${kind}: invalid input was accepted`);
const nasCases = [
  ['bay',{required:16,headroom:25,ceiling:24,protection:'single'}],['bay',{required:1,headroom:0,ceiling:4,protection:'mirror'}],['bay',{required:100,headroom:50,ceiling:100,protection:'dual'}],
  ['raid',{layout:'mirror',drives:2,drive:8}],['raid',{layout:'single',drives:4,drive:12}],['raid',{layout:'dual',drives:6,drive:20}],
  ['protection',{drives:2,need:'capacity',backup:'yes'}],['protection',{drives:4,need:'availability',backup:'no'}],['protection',{drives:8,need:'capacity',backup:'yes'}],
  ['expansion',{current:12,rate:20,usable:24,free:1,drive:12}],['expansion',{current:.1,rate:0,usable:10,free:0,drive:4}],['expansion',{current:50,rate:50,usable:100,free:4,drive:24}],
  ['media',{capacity:20,active:20,performance:'balanced',noise:'moderate',budget:'balanced'}],['media',{capacity:1,active:100,performance:'high',noise:'low',budget:'flexible'}],['media',{capacity:100,active:1,performance:'low',noise:'high',budget:'limited'}],
  ['cmr',{array:'yes',writes:'high',rebuild:'important',docs:'yes'}],['cmr',{array:'no',writes:'low',rebuild:'not-important',docs:'yes'}],['cmr',{array:'no',writes:'low',rebuild:'not-important',docs:'no'}]
];
for (const [kind,input] of nasCases) check(calculateNasTool(kind,input).result, `${kind}: Phase 3 valid calculation failed`);
for (const kind of ['bay','raid','expansion','media']) check(Object.keys(calculateNasTool(kind,{required:-1,current:-1,rate:-1,years:1,headroom:0,ceiling:1,drives:1,drive:1,capacity:-1,active:1,free:0,usable:1,work:1,layout:'mirror',protection:'single',need:'capacity',backup:'yes',performance:'low',noise:'low',budget:'limited',array:'yes',writes:'low',rebuild:'important',docs:'yes'}).errors).length, `${kind}: Phase 3 invalid input was accepted`);
const backupCases = {
  topology: { data: 4, rate: 5, period: 12, copies: 1, separate: 'yes', offsite: 'no' },
  architecture: { data: 4, rate: 5, period: 12, download: 300, deadline: 24, site: 'yes' },
  retention: { data: 4, rate: 1, daily: 14, weekly: 8, monthly: 12, copies: 2 },
  snapshot: { data: 4, rate: 1, period: 30, capacity: 8 },
  offsite: { data: 4, rate: 5, period: 12, copies: 2, upload: 40 },
  frequency: { data: 4, rate: 1, period: 24, speed: 100 },
  verify: { data: 4, period: 90, copies: 2, speed: 400 },
  recovery: { data: 4, speed: 100, period: 60 }
};
for (const [kind, input] of Object.entries(backupCases)) {
  check(calculateBackup(kind, input).result, `${kind}: backup calculation failed`);
  for (const name of Object.keys(input)) for (const bad of [undefined, '', 'x', -1]) {
    const output = calculateBackup(kind, { ...input, [name]: bad });
    check(output.errors[name] && !output.result, `${kind}.${name}: invalid ${String(bad)} was accepted`);
  }
}
const backup = (kind, changes = {}) => calculateBackup(kind, { ...backupCases[kind], ...changes }).result;
// Expected values below were worked out by hand, not copied from the tool.
check(backup('topology').metrics[1][1] === '6.40 TB' && backup('topology').title.startsWith('2 gaps'), '3-2-1: 4 TB + 12 x 0.2 TB, two gaps');
check(backup('topology', { copies: 2, offsite: 'yes' }).title === 'This plan meets 3-2-1', '3-2-1: complete plan');
check(backup('topology', { copies: 0, separate: 'yes', offsite: 'yes' }).title.startsWith('3 gaps'), '3-2-1: no backup cannot satisfy any part');
check(backup('architecture').metrics[0][1] === 'Hybrid', 'Architecture: 37 h download misses 24 h');
check(backup('architecture', { deadline: 48 }).metrics[0][1] === 'Cloud', 'Architecture: 37 h download fits 48 h');
check(backup('architecture', { site: 'no' }).metrics[0][1] === 'Local', 'Architecture: replaceable data stays local');
near(changedShare(1, 1), 0.01, 'Changed share, one day'); near(changedShare(1, 2), 0.0199, 'Changed share, two days'); near(changedShare(100, 5), 1, 'Changed share cap');
check(backup('retention', { daily: 10, weekly: 0, monthly: 0 }).metrics[1][1] === '0.40 TB', 'Retention: 10 days x 40 GB');
check(backup('retention', { daily: 10, weekly: 0, monthly: 0 }).metrics[2][1] === '8.80 TB', 'Retention: copies multiply the total');
check(backup('snapshot').metrics[0][1] === '1.20 TB' && backup('snapshot').metrics[2][1] === '60 days', 'Snapshot: 30 x 40 GB, 2.4 TB of room under 80%');
check(calculateBackup('snapshot', { ...backupCases.snapshot, capacity: 3 }).errors.capacity, 'Snapshot: volume smaller than its data');
check(backup('offsite').metrics[1][1] === '12.8 TB' && backup('offsite').metrics[2][1] === '11.6 days', 'Offsite: 32,000,000 Mb at 32 Mbps');
check(backup('frequency').metrics[0][1] === 'Every 12 hours', 'Frequency: a daily job plus its run time exceeds 24 h');
check(backup('frequency', { rate: 100, speed: 1 }).title === 'This link cannot meet that limit', 'Frequency: impossible link');
check(backup('verify').title === 'Test one destination every 45 days', 'Verify: 90 days over two destinations');
check(backup('recovery', { data: 1, speed: 800 }).title === 'Allow about 3.8 hours to recover', 'Recovery: 2.78 h + 1 h');
const raidUsable = (layout, drives) => calculateNasTool('raid', { layout, drives, drive: 12 }).result?.metrics[1][1];
check(raidUsable('mirror', 2) === '12.0 TB' && raidUsable('mirror', 4) === '24.0 TB' && raidUsable('mirror', 8) === '48.0 TB', 'Mirrored pairs must use half the drives');
check(calculateNasTool('raid', { layout: 'mirror', drives: 3, drive: 12 }).errors.drives, 'Mirrored pairs need an even count');
check(raidUsable('single', 4) === '12.0 TB' && raidUsable('dual', 6) === '24.0 TB', 'Parity overhead');
const bays = (required, headroom, protection) => calculateNasTool('bay', { required, headroom, ceiling: 24, protection }).result.rows;
check(bays(16, 25, 'mirror')[1][1] === '10 TB drives' && bays(16, 25, 'single')[1][1] === '7 TB drives', 'Bay planner: 20 TB target');
check(bays(10, 10, 'mirror')[0][1] === '11 TB drives', 'Bay planner must not round 11.000000000000002 up to 12');
check(calculateNasTool('protection', { drives: 1, need: 'capacity', backup: 'yes' }).errors.drives, 'One drive cannot be protected');
const archive = calculateTool('creator', { current: 100, work: 10, rate: 10, years: 3, headroom: 0, copies: 1, mode: 'video' }).result.metrics[1][1];
check(archive === '3.31 TB', `Creator archive must add every year (1 + 1.1 + 1.21), got ${archive}`);
const versions = calculateTool('backup', { current: 1, work: 2, rate: 5, growth: 0, years: 3, retention: 10, headroom: 0 }).result.metrics;
check(versions[1][1] === '1.00 TB', 'Computer backup: 2 TB x 5% x 10 months');
check(calculateTool('office', { current: 40, work: 40, concurrent: 10, rate: 20, years: 5, headroom: 30 }).result.title === 'Specify 8 bays with 22 TB minimum drives', 'Office: 129.4 TB over six data drives');
const tierOf = (perUser, storage, efficiency = 80) => calculateNetwork('tier', { data: 1, users: 1, perUser, storage, efficiency }).result.metrics[2][1];
check(tierOf(800, 9000) === '1GbE' && tierOf(801, 9000) === '2.5GbE' && tierOf(9000, 1600) === '2.5GbE' && tierOf(8001, 20000) === '25GbE', 'Network tier: overhead counted once and capped by storage');
const replacements = (years, age) => calculateCost('reserve', { a: 4, b: 100, c: 0, d: years, e: 0, f: age }).result.rows[1][1];
check(replacements(5, 5) === 4 && replacements(10, 5) === 8 && replacements(1, 5) === 1, 'Replacement count must grow with the horizon');
const networkTools = [
  ['cloud transfer', 'cloud', { data: 4, upload: 40, download: 300, efficiency: 75, throttle: 0, active: 12 }],
  ['local transfer', 'local', { data: 2, link: 1000, source: 900, destination: 800, efficiency: 80 }],
  ['backup window', 'window', { data: .25, window: 8, source: 800, destination: 700, link: 1000, overhead: 20 }],
  ['network tier', 'tier', { data: 4, users: 2, perUser: 600, storage: 2000, efficiency: 80 }],
  ['concurrent bandwidth', 'concurrent', { data: 6, users: 8, ratio: 50, perUser: 250, uplink: 2500, efficiency: 80 }],
  ['video editing', 'video', { data: 3, bitrate: 400, streams: 2, editors: 2, storage: 3000, headroom: 30 }]
];
for (const [label, kind, input] of networkTools) {
  for (const variation of [input, { ...input, data: .01 }, { ...input, data: 1000 }]) check(calculateNetwork(kind, variation).result, `${label}: Phase 5 valid calculation failed`);
  check(Object.keys(calculateNetwork(kind, { ...input, data: -1, upload: 0, link: 0, window: 0 }).errors).length, `${label}: Phase 5 invalid input was accepted`);
  for (const name of Object.keys(input)) {
    for (const value of ['', ' ', null, undefined, NaN, Infinity, -Infinity, -1]) {
      const output = calculateNetwork(kind, { ...input, [name]: value });
      check(Boolean(output.errors[name]) && !output.result, `${label}: ${name} invalid ${String(value)} was accepted`);
    }
  }
}
const cloudDefaults = networkTools[0][2];
const cloudExpected = calculateNetwork('cloud', cloudDefaults).result;
check(cloudExpected.title === 'Initial upload: 12.3 days', 'Cloud default continuous upload changed');
check(cloudExpected.metrics[2][1] === '24.7 days', 'Cloud default scheduled upload changed');
check(cloudExpected.rows[1][1] === '39.5 hours', 'Cloud default restore changed');
check(calculateNetwork('cloud', { ...cloudDefaults, throttle: 10 }).result.title === 'Initial upload: 37.0 days', 'Cloud throttle regression');
check(calculateNetwork('cloud', { ...cloudDefaults, active: 24 }).result.metrics[2][1] === '12.3 days', 'Cloud 24-hour schedule regression');
const costTools=[['nascloud',{a:900,b:1200,c:180,d:45,e:250}],['dasnas',{a:300,b:700,c:1400,d:2,e:250}],['drive',{a:220,b:12,c:4,d:1,e:10}],['electricity',{a:75,b:42,c:8,d:.18,e:5}],['reserve',{a:4,b:220,c:2,d:10,e:20,f:5}],['ups',{a:120,b:30,c:.7,d:15,e:80}],['budget',{a:900,b:1000,c:500,d:450,e:240}]];
for(const [kind,input] of costTools){for(const value of [input,{...input,a:1},{...input,a:10000}])check(calculateCost(kind,value).result,`${kind}: final cost calculation failed`);check(Object.keys(calculateCost(kind,{...input,a:-1}).errors).length,`${kind}: invalid cost input was accepted`);}
const zeroCostInputs={nascloud:{a:0,b:1200,c:180,d:45,e:250},dasnas:{a:300,b:700,c:1400,d:0,e:250},drive:{a:220,b:0,c:4,d:1,e:10},electricity:{a:0,b:0,c:8,d:.18,e:5},reserve:{a:4,b:220,c:2,d:0,e:20,f:5},ups:{a:120,b:30,c:0,d:15,e:80},budget:{a:0,b:0,c:0,d:0,e:240}};
for(const [kind,input] of Object.entries(zeroCostInputs))check(Object.keys(calculateCost(kind,input).errors).length,`${kind}: required zero cost input was accepted`);
for(const [kind,input] of costTools){
  for(const name of Object.keys(input))for(const invalid of [undefined,null,'',' ',NaN,Infinity,-Infinity,-1]){
    const output=calculateCost(kind,{...input,[name]:invalid});
    check(output.errors[name]&&!output.result,`${kind}.${name}: missing/non-finite/negative cost input was accepted`);
  }
}
const costDefaultExpected=[
  ['Cloud is lower in entered five-year cost',['$3,000','$2,950','$50']],
  ['DAS is lower in entered initial cost',['$1,700','$2,350','$650']],
  ['$27 per usable TB',['48.0 TB','36.0 TB','$968']],
  ['About $84 per year',['53.0 W','464 kWh','$418']],
  ['Reserve $257 per year',['$2,575','$21','$268']],
  ['Specify at least 250 VA and 175 W',['156 W','223 VA','49 Wh']],
  ['Target initial budget: $2,850',['$2,850','$3,570','$4,050']]
];
for(const [index,[kind,input]] of costTools.entries()){
  const result=calculateCost(kind,input).result;
  check(result.title===costDefaultExpected[index][0],`${kind}: independently expected default cost title changed`);
  check(JSON.stringify(result.metrics.map(metric=>metric[1]))===JSON.stringify(costDefaultExpected[index][1]),`${kind}: independently expected default cost metrics changed`);
}
check(calculateCost('electricity',{a:75,b:42,c:0,d:.18,e:5}).result.metrics[0][1]==='42.0 W','Electricity explicit zero active hours must remain valid');
check(calculateCost('nascloud',{a:900,b:1200,c:0,d:45,e:0}).result.metrics[0][1]==='$2,100','NAS/cloud explicit zero allowances must remain valid');
check(calculateCost('budget',{a:900,b:1000,c:500,d:450,e:0}).result.metrics[2][1]==='$2,850','Budget explicit zero recurring cost must remain valid');
const driveDefaults={a:220,b:12,c:4,d:1,e:10};
for(const [label,changes,field] of [
  ['all capacity is overhead',{d:4},'d'],['overhead exceeds count',{d:5},'d'],
  ['single drive has no usable capacity',{c:1,d:1},'d'],['fractional drive count',{c:3.5},'c'],
  ['sub-one drive count',{c:.5,d:0},'c'],['non-finite cost ratio',{b:1e-308},'b'],
  ['underflowed usable capacity',{b:Number.MIN_VALUE,c:1,d:.5},'b'],
  ['underflowed cost ratio',{a:Number.MIN_VALUE,b:10000000,c:1,d:0,e:0},'b']
]){
  const output=calculateCost('drive',{...driveDefaults,...changes});
  check(output.errors[field]&&!output.result,`Drive cost ${label}: fabricated usable capacity/result`);
}
for(const [label,changes,title,metrics] of [
  ['no protection',{d:0},'$20 per usable TB',['48.0 TB','48.0 TB','$968']],
  ['three protection equivalents',{d:3},'$81 per usable TB',['48.0 TB','12.0 TB','$968']],
  ['one unprotected drive',{c:1,d:0},'$20 per usable TB',['12.0 TB','12.0 TB','$242']],
  ['fractional overhead',{d:.5},'$23 per usable TB',['48.0 TB','42.0 TB','$968']],
  ['small positive capacity',{b:.001},'$322,667 per usable TB',['0.004 TB','0.003 TB','$968']],
  ['positive capacity below old floor',{b:.001,c:1,d:0},'$242,000 per usable TB',['0.001 TB','0.001 TB','$242']],
  ['zero reserve',{e:0},'$24 per usable TB',['48.0 TB','36.0 TB','$880']]
]){
  const output=calculateCost('drive',{...driveDefaults,...changes});
  check(output.result?.title===title&&JSON.stringify(output.result.metrics.map(metric=>metric[1]))===JSON.stringify(metrics),`Drive cost ${label}: independent capacity/cost expectation failed`);
}
check(!file('assets/js/cost-tools.mjs').includes('Math.max(.01,raw-d*b)'), 'Drive cost must not fabricate a minimum usable capacity');
const upsDefaults={a:120,b:30,c:.7,d:15,e:80};
for(const [label,changes,title,metrics] of [
  ['one percent efficiency',{e:1},'Specify at least 250 VA and 175 W',['156 W','223 VA','3900 Wh']],
  ['five percent efficiency',{e:5},'Specify at least 250 VA and 175 W',['156 W','223 VA','780 Wh']],
  ['nine percent efficiency',{e:9},'Specify at least 250 VA and 175 W',['156 W','223 VA','433 Wh']],
  ['ten percent efficiency',{e:10},'Specify at least 250 VA and 175 W',['156 W','223 VA','390 Wh']],
  ['unity efficiency',{e:100},'Specify at least 250 VA and 175 W',['156 W','223 VA','39 Wh']],
  ['minimum power factor',{c:.1},'Specify at least 1600 VA and 175 W',['156 W','1560 VA','49 Wh']],
  ['unity power factor',{c:1},'Specify at least 200 VA and 175 W',['156 W','156 VA','49 Wh']],
  ['alternate load and runtime',{a:100,b:0,c:.5,d:30,e:50},'Specify at least 200 VA and 100 W',['100 W','200 VA','100 Wh']],
  ['zero headroom and unity ratios',{a:100,b:0,c:1,d:60,e:100},'Specify at least 100 VA and 100 W',['100 W','100 VA','100 Wh']]
]){
  const output=calculateCost('ups',{...upsDefaults,...changes});
  check(output.result?.title===title&&JSON.stringify(output.result.metrics.map(metric=>metric[1]))===JSON.stringify(metrics),`UPS ${label}: independent watt/VA/energy expectation failed`);
}
for(const [label,changes,field] of [
  ['power factor below boundary',{c:.09999},'c'],['low power factor',{c:.05},'c'],['power factor above unity',{c:1.0001},'c'],
  ['efficiency below boundary',{e:.99},'e'],['low efficiency',{e:.5},'e'],['efficiency above unity',{e:100.1},'e'],
  ['underflowed energy',{d:Number.MIN_VALUE},'d']
]){
  const output=calculateCost('ups',{...upsDefaults,...changes});
  check(output.errors[field]&&!output.result,`UPS ${label}: out-of-range or underflowed input was silently substituted`);
}
check(!file('assets/js/cost-tools.mjs').includes('va=watts/Math.max(.1,c)')&&!file('assets/js/cost-tools.mjs').includes('/Math.max(.1,e/100)'), 'UPS must use validated entered ratios without substitution');
const enduranceCases = [
  ['lifespan', calculateLifespan, {capacity:1000,capacityUnit:'GB',rated:600,enduranceUnit:'TBW',warranty:5,writes:120,existing:0,low:1.1,base:1.5,high:2,horizon:5,reserve:20}, 'result'],
  ['converter', calculateConverter, {capacity:1000,capacityUnit:'GB',years:5,metric:'TBW',value:600,waf:1.5}, 'result'],
  ['cache', calculateCache, {mode:'measured',measured:200,ingest:0,cachePercent:0,layout:'mirror',drives:2,shares:'50,50',capacity:1000,rated:1200,existing:0,waf:1.5,years:5,reserve:20}, 'result'],
  ['vm', calculateVm, {vms:4,perVm:20,containers:30,logs:40,snapshots:25,copies:2,shares:'50,50',capacity:1000,rated:1200,existing:0,waf:1.7,years:5}, 'result'],
  ['remaining', calculateRemaining, {rated:600,capacity:1000,unit:'tb',previous:100,current:115,days:30,smart:20,threshold:80,growth:10,lead:60}, 'result']
];
for (const [name, fn, input, expectedKey] of enduranceCases) {
  check(fn(input)[expectedKey], `${name}: normal calculation failed`);
  const invalidInput = name === 'converter' ? {...input, value:-1} : {...input, rated:-1};
  check(fn(invalidInput).errors, `${name}: negative rating validation failed`);
  check(fn({...input, capacity:500}).errors || fn({...input, capacity:500})[expectedKey], `${name}: capacity variation failed`);
  check(fn({...input, existing:0, waf:2}).errors || fn({...input, existing:0, waf:2})[expectedKey], `${name}: sensitivity variation failed`);
  check(fn({...input, years:1, days:1}).errors || fn({...input, years:1, days:1})[expectedKey], `${name}: boundary variation failed`);
}
const lifespanAudit = { capacity:1000, capacityUnit:'GB', rated:600, enduranceUnit:'TBW', warranty:5, writes:120, existing:0, existingUnit:'TB', low:1.1, base:1.5, high:2, horizon:5, reserve:20 };
const lifespanResult = calculateLifespan(lifespanAudit).result;
check(Math.abs(normalizeCapacityToGB(1000, 'GB') - normalizeCapacityToGB(1, 'TB')) < 1e-9, 'SSD capacity GB/TB equivalence failed');
check(Math.abs(normalizeEnduranceToTBW(600, 'TBW') - normalizeEnduranceToTBW(.6, 'PBW')) < 1e-9, 'SSD endurance TBW/PBW equivalence failed');
check(Math.abs(normalizeExistingWritesToTBW(600, 'TB') - normalizeExistingWritesToTBW(.6, 'PB')) < 1e-9, 'Existing writes TB/PB equivalence failed');
check(Math.abs(lifespanResult.scenarios[1].required - 328.5) < 1e-9, 'Base physical writes should be 328.5 TB over five years');
check(Math.abs(lifespanResult.usable - 480) < 1e-9 && Math.abs(lifespanResult.scenarios[1].headroom - 151.5) < 1e-9, 'Reserve usable endurance or base headroom calculation failed');
check(Math.abs(lifespanResult.ratedDwpd - (600 * 1000 / (1000 * 365 * 5))) < 1e-12, 'Rated DWPD calculation failed');
check(calculateLifespan({...lifespanAudit, capacity:1, capacityUnit:'TB', rated:.6, enduranceUnit:'PBW', existing:0, existingUnit:'PB'}).result?.scenarios[1].headroom === lifespanResult.scenarios[1].headroom, 'Equivalent selected units changed lifespan result');
check(calculateLifespan({...lifespanAudit, low:2, base:1.5, high:1.1}).errors?.base, 'WAF ordering validation failed');
check(calculateLifespan({...lifespanAudit, existing:600}).errors?.existing, 'Exhausted endurance validation failed');
check(calculateLifespan({...lifespanAudit, reserve:81}).errors?.reserve, 'Reserve upper-bound validation failed');
const zeroLifespan = calculateLifespan({...lifespanAudit, writes:0}).result;
check(zeroLifespan?.status === 'No write-rate forecast' && zeroLifespan.scenarios.every(s => s.required === 0 && s.years === null && s.margin === null && s.headroom === 480), 'Zero writes must preserve the 480 TB budget without a false duration or failure verdict');
check(calculateLifespan({...lifespanAudit, writes:-.5}).errors?.writes, 'Fractional negative writes must be rejected');
check(calculateLifespan({...lifespanAudit, writes:''}).errors?.writes, 'Missing write evidence must not become a measured zero');
check(calculateLifespan({...lifespanAudit, existing:NaN}).errors?.existing, 'Non-finite existing writes must be rejected');
check(calculateLifespan({...lifespanAudit, writes:1e308}).errors?.writes, 'Overflowing writes must be rejected before rendering');
check(Math.abs(calculateLifespan({...lifespanAudit, writes:.5}).result.scenarios[1].required - 1.36875) < 1e-9, 'Small positive writes must retain the exact 1.36875 TB forecast');
const lifespanSource = file('tools/ssd-endurance/ssd-endurance-lifespan-calculator/index.html');
check(lifespanSource.includes('328.5 TB') && lifespanSource.includes('480 TB') && lifespanSource.includes('7.3 years') && !lifespanSource.includes('394.2 TBW'), 'Static lifespan explanation must match the verified reserve model');
const cacheUnitAudit = { mode:'measured', measured:200, layout:'single', drives:1, capacity:1000, capacityUnit:'GB', rated:600, enduranceUnit:'TBW', existing:0, existingUnit:'TB', waf:1.5, years:5, reserve:20 };
check(Math.abs(calculateCache(cacheUnitAudit).result.margin - calculateCache({...cacheUnitAudit, capacity:1, capacityUnit:'TB', rated:.6, enduranceUnit:'PBW', existing:0, existingUnit:'PB'}).result.margin) < 1e-12, 'Cache planner selectable unit equivalence failed');
const cacheHand = { mode: 'measured', measured: 200, layout: 'custom', drives: 2, shares: '30,70', capacity: 1000, rated: 600, existing: 0, waf: 1.5, years: 5, reserve: 20 };
near(calculateCache(cacheHand).result.per, 140, 'Cache planner must size for the busiest drive');
near(calculateCache({ ...cacheHand, layout: 'mirror' }).result.required, 684.375, 'Cache reserve: 547.5 / 0.8');
near(calculateVm({ vms: 1, perVm: 100, containers: 0, logs: 0, snapshots: 0, copies: 1, shares: '25,75', capacity: 1000, rated: 1200, existing: 0, waf: 1, years: 5 }).result.per, 75, 'VM planner must size for the busiest drive');
check(labeledRows(calculateCache(cacheHand).result, 'cache').every(([label, value]) => label.length > 8 && value !== 'Not available'), 'SSD results need readable labels');
const healthInput = { health: 80, written: 100, hours: 8000, perDay: 8, rated: 600, enduranceUnit: 'TBW' };
const healthHand = calculateHealth(healthInput).result;
near(healthHand.daily, 100, 'Health: 100 TB over 1,000 days'); near(healthHand.healthYears, 4000 / 365, 'Health: 20% used in 1,000 days leaves 4,000');
near(healthHand.ratingYears, 5000 / 365, 'Health: 500 TB left at 100 GB/day'); near(healthHand.projected, 500, 'Health: 100 TB is 20%');
check(healthHand.limit === 'health' && headline(healthHand, 'health')[0] === 'About 11 years left at this pace', 'Health: shorter limit must lead');
check(calculateHealth({ ...healthInput, health: 100 }).result.healthYears === null, 'Health: 100% cannot give a trend');
check(headline(calculateHealth({ ...healthInput, health: 0 }).result, 'health')[0].includes('no life left') && headline(calculateHealth({ ...healthInput, written: 700 }).result, 'health')[0].includes('Past'), 'Health: exhausted states');
for (const [fn, input] of [[calculateHealth, healthInput], [calculateOverprovisioning, { flash: 1024, usable: 1000, target: 28, data: 600 }]]) for (const name of Object.keys(input).filter((key) => key !== 'enduranceUnit')) for (const bad of ['', undefined, 'x', -1]) check(fn({ ...input, [name]: bad }).errors?.[name], `${name}: invalid ${bad} accepted`);
const spare = calculateOverprovisioning({ flash: 1024, usable: 1000, target: 28, data: 600 }).result;
near(spare.partition, 800, 'Over-provisioning: 1024 / 1.28'); near(spare.leave, 200, 'Over-provisioning: leave 200 GB');
check(calculateOverprovisioning({ flash: 1024, usable: 960, target: 5, data: 0 }).result.met && !calculateOverprovisioning({ flash: 1024, usable: 1000, target: 28, data: 900 }).result.fits, 'Over-provisioning: met and does-not-fit states');
near(convertUnits(1.099511627776, 'TB').TiB, 1, 'TB to TiB'); near(convertUnits(1, 'TiB').GB, 1099.511627776, 'TiB to GB'); check(convertUnits('', 'TB') === null && convertUnits(-1, 'TB') === null, 'Unit converter input');
check(headline(calculateLifespan({ ...lifespanAudit, writes: 100 }).result, 'lifespan')[0] === 'About 16.4 years to reach 600 TBW', 'Lifespan: 600 TBW at 100 GB/day is 16.4 years');
const vmUnitAudit = { vms:4, perVm:20, containers:30, logs:40, snapshots:25, copies:2, shares:'50,50', capacity:1000, capacityUnit:'GB', rated:1200, enduranceUnit:'TBW', existing:0, existingUnit:'TB', waf:1.7, years:5 };
check(Math.abs(calculateVm(vmUnitAudit).result.margin - calculateVm({...vmUnitAudit, capacity:1, capacityUnit:'TB', rated:1.2, enduranceUnit:'PBW', existing:0, existingUnit:'PB'}).result.margin) < 1e-12, 'VM planner selectable unit equivalence failed');
const remainingUnitAudit = { rated:600, enduranceUnit:'TBW', capacity:1000, capacityUnit:'GB', unit:'tb', previous:100, current:115, days:30, smart:20, threshold:80, growth:10, lead:60 };
check(Math.abs(calculateRemaining(remainingUnitAudit).result.usage - calculateRemaining({...remainingUnitAudit, rated:.6, enduranceUnit:'PBW', capacity:1, capacityUnit:'TB'}).result.usage) < 1e-12, 'Remaining planner selectable unit equivalence failed');
const ssdNumericAudits = [
  [calculateLifespan, lifespanAudit, ['capacity','rated','warranty','writes','low','base','high','horizon','reserve']],
  [calculateConverter, enduranceCases[1][2], ['capacity','years','value']],
  [calculateCache, cacheUnitAudit, ['drives','capacity','rated','waf','years','reserve']],
  [calculateVm, vmUnitAudit, ['vms','perVm','containers','logs','snapshots','copies','capacity','rated','waf','years']],
  [calculateRemaining, remainingUnitAudit, ['rated','capacity','previous','current','days','threshold','growth','lead']]
];
for (const [calculate, input, fields] of ssdNumericAudits) for (const field of fields) {
  for (const invalid of ['', '  ', null, undefined, NaN, Infinity, -Infinity, 'not-a-number']) {
    const output = calculate({...input, [field]:invalid});
    check(output.errors?.[field] && !output.result, `${calculate.name}: missing/non-finite ${field} must not become a valid result`);
  }
}
for (const [changes, usable, required, headroom, expectedStatus] of [
  [{reserve:0},600,328.5,271.5,'Pass'],
  [{reserve:50},300,328.5,-28.5,'Insufficient'],
  [{reserve:80},120,328.5,-208.5,'Insufficient'],
  [{writes:0,reserve:0},600,0,600,'No write-rate forecast'],
  [{existing:100},400,328.5,71.5,'Marginal'],
  [{existing:100,reserve:0},500,328.5,171.5,'Pass'],
  [{writes:100,low:1,base:1,high:1,horizon:1,reserve:0},600,36.5,563.5,'Pass']
]) {
  const r = calculateLifespan({...lifespanAudit,...changes}).result;
  check(Math.abs(r.usable-usable)<1e-9 && Math.abs(r.scenarios[1].required-required)<1e-9 && Math.abs(r.scenarios[1].headroom-headroom)<1e-9 && r.status===expectedStatus, 'SSD reserve/explicit-zero independent expectation failed');
}
check(calculateLifespan({...lifespanAudit,existing:''}).result?.usable===480, 'Optional blank existing host writes must keep its documented zero default');
check(calculateConverter({...enduranceCases[1][2],waf:''}).result?.logical===null, 'Optional blank converter WAF must remain unavailable, not required');
check(calculateRemaining({...remainingUnitAudit,smart:''}).result, 'Optional blank SMART observation must remain optional');
for (const slug of ssdTools) {
  const version = slug === 'ssd-remaining-endurance-planner' ? '20261130' : '20261109';

}
const remainingForecast = calculateRemaining(remainingUnitAudit).result;
check(Math.abs(remainingForecast.usage-19.166666666666668)<1e-9 && remainingForecast.measured===.5 && remainingForecast.future===.55 && remainingForecast.remaining===365 && Math.abs(remainingForecast.days-663.6363636363636)<1e-9 && remainingForecast.smart===20 && remainingForecast.date instanceof Date && remainingForecast.prepare instanceof Date && Math.abs((remainingForecast.date-remainingForecast.prepare)/86400000-60)<1e-8, 'Remaining default forecast/lead/SMART evidence is incorrect');
const remainingDue = calculateRemaining({...remainingUnitAudit,lead:664,smart:0}).result;
check(remainingDue.prepareNow && remainingDue.prepare===null && remainingDue.smart===0, 'Remaining preparation due boundary or explicit SMART zero failed');
const remainingReached = calculateRemaining({...remainingUnitAudit,previous:480,current:480}).result;
check(remainingReached.reached && remainingReached.days===0 && remainingReached.date===null && remainingReached.prepareNow, 'Remaining exact threshold with zero write rate failed');
const remainingExceeded = calculateRemaining({...remainingUnitAudit,current:620}).result;
check(remainingExceeded.reached && remainingExceeded.exceeded && remainingExceeded.remaining===-140 && remainingExceeded.days===0, 'Remaining crossed threshold or rated-TBW warning failed');
const remainingFlat = calculateRemaining({...remainingUnitAudit,current:100,smart:''}).result;
check(remainingFlat.days===null && remainingFlat.date===null && remainingFlat.prepare===null && !remainingFlat.prepareNow && !remainingFlat.reached && remainingFlat.smart===null, 'Remaining zero rate or absent SMART was misrepresented');
const remainingFar = calculateRemaining({...remainingUnitAudit,days:1e20}).result;
check(remainingFar.days>1e20 && remainingFar.date===null && !remainingFar.reached, 'Remaining unsupported calendar date must not render an invalid date');
for (const [key,value] of [['smart','not a number'],['smart',256],['growth',-.5],['lead',-.5],['current',1e308]]) {
  check(calculateRemaining({...remainingUnitAudit,[key]:value}).errors?.[key], `Remaining accepted invalid ${key} evidence`);
}
const fieldCases = [
  ['cards', calculateCards, { cameras:2, photos:2500, photoMB:48, videoMinutes:30, bitrate:400, slots:2, cardGB:128, usable:93, reserve:10, spares:1 }],
  ['offload', calculateOffload, { dataGB:420, cards:8, readers:2, readerSpeed:180, destinations:2, destinationSpeed:500, verify:'reread', verifySpeed:450, efficiency:80 }],
  ['drive', calculateDriveKit, { dailyGB:420, days:5, copies:2, driveTB:2, usable:93, reserve:15, spares:1 }],
  ['rotation', calculateRotation, { dailyGB:420, cardGB:128, usable:93, reserve:10, verifiedHours:6, windowHours:4, holdDays:1, ownedCards:12 }]
];
for (const [name, fn, input] of fieldCases) {
  check(fn(input).result, `${name}: field media normal calculation failed`);
  const invalid = name === 'cards' ? {...input, cameras:0} : name === 'offload' ? {...input, readers:0} : {...input, dailyGB:0};
  check(fn(invalid).errors, `${name}: field media invalid input was accepted`);
}
const cardAudit = calculateCards(fieldCases[0][2]).result;
check(cardAudit.cardsPerSlot === 2 && cardAudit.workingCards === 8 && cardAudit.totalCards === 10, 'Memory card discrete allocation failed');
const offloadAudit = calculateOffload(fieldCases[1][2]).result;
check(Math.abs(offloadAudit.copyRate - 288) < 1e-9 && offloadAudit.waves === 4 && offloadAudit.bottleneck === 'Card readers', 'Offload parallel-path calculation failed');
const driveAudit = calculateDriveKit(fieldCases[2][2]).result;
check(driveAudit.drivesPerCopy === 2 && driveAudit.assignedDrives === 4 && driveAudit.totalDrives === 5, 'Field drive discrete allocation failed');
const rotationAudit = calculateRotation(fieldCases[3][2]).result;
check(rotationAudit.cardsPerDay === 4 && rotationAudit.rotationDays === 3 && rotationAudit.requiredCards === 12 && rotationAudit.status === 'Ready', 'Memory card rotation backlog calculation failed');
const fieldVariationCases = [
  ['cards boundary', calculateCards, {cameras:1,photos:1,photoMB:.1,videoMinutes:0,bitrate:1,slots:1,cardGB:1,usable:100,reserve:0,spares:0}],
  ['cards high mixed workload', calculateCards, {cameras:20,photos:1000000,photoMB:200,videoMinutes:1000,bitrate:2000,slots:2,cardGB:4000,usable:90,reserve:20,spares:5}],
  ['cards bitrate conversion', calculateCards, {cameras:1,photos:0,photoMB:1,videoMinutes:1,bitrate:8,slots:1,cardGB:1,usable:100,reserve:0,spares:0}],
  ['offload boundary', calculateOffload, {dataGB:.1,cards:1,readers:1,readerSpeed:.1,destinations:1,destinationSpeed:.1,verify:'none',verifySpeed:.1,efficiency:100}],
  ['offload inline hash', calculateOffload, {dataGB:10,cards:4,readers:2,readerSpeed:100,destinations:2,destinationSpeed:300,verify:'inline',verifySpeed:250,efficiency:75}],
  ['offload destination limit', calculateOffload, {dataGB:100000,cards:64,readers:64,readerSpeed:1000,destinations:3,destinationSpeed:100,verify:'reread',verifySpeed:80,efficiency:50}],
  ['drive boundary', calculateDriveKit, {dailyGB:.1,days:1,copies:2,driveTB:.1,usable:100,reserve:0,spares:0}],
  ['drive three-copy plan', calculateDriveKit, {dailyGB:1000,days:30,copies:3,driveTB:4,usable:90,reserve:20,spares:2}],
  ['drive high workload', calculateDriveKit, {dailyGB:100000,days:3650,copies:3,driveTB:1000,usable:50,reserve:50,spares:8}],
  ['rotation boundary', calculateRotation, {dailyGB:.1,cardGB:1,usable:100,reserve:0,verifiedHours:.01,windowHours:24,holdDays:0,ownedCards:1}],
  ['rotation ready surplus', calculateRotation, {dailyGB:100,cardGB:100,usable:100,reserve:0,verifiedHours:1,windowHours:8,holdDays:0,ownedCards:5}],
  ['rotation backlog failure', calculateRotation, {dailyGB:1000,cardGB:64,usable:90,reserve:20,verifiedHours:240,windowHours:.5,holdDays:60,ownedCards:0}]
];
for (const [name, fn, input] of fieldVariationCases) check(fn(input).result, `${name}: calculation failed`);
check(Math.abs(calculateCards(fieldVariationCases[2][2]).result.perCameraGB - .06) < 1e-12, 'Card planner Mbps-to-GB conversion failed');
check(Math.abs(calculateOffload({dataGB:1,cards:1,readers:1,readerSpeed:8,destinations:1,destinationSpeed:8,verify:'none',verifySpeed:8,efficiency:100}).result.copySeconds - 125) < 1e-12, 'Offload decimal GB/MBps duration conversion failed');
check(Math.abs(calculateDriveKit({dailyGB:1,days:1,copies:2,driveTB:1,usable:100,reserve:0,spares:0}).result.safeDriveGB - 1000) < 1e-12, 'Drive planner TB-to-GB conversion failed');
check(Math.abs(calculateRotation({dailyGB:1,cardGB:100,usable:100,reserve:0,verifiedHours:1,windowHours:1,holdDays:0,ownedCards:1}).result.safeCardGB - 100) < 1e-12, 'Rotation planner card-capacity conversion failed');
const compatibilityAudits = [
  [{driveType:'m2nvme',driveLength:2280,enclosureType:'m2nvme',supportedLengths:'2280',externalPower:'no'}, (r) => r.compatible],
  [{driveType:'m2sata',driveLength:2280,enclosureType:'m2nvme',supportedLengths:'2280',externalPower:'no'}, (r) => !r.protocolFit && !r.compatible],
  [{driveType:'m2nvme',driveLength:22110,enclosureType:'m2dual',supportedLengths:'2230, 2242, 2280',externalPower:'no'}, (r) => r.mechanicalFit===false && !r.compatible],
  [{driveType:'sata35',driveLength:2280,enclosureType:'sata35',supportedLengths:'2280',externalPower:'no'}, (r) => !r.powerReady && !r.compatible],
  [{driveType:'sata25',driveLength:2280,enclosureType:'sata35',supportedLengths:'',externalPower:'yes'}, (r) => r.compatible],
  [{driveType:'m2nvme',driveLength:2230,enclosureType:'m2nvme',supportedLengths:'2242, 2280',externalPower:'no'}, (r) => r.mechanicalFit===false && !r.compatible && r.blockers.length===1],
  [{driveType:'m2nvme',driveLength:2242,enclosureType:'m2nvme',supportedLengths:'2242/2280',externalPower:'no'}, (r) => r.compatible],
  [{driveType:'m2nvme',driveLength:2260,enclosureType:'m2nvme',supportedLengths:'2230 2242 2280 22110',externalPower:'no'}, (r) => r.mechanicalFit===false && !r.compatible],
  [{driveType:'m2nvme',driveLength:22110,enclosureType:'m2dual',supportedLengths:'22110, 2280',externalPower:'no'}, (r) => r.compatible],
  [{driveType:'m2nvme',driveLength:2280,enclosureType:'m2nvme',supportedLengths:'',externalPower:'no'}, (r) => r.mechanicalFit===null && r.needsVerification && !r.compatible && !r.blockers.length],
  [{driveType:'m2sata',driveLength:2280,enclosureType:'m2nvme',supportedLengths:' ',externalPower:'no'}, (r) => r.needsVerification && !r.compatible && !r.protocolFit && r.blockers.length===1],
  [{driveType:'m2nvme',driveLength:2280,enclosureType:'sata25',supportedLengths:'',externalPower:'no'}, (r) => !r.mechanicalFit && !r.protocolFit && !r.needsVerification]
];
for (const [input, expectedResult] of compatibilityAudits) check(expectedResult(calculateCompatibility(input).result), 'External enclosure compatibility audit failed');
check(calculateCompatibility({...compatibilityAudits[0][0],driveType:'unknown'}).errors, 'External enclosure invalid type was accepted');
for (const invalid of ['2242-2280','228','2280mm','2280, 2231','<script>','/']) check(calculateCompatibility({...compatibilityAudits[0][0],supportedLengths:invalid}).errors?.supportedLengths, 'Unsupported M.2 size-list value accepted');
check(calculateCompatibility({...compatibilityAudits[0][0],driveLength:2231}).errors?.driveLength, 'Unrecognized M.2 size accepted');
const bottleneckAudits = [
  [{driveRead:3500,driveWrite:3000,enclosureGbps:40,portGbps:40,cableGbps:40,hubGbps:0,efficiency:80}, 4000, 3500, 3000],
  [{driveRead:3500,driveWrite:3000,enclosureGbps:40,portGbps:40,cableGbps:10,hubGbps:0,efficiency:80}, 1000, 1000, 1000],
  [{driveRead:3500,driveWrite:3000,enclosureGbps:40,portGbps:40,cableGbps:40,hubGbps:5,efficiency:80}, 500, 500, 500],
  [{driveRead:500,driveWrite:400,enclosureGbps:10,portGbps:10,cableGbps:10,hubGbps:0,efficiency:100}, 1250, 500, 400],
  [{driveRead:1000,driveWrite:1000,enclosureGbps:10,portGbps:.48,cableGbps:10,hubGbps:0,efficiency:80}, 48, 48, 48]
];
for (const [input, payload, read, write] of bottleneckAudits) { const result = calculateBottleneck(input).result; check(Math.abs(result.payloadCeilingMBps-payload)<1e-9 && Math.abs(result.readCeilingMBps-read)<1e-9 && Math.abs(result.writeCeilingMBps-write)<1e-9, 'External bottleneck independent arithmetic failed'); }
check(calculateBottleneck({driveRead:1,driveWrite:1,enclosureGbps:10,portGbps:0,cableGbps:10,hubGbps:0,efficiency:80}).errors, 'External bottleneck invalid port was accepted');
const powerAudits = [
  [{availableW:24,reserve:20,devices:3,steadyW:3,startupW:5,otherW:2,ports:4}, 19.2, 17, true],
  [{availableW:24,reserve:20,devices:4,steadyW:3,startupW:5,otherW:2,ports:4}, 19.2, 22, false],
  [{availableW:24,reserve:20,devices:3,steadyW:3,startupW:5,otherW:2,ports:2}, 19.2, 17, false],
  [{availableW:10,reserve:0,devices:2,steadyW:3,startupW:4,otherW:2,ports:2}, 10, 10, true],
  [{availableW:10,reserve:20,devices:1,steadyW:1,startupW:2,otherW:9,ports:4}, 8, 11, false]
];
for (const [input, usable, peak, ready] of powerAudits) { const result = calculatePower(input).result; check(Math.abs(result.usableW-usable)<1e-9 && Math.abs(result.peakLoadW-peak)<1e-9 && result.ready===ready, 'USB power budget independent arithmetic failed'); }
check(calculatePower({availableW:10,reserve:0,devices:1,steadyW:1,startupW:0,otherW:0,ports:1}).errors, 'USB power invalid peak was accepted');
const topologyAudits = [
  [{directPorts:2,highDevices:3,highMBps:900,lowDevices:2,lowMBps:120,hubPorts:4,hubLinks:1,hubGbps:10,efficiency:80}, 9.12, 2, false],
  [{directPorts:2,highDevices:3,highMBps:900,lowDevices:2,lowMBps:120,hubPorts:4,hubLinks:2,hubGbps:10,efficiency:80}, 9.12, 2, true],
  [{directPorts:2,highDevices:2,highMBps:900,lowDevices:0,lowMBps:120,hubPorts:4,hubLinks:0,hubGbps:10,efficiency:80}, 0, 0, true],
  [{directPorts:0,highDevices:0,highMBps:900,lowDevices:5,lowMBps:100,hubPorts:4,hubLinks:1,hubGbps:10,efficiency:80}, 4, 2, false],
  [{directPorts:0,highDevices:4,highMBps:1000,lowDevices:0,lowMBps:100,hubPorts:4,hubLinks:2,hubGbps:10,efficiency:80}, 32, 4, false]
];
for (const [input, demand, links, ready] of topologyAudits) { const result=calculateTopology(input).result; check(Math.abs(result.sharedDemandGbps-demand)<1e-9 && result.requiredHubLinks===links && result.ready===ready, 'External port topology independent arithmetic failed'); }
check(calculateTopology({directPorts:0,highDevices:0,highMBps:100,lowDevices:0,lowMBps:10,hubPorts:4,hubLinks:1,hubGbps:10,efficiency:80}).errors, 'External topology accepted an empty device set');
const troubleshootAudits = [
  [{expectedMBps:1000,measuredMBps:420,negotiatedGbps:5,efficiency:80,path:'shared',cable:'unknown',workload:'sequential',thermal:'no',busy:'no'}, 500, 84, 3],
  [{expectedMBps:1000,measuredMBps:200,negotiatedGbps:2,efficiency:80,path:'direct',cable:'documented',workload:'sequential',thermal:'no',busy:'no'}, 200, 100, 1],
  [{expectedMBps:500,measuredMBps:100,negotiatedGbps:10,efficiency:80,path:'direct',cable:'documented',workload:'small',thermal:'no',busy:'no'}, 500, 20, 1],
  [{expectedMBps:500,measuredMBps:100,negotiatedGbps:10,efficiency:80,path:'direct',cable:'documented',workload:'sequential',thermal:'yes',busy:'yes'}, 500, 20, 2],
  [{expectedMBps:500,measuredMBps:450,negotiatedGbps:10,efficiency:80,path:'direct',cable:'documented',workload:'sequential',thermal:'no',busy:'no'}, 500, 90, 1]
];
for (const [input, ceiling, achieved, actions] of troubleshootAudits) { const result=calculateTroubleshooter(input).result; check(Math.abs(result.planningCeilingMBps-ceiling)<1e-9 && Math.abs(result.achievedPercent-achieved)<1e-9 && result.measuredMBps===input.measuredMBps && result.actions.length===actions, 'External performance troubleshooter expected decision failed'); }
check(calculateTroubleshooter({expectedMBps:500,measuredMBps:0,negotiatedGbps:10,efficiency:80,path:'direct',cable:'documented',workload:'sequential',thermal:'no',busy:'no'}).errors, 'External troubleshooter accepted zero throughput');
const externalNumericAudits = [
  [calculateCompatibility, compatibilityAudits[0][0], ['driveLength']],
  [calculateBottleneck, bottleneckAudits[0][0], ['driveRead','driveWrite','enclosureGbps','portGbps','cableGbps','hubGbps','efficiency']],
  [calculatePower, powerAudits[0][0], ['availableW','reserve','devices','steadyW','startupW','otherW','ports']],
  [calculateTopology, topologyAudits[0][0], ['directPorts','highDevices','highMBps','lowDevices','lowMBps','hubPorts','hubLinks','hubGbps','efficiency']],
  [calculateTroubleshooter, troubleshootAudits[0][0], ['expectedMBps','measuredMBps','negotiatedGbps','efficiency']]
];
for (const [calculate, input, fields] of externalNumericAudits) for (const field of fields) {
  for (const invalid of ['', '  ', null, undefined, NaN, Infinity, -Infinity, 'not-a-number']) {
    const output = calculate({...input, [field]:invalid});
    check(output.errors?.[field] && !output.result, `${calculate.name}: missing/non-finite ${field} must not become zero or a valid result`);
  }
}
for (const [changes, usable, steady, peak, maxDevices, ready] of [
  [{availableW:20},16,11,17,2,false],
  [{availableW:20,reserve:0},20,11,17,3,true],
  [{otherW:0},19.2,9,15,3,true],
  [{reserve:0,otherW:0},24,9,15,4,true],
  [{availableW:17,reserve:0},17,11,17,3,true],
  [{reserve:50},12,11,17,2,false],
  [{steadyW:5,startupW:3},19.2,17,17,3,true]
]) {
  const result = calculatePower({...powerAudits[0][0],...changes}).result;
  check(Math.abs(result.usableW-usable)<1e-9 && Math.abs(result.steadyLoadW-steady)<1e-9 && Math.abs(result.peakLoadW-peak)<1e-9 && result.maxDevices===maxDevices && result.ready===ready, 'USB explicit-zero/boundary independent expectation failed');
}
const close = (actual, expectedValue) => Math.abs(actual - expectedValue) < 1e-9;
const lfsAudit1 = calculateLfs({currentGB:80,changedGB:6,releasesMonth:4,retentionMonths:12,horizonMonths:12,checkoutGB:24,downloadsMonth:30,storageQuotaGB:500,bandwidthQuotaGB:1000}).result;
check(close(lfsAudit1.projectedStorageGB,368) && close(lfsAudit1.monthlyBandwidthGB,720) && lfsAudit1.storageReady && lfsAudit1.bandwidthReady, 'Git LFS normal forecast failed');
const lfsAudit2 = calculateLfs({currentGB:10,changedGB:5,releasesMonth:2,retentionMonths:3,horizonMonths:12,checkoutGB:1,downloadsMonth:1,storageQuotaGB:100,bandwidthQuotaGB:100}).result;
check(close(lfsAudit2.projectedStorageGB,40) && lfsAudit2.retainedGrowthMonths===3, 'Git LFS retention cap failed');
const lfsAudit3 = calculateLfs({currentGB:0,changedGB:1,releasesMonth:1,retentionMonths:12,horizonMonths:12,checkoutGB:100,downloadsMonth:11,storageQuotaGB:100,bandwidthQuotaGB:1000}).result;
check(!lfsAudit3.bandwidthReady && close(lfsAudit3.bandwidthHeadroomGB,-100) && lfsAudit3.maxDownloads===10, 'Git LFS bandwidth failure failed');
const lfsAudit4 = calculateLfs({currentGB:25,changedGB:0,releasesMonth:0,retentionMonths:12,horizonMonths:24,checkoutGB:0,downloadsMonth:0,storageQuotaGB:25,bandwidthQuotaGB:1}).result;
check(close(lfsAudit4.projectedStorageGB,25) && lfsAudit4.monthsToStorageQuota===Infinity && lfsAudit4.maxDownloads===Infinity, 'Git LFS zero-growth boundary failed');
check(calculateLfs({currentGB:0,changedGB:0,releasesMonth:0,retentionMonths:1,horizonMonths:1,checkoutGB:0,downloadsMonth:0,storageQuotaGB:0,bandwidthQuotaGB:1}).errors?.storageQuotaGB, 'Git LFS invalid quota was accepted');

const artifactAudit1 = calculateArtifacts({artifactGB:1.2,runsDay:18,retentionDays:14,currentOtherGB:40,quotaGB:500,reservePercent:15}).result;
check(close(artifactAudit1.dailyIngestGB,21.6) && close(artifactAudit1.rollingArtifactGB,302.4) && close(artifactAudit1.headroomGB,82.6) && artifactAudit1.maxRetentionDays===17, 'CI artifact normal retention failed');
const artifactAudit2 = calculateArtifacts({artifactGB:1,runsDay:1,retentionDays:1,currentOtherGB:0,quotaGB:1,reservePercent:0}).result;
check(artifactAudit2.ready && close(artifactAudit2.headroomGB,0) && artifactAudit2.maxRetentionDays===1, 'CI artifact exact boundary failed');
const artifactAudit3 = calculateArtifacts({artifactGB:2,runsDay:10,retentionDays:30,currentOtherGB:0,quotaGB:500,reservePercent:0}).result;
check(!artifactAudit3.ready && close(artifactAudit3.rollingArtifactGB,600) && artifactAudit3.maxRetentionDays===25, 'CI artifact over-quota policy failed');
const artifactAudit4 = calculateArtifacts({artifactGB:1,runsDay:10,retentionDays:60,currentOtherGB:200,quotaGB:1000,reservePercent:20}).result;
check(artifactAudit4.ready && close(artifactAudit4.usableQuotaGB,600) && close(artifactAudit4.headroomGB,0), 'CI artifact reserve and other-use boundary failed');
check(calculateArtifacts({artifactGB:1,runsDay:1,retentionDays:0,currentOtherGB:0,quotaGB:1,reservePercent:0}).errors?.retentionDays, 'CI artifact invalid retention was accepted');

const cacheAudit1 = calculateBuildCache({entryGB:2.5,jobsDay:40,newKeyPercent:25,desiredDays:14,currentOtherGB:50,quotaGB:500,reservePercent:15}).result;
check(close(cacheAudit1.newEntriesDay,10) && close(cacheAudit1.churnGBDay,25) && close(cacheAudit1.desiredCacheGB,350) && close(cacheAudit1.effectiveDays,15) && cacheAudit1.supportedEntries===150, 'Build cache normal churn failed');
const cacheAudit2 = calculateBuildCache({entryGB:1,jobsDay:10,newKeyPercent:0,desiredDays:30,currentOtherGB:0,quotaGB:10,reservePercent:0}).result;
check(cacheAudit2.ready && close(cacheAudit2.desiredCacheGB,0) && cacheAudit2.effectiveDays===Infinity, 'Build cache zero-churn boundary failed');
const cacheAudit3 = calculateBuildCache({entryGB:10,jobsDay:10,newKeyPercent:100,desiredDays:10,currentOtherGB:0,quotaGB:100,reservePercent:0}).result;
check(!cacheAudit3.ready && close(cacheAudit3.desiredCacheGB,1000) && close(cacheAudit3.effectiveDays,1), 'Build cache eviction-pressure case failed');
const cacheAudit4 = calculateBuildCache({entryGB:2,jobsDay:5,newKeyPercent:50,desiredDays:20,currentOtherGB:20,quotaGB:100,reservePercent:20}).result;
check(close(cacheAudit4.usableQuotaGB,60) && close(cacheAudit4.churnGBDay,5) && close(cacheAudit4.effectiveDays,12) && !cacheAudit4.ready, 'Build cache reserve and other-use case failed');
check(calculateBuildCache({entryGB:1,jobsDay:1,newKeyPercent:101,desiredDays:1,currentOtherGB:0,quotaGB:1,reservePercent:0}).errors?.newKeyPercent, 'Build cache invalid key rate was accepted');

const registryAudit1 = calculateRegistry({imageGB:1.4,sharedPercent:70,imagesDay:3,repositories:4,dedupeScope:'namespace',retentionDays:14,gcDelayDays:7,quotaGB:500,reservePercent:15}).result;
check(close(registryAudit1.baseLayerGB,.98) && close(registryAudit1.retainedUniqueGB,70.56) && close(registryAudit1.pendingGcGB,35.28) && close(registryAudit1.projectedStorageGB,106.82), 'Container registry normal layer accounting failed');
const registryAudit2 = calculateRegistry({imageGB:1,sharedPercent:50,imagesDay:1,repositories:3,dedupeScope:'repository',retentionDays:2,gcDelayDays:0,quotaGB:10,reservePercent:0}).result;
check(close(registryAudit2.baseLayerGB,1.5) && close(registryAudit2.retainedUniqueGB,3) && close(registryAudit2.projectedStorageGB,4.5), 'Container registry repository-scope deduplication failed');
const registryAudit3 = calculateRegistry({imageGB:1,sharedPercent:0,imagesDay:1,repositories:1,dedupeScope:'namespace',retentionDays:1,gcDelayDays:0,quotaGB:1,reservePercent:0}).result;
check(registryAudit3.ready && close(registryAudit3.projectedStorageGB,1) && close(registryAudit3.headroomGB,0), 'Container registry exact boundary failed');
const registryAudit4 = calculateRegistry({imageGB:10,sharedPercent:0,imagesDay:10,repositories:2,dedupeScope:'namespace',retentionDays:10,gcDelayDays:5,quotaGB:1000,reservePercent:0}).result;
check(!registryAudit4.ready && close(registryAudit4.projectedStorageGB,3000) && close(registryAudit4.pendingGcGB,1000), 'Container registry high-churn failure failed');
check(calculateRegistry({imageGB:1,sharedPercent:50,imagesDay:1,repositories:1,dedupeScope:'unknown',retentionDays:1,gcDelayDays:0,quotaGB:10,reservePercent:0}).errors?.dedupeScope, 'Container registry invalid deduplication scope was accepted');

const runnerAudit1 = calculateRunner({checkoutGB:8,lfsGB:20,dependenciesGB:12,cacheGB:10,buildGB:18,tempGB:6,concurrency:4,totalDiskGB:500,occupiedGB:80,reservePercent:20}).result;
check(close(runnerAudit1.perJobGB,74) && close(runnerAudit1.peakWorkspaceGB,296) && close(runnerAudit1.usableWorkspaceGB,320) && close(runnerAudit1.minimumDiskGB,470) && runnerAudit1.maxConcurrency===4, 'Runner normal concurrent peak failed');
const runnerAudit2 = calculateRunner({checkoutGB:10,lfsGB:0,dependenciesGB:0,cacheGB:0,buildGB:0,tempGB:0,concurrency:8,totalDiskGB:100,occupiedGB:20,reservePercent:0}).result;
check(runnerAudit2.ready && close(runnerAudit2.headroomGB,0) && runnerAudit2.maxConcurrency===8, 'Runner exact capacity boundary failed');
const runnerAudit3 = calculateRunner({checkoutGB:50,lfsGB:0,dependenciesGB:0,cacheGB:0,buildGB:0,tempGB:0,concurrency:3,totalDiskGB:100,occupiedGB:10,reservePercent:10}).result;
check(!runnerAudit3.ready && runnerAudit3.maxConcurrency===1 && close(runnerAudit3.minimumDiskGB,177.77777777777777), 'Runner concurrency failure failed');
const runnerAudit4 = calculateRunner({checkoutGB:0,lfsGB:0,dependenciesGB:0,cacheGB:0,buildGB:0,tempGB:0,concurrency:1,totalDiskGB:100,occupiedGB:10,reservePercent:20}).result;
check(runnerAudit4.ready && close(runnerAudit4.peakWorkspaceGB,0) && runnerAudit4.maxConcurrency===Infinity && close(runnerAudit4.minimumDiskGB,12.5), 'Runner zero-workspace boundary failed');
check(calculateRunner({checkoutGB:1,lfsGB:0,dependenciesGB:0,cacheGB:0,buildGB:0,tempGB:0,concurrency:1,totalDiskGB:100,occupiedGB:100,reservePercent:0}).errors?.occupiedGB, 'Runner accepted exhausted persistent usage');

const vacuumAudit1 = calculateVacuum({currentHeapGB:800,currentIndexGB:240,rewrittenHeapGB:560,rebuiltIndexGB:210,concurrentGrowthGB:30,freeDiskGB:1000,reservePercent:15}).result;
check(close(vacuumAudit1.currentFootprintGB,1040) && close(vacuumAudit1.operationNeedGB,800) && close(vacuumAudit1.usableFreeGB,850) && close(vacuumAudit1.headroomGB,50) && close(vacuumAudit1.potentialReclaimGB,270), 'VACUUM FULL normal rewrite preflight failed');
const vacuumAudit2 = calculateVacuum({currentHeapGB:100,currentIndexGB:0,rewrittenHeapGB:80,rebuiltIndexGB:0,concurrentGrowthGB:0,freeDiskGB:100,reservePercent:20}).result;
check(vacuumAudit2.ready && close(vacuumAudit2.headroomGB,0) && close(vacuumAudit2.minimumFreeDiskGB,100), 'VACUUM FULL exact reserve boundary failed');
const vacuumAudit3 = calculateVacuum({currentHeapGB:200,currentIndexGB:50,rewrittenHeapGB:200,rebuiltIndexGB:50,concurrentGrowthGB:50,freeDiskGB:200,reservePercent:0}).result;
check(!vacuumAudit3.ready && close(vacuumAudit3.operationNeedGB,300) && close(vacuumAudit3.headroomGB,-100), 'VACUUM FULL insufficient-space decision failed');
const vacuumAudit4 = calculateVacuum({currentHeapGB:2000,currentIndexGB:500,rewrittenHeapGB:1500,rebuiltIndexGB:400,concurrentGrowthGB:100,freeDiskGB:2500,reservePercent:20}).result;
check(vacuumAudit4.ready && close(vacuumAudit4.operationNeedGB,2000) && close(vacuumAudit4.usableFreeGB,2000), 'VACUUM FULL large exact-boundary case failed');
check(calculateVacuum({currentHeapGB:-1,currentIndexGB:0,rewrittenHeapGB:1,rebuiltIndexGB:0,concurrentGrowthGB:0,freeDiskGB:1,reservePercent:0}).errors?.currentHeapGB, 'VACUUM FULL accepted a negative relation size');

const indexAudit1 = calculateIndex({operation:'concurrent',newIndexGB:180,indexesAtOnce:1,tempWorkGB:60,writeGrowthGB:20,freeDiskGB:400,reservePercent:15}).result;
check(close(indexAudit1.outputGB,180) && close(indexAudit1.operationNeedGB,260) && close(indexAudit1.usableFreeGB,340) && close(indexAudit1.headroomGB,80), 'Index build normal working-set preflight failed');
const indexAudit2 = calculateIndex({operation:'create',newIndexGB:100,indexesAtOnce:2,tempWorkGB:0,writeGrowthGB:0,freeDiskGB:250,reservePercent:20}).result;
check(indexAudit2.ready && close(indexAudit2.operationNeedGB,200) && close(indexAudit2.headroomGB,0), 'Index build simultaneous exact boundary failed');
const indexAudit3 = calculateIndex({operation:'reindex',newIndexGB:250,indexesAtOnce:2,tempWorkGB:100,writeGrowthGB:50,freeDiskGB:500,reservePercent:10}).result;
check(!indexAudit3.ready && close(indexAudit3.operationNeedGB,650) && close(indexAudit3.headroomGB,-200), 'Index build insufficient-space decision failed');
const indexAudit4 = calculateIndex({operation:'create',newIndexGB:.5,indexesAtOnce:1,tempWorkGB:.25,writeGrowthGB:.25,freeDiskGB:1,reservePercent:0}).result;
check(indexAudit4.ready && close(indexAudit4.headroomGB,0) && close(indexAudit4.minimumFreeDiskGB,1), 'Index build small exact boundary failed');
check(calculateIndex({operation:'unknown',newIndexGB:1,indexesAtOnce:1,tempWorkGB:0,writeGrowthGB:0,freeDiskGB:10,reservePercent:0}).errors?.operation, 'Index build accepted an unknown operation');

const walAudit1 = calculateWal({walRateGBHour:18,existingRetainedGB:40,lagHours:12,walDiskGB:500,slotCapGB:300,reservePercent:20}).result;
check(close(walAudit1.generatedGB,216) && close(walAudit1.projectedRetainedGB,256) && close(walAudit1.diskHeadroomGB,144) && close(walAudit1.safeLagHours,260/18), 'WAL normal retention preflight failed');
const walAudit2 = calculateWal({walRateGBHour:10,existingRetainedGB:20,lagHours:8,walDiskGB:125,slotCapGB:0,reservePercent:20}).result;
check(walAudit2.ready && close(walAudit2.projectedRetainedGB,100) && close(walAudit2.diskHeadroomGB,0) && walAudit2.hoursToSlotCap===Infinity, 'WAL exact disk boundary failed');
const walAudit3 = calculateWal({walRateGBHour:5,existingRetainedGB:0,lagHours:10,walDiskGB:100,slotCapGB:40,reservePercent:0}).result;
check(!walAudit3.ready && close(walAudit3.slotHeadroomGB,-10) && close(walAudit3.safeLagHours,8), 'WAL slot-cap failure failed');
const walAudit4 = calculateWal({walRateGBHour:100,existingRetainedGB:50,lagHours:10,walDiskGB:1000,slotCapGB:0,reservePercent:10}).result;
check(!walAudit4.ready && close(walAudit4.projectedRetainedGB,1050) && close(walAudit4.hoursToReserve,8.5), 'WAL high-generation disk failure failed');
check(calculateWal({walRateGBHour:1,existingRetainedGB:100,lagHours:1,walDiskGB:100,slotCapGB:0,reservePercent:0}).errors?.existingRetainedGB, 'WAL planner accepted exhausted disk allocation');

const baseBackupAudit1 = calculateBaseBackup({basePayloadGB:1200,throughputMBs:180,walRateGBHour:24,copies:1,targetFreeGB:2000,reservePercent:15}).result;
check(close(baseBackupAudit1.streamRateGBHour,648) && close(baseBackupAudit1.durationHours,1200/624) && close(baseBackupAudit1.walDuringBackupGB,24*(1200/624)) && baseBackupAudit1.ready, 'Base backup normal stream feedback failed');
const baseBackupAudit2 = calculateBaseBackup({basePayloadGB:360,throughputMBs:100,walRateGBHour:0,copies:1,targetFreeGB:450,reservePercent:20}).result;
check(baseBackupAudit2.ready && close(baseBackupAudit2.durationHours,1) && close(baseBackupAudit2.totalTargetGB,360) && close(baseBackupAudit2.headroomGB,0), 'Base backup exact target boundary failed');
const baseBackupAudit3 = calculateBaseBackup({basePayloadGB:100,throughputMBs:10,walRateGBHour:36,copies:1,targetFreeGB:1000,reservePercent:0}).result;
check(!baseBackupAudit3.converges && !baseBackupAudit3.ready && baseBackupAudit3.durationHours===Infinity, 'Base backup non-converging stream was not detected');
const baseBackupAudit4 = calculateBaseBackup({basePayloadGB:100,throughputMBs:100,walRateGBHour:0,copies:2,targetFreeGB:250,reservePercent:20}).result;
check(baseBackupAudit4.ready && close(baseBackupAudit4.totalTargetGB,200) && close(baseBackupAudit4.headroomGB,0), 'Base backup multi-copy exact boundary failed');
check(calculateBaseBackup({basePayloadGB:1,throughputMBs:0,walRateGBHour:0,copies:1,targetFreeGB:1,reservePercent:0}).errors?.throughputMBs, 'Base backup accepted zero throughput');
const postgresqlEvidenceCases = [
  [calculateVacuum, {currentHeapGB:800,currentIndexGB:240,rewrittenHeapGB:560,rebuiltIndexGB:210,concurrentGrowthGB:30,freeDiskGB:1000,reservePercent:15}, ['currentIndexGB','rebuiltIndexGB','concurrentGrowthGB','reservePercent']],
  [calculateIndex, {operation:'concurrent',newIndexGB:180,indexesAtOnce:1,tempWorkGB:60,writeGrowthGB:20,freeDiskGB:400,reservePercent:15}, ['tempWorkGB','writeGrowthGB','reservePercent']],
  [calculateWal, {walRateGBHour:18,existingRetainedGB:40,lagHours:12,walDiskGB:500,slotCapGB:300,reservePercent:20}, ['existingRetainedGB','lagHours','slotCapGB','reservePercent']],
  [calculateBaseBackup, {basePayloadGB:1200,throughputMBs:180,walRateGBHour:24,copies:1,targetFreeGB:2000,reservePercent:15}, ['walRateGBHour','reservePercent']]
];
for (const [calculate, input, zeroFields] of postgresqlEvidenceCases) {
  for (const key of Object.keys(input).filter((key) => key !== 'operation')) {
    for (const missing of ['', '   ', null, undefined, NaN, Infinity, -Infinity]) {
      const output = calculate({...input, [key]: missing});
      check(output.errors?.[key] && !output.result, `${calculate.name}: ${key} accepted missing/non-finite evidence ${String(missing)}`);
    }
  }
  for (const key of zeroFields) check(Boolean(calculate({...input, [key]:0}).result), `${calculate.name}: explicit permitted zero rejected for ${key}`);
}
const vacuumReserve80 = calculateVacuum({...postgresqlEvidenceCases[0][1], reservePercent:80}).result;
check(close(vacuumReserve80.usableFreeGB,200) && close(vacuumReserve80.headroomGB,-600) && !vacuumReserve80.ready, 'VACUUM 80% reserve literal failure changed');
const vacuumReserve0 = calculateVacuum({...postgresqlEvidenceCases[0][1], reservePercent:0}).result;
check(vacuumReserve0.usableFreeGB===1000 && vacuumReserve0.headroomGB===200 && vacuumReserve0.ready, 'VACUUM explicit zero reserve literal result changed');
check(calculateVacuum({...postgresqlEvidenceCases[0][1], reservePercent:''}).errors?.reservePercent, 'VACUUM missing reserve became a false pass');
const walExplicitUncapped = calculateWal({...postgresqlEvidenceCases[2][1], slotCapGB:0}).result;
check(!walExplicitUncapped.slotCapEnabled && walExplicitUncapped.hoursToSlotCap===Infinity, 'WAL explicit zero no-cap contract changed');
check(calculateWal({...postgresqlEvidenceCases[2][1], slotCapGB:''}).errors?.slotCapGB, 'WAL absent cap became explicit uncapped evidence');

for (const path of expected.filter((page) => /storage-needs\/(annual|creator|computer|small-office|media-library)/.test(page))) { const html = file(path); check(/data-copy-results/.test(html) && /data-print-results/.test(html) && /data-reset-tool/.test(html), `${path}: Copy, Print, or Reset missing`); }
for (const path of expected.filter((page) => /nas-configuration\/(nas-bay|raid-capacity|raid-protection|nas-expansion|hdd-vs|cmr-vs)/.test(page))) { const html = file(path); check(/data-copy-results/.test(html) && /data-print-results/.test(html) && /data-reset-tool/.test(html), `${path}: Copy, Print, or Reset missing`); }
for (const path of expected.filter((page) => /backup-planning\/(3-2-1|local-cloud|backup-retention|snapshot|offsite|backup-frequency|recovery-time|backup-verification)/.test(page))) { const html = file(path); check(/data-copy-results/.test(html) && /data-print-results/.test(html) && /data-reset-tool/.test(html), `${path}: Copy, Print, or Reset missing`); }


for (const path of expected.filter((page) => /developer-storage\/(git-lfs|ci-artifact|build-cache|container-registry|runner-disk)/.test(page))) { const html = file(path); check(/data-copy-results/.test(html) && /data-print-results/.test(html) && /data-reset-tool/.test(html), `${path}: Copy, Print, or Reset missing`); }
for (const path of expected.filter((page) => /postgresql-storage\/(vacuum-full|index-build|wal-retention|base-backup)/.test(page))) { const html = file(path); check(/data-copy-results/.test(html) && /data-print-results/.test(html) && /data-reset-tool/.test(html), `${path}: Copy, Print, or Reset missing`); }
for (const path of expected.filter((page) => /cost-power\/(nas-vs|das-vs|drive-cost|storage-electricity|drive-replacement|ups-size|full-storage)/.test(page))) check(/data-cost-shell/.test(file(path)), `${path}: cost workbench shell missing`);
check(!/Reserved for future user-managed badge|footer-slot/.test(file('partials/footer.html')+file('index.html')), 'Common badge placeholder remains');
for (const path of ['contact/index.html','privacy/index.html']) check(/mailto:canghun13@naver\.com/.test(file(path)), `${path}: confirmed contact email missing`);
if (failures.length) { console.error(`QA FAILED (${failures.length})`); failures.forEach((failure) => console.error(`- ${failure}`)); process.exit(1); }
console.log(`QA PASSED: ${expected.length} public HTML pages; metadata, links, sitemap, GA4, JSON-LD, JavaScript, calculation cases, Phase 1 regression, badge, and contact checks passed.`);
