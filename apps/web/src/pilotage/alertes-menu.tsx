/* Pastilles du menu : une pastille par destination et par famille, collée au libellé, rouge quand un indicateur est mauvais
   (indicateur non atteint, échéance dépassée), neutre pour un simple volume à traiter. Les nombres viennent de la
   synthèse déjà servie au tableau de bord (aucun calcul supplémentaire, aucune valeur estimée). Le nom accessible dit ce
   qui est compté (actions et constats en retard, critique du 05/12/2026, constat F23) ; dans le style « Verre », chaque
   destination ne compte que ses propres retards : actions au « Plan d'actions » (le même nombre que sa tuile « En
   retard »), constats à « Amélioration continue ». */
import { Badge, Group } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { get } from '../api';
import type { SyntheseApi } from '../components/Synthese';
import { canReadBusiness, useCan, useStyleVerre } from '../session';

export interface Alerte {
  n: number;
  /** Rouge : au moins un élément est en défaut (et non seulement à traiter). */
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
      rouge: true,
      detail: pluriel(mauvais, 'indicateur non atteint', 'indicateurs non atteints'),
    };
  const constats = s?.ecarts?.enRetard ?? 0;
  const actions = s?.pilotage?.actionsEnRetard ?? 0;
  if (options.separerRetards) {
    if (actions > 0)
      alertes['plan-actions'] = {
        n: actions,
        rouge: true,
        detail: `${pluriel(actions, 'action en retard', 'actions en retard')} (échéance dépassée)`,
      };
    if (constats > 0)
      alertes['amelioration'] = {
        n: constats,
        rouge: true,
        detail: `${pluriel(constats, 'constat en retard', 'constats en retard')} (échéance dépassée)`,
      };
  } else if (actions + constats > 0)
    alertes['plan-actions'] = {
      n: actions + constats,
      rouge: true,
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

/** Alerte d'une famille : somme de celles de ses destinations visibles, rouge dès qu'une destination l'est. */
export function alerteDeFamille(alertes: AlertesMenu, destinations: { id: string }[]): Alerte | undefined {
  const liste = destinations.map((d) => alertes[d.id]).filter((a): a is Alerte => !!a);
  if (!liste.length) return undefined;
  return {
    n: liste.reduce((t, a) => t + a.n, 0),
    rouge: liste.some((a) => a.rouge),
    detail: liste.map((a) => a.detail).join(', '),
  };
}

/** Alertes du menu (vides sans droit de lecture du Pilotage). La synthèse est partagée avec le tableau de bord. */
export function useAlertesMenu(): AlertesMenu {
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
  return alertesDepuisSynthese(q.data, { separerRetards: verre });
}

/** Libellé de menu suivi de sa pastille ; sans alerte, le libellé seul. */
export function LibelleAlerte({ libelle, alerte }: { libelle: string; alerte?: Alerte }) {
  if (!alerte) return <span className="nav-libelle">{libelle}</span>;
  return (
    <Group component="span" gap="xs" wrap="nowrap" className="nav-libelle-alerte">
      <span className="nav-libelle">{libelle}</span>
      <Badge
        size="sm"
        variant={alerte.rouge ? 'filled' : 'white'}
        color={alerte.rouge ? 'red' : 'suivi'}
        className="nav-pastille"
        data-alerte={alerte.rouge ? 'rouge' : 'neutre'}
        aria-label={alerte.detail}
      >
        {alerte.n}
      </Badge>
    </Group>
  );
}
