"""Construit depuis Git le ZIP local de recette EBIOS, sans copier le poste."""
import argparse
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[2]
SOURCES = (
    "apps", "packages", "db", "tests/e2e/package.json",
    "scripts/evaluation-verre/porte.ts", ".npmrc", "package.json",
    "pnpm-lock.yaml", "pnpm-workspace.yaml", "tsconfig.base.json",
)


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="Nouveau fichier ZIP")
    parser.add_argument("--captures", type=Path, help="Dossier contenant Carte.png et Chemin.png du jeu fictif")
    args = parser.parse_args()
    head = git("rev-parse", "HEAD").decode().strip()
    # Une révision documentaire ne doit pas changer le nom des volumes.
    version = git("log", "-1", "--format=%H", head, "--", *SOURCES).decode().strip()[:8]
    date = datetime.fromtimestamp(int(git("show", "-s", "--format=%ct", head)), timezone.utc)
    pnpm = json.loads(git("show", head + ":package.json"))["packageManager"]
    files = {}
    for name in ("Demarrer.cmd", "Arreter.cmd", "Diagnostic.cmd", "compose.yaml", "LISEZ-MOI.txt"):
        raw = git("show", f"{head}:scripts/evaluation-verre/windows/{name}")
        text = raw.decode().replace("\r\n", "\n").replace("@@VERSION@@", version).replace("@@PNPM@@", pnpm)
        if name.endswith((".cmd", ".txt")):
            text = text.replace("\n", "\r\n")
        files[name] = text.encode("utf-8-sig" if name.endswith(".txt") else "utf-8")
    files["application.tar.gz"] = git("archive", "--format=tar.gz", head, *SOURCES)
    if args.captures:
        for name in ("Carte.png", "Chemin.png"):
            files[name] = (args.captures / name).read_bytes()
    with ZipFile(args.destination, "x") as archive:
        for name, data in files.items():
            entry = ZipInfo("SMSI-Windows/" + name, date.timetuple()[:6])
            entry.create_system = 3
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
    print(f"{args.destination} · application {version} · dépôt {head}")


if __name__ == "__main__":
    main()
