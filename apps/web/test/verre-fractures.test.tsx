/* Fractures visibles (critique « Verre » du 08/12/2026, P1 décidée par le RSSI). Textes, tous styles : statut d'un élément
   de registre en toutes lettres (F6) et état vide explicite de la carte « Référentiels activés » (F18). Mise en page du
   style « Verre » : calendrier des plans (F8), cases du résumé des cartes de périmètre (F9), noms de la cartographie sur
   plusieurs lignes et aperçu replié (F10), repères des colonnes des incidents et de la veille (F12, F13). Objets fictifs,
   rendu statique sans réseau. */
import { MantineProvider } from '@mantine/core';
import { businessDefaults, type BusinessPolicy, type GrcObject } from '@suivi/shared';
import type { CartoObject, MapNode } from '@suivi/shared/carto';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ReferentielsVides } from '../src/grc/Overview';
import {
  estimerLargeur,
  LIBELLE_MIN_ECRAN,
  NOM_LIGNES_MAX,
  Noeud,
  nomAgrandiLignes,
  ZoomLibelles,
  type EtatNoeud,
} from '../src/carto/rendu';
import { LARGEUR_CARTE, LARGEUR_CARTE_VERRE } from '../src/pilotage/disposition-perimetres';
import { ETATS_FICHES, libelleEtatFiche } from '../src/pilotage/etats-fiches';
import { formuleOuverts, ouvertsAccordes } from '../src/pilotage/resume-perimetre';
import { statutElement } from '../src/registres/statut-element';

const source = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const html = (n: ReactNode) =>
  renderToStaticMarkup(createElement(MantineProvider, null, createElement(MemoryRouter, null, n)))
    .replace(/&#x27;/g, '’')
    .replace(/&amp;/g, '&');
const texte = (h: string) =>
  h
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const element = (kind: GrcObject['kind'], data: Record<string, unknown>) =>
  ({ id: `fictif-${kind}`, smsiId: 'perimetre-fictif', kind, name: 'Élément fictif', data }) as unknown as GrcObject;

describe('F6 : statut d’un élément de registre en toutes lettres (tous styles)', () => {
  it('action : libellé de la politique du périmètre, à défaut celui de la politique par défaut', () => {
    expect(statutElement(element('action', { status: 'todo' }))).toEqual({ libelle: 'À faire', etat: 'attention' });
    expect(statutElement(element('action', { status: 'progress' }))).toEqual({ libelle: 'En cours', etat: 'info' });
    expect(statutElement(element('action', { status: 'done' }))).toEqual({ libelle: 'Terminée', etat: 'succes' });
    expect(statutElement(element('action', { status: 'blocked' }))?.etat).toBe('erreur');
    const politique: BusinessPolicy = {
      ...businessDefaults(),
      statuses: [
        { id: 'todo', label: 'À lancer', terminal: false, color: '#718975' },
        { id: 'progress', label: 'Engagée', terminal: false, color: '#637D90' },
        { id: 'done', label: 'Soldée', terminal: true, color: '#527E63' },
      ],
    };
    expect(statutElement(element('action', { status: 'progress' }), politique)?.libelle).toBe('Engagée');
    expect(statutElement(element('action', { status: 'done' }), politique)?.libelle).toBe('Soldée');
  });

  it('écart : libellés des fiches du Pilotage, efficacité vérifiée signalée', () => {
    expect(statutElement(element('nonconformity', { status: 'open' }))).toEqual({
      libelle: 'Ouvert',
      etat: 'attention',
    });
    expect(statutElement(element('nonconformity', { status: 'progress' }))).toEqual({
      libelle: 'En cours',
      etat: 'info',
    });
    expect(statutElement(element('nonconformity', { status: 'closed' }))).toEqual({ libelle: 'Clos', etat: 'succes' });
    expect(statutElement(element('nonconformity', { status: 'effectiveness' }))?.libelle).toBe('À vérifier');
    expect(statutElement(element('nonconformity', { status: 'open', effectiveness: 'effective' }))).toEqual({
      libelle: 'Efficacité vérifiée',
      etat: 'succes',
    });
  });

  it('aucune valeur technique anglaise affichée ; sans statut, rien (« — » dans le tableau)', () => {
    for (const status of ['todo', 'progress', 'blocked', 'done', 'cancelled'])
      expect(statutElement(element('action', { status }))?.libelle).not.toBe(status);
    for (const status of ['draft', 'open', 'progress', 'effectiveness', 'closed'])
      expect(statutElement(element('nonconformity', { status }))?.libelle).toBe(ETATS_FICHES[status]);
    expect(statutElement(element('task_series', {}))).toBeNull();
    expect(statutElement(element('action', { status: '' }))).toBeNull();
    // Valeur inconnue : rendue telle quelle, jamais un libellé inventé.
    expect(libelleEtatFiche('inconnu_fictif')).toBe('inconnu_fictif');
  });

  it('la fiche du registre passe par l’étiquette d’état, et la liste du Pilotage par les mêmes libellés', () => {
    const registres = source('registres/Registres.tsx');
    expect(registres).not.toContain("typeof o.data.status === 'string' ? o.data.status : '—'");
    expect(registres).toContain('statutElement(o, politiqueDe(o.smsiId))');
    expect(registres).toContain('<StatusChip etat={statut.etat}>{statut.libelle}</StatusChip>');
    expect(registres).toContain("queryKey: ['grc', smsi, 'policy']");
    expect(source('pilotage/Registry.tsx')).toContain('const stateLabel = libelleEtatFiche;');
  });
});

describe('F18 : « Référentiels activés » sans ligne (tous styles)', () => {
  it('message explicite et lien vers la Bibliothèque de référentiels', () => {
    const h = html(createElement(ReferentielsVides));
    expect(texte(h)).toContain('Aucun référentiel activé.');
    expect(h).toMatch(/<a[^>]*href="\/pilotage\/bibliotheque"[^>]*>Bibliothèque de référentiels<\/a>/);
  });

  it('jamais un tableau vide : l’état vide remplace le tableau quand la liste est vide', () => {
    const overview = source('grc/Overview.tsx');
    expect(overview).toMatch(/sections\.frameworks\.length === 0 \? \(\s*<ReferentielsVides \/>/);
  });
});

describe('F8 : calendrier des plans (repère du style « Verre »)', () => {
  it('le tableau porte la classe de la frise ; intitulé entier en info-bulle et dans le texte lu', () => {
    const plans = source('pilotage/Plans.tsx');
    expect(plans).toContain('<Table className="plan-calendrier">');
    expect(plans).toContain("title={`${p.title || '(sans titre)'} — ${libelle}`}");
    expect(plans).toMatch(/onClick=\{\(\) => onOuvrir\(p\.id\)\}\s*>\s*\{p\.title \|\| '\(sans titre\)'\}/);
  });
});

describe('F9 : cases du résumé des cartes de périmètre', () => {
  it('accord calculé, sans « (s) » : féminin pour les actions, masculin pour les écarts', () => {
    expect(ouvertsAccordes(0, true)).toBe('ouverte');
    expect(ouvertsAccordes(1, true)).toBe('ouverte');
    expect(ouvertsAccordes(12, true)).toBe('ouvertes');
    expect(ouvertsAccordes(1, false)).toBe('ouvert');
    expect(ouvertsAccordes(5, false)).toBe('ouverts');
    expect(formuleOuverts({ ouverts: 12, enRetard: 1 }, true)).toBe('12 ouvertes · 1 en retard');
    expect(formuleOuverts({ ouverts: 1, enRetard: 0 }, false)).toBe('1 ouvert · 0 en retard');
    expect(formuleOuverts({ ouverts: 1200, enRetard: 3 }, false)).toMatch(/^1\s200 ouverts · 3 en retard$/);
  });

  it('carte repliée plus large en style « Verre » seulement ; chiffre, puis un libellé court par ligne', () => {
    expect(LARGEUR_CARTE_VERRE).toBeGreaterThan(LARGEUR_CARTE);
    const cartes = source('pilotage/CartesPerimetres.tsx');
    expect(cartes).toContain('const largeurRepliee = verre ? LARGEUR_CARTE_VERRE : LARGEUR_CARTE;');
    expect(cartes).toContain('<small>{ouvertsAccordes(c.ouverts, feminin)}</small>');
    expect(cartes).toContain('<small>{n(c.enRetard)} en retard</small>');
  });
});

describe('F10 : noms de la cartographie sur plusieurs lignes (style « Verre »)', () => {
  const DEFAUT_1440 = 0.5331;
  const z = { k: DEFAUT_1440, mesurer: estimerLargeur };
  const fs = LIBELLE_MIN_ECRAN / DEFAUT_1440;
  const LONG = 'Attentes des patients et des familles en matière de confidentialité';

  it('trois lignes au plus, coupées entre les mots, chacune dans la largeur ; « … » si le nom ne tient pas', () => {
    const r = nomAgrandiLignes(LONG, z, { x0: 54, x1: 204, haut: 4, bas: 196 })!;
    expect(NOM_LIGNES_MAX).toBe(3);
    expect(r.lignes).toHaveLength(3);
    expect(r.coupe).toBe(true);
    expect(r.lignes.at(-1)!.endsWith('…')).toBe(true);
    for (const l of r.lignes) expect(estimerLargeur(l, fs)).toBeLessThanOrEqual(150);
    // Les deux premières lignes sont des mots entiers du nom, dans l'ordre.
    expect(LONG.startsWith(`${r.lignes[0]} ${r.lignes[1]}`)).toBe(true);
    expect(r.fs * DEFAUT_1440).toBeCloseTo(13, 6);
  });

  it('nom court : une seule ligne, rien de coupé ; hauteur trop faible : moins de lignes, jamais hors de la case', () => {
    expect(nomAgrandiLignes('Achats', z, { x0: 54, x1: 204, haut: 4, bas: 196 })).toMatchObject({
      lignes: ['Achats'],
      coupe: false,
    });
    const bas = nomAgrandiLignes(LONG, z, { x0: 54, x1: 204, haut: 0, bas: fs * 2.3 })!;
    expect(bas.lignes).toHaveLength(2);
    expect(bas.y - 0.35 * fs - fs / 2 + fs + (bas.lignes.length - 1) * bas.interligne).toBeLessThanOrEqual(fs * 2.3);
    expect(nomAgrandiLignes(LONG, z, { x0: 54, x1: 204, haut: 0, bas: fs * 0.8 })).toBeNull();
  });

  it('case d’un enjeu à 1440 : le nom occupe la moitié basse au lieu d’être coupé à une douzaine de lettres', () => {
    const etat: EtatNoeud = {
      sel: false,
      dim: false,
      hit: false,
      edit: false,
      src: false,
      view: 'context',
      std: ['ISO 27001'],
      cont: false,
      inaccessible: false,
    };
    const enjeu: CartoObject = {
      ref: 'external_issue:fictif-1',
      type: 'external_issue',
      name: LONG,
      std: ['ISO 27001'],
    };
    const n: MapNode = { x: 0, y: 0, w: 260, h: 90, label: LONG };
    const h = renderToStaticMarkup(
      createElement(
        'svg',
        null,
        createElement(
          ZoomLibelles.Provider,
          { value: z },
          createElement(Noeud, { ref_: enjeu.ref, n, o: enjeu, st: etat }),
        ),
      ),
    ).replace(/&#x27;/g, '’');
    const lignes = [...h.matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)].map((m) => m[1]!.trim());
    expect(lignes.length).toBeGreaterThanOrEqual(2);
    expect(lignes.length).toBeLessThanOrEqual(3);
    expect(lignes.join(' ').replace(/…$/, '').length).toBeGreaterThan(20);
    expect(h).toContain('data-nom-coupe=""');
  });

  it('aperçu replié par défaut en style « Verre », ouvert par un bouton de la colonne de zoom', () => {
    const canevas = source('carto/Canevas.tsx');
    expect(canevas).toContain('const [apercu, setApercu] = useState(!p.lisibilite);');
    expect(canevas).toMatch(/aria-label="Aperçu de la carte"\s*aria-pressed=\{apercu\}/);
    expect(canevas).toContain('{apercu && <Apercu scene={p.scene} vp={vp} size={size} setVp={setVp} />}');
  });
});

describe('F12 et F13 : repères des colonnes à garder sur une ligne', () => {
  it('registre des incidents : référence, qualification et RETEX', () => {
    const incidents = source('incidents/Incidents.tsx');
    expect(incidents).toContain('<Table.Td className="incident-ref">');
    expect(incidents.match(/<Table\.Td className="incident-pastille">/g)).toHaveLength(2);
  });

  it('veille réglementaire : champ de fréquence repérable et état de la source', () => {
    expect(source('components/ChampFrequence.tsx')).toContain('className="champ-frequence"');
    expect(source('veille-reglementaire/VeilleReglementaire.tsx')).toContain(
      '<Table.Td className="veille-etat-source">',
    );
  });
});
