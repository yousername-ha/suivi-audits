/* Parité des thèmes (ADR 0126, demande du RSSI du 01/01/2027) : le thème clair a les mêmes fenêtres que le thème sombre ;
   seules les couleurs changent. Une règle limitée à un seul thème ne porte donc ni dimension, ni marge, ni arrondi, ni
   disposition. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SRC = new URL('../src/', import.meta.url);
const sansCommentaires = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const feuilles = readdirSync(SRC)
  .filter((f) => /^verre.*\.css$/.test(f))
  .map((f) => ({ nom: f, css: sansCommentaires(readFileSync(new URL(f, SRC), 'utf8')) }));
/** Propriétés de structure : elles changent la taille, la place ou la forme. */
const STRUCTURE =
  /^(display|position|inset|top|right|bottom|left|float|order|flex|grid|gap|row-gap|column-gap|width|height|min-|max-|inline-size|block-size|margin|padding|font|line-height|letter-spacing|text-transform|overflow|transform|border-(radius|width|spacing|style)|--verre-(rayon|flou|texte-min|cible))/;
/** Décor du parcours ISO (étoiles masquées en clair), sans effet sur la disposition. */
const DECOR = /\.parcours-arbre__toile::(before|after)/;

describe('thèmes clair et sombre : même structure', () => {
  it('aucune règle propre à un thème ne change une dimension, une forme ou une disposition', () => {
    const ecarts: string[] = [];
    for (const { nom, css } of feuilles)
      for (const [, prelude, corps] of css.matchAll(/([^{};]*)\{([^{}]*)/g)) {
        if (!/data-mantine-color-scheme='(light|dark)'/.test(prelude!) || DECOR.test(prelude!)) continue;
        // Liste qui vise aussi les deux thèmes (`html[data-style='verre'] x, html…='dark' x`) : règle commune.
        if (prelude!.split(/,\s*(?=html)/).some((s) => !/color-scheme='/.test(s))) continue;
        for (const d of corps!.split(';')) {
          const p = d.split(':')[0]!.trim();
          if (STRUCTURE.test(p)) ecarts.push(`${nom} : ${prelude!.trim().replace(/\s+/g, ' ')} { ${d.trim()} }`);
        }
      }
    expect(ecarts).toEqual([]);
  });
});
