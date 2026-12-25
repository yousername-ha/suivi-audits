import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { relierCotations, niveauCommun, Contours } from '../src/grc/ebios-visuel/Contours';
import { grapheOperations } from '../src/grc/ebios-visuel/CarteOperations';
import { MantineProvider } from '@mantine/core';
import { EBIOS_ATELIERS, type GrcObject } from '@suivi/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { Ateliers } from '../src/grc/ebios-visuel/Ateliers';
import type { VueEtude, ObjetEtude } from '../src/grc/Ebios';
import { etatEtude } from '../src/grc/gestion-risques';

function afficher(actif: string, objets: ObjetEtude[] = []) {
  const vue: VueEtude = {
    etude: { name: 'Étude de démonstration', data: {} } as GrcObject,
    ateliers: EBIOS_ATELIERS.map((a) => ({
      ...a,
      kinds: [...a.kinds],
      objets: objets.filter((o) => a.kinds.some((k) => k === o.kind)),
      valide: false,
      modifieDepuisValidation: a.id === 'a2',
      validations: [],
    })),
  };
  const commande = vi.fn();
  return renderToStaticMarkup(
    <MantineProvider>
      <QueryClientProvider client={new QueryClient()}>
        <Ateliers
          actif={actif}
          vue={vue}
          etat={etatEtude(vue)}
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
        />
      </QueryClientProvider>
    </MantineProvider>,
  );
}
it('montre le parcours et la relecture sans proposer d’écriture en lecture seule', () => {
  for (const a of EBIOS_ATELIERS) {
    const html = afficher(a.id);
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('À revoir');
    expect(html).not.toContain('em-plus');
    expect(html).not.toContain('Valider l’atelier');
  }
});
it('place uniquement les scénarios cotés et conserve les autres dans la liste', () => {
  const strat: ObjetEtude = {
    id: 'a',
    kind: 'strategic_scenario',
    name: 'Service',
    data: { gravity: 3 },
    calcul: {},
    version: 1,
  };
  const op: ObjetEtude = {
    ...strat,
    id: 'b',
    kind: 'operational_scenario',
    name: 'Cas coté',
    repere: 4,
    data: { strategicScenarioRef: 'object:a', likelihood: 2 },
  };
  const html = afficher('a5', [strat, op, { ...op, id: 'c', name: 'Cas incomplet', repere: 5, data: {} }]);
  // Nom accessible du bouton de la matrice : numéro visible (repère enregistré, ADR 0122) puis intitulé.
  expect(html).toContain('aria-label="S4 : Cas coté"');
  expect(html).not.toContain('aria-label="S5 : Cas incomplet"');
  expect(html).toContain('Cas incomplet');
  expect(html).toContain('G3');
  expect(html).toContain('V2');
});

it('regroupe les étapes communes sans relier des parents distincts ni fusionner les phases vides', () => {
  const scenario = (id: string, parent: string): ObjetEtude => ({
    id,
    kind: 'operational_scenario',
    name: id,
    version: 1,
    calcul: {},
    data: { strategicScenarioRef: parent, knowStep: 'Portail', exploitStep: 'Interruption', enterStep: id },
  });
  const objets = [scenario('a', 'object:x'), scenario('b', 'object:y'), scenario('c', 'object:x')];
  const { colonnes, liens } = grapheOperations(objets);
  expect(colonnes.map((c) => c.length)).toEqual([2, 3, 3, 2]);
  expect(colonnes[0]?.[0]?.routes).toEqual([0, 2]);
  expect(liens).toHaveLength(9);
  expect(afficher('a4', objets)).toContain('Vue d’ensemble');
});

it('distingue les illustrations de chemins homonymes et ne confond pas deux fournisseurs', () => {
  const objets = ['usb', 'usb', 'mail'].map((enterIcon, i): ObjetEtude => ({
    id: String(i),
    kind: 'operational_scenario',
    name: 'Scénario ' + i,
    version: 1,
    calcul: {},
    data: {
      enterIcon,
      enterStep: 'Accès',
      strategicScenarioRef: 'object:x',
      enterSupplierRef: 'legacy:suppliers:' + (i === 0 ? 'a' : 'b'),
    },
  }));
  expect(grapheOperations(objets).colonnes[1]).toHaveLength(3);
  const html = afficher('a4', objets);
  expect(html).toContain('Clé USB');
  expect(html).toContain('Courriel');
  expect(html).not.toContain('legacy:suppliers:');
});
it('conserve les niveaux du registre et distingue un chemin partagé, un brouillon et une absence de cotation', () => {
  const risques = ['a', 'b'].map((id): ObjetEtude => ({
    id,
    kind: 'risk',
    calcul: {},
    version: 1,
    name: id,
    data: { scenarioRef: 'object:' + id },
  }));
  const liens = relierCotations(
    risques,
    risques.map(({ id, name }) => ({
      id,
      name,
      brut: 'Fort',
      residuel: id === 'a' ? 'Bas' : null,
      appreciationValidee: id === 'b',
      ecartMatrice: null,
    })),
  );
  const a = liens.get('a'),
    b = liens.get('b');
  expect(niveauCommun([a, b], 'brut')).toBe('Fort');
  expect(niveauCommun([a, b], 'residuel')).toBe('Variable');
  expect(niveauCommun([b], 'residuel')).toBe('Non évalué');
  expect(a?.[0]?.note).toBe('Brouillon');
  const rendu = renderToStaticMarkup(
    <Contours
      mode="comparaison"
      groupes={[a]}
      echelle={[
        { label: 'Fort', color: '#ff7777' },
        { label: 'Bas', color: '#44ffaa' },
      ]}
    />,
  );
  expect(rendu).toMatch(/#ff7777.*#44ffaa/);
});
