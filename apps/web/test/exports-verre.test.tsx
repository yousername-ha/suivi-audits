/* Exports Excel en style « Verre » (dessin DocExports validé par le RSSI le 28/11/2026) : bandeau Classique / Pro, une
   carte par rubrique rendue par l'API (icône teintée selon la rubrique, nombre de feuilles, bouton « Exporter » dans le
   mode choisi une seule fois dans le bandeau : critique Verre, constat F106, 11/12/2026),
   export complet violet en dernier, dont le nombre de feuilles est la somme de celles des rubriques. Données fictives,
   rendu statique sans réseau. */
import { MantineProvider } from '@mantine/core';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  BandeauModesExport,
  GrilleExportsVerre,
  libelleFeuilles,
  totalFeuilles,
  type GroupeExport,
} from '../src/pages/ExportsVerre';

const html = (n: ReactNode) =>
  renderToStaticMarkup(createElement(MantineProvider, null, n))
    .replace(/&#x27;/g, '’')
    .replace(/&amp;/g, '&');
const texte = (h: string) =>
  h
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const rien = () => undefined;

const groupes: GroupeExport[] = [
  { id: 'audit', titre: 'Rubrique fictive A', description: 'Description fictive A.', feuilles: 4 },
  { id: 'ec', titre: 'Rubrique fictive B', description: 'Description fictive B.', feuilles: 1 },
  { id: 'zz', titre: 'Rubrique fictive C', description: 'Description fictive C.', feuilles: 2 },
];

describe('nombre de feuilles', () => {
  it('export complet : somme des feuilles des rubriques ; libellé au singulier ou au pluriel', () => {
    expect(totalFeuilles(groupes)).toBe(7);
    expect(totalFeuilles([])).toBe(0);
    expect(libelleFeuilles(1)).toBe('1 feuille');
    expect(libelleFeuilles(7)).toBe('7 feuilles');
  });
});

describe('rendu « Verre »', () => {
  it('bandeau : ce que contiennent les modes Classique et Pro', () => {
    // Critique Verre, constat F106 (11/12/2026) : le bandeau porte désormais le choix du mode (props mode et onMode).
    const t = texte(html(<BandeauModesExport mode="std" onMode={rien} />));
    expect(t).toContain('Classique Données brutes, filtres activés');
    expect(t).toContain('Pro Mise en forme avec sommaire et pagination');
  });

  it('bandeau : choix unique du mode, boutons à état (constat F106)', () => {
    const std = html(<BandeauModesExport mode="std" onMode={rien} />);
    expect(std).toContain('role="group" aria-label="Format des classeurs"');
    expect(std.match(/<button/g)).toHaveLength(2);
    expect([...std.matchAll(/aria-pressed="(true|false)"/g)].map((m) => m[1])).toEqual(['true', 'false']);
    const pro = html(<BandeauModesExport mode="pro" onMode={rien} />);
    expect([...pro.matchAll(/aria-pressed="(true|false)"/g)].map((m) => m[1])).toEqual(['false', 'true']);
  });

  it('un seul bouton par carte, quel que soit le mode (constat F106)', () => {
    for (const mode of ['std', 'pro'] as const) {
      const h = html(<GrilleExportsVerre groupes={groupes} mode={mode} onExport={rien} />);
      expect(h.match(/<button/g)).toHaveLength(4);
      expect(texte(h)).not.toMatch(/Classique|Pro\b/);
    }
  });

  it('une carte par rubrique dans l’ordre de l’API, puis l’export complet violet en dernier', () => {
    const h = html(<GrilleExportsVerre groupes={groupes} mode="std" onExport={rien} />);
    expect([...h.matchAll(/data-groupe="([^"]+)"/g)].map((m) => m[1])).toEqual(['audit', 'ec', 'zz', 'all']);
    expect(h.match(/data-complet="true"/g)).toHaveLength(1);
    expect(h).toMatch(/data-groupe="all" data-complet="true"/);
    const t = texte(h);
    // Critique Verre, constat F106 (11/12/2026) : « Classique Pro » sur chaque carte → un seul bouton « Exporter ».
    expect(t).toContain('Rubrique fictive A Description fictive A. 4 feuilles Exporter');
    expect(t).toContain('Rubrique fictive B Description fictive B. 1 feuille Exporter');
    expect(t).toContain('Export complet Toutes les rubriques, une feuille par jeu de données. 7 feuilles Exporter');
  });

  it('boutons nommés comme le rendu classique ; Pro mis en avant sur l’export complet seulement', () => {
    // Critique Verre, constat F106 (11/12/2026) : les deux noms viennent du mode choisi dans le bandeau (un rendu par mode).
    const std = html(<GrilleExportsVerre groupes={groupes} mode="std" onExport={rien} />);
    const h = html(<GrilleExportsVerre groupes={groupes} mode="pro" onExport={rien} />);
    expect(std).toContain('aria-label="Excel classique : Rubrique fictive A"');
    expect(h).toContain('aria-label="Excel pro : Rubrique fictive A"');
    expect(std).toContain('aria-label="Excel classique : export complet"');
    expect(h).toContain('aria-label="Excel pro : export complet"');
    expect(std).not.toContain('Excel pro :');
    expect(h).not.toContain('Excel classique :');
    expect(h.match(/data-pro="true"/g)).toHaveLength(1);
    expect(h).toMatch(/data-pro="true" aria-label="Excel pro : export complet"/);
  });

  it('liste des rubriques pas encore lue : pas de nombre de feuilles inventé pour l’export complet', () => {
    const t = texte(html(<GrilleExportsVerre groupes={undefined} mode="std" onExport={rien} />));
    // Critique Verre, constat F106 (11/12/2026) : « Classique Pro » → « Exporter ».
    expect(t).toBe('Export complet Toutes les rubriques, une feuille par jeu de données. Exporter');
  });
});

describe('branchement sur le style d’instance', () => {
  const source = readFileSync(new URL('../src/pages/Exports.tsx', import.meta.url), 'utf8');
  it('rendu Verre seulement pour le style « Verre », même appel de téléchargement', () => {
    expect(source).toContain("const verre = useMe().appearance.style === 'verre';");
    expect(source).toContain('if (verre)');
    expect(source).toContain('download(`/api/suivi/export?groupe=${groupe}&mode=${mode}');
    expect(source).toContain('onExport={(g, mode) => lien(g, mode)()}');
    // Constat F106 : un seul choix de mode, partagé par le bandeau et la grille.
    expect(source).toContain('<BandeauModesExport mode={modeVerre} onMode={setModeVerre} />');
    expect(source).toContain('mode={modeVerre}');
  });
});
