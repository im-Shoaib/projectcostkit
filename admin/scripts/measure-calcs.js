#!/usr/bin/env node
/*
 * Measures how tall each calculator is once it has rendered, at phone, tablet and desktop widths,
 * and saves the numbers to content/calc-heights.json. build.js uses them to reserve that space
 * while calc.js loads, so the page does not shift (Core Web Vitals CLS).
 *
 *   node build.js 2027-12-31          build with every scheduled post live
 *   node admin/scripts/measure-calcs.js http://localhost:8780
 *   node build.js                     rebuild for today
 * Needs Playwright (npm i -g playwright) and a local server for the site folder.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const base = (process.argv[2] || 'http://localhost:8780').replace(/\/$/, '');
const WIDTHS = [390, 760, 1366]; // phone (<640), tablet (640-860), desktop (>860)

(async () => {
  const posts = fs.readdirSync(path.join(ROOT, 'content/posts')).filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'content/posts', f), 'utf8')))
    .filter(p => p.tool && p.status !== 'draft' && fs.existsSync(path.join(ROOT, 'blog', p.slug, 'index.html')));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const out = {};
  for (const w of WIDTHS) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    await page.route(/googletagmanager|google-analytics/, r => r.abort());
    for (const p of posts) {
      await page.goto(base + '/blog/' + p.slug + '/', { waitUntil: 'load' });
      await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => { const c = document.querySelector('.post-hero .calc'); return c && !c.querySelector('.calc-loading'); }, null, { timeout: 10000 });
      await page.evaluate(() => document.fonts.ready);
      const h = await page.evaluate(() => Math.round(document.querySelector('.post-hero .calc').getBoundingClientRect().height));
      (out[p.slug] = out[p.slug] || []).push(h);
    }
    await page.close();
  }
  await browser.close();
  const sorted = {};
  Object.keys(out).sort().forEach(k => { sorted[k] = out[k]; });
  fs.writeFileSync(path.join(ROOT, 'content/calc-heights.json'), JSON.stringify(sorted, null, 1) + '\n');
  console.log('Measured ' + Object.keys(sorted).length + ' calculators.');
})().catch(e => { console.error(e); process.exit(1); });
