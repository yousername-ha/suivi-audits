/* Fiche du fournisseur en style « Verre », critique de la fenêtre, lot 1 (décision du RSSI du 13/12/2026) : fenêtre plus
   grande, modifications non enregistrées suivies et confirmées avant toute sortie, « Enregistrer la fiche » sur tous les
   onglets (désactivé sans modification), enregistrements immédiats annoncés, If-Match sur l'empreinte de la fiche, lecture
   « qui décide quoi » de la matrice RACI. Données fictives, rendu statique sans réseau ni base. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { controleRaci, type Action, type Module } from '@suivi/shared';
import { etatParties } from '../src/pilotage/edition-fiche';
import { corpsFiche, ficheModifiee, ifMatchFiche, saisieDe } from '../src/pilotage/fiche-fournisseur-saisie';
import { FicheFournisseurVerre } from '../src/pilotage/FicheFournisseurVerre';
import type { Fournisseur } from '../src/pilotage/fournisseurs-types';
import { MatriceRaciFournisseur, cleMatriceRaci } from '../src/pilotage/MatriceRaci';
import { LectureRaci, resteADroite } from '../src/pilotage/MatriceRaciLecture';
import { colonnesGrilleFournisseur, lectureRaci, type ContenuRaci } from '../src/pilotage/raci';

const permissions = new Set<string>();
vi.mock('../src/session', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useCan: () => (m: Module, a: Action) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => {
  permissions.clear();
  permissions.add('fournisseurs:lire');
  permissions.add('fournisseurs:modifier');
});

const lire = (f: string) => readFileSync(new URL(`../src/pilotage/${f}`, import.meta.url), 'utf8');
const html = (n: ReactNode, client = new QueryClient()) =>
  renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(MantineProvider, null, createElement(MemoryRouter, null, n)),
    ),
  );

const fournisseur = (p: Partial<Fournisseur> = {}): Fournisseur => ({
  id: 'SUP-001',
  name: 'Éditeur fictif',
  saas: true,
  rattachement: 'Direction fictive',
  contact: 'contact@exemple.invalid',
  notes: '',
  sso: 'Oui',
  bastion: 'En cours',
  mfa: 'Oui',
  critical: 'N/A',
  hds: 'N/A',
  certs: [{ type: 'ISO 27001', validUntil: '2027-01-01' }],
  controls: [{ id: 'ctl-1', t: 'Revue fictive', freq: 12 }],
  certificateState: ['', ''] as unknown as Fournisseur['certificateState'],
  controlSummary: { enRetard: 0, aRealiser: 0, nonConformes: 0, total: 0, prochain: null },
  current: null,
  toReview: false,
  scopes: [],
  criteria: [],
  sourceSha: 'a'.repeat(64),
  ...p,
});

describe('modifications non enregistrées de la fiche', () => {
  it('la saisie de départ n’est pas une modification, même avec une criticité « N/A » laissée telle quelle', () => {
    const f = fournisseur();
    expect(ficheModifiee(f, saisieDe(f))).toBe(false);
    expect(corpsFiche(saisieDe(f), f)).toMatchObject({ critical: 'N/A', name: 'Éditeur fictif' });
    expect(corpsFiche(saisieDe(f), f)).not.toHaveProperty('bastion');
  });
  it('un champ, un certificat ou un contrôle changé est une modification ; revenir à la valeur l’efface', () => {
    const f = fournisseur();
    const s = saisieDe(f);
    expect(ficheModifiee(f, { ...s, notes: 'Note fictive' })).toBe(true);
    expect(ficheModifiee(f, { ...s, critique: true })).toBe(true);
    expect(ficheModifiee(f, { ...s, bastion: 'Oui' })).toBe(true);
    expect(ficheModifiee(f, { ...s, certs: [] })).toBe(true);
    expect(ficheModifiee(f, { ...s, controles: [{ ...s.controles[0]!, last: '2026-12-01' }] })).toBe(true);
    expect(ficheModifiee(f, { ...s, notes: '' })).toBe(false);
  });
  it('If-Match porte l’empreinte de la fiche lue ; aucun en-tête si le serveur ne l’a pas rendue', () => {
    expect(ifMatchFiche(fournisseur())).toEqual({ ifMatch: `"${'a'.repeat(64)}"` });
    expect(ifMatchFiche(fournisseur({ sourceSha: undefined }))).toEqual({});
  });
  it('parties signalées : modifiées, enregistrables par le pied, toutes valides', () => {
    const enregistrer = () => Promise.resolve(true);
    expect(etatParties({})).toEqual({ modifiee: false, aEnregistrer: [], valides: true, reperes: [] });
    const e = etatParties({
      raci: { modifie: true, valide: false, enregistrer },
      contact: { modifie: true, valide: true },
      autre: { modifie: false, valide: false, enregistrer },
    });
    expect(e.modifiee).toBe(true);
    expect(e.aEnregistrer).toHaveLength(1);
    expect(e.valides).toBe(false);
    // Un formulaire de contact en cours compte pour la sortie, pas pour le bouton du pied.
    expect(etatParties({ contact: { modifie: true, valide: true } })).toMatchObject({
      modifiee: true,
      aEnregistrer: [],
    });
  });
});

describe('pied de la fiche : repère et bouton « Enregistrer la fiche » sur tous les onglets', () => {
  const fiche = (p: { ficheModifiee: boolean; ficheValide?: boolean; ongletInitial?: 'fiche' | 'contacts' }) =>
    html(
      <FicheFournisseurVerre
        fournisseur={fournisseur()}
        modifiable
        ongletInitial={p.ongletInitial ?? 'fiche'}
        erreur={null}
        identite={<span>Identité fictive</span>}
        certificats={null}
        controles={null}
        nombreCertificats={0}
        nombreControles={0}
        criteres={null}
        historique={null}
        ficheModifiee={p.ficheModifiee}
        ficheValide={p.ficheValide ?? true}
        enregistrerFiche={() => Promise.resolve(true)}
        onEvaluer={() => {}}
        onDone={() => {}}
        onEnregistre={() => {}}
      />,
    );
  const bouton = (h: string) => /<button[^>]*fiche-enregistrer[^>]*>/.exec(h)?.[0] ?? '';
  it('sans modification : bouton visible mais désactivé, repère vide', () => {
    const h = fiche({ ficheModifiee: false });
    expect(h).toContain('Enregistrer la fiche');
    expect(bouton(h)).toMatch(/disabled/);
    expect(h).toContain('<span class="fsv-fiche__non-enregistre" role="status"></span>');
  });
  it('avec modification : repère « Modifications non enregistrées » et bouton actif, y compris sur l’onglet Contacts', () => {
    for (const onglet of ['fiche', 'contacts'] as const) {
      const h = fiche({ ficheModifiee: true, ongletInitial: onglet });
      expect(h).toContain('role="status">Modifications non enregistrées</span>');
      expect(bouton(h)).not.toMatch(/disabled/);
    }
  });
  it('nom trop court : le bouton reste désactivé', () => {
    expect(bouton(fiche({ ficheModifiee: true, ficheValide: false }))).toMatch(/disabled/);
  });
  it('sans le droit de modifier : ni bouton ni aide sur l’enregistrement', () => {
    permissions.delete('fournisseurs:modifier');
    const h = html(
      <FicheFournisseurVerre
        fournisseur={fournisseur()}
        modifiable={false}
        ongletInitial="fiche"
        erreur={null}
        identite={null}
        certificats={null}
        controles={null}
        nombreCertificats={0}
        nombreControles={0}
        criteres={null}
        historique={null}
        ficheModifiee={false}
        ficheValide
        enregistrerFiche={() => Promise.resolve(true)}
        onEvaluer={() => {}}
        onDone={() => {}}
        onEnregistre={() => {}}
      />,
    );
    expect(h).not.toContain('Enregistrer la fiche');
    expect(h).not.toContain('s’enregistrent avec la fiche');
  });
});

describe('sorties de la fiche et enregistrement (sources)', () => {
  it('toute sortie passe par la confirmation « Quitter sans enregistrer ? » (Rester / Quitter sans enregistrer)', () => {
    const src = lire('Fournisseurs.tsx');
    expect(src).toContain('title="Quitter sans enregistrer ?"');
    expect(src).toContain('confirmLabel="Quitter sans enregistrer"');
    expect(src).toContain('cancelLabel="Rester"');
    // Échap, voile et croix (onClose de la fenêtre « Verre »), Fermer, « Évaluer le fournisseur ». Lot 2 : la fenêtre
    // « Verre » est composée à part (FenetreFicheVerre) ; les autres styles ferment directement.
    expect(src).toMatch(
      /<FenetreFicheVerre[\s\S]{0,400}if \(fenetreAuDessus\(\)\) return;[\s\S]{0,200}window\.setTimeout\(\(\) => demanderSortie\(fermerFiche\)\);/,
    );
    expect(src).toMatch(/<Modal\s+opened=\{!!ficheOuverte\}\s+onClose=\{fermerFiche\}/);
    expect(src).toContain('onDone={() => demanderSortie(fermerFiche)}');
    expect(src).toMatch(/demanderSortie\(\(\) => \{\s*fermerFiche\(\);\s*setEvaluer\(f\);/);
    expect(src).toContain('if (verre && ficheEnCours) setSortie({ action });');
    // « Voir le parc » : confirmation seulement avec des modifications, nouvel onglet laissé libre.
    const groupes = lire('GroupesDuFournisseur.tsx');
    expect(groupes).toContain('edition.quitter(() => void navigate(lienParcDuGroupe(g.id)));');
    expect(groupes).toContain(
      'if (!edition?.modifiee || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;',
    );
  });
  it('le pied enregistre la fiche puis la matrice RACI, annonce « Fiche enregistrée » et ferme', () => {
    const fiche = lire('FicheFournisseurVerre.tsx');
    expect(fiche).toContain("notifications.show({ color: 'teal', message: 'Fiche enregistrée.' });");
    expect(fiche).toContain('if (ficheModifiee && !(await enregistrerFiche())) return;');
    expect(fiche).not.toContain('champsFiche');
    const raci = lire('MatriceRaci.tsx');
    expect(raci).toContain("useSignalerModification('raci', verre && modifiable && !!brouillon, {");
  });
  it('les enregistrements immédiats le disent et sont notifiés', () => {
    const contacts = lire('ContactsFournisseur.tsx');
    expect(contacts).toContain('Chaque contact s’enregistre immédiatement.');
    expect(contacts).toContain("message: 'Contact enregistré.'");
    expect(contacts).toContain("message: 'Contact retiré.'");
    expect(contacts).toMatch(/useSignalerModification\(\s*'contact',/);
    expect(lire('Fournisseurs.tsx')).toContain('Rattacher ou détacher un critère s’enregistre immédiatement.');
  });
  it('conflit d’écriture : If-Match envoyé, message clair et relecture de la fiche', () => {
    const src = lire('Fournisseurs.tsx');
    expect(src).toContain('...ifMatchFiche(base),');
    expect(src).toContain('La fiche a été modifiée par quelqu’un d’autre depuis son ouverture');
    expect(src).toContain('Recharger la fiche');
    // Relecture au serveur, sans la liste en cache (fraîche 30 s par défaut).
    expect(src).toMatch(/queryFn: \(\) => get<Fournisseur\[\]>\('\/api\/suppliers'\),\s*staleTime: 0,/);
  });
});

describe('matrice RACI : lecture « qui décide quoi »', () => {
  const contenu: ContenuRaci = {
    activites: [
      { id: 'correctifs', libelle: 'Application des correctifs de sécurité' },
      { id: 'supervision', libelle: 'Surveillance et supervision' },
      { id: 'vide', libelle: 'Activité fictive sans acteur' },
    ],
    acteurs: [
      { id: 'rssi', libelle: 'RSSI' },
      { id: 'dsi', libelle: 'DSI' },
    ],
    cases: [
      { activite: 'correctifs', acteur: 'dsi', lettre: 'I' },
      { activite: 'correctifs', acteur: 'rssi', lettre: 'A' },
      { activite: 'correctifs', acteur: 'fournisseur', lettre: 'R' },
      { activite: 'supervision', acteur: 'fournisseur', lettre: 'R' },
      { activite: 'supervision', acteur: 'dsi', lettre: 'C' },
    ],
  };
  const colonnes = colonnesGrilleFournisseur(contenu, 'Éditeur fictif');
  it('aligne les acteurs en colonnes et garde le mode par activité pour les grandes matrices', () => {
    const client = new QueryClient();
    const afficher = (matrice: ContenuRaci) => {
      client.setQueryData(cleMatriceRaci('SUP-001'), { matrice, controle: controleRaci(matrice) });
      return html(<MatriceRaciFournisseur fournisseurId="SUP-001" nomFournisseur="Éditeur fictif" verre />, client);
    };
    const h = afficher(contenu);
    expect(h).toContain('Vue par activité');
    expect(h.match(/scope="col"/g)).toHaveLength(5);
    expect(h.match(/data-controle="a-revoir"/g)).toHaveLength(2);
    expect(h).not.toContain('<select');
    const large = afficher({
      ...contenu,
      acteurs: [
        ...contenu.acteurs,
        ...Array.from({ length: 4 }, (_, i) => ({ id: 'role' + i, libelle: 'Fonction ' + i })),
      ],
    });
    expect(large).toContain('Vue matricielle');
    expect(large).toContain('fsv-raci-lecture__ligne');
  });
  it('acteurs dans l’ordre R, A, C, I ; cases vides omises', () => {
    const l = lectureRaci(contenu, colonnes);
    expect(l[0]!.acteurs.map((a) => `${a.lettre} ${a.libelle}`)).toEqual(['R Éditeur fictif', 'A RSSI', 'I DSI']);
    expect(l[1]!.acteurs.map((a) => a.lettre)).toEqual(['R', 'C']);
    expect(l[2]!.acteurs).toEqual([]);
  });
  it('pastilles, nom de la lettre lu, alerte quand il manque un A ou un R', () => {
    const h = html(
      <LectureRaci label="Qui décide quoi" contenu={contenu} colonnes={colonnes} controles={controleRaci(contenu)} />,
    );
    expect(h).toContain('<span class="raci-v-pastille" data-lettre="A" aria-hidden="true">A</span>');
    expect(h).toContain('A (Approuve, rend des comptes (un seul par activité)) :');
    expect(h).toContain('data-controle="conforme"');
    expect(h.match(/data-controle="a-revoir"/g)).toHaveLength(2);
    expect(h).toContain('Aucun A');
    expect(h).toContain('Aucun acteur désigné');
  });
  it('« Modifier la matrice » ouvre la grille de saisie ; plus de bouton d’enregistrement propre en Verre', () => {
    const raci = lire('MatriceRaci.tsx');
    expect(raci).toContain("{saisie ? 'Revenir à la lecture' : 'Modifier la matrice'}");
    const verre = raci.slice(raci.indexOf(') : verre ? ('), raci.indexOf('<LegendeRaci />'));
    expect(verre).toContain('<CadreDefilementRaci>');
    // Noms d'activités jamais coupés : zone qui passe à la ligne, Entrée sans saut de ligne.
    expect(verre).toContain('libellesSurPlusieursLignes');
    expect(raci).toContain("onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}");
    expect(verre).not.toContain('Enregistrer la matrice RACI');
    // Les autres styles gardent leur bouton.
    expect(raci).toContain('Enregistrer la matrice RACI');
  });
  it('indice de défilement : vrai tant qu’une partie de la grille reste cachée à droite', () => {
    expect(resteADroite({ scrollWidth: 1200, clientWidth: 1000, scrollLeft: 0 })).toBe(true);
    expect(resteADroite({ scrollWidth: 1200, clientWidth: 1000, scrollLeft: 200 })).toBe(false);
    expect(resteADroite({ scrollWidth: 1000, clientWidth: 1000, scrollLeft: 0 })).toBe(false);
  });
});
