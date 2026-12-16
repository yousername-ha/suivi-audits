/* Page Tâches récurrentes, refonte visuelle du 15/12/2026 (demande du RSSI, images de référence) : barre de progression de
   « Tenue des échéances », synthèse d'une série pour le registre (prochaine échéance, résultats), repères en anneaux fins,
   cellules du registre, et portée limitée à la page (le plan d'actions et les autres registres gardent leur rendu).
   Données fictives, rendu statique. */
import { MantineProvider } from '@mantine/core';
import { businessDefaults, type GrcObject } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CelluleEcheance, CelluleTenue, PastilleEcheance } from '../src/grc/RegistreFenetre';
import {
  syntheseOccurrences,
  syntheseSerie,
  syntheseSeries,
  tuilesRecurrences,
  LIBELLES_ECHEANCE,
} from '../src/grc/taches-recurrentes';
import { CarreOccurrence, ElementLegende, IconeLegende } from '../src/grc/TimelineCommun';
import { BarreProgression, TuilesRecurrences } from '../src/grc/TuilesRecurrences';

const html = (n: ReactNode) => renderToStaticMarkup(createElement(MantineProvider, null, n));
const decode = (h: string) => h.replace(/&#x27;/g, '’').replace(/&amp;/g, '&');
const lire = (chemin: string) => readFileSync(new URL(chemin, import.meta.url), 'utf8');
const policy = businessDefaults();
const MAINTENANT = Date.parse('2026-11-27T10:00:00Z');

let n = 0;
const occ = (seriesId: string, dueAt: string, result?: 'ok' | 'ko' | 'na', status = 'todo') =>
  ({
    id: `r${++n}`,
    name: `Occurrence fictive ${n}`,
    kind: 'action',
    data: { seriesId, dueAt, status },
    validation: result ? { result } : null,
  }) as unknown as GrcObject;
const serie = (id: string, recurrence: unknown) =>
  ({ id, name: `Série fictive ${id}`, kind: 'task_series', data: { recurrence } }) as unknown as GrcObject;

describe('indicateurs : barre de progression de « Tenue des échéances »', () => {
  const series = [serie('s1', { unit: 'month', interval: 1 })];
  const items = [
    occ('s1', '2026-10-04T08:00:00Z', 'ok'),
    occ('s1', '2026-09-04T08:00:00Z', 'ko'),
    occ('s1', '2026-08-04T08:00:00Z', 'ok'),
    occ('s1', '2026-07-04T08:00:00Z', 'ok'),
  ];
  const tuiles = tuilesRecurrences(
    syntheseSeries(series),
    syntheseOccurrences(items, series, policy, MAINTENANT, 2026),
  );

  it('seule la tenue porte une part réalisée, et seulement avec des résultats', () => {
    expect(tuiles.map((t) => [t.cle, t.part])).toEqual([
      ['series', undefined],
      ['attendus', undefined],
      ['retard', undefined],
      ['tenue', 0.75],
    ]);
    const vide = tuilesRecurrences(syntheseSeries([]), syntheseOccurrences([], [], policy, MAINTENANT, 2026));
    expect(vide.find((t) => t.cle === 'tenue')?.part).toBeUndefined();
  });

  it('barre fine sous la tuile (page Tâches récurrentes seulement), décorative, longueur par attribut SVG', () => {
    const h = html(<TuilesRecurrences tuiles={tuiles} progression />);
    expect(h.match(/taches-tuile__progression"/g)).toHaveLength(1);
    expect(h).toMatch(/data-tuile="tenue"[\s\S]*taches-tuile__progression/);
    expect(h).toContain('x2="74.5"');
    expect(h).toContain('aria-hidden="true"');
    expect(h).not.toMatch(/style=/);
    // Plan d'actions et fiches non lues : aucune barre.
    expect(html(<TuilesRecurrences tuiles={tuiles} />)).not.toContain('taches-tuile__progression');
    expect(html(<TuilesRecurrences tuiles={tuiles} progression indisponible="chargement" />)).not.toContain(
      'taches-tuile__progression',
    );
  });

  it('part nulle : le fond seul ; part bornée à 1', () => {
    expect(html(<BarreProgression part={0} />)).not.toContain('taches-tuile__progression-part');
    expect(html(<BarreProgression part={3} />)).toContain('x2="99"');
  });
});

describe('registre des séries : synthèse d’une série sur les occurrences chargées', () => {
  it('prochaine échéance : la plus proche sans résultat, actions closes exclues, état écrit', () => {
    const items = [
      occ('s1', '2026-11-20T08:00:00Z', undefined, 'done'), // close sans résultat : ignorée
      occ('s1', '2026-11-25T08:00:00Z'), // en retard
      occ('s1', '2026-12-25T08:00:00Z'),
      occ('s1', '2026-10-25T08:00:00Z', 'ok'),
      occ('s1', '2026-09-25T08:00:00Z', 'ko'),
      occ('s2', '2026-11-01T08:00:00Z'), // autre série
    ];
    const s = syntheseSerie('s1', items, policy, MAINTENANT);
    expect(s.prochaine).toEqual({ echeance: Date.parse('2026-11-25T08:00:00Z'), etat: 'retard' });
    expect([s.ok, s.ko]).toEqual([1, 1]);
    const avenir = syntheseSerie('s1', [occ('s1', '2026-12-25T08:00:00Z')], policy, MAINTENANT);
    expect(avenir.prochaine?.etat).toBe('avenir');
    // Aucune donnée inventée : sans occurrence chargée, ni échéance ni résultat.
    expect(syntheseSerie('s9', items, policy, MAINTENANT)).toEqual({ prochaine: null, ok: 0, ko: 0 });
  });

  it('cellules : date et pastille d’état écrites ; tenue en pourcentage, mini-barre et nombres lus', () => {
    const e = decode(html(<CelluleEcheance prochaine={{ echeance: Date.UTC(2026, 11, 9, 8), etat: 'retard' }} />));
    expect(e).toContain('09/12');
    // Cellules du registre en fenêtre (16/12/2026) : classes de la feuille propre à la fenêtre (verre-registre.css).
    expect(e).toContain('class="reg-pastille" data-etat="retard">En retard<');
    expect(html(<CelluleEcheance prochaine={null} />)).toContain('—');
    const t = decode(html(<CelluleTenue ok={3} ko={1} />));
    expect(t).toContain('75 %');
    expect(t).toContain('vx-barre');
    expect(t).toContain('3 réalisées sur 4 résultats');
    expect(html(<CelluleTenue ok={0} ko={0} />)).toContain('—');
    expect(Object.values(LIBELLES_ECHEANCE)).toEqual(['En retard', 'Résultat attendu', 'À venir']);
    expect(html(<PastilleEcheance etat="attendu" />)).toContain('Résultat attendu');
  });
});

describe('repères en anneaux fins (page Tâches récurrentes)', () => {
  it('chaque état garde sa forme distinctive ; la lueur reste réservée au retard ; le carré reste le défaut', () => {
    const formes: Record<string, RegExp> = {
      ok: /<path[^>]*d="M6\.3 10\.3l2\.5 2\.5 4\.9-5\.1"/,
      ko: /<path[^>]*d="M7\.3 7\.3l5\.4 5\.4M12\.7 7\.3l-5\.4 5\.4"/,
      na: /<path[^>]*d="M6\.8 10h6\.4"/,
      attendu: /class="frise-v__point" cx="10" cy="10"/,
      retard: /<path[^>]*d="M10 5\.7v5\.1"/,
      avenir: /stroke-dasharray="2\.2 2\.1"/,
    };
    for (const [etat, forme] of Object.entries(formes)) {
      const h = html(
        <svg>
          <CarreOccurrence cx={10} cy={10} etat={etat as 'ok'} fine />
        </svg>,
      );
      expect(h, etat).toContain(`frise-v frise-v--fine frise-v--${etat}`);
      expect(h, etat).toMatch(/<circle class="frise-v__corps"/);
      expect(h, etat).toMatch(forme);
      expect(h.includes('frise-lueur'), etat).toBe(etat === 'retard');
      expect(h, etat).toContain('scale(0.9)');
    }
    // Sans « fine » : le carré arrondi du dessin du 27/11/2026, partout ailleurs (plan d'actions).
    const carre = html(
      <svg>
        <CarreOccurrence cx={10} cy={10} etat="ok" />
      </svg>,
    );
    expect(carre).not.toContain('frise-v--fine');
    expect(carre).toMatch(/<rect class="frise-v__corps"/);
    expect(html(<IconeLegende etat="retard" fine />)).toContain('frise-v--fine');
    expect(
      html(
        <ElementLegende icone="ko" fine>
          Non réalisée
        </ElementLegende>,
      ),
    ).toContain('frise-v--fine frise-v--ko');
    expect(html(<ElementLegende icone="ko">Non réalisée</ElementLegende>)).not.toContain('frise-v--fine');
  });
});

describe('portée de la refonte : la page seule', () => {
  it('enveloppe « page-recurrences » posée pour la seule page des tâches récurrentes', () => {
    const pilotage = lire('../src/pages/Pilotage.tsx');
    expect(pilotage).toContain("<EnveloppeRecurrences actif={section === 'recurrences'}>");
    expect(pilotage).toMatch(/actif \? <Stack className="page-recurrences">\{children\}<\/Stack> : <>\{children\}<\/>/);
    // Le registre s'ouvre en fenêtre depuis la barre d'outils, il n'est plus sous le planning (16/12/2026).
    expect(pilotage).toContain('<RegistreEnFenetre');
    expect(pilotage).not.toContain('<RegistreDesSeries');
  });

  it('registre commun inchangé : « Autres actions » écrit ; le registre en fenêtre a son propre tableau', () => {
    // Le registre en fenêtre (16/12/2026) ne passe plus par le registre commun : celui-ci perd les options ajoutées pour
    // la page (colonnes, bouton « ⋯ ») et garde son rendu ailleurs.
    const grc = lire('../src/pages/Grc.tsx');
    expect(grc).not.toContain('colonnes');
    expect(grc).not.toContain('actionsCompactes');
    expect(grc).toContain("aria-label={'Autres actions pour ' + o.name}");
    expect(grc).toMatch(
      /<Button variant="subtle" size="xs" aria-label=\{'Autres actions pour ' \+ o\.name\}>\s*Autres actions/,
    );
    const fenetre = lire('../src/grc/RegistreFenetre.tsx');
    expect(fenetre).not.toContain('page-recurrences');
    expect(fenetre).not.toContain('<Registry');
    expect(fenetre).toContain("aria-label={'Autres actions pour ' + objet.name}");
  });

  it('vues écrites en onglets et jour courant du calendrier pour les seules tâches récurrentes', () => {
    const taches = lire('../src/grc/Tasks.tsx');
    expect(taches).toContain('...(occurrences ? { court: v.label } : {}),');
    expect(taches).toContain("data-aujourdhui={occurrences && d === aujourdhui ? '' : undefined}");
    expect(taches).toContain('progression={occurrences}');
  });

  it('planning : nom de la série sans troncature, rythme et responsable écrits dessous, repères fins', () => {
    const frise = lire('../src/grc/TimelineOccurrences.tsx');
    expect(frise).toContain('<span className="timeline-occurrences__detail">');
    expect(frise).not.toContain('PastilleResponsable');
    expect(frise.match(/<ElementLegende icone="[a-z]+" fine>/g)).toHaveLength(6);
    expect(frise).toMatch(/etat=\{etatCarre\([^)]*\)\)\}\s*fine\s*\/>/);
  });

  it('feuille chargée juste après celle du module Vulnérabilités', () => {
    const main = lire('../src/main.tsx');
    expect(main.indexOf("import '@suivi/ui/verre-recurrences.css';")).toBeGreaterThan(
      main.indexOf("import '@suivi/ui/verre-vulnerabilites.css';"),
    );
  });
});
