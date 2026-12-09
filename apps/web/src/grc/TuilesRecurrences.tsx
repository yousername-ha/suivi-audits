/* Tuiles d'en-tête des tâches récurrentes et du plan d'actions, style « Verre » (dessins TachesTimeline et PlanTimeline
   validés par le RSSI le 27/11/2026) : séries actives, résultat attendu, en retard, tenue des échéances ; actions
   ouvertes, en retard, à échéance ce mois, terminées dans l'année. Sans état React ; chaque tuile chiffrée commune se lit
   en une phrase (libellé, chiffre, précision ; décision du RSSI du 08/12/2026). Calculs dans taches-recurrentes.ts, sur
   les fiches chargées. Tant que les fiches ne sont pas chargées, ou si leur lecture a échoué (`indisponible`), chaque
   tuile garde son titre et montre « — » sans précision ni teinte : jamais un zéro qui ne vient pas des fiches (finition
   du 06/12/2026). */
import { TuileChiffre, type TonTuile } from '@suivi/ui';
import type { TuileRecurrence } from './taches-recurrentes';

/** Teinte d'état de la tuile commune : celle du grand chiffre des dessins (orange, rouge, vert), à l'identique. */
const TON: Record<TuileRecurrence['ton'], TonTuile | undefined> = {
  neutre: undefined,
  orange: 'seuil',
  rouge: 'danger',
  vert: 'succes',
};

export function TuilesRecurrences({
  tuiles,
  partiel = false,
  label = 'Synthèse des tâches récurrentes',
  indisponible = null,
}: {
  tuiles: TuileRecurrence[];
  partiel?: boolean;
  label?: string;
  /** Fiches pas encore chargées (« chargement ») ou illisibles (« erreur ») : aucune valeur n'est affichée. */
  indisponible?: 'chargement' | 'erreur' | null;
}) {
  return (
    <div className="taches-tuiles-zone">
      <ul className="taches-tuiles" aria-label={label} aria-busy={indisponible === 'chargement' || undefined}>
        {tuiles.map((t) => (
          <TuileChiffre
            key={t.cle}
            element="li"
            className="taches-tuile"
            ton={indisponible ? undefined : TON[t.ton]}
            data-tuile={t.cle}
            data-sens={indisponible ? undefined : t.ton}
            data-indisponible={indisponible ?? undefined}
            titre={t.titre}
            // Repère du chiffre lu par les tests de l'écran (« — » tant que les fiches ne sont pas lues).
            valeur={<span className="taches-tuile__valeur">{indisponible ? '—' : t.valeur}</span>}
            detail={indisponible ? '\u00a0' : t.detail}
          />
        ))}
      </ul>
      {partiel && !indisponible && (
        <p className="taches-tuiles__partiel">
          Calculé sur les fiches chargées : d’autres restent à charger (bouton « Charger les 50 … suivantes »).
        </p>
      )}
    </div>
  );
}
