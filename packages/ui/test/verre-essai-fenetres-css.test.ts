/* Essai des fenêtres et icônes en verre (« verre 2 », décision du RSSI du 29/11/2026) : section finale de verre.css.
   Essai désactivé, rien ne change : chaque règle de la section exige l'attribut data-fenetres-verre='verre2' (posé par le
   bouton de l'en-tête, apps/web/src/fenetres-verre.ts) et, sauf l'état du bouton lui-même, le mode sombre ; aucune autre
   règle de la feuille ne lit cet attribut. Lisibilité : textes de 13 px au moins, graisse 500 au moins, texte secondaire
   #c9d2f0. Valeurs des dessins FicheRole, FicheIncident, FicheFaille et IconesVerre. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const brut = readFileSync(new URL('../src/verre.css', import.meta.url), 'utf8');
const TITRE = 'ESSAI : FENÊTRES ET ICÔNES EN VERRE';
const debut = brut.lastIndexOf('/* ====', brut.indexOf(TITRE));
// La section s'arrête au bandeau suivant (essai du menu épuré, 30/11/2026), sinon à la fin de la feuille.
const suivant = brut.indexOf('/* ====', brut.indexOf('==== */', brut.indexOf(TITRE)) + 1);
const fin = suivant < 0 ? brut.length : suivant;
const sansCommentaires = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const section = sansCommentaires(brut.slice(debut, fin));
const avant = sansCommentaires(brut.slice(0, debut));
const apres = sansCommentaires(brut.slice(fin));
const ESSAI = "html[data-style='verre'][data-fenetres-verre='verre2']";
const SOMBRE = ":not([data-mantine-color-scheme='light'])";

interface Regle {
  prelude: string;
  corps: string;
  condition: string;
}
function regles(texte: string, condition = ''): Regle[] {
  const out: Regle[] = [];
  let i = 0;
  while (i < texte.length) {
    const ouvre = texte.indexOf('{', i);
    if (ouvre < 0) {
      expect(texte.slice(i).trim(), 'texte hors règle').toBe('');
      break;
    }
    let profondeur = 0,
      j = ouvre;
    for (; j < texte.length; j++) {
      if (texte[j] === '{') profondeur++;
      else if (texte[j] === '}' && --profondeur === 0) break;
    }
    const prelude = texte.slice(i, ouvre).trim().replace(/\s+/g, ' ');
    const corps = texte.slice(ouvre + 1, j);
    if (prelude.startsWith('@')) out.push(...regles(corps, prelude));
    else out.push({ prelude, corps, condition });
    i = j + 1;
  }
  return out;
}
function selecteurs(prelude: string): string[] {
  const out: string[] = [];
  let profondeur = 0,
    d = 0;
  for (let k = 0; k < prelude.length; k++) {
    if (prelude[k] === '(') profondeur++;
    else if (prelude[k] === ')') profondeur--;
    else if (prelude[k] === ',' && profondeur === 0) {
      out.push(prelude.slice(d, k).trim());
      d = k + 1;
    }
  }
  out.push(prelude.slice(d).trim());
  return out.map((s) => s.replace(/\s+/g, ' '));
}
const liste = regles(section);
const corps = (motif: RegExp) =>
  liste
    .filter((r) => motif.test(r.prelude))
    .map((r) => r.corps)
    .join('\n');

describe('verre.css, essai « verre 2 » : sans effet tant que l’essai est désactivé', () => {
  it('la section existe et contient des règles', () => {
    expect(debut).toBeGreaterThan(0);
    expect(liste.length).toBeGreaterThan(20);
  });

  it('chaque sélecteur exige l’attribut de l’essai et le mode sombre (sauf l’état du bouton)', () => {
    for (const r of liste)
      for (const s of selecteurs(r.prelude)) {
        expect(s.startsWith(ESSAI), s).toBe(true);
        if (!s.endsWith(".fenetres-bascule[aria-pressed='true']")) expect(s.startsWith(ESSAI + SOMBRE), s).toBe(true);
      }
  });

  it('aucune autre règle de la feuille ne lit l’attribut de l’essai ; data-fenetres (style de l’instance) intact', () => {
    expect(avant).not.toContain('data-fenetres-verre');
    expect(apres).not.toContain('data-fenetres-verre');
    expect(brut).not.toMatch(/data-fenetres='verre2'/);
  });

  it('seules les conditions @media sont employées, sans flou propre', () => {
    const conditions = [...new Set(liste.map((r) => r.condition).filter(Boolean))];
    for (const c of conditions) expect(c.startsWith('@media'), c).toBe(true);
    const flous = [...section.matchAll(/(?:-webkit-)?backdrop-filter:\s*([^;]+);/g)].map((m) => m[1]!.trim());
    for (const f of flous) expect(f).toBe('none');
  });
});

describe('verre.css, essai « verre 2 » : lisibilité', () => {
  it('aucune taille de texte sous 13 px', () => {
    const tailles = [...section.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1]!.trim());
    expect(tailles.length).toBeGreaterThan(0);
    for (const t of tailles) expect(t).toBe('var(--verre-texte-min)');
  });

  it('graisse 500 au moins', () => {
    const graisses = [...section.matchAll(/font-weight:\s*([^;]+);/g)].map((m) => Number(m[1]));
    expect(graisses.length).toBeGreaterThan(0);
    for (const g of graisses) expect(g).toBeGreaterThanOrEqual(500);
  });

  it('texte secondaire #c9d2f0 dans les fenêtres ; contraste renforcé : texte secondaire au texte', () => {
    const fenetre = liste.find(
      (r) =>
        !r.condition && /:is\(\.mantine-Modal-content, \.mantine-Drawer-content:not\(\.nav-tiroir\)\)$/.test(r.prelude),
    );
    expect(fenetre?.corps).toMatch(/--verre-secondaire:\s*#c9d2f0;/);
    expect(fenetre?.corps).toMatch(/--verre-secondaire-2:\s*#c9d2f0;/);
    expect(fenetre?.corps).toMatch(/--mantine-color-dimmed:\s*var\(--verre-secondaire-2\);/);
    const contraste = liste.find((r) => r.condition === '@media (prefers-contrast: more)');
    expect(contraste?.corps).toMatch(/--verre-secondaire:\s*var\(--verre-texte\);/);
  });
});

describe('verre.css, essai « verre 2 » : valeurs des dessins', () => {
  it('fenêtres : bleu nuit profond à halos, liseré bleuté, teinte de la fiche en haut à gauche', () => {
    const f = corps(/^\S+ :is\(\.mantine-Modal-content, \.mantine-Drawer-content:not\(\.nav-tiroir\)\)$/);
    expect(f).toContain('linear-gradient(165deg, #121b3a 0%, #0b1229 50%, #070c1d 100%)');
    expect(f).toContain('color-mix(in srgb, var(--verre2-teinte) 40%, transparent)');
    expect(f).toContain('rgba(45, 212, 191, 0.22)');
    expect(f).toContain('rgba(99, 102, 241, 0.3)');
    expect(f).toContain('rgba(59, 130, 246, 0.22)');
    expect(f).toMatch(/border:\s*1px solid rgba\(148, 170, 255, 0\.24\);/);
    expect(f).toMatch(/inset 0 1px 0 rgba\(255, 255, 255, 0\.16\)/);
  });

  it('blocs en verre teinté de bleu, champs en creux bleu nuit', () => {
    const f = corps(/^\S+ :is\(\.mantine-Modal-content, \.mantine-Drawer-content:not\(\.nav-tiroir\)\)$/);
    expect(f.replace(/\s+/g, ' ')).toContain(
      '--verre-surface: linear-gradient( 160deg, rgba(120, 140, 255, 0.1), rgba(60, 80, 180, 0.04) 60%, rgba(20, 30, 70, 0.1) );',
    );
    expect(f).toMatch(/--verre-bord:\s*rgba\(148, 170, 255, 0\.18\);/);
    expect(f).toMatch(/--verre-creux-fond:\s*rgba\(3, 8, 24, 0\.6\);/);
    expect(f).toMatch(/--verre-creux-bord:\s*rgba\(148, 170, 255, 0\.2\);/);
  });

  it('pied en plaque bleutée, aussi pour les fenêtres à onglets (rôle, fournisseur, indicateur)', () => {
    const pied = liste.find((r) => r.prelude.includes('.fenetre-actions') && r.corps.includes('background'));
    expect(pied?.corps).toContain('linear-gradient(150deg, rgba(130, 150, 255, 0.14), rgba(40, 60, 140, 0.06))');
  });

  it('icônes en tuiles de verre : bulles du menu, pastilles des fiches, Compte et administration', () => {
    const tuile = liste.find((r) => r.prelude.includes('.rolev-pastille') && r.corps.includes('border-radius: 32%'));
    for (const c of [
      ".nav-neon .mantine-NavLink-section[data-position='left']",
      '.rolev-pastille',
      '.indv-pastille',
      '.fsv-initiales--grand',
    ])
      expect(tuile?.prelude).toContain(c);
    expect(tuile?.corps).toContain('color-mix(in srgb, var(--verre2-vif) 19%, transparent) 55%');
    expect(tuile?.corps).toMatch(/border:\s*1px solid rgba\(255, 255, 255, 0\.26\);/);
    const admin = liste.find(
      (r) =>
        r.condition === '@media (min-width: 64em)' && /\.nav-administration \.mantine-NavLink-root$/.test(r.prelude),
    );
    expect(admin?.corps).toMatch(/border-radius:\s*32%;/);
  });

  it('transparence réduite et contraste renforcé : fond uni, champs opaques', () => {
    const repli = liste.find(
      (r) => r.condition === '@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)',
    );
    expect(repli?.corps).toMatch(/--verre-surface:\s*var\(--verre-surface-opaque\);/);
    expect(repli?.corps).toMatch(/background:\s*linear-gradient\(165deg, #121b3a 0%, #0b1229 50%, #070c1d 100%\);/);
  });
});
