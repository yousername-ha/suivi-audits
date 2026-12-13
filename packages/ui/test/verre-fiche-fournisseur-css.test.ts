/* Fiche du fournisseur en style « Verre » : revue de goût visuel (demande du RSSI du 13/12/2026). Fenêtre de largeur fixe
   et corps de hauteur stable qui défile seul, pied plat sous un filet (ni plaque ni cadre), une échelle de titres de
   section, une paire de boutons avec survol et appui visibles (mouvement coupé sous prefers-reduced-motion), cibles de
   36 px au moins, bandeau MFA au ton « attention », matrice RACI sans cadre, aucun violet dans ces règles. Chaque règle
   est limitée au style « Verre ». */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const verre = readFileSync(new URL('../src/verre.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ');
const debut = verre.indexOf(
  "html[data-style='verre'] .mantine-Modal-content.fsv-fiche-fenetre:not([data-full-screen]) {",
);
const bloc = verre.slice(debut);

/** Corps de la première règle du bloc dont le sélecteur (blancs normalisés) se termine par `fin`. */
function corps(fin: string): string {
  const i = bloc.indexOf(`${fin} {`);
  if (i < 0) return '';
  return bloc.slice(i + fin.length + 2, bloc.indexOf('}', i));
}

describe('fiche du fournisseur « Verre »', () => {
  it('le bloc existe et chaque règle est limitée au style « Verre »', () => {
    expect(debut).toBeGreaterThan(0);
    for (const r of bloc.split('}').map((x) => x.split('{')[0]!.trim()))
      if (r && !r.startsWith('@media')) expect(r, r).toMatch(/^html\[data-style='verre'\]/);
  });
  it('largeur fixe, corps de hauteur stable : seul le panneau de l’onglet défile', () => {
    expect(
      corps("html[data-style='verre'] .mantine-Modal-content.fsv-fiche-fenetre:not([data-full-screen])"),
    ).toContain('width: min(var(--modal-size), 100%);');
    expect(corps("html[data-style='verre'] .mantine-Modal-content.fsv-fiche-fenetre > .mantine-Modal-body")).toContain(
      'overflow: hidden;',
    );
    const panneau = corps("html[data-style='verre'] .fsv-fiche-fenetre .fsv-fiche__onglets > .mantine-Tabs-panel");
    expect(panneau).toContain('flex: 1 1 var(--fsv-corps-min);');
    expect(panneau).toContain('min-height: 0;');
    expect(panneau).toContain('overflow: hidden auto;');
  });
  it('pied plat : filet en haut, fond de la fenêtre, ni plaque, ni cadre, ni ombre', () => {
    const pied = corps(
      "html[data-style='verre'][data-mantine-color-scheme] .mantine-Modal-content.fsv-fiche-fenetre .mantine-Modal-body .mantine-Group-root.fenetre-actions.fsv-fiche__pied:not(#_)",
    );
    for (const d of [
      'position: static;',
      'border: 0;',
      'border-block-start: var(--suivi-trait-l) solid var(--verre-ligne-trait);',
      'border-radius: 0;',
      'background: none;',
      'box-shadow: none;',
      'backdrop-filter: none;',
    ])
      expect(pied, d).toContain(d);
    // L'ancienne règle « verre presque opaque » ne vise plus que la fenêtre de l'indicateur.
    expect(verre).not.toMatch(/fenetre-actions:is\(\.fsv-fiche__pied, \.indv-pied\)/);
  });
  it('fermeture et retrait du logo : 36 px au moins', () => {
    expect(bloc).toContain('--fsv-cible: calc(var(--verre-cible-min) * 1.5);');
    const fermer = corps(
      "html[data-style='verre'][data-mantine-color-scheme] .mantine-Modal-content.fsv-fiche-fenetre .mantine-Modal-close:not(#_)",
    );
    expect(fermer).toContain('width: var(--fsv-cible);');
    expect(fermer).toContain('height: var(--fsv-cible);');
    expect(corps("html[data-style='verre'] .fsv-fiche-fenetre .mantine-ActionIcon-root.fsv-logo-retirer")).toContain(
      'min-height: var(--fsv-cible);',
    );
  });
  it('une échelle de titres de section, celle de la carte', () => {
    const titre = corps(
      "html[data-style='verre'][data-mantine-color-scheme] .fsv-fiche-fenetre h3.fsv-etiquette:not(#_)",
    );
    expect(titre).toContain('font-size: var(--verre-titre-carte);');
    expect(titre).toContain('font-weight: var(--verre-titre-carte-graisse);');
  });
  it('boutons : survol et appui visibles, mouvement coupé sous prefers-reduced-motion', () => {
    expect(bloc).toMatch(
      /:is\(:hover, :focus-visible\):not\(#_\) \{ border-color: color-mix\(in srgb, var\(--verre-bleu\)/,
    );
    expect(bloc).toMatch(/:active:not\( ?#_ ?\) \{ transform: translateY\(var\(--suivi-trait-l\)\); \}/);
    expect(bloc).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^}]*fsv-action[^}]*\{ transition: none; \}/);
  });
  it('bandeau MFA au ton « attention » : fond très léger et filet à gauche', () => {
    const mfa = corps(
      "html[data-style='verre'][data-mantine-color-scheme] .fsv-fiche-fenetre .mantine-Alert-root.fsv-alerte-mfa:not(#_)",
    );
    expect(mfa).toContain('border-inline-start: calc(var(--suivi-trait-l) * 3) solid var(--verre-ambre);');
    expect(mfa).toContain('background: color-mix(in srgb, var(--verre-ambre) 8%, transparent);');
  });
  it('matrice RACI sans cadre imbriqué et aucun violet dans la fiche', () => {
    expect(verre).not.toMatch(/html\[data-style='verre'\] \.fsv-raci \{[^}]*border:/);
    expect(bloc).not.toMatch(/violet|lavande/);
    expect(corps("html[data-style='verre'] .fsv-groupe > a")).toBe('');
    expect(verre).toContain("html[data-style='verre'] .fsv-groupe > a { color: var(--verre-bleu);");
  });
});
