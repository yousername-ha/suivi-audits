import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const racine = new URL('../../', import.meta.url);
const lire = (chemin) => readFileSync(new URL(chemin, racine), 'utf8');
const compose = lire('docker-compose.yml');

// Bloc d'un service du compose : de « ␠␠nom: » à la ligne suivante au même niveau.
function service(nom) {
  const debut = compose.search(new RegExp(`^  ${nom}:\\n`, 'm'));
  assert.notEqual(debut, -1, `service ${nom} absent`);
  const reste = compose.slice(debut + 1);
  const fin = reste.search(/\n {2}[a-z#][^\n]*\n|\n\S/);
  return fin === -1 ? reste : reste.slice(0, fin);
}

test('les images du compose et des Dockerfiles sont épinglées par empreinte', () => {
  // Images tierces seulement : les images du projet (GHCR) sont versionnées, signées et attestées par la publication.
  const images = [...compose.matchAll(/^\s+image: (?![*$]|ghcr\.io\/)(\S+)/gm)].map((m) => m[1]);
  // PostgreSQL 18, clamav et freshclam (le moteur 17 de la migration est retiré, ADR 0117) : la lecture n'est pas aveugle.
  assert.ok(images.length >= 3);
  assert.ok(images.some((image) => image.startsWith('postgres:18-alpine@')));
  assert.equal(images.filter((image) => image.startsWith('clamav/clamav:')).length, 2);
  for (const image of images) assert.match(image, /@sha256:[0-9a-f]{64}$/, image);
  for (const fichier of ['api', 'web', 'updater']) {
    const args = [...lire(`docker/${fichier}.Dockerfile`).matchAll(/^ARG \w+_IMAGE=(\S+)/gm)].map((m) => m[1]);
    assert.ok(args.length >= 1, fichier);
    for (const image of args) assert.match(image, /@sha256:[0-9a-f]{64}$/, `${fichier}: ${image}`);
  }
  assert.match(lire('docker/updater.Dockerfile'), /^FROM alpine:\S+@sha256:[0-9a-f]{64}/m);
});

test('les compilations Go des images réessaient les échecs réseau sans désactiver la vérification des modules', () => {
  for (const fichier of ['web', 'updater']) {
    const dockerfile = lire(`docker/${fichier}.Dockerfile`);
    assert.match(dockerfile, /essayer\(\) \{/, fichier);
    assert.match(dockerfile, /essayer go build /, fichier);
    assert.doesNotMatch(dockerfile, /GONOSUMDB|GONOSUMCHECK|GOFLAGS=.*-insecure|GOSUMDB=off|GONOSUMDB/, fichier);
  }
  assert.match(lire('docker/web.Dockerfile'), /essayer go mod download /);
});

test("l'antivirus n'est relié qu'au réseau interne dédié, durci et sans privilège", () => {
  assert.match(compose, /^ {2}antivirus: \{ internal: true \}/m);
  const clamd = service('clamav');
  assert.match(clamd, /networks: \[antivirus\]/);
  assert.doesNotMatch(clamd, /backend|av_update|edge/);
  for (const bloc of [clamd, service('freshclam')]) {
    assert.match(bloc, /read_only: true/);
    assert.match(bloc, /cap_drop: \[ALL\]/);
    assert.match(bloc, /pids_limit: \d+/);
    assert.match(bloc, /user: '100:101'/);
    assert.doesNotMatch(bloc, /cap_add/);
  }
  assert.match(clamd, /clamav:\/var\/lib\/clamav:ro/);
  assert.match(service('freshclam'), /networks: \[av_update\]/);
  assert.match(service('freshclam'), /CLAMAV_NO_CLAMD: 'true'/);
  // La base et la sortie Internet ne rejoignent jamais le réseau de l'antivirus.
  for (const nom of ['db', 'web', 'gateway', 'updater']) assert.doesNotMatch(service(nom), /antivirus/, nom);
  assert.match(service('app'), /networks: \[backend, edge, antivirus, assistant\]/);
});

test("le relais de l'assistant est facultatif, seul à sortir, durci, sans base ni secret (ADR 0086)", () => {
  assert.match(compose, /^ {2}assistant: \{ internal: true \}/m);
  assert.match(compose, /^ {2}assistant_sortie: \{\}/m);
  const relais = service('assistant-relais');
  assert.match(relais, /profiles: \['assistant'\]/);
  assert.match(relais, /networks: \[assistant, assistant_sortie\]/);
  assert.match(relais, /read_only: true/);
  assert.match(relais, /cap_drop: \[ALL\]/);
  assert.match(relais, /pids_limit: \d+/);
  assert.doesNotMatch(relais, /cap_add|volumes:|env_file|secrets|backend|edge|antivirus|DB_HOST/);
  // L'API ne rejoint que le réseau interne du relais ; aucun autre service ne rejoint la sortie de l'assistant.
  assert.doesNotMatch(service('app'), /assistant_sortie/);
  for (const nom of ['db', 'web', 'gateway', 'updater', 'clamav', 'freshclam'])
    assert.doesNotMatch(service(nom), /assistant/, nom);
});

test("l'exécutant peut abandonner ses privilèges, sans autre capacité (veille, connecteurs, courriel)", () => {
  const updater = service('updater');
  assert.match(updater, /cap_drop: \[ALL\]/);
  // SETUID et SETGID : passage au compte nobody (65534) sans groupe supplémentaire ; rien d'autre que le strict nécessaire.
  assert.match(updater, /cap_add: \[CHOWN, FOWNER, DAC_OVERRIDE, SETUID, SETGID\]/);
  const worker = readFileSync(new URL('../exploitation-worker.py', import.meta.url), 'utf8');
  const appels = worker.match(/user=65534[^\n]*/g) ?? [];
  assert.ok(appels.length >= 3, 'appels sous le compte nobody');
  for (const appel of appels) assert.match(appel, /group=65534, extra_groups=\[\]/, appel);
});

test('la base garde les réglages de mémoire et le JIT coupé décidés après le banc de performance', () => {
  const db = service('db');
  for (const reglage of ['shared_buffers=256MB', 'work_mem=16MB', 'effective_cache_size=768MB', 'jit=off'])
    assert.match(db, new RegExp(`- ${reglage}\\n`), reglage);
  // Le cache partagé tient dans la limite mémoire du conteneur.
  assert.match(db, /mem_limit: 1g/);
});
