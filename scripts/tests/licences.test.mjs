import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { classerLicence, inventaire } from '../licences/auditer-dependances.mjs';
import { fichiersSources, preparerSource } from '../licences/preparer-source.mjs';

test('LICENSE est le texte GNU AGPL v3 officiel, intégral et inchangé', () => {
  const bytes = readFileSync(new URL('../../LICENSE', import.meta.url));
  assert.equal(bytes.length, 34523);
  assert.equal(
    createHash('sha256').update(bytes).digest('hex'),
    '0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0',
  );
});
test('Tous les manifestes applicatifs déclarent exactement AGPL-3.0-only', () => {
  for (const path of [
    'package.json',
    'apps/api/package.json',
    'apps/web/package.json',
    'packages/shared/package.json',
    'packages/ui/package.json',
    'tests/e2e/package.json',
  ])
    assert.equal(JSON.parse(readFileSync(new URL('../../' + path, import.meta.url))).license, 'AGPL-3.0-only');
});
test('Les trois images conservent licence, attributions et source', () => {
  for (const image of ['api', 'web', 'updater']) {
    const text = readFileSync(new URL('../../docker/' + image + '.Dockerfile', import.meta.url), 'utf8');
    assert.match(text, /org\.opencontainers\.image\.licenses="AGPL-3\.0-only"/);
    assert.match(text, /\/usr\/share\/suivi-audits/);
  }
});
test('Inventaire : distinguer production/outils et refuser les métadonnées pnpm en erreur', () => {
  const row = { name: 'fictif', versions: ['1.0.0'], homepage: 'https://example.invalid' };
  const all = { MIT: [row], 'MPL-2.0': [{ ...row, name: 'outil-fictif' }] };
  const result = inventaire(all, { MIT: [row] });
  assert.equal(result.find((p) => p.name === 'fictif').production, true);
  assert.equal(result.find((p) => p.name === 'outil-fictif').production, false);
  assert.throws(() => inventaire({ error: { code: 'indisponible' } }, {}));
  for (const license of ['GPL-2.0-only', 'CC-BY-NC-SA-4.0', 'UNLICENSED'])
    assert.equal(classerLicence(license), 'incompatibilite-ou-autorisation-necessaire');
  assert.equal(classerLicence('LicenseRef-inconnue'), 'validation-manuelle-requise');
});
test('Archive : sources modifiées incluses, secrets et dépendances installées exclus', () => {
  const root = mkdtempSync(join(tmpdir(), 'suivi-licence-test-'));
  try {
    for (const folder of ['apps/web/public', 'apps/api/src', 'apps/api/node_modules', '.git', 'docs/licences'])
      mkdirSync(join(root, folder), { recursive: true });
    for (const [path, value] of Object.entries({
      LICENSE: 'licence fictive',
      'NOTICE.md': 'notice',
      'AUTHORS.md': 'auteur',
      'pnpm-lock.yaml': 'fictif',
      'package.json': '{"version":"1.0.0"}',
      '.env': 'SECRET_FICTIF',
      'apps/api/src/modifie.ts': 'SOURCE MODIFIEE FICTIVE',
      'apps/api/node_modules/prive.js': 'EXCLU',
      '.git/config': 'EXCLU',
    }))
      writeFileSync(join(root, path), value);
    const files = fichiersSources(root);
    assert.ok(files.includes('apps/api/src/modifie.ts'));
    assert.ok(!files.some((path) => path.includes('node_modules') || path.startsWith('.git/') || path === '.env'));
    const metadata = preparerSource(root);
    const archive = join(root, 'apps/web/public/legal/source.tgz');
    const listed = spawnSync('tar', ['-tzf', archive], { encoding: 'utf8' });
    assert.equal(listed.status, 0);
    assert.match(listed.stdout, /apps\/api\/src\/modifie.ts/);
    assert.doesNotMatch(listed.stdout, /node_modules|\.git\/|\.env\n|public\/legal/);
    assert.equal(metadata.sourceSha256, createHash('sha256').update(readFileSync(archive)).digest('hex'));
    assert.equal(
      spawnSync('tar', ['-xOzf', archive, './apps/api/src/modifie.ts'], { encoding: 'utf8' }).stdout,
      'SOURCE MODIFIEE FICTIVE',
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
test('Le contenu non commercial bloque la publication libre tant que son statut reste non résolu', () => {
  const result = spawnSync(process.execPath, ['scripts/licences/verifier-redistribution.mjs'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /clausier-rssi-2026/);
});

test('Une configuration npm contenant une authentification ne part pas dans le source public', () => {
  const root = mkdtempSync(join(tmpdir(), 'suivi-licence-npm-'));
  try {
    for (const directive of ['password', '_auth', '//registry.example.invalid/:_authToken']) {
      writeFileSync(join(root, '.npmrc'), directive + '=FICTIF\n');
      assert.throws(() => fichiersSources(root), /secret de construction/);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('Un lien symbolique ne peut pas faire lire une configuration npm externe', () => {
  const root = mkdtempSync(join(tmpdir(), 'suivi-licence-lien-'));
  try {
    const external = join(root, 'configuration-externe');
    writeFileSync(external, 'registry=https://example.invalid\n');
    symlinkSync(external, join(root, '.npmrc'));
    assert.throws(() => fichiersSources(root), /Lien symbolique inattendu/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
