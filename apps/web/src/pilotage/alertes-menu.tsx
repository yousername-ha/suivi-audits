/* Pastilles du menu : une pastille par destination et par famille, collée au libellé. Rouge réservé aux alertes critiques
   du module Vulnérabilités (décision du RSSI du 10/12/2026, « Rouge = critique seul ») : pastille rouge sur l'entrée
   « Vulnérabilités » tant qu'au moins une alerte critique (faille présente chez nous en P1) est ouverte et non prise en
   compte, la même notion que la fenêtre d'alerte critique, lue par la même requête (CLE_FENETRE) pour toute personne qui
   lit le module, RSSI ou non. Tous les autres compteurs sont neutres (gris), dans tous les styles : indicateurs non
   atteints, échéances dépassées, risques sans décision. Les nombres viennent de la synthèse déjà servie au tableau de bord
   (aucun calcul supplémentaire, aucune valeur estimée). Le nom accessible dit ce qui est compté (actions et constats en
   retard, critique du 05/12/2026, constat F23 ; « 2 alertes critiques », sans nom de machine ni de périmètre) ; dans le
   style « Verre », chaque destination ne compte que ses propres retards : actions au « Plan d'actions » (le même nombre
   que sa tuile « En retard »), constats à « Amélioration continue ». */
import { Badge, Group } from '@mantine/core';
import type { FenetreAlertesDto } from '@suivi/shared';
import { useQuery } from '@tanstack/react-query';
import { get } from '../api';
import type { SyntheseApi } from '../components/Synthese';
import { canReadBusiness, useCan, useMe, useStyleVerre } from '../session';
import { CLE_FENETRE, urlFenetre } from '../vulnerabilites/alertes';

export interface Alerte {
  n: number;
  /** Rouge : alerte critique du module Vulnérabilités, seule (décision du RSSI du 10/12/2026) ; sinon neutre. */
  rouge: boolean;
  /** Phrase lue par les lecteurs d'écran. */
  detail: string;
}
export type AlertesMenu = Record<string, Alerte | undefined>;

const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

/** Calcul pur (testé) : alertes par identifiant de destination du menu (voir navigation.ts). */
export function alertesDepuisSynthese(
  s: SyntheseApi | undefined,
  options: {
    /** Style « Verre » : retards des actions et des constats comptés chacun à sa destination (constat F23). */
    separerRetards?: boolean;
  } = {},
): AlertesMenu {
  const alertes: AlertesMenu = {};
  const mauvais = s?.indicateurs?.nonAtteints ?? 0;
  if (mauvais > 0)
    alertes['objectifs'] = {
      n: mauvais,
      rouge: false,
      detail: pluriel(mauvais, 'indicateur non atteint', 'indicateurs non atteints'),
    };
  const constats = s?.ecarts?.enRetard ?? 0;
  const actions = s?.pilotage?.actionsEnRetard ?? 0;
  if (options.separerRetards) {
    if (actions > 0)
      alertes['plan-actions'] = {
        n: actions,
        rouge: false,
        detail: `${pluriel(actions, 'action en retard', 'actions en retard')} (échéance dépassée)`,
      };
    if (constats > 0)
      alertes['amelioration'] = {
        n: constats,
        rouge: false,
        detail: `${pluriel(constats, 'constat en retard', 'constats en retard')} (échéance dépassée)`,
      };
  } else if (actions + constats > 0)
    alertes['plan-actions'] = {
      n: actions + constats,
      rouge: false,
      detail: `${pluriel(actions + constats, 'échéance dépassée', 'échéances dépassées')} : ${[
        ...(actions ? [pluriel(actions, 'action', 'actions')] : []),
        ...(constats ? [pluriel(constats, 'constat', 'constats')] : []),
      ].join(', ')}`,
    };
  const sansDecision = s?.pilotage?.risquesSansDecision ?? 0;
  if (sansDecision > 0)
    alertes['risques'] = {
      n: sansDecision,
      rouge: false,
      detail: pluriel(sansDecision, 'risque sans décision', 'risques sans décision'),
    };
  return alertes;
}

/** Pastille rouge de l'entrée « Vulnérabilités » : alertes critiques ouvertes non prises en compte (`total` de la route de la
    fenêtre), rien quand il n'y en a pas. Aucun nom de machine ni de périmètre. */
export function alerteVulnerabilites(critiques: number | undefined): Alerte | undefined {
  if (!critiques || critiques < 1) return undefined;
  return { n: critiques, rouge: true, detail: pluriel(critiques, 'alerte critique', 'alertes critiques') };
}

/** Alertes du menu : celles de la synthèse (neutres) et la pastille rouge des alertes critiques. Calcul pur (testé). */
export function alertesDuMenu(
  s: SyntheseApi | undefined,
  options: { separerRetards?: boolean; alertesCritiques?: number } = {},
): AlertesMenu {
  const alertes = alertesDepuisSynthese(s, options);
  const critiques = alerteVulnerabilites(options.alertesCritiques);
  if (critiques) alertes['vulnerabilites'] = critiques;
  return alertes;
}

/** Alerte d'une famille : somme de celles de ses destinations visibles. Dès qu'une destination est rouge (alerte critique),
    la pastille de la famille est rouge et ne compte que les destinations rouges : un nombre rouge ne mêle jamais alertes
    critiques et compteurs ordinaires (décision du RSSI du 10/12/2026, « Rouge = critique seul »). */
export function alerteDeFamille(alertes: AlertesMenu, destinations: { id: string }[]): Alerte | undefined {
  const toutes = destinations.map((d) => alertes[d.id]).filter((a): a is Alerte => !!a);
  if (!toutes.length) return undefined;
  const rouges = toutes.filter((a) => a.rouge);
  const liste = rouges.length ? rouges : toutes;
  return {
    n: liste.reduce((t, a) => t + a.n, 0),
    rouge: rouges.length > 0,
    detail: liste.map((a) => a.detail).join(', '),
  };
}

/** Alertes du menu : synthèse partagée avec le tableau de bord (droit de lecture du Pilotage) ; alertes critiques lues par
    la requête de la fenêtre d'alerte critique (droit de lire le module Vulnérabilités), partagée avec elle. */
export function useAlertesMenu(): AlertesMenu {
  const me = useMe();
  const can = useCan();
  const verre = useStyleVerre();
  const q = useQuery({
    queryKey: ['synthese'],
    queryFn: () => get<SyntheseApi>('/api/mur/synthese'),
    enabled: canReadBusiness(can),
    staleTime: 60_000,
    refetchInterval: 120_000,
    retry: false,
  });
  const vulnerabilites = me.stage === 'ok' && can('vulnerabilites', 'lire');
  const fenetre = useQuery({
    queryKey: CLE_FENETRE,
    queryFn: () => get<FenetreAlertesDto>(urlFenetre()),
    enabled: vulnerabilites,
    refetchInterval: 60_000,
    retry: false,
  });
  return alertesDuMenu(q.data, {
    separerRetards: verre,
    alertesCritiques: vulnerabilites ? fenetre.data?.total : undefined,
  });
}

/** Libellé de menu suivi de sa pastille ; sans alerte, le libellé seul. */
export function LibelleAlerte({ libelle, alerte }: { libelle: string; alerte?: Alerte }) {
  if (!alerte) return <span className="nav-libelle">{libelle}</span>;
  return (
    <Group component="span" gap="xs" wrap="nowrap" className="nav-libelle-alerte">
      <span className="nav-libelle">{libelle}</span>
      <Badge
        size="sm"
        variant={alerte.rouge ? 'filled' : 'light'}
        color={alerte.rouge ? 'red' : 'gray'}
        className="nav-pastille"
        data-alerte={alerte.rouge ? 'rouge' : 'neutre'}
        aria-label={alerte.detail}
      >
        {alerte.n}
      </Badge>
    </Group>
  );
}
