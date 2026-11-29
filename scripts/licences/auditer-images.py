"""Inventaire local des images de recette : métadonnées OCI, licences APK et modules Go liés."""
import hashlib
import json
import os
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOCKER = ['docker', '--host=unix:///var/run/docker.sock']
ENV = {key: value for key, value in os.environ.items() if key not in (
    'DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_TLS', 'DOCKER_TLS_VERIFY', 'DOCKER_CERT_PATH')}


def command(*args):
    return subprocess.check_output(DOCKER + list(args), env=ENV)


def read_image(image, path):
    return command('run', '--rm', '--network', 'none', '--entrypoint', 'cat', image, path)


def inventory():
    images = []
    for component in ('api', 'web', 'updater'):
        image = f'suivi-audits-codex-agpl-{component}:audit'
        info = json.loads(command('image', 'inspect', image))[0]
        labels = info['Config']['Labels'] or {}
        assert labels.get('org.opencontainers.image.licenses') == 'AGPL-3.0-only'
        license_bytes = read_image(image, '/usr/share/suivi-audits/LICENSE')
        assert hashlib.sha256(license_bytes).hexdigest() == '0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0'
        source = json.loads(read_image(image, '/usr/share/suivi-audits/source.json'))
        assert hashlib.sha256(read_image(image, '/usr/share/suivi-audits/source.tgz')).hexdigest() == source['sourceSha256']
        packages = []
        for record in read_image(image, '/lib/apk/db/installed').decode().split('\n\n'):
            fields = {line[0]: line[2:] for line in record.splitlines() if len(line) >= 2 and line[1] == ':'}
            if 'P' in fields:
                packages.append({'name': fields['P'], 'version': fields.get('V'),
                                 'license': fields.get('L'), 'origin': fields.get('o'),
                                 'buildCommit': fields.get('c'),
                                 'sourceRecipeTree': ('https://gitlab.alpinelinux.org/alpine/aports/-/tree/' + fields['c']) if fields.get('c') else None})
        modules = None
        if component in ('web', 'updater'):
            binary = 'caddy' if component == 'web' else 'cosign'
            modules = json.loads(read_image(image, f'/usr/share/suivi-audits/{binary}/modules.json'))
        if component == 'web':
            served = json.loads(read_image(image, '/srv/legal/source.json'))
            assert hashlib.sha256(read_image(image, '/srv/legal/source.tgz')).hexdigest() == served['sourceSha256']
        images.append({'component': component, 'imageId': info['Id'],
                       'applicationLicense': labels['org.opencontainers.image.licenses'],
                       'sourceSha256': source['sourceSha256'], 'apkPackages': sorted(packages, key=lambda p: p['name']),
                       'go': modules})
    return {'schema': 1, 'inspectedAt': datetime.now(timezone.utc).isoformat(),
            'scope': 'Images locales de recette construites dans la copie Codex, avant commit ; aucune publication. Licences APK déclarées et candidats déduits des notices Go, pas un avis juridique ni un SBOM SPDX exhaustif.',
            'images': images}


if __name__ == '__main__':
    report = inventory()
    (ROOT / 'docs/licences/IMAGES.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps([{'component': image['component'], 'apkPackages': len(image['apkPackages']),
                       'goModules': len(image['go']['modules']) if image['go'] else 0} for image in report['images']]))
