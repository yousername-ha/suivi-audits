/* Tuiles d'en-tête des tâches récurrentes et du plan d'actions, style « Verre » (dessins TachesTimeline et PlanTimeline
   validés par le RSSI le 27/11/2026) : séries actives, résultat attendu, en retard, tenue des échéances ; actions
   ouvertes, en retard, à échéance ce mois, terminées dans l'année. Sans état React ; chaque tuile chiffrée commune se lit
   en une phrase (libellé, chiffre, précision ; décision du RSSI du 08/12/2026). Calculs dans taches-recurrentes.ts, sur
   les fiches chargées. Tant que les fiches ne sont pas chargées, ou si leur lecture a échoué (`indisponible`), chaque
   tuile garde son titre et montre « — » sans précision ni teinte : jamais un zéro qui ne vient pas des fiches (finition
   du 06/12/2026).
   Page Tâches récurrentes (refonte visuelle du 15/12/2026, `progression`) : la tuile qui porte une part réalisée
   (« Tenue des échéances ») reçoit une barre de progression fine, décorative (le pourcentage et la précision sont
   écrits) ; longueur par attribut SVG (CSP stricte). */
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
  progression = false,
}: {
  tuiles: TuileRecurrence[];
  partiel?: boolean;
  label?: string;
  /** Fiches pas encore chargées (« chargement ») ou illisibles (« erreur ») : aucune valeur n'est affichée. */
  indisponible?: 'chargement' | 'erreur' | null;
  /** Barre de progression fine sous la tuile qui porte une part réalisée (page Tâches récurrentes). */
  progression?: boolean;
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
            illustration={
              progression && !indisponible && t.part !== undefined ? <BarreProgression part={t.part} /> : undefined
            }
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

/** Barre de progression fine (viewBox de 100 sur 4, trait à épaisseur fixe par la feuille de la page) : fond et part
    réalisée. Décorative. */
export function BarreProgression({ part }: { part: number }) {
  const p = Math.max(0, Math.min(1, part));
  return (
    <svg
      className="taches-tuile__progression"
      viewBox="0 0 100 4"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <line className="taches-tuile__progression-fond" x1="1" y1="2" x2="99" y2="2" />
      {p > 0 && <line className="taches-tuile__progression-part" x1="1" y1="2" x2={1 + p * 98} y2="2" />}
    </svg>
  );
}
