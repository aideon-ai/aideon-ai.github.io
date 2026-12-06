// Design check for every site served from aideon-ai.github.io.
// Usage, from a folder with playwright and axe-core installed (for example Engineering's site/):
//   node <this file> <main-site-dir> <project-path>=<built-dir> [...]
//   node ../../aideon-ai.github.io/tools/design-check.mjs ../../aideon-ai.github.io engineering=dist
// It serves the folders as GitHub Pages would, crawls every linked page, and reports values that
// differ between pages, accessibility violations and theme sharing. It exits 1 on any finding.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, resolve as resolvePath } from 'node:path';
import { createRequire } from 'node:module';
// Load the test tools from the working folder, which has them installed.
const require = createRequire(process.cwd() + '/');
const { chromium } = require('playwright');
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const MAIN = resolvePath(process.argv[2] ?? '.');
const projects = process.argv.slice(3).map((arg) => { const [name, dir] = arg.split('='); return { prefix: '/' + name, dir: resolvePath(dir) }; });
const types = { '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json','.xml':'application/xml' };
async function resolve(root, p) { let f = join(root, p); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); await stat(f); return f; } catch { return null; } }
const server = createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const project = projects.find(({ prefix }) => p === prefix || p.startsWith(prefix + '/'));
  const root = project ? project.dir : MAIN; const rel = project ? p.slice(project.prefix.length) || '/' : p;
  let f = await resolve(root, rel), status = 200;
  if (!f) { status = 404; f = await resolve(root, '/404.html'); }
  if (!f) { r.writeHead(404, {'content-type':'text/html'}); r.end('<!doctype html><title>Site not found · GitHub Pages</title><h1>404</h1>'); return; }
  r.writeHead(status, {'content-type': types[extname(f)] || 'application/octet-stream'}); r.end(await readFile(f));
});
await new Promise(d => server.listen(0, '127.0.0.1', d));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

// Crawl
const seen = new Set(), queue = ['/', '/no-such-page/', ...projects.flatMap(({ prefix }) => [prefix + '/', prefix + '/no-such-page/'])], pages = [], broken = [];
const crawler = await browser.newPage();
while (queue.length) {
  const path = queue.shift(); if (seen.has(path)) continue; seen.add(path);
  const res = await crawler.goto(origin + path);
  const expected404 = path.includes('no-such-page');
  if (res.status() !== 200 && !expected404) { broken.push(path + ' ' + res.status()); continue; }
  pages.push(path);
  const links = await crawler.$$eval('a[href]', as => as.map(a => a.href));
  for (const l of links) { const u = new URL(l); if (u.origin !== origin) continue; let p = u.pathname; if (!seen.has(p) && !/\.(png|webp|svg|xml|txt|md)$/.test(p)) queue.push(p); }
}

function tokens() {
  const cs = (e) => e ? getComputedStyle(e) : null;
  const q = (s) => document.querySelector(s);
  const header = q('header'); const brand = q('header a'); const brandImg = header?.querySelector('img');
  const h1 = q('main h1, h1'); const h2 = q('main h2'); const h3 = q('main h3'); const p = q('main p');
  const contentLink = [...document.querySelectorAll('main a')].find(a => a.closest('p, li') && !a.closest('nav'));
  const btn = [...document.querySelectorAll('main a')].find(a => parseFloat(cs(a).paddingTop) >= 10 && cs(a).backgroundColor !== 'rgba(0, 0, 0, 0)');
  const visibleButtons = [...document.querySelectorAll('header button, header summary')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().width > 0).map(e => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 20));
  const f = (e) => e ? cs(e).fontFamily.split(',')[0].replace(/"/g, '').replace(' Variable', '') : null;
  const r = (e) => e ? e.getBoundingClientRect() : null;
  return {
    title: document.title, lang: document.documentElement.lang, description: q('meta[name=description]')?.content || null,
    favicon: q('link[rel~=icon]')?.getAttribute('href'), ogImage: q('meta[property="og:image"]')?.content || null,
    bodyBg: cs(document.body).backgroundColor, bodyColor: cs(document.body).color, bodyFont: f(document.body), bodySize: cs(p || document.body).fontSize,
    headerBg: cs(header)?.backgroundColor, headerH: Math.round(r(header)?.height), headerBorder: cs(header)?.borderBottomColor,
    brandX: Math.round(r(brand)?.x), brandText: brand?.textContent.replace(/\s+/g, ' ').trim(), brandSize: cs(brand)?.fontSize, brandWeight: cs(brand)?.fontWeight,
    markSrc: brandImg?.getAttribute('src')?.replace(/^.*\//, ''), markW: Math.round(r(brandImg)?.width), markBg: brandImg ? cs(brandImg.parentElement).backgroundColor : null,
    h1Font: f(h1), h1Weight: h1 && cs(h1).fontWeight, h1Color: h1 && cs(h1).color, h2Font: f(h2), h3Font: f(h3),
    linkColor: contentLink && cs(contentLink).color, linkDeco: contentLink && cs(contentLink).textDecorationLine,
    btnBg: btn && cs(btn).backgroundColor, btnRadius: btn && cs(btn).borderRadius, btnColor: btn && cs(btn).color,
    footer: !!q('footer'), headerButtons: visibleButtons.join(' + '),
    hOverflow: document.documentElement.scrollWidth > window.innerWidth,
    h1Size: h1 && cs(h1).fontSize, h1Line: h1 && cs(h1).lineHeight, h1X: Math.round(r(h1)?.x),
    tagSize: (q('main h1 + p, .hero .tagline') && cs(q('main h1 + p, .hero .tagline')).fontSize) || null,
    btnFont: btn && cs(btn).fontSize, btnPad: btn && cs(btn).padding,
    navFirstX: Math.round(r(q('header nav a'))?.x) || null, navWeight: q('header nav a') && cs(q('header nav a')).fontWeight,
    themeSelect: [...document.querySelectorAll('header select')].some(e => e.getBoundingClientRect().width > 0),
    githubIcon: [...document.querySelectorAll('header a[href^="https://github.com"]')].some(e => e.getBoundingClientRect().width > 0 && e.querySelector('svg')),
  };
}
const results = [];
for (const path of pages) for (const [scheme, width] of [['light', 1440], ['dark', 1440], ['light', 390], ['dark', 390]]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: scheme });
  await page.goto(origin + path); await page.evaluate(() => document.fonts.ready);
  const t = await page.evaluate(tokens);
  let axe = null;
  await page.waitForFunction(() => [...document.querySelectorAll('.expressive-code pre')].every(b => b.scrollWidth <= b.clientWidth || b.tabIndex === 0), null, { timeout: 5000 }).catch(() => {});
  if (width === 1440) { await page.addScriptTag({ content: axeSource }); axe = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(v => `${v.id}(${v.nodes.length})`)); }
  results.push({ path, scheme, width, ...t, axe });
  await page.close();
}
const themeChecks = [];
for (const { prefix } of projects) { const context = await browser.newContext({ colorScheme: 'light' }); const page = await context.newPage();
  await page.goto(origin + prefix + '/'); await page.selectOption('starlight-theme-select select', 'dark');
  await page.goto(origin + '/'); themeChecks.push([prefix + ': project dark -> main', await page.evaluate(() => document.documentElement.dataset.theme + ' ' + getComputedStyle(document.body).backgroundColor)]);
  await page.selectOption('.theme-select select', 'light');
  await page.goto(origin + prefix + '/'); themeChecks.push([prefix + ': main light -> project', await page.evaluate(() => document.documentElement.dataset.theme + ' ' + getComputedStyle(document.body).backgroundColor + ' select=' + document.querySelector('starlight-theme-select select').value)]);
  await page.selectOption('starlight-theme-select select', 'auto');
  await page.goto(origin + '/'); themeChecks.push([prefix + ': project auto -> main (system light)', await page.evaluate(() => document.documentElement.dataset.theme + ' select=' + document.querySelector('.theme-select select').value)]);
  await context.close(); }
await browser.close(); server.close();
// Values every page must share, per colour scheme and width.
const shared = ['bodyBg', 'bodyColor', 'bodyFont', 'headerBg', 'headerH', 'headerBorder', 'brandX', 'brandSize', 'brandWeight', 'markSrc', 'markW', 'markBg', 'h1Font', 'h1Weight', 'h1Color', 'lang', 'navWeight'];
const findings = [...broken.map((b) => 'broken link: ' + b)];
for (const scheme of ['light', 'dark']) for (const width of [1440, 390]) {
  const rows = results.filter((r) => r.scheme === scheme && r.width === width);
  for (const key of shared) {
    const values = new Map();
    for (const r of rows) values.set(String(r[key]), [...(values.get(String(r[key])) ?? []), r.path]);
    if (values.size > 1) findings.push(`${scheme} ${width}px ${key}: ` + [...values].map(([v, ps]) => `${ps.length}× ${v} (e.g. ${ps[0]})`).join(' | '));
  }
  for (const r of rows) if (r.hOverflow) findings.push(`${scheme} ${width}px horizontal overflow: ${r.path}`);
}
for (const r of results) for (const v of r.axe ?? []) findings.push(`accessibility ${r.scheme}: ${r.path} ${v}`);
for (const [name, value] of themeChecks) {
  const expected = name.includes('dark ->') ? 'dark' : 'light';
  if (!value.startsWith(expected)) findings.push(`theme ${name}: ${value}`);
}
console.log(`${pages.length} pages, ${results.length} views checked.`);
console.log(findings.length ? findings.join('\n') : 'No differences, accessibility violations or theme problems.');
process.exit(findings.length ? 1 : 0);
