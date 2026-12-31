/* Fournisseurs de l'organisation, registre compact « Studio » (refonte Neon, lot 5, ADR 0093) : présentation seule du
   registre réel ; requêtes, droits et écritures restent dans Fournisseurs.tsx. Vue compacte par défaut, détail à la
   demande, lignes ouvrables (même fiche que le bouton « Fiche »), états colorés. Recherche et filtres des listes (refonte
   Verre, 27/11/2026) : vues, recherche (nom, identifiant, rattachement, contact, notes), puces Situation et Type avec
   leur nombre ; l'ajout au bout de la ligne. Dessin validé par le RSSI le 27/11/2026 : tuiles en « oui / services
   SaaS », liste compacte qui se déplie vers le bas (FournisseursVerre.tsx).
   Les couleurs sont portées par des classes (neon-fournisseurs.css), jamais par un style en ligne (CSP stricte). */
import { ActionIcon, Menu, Tooltip } from '@mantine/core';
import { Link } from 'react-router';
import { type ReactNode } from 'react';
import { jourParis } from '@suivi/shared';
import { TuileChiffre } from '@suivi/ui';
import { AideDePage, TitreAide } from '../components/Explication';
import { BoiteOutils, type CriterePuces } from '../components/BarreOutils';
import {
  filtrerFournisseurs,
  type ChampFournisseur,
  type Fournisseur,
  type TonFournisseur,
} from './fournisseurs-types';
import { ListeFournisseursVerre } from './FournisseursVerre';
import { indicateursFournisseurs } from './fournisseurs-verre';

/** Rubriques voisines, absentes du menu (le menu ne montre que la destination « Fournisseurs ») : elles
    restent atteignables par le bouton « … » de la barre d'outils. */
export const RUBRIQUES_VOISINES: [string, string][] = [
  ['/pilotage/criteres-fournisseurs', 'Critères personnalisés'],
  ['/pilotage/evaluations-clausier', 'Évaluations de sécurité'],
  ['/pilotage/fournisseurs-perimetre', 'Par périmètre'],
];

/** Rangée d'indicateurs (demande du RSSI du 12/12/2026) : chiffre et libellé court ; un indicateur qui a
    un filtre de liste l'applique d'un clic (un second clic le retire), les autres ne sont pas cliquables. */
function IndicateursVerre({ p }: { p: FournisseursStudioProps }) {
  return (
    <div className="fsv-kpis" role="group" aria-label="Indicateurs des fournisseurs">
      {indicateursFournisseurs(p.tous).map((k) => {
        const valeur = p.disponible ? String(k.valeur) : '—';
        const corps = (
          <>
            <span className="fsv-kpi__valeur chiffres">{valeur}</span>
            <span className="fsv-kpi__libelle">{k.libelle}</span>
          </>
        );
        if (!k.filtre)
          return (
            <div key={k.cle} className="fsv-kpi" data-ton={k.ton}>
              {corps}
            </div>
          );
        const presse = p.filtre === k.filtre.filtre && p.type === k.filtre.type;
        const { filtre, type } = presse || k.cle === 'tous' ? { filtre: 'all', type: 'all' } : k.filtre;
        return (
          <button
            key={k.cle}
            type="button"
            className="fsv-kpi fsv-kpi--filtre"
            data-ton={k.ton}
            aria-pressed={presse}
            onClick={() => {
              p.onFiltre(filtre);
              p.onType(type);
            }}
          >
            {corps}
          </button>
        );
      })}
    </div>
  );
}

const icones: Record<string, ReactNode> = {
  box: <path d="m12 2 10 6v10l-10 5-10-5V8zM2 8l10 5 10-5M12 13v10M7 5l10 5" />,
  cloud: <path d="M6 18a5 5 0 1 1 0-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1 0 9z" />,
  shield: <path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6zM7 12l3 3 7-7" />,
  key: <path d="M13 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-1 4 9 9m-5-5 3-3m-6 0 3-3" />,
};
function Icone({ nom }: { nom: keyof typeof icones }) {
  return (
    <svg
      className="fs-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {icones[nom]}
    </svg>
  );
}

/** Puce d'état colorée (bon, attention, problème, déclaré, neutre). */
export function PuceFournisseur({ children, ton = 'neutral' }: { children: ReactNode; ton?: TonFournisseur }) {
  return (
    <span className="fs-chip" data-tone={ton}>
      {children}
    </span>
  );
}

export interface FournisseursStudioProps {
  tous: Fournisseur[];
  affiches: Fournisseur[];
  chargement: boolean;
  disponible: boolean;
  modifier: boolean;
  recherche: string;
  filtre: string;
  type: string;
  situations: { value: string; label: string }[];
  mfa: { oui: number; saas: number; pct: number };
  sso: { oui: number; saas: number; pct: number };
  onRecherche: (valeur: string) => void;
  onFiltre: (valeur: string) => void;
  onType: (valeur: string) => void;
  onCreer: () => void;
  onFiche: (f: Fournisseur) => void;
  onEvaluer: (f: Fournisseur) => void;
  /** Évaluation par le clausier Conformité Numérique (puce « Non évalué »). */
  onClausier?: (f: Fournisseur) => void;
  onHistorique: (f: Fournisseur) => void;
  onPerimetres: (f: Fournisseur) => void;
  cellule: (f: Fournisseur, champ: ChampFournisseur) => ReactNode;
  /** « Qui décide quoi » : fiche ouverte sur l'onglet « Machines et responsabilités ». */
  onRaci?: (f: Fournisseur) => void;
}

const TYPES = [
  { value: 'all', label: 'Tous les types' },
  { value: 'saas', label: 'Services SaaS' },
  { value: 'autre', label: 'Hors SaaS' },
];

export function FournisseursStudio(p: FournisseursStudioProps) {
  const effacer = () => {
    p.onRecherche('');
    p.onFiltre('all');
    p.onType('all');
  };
  // Puces (refonte Verre, 27/11/2026) : situations de l'outil de suivi et type, comptés sur tout le répertoire.
  const puces: CriterePuces[] = [
    {
      cle: 'fsit',
      libelle: 'Situation',
      valeur: p.filtre === 'all' ? null : p.filtre,
      options: p.situations
        .filter((x) => x.value !== 'all')
        .map((x) => ({
          value: x.value,
          label: x.label,
          compte: filtrerFournisseurs(p.tous, x.value, 'all', '').length,
          ton: 'alerte' as const,
        })),
      onChange: (v) => p.onFiltre(v ?? 'all'),
    },
    {
      cle: 'ftype',
      libelle: 'Type',
      valeur: p.type === 'all' ? null : p.type,
      options: TYPES.filter((t) => t.value !== 'all').map((t) => ({
        value: t.value,
        label: t.label,
        compte: filtrerFournisseurs(p.tous, 'all', t.value, '').length,
      })),
      onChange: (v) => p.onType(v ?? 'all'),
    },
  ];
  // « oui / services SaaS » (chiffre et total de la tuile commune).
  const pourcentage = (s: { oui: number; saas: number }): { valeur: string; sur?: string } =>
    !p.disponible || !s.saas ? { valeur: '—' } : { valeur: String(s.oui), sur: String(s.saas) };
  const indicateurs = [
    {
      libelle: 'Répertoire',
      valeur: p.disponible ? String(p.tous.length) : '—',
      sur: undefined,
      detail: 'fournisseurs dans l’organisation',
      icone: 'box',
      ton: 'cyan',
    },
    {
      libelle: 'Services SaaS',
      valeur: p.disponible ? String(p.mfa.saas) : '—',
      sur: undefined,
      detail: 'services déclarés',
      icone: 'cloud',
      ton: 'bleu',
    },
    {
      libelle: 'SaaS avec MFA',
      ...pourcentage(p.mfa),
      detail: `${p.mfa.saas - p.mfa.oui} sans MFA confirmée`,
      icone: 'shield',
      ton: 'vert',
    },
    {
      libelle: 'SaaS avec SSO',
      ...pourcentage(p.sso),
      detail: `${p.sso.saas - p.sso.oui} sans SSO confirmé`,
      icone: 'key',
      ton: 'bleu',
    },
  ] as const;
  return (
    <section className="fournisseurs-studio" data-presentation="verre" aria-label="Registre des fournisseurs">
      <AideDePage>
        Les fournisseurs et leurs évaluations appartiennent à l’organisation, pas à un périmètre : un fournisseur évalué
        l’est de la même façon dans tous les périmètres où il est rattaché. Les critères sont définis par vos soins ;
        aucune grille ni aucun seuil n’est fourni. La fiche d’un fournisseur regroupe ses informations de suivi (MFA,
        SSO, criticité, hébergeur HDS), ses certificats et ses contrôles périodiques.
      </AideDePage>
      <div className="fs-summary" role="group" aria-label="Indicateurs des services SaaS">
        {indicateurs.map((s) => (
          <TuileChiffre
            key={s.libelle}
            element="div"
            className="fs-stat"
            data-tone={s.ton}
            titre={s.libelle}
            valeur={s.valeur}
            sur={s.sur}
            detail={p.disponible ? s.detail : p.chargement ? 'Chargement…' : 'Données indisponibles'}
            illustration={<Icone nom={s.icone} />}
          />
        ))}
      </div>
      <div className="fs-workspace">
        <BoiteOutils
          label="Outils des fournisseurs"
          titre={p.disponible ? `${p.tous.length} fournisseur${p.tous.length > 1 ? 's' : ''}` : undefined}
          total={p.disponible ? p.tous.length : 0}
          affiches={p.affiches.length}
          recherche={{
            label: 'Rechercher dans les fournisseurs',
            value: p.recherche,
            onChange: p.onRecherche,
            placeholder: 'Nom, rattachement, notes…',
          }}
          puces={puces}
          libelleTout="Tous"
          onToutEffacer={effacer}
          ajout={
            p.modifier && (
              // Bouton rond « + », même fenêtre d'ajout.
              <Tooltip label="Ajouter un fournisseur" withArrow>
                <ActionIcon
                  variant="default"
                  size="lg"
                  className="outil-rond fs-ajouter"
                  aria-label="Ajouter un fournisseur"
                  onClick={p.onCreer}
                >
                  <span aria-hidden="true">+</span>
                </ActionIcon>
              </Tooltip>
            )
          }
        >
          <Menu position="bottom-end" withArrow>
            <Menu.Target>
              <Tooltip label="Autres pages des fournisseurs" withArrow>
                <ActionIcon
                  variant="default"
                  size="lg"
                  className="outil-rond"
                  aria-label="Autres pages des fournisseurs"
                >
                  <span aria-hidden="true">⋯</span>
                </ActionIcon>
              </Tooltip>
            </Menu.Target>
            <Menu.Dropdown>
              {RUBRIQUES_VOISINES.map(([vers, libelle]) => (
                <Menu.Item key={vers} component={Link} to={vers}>
                  {libelle}
                </Menu.Item>
              ))}
            </Menu.Dropdown>
          </Menu>
        </BoiteOutils>
        {/* Demande du RSSI du 12/12/2026 : rangée d'indicateurs à la place de la légende, qui ferait doublon ; l'aide
            « ? » reste à sa droite. */}
        <TitreAide titre={<IndicateursVerre p={p} />} libelle="À propos de la liste des fournisseurs">
          Évaluations communes à tous les périmètres. Les critères sont définis par l’organisation ; aucun seuil ni
          score global n’est ajouté. Un indicateur qui correspond à un filtre de la liste l’applique d’un clic, un
          second clic le retire.
          {p.affiches.length > 0 &&
            ' La dalle ouvre la fiche. Détails affiche les accès, certificats, contrôles et évaluations.'}
          {p.affiches.length > 0 &&
            p.modifier &&
            ' « Non évalué » propose une évaluation : clausier Conformité Numérique ou critères personnalisés.'}
        </TitreAide>
        {p.affiches.length > 0 && (
          <ListeFournisseursVerre
            affiches={p.affiches}
            modifier={p.modifier}
            recherche={p.recherche}
            aujourdhui={jourParis()}
            onFiche={p.onFiche}
            onEvaluer={p.onEvaluer}
            onClausier={p.onClausier}
            onHistorique={p.onHistorique}
            onPerimetres={p.onPerimetres}
            onRaci={p.onRaci ?? p.onFiche}
            cellule={p.cellule}
          />
        )}
        {!p.affiches.length && (
          <p className="fs-empty">
            {p.chargement
              ? 'Chargement des fournisseurs…'
              : !p.disponible
                ? 'Les fournisseurs ne sont pas disponibles.'
                : p.tous.length
                  ? 'Aucun fournisseur ne correspond aux filtres.'
                  : 'Aucun fournisseur dans le registre.'}
          </p>
        )}
      </div>
    </section>
  );
}
