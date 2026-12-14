#!/usr/bin/env node
// Tell IndexNow (Bing, Yandex and others) which pages changed.
// Usage: git diff --name-only A B | node admin/scripts/indexnow.js
// Reads changed file paths on stdin, keeps public HTML pages, and submits their URLs.
const fs = require('fs');
const https = require('https');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const site = JSON.parse(fs.readFileSync(path.join(root, 'content/site.json'), 'utf8'));
const base = String(site.url || 'https://projectcostkit.com').replace(/\/$/, '');
const host = new URL(base).host;
const keyFile = fs.readdirSync(root).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) { console.log('No IndexNow key file found, skipping.'); process.exit(0); }
const key = keyFile.slice(0, -4);

const skip = /^(admin|content|demos|embed|assets|pinterest|\.github)\//;
const files = fs.readFileSync(0, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
const urls = [...new Set(files
  .filter((f) => f.endsWith('index.html') && !skip.test(f) && fs.existsSync(path.join(root, f)))
  .map((f) => base + '/' + f.replace(/index\.html$/, '')))];

if (!urls.length) { console.log('No changed pages to submit.'); process.exit(0); }
const body = JSON.stringify({ host, key, keyLocation: base + '/' + keyFile, urlList: urls.slice(0, 10000) });
const req = https.request('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) }
}, (res) => {
  let out = ''; res.on('data', (d) => { out += d; });
  res.on('end', () => { console.log('IndexNow', res.statusCode, urls.length + ' URLs', out.slice(0, 200)); urls.forEach((u) => console.log('  ' + u)); });
});
req.on('error', (e) => { console.log('IndexNow request failed:', e.message); });
req.end(body);
