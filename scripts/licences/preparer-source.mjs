/** Archive du source réellement compilé, sans dépendances installées, secrets ni historique Git. */
import { createHash } from 'node:crypto';
import {
  existsSync,
  constants,
  openSync,
  closeSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const IGNORES = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  'playwright-report',
  'test-results',
  '.donnees-dev',
  '.legacy-data',
  '__pycache__',
  'certs',
  'backups',
  '.pilote',
  '__captures__',
]);
const ROOT_FILES =
  /^(LICENSE|NOTICE\.md|AUTHORS\.md|README\.md|CONTRIBUTING\.md|AGENTS\.md|CHANGELOG\.md|installer\.sh|package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|tsconfig[^/]*\.json|eslint\.config\.[cm]?js|\.npmrc|\.dockerignore|\.gitignore|\.prettierrc\.json|\.prettierignore|\.env\.example|docker-compose[^/]*\.ya?ml)$/;

function noticesDependances(root, destination) {
  const store = join(root, 'node_modules/.pnpm'),
    notices = [];
  if (!existsSync(store)) return;
  const out = join(destination, 'dependances');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const entry of readdirSync(store)) {
    const modules = join(store, entry, 'node_modules');
    if (!existsSync(modules)) continue;
    const candidates = readdirSync(modules).flatMap((name) =>
      name.startsWith('@')
        ? readdirSync(join(modules, name)).map((child) => join(modules, name, child))
        : [join(modules, name)],
    );
    for (const directory of candidates) {
      if (lstatSync(directory).isSymbolicLink() || !existsSync(join(directory, 'package.json'))) continue;
      const pkg = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
      let licenseFiles = readdirSync(directory).filter((name) =>
        /^(LICEN[SC]E|COPYING|NOTICE|COPYRIGHT)([.-].*)?$/i.test(name),
      );
      const dedicatedNotice = licenseFiles.length > 0;
      if (!dedicatedNotice) {
        licenseFiles = readdirSync(directory).filter((name) => /^README([.-].*)?$/i.test(name));
        if (
          typeof pkg.main === 'string' &&
          !pkg.main.includes('..') &&
          /\.[cm]?js$/.test(pkg.main) &&
          existsSync(join(directory, pkg.main))
        )
          licenseFiles.push(pkg.main);
        licenseFiles.push('package.json');
      }
      for (const file of licenseFiles) {
        if (!lstatSync(join(directory, file)).isFile()) continue;
        const target = `${pkg.name}@${pkg.version}-${file}`.replace(/[^A-Za-z0-9._@-]/g, '_');
        writeFileSync(join(out, target), readFileSync(join(directory, file)));
        notices.push({
          name: pkg.name,
          version: pkg.version,
          license: pkg.license ?? null,
          dedicatedNotice,
          file: target,
        });
      }
    }
  }
  writeFileSync(join(out, 'index.json'), JSON.stringify(notices, null, 2) + '\n', 'utf8');
}

export function fichiersSources(root) {
  const files = [];
  function walk(path) {
    const rel = relative(root, path).split('\\').join('/'),
      name = rel.split('/').at(-1);
    if (
      IGNORES.has(name) ||
      name.startsWith('.pilote') ||
      name.startsWith('.jeton') ||
      name.startsWith('.tmp-e2e') ||
      /[\r\n]/.test(rel) ||
      (name.startsWith('.env') && name !== '.env.example') ||
      /\.(pem|key|p12|sqlite3?|dump|pyc|log)$/.test(name) ||
      rel.startsWith('apps/web/public/legal/')
    )
      return;
    if (name === '.npmrc') {
      // Ouvrir avant toute vérification de chemin ; contrôler et lire le même descripteur.
      let descriptor;
      try {
        descriptor = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
        if (!fstatSync(descriptor).isFile()) throw Error('Configuration npm non régulière : ' + rel);
        if (/^\s*(?:[^=]*(?:_auth(?:Token)?|_password)|password)\s*=/im.test(readFileSync(descriptor, 'utf8')))
          throw Error(
            'Configuration npm authentifiée exclue de la mise à disposition publique ; utiliser un secret de construction.',
          );
      } catch (error) {
        if (error.code === 'ELOOP') throw Error('Lien symbolique inattendu dans le source : ' + rel, { cause: error });
        throw error;
      } finally {
        if (descriptor !== undefined) closeSync(descriptor);
      }
      files.push(rel);
      return;
    }
    const stat = lstatSync(path);
    if (stat.isSymbolicLink()) throw Error('Lien symbolique inattendu dans le source : ' + rel);
    if (stat.isDirectory()) for (const child of readdirSync(path).sort()) walk(join(path, child));
    else if (stat.isFile()) files.push(rel);
  }
  for (const name of readdirSync(root).sort()) if (ROOT_FILES.test(name)) walk(join(root, name));
  for (const name of [
    'apps',
    'packages',
    'scripts',
    'docker',
    'tests',
    'docs/licences',
    'docs/adr',
    'docs/INSTALLATION.md',
    'docs/ARCHITECTURE.md',
  ])
    if (existsSync(join(root, name))) walk(join(root, name));
  return [...new Set(files)].sort();
}

export function preparerSource(root = ROOT, destination = join(root, 'apps/web/public/legal')) {
  mkdirSync(destination, { recursive: true });
  const files = fichiersSources(root),
    temp = mkdtempSync(join(tmpdir(), 'suivi-source-'));
  try {
    if (!files.includes('LICENSE') || !files.includes('pnpm-lock.yaml'))
      throw Error('Source incomplet : licence ou lockfile absent.');
    const manifest = files.map((path) => ({
      path,
      sha256: createHash('sha256')
        .update(readFileSync(join(root, path)))
        .digest('hex'),
    }));
    const list = join(temp, 'files');
    writeFileSync(list, files.map((path) => './' + path).join('\n') + '\n', 'utf8');
    const tar = spawnSync('tar', ['-czf', join(destination, 'source.tgz'), '-T', list], {
      cwd: root,
      encoding: 'utf8',
    });
    if (tar.status !== 0) throw Error('Création du source impossible : ' + (tar.stderr || tar.error?.message));
    const revision = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' });
    const changes = spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' });
    const metadata = {
      license: 'AGPL-3.0-only',
      version: JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version,
      baseRevision: revision.status === 0 ? revision.stdout.trim() : null,
      workingTreeModified: changes.status === 0 ? Boolean(changes.stdout.trim()) : null,
      sourceSha256: createHash('sha256')
        .update(readFileSync(join(destination, 'source.tgz')))
        .digest('hex'),
      files: manifest,
    };
    for (const name of ['LICENSE', 'NOTICE.md', 'AUTHORS.md'])
      writeFileSync(join(destination, name), readFileSync(join(root, name)));
    const fonts = join(root, 'packages/ui/src/fonts');
    if (existsSync(fonts)) {
      mkdirSync(join(destination, 'polices'), { recursive: true });
      for (const name of readdirSync(fonts).filter((name) => name.startsWith('LICENSE')))
        writeFileSync(join(destination, 'polices', name), readFileSync(join(fonts, name)));
    }
    writeFileSync(join(destination, 'source.json'), JSON.stringify(metadata, null, 2) + '\n', 'utf8');
    noticesDependances(root, destination);
    return metadata;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const metadata = preparerSource();
  console.log(`Source correspondant : ${metadata.files.length} fichiers, version ${metadata.version}.`);
}
