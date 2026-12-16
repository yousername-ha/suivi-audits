/* Registre en fenêtre (demande du RSSI du 16/12/2026) : la liste des fiches ne s'affiche plus sous le planning, où elle
   prenait de la place ; un bouton de la barre d'outils l'ouvre dans une fenêtre large. Le registre n'est monté, et sa
   requête lancée, qu'à l'ouverture. La fenêtre se ferme quand une fiche ou une commande en ouvre une autre : une seule
   fenêtre à la fois. Sous la CSP stricte : composants Mantine, lockScroll={false}, aucun style en ligne. */
import { Button, Modal, Stack } from '@mantine/core';
import { type BusinessPolicy, type GrcObject } from '@suivi/shared';
import { useState } from 'react';
import { Registry } from '../pages/Grc';
import { RegistreDesSeries } from './RegistreSeries';

export function RegistreEnFenetre({
  series,
  smsi,
  policy,
  onOpen,
  onEvaluation,
  onRelation,
}: {
  /** Vrai : registre des tâches récurrentes (séries) ; faux : registre des actions. */
  series: boolean;
  smsi: string;
  policy: BusinessPolicy | undefined;
  onOpen: (o: GrcObject) => void;
  onEvaluation: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const titre = series ? 'Registre des tâches' : 'Registre des actions';
  const puisFermer =
    <T,>(suite: (v: T) => void) =>
    (v: T) => {
      setOuvert(false);
      suite(v);
    };
  const commun = {
    smsi,
    onOpen: puisFermer(onOpen),
    onEvaluation: puisFermer(onEvaluation),
    onRelation: puisFermer(onRelation),
  };
  return (
    <>
      <Button variant="default" className="bouton-registre" onClick={() => setOuvert(true)}>
        {titre}
      </Button>
      <Modal
        opened={ouvert}
        onClose={() => setOuvert(false)}
        title={titre}
        size="72rem"
        lockScroll={false}
        closeButtonProps={{ 'aria-label': 'Fermer le registre' }}
      >
        {/* « page-recurrences » : le registre garde la présentation en tableau de la refonte du 15/12/2026. */}
        <Stack className="page-recurrences registre-fenetre">
          {series ? (
            <RegistreDesSeries {...commun} policy={policy} />
          ) : (
            <Registry {...commun} fixedKind="action" actionsCompactes />
          )}
        </Stack>
      </Modal>
    </>
  );
}
