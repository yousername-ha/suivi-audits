/* Composants communs de la charte : page, en-tête de page, tableau, section de formulaire, puce d'état,
   confirmation, message d'erreur. Tous les écrans les utilisent. */
import { Alert, Badge, Button, Card, Group, Modal, Stack, Text, TextInput, Title } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { ListeDefilante } from './liste-defilante.tsx';

/** Page : pleine largeur (par défaut) ou largeur de formulaire. `className` ajoute une classe à la page elle-même (la
    cartographie y porte sa boîte plein écran, l'en-tête restant enfant direct de la page). */
export function Page({
  children,
  variant = 'pleine',
  className,
}: {
  children: ReactNode;
  variant?: 'pleine' | 'formulaire';
  className?: string;
}) {
  const classes = ['page', variant === 'formulaire' ? 'page--formulaire' : '', className ?? ''].filter(Boolean);
  return <div className={classes.join(' ')}>{children}</div>;
}

/** En-tête de page : titre, description, actions et éléments annexes (présence…). */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header__titre">
        <Title order={1}>{title}</Title>
        {description && (
          <Text c="dimmed" size="sm" className="lecture">
            {description}
          </Text>
        )}
      </div>
      {actions && <Group gap="xs">{actions}</Group>}
    </header>
  );
}

/** Explication d'une page, repliée par défaut pour laisser les données en haut de l'écran (en-tête compact, 7.3.0).
    Aide (défaut) : le style « Verre » la réduit à une icône « ? » nommée par le libellé, dont le texte s'ouvre en bulle au
    clic (data-aide, verre.css, 02/12/2026) ; `section` : contenu replié de la fiche (liens, historique), laissé en ligne. */
export function APropos({
  children,
  label = 'À propos de cette page',
  section = false,
}: {
  children: ReactNode;
  label?: ReactNode;
  section?: boolean;
}) {
  return (
    <details className="a-propos" data-aide={section ? undefined : ''}>
      <summary>{label}</summary>
      <div className="a-propos__texte">{children}</div>
    </details>
  );
}

/** Tableau dans une carte, défilant horizontalement si nécessaire. */
export function DataTable({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <Card className="data-table" p={0}>
      <ListeDefilante className="table-wrap" label={label}>
        {children}
      </ListeDefilante>
    </Card>
  );
}

export type Etat = 'succes' | 'attention' | 'erreur' | 'info' | 'neutre';
const ETAT_COULEUR: Record<Etat, string> = {
  succes: 'suivi',
  attention: 'orange',
  erreur: 'red',
  info: 'violet',
  neutre: 'gray',
};
/** Puce d'état : couleur selon le sens (succès, attention, erreur, information, neutre). `data-etat` porte le sens : le
    style « Verre » y lit la teinte, le violet étant réservé à l'interaction (succès en vert, information en bleu ;
    critique Verre, constat F41, 11/12/2026, verre-systeme.css) ; sans effet dans les autres styles. */
export function StatusChip({ etat, children }: { etat: Etat; children: ReactNode }) {
  return (
    <Badge color={ETAT_COULEUR[etat]} variant="light" data-etat={etat}>
      {children}
    </Badge>
  );
}

/** Compteur accolé à un libellé (onglet, filtre, bouton) : pastille numérique, une seule forme dans toute l'application
    (critique Verre, constat F39, 11/12/2026). Le libellé reste écrit à côté ; le nombre est lu avec lui. */
export function Compteur({ n }: { n: number }) {
  return <span className="compteur">{n}</span>;
}

/** Section de formulaire avec son propre bouton Enregistrer et l'indication des modifications non enregistrées. */
export function FormSection({
  title,
  titreVisible = true,
  description,
  children,
  dirty,
  saving,
  canSave = true,
  onSave,
  onReset,
  error,
  readOnlyReason,
}: {
  title: ReactNode;
  /** Faux : le titre n'est pas affiché, par exemple dans une fenêtre qui porte déjà le même titre. La section garde son
      nom accessible (`title`), sa description et son bouton Enregistrer. */
  titreVisible?: boolean;
  description?: ReactNode;
  children: ReactNode;
  dirty: boolean;
  saving?: boolean;
  canSave?: boolean;
  onSave: () => unknown;
  onReset?: () => unknown;
  error?: string | null;
  readOnlyReason?: string;
}) {
  return (
    <Card component="section" aria-label={typeof title === 'string' ? title : undefined}>
      <Stack>
        {(titreVisible || description) && (
          <div>
            {titreVisible && (
              <Title order={2} size="h3">
                {title}
              </Title>
            )}
            {description && (
              <Text c="dimmed" size="sm" className="lecture">
                {description}
              </Text>
            )}
          </div>
        )}
        {error && (
          <Alert color="red" role="alert">
            {error}
          </Alert>
        )}
        {children}
        <div className="form-section__pied">
          {!canSave && readOnlyReason && (
            <Text size="sm" c="dimmed">
              {readOnlyReason}
            </Text>
          )}
          {dirty && (
            <Badge color="orange" variant="light" role="status">
              Modifications non enregistrées
            </Badge>
          )}
          {onReset && dirty && (
            <Button variant="default" onClick={() => void onReset()}>
              Annuler les modifications
            </Button>
          )}
          <Button onClick={() => void onSave()} loading={saving} disabled={!canSave || !dirty}>
            Enregistrer
          </Button>
        </div>
      </Stack>
    </Card>
  );
}

/** Boîte de dialogue de confirmation. `phrase` : action irréversible, le bouton de confirmation ne s'active qu'une fois la
    phrase recopiée exactement. */
export function ConfirmDialog({
  opened,
  title = 'Confirmation',
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  color = 'red',
  phrase,
  onConfirm,
  onClose,
}: {
  opened: boolean;
  title?: string;
  message: ReactNode;
  confirmLabel?: string;
  /** Libellé du bouton qui renonce (« Rester » quand la confirmation porte sur une sortie). */
  cancelLabel?: string;
  color?: string;
  /** Phrase à recopier avant de confirmer. */
  phrase?: string;
  onConfirm: () => unknown;
  onClose: () => void;
}) {
  const [saisie, setSaisie] = useState('');
  const fermer = () => {
    setSaisie('');
    onClose();
  };
  return (
    <Modal
      opened={opened}
      onClose={fermer}
      title={title}
      centered
      // En-tête en simple bloc : un <header> dans la fenêtre doublerait le repère « banner » de la page (axe,
      // landmark-no-duplicate-banner ; critique de la fiche fournisseur, lot 2). Le corps, court, ne défile pas.
      attributes={{ header: { component: 'div' } }}
    >
      <Stack>
        <Text>{message}</Text>
        {phrase !== undefined && (
          <TextInput
            label={`Recopiez exactement : ${phrase}`}
            value={saisie}
            autoComplete="off"
            data-autofocus
            onChange={(e) => setSaisie(e.currentTarget.value)}
          />
        )}
        {/* confirmation-actions : pied plat en style « Verre » (verre.css), sans effet ailleurs. */}
        <Group justify="flex-end" className="confirmation-actions">
          <Button variant="default" onClick={fermer}>
            {cancelLabel}
          </Button>
          <Button
            color={color}
            disabled={phrase !== undefined && saisie !== phrase}
            onClick={async () => {
              fermer();
              await onConfirm();
            }}
          >
            {confirmLabel}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

/** Bouton qui demande confirmation avant une action risquée. */
export function ConfirmButton({
  children,
  message,
  onConfirm,
  color = 'red',
  ...rest
}: {
  children: ReactNode;
  message: string;
  onConfirm: () => unknown;
  color?: string;
  size?: string;
  variant?: string;
  disabled?: boolean;
  'aria-label'?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button color={color} onClick={() => setOpen(true)} {...rest}>
        {children}
      </Button>
      <ConfirmDialog
        opened={open}
        message={message}
        color={color}
        onConfirm={onConfirm}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

/** Message d'erreur (null : rien). data-alerte-erreur : cible du focus après une action refusée (focus-erreur.ts). */
export function ErrorAlert({ error, title = 'Erreur' }: { error: unknown; title?: string }) {
  if (!error) return null;
  return (
    <Alert color="red" title={title} role="alert" data-alerte-erreur="">
      {error instanceof Error ? error.message : String(error)}
    </Alert>
  );
}
