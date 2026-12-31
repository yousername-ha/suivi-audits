/* Évolution d'une métrique (ADR 0123) : tous ses relevés sur une courbe. Fenêtre de consultation : un clic n'importe où la
   ferme (demande du RSSI du 31/12/2026). */
import { Modal, Text } from '@mantine/core';
import {
  cibleALaDate,
  formatNombreUnite,
  type CibleSuivie,
  type EvolutionMetrique,
  type Metrique,
} from '@suivi/shared';
import { useQuery } from '@tanstack/react-query';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { Courbe } from '../components/Courbe';
import { dateLongue, detailsPoint, tracer } from '../components/trace-courbe';
import { useCan } from '../session';
import { METRIQUES_KEY } from './metriques';

export const cibleMetrique = (cible: CibleSuivie | null) => (date: string) =>
  cible ? cibleALaDate({ ...cible }, date) : null;

export function FenetreEvolution({
  smsi,
  metrique: m,
  connus = [],
  onClose,
}: {
  smsi: string;
  metrique: Metrique & { cible: CibleSuivie | null };
  /** Relevés déjà lus, montrés à qui valide la tâche sans pouvoir consulter le Pilotage. */
  connus?: EvolutionMetrique['points'];
  onClose: () => void;
}) {
  const complet = useCan()('pilotage', 'lire');
  const q = useQuery({
    queryKey: [...METRIQUES_KEY(smsi), m.id, 'releves'],
    queryFn: () => get<EvolutionMetrique>(`/api/grc/${smsi}/pilotage/metriques/${m.id}/releves`),
    enabled: complet,
  });
  const points = ((complet ? q.data?.points : connus) ?? []).map((p) => ({ date: p.date, v: p.valeur }));
  const dernier = points.at(-1);
  const cadre = { largeur: 1, hauteur: 1, marge: { gauche: 0, droite: 0, haut: 0, bas: 0 }, ecartDates: 0 };
  const lus = tracer(points, m.unite, cibleMetrique(m.cible), cadre).points;
  return (
    <Modal
      opened
      onClose={onClose}
      centered
      title={m.nom}
      classNames={{ content: 'metrique-evolution' }}
      closeButtonProps={{ 'aria-label': 'Fermer l’évolution' }}
    >
      {/* Au clavier : Échap ou la croix. */}
      <div className="metrique-evolution__corps" onClick={onClose}>
        <ErrorAlert error={q.error} />
        {dernier && (
          <p className="metrique-evolution__tete">
            <strong data-hors={lus.at(-1)!.hors || undefined}>{formatNombreUnite(dernier.v, m.unite)}</strong>
            <span>
              {[`Relevé du ${dateLongue(dernier.date)}`, ...detailsPoint(lus, lus.length - 1, m.unite)].join(' · ')}
            </span>
          </p>
        )}
        <Courbe nom={m.nom} points={points} unite={m.unite} cibleDe={cibleMetrique(m.cible)} hauteur={260} />
        {(complet ? q.data : true) && !dernier && (
          <Text size="sm">
            La courbe apparaîtra après la première validation d’une tâche qui relève cette métrique.
          </Text>
        )}
        <Text size="sm" c="dimmed">
          Cliquez n’importe où pour fermer.
        </Text>
      </div>
    </Modal>
  );
}
