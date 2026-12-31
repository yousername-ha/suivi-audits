/* Contacts du fournisseur, onglet « Contacts » de la fiche en style « Verre » (ADR 0120 ; demande du RSSI du 12/12/2026).
   Liste des contacts (type en puce, prénom et nom, rôle, e-mail en lien mailto:, téléphone en lien tel:) ; bouton rond « + »
   qui ouvre un petit formulaire (type, nom, prénom, rôle, e-mail, téléphone) ; modification (If-Match sur la version du
   contact) avec le droit de modifier, retrait confirmé avec le droit de supprimer (ADR 0068). Le champ texte « Contact » de
   la fiche reste à sa place, inchangé. Aucun style en ligne (ADR 0006) : classes de verre.css.
   Chaque contact s'enregistre immédiatement, ce que l'onglet dit et qu'une notification confirme ; un formulaire en cours
   compte comme une modification non enregistrée de la fiche (critique de la fiche, lot 1, edition-fiche.ts).
   Lot 2 : formulaire dans l'ordre type, nom, prénom, fonction, e-mail, téléphone ; icônes du jeu de la fiche. */
import { ActionIcon, Anchor, Button, Group, Select, TextInput, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { ConfirmDialog, ErrorAlert } from '@suivi/ui';
import {
  CONTACT_BORNES,
  CONTACT_TYPES,
  CONTACT_TYPES_LIBELLES,
  lienTelephone,
  nomContact,
  type ContactFournisseur,
  type ContactFournisseurBody,
  type TypeContact,
} from '@suivi/shared';
import { api, get } from '../api';
import { useCan } from '../session';
import { useSignalerModification } from './edition-fiche';
import { IconeCorbeille, IconeCrayon, IconePlus } from './icones-fiche';

export const cleContacts = (fournisseurId: string) => ['suppliers', fournisseurId, 'contacts'] as const;
const urlContacts = (fournisseurId: string, contactId?: string) =>
  `/api/suppliers/${encodeURIComponent(fournisseurId)}/contacts${contactId ? `/${encodeURIComponent(contactId)}` : ''}`;

const OPTIONS_TYPES = CONTACT_TYPES.map((t) => ({ value: t, label: CONTACT_TYPES_LIBELLES[t] }));
type Saisie = Required<ContactFournisseurBody>;
const VIDE: Saisie = { type: 'technique', nom: '', prenom: '', role: '', email: '', telephone: '' };

/** Petit formulaire d'un contact (ajout ou modification). */
function FormulaireContact({
  initial,
  titre,
  onEnregistrer,
  onAnnuler,
}: {
  initial: Saisie;
  titre: string;
  onEnregistrer: (s: Saisie) => Promise<void>;
  onAnnuler: () => void;
}) {
  const [s, setS] = useState<Saisie>(initial);
  const [envoi, setEnvoi] = useState(false);
  const maj = (p: Partial<Saisie>) => setS((x) => ({ ...x, ...p }));
  const vide = !s.nom.trim() && !s.email.trim();
  // Saisie en cours, enregistrée par son propre bouton : elle ne compte que pour la confirmation de sortie de la fiche.
  useSignalerModification(
    'contact',
    (Object.keys(initial) as (keyof Saisie)[]).some((k) => s[k] !== initial[k]),
    { repere: 'Contact en cours de saisie' },
  );
  const soumettre = async (e: FormEvent) => {
    e.preventDefault();
    if (vide || envoi) return;
    setEnvoi(true);
    try {
      await onEnregistrer(s);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <form className="fsv-contact-form" aria-label={titre} onSubmit={(e) => void soumettre(e)}>
      <strong>{titre}</strong>
      <div className="fsv-contact-form__champs">
        <Select
          label="Type"
          allowDeselect={false}
          data={OPTIONS_TYPES}
          value={s.type}
          onChange={(v) => v && maj({ type: v as TypeContact })}
        />
        <TextInput
          label="Nom"
          maxLength={CONTACT_BORNES.nom}
          value={s.nom}
          onChange={(e) => maj({ nom: e.currentTarget.value })}
        />
        <TextInput
          label="Prénom"
          maxLength={CONTACT_BORNES.prenom}
          value={s.prenom}
          onChange={(e) => maj({ prenom: e.currentTarget.value })}
        />
        {/* Ordre de lecture (lot 2, constat F22) : type, identité, fonction, puis coordonnées. */}
        <TextInput
          label="Fonction"
          maxLength={CONTACT_BORNES.role}
          value={s.role}
          onChange={(e) => maj({ role: e.currentTarget.value })}
        />
        <TextInput
          label="E-mail"
          type="email"
          maxLength={CONTACT_BORNES.email}
          value={s.email}
          onChange={(e) => maj({ email: e.currentTarget.value })}
        />
        <TextInput
          label="Téléphone"
          type="tel"
          maxLength={CONTACT_BORNES.telephone}
          value={s.telephone}
          onChange={(e) => maj({ telephone: e.currentTarget.value })}
        />
      </div>
      <Group justify="space-between" className="fsv-contact-form__pied">
        <span className="fsv-texte fsv-texte--discret">Au moins un nom ou une adresse e-mail.</span>
        <Group gap="xs">
          <Button variant="default" onClick={onAnnuler}>
            Annuler
          </Button>
          <Button type="submit" loading={envoi} disabled={vide}>
            Enregistrer le contact
          </Button>
        </Group>
      </Group>
    </form>
  );
}

export function ContactsFournisseur({ fournisseurId, nom }: { fournisseurId: string; nom: string }) {
  const can = useCan();
  const qc = useQueryClient();
  const peutModifier = can('fournisseurs', 'modifier');
  const peutSupprimer = can('fournisseurs', 'supprimer');
  const q = useQuery({
    queryKey: cleContacts(fournisseurId),
    queryFn: () => get<ContactFournisseur[]>(urlContacts(fournisseurId)),
  });
  const [recherche, setRecherche] = useState('');
  const [edition, setEdition] = useState<ContactFournisseur | 'nouveau' | null>(null);
  const [aRetirer, setARetirer] = useState<ContactFournisseur | null>(null);
  const [erreur, setErreur] = useState<unknown>(null);
  const recharger = () => qc.invalidateQueries({ queryKey: cleContacts(fournisseurId) });
  const enregistrer = async (s: Saisie) => {
    setErreur(null);
    try {
      if (edition === 'nouveau') await api('POST', urlContacts(fournisseurId), { body: s });
      else if (edition)
        await api('PATCH', urlContacts(fournisseurId, edition.id), { body: s, ifMatch: edition.version });
      setEdition(null);
      setRecherche('');
      await recharger();
      notifications.show({ color: 'teal', message: 'Contact enregistré.' });
    } catch (e) {
      setErreur(e);
    }
  };
  const retirer = async (c: ContactFournisseur) => {
    setErreur(null);
    try {
      await api('DELETE', urlContacts(fournisseurId, c.id), { ifMatch: c.version });
      await recharger();
      notifications.show({ color: 'teal', message: 'Contact retiré.' });
    } catch (e) {
      setErreur(e);
    }
  };
  const contacts = q.data ?? [];
  const filtre = recherche.trim().toLocaleLowerCase('fr');
  const visibles = contacts.filter(
    (c) =>
      !filtre ||
      [c.prenom, c.nom, c.role, c.email, c.telephone, CONTACT_TYPES_LIBELLES[c.type]]
        .join(' ')
        .toLocaleLowerCase('fr')
        .includes(filtre),
  );
  return (
    <section className="fsv-contacts" aria-label={`Contacts de ${nom}`}>
      <div className="fsv-contacts__entete">
        <h3 className="fsv-etiquette">Contacts</h3>
        {edition === null && (contacts.length > 5 || recherche) && (
          <TextInput
            type="search"
            aria-label="Rechercher un contact"
            placeholder="Nom, fonction, coordonnées…"
            value={recherche}
            onChange={(e) => setRecherche(e.currentTarget.value)}
          />
        )}
        {peutModifier && edition === null && (
          <Tooltip label="Ajouter un contact" withArrow>
            <ActionIcon
              variant="default"
              size="lg"
              className="outil-rond"
              aria-label="Ajouter un contact"
              onClick={() => setEdition('nouveau')}
            >
              <IconePlus />
            </ActionIcon>
          </Tooltip>
        )}
      </div>
      {peutModifier && <p className="fsv-texte fsv-texte--discret">Chaque contact s’enregistre immédiatement.</p>}
      <ErrorAlert error={erreur ?? q.error} />
      {edition === 'nouveau' && (
        <FormulaireContact
          initial={VIDE}
          titre={`Nouveau contact de ${nom}`}
          onEnregistrer={enregistrer}
          onAnnuler={() => setEdition(null)}
        />
      )}
      {q.data && !contacts.length && edition !== 'nouveau' && (
        <p className="fsv-texte">Aucun contact enregistré pour ce fournisseur.</p>
      )}
      {contacts.length > 0 && (
        <ul className="fsv-contacts__liste">
          {!visibles.length && <li className="fsv-texte">Aucun contact trouvé.</li>}
          {visibles.map((c) =>
            edition !== 'nouveau' && edition?.id === c.id ? (
              <li key={c.id} className="fsv-contact">
                <FormulaireContact
                  initial={{
                    type: c.type,
                    nom: c.nom,
                    prenom: c.prenom,
                    role: c.role,
                    email: c.email,
                    telephone: c.telephone,
                  }}
                  titre={`Modifier le contact ${nomContact(c)}`}
                  onEnregistrer={enregistrer}
                  onAnnuler={() => setEdition(null)}
                />
              </li>
            ) : (
              <li key={c.id} className="fsv-contact">
                <span className="fsv-puce" data-tone="info">
                  {CONTACT_TYPES_LIBELLES[c.type]}
                </span>
                <div className="fsv-contact__corps">
                  {/* Sans nom, l'e-mail tient lieu de nom : il n'est écrit qu'une fois, en lien. */}
                  {(c.prenom || c.nom) && <strong className="fsv-contact__nom">{nomContact(c)}</strong>}
                  {c.role && <span className="fsv-texte fsv-texte--discret">{c.role}</span>}
                  <span className="fsv-contact__coordonnees">
                    {c.email && <Anchor href={`mailto:${c.email}`}>{c.email}</Anchor>}
                    {c.telephone &&
                      (lienTelephone(c.telephone) ? (
                        <Anchor href={lienTelephone(c.telephone)!}>{c.telephone}</Anchor>
                      ) : (
                        <span>{c.telephone}</span>
                      ))}
                  </span>
                </div>
                {edition === null && (peutModifier || peutSupprimer) && (
                  <span className="fsv-contact__commandes">
                    {peutModifier && (
                      <Tooltip label="Modifier" withArrow>
                        <ActionIcon
                          variant="subtle"
                          aria-label={`Modifier le contact ${nomContact(c)}`}
                          onClick={() => setEdition(c)}
                        >
                          <IconeCrayon />
                        </ActionIcon>
                      </Tooltip>
                    )}
                    {peutSupprimer && (
                      <Tooltip label="Retirer" withArrow>
                        <ActionIcon
                          variant="subtle"
                          color="red"
                          aria-label={`Retirer le contact ${nomContact(c)}`}
                          onClick={() => setARetirer(c)}
                        >
                          <IconeCorbeille />
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </span>
                )}
              </li>
            ),
          )}
        </ul>
      )}
      <ConfirmDialog
        opened={aRetirer !== null}
        message={aRetirer ? `Retirer le contact ${nomContact(aRetirer)} de ${nom} ?` : ''}
        confirmLabel="Retirer"
        onConfirm={() => aRetirer && retirer(aRetirer)}
        onClose={() => setARetirer(null)}
      />
    </section>
  );
}
