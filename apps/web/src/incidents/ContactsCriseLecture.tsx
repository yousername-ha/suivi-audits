/* Contacts de crise en lecture d'abord (critique du 06/12/2026, constat F11). Par défaut, une ligne par contact : nom et
   marque « clé », rôle et organisation, téléphones en liens « tel: », courriel en lien « mailto: », disponibilité. « Modifier »
   ouvre la saisie complète dans une fenêtre (Enregistrer, Annuler, Échap) ; « Ajouter un contact » ouvre la même fenêtre
   vide et n'écrit rien avant « Enregistrer » ; « Supprimer le contact » est dans la fenêtre. En tête, l'alerte des contacts
   clés sans téléphone (comptes de la plateforme compris), en couleur d'alerte seulement s'il y en a. */
import { Alert, Button, Checkbox, Group, Modal, Stack, Table, Textarea, TextInput } from '@mantine/core';
import type { ContactCrise, ContactCriseCompte } from '@suivi/shared';
import { ConfirmButton, DataTable, StatusChip } from '@suivi/ui';
import { useState } from 'react';
import { ErrorAlert } from '../components/common';

/** Champs saisis d'un contact (ContactModification). */
export interface ChampsContact {
  name: string;
  org: string;
  role: string;
  phone: string;
  phone2: string;
  email: string;
  avail: string;
  notes: string;
  key: boolean;
}
export const CONTACT_VIDE: ChampsContact = {
  name: '',
  org: '',
  role: '',
  phone: '',
  phone2: '',
  email: '',
  avail: '',
  notes: '',
  key: false,
};
const CLES: (keyof ChampsContact)[] = ['name', 'org', 'role', 'phone', 'phone2', 'email', 'avail', 'notes', 'key'];
export const champsContact = (c: ChampsContact): ChampsContact =>
  Object.fromEntries(CLES.map((k) => [k, c[k]])) as unknown as ChampsContact;

/** Champs modifiés entre deux saisies (textes coupés de leurs espaces de bord), à envoyer par PATCH ; vide si rien ne change. */
export function modificationsContact(avant: ChampsContact, apres: ChampsContact): Partial<ChampsContact> {
  const m: Record<string, string | boolean> = {};
  for (const k of CLES) {
    const v = typeof apres[k] === 'string' ? (apres[k] as string).trim() : apres[k];
    if (v !== avant[k]) m[k] = v;
  }
  return m as Partial<ChampsContact>;
}
/** Un contact se désigne par son nom, à défaut par son organisation (fournisseurs ajoutés depuis le registre). */
export const contactValide = (c: Pick<ChampsContact, 'name' | 'org'>) => !!(c.name.trim() || c.org.trim());
export const nomContact = (c: Pick<ChampsContact, 'name' | 'org'>) =>
  c.name.trim() || c.org.trim() || 'Contact sans nom';

/** Noms des contacts clés sans aucun téléphone : contacts saisis puis comptes de la plateforme désignés contacts de crise. */
export function contactsClesSansTelephone(
  contacts: readonly Pick<ContactCrise, 'name' | 'org' | 'key' | 'phone' | 'phone2'>[],
  comptes: readonly Pick<ContactCriseCompte, 'nom' | 'key' | 'phone' | 'phone2'>[],
): string[] {
  const sans = (x: { phone: string; phone2: string }) => !x.phone.trim() && !x.phone2.trim();
  return [
    ...contacts.filter((c) => c.key && sans(c)).map(nomContact),
    ...comptes.filter((c) => c.key && sans(c)).map((c) => `${c.nom} (compte de la plateforme)`),
  ];
}

/** Adresse qui passe à la ligne après « @ » plutôt qu'au milieu d'un mot. */
const courrielCoupable = (v: string) => {
  const k = v.indexOf('@');
  return k < 0 ? (
    v
  ) : (
    <>
      {v.slice(0, k + 1)}
      <wbr />
      {v.slice(k + 1)}
    </>
  );
};

/** Lien d'appel : numéro sans espaces. */
export const lienTelephone = (n: string) => `tel:${n.replace(/[\s.]/g, '')}`;

export function AlerteContactsCles({ noms }: { noms: readonly string[] }) {
  const n = noms.length;
  const titre = `${n} contact${n > 1 ? 's' : ''} clé${n > 1 ? 's' : ''} sans téléphone`;
  return (
    <Alert
      className="alerte-contacts-cles"
      color={n > 0 ? 'orange' : 'gray'}
      variant="light"
      title={titre}
      role={n > 0 ? 'alert' : 'status'}
    >
      {n > 0
        ? `${noms.join(', ')}. Ajoutez au moins un numéro : un contact clé doit pouvoir être appelé pendant une crise.`
        : 'Chaque contact clé a au moins un téléphone.'}
    </Alert>
  );
}

/** Tableau en lecture des contacts saisis ; « Modifier » seulement avec le droit de modification. */
export function TableauContactsCrise({
  contacts,
  modifiable,
  onModifier,
}: {
  contacts: readonly ContactCrise[];
  modifiable: boolean;
  onModifier: (c: ContactCrise) => void;
}) {
  return (
    <DataTable label="Contacts de crise">
      <Table className="contacts-crise-lecture">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Nom</Table.Th>
            <Table.Th>Rôle et organisation</Table.Th>
            <Table.Th>Téléphone</Table.Th>
            <Table.Th>Courriel</Table.Th>
            <Table.Th>Disponibilité</Table.Th>
            {modifiable && <Table.Th>Actions</Table.Th>}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {contacts.map((x) => (
            <Table.Tr key={`${x.createdAt}-${x.rang}`}>
              <Table.Td>
                <Group gap="xs" wrap="nowrap">
                  <span className="texte-contact-nom">{nomContact(x)}</span>
                  {x.key && <StatusChip etat="info">Clé</StatusChip>}
                </Group>
              </Table.Td>
              <Table.Td>
                {x.role}
                {x.org && x.name.trim() && <span className="texte-contact-secondaire">{x.org}</span>}
              </Table.Td>
              <Table.Td className="contacts-crise-telephones">
                {[x.phone, x.phone2].filter(Boolean).map((n) => (
                  <div key={n}>
                    <a href={lienTelephone(n)}>{n}</a>
                  </div>
                ))}
                {!x.phone && !x.phone2 && '–'}
              </Table.Td>
              <Table.Td className="contacts-crise-courriel">
                {x.email ? <a href={`mailto:${x.email}`}>{courrielCoupable(x.email)}</a> : '–'}
              </Table.Td>
              <Table.Td>{x.avail || '–'}</Table.Td>
              {modifiable && (
                <Table.Td>
                  <Button
                    size="compact-sm"
                    variant="default"
                    aria-label={`Modifier le contact ${nomContact(x)}`}
                    onClick={() => onModifier(x)}
                  >
                    Modifier
                  </Button>
                </Table.Td>
              )}
            </Table.Tr>
          ))}
          {!contacts.length && (
            <Table.Tr>
              <Table.Td colSpan={modifiable ? 6 : 5}>Aucun contact.</Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
    </DataTable>
  );
}

/** Saisie d'un contact (présentation) : tous les champs de l'ancienne ligne, Enregistrer et Annuler, Supprimer s'il existe. */
export function FormulaireContactCrise({
  valeurs,
  nouveau,
  envoi,
  erreur,
  supprimable,
  onChange,
  onEnregistrer,
  onAnnuler,
  onSupprimer,
}: {
  valeurs: ChampsContact;
  nouveau: boolean;
  envoi: boolean;
  erreur?: unknown;
  supprimable: boolean;
  onChange: (v: ChampsContact) => void;
  onEnregistrer: () => void;
  onAnnuler: () => void;
  onSupprimer: () => unknown;
}) {
  const champ = (k: Exclude<keyof ChampsContact, 'key' | 'notes'>, label: string, extra: object = {}) => (
    <TextInput
      label={label}
      value={valeurs[k]}
      onChange={(e) => onChange({ ...valeurs, [k]: e.currentTarget.value })}
      {...extra}
    />
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (contactValide(valeurs) && !envoi) onEnregistrer();
      }}
    >
      <Stack>
        <ErrorAlert error={erreur} />
        {champ('name', 'Nom', { 'data-autofocus': true, description: 'Nom ou organisation obligatoire.' })}
        {champ('org', 'Organisation')}
        {champ('role', 'Rôle')}
        {champ('phone', 'Téléphone', { type: 'tel' })}
        {champ('phone2', 'Téléphone 2', { type: 'tel' })}
        {champ('email', 'Courriel', { type: 'email' })}
        {champ('avail', 'Disponibilité')}
        <Textarea
          label="Notes"
          autosize
          minRows={2}
          value={valeurs.notes}
          onChange={(e) => onChange({ ...valeurs, notes: e.currentTarget.value })}
        />
        <Checkbox
          label="Contact clé (en premier dans la cellule de crise)"
          checked={valeurs.key}
          onChange={(e) => onChange({ ...valeurs, key: e.currentTarget.checked })}
        />
        <Group justify="space-between">
          <div>
            {!nouveau && supprimable && (
              <ConfirmButton
                variant="subtle"
                message={`Supprimer le contact ${nomContact(valeurs)} ? Il disparaît de la liste et de la cellule de crise.`}
                onConfirm={onSupprimer}
              >
                Supprimer le contact
              </ConfirmButton>
            )}
          </div>
          <Group>
            <Button variant="default" onClick={onAnnuler}>
              Annuler
            </Button>
            <Button type="submit" loading={envoi} disabled={!contactValide(valeurs)}>
              Enregistrer
            </Button>
          </Group>
        </Group>
      </Stack>
    </form>
  );
}

type Agir = <R = unknown>(m: string, c: string, b?: unknown) => Promise<R | undefined>;

/** Enregistre la saisie : PATCH des champs modifiés d'un contact existant ; création puis PATCH pour un nouveau contact. Rien
    n'est envoyé si la saisie est incomplète ou inchangée. Vrai si l'enregistrement a réussi. */
export async function enregistrerContact(
  agir: Agir,
  rang: number | null,
  avant: ChampsContact,
  apres: ChampsContact,
  corpsCreation: object,
): Promise<boolean> {
  if (!contactValide(apres)) return false;
  const m = modificationsContact(avant, apres);
  if (rang === null) {
    const cree = await agir<{ id: string }>('POST', '/api/crise/contacts', corpsCreation);
    if (!cree) return false;
    return (await agir('PATCH', `/api/crise/contacts/${cree.id}`, m)) !== undefined;
  }
  if (!Object.keys(m).length) return true;
  return (await agir('PATCH', `/api/crise/contacts/${rang}`, m)) !== undefined;
}

/** Fenêtre de saisie d'un contact : `cible` null fermée, `'nouveau'` pour un ajout, sinon le contact à modifier. */
export function FenetreContactCrise({
  cible,
  agir,
  erreur,
  supprimable,
  corpsCreation,
  onFermer,
}: {
  cible: ContactCrise | 'nouveau' | null;
  agir: Agir;
  erreur?: unknown;
  supprimable: boolean;
  corpsCreation: object;
  onFermer: () => void;
}) {
  return (
    <Modal
      opened={cible !== null}
      onClose={onFermer}
      title={cible === 'nouveau' ? 'Ajouter un contact' : 'Modifier le contact'}
      lockScroll={false}
      closeButtonProps={{ 'aria-label': 'Fermer sans enregistrer' }}
    >
      {cible !== null && (
        <SaisieContact
          key={cible === 'nouveau' ? 'nouveau' : `${cible.createdAt}-${cible.rang}`}
          cible={cible}
          agir={agir}
          erreur={erreur}
          supprimable={supprimable}
          corpsCreation={corpsCreation}
          onFermer={onFermer}
        />
      )}
    </Modal>
  );
}

function SaisieContact({
  cible,
  agir,
  erreur,
  supprimable,
  corpsCreation,
  onFermer,
}: {
  cible: ContactCrise | 'nouveau';
  agir: Agir;
  erreur?: unknown;
  supprimable: boolean;
  corpsCreation: object;
  onFermer: () => void;
}) {
  const avant = cible === 'nouveau' ? CONTACT_VIDE : champsContact(cible);
  const [valeurs, setValeurs] = useState(avant);
  const [envoi, setEnvoi] = useState(false);
  const [tente, setTente] = useState(false);
  return (
    <FormulaireContactCrise
      valeurs={valeurs}
      nouveau={cible === 'nouveau'}
      envoi={envoi}
      erreur={tente ? erreur : null}
      supprimable={supprimable}
      onChange={setValeurs}
      onAnnuler={onFermer}
      onSupprimer={async () => {
        if (cible === 'nouveau') return;
        setTente(true);
        if ((await agir('DELETE', `/api/crise/contacts/${cible.rang}`)) !== undefined) onFermer();
      }}
      onEnregistrer={async () => {
        setEnvoi(true);
        setTente(true);
        try {
          if (await enregistrerContact(agir, cible === 'nouveau' ? null : cible.rang, avant, valeurs, corpsCreation))
            onFermer();
        } finally {
          setEnvoi(false);
        }
      }}
    />
  );
}
