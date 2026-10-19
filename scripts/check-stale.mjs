// Weekly freshness report, run by the link-check workflow. It reports and never edits the data:
//  - courses whose newest edition is three or more years old;
//  - possible new editions: for each course page whose address contains its year ("/2025/",
//    "fa25", "Spring23"), the same address with a later year, if that page exists.
// Usage: node scripts/check-stale.mjs [report.md]
import { readFileSync, writeFileSync } from 'node:fs';
import yaml from 'js-yaml';

const out = process.argv[2] ?? 'freshness-report.md';
const load = (path) => yaml.load(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const courses = load('src/data/courses.yaml');
const short = new Map(load('src/data/universities.yaml').map((u) => [u.id, u.short]));
const name = (c) => `${short.get(c.university)} ${c.code ? `${c.code}: ${c.title}` : c.title}`;
const thisYear = new Date().getUTCFullYear();
const STALE_AFTER = 3;

const newest = (c) => Math.max(...c.editions.map((e) => e.year));
const stale = courses.filter((c) => newest(c) <= thisYear - STALE_AFTER).sort((a, b) => newest(a) - newest(b));

// The address of a later edition, guessed by changing the year in the newest course page's address.
function guesses(url, from, to) {
  const found = new Set();
  if (url.includes(String(from))) found.add(url.replaceAll(String(from), String(to)));
  const [yy, ny] = [String(from).slice(-2), String(to).slice(-2)];
  const term = new RegExp(`(fall|spring|summer|winter|fa|sp|su|wi|f|s|w)${yy}(?!\\d)`, 'gi');
  if (term.test(url)) found.add(url.replace(term, (_, prefix) => prefix + ny));
  found.delete(url);
  return [...found];
}

const known = new Set(courses.flatMap((c) => c.editions.map((e) => e.url)));
const probes = [];
for (const c of courses) {
  const pages = c.editions.filter((e) => !e.video).sort((a, b) => b.year - a.year);
  const latest = pages[0];
  if (!latest) continue;
  // A year 50 years on cannot exist; if it answers too, the site serves a page for any address.
  const control = guesses(latest.url, latest.year, latest.year + 50)[0];
  for (let year = latest.year + 1; year <= thisYear + 1; year++) {
    for (const url of guesses(latest.url, latest.year, year)) if (!known.has(url)) probes.push({ course: c, from: latest.url, url, year, control });
  }
}

// A guess counts only if it answers 200 at its own path: many sites send missing pages to their
// home page, which would look like a hit.
async function exists(url) {
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000),
                                   headers: { 'User-Agent': 'Mozilla/5.0 (compatible; openunivcourses-freshness)' } });
    return res.ok && new URL(res.url).pathname.replace(/\/$/, '') === new URL(url).pathname.replace(/\/$/, '');
  } catch {
    return false;
  }
}
const hits = [];
for (let i = 0; i < probes.length; i += 6) {
  const batch = probes.slice(i, i + 6);
  const ok = await Promise.all(batch.map((p) => exists(p.url)));
  batch.forEach((p, j) => ok[j] && hits.push(p));
}
const catchAll = new Map();
for (const control of new Set(hits.map((h) => h.control))) catchAll.set(control, await exists(control));
const found = hits.filter((h) => !catchAll.get(h.control));

const lines = [];
lines.push('## Possible new editions', '');
if (found.length) {
  lines.push('These addresses answered with a page. Check each one by hand before adding it.', '');
  for (const h of found) lines.push(`- **${name(h.course)}**, ${h.year}: ${h.url} (guessed from ${h.from})`);
} else {
  lines.push(`None found (${probes.length} guessed addresses checked).`);
}
lines.push('', `## Courses with no edition since ${thisYear - STALE_AFTER}`, '');
if (stale.length) {
  lines.push('The newest listed edition is three or more years old. A newer run may exist, or the course may have ended.', '');
  for (const c of stale) lines.push(`- ${name(c)}: newest ${newest(c)}`);
} else {
  lines.push('None.');
}
writeFileSync(out, `${lines.join('\n')}\n`);
console.log(`${found.length} possible new edition(s) from ${probes.length} guesses; ${stale.length} course(s) with no edition since ${thisYear - STALE_AFTER}. Report: ${out}`);
