/* Commandes de ligne d'un risque : la ligne entière ouvre la fiche ; les décisions métier restent des boutons nommés
   (« Évaluer », « Décider ») ; les autres commandes (ouvrir, plan d'action, liens et preuves) sont regroupées dans un
   menu « Autres actions » au libellé visible, au lieu de trois pictogrammes sans texte (critique Verre, constats F57 et
   F58, 11/12/2026). Les noms accessibles restent complets. Aucun droit ni appel serveur ici : le registre conserve ses
   gardes et callbacks. */
import { Button, Group, Menu, Tooltip } from '@mantine/core';
import { Link } from 'react-router';

export function CommandesRisque({
  nom,
  trajectoire,
  onOpen,
  onPlan,
  onRelation,
  onEvaluation,
  onAcceptation,
}: {
  nom: string;
  /** Adresse de la page « Trajectoire du risque » (ADR 0130). */
  trajectoire: string;
  onOpen: () => void;
  onPlan: () => void;
  onRelation: () => void;
  onEvaluation: () => void;
  onAcceptation?: () => void;
}) {
  const autres = [
    { libelle: 'Ouvrir la fiche', nomAccessible: `Ouvrir la fiche de ${nom}`, action: onOpen },
    { libelle: 'Plan d’action', nomAccessible: `Plan d’action de ${nom}`, action: onPlan },
    { libelle: 'Liens et preuves', nomAccessible: `Liens et preuves de ${nom}`, action: onRelation },
  ];
  return (
    <Group gap="2xs" wrap="wrap" className="risques-commandes">
      <Button
        component={Link}
        to={trajectoire}
        size="xs"
        variant="light"
        className="risque-action-explicite"
        aria-label={`Trajectoire de ${nom}`}
      >
        Trajectoire
      </Button>
      <Tooltip
        label={`Apprécier / réévaluer ${nom}`}
        withArrow
        openDelay={250}
        events={{ hover: true, focus: true, touch: false }}
      >
        <Button
          size="xs"
          variant="light"
          className="risque-action-explicite"
          aria-label={`Apprécier / réévaluer ${nom}`}
          onClick={onEvaluation}
        >
          Évaluer
        </Button>
      </Tooltip>
      {onAcceptation && (
        <Tooltip
          label={`Décider de l’acceptation de ${nom}`}
          withArrow
          openDelay={250}
          events={{ hover: true, focus: true, touch: false }}
        >
          <Button
            size="xs"
            variant="light"
            className="risque-action-explicite"
            aria-label={`Décider de l’acceptation de ${nom}`}
            onClick={onAcceptation}
          >
            Décider
          </Button>
        </Tooltip>
      )}
      <Menu position="bottom-end">
        <Menu.Target>
          <Button
            size="xs"
            variant="subtle"
            className="risque-action-explicite"
            aria-label={`Autres actions pour ${nom}`}
          >
            Autres actions
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          {autres.map(({ libelle, nomAccessible, action }) => (
            <Menu.Item key={libelle} aria-label={nomAccessible} onClick={action}>
              {libelle}
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>
    </Group>
  );
}
