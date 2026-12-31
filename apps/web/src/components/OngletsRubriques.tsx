/* Rubriques voisines de la page affichée (même destination du menu) : onglets de navigation, un lien par rubrique
   lisible. Rien n'est affiché quand la destination n'a qu'une rubrique ou quand la page n'appartient pas au menu. */
import { Tooltip } from '@mantine/core';
import {
  IconeCarte,
  IconeDocuments,
  IconeMur,
  IconeOrganisation,
  IconeParametres,
  IconePilotage,
  IconeResilience,
  IconeRisques,
} from '@suivi/ui';
import { type ComponentType, type ReactNode, useId, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { localiser, rubriquesVisibles } from '../navigation';
import { useCan } from '../session';

function Pictogramme({ children }: { children: ReactNode }) {
  return (
    <span className="nav-icone" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </span>
  );
}
const IconeProduit = () => (
  <Pictogramme>
    <path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10v10M3 7l9 5 9-5M7.5 4.5l9 5" />
  </Pictogramme>
);
const IconeInternet = () => (
  <Pictogramme>
    <circle cx="12" cy="12" r="9" />
    <ellipse cx="12" cy="12" rx="4" ry="9" />
    <path d="M3 12h18" />
  </Pictogramme>
);
const IconeAlerte = () => (
  <Pictogramme>
    <path d="M5 17h14l-2-3v-4a5 5 0 0 0-10 0v4ZM10 20h4M12 3V2" />
  </Pictogramme>
);
const IconeTendance = () => (
  <Pictogramme>
    <path d="M3 3v18h18M6 16l5-5 4 2 6-8m-5 0h5v5" />
  </Pictogramme>
);

/** Critique Verre, constat F26 (11/12/2026) : les quatorze rubriques du module Vulnérabilités en trois groupes d'onglets
    nommés, dans une seule rangée ; chaque rubrique garde son adresse, son droit et son onglet (joignable d'un clic). */
export const GROUPES_ONGLETS = [
  { id: 'suivi', libelle: 'Suivi' },
  { id: 'detection', libelle: 'Veille et détection' },
  { id: 'reglages', libelle: 'Réglages' },
] as const;
export type GroupeOnglets = (typeof GROUPES_ONGLETS)[number]['id'];

/* Les concepts voisins restent nommés ; les pictogrammes usuels libèrent la place occupée par les quatorze libellés
   du module Vulnérabilités. L'identifiant, et non le rang ou le droit de la personne, choisit le dessin. Les trois
   rubriques de la gestion des risques (registre, études, cartographie) n'ont plus de pictogramme : leurs onglets sont
   écrits comme ceux des autres pages (critique Verre, constat F97, 11/12/2026). */
const ICONES_RISQUES: Record<string, { icone: ComponentType; libelleCourt?: string; groupe?: GroupeOnglets }> = {
  'vulnerabilites-vue': { icone: IconePilotage, groupe: 'suivi' },
  'vulnerabilites-produits': { icone: IconeProduit, libelleCourt: 'Produits', groupe: 'detection' },
  'vulnerabilites-veille': { icone: IconeDocuments, libelleCourt: 'Veille', groupe: 'detection' },
  'vulnerabilites-failles': { icone: IconeRisques, libelleCourt: 'Failles', groupe: 'detection' },
  'vulnerabilites-machines': { icone: IconeMur, groupe: 'detection' },
  'vulnerabilites-perimetres': { icone: IconeCarte, groupe: 'detection' },
  'vulnerabilites-surface': { icone: IconeInternet, groupe: 'detection' },
  'vulnerabilites-annuaire': { icone: IconeOrganisation, libelleCourt: 'Active Directory', groupe: 'detection' },
  'vulnerabilites-alertes': { icone: IconeAlerte, groupe: 'suivi' },
  'vulnerabilites-delais': { icone: IconeResilience, libelleCourt: 'Délais', groupe: 'suivi' },
  'vulnerabilites-tendances': { icone: IconeTendance, groupe: 'suivi' },
  'vulnerabilites-rapport': { icone: IconeDocuments, libelleCourt: 'Rapport', groupe: 'suivi' },
  'vulnerabilites-priorite': { icone: IconeParametres, libelleCourt: 'Priorités', groupe: 'reglages' },
  'vulnerabilites-masque': { icone: IconeDocuments, libelleCourt: 'Masquage', groupe: 'reglages' },
};

/** Rubriques rangées par groupe d'onglets (ordre des groupes, puis ordre du menu dans chaque groupe) ; une rubrique sans
    groupe forme son propre bloc, à sa place. Aucune rubrique n'est ajoutée ni retirée. */
export function rubriquesParGroupe<R extends { id: string }>(
  rubriques: readonly R[],
): { groupe: (typeof GROUPES_ONGLETS)[number] | null; rubriques: R[] }[] {
  const groupeDe = (r: R) => GROUPES_ONGLETS.find((g) => g.id === ICONES_RISQUES[r.id]?.groupe) ?? null;
  if (!rubriques.some(groupeDe)) return [{ groupe: null, rubriques: [...rubriques] }];
  const blocs = GROUPES_ONGLETS.map((g) => ({ groupe: g, rubriques: rubriques.filter((r) => groupeDe(r) === g) }));
  const sans = rubriques.filter((r) => !groupeDe(r));
  return [...blocs, ...(sans.length ? [{ groupe: null, rubriques: sans }] : [])].filter((b) => b.rubriques.length);
}

export function OngletsRubriques() {
  const can = useCan();
  const { pathname } = useLocation();
  // Refonte du module Vulnérabilités (15/12/2026) : groupe dont les onglets sont affichés, choisi par la personne ; il revient
  // au groupe de la page affichée à chaque changement d'adresse.
  const [choix, setChoix] = useState<{ chemin: string; groupe: GroupeOnglets } | null>(null);
  const idGroupes = useId();
  const lieu = localiser(pathname);
  if (!lieu) return null;
  const rubriques = rubriquesVisibles(lieu.destination, can);
  if (rubriques.length < 2) return null;
  if (lieu.destination.id === 'objectifs') {
    const onglet = ['processus', 'boites'].includes(lieu.rubrique.id)
      ? 'processus'
      : lieu.rubrique.id === 'metriques'
        ? 'metriques'
        : 'indicateurs';
    const libelles: Record<string, string> = {
      indicateurs: 'Par objectif',
      processus: 'Par processus',
      metriques: 'Métriques',
    };
    return (
      <nav className="onglets-rubriques" aria-label="Objectifs et indicateurs">
        {rubriques
          .filter((r) => libelles[r.id])
          .map((r) => (
            <Link key={r.id} to={r.to} aria-current={r.id === onglet ? 'page' : undefined}>
              {libelles[r.id]}
            </Link>
          ))}
      </nav>
    );
  }
  if (['plans', 'fournisseurs'].includes(lieu.destination.id)) {
    const accueil = rubriques[0]!;
    if (lieu.rubrique.id === accueil.id || (lieu.destination.id === 'plans' && lieu.rubrique.id === 'plans-planning'))
      return null;
    return (
      <nav className="onglets-rubriques">
        <Link to={accueil.to}>← {lieu.destination.label}</Link>
      </nav>
    );
  }
  const avecIcones = lieu.famille.id === 'risques' && rubriques.some((r) => r.id in ICONES_RISQUES);
  const onglet = (r: (typeof rubriques)[number]) => {
    const active = r.id === lieu.rubrique.id;
    const presentation = avecIcones ? ICONES_RISQUES[r.id] : undefined;
    if (!presentation)
      return (
        <Link key={r.id} to={r.to} aria-current={active ? 'page' : undefined}>
          {r.onglet ?? r.label}
        </Link>
      );
    const Icone = presentation.icone;
    // Critique Verre, constat F19 (11/12/2026) : le même libellé (court s'il existe) que la rubrique soit active ou
    // non, pour que les onglets ne bougent pas quand on change de rubrique. Depuis le regroupement en trois rangées, la
    // place ne manque plus : chaque onglet écrit son libellé, aucun n'est un pictogramme seul à deviner. Le nom complet
    // reste le nom accessible, et l'info-bulle quand le libellé est raccourci.
    const lien = (
      <Link
        key={r.id}
        to={r.to}
        className="onglet-rubrique"
        aria-label={r.label}
        aria-current={active ? 'page' : undefined}
      >
        <span className="onglet-rubrique__icone" aria-hidden="true">
          <Icone />
        </span>
        <span className="onglet-rubrique__libelle">{presentation.libelleCourt ?? r.label}</span>
      </Link>
    );
    if (!presentation.libelleCourt || presentation.libelleCourt === r.label) return lien;
    return (
      <Tooltip key={r.id} label={r.label} withArrow openDelay={250} events={{ hover: true, focus: true, touch: false }}>
        {lien}
      </Tooltip>
    );
  };
  const blocs = avecIcones ? rubriquesParGroupe(rubriques) : [{ groupe: null, rubriques }];
  /* Refonte du module Vulnérabilités (demande du RSSI du 15/12/2026) : deux niveaux d'onglets au lieu de trois rangées. Au
     premier, les groupes (boutons qui montrent leurs onglets, sans changer de page) ; au second, les rubriques du groupe
     affiché (liens). Le groupe de la page affichée est montré par défaut ; les onglets des autres groupes restent dans la
     page, masqués (attribut hidden) : aucune rubrique, adresse ni droit n'est perdu, et chaque rubrique se joint en deux
     clics au plus. */
  const groupes = blocs.filter((b) => b.groupe);
  if (groupes.length) {
    const courant = groupes.find((b) => b.rubriques.some((r) => r.id === lieu.rubrique.id))?.groupe?.id;
    const affiche = (choix?.chemin === pathname ? choix.groupe : undefined) ?? courant ?? groupes[0]!.groupe!.id;
    const idDe = (g: GroupeOnglets) => `${idGroupes}-${g}`;
    return (
      <nav
        aria-label={`Rubriques : ${lieu.destination.label}`}
        className="onglets-rubriques onglets-rubriques--icones onglets-rubriques--groupes onglets-rubriques--niveaux"
      >
        <div className="onglets-niveaux__groupes">
          {groupes.map((b) => (
            <button
              key={b.groupe!.id}
              type="button"
              className="onglets-niveaux__groupe"
              aria-expanded={b.groupe!.id === affiche}
              aria-controls={idDe(b.groupe!.id)}
              data-courant={b.groupe!.id === courant || undefined}
              onClick={() => setChoix({ chemin: pathname, groupe: b.groupe!.id })}
            >
              {b.groupe!.libelle}
            </button>
          ))}
        </div>
        {blocs.map((b) =>
          b.groupe ? (
            <div
              key={b.groupe.id}
              id={idDe(b.groupe.id)}
              role="group"
              aria-label={b.groupe.libelle}
              className="onglets-groupe"
              hidden={b.groupe.id !== affiche}
            >
              {b.rubriques.map(onglet)}
            </div>
          ) : (
            b.rubriques.map(onglet)
          ),
        )}
      </nav>
    );
  }
  return (
    <nav
      aria-label={`Rubriques : ${lieu.destination.label}`}
      className={`onglets-rubriques${avecIcones ? ' onglets-rubriques--icones' : ''}`}
    >
      {blocs.flatMap((b) => b.rubriques.map(onglet))}
    </nav>
  );
}
