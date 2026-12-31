/* Pied commun des fenêtres de création et d'édition (critique Verre, constats F47, F51 et F107, 11/12/2026) : à droite
   [Annuler] [Enregistrer], le bouton principal plein ; à gauche, les commandes propres à la fiche (archivage) ; un bouton
   désactivé dit pourquoi dans une info-bulle. La rangée porte la classe .fenetre-actions : elle reste le pied collant de
   la fenêtre (neon-fenetres.css, verre.css) et le pied repéré par le découpage des fiches longues (fiches-parties.ts). */
import { Button, Group, Text, Tooltip, VisuallyHidden, type ButtonProps } from '@mantine/core';
import { useId, type MouseEvent, type ReactNode } from 'react';

/** Bouton qui, désactivé, donne la raison : info-bulle au survol et au focus, et description lue par les lecteurs
    d'écran. Le bouton reste atteignable au clavier (aria-disabled plutôt que disabled) mais n'agit pas. Sans raison, c'est
    un bouton ordinaire. */
export function BoutonRaison({
  raison,
  onClick,
  children,
  type = 'button',
  ...props
}: ButtonProps & {
  /** Raison de la désactivation ; vide : le bouton est actif. */
  raison?: string | false | null;
  onClick?: () => void;
  type?: 'button' | 'submit';
  'aria-label'?: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  if (!raison)
    return (
      <Button type={type} {...props} onClick={onClick}>
        {children}
      </Button>
    );
  return (
    <>
      <Tooltip label={raison} withArrow events={{ hover: true, focus: true, touch: true }}>
        <Button
          type="button"
          {...props}
          data-disabled
          aria-disabled="true"
          aria-describedby={id}
          onClick={(e: MouseEvent) => e.preventDefault()}
        >
          {children}
        </Button>
      </Tooltip>
      <VisuallyHidden id={id}>{raison}</VisuallyHidden>
    </>
  );
}

/** Confirmation d'archivage dans le pied (F51) : la fiche, ses décisions, preuves et historiques restent conservés. */
export function ConfirmationArchivage({
  onConfirmer,
  onRenoncer,
}: {
  onConfirmer: () => void;
  onRenoncer: () => void;
}) {
  return (
    <Group gap="xs" role="alert" className="pied-fenetre__confirmation">
      <Text size="sm">Archiver la fiche ? Décisions, preuves et historiques sont conservés.</Text>
      <Button size="xs" variant="filled" onClick={onConfirmer}>
        Confirmer l’archivage
      </Button>
      <Button size="xs" variant="subtle" onClick={onRenoncer}>
        Ne pas archiver
      </Button>
    </Group>
  );
}

export function PiedFenetre({
  onAnnuler,
  annuler = 'Annuler',
  onEnregistrer,
  enregistrer = 'Enregistrer',
  enCours,
  raisonDesactive,
  gauche,
  avecEnregistrer = true,
  className,
}: {
  onAnnuler: () => void;
  /** Libellé du bouton de renoncement : « Fermer » pour une fiche en lecture seule. */
  annuler?: string;
  onEnregistrer?: () => void;
  enregistrer?: string;
  enCours?: boolean;
  /** Raison pour laquelle l'enregistrement n'est pas encore possible (info-bulle du bouton désactivé). */
  raisonDesactive?: string | false | null;
  /** Commandes propres à la fiche, à gauche (archivage et sa confirmation). */
  gauche?: ReactNode;
  /** Fiche en lecture seule : pas de bouton d'enregistrement. */
  avecEnregistrer?: boolean;
  className?: string;
}) {
  return (
    <Group justify="space-between" className={['fenetre-actions', 'pied-fenetre', className].filter(Boolean).join(' ')}>
      <Group gap="xs" className="pied-fenetre__fiche">
        {gauche}
      </Group>
      <Group gap="xs" className="pied-fenetre__commandes">
        <Button variant="default" onClick={onAnnuler}>
          {annuler}
        </Button>
        {avecEnregistrer && (
          <BoutonRaison variant="filled" loading={enCours} raison={raisonDesactive} onClick={onEnregistrer}>
            {enregistrer}
          </BoutonRaison>
        )}
      </Group>
    </Group>
  );
}
