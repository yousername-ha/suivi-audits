/* Repères enregistrés des scénarios EBIOS RM (ADR 0122) : le numéro visible vient du repère que le serveur a attribué, pas
   de la position de tri. Renommage, homonymie, ajout, suppression et rechargement ne changent ni le numéro ni la teinte ;
   la carte de l'atelier 4, la matrice et la liste de l'atelier 5 et la synthèse montrent le même numéro pour le même
   scénario. Rendu statique, données fictives. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EBIOS_ATELIERS, type GrcObject } from '@suivi/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ObjetEtude, VueEtude } from '../src/grc/Ebios';
import { Ateliers } from '../src/grc/ebios-visuel/Ateliers';
import { Synthese } from '../src/grc/ebios-visuel/Synthese';
import { lignes, numeroScenario, teinteScenario, construireChemins } from '../src/grc/ebios-visuel/modele';
import { etatEtude } from '../src/grc/gestion-risques';

const strat: ObjetEtude = {
  id: 'st',
  kind: 'strategic_scenario',
  name: 'Chemin fictif',
  version: 1,
  repere: 3,
  calcul: {},
  data: { gravity: 3 },
};
const op = (id: string, name: string, repere: number | null, likelihood = 2): ObjetEtude => ({
  id,
  kind: 'operational_scenario',
  name,
  version: 1,
  repere,
  calcul: {},
  data: { strategicScenarioRef: 'object:st', likelihood, knowStep: 'Repérage ' + id },
});
// Ordre alphabétique (Alpha, Bravo, Charlie) différent de l'ordre des repères (7, 2, 4) : S1 n'existe plus (supprimé).
const jeu = [strat, op('c', 'Charlie fictif', 4), op('a', 'Alpha fictif', 7), op('b', 'Bravo fictif', 2, 3)];

function vue(objets: ObjetEtude[]): VueEtude {
  return {
    etude: { name: 'Étude fictive des repères', data: {} } as GrcObject,
    ateliers: EBIOS_ATELIERS.map((a) => ({
      ...a,
      kinds: [...a.kinds],
      objets: objets.filter((o) => a.kinds.some((k) => k === o.kind)),
      valide: false,
      modifieDepuisValidation: false,
      validations: [],
    })),
  };
}
const commande = vi.fn();
const enveloppe = (el: React.ReactElement) =>
  renderToStaticMarkup(
    <MantineProvider>
      <QueryClientProvider client={new QueryClient()}>{el}</QueryClientProvider>
    </MantineProvider>,
  );
const atelier = (actif: string, objets: ObjetEtude[]) => {
  const v = vue(objets);
  return enveloppe(
    <Ateliers
      actif={actif}
      vue={v}
      etat={etatEtude(v)}
      commandes={{
        ouvrir: commande,
        retour: commande,
        choisir: commande,
        fiche: commande,
        bibliotheque: commande,
        relire: commande,
      }}
      socle={null}
      graphiques={null}
    />,
  );
};
const synthese = (objets: ObjetEtude[]) =>
  enveloppe(
    <Synthese objets={objets} choisi={null} onChoisir={commande} onOuvrir={commande} onVoirChemin={commande} />,
  );
/** Numéros du sélecteur de la carte de l'atelier 4, dans l'ordre d'affichage, avec leur teinte et leur intitulé. */
const selecteur = (html: string) =>
  [
    ...(html.match(/<div[^>]*class="co-choix"[\s\S]*?<\/div><div class="co-corps"/)?.[0] ?? '').matchAll(
      /<b data-ton="(\d)">(S[^<]+)<\/b><span>([^<]+)/g,
    ),
  ].map((m) => ({ ton: Number(m[1]), numero: m[2], nom: m[3] }));
/** Numéros de la liste de l'atelier 5, dans l'ordre d'affichage. */
const listeAtelier5 = (html: string) =>
  [...html.matchAll(/class="em-scenario"[^>]*><b>(S[^<]+)<\/b><strong>([^<]+)<\/strong>/g)].map((m) => [m[2], m[1]]);
/** Numéros de la colonne « N° » de la synthèse. */
const listeSynthese = (html: string) =>
  [...html.matchAll(/<td[^>]*>(S[^<]+)<\/td><td[^>]*><button[^>]*>(?:<[^>]+>)*([^<]+)</g)].map((m) => [m[2], m[1]]);

describe('source commune du numéro visible', () => {
  it('« S » suivi du repère enregistré ; jamais une position, « S? » sans repère', () => {
    expect(numeroScenario(7)).toBe('S7');
    expect(numeroScenario(null)).toBe('S?');
    expect(numeroScenario(undefined)).toBe('S?');
    expect(numeroScenario(0)).toBe('S?');
    expect(numeroScenario(2.5)).toBe('S?');
    expect([1, 2, 6, 7, 13].map(teinteScenario)).toEqual([0, 1, 5, 0, 0]);
  });
  it('l’ordre d’affichage reste alphabétique, le repère suit chaque scénario', () => {
    const l = lignes(jeu);
    expect(l.map((x) => [x.nom, x.repere])).toEqual([
      ['Alpha fictif', 7],
      ['Bravo fictif', 2],
      ['Charlie fictif', 4],
    ]);
    expect(construireChemins(jeu).chemins[0]!.repere).toBe(3);
  });
  it('homonymes : deux numéros distincts, ordre stable par repère', () => {
    const l = lignes([strat, op('y', 'Même nom', 9), op('x', 'Même nom', 5)]);
    expect(l.map((x) => numeroScenario(x.repere))).toEqual(['S5', 'S9']);
  });
});

describe('cohérence carte / matrice / synthèse', () => {
  const attendu = [
    ['Alpha fictif', 'S7'],
    ['Bravo fictif', 'S2'],
    ['Charlie fictif', 'S4'],
  ];
  it('les trois vues montrent le même numéro pour le même scénario', () => {
    const carte = selecteur(atelier('a4', jeu));
    expect(carte.map((x) => [x.nom, x.numero])).toEqual(attendu);
    expect(listeAtelier5(atelier('a5', jeu))).toEqual(attendu);
    const s = synthese(jeu);
    expect(listeSynthese(s)).toEqual(attendu);
    expect(s).toContain('aria-label="Scénario S7 : Alpha fictif, gravité');
    expect(s).toContain('aria-label="Scénario S2 : Bravo fictif"');
    expect(atelier('a5', jeu)).toContain('aria-label="S2 : Bravo fictif"');
    // Aucun numéro tiré de la position (S1 a été supprimé, S3 est un scénario stratégique).
    for (const html of [atelier('a4', jeu), atelier('a5', jeu), s]) expect(html).not.toMatch(/>S[13]</);
  });
  it('renommage qui change le rang alphabétique : numéros et teintes inchangés, rechargement compris', () => {
    const avant = selecteur(atelier('a4', jeu));
    // « Charlie » passe en tête ; nouvelle lecture du serveur (mêmes repères), objets recréés comme après un rechargement.
    const renomme = jeu.map((o) => (o.id === 'c' ? { ...o, name: 'AAA Charlie fictif', version: 2 } : { ...o }));
    const apres = selecteur(atelier('a4', renomme));
    expect(apres.map((x) => x.nom)).toEqual(['AAA Charlie fictif', 'Alpha fictif', 'Bravo fictif']);
    const parNumero = (l: typeof avant) => Object.fromEntries(l.map((x) => [x.numero, x.ton]));
    expect(parNumero(apres)).toEqual(parNumero(avant));
    expect(parNumero(apres)).toEqual({ S7: teinteScenario(7), S2: teinteScenario(2), S4: teinteScenario(4) });
    expect(listeAtelier5(atelier('a5', renomme))).toContainEqual(['AAA Charlie fictif', 'S4']);
    expect(listeSynthese(synthese(renomme))).toContainEqual(['AAA Charlie fictif', 'S4']);
  });
  it('ajout et suppression : les autres numéros ne bougent pas, aucun numéro n’est repris', () => {
    const ajout = [...jeu, op('d', 'Aaa nouveau fictif', 8)];
    expect(listeAtelier5(atelier('a5', ajout))).toEqual([['Aaa nouveau fictif', 'S8'], ...attendu]);
    const suppression = ajout.filter((o) => o.id !== 'b');
    expect(listeSynthese(synthese(suppression))).toEqual([
      ['Aaa nouveau fictif', 'S8'],
      ['Alpha fictif', 'S7'],
      ['Charlie fictif', 'S4'],
    ]);
  });
  it('carte : boutons natifs et zone de défilement atteignable au clavier, aide des nœuds avec le numéro enregistré', () => {
    const html = atelier('a4', jeu);
    expect(html).toContain('role="region" aria-label="Chemins par phase" tabindex="0"');
    expect(html).toMatch(/<button[^>]*data-noeud="\d+"[^>]*title="S7 · /);
    // Aucun style en ligne dans la carte (CSP, ADR 0006) ; Mantine pose ses propres variables hors de la carte.
    const carte = html.match(/<section class="em-bloc co"[\s\S]*<\/section>/)?.[0] ?? '';
    expect(carte).toContain('Carte des scénarios opérationnels');
    expect(carte).not.toContain('style=');
  });
});
