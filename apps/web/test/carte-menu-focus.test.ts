/* Menu « Actions sur la carte » (CARTO-16) : la page lui passe une nouvelle fonction de fermeture à chaque rendu. Quand
   l'effet de montage en dépendait, tout rendu de la page (enregistrement différé du cadrage, présence…) le relançait et
   remettait le focus sur la première entrée pendant la navigation au clavier. Lecture du code, sans rendu. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/carto/Construire.tsx'),
  'utf8',
);
const menu = src.slice(
  src.indexOf('export function MenuContextuel'),
  src.indexOf('/* ---', src.indexOf('export function MenuContextuel')),
);

describe('menu contextuel de la carte', () => {
  it('ne donne le focus à la première entrée qu’à l’ouverture, pas à chaque rendu de la page', () => {
    expect(menu).toContain('export function MenuContextuel');
    const effet =
      /useEffect\(\(\) => \{\s*ref\.current\?\.querySelector<HTMLButtonElement>\('\[role="menuitem"\]:not\(\[disabled\]\)'\)\?\.focus\(\);[\s\S]*?\n {2}\}, (\[[^\]]*\])\);/.exec(
        menu,
      );
    expect(effet?.[1]).toBe('[]');
  });

  it('ferme toujours le menu par un clic en dehors, avec la fonction de fermeture la plus récente', () => {
    expect(menu).toMatch(/if \(!ref\.current\?\.contains\(e\.target as Node\)\) fermer\.current\(\);/);
    expect(menu).toMatch(/useEffect\(\(\) => \{\s*fermer\.current = onClose;\s*\}, \[onClose\]\);/);
  });
});
