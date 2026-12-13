/* Fournisseurs de l'organisation, registre compact « Studio » (refonte Neon, lot 5, ADR 0093) : présentation seule du
   registre réel ; requêtes, droits et écritures restent dans Fournisseurs.tsx. Vue compacte par défaut, détail à la
   demande, lignes ouvrables (même fiche que le bouton « Fiche »), états colorés. Recherche et filtres des listes (refonte
   Verre, 27/11/2026) : vues, recherche (nom, identifiant, rattachement, contact, notes), puces Situation et Type avec
   leur nombre ; l'ajout au bout de la ligne. Style « Verre » (dessin validé par le RSSI le 27/11/2026) : tuiles en
   « oui / services SaaS », liste compacte qui se déplie vers le bas (FournisseursVerre.tsx) au lieu du tableau.
   Les couleurs sont portées par des classes (neon-fournisseurs.css), jamais par un style en ligne (CSP stricte). */
import { ActionIcon, Button, Menu, Table, Tooltip } from '@mantine/core';
import { Link } from 'react-router';
import { useState, type MouseEvent, type ReactNode } from 'react';
import { jourParis, pourcentage as pourcentageFr, pluriel } from '@suivi/shared';
import { DataTable, retenirFocusFiche, TuileChiffre } from '@suivi/ui';
import { AideDePage, TitreAide } from '../components/Explication';
import { BoiteOutils, Surligne, type CriterePuces } from '../components/BarreOutils';
import { ficheCliquable } from '../fiche-cliquable';
import {
  attentionFournisseur,
  detailCritere,
  filtrerFournisseurs,
  jourFr,
  resumeCriteresLigne,
  tonCertificats,
  type ChampFournisseur,
  type Fournisseur,
  type TonFournisseur,
} from './fournisseurs-types';
import { ListeFournisseursVerre } from './FournisseursVerre';
import { indicateursFournisseurs } from './fournisseurs-verre';

/** Rubriques voisines, absentes du menu en style « Verre » (le menu ne montre que la destination « Fournisseurs ») : elles
    restent atteignables par le bouton « … » de la barre d'outils. */
export const RUBRIQUES_VOISINES: [string, string][] = [
  ['/pilotage/criteres-fournisseurs', 'Critères personnalisés'],
  ['/pilotage/evaluations-clausier', 'Évaluations de sécurité'],
  ['/pilotage/fournisseurs-perimetre', 'Par périmètre'],
];

/** Rangée d'indicateurs (style « Verre », demande du RSSI du 12/12/2026) : chiffre et libellé court ; un indicateur qui a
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
  compact: <path d="M7 6h14M7 12h14M7 18h14M3 6h.01M3 12h.01M3 18h.01" />,
  detail: <path d="M3 3h18v18H3zM3 9h18M9 9v12" />,
  search: <path d="M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6" />,
  box: <path d="m12 2 10 6v10l-10 5-10-5V8zM2 8l10 5 10-5M12 13v10M7 5l10 5" />,
  cloud: <path d="M6 18a5 5 0 1 1 0-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1 0 9z" />,
  shield: <path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6zM7 12l3 3 7-7" />,
  key: <path d="M13 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-1 4 9 9m-5-5 3-3m-6 0 3-3" />,
  fiche: <path d="M6 3h8l4 4v14H6Zm8 0v5h4M9 12h6M9 16h6" />,
  evaluer: <path d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />,
  historique: <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2" />,
  perimetres: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17h6M17 14v6" />,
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

function Controles({ f }: { f: Fournisseur }) {
  const c = f.controlSummary;
  return (
    <>
      {c.enRetard > 0 && <PuceFournisseur ton="bad">{c.enRetard} en retard</PuceFournisseur>}
      {c.nonConformes > 0 && <PuceFournisseur ton="bad">{c.nonConformes} non conforme</PuceFournisseur>}
      {c.aRealiser > 0 && <PuceFournisseur ton="warn">{c.aRealiser} à réaliser</PuceFournisseur>}
      {!c.enRetard && !c.aRealiser && !c.nonConformes && c.total > 0 && (
        <PuceFournisseur ton="good">À jour</PuceFournisseur>
      )}
      {!c.total && <PuceFournisseur>Aucun contrôle</PuceFournisseur>}
      <small>Prochain : {jourFr(c.prochain)}</small>
    </>
  );
}

function Evaluation({ f }: { f: Fournisseur }) {
  const e = f.current;
  if (!e) return <PuceFournisseur>Non évalué</PuceFournisseur>;
  return (
    <>
      <span className="fs-visually-hidden">
        {e.meets} répond · {e.notMeets} ne répond pas · {e.notAssessed} non évalué
      </span>
      <span className="fs-score" aria-hidden="true">
        <span data-tone="good" title="Répond">
          ✓ {e.meets}
        </span>
        <span data-tone="bad" title="Ne répond pas">
          × {e.notMeets}
        </span>
        <span title="Non évalué">— {e.notAssessed}</span>
      </span>
      <small>
        Le {jourFr(e.evaluatedAt)} · {e.evaluator}
      </small>
      {e.nextReviewAt && <small className="fs-context">Réévaluation {jourFr(e.nextReviewAt)}</small>}
      {f.toReview && <PuceFournisseur ton="bad">À réévaluer</PuceFournisseur>}
    </>
  );
}

/** Critères rattachés (ADR 0098) : résumé compact sur la ligne, détail de chaque critère au survol ; la fiche du fournisseur,
    ouverte d'un clic sur la ligne, en donne le détail complet (aussi au clavier). */
function CriteresLigne({ f }: { f: Fournisseur }) {
  const r = resumeCriteresLigne(f.criteria);
  if (!f.criteria.length) return <small>{r.texte}</small>;
  return (
    <Tooltip
      label={f.criteria.map((k) => (
        <span key={k.id} className="fs-tooltip-ligne">
          {detailCritere(k)}
        </span>
      ))}
      multiline
      w="var(--suivi-champ-m)"
      withArrow
      openDelay={300}
    >
      <span className="fs-chip" data-tone={r.ton}>
        {r.texte}
      </span>
    </Tooltip>
  );
}

/** Bouton d'action d'une ligne : nom accessible complet, info-bulle courte ; le focus revient au bouton à la fermeture. */
function Action({
  libelle,
  info,
  icone,
  onClick,
}: {
  libelle: string;
  info: string;
  icone: keyof typeof icones;
  onClick: () => void;
}) {
  return (
    <Tooltip label={info} withArrow openDelay={300}>
      <ActionIcon
        variant="default"
        className="fs-action"
        aria-label={libelle}
        onClick={(e: MouseEvent<HTMLButtonElement>) => {
          retenirFocusFiche(e.currentTarget);
          onClick();
        }}
      >
        <Icone nom={icone} />
      </ActionIcon>
    </Tooltip>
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
  /** Évaluation par le clausier Conformité Numérique (style « Verre », puce « Non évalué »). */
  onClausier?: (f: Fournisseur) => void;
  onHistorique: (f: Fournisseur) => void;
  onPerimetres: (f: Fournisseur) => void;
  cellule: (f: Fournisseur, champ: ChampFournisseur) => ReactNode;
  /** Style « Verre » : liste compacte qui se déplie (dessin validé par le RSSI le 27/11/2026). */
  verre?: boolean;
  /** « Qui décide quoi » : fiche ouverte sur l'onglet « Machines et responsabilités » (style « Verre »). */
  onRaci?: (f: Fournisseur) => void;
}

const TYPES = [
  { value: 'all', label: 'Tous les types' },
  { value: 'saas', label: 'Services SaaS' },
  { value: 'autre', label: 'Hors SaaS' },
];

export function FournisseursStudio(p: FournisseursStudioProps) {
  const [densite, setDensite] = useState<'compact' | 'detail'>('compact');
  const etatListe = p.disponible
    ? `${p.affiches.length} fournisseur${p.affiches.length > 1 ? 's' : ''}`
    : p.chargement
      ? 'Chargement des fournisseurs…'
      : 'Fournisseurs indisponibles';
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
  // Style « Verre » : « oui / services SaaS » (chiffre et total de la tuile commune) ; ailleurs, le pourcentage.
  const pourcentage = (s: { oui: number; saas: number; pct: number }): { valeur: string; sur?: string } =>
    !p.disponible || !s.saas
      ? { valeur: '—' }
      : p.verre
        ? { valeur: String(s.oui), sur: String(s.saas) }
        : { valeur: pourcentageFr(s.pct) };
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
      detail: p.verre ? `${p.mfa.saas - p.mfa.oui} sans MFA confirmée` : `${p.mfa.oui} / ${p.mfa.saas} services SaaS`,
      icone: 'shield',
      ton: 'vert',
    },
    {
      libelle: 'SaaS avec SSO',
      ...pourcentage(p.sso),
      detail: p.verre ? `${p.sso.saas - p.sso.oui} sans SSO confirmé` : `${p.sso.oui} / ${p.sso.saas} services SaaS`,
      icone: 'key',
      ton: 'bleu',
    },
  ] as const;
  return (
    <section
      className="fournisseurs-studio"
      data-presentation={p.verre ? 'verre' : undefined}
      aria-label="Registre des fournisseurs"
    >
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
          vues={
            p.verre
              ? undefined
              : [
                  { value: 'compact', label: 'Vue compacte', icone: <Icone nom="compact" /> },
                  { value: 'detail', label: 'Vue détaillée', icone: <Icone nom="detail" /> },
                ]
          }
          vue={densite}
          onVue={(v) => setDensite(v === 'detail' ? 'detail' : 'compact')}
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
            p.modifier &&
            (p.verre ? (
              // Style « Verre » : bouton rond « + », même fenêtre d'ajout.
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
            ) : (
              <Button className="fs-ajouter" onClick={p.onCreer}>
                Ajouter un fournisseur
              </Button>
            ))
          }
        >
          {p.verre && (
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
          )}
        </BoiteOutils>
        {p.verre ? (
          // Style « Verre » (demande du RSSI du 12/12/2026) : rangée d'indicateurs à la place de la légende, qui ferait
          // doublon ; l'aide « ? » reste à sa droite.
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
        ) : (
          <p className="fs-caption">
            {etatListe}
            {' · '}Évaluations communes à tous les périmètres · Les critères sont définis par l’organisation ; aucun
            seuil ni score global n’est ajouté.
            {p.disponible && ` · ${p.tous.filter((f) => f.mfa !== 'Oui').length} sans MFA confirmée`}
          </p>
        )}
        {p.verre ? (
          p.affiches.length > 0 && (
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
          )
        ) : (
          <DataTable label="Fournisseurs et applications, défilement horizontal possible">
            <Table className="fs-table" data-density={densite}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">
                    Fournisseur ou application <span className="fs-th-sub">Type · rattachement</span>
                  </Table.Th>
                  <Table.Th scope="col">
                    Accès <span className="fs-th-sub">SSO · MFA · Bastion</span>
                  </Table.Th>
                  <Table.Th scope="col">
                    Critique <span className="fs-th-sub">Hébergeur HDS</span>
                  </Table.Th>
                  <Table.Th scope="col">Certificats</Table.Th>
                  <Table.Th scope="col">
                    Contrôles <span className="fs-th-sub">Prochain</span>
                  </Table.Th>
                  <Table.Th scope="col">
                    Évaluation courante <span className="fs-th-sub">Critères rattachés · Périmètres</span>
                  </Table.Th>
                  <Table.Th scope="col" className="col-actions">
                    <span className="fs-visually-hidden">Actions</span>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {p.affiches.map((f) => (
                  <Table.Tr
                    key={f.id}
                    className="fs-row"
                    data-attention={attentionFournisseur(f)}
                    {...ficheCliquable(() => p.onFiche(f), `Afficher la fiche de ${f.name}`)}
                  >
                    <Table.Td>
                      <div className="fs-identity">
                        <span className="fs-glyph" aria-hidden="true">
                          <Icone nom={f.saas ? 'cloud' : 'box'} />
                        </span>
                        <div>
                          <strong>
                            <Surligne texte={f.name} recherche={p.recherche} />
                          </strong>
                          <small>
                            {f.saas ? 'SaaS' : 'Hors SaaS'} · {f.rattachement || f.id}
                          </small>
                          <small className="fs-context">
                            <Surligne texte={f.notes || 'Aucune note renseignée'} recherche={p.recherche} />
                          </small>
                        </div>
                      </div>
                    </Table.Td>
                    <Table.Td>
                      <div className="fs-cell">
                        <span className="fs-pair">
                          <span aria-hidden="true">SSO</span>
                          {p.cellule(f, 'sso')}
                        </span>
                        <span className="fs-pair">
                          <span aria-hidden="true">MFA</span>
                          {p.cellule(f, 'mfa')}
                        </span>
                        <span className="fs-pair">
                          <span aria-hidden="true">Bastion</span>
                          {p.cellule(f, 'bastion')}
                        </span>
                      </div>
                    </Table.Td>
                    <Table.Td>
                      <div className="fs-cell">
                        <span className="fs-pair">
                          <span aria-hidden="true">Crit.</span>
                          {p.cellule(f, 'critical')}
                        </span>
                        <span className="fs-pair">
                          <span aria-hidden="true">HDS</span>
                          {p.cellule(f, 'hds')}
                        </span>
                      </div>
                    </Table.Td>
                    <Table.Td>
                      <div className="fs-cell">
                        {f.certificateState[0] ? (
                          <PuceFournisseur ton={tonCertificats(f.certificateState[1])}>
                            {f.certificateState[0]}
                          </PuceFournisseur>
                        ) : (
                          <PuceFournisseur>–</PuceFournisseur>
                        )}
                        <small>
                          {f.certs.length} certificat{f.certs.length > 1 ? 's' : ''}
                        </small>
                      </div>
                    </Table.Td>
                    <Table.Td>
                      <div className="fs-cell">
                        <Controles f={f} />
                      </div>
                    </Table.Td>
                    <Table.Td>
                      <div className="fs-cell">
                        <Evaluation f={f} />
                        <CriteresLigne f={f} />
                        <small>{f.scopes.length ? pluriel(f.scopes.length, 'rattaché') : 'Aucun périmètre'}</small>
                      </div>
                    </Table.Td>
                    <Table.Td className="col-actions">
                      <div className="fs-actions">
                        <Action
                          libelle={`Fiche du fournisseur ${f.name}`}
                          info="Fiche"
                          icone="fiche"
                          onClick={() => p.onFiche(f)}
                        />
                        {p.modifier && (
                          <Action
                            libelle={`Évaluer le fournisseur ${f.name}`}
                            info="Évaluer"
                            icone="evaluer"
                            onClick={() => p.onEvaluer(f)}
                          />
                        )}
                        <Action
                          libelle={`Historique des évaluations de ${f.name}`}
                          info="Historique des évaluations"
                          icone="historique"
                          onClick={() => p.onHistorique(f)}
                        />
                        <Action
                          libelle={`Périmètres de rattachement de ${f.name}`}
                          info="Périmètres de rattachement"
                          icone="perimetres"
                          onClick={() => p.onPerimetres(f)}
                        />
                      </div>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </DataTable>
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
