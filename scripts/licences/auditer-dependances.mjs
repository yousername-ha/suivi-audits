/** Métadonnées de l'installation pnpm figée ; classification technique, pas une consultation juridique. */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PERMISSIVES = new Set([
  'MIT',
  'ISC',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'Unlicense',
  'CC-BY-4.0',
  '(MIT OR CC0-1.0)',
]);
export function classerLicence(license) {
  if (PERMISSIVES.has(license)) return 'compatible-sous-reserve-des-obligations';
  if (license === 'MPL-2.0') return 'copyleft-par-fichier-a-respecter';
  if (['GPL-2.0-only', 'CC-BY-NC-SA-4.0', 'CC-BY-NC-4.0', 'CC-BY-ND-4.0', 'UNLICENSED'].includes(license))
    return 'incompatibilite-ou-autorisation-necessaire';
  return 'validation-manuelle-requise';
}
export function inventaire(all, production) {
  if (all.error || production.error)
    throw Error('Inventaire pnpm en erreur ; aucun résultat ne peut être déclaré vérifié.');
  const prod = new Set(
    Object.values(production).flatMap((rows) => rows.flatMap((row) => row.versions.map((v) => row.name + '@' + v))),
  );
  return Object.entries(all)
    .flatMap(([license, rows]) =>
      rows.flatMap((row) =>
        row.versions.map((version) => ({
          name: row.name,
          version,
          license,
          production: prod.has(row.name + '@' + version),
          assessment: classerLicence(license),
          noticeFiles: (row.paths || [])
            .filter(
              (path) =>
                existsSync(resolve(path, 'package.json')) &&
                JSON.parse(readFileSync(resolve(path, 'package.json'), 'utf8')).version === version,
            )
            .flatMap((path) =>
              readdirSync(path).filter((name) => /^(LICEN[SC]E|COPYING|NOTICE|COPYRIGHT)([.-].*)?$/i.test(name)),
            )
            .filter((name, index, all) => all.indexOf(name) === index),
          homepage: /^https?:\/\//.test(row.homepage || '') ? row.homepage : null,
        })),
      ),
    )
    .sort((a, b) => (a.name + '@' + a.version).localeCompare(b.name + '@' + b.version));
}
function pnpm(prod) {
  const cli = process.env.npm_execpath;
  const args = ['licenses', 'list', ...(prod ? ['--prod'] : []), '--json'];
  const result = spawnSync(cli ? process.execPath : 'pnpm', cli ? [cli, ...args] : args, {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (result.status !== 0) throw Error(result.stderr || result.stdout || 'pnpm indisponible');
  return JSON.parse(result.stdout);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const option = (key) => {
    const i = process.argv.indexOf(key);
    return i < 0 ? null : process.argv[i + 1];
  };
  const all = option('--input'),
    prod = option('--production');
  const packages = inventaire(
    all ? JSON.parse(readFileSync(all, 'utf8')) : pnpm(false),
    prod ? JSON.parse(readFileSync(prod, 'utf8')) : pnpm(true),
  );
  const report = {
    schema: 1,
    baseCommit: '836ea703d818908984eb78139a9697cf74b142ff',
    generatedAt: new Date().toISOString(),
    lockfileSha256: createHash('sha256')
      .update(readFileSync(resolve(ROOT, 'pnpm-lock.yaml')))
      .digest('hex'),
    method:
      'pnpm licenses list --json et --prod, installation --frozen-lockfile ; versions installées sur Linux. Les variantes optionnelles non installées ne sont pas attestées.',
    scope: 'Dépendances npm ; les images OS, binaires Go et contenus sont examinés séparément.',
    counts: {
      packages: packages.length,
      production: packages.filter((p) => p.production).length,
      noticeReviewRequired: packages.filter((p) => !p.noticeFiles.length).length,
      reviewRequired: packages.filter(
        (p) => !['compatible-sous-reserve-des-obligations', 'copyleft-par-fichier-a-respecter'].includes(p.assessment),
      ).length,
    },
    packages,
  };
  writeFileSync(resolve(ROOT, 'docs/licences/DEPENDANCES.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report.counts));
}
