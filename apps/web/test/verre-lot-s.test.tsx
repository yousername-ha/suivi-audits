/* Critique Verre du 11/12/2026, lot S (cohérence du système visuel) : puces d'état qui portent leur sens (F40, F41),
   compteurs en pastille numérique (F39), bouton plein de l'action principale (F43). Les couleurs, les tableaux et les
   contrastes sont dans verre-systeme.css (packages/ui/test/verre-systeme-css.test.ts). Données fictives, rendu statique
   sans réseau. */
import { readFileSync } from 'node:fs';
import { MantineProvider } from '@mantine/core';
import type { GrcObject } from '@suivi/shared';
import { Compteur, StatusChip, theme } from '@suivi/ui';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Parcours } from '../src/grc/ebios-visuel/Ateliers';
import { etatEtude } from '../src/grc/gestion-risques';
import { etatFiche } from '../src/registres/statut-element';

const source = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const rendu = (n: ReactNode) => renderToStaticMarkup(<MantineProvider theme={theme}>{n}</MantineProvider>);
const fiche = (kind: string, data: Record<string, unknown>) => ({ kind, data }) as Pick<GrcObject, 'kind' | 'data'>;

describe('F41 : la puce d’état porte son sens', () => {
  it('StatusChip pose data-etat (teinte du style « Verre ») et garde la couleur Mantine de base', () => {
    const html = rendu(<StatusChip etat="succes">Réalisé</StatusChip>);
    expect(html).toContain('data-etat="succes"');
    expect(html).toContain('--mantine-color-suivi-light');
    expect(rendu(<StatusChip etat="info">Planifié</StatusChip>)).toContain('data-etat="info"');
  });

  it('EBIOS RM : l’atelier validé dit son état (parcours des ateliers « Verre »)', () => {
    // Depuis la fusion des ateliers « Verre » (ADR 0121), l'état se lit dans le parcours de l'étude (Parcours,
    // ebios-visuel/Ateliers.tsx) : validé, à revoir après une modification, en cours, à venir.
    const atelier = (id: string, valide: boolean, modifie = false) => ({
      id,
      valide,
      modifieDepuisValidation: modifie,
      objets: [],
      validations: [],
    });
    const etat = etatEtude({
      ateliers: [atelier('a1', true), atelier('a2', true, true), atelier('a3', false), atelier('a4', false)],
    });
    const html = rendu(<Parcours etat={etat} actif="a3" choisir={() => {}} />);
    const boutons = [...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((m) => m[0]);
    expect(boutons).toHaveLength(5);
    expect(boutons[0]).toContain('data-fini="true"');
    expect(boutons[0]).toContain('✓ Validé');
    expect(boutons[1]).toContain('data-fini="false"');
    expect(boutons[1]).toContain('À revoir');
    expect(boutons[2]).toContain('aria-current="step"');
    expect(boutons[2]).toContain('En cours');
    expect(boutons[3]).toContain('À venir');
  });
});

describe('F40 : colonnes « État » en puces d’état', () => {
  it('liste du Pilotage : teinte de l’état d’une fiche, même lecture que la fiche d’un registre', () => {
    expect(etatFiche(fiche('control', { status: 'done' }))).toBe('succes');
    expect(etatFiche(fiche('control', { status: 'planned' }))).toBe('info');
    expect(etatFiche(fiche('control', { result: 'fail' }))).toBe('erreur');
    expect(etatFiche(fiche('nonconformity', { status: 'open' }))).toBe('attention');
    expect(etatFiche(fiche('nonconformity', { status: 'progress', effectiveness: 'effective' }))).toBe('succes');
    expect(etatFiche(fiche('evidence', {}))).toBe('neutre');
  });

  it('liste du Pilotage : état en puce, sauf « non renseigné » laissé en texte (capture de référence des contrôles)', () => {
    const s = source('pilotage/Registry.tsx');
    expect(s).toContain(
      'return libelle !== NON_RENSEIGNE ? <StatusChip etat={etatFiche(o)}>{libelle}</StatusChip> : libelle;',
    );
    expect(s).toContain('{celluleEtat(o)}');
  });

  it('configuration GRC, clés de sécurité, flux, comptes, imports et kit IA : StatusChip au lieu de pastilles libres', () => {
    expect(source('config-grc/ConfigurationGrc.tsx')).toMatch(
      /<StatusChip\s+etat=\{e\.state === 'active' \? 'succes' : e\.state === 'archived' \? 'attention' : 'neutre'\}\s*>/,
    );
    const facteurs = source('components/FacteursCompte.tsx');
    for (const etat of ['neutre', 'erreur', 'succes']) expect(facteurs).toContain(`<StatusChip etat="${etat}">`);
    expect(facteurs).not.toContain('<Badge color="teal">active</Badge>');
    const flux = source('components/FluxExternes.tsx');
    expect(flux).toContain("<StatusChip etat={e.ouvert ? 'succes' : 'neutre'}>{libelleDecision(e)}</StatusChip>");
    expect(flux).toContain('<StatusChip etat={ETATS_TON[a.ton]}>');
    expect(flux).not.toContain('<Badge');
    const comptes = source('pages/AdminAccess.tsx');
    expect(comptes).toContain('<StatusChip etat="neutre">désactivé</StatusChip>');
    expect(comptes).toContain('<StatusChip etat="erreur">verrouillé</StatusChip>');
    expect(comptes).toContain('<StatusChip etat="info">connexion unique</StatusChip>');
    expect(comptes).not.toMatch(/<Badge color=\{isExpired/);
    expect(source('pages/AdminImport.tsx')).toContain('<StatusChip etat="succes">appliqué</StatusChip>');
    expect(source('pilotage/KitIa.tsx')).toContain(
      '<StatusChip etat="attention">Préparatoire — à revérifier</StatusChip>',
    );
  });
});

describe('F39 : compteurs en pastille numérique', () => {
  it('Compteur : le nombre seul, dans la pastille commune', () => {
    expect(renderToStaticMarkup(<Compteur n={12} />)).toBe('<span class="compteur">12</span>');
  });

  it('onglets à compteur : libellé, puis pastille (plus de « (n) »)', () => {
    const registres = source('registres/Registres.tsx');
    expect(registres).toContain('rightSection={<Compteur n={r.elements} />}');
    expect(registres).not.toContain('Éléments ({r.elements})');
    const cfg = source('config-grc/Fiche.tsx');
    expect(cfg).toContain('rightSection={<Compteur n={item.versions.length} />}');
    expect(cfg).toContain('rightSection={<Compteur n={item.usages} />}');
    expect(cfg).not.toMatch(/Versions \(\{|Dépendances \(\{/);
  });

  it('bouton « Filtres » : sa pastille rejoint la forme commune en style « Verre »', () => {
    expect(source('components/Filtres.tsx')).toContain('<Badge size="sm" circle className="filtres-compteur">');
  });
});

describe('F43 : un bouton plein pour l’action principale', () => {
  it('registres : « Nouveau registre » est le bouton plein de l’en-tête', () => {
    expect(source('registres/Registres.tsx')).toMatch(
      /<Button variant="filled" onClick=\{\(\) => setCreation\(true\)\}>\s*Nouveau registre/,
    );
  });

  it('boîte d’outils : le bouton d’ajout reste au bout de la barre, dans son créneau (repère de la feuille du verre)', () => {
    expect(source('components/BarreOutils.tsx')).toContain('<div className="barre-outils__ajout">{ajout}</div>');
  });
});
