/** Recette autonome des mentions légales ; API anonyme synthétique, aucun compte ni stockage serveur. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'),
  temporary = mkdtempSync(join(tmpdir(), 'suivi-licence-browser-')),
  port = Number(process.env.LICENCE_PORT || 3011),
  base = `http://127.0.0.1:${port}`;
const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
  { cwd: join(root, 'apps/web'), stdio: ['ignore', 'pipe', 'pipe'] },
);
let browser;
const errors = [],
  results = [];
try {
  await new Promise((yes, no) => {
    server.stdout.once('data', yes);
    server.once('error', no);
    server.once('exit', (code) => no(Error('Serveur arrêté : ' + code)));
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    const data =
      path === '/api/auth/me'
        ? {
            stage: 'anon',
            csrf: null,
            user: null,
            permissions: [],
            mfaRequired: true,
            webauthn: false,
            passwordMinLength: 12,
            appName: 'suivi-audits',
            orgName: 'Organisation FICTIVE',
            orgSite: '',
            appearance: { theme: 'auto', densite: 'normale', style: 'clair', fenetres: 'accent' },
            preferences: null,
            version: '7.8.0',
          }
        : path === '/api/setup'
          ? { needed: false, adminExists: true }
          : [];
    return route.fulfill({ json: data });
  });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + '/login');
    await page.getByRole('link', { name: 'Code source', exact: true }).waitFor();
    assert.equal(await page.getByRole('link', { name: 'AGPL-3.0-only' }).getAttribute('href'), '/legal/LICENSE');
    assert.equal(
      await page.getByRole('link', { name: 'Code source', exact: true }).getAttribute('href'),
      '/legal/source.tgz',
    );
    assert.equal(
      await page.getByRole('link', { name: 'Crédits', exact: true }).getAttribute('href'),
      '/legal/AUTHORS.md',
    );
    assert.ok((await page.locator('html').evaluate((element) => element.scrollWidth)) <= width + 1);
    await page.screenshot({ path: join(temporary, `connexion-${width}.png`), fullPage: true });
    results.push({ name: `Connexion anonyme, licence et source à ${width}px`, passed: true });
  }
  const license = await page.request.get(base + '/legal/LICENSE');
  assert.equal(license.status(), 200);
  assert.equal(
    createHash('sha256')
      .update(await license.body())
      .digest('hex'),
    '0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0',
  );
  const manifest = await (await page.request.get(base + '/legal/source.json')).json();
  const archive = await page.request.get(base + '/legal/source.tgz');
  assert.equal(archive.status(), 200);
  assert.equal(
    createHash('sha256')
      .update(await archive.body())
      .digest('hex'),
    manifest.sourceSha256,
  );
  assert.ok(manifest.files.some((f) => f.path === 'docker/api.Dockerfile'));
  assert.ok(manifest.files.some((f) => f.path === 'apps/web/src/components/Licence.tsx'));
  const notices = await (await page.request.get(base + '/legal/dependances/index.json')).json();
  assert.ok(notices.some((n) => n.name === 'react'));
  results.push({ name: 'Licence officielle, archive et notices npm accessibles sans authentification', passed: true });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ results, errors, captures: temporary }, null, 2));
  writeFileSync(join(temporary, 'resultats.json'), JSON.stringify({ results, errors }, null, 2));
} finally {
  await browser?.close();
  const stopped = new Promise((yes) => server.once('exit', yes));
  server.kill();
  await stopped;
}
