/* Registre des séries de la page Tâches récurrentes (refonte visuelle du 15/12/2026, demande du RSSI) : colonnes utiles
   ajoutées au registre commun, sans changer l'API. Rythme et responsable viennent de la fiche de la série ; prochaine
   échéance et tenue, des occurrences déjà lues par la page (même requête et même clé que la Timeline sans filtre) : rien
   n'est créé ni deviné, une donnée absente reste « — ». La teinte double toujours un texte écrit. */
import { VisuallyHidden } from '@mantine/core';
import { type BusinessPolicy, type GrcObject, pluriel, pourcentage } from '@suivi/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { get } from '../api';
import { libelleDesignation, useProposables } from '../components/selecteurs';
import { Registry, type ColonneRegistre } from '../pages/Grc';
import { MiniBarre } from '../vulnerabilites/Vocabulaire';
import { dateCourte } from './Timeline';
import { LIBELLES_ECHEANCE, syntheseSerie, type EtatEcheance } from './taches-recurrentes';
import { jour, rythmeSerie } from './timeline-calendrier';

type Page = { items: GrcObject[]; total: number; nextOffset: number | null };

/** Pastille contournée de l'état d'une échéance (texte écrit, contour teinté). */
export function PastilleEcheance({ etat }: { etat: EtatEcheance }) {
  return (
    <span className="rec-pastille" data-etat={etat}>
      {LIBELLES_ECHEANCE[etat]}
    </span>
  );
}

/** Cellule « Prochaine échéance » : date courte et pastille d'état ; « — » sans occurrence ouverte chargée. */
export function CelluleEcheance({ prochaine }: { prochaine: { echeance: number; etat: EtatEcheance } | null }) {
  if (!prochaine) return <span className="rec-sans">—</span>;
  const n = jour(new Date(prochaine.echeance).toISOString());
  return (
    <span className="rec-echeance">
      <span className="rec-echeance__date">{dateCourte(n, new Date().getUTCFullYear())}</span>
      <PastilleEcheance etat={prochaine.etat} />
    </span>
  );
}

/** Cellule « Tenue » : pourcentage réalisé et mini-barre ; nombres complets pour les lecteurs d'écran. */
export function CelluleTenue({ ok, ko }: { ok: number; ko: number }) {
  const n = ok + ko;
  if (!n) return <span className="rec-sans">—</span>;
  return (
    <span className="rec-tenue">
      <MiniBarre valeur={ok} max={n} teinte={ko > ok ? 'rose' : 'cyan'}>
        {pourcentage(Math.round((ok / n) * 100))}
      </MiniBarre>
      <VisuallyHidden>
        {pluriel(ok, 'réalisée')} sur {pluriel(n, 'résultat', 'résultats')}
      </VisuallyHidden>
    </span>
  );
}

/** Colonnes du registre des séries : Rythme, Responsable, Prochaine échéance, Tenue. */
export function useColonnesSeries(smsi: string, policy: BusinessPolicy | undefined): ColonneRegistre[] {
  const proposables = useProposables(smsi);
  // Même clé et même lecture que les occurrences de la page sans filtre (Tasks) : aucune requête de plus dans ce cas.
  const occurrences = useInfiniteQuery({
    queryKey: ['grc', smsi, 'tasks-all', '', null, null],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      get<Page>(`/api/grc/${smsi}/tasks?${new URLSearchParams({ search: '', offset: String(pageParam) })}`),
    getNextPageParam: (p) => p.nextOffset ?? undefined,
  });
  const items = occurrences.data?.pages.flatMap((p) => p.items) ?? [];
  const maintenant = Date.now();
  const synthese = (o: GrcObject) => (policy ? syntheseSerie(o.id, items, policy, maintenant) : null);
  return [
    {
      cle: 'rythme',
      titre: 'Rythme',
      rendu: (o) => <span className="rec-gris">{rythmeSerie(o)}</span>,
    },
    {
      cle: 'responsable',
      titre: 'Responsable',
      rendu: (o) => <span className="rec-gris">{libelleDesignation(o.data, proposables.data)}</span>,
    },
    {
      cle: 'prochaine',
      titre: 'Prochaine échéance',
      rendu: (o) => <CelluleEcheance prochaine={synthese(o)?.prochaine ?? null} />,
    },
    {
      cle: 'tenue',
      titre: 'Tenue',
      rendu: (o) => {
        const s = synthese(o);
        return <CelluleTenue ok={s?.ok ?? 0} ko={s?.ko ?? 0} />;
      },
    },
  ];
}

/** Registre des séries de la page : registre commun, colonnes utiles et « Autres actions » en bouton discret « ⋯ ». */
export function RegistreDesSeries({
  smsi,
  policy,
  onOpen,
  onEvaluation,
  onRelation,
}: {
  smsi: string;
  policy: BusinessPolicy | undefined;
  onOpen: (o: GrcObject) => void;
  onEvaluation: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
}) {
  const colonnes = useColonnesSeries(smsi, policy);
  return (
    <Registry
      smsi={smsi}
      fixedKind="task_series"
      onOpen={onOpen}
      onEvaluation={onEvaluation}
      onRelation={onRelation}
      colonnes={colonnes}
      actionsCompactes
    />
  );
}
