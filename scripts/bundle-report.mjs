/**
 * Standardized First Load JS measurement for Next.js 16 (Turbopack).
 *
 * Method: starts `next start` on an ephemeral port, fetches the rendered HTML of each
 * route, extracts every unique `<script src="/_next/static/chunks/*.js">` tag (the exact
 * initial JS downloaded on first load, excluding `next/dynamic` lazy chunks), and sums
 * their gzipped byte sizes from `.next/static/chunks/`.
 *
 * Usage:
 *   npm run build && npm run bundle:report
 *   node scripts/bundle-report.mjs / /products /cart /wishlist
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';

const PORT = Number(process.env.BUNDLE_REPORT_PORT) || 3098;
const BASE = `http://127.0.0.1:${PORT}`;
const DEFAULT_ROUTES = ['/', '/products', '/search?q=panjabi', '/products/cotton-panjabi-deep-test'];
const routes = process.argv.slice(2).length > 0 ? process.argv.slice(2) : DEFAULT_ROUTES;

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // keep waiting
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function measureHtmlInitialJs(html) {
  const matches = [...html.matchAll(/\/_next\/(static\/chunks\/[^"']+\.js)/g)].map((m) => m[1]);
  const uniq = [...new Set(matches)];
  let totalBytes = 0;
  for (const rel of uniq) {
    const full = path.join(process.cwd(), '.next', rel);
    if (fs.existsSync(full)) {
      totalBytes += zlib.gzipSync(fs.readFileSync(full)).length;
    }
  }
  return { totalKB: totalBytes / 1024, chunkCount: uniq.length };
}

const server = spawn('npx.cmd', ['next', 'start', '-p', String(PORT)], {
  cwd: process.cwd(),
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: true,
});

try {
  await waitForServer(`${BASE}/`);
  console.log('Route'.padEnd(38) + 'Status  Initial JS (gzip)  Chunks');
  console.log('-'.repeat(72));
  for (const route of routes) {
    const res = await fetch(`${BASE}${route}`);
    const html = await res.text();
    const { totalKB, chunkCount } = measureHtmlInitialJs(html);
    console.log(
      `${route.padEnd(38)}${String(res.status).padEnd(8)}${`${totalKB.toFixed(1)} KB`.padEnd(19)}${chunkCount}`
    );
  }
} finally {
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(server.pid), '/f', '/t'], { stdio: 'ignore' });
  } else {
    server.kill('SIGTERM');
  }
}
