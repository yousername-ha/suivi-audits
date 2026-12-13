import {
  ActionIcon,
  Button,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { PILOTAGE_FIELDS, type GrcObject } from '@suivi/shared';
import { useState, type ReactNode } from 'react';
import { Symbole } from './ContexteLecture';
import { datePartie, EtatPartie, naturePartie, textePartie } from './PartiesInteresseesStudio';

const titres = {
  identite: 'Identité',
  expectations: 'Besoins et attentes',
  requirements: 'Exigences pertinentes',
  treatment: 'Prise en compte dans le SMSI',
  suivi: 'Suivi et contact',
  liens: 'Liens et justificatifs',
};
const textes = ['expectations', 'requirements', 'treatment'] as const;
type Rubrique = keyof typeof titres;

export function PartieVerre({
  object,
  readonly,
  owner,
  nom,
  description,
  responsable,
  registre,
  historique,
  liens,
  editeurLiens,
  supprimer,
  erreur,
  fermer,
  data,
  set,
  saving,
  annuler,
  enregistrer,
}: {
  object?: GrcObject | null;
  readonly: boolean;
  owner: string;
  nom: ReactNode;
  description: ReactNode;
  responsable: ReactNode;
  registre: ReactNode;
  historique: ReactNode;
  liens: ReactNode;
  editeurLiens: ReactNode;
  supprimer: (cle: string) => void;
  erreur: ReactNode;
  fermer: () => void;
  data: Record<string, unknown>;
  set: (key: string, value: unknown) => void;
  saving: boolean;
  annuler: () => void;
  enregistrer: ReactNode;
}) {
  const [edition, ouvrir] = useState<Rubrique | null>(object ? null : 'identite');
  const [suppression, retirer] = useState(false);
  const valeur = (key: string) => textePartie(data[key]);
  function action(cle: Rubrique, type: 'Ajouter' | 'Modifier' | 'Supprimer') {
    if (readonly) return null;
    const label = type + ' · ' + titres[cle];
    return (
      <ActionIcon
        variant="subtle"
        title={label}
        aria-label={label}
        className={type === 'Supprimer' ? 'ctx-retirer' : 'ctx-action'}
        onClick={() => {
          ouvrir(cle);
          if (type === 'Supprimer') {
            retirer(true);
          }
        }}
      >
        <Symbole action={type} />
      </ActionIcon>
    );
  }
  function choix(key: 'nature' | 'addressed') {
    const champ = PILOTAGE_FIELDS.stakeholder!.find((f) => f.key === key)!;
    return (
      <Select
        label={champ.label}
        data={champ.options}
        allowDeselect={false}
        value={valeur(key)}
        onChange={(v) => set(key, v ?? '')}
      />
    );
  }
  if (edition && !readonly) {
    const retour = () => {
      if (!object) return fermer();
      annuler();
      retirer(false);
      ouvrir(null);
    };
    const ajout =
      object && !object.data[edition] && edition !== 'identite' && edition !== 'suivi' && edition !== 'liens';
    return (
      <Modal
        opened
        centered
        size="md"
        title={
          !object
            ? 'Ajouter une partie intéressée'
            : (suppression ? 'Supprimer' : ajout ? 'Ajouter' : 'Modifier') + ' · ' + titres[edition]
        }
        onClose={retour}
        closeButtonProps={{ 'aria-label': 'Annuler' }}
        classNames={{ content: 'fiche-defilement ctx-dialogue' }}
      >
        <Stack>
          {erreur}
          {suppression ? (
            <>
              <Text>Supprimer ce texte de la fiche ?</Text>
              <Text className="ctx-extrait">{textePartie(object?.data[edition])}</Text>
            </>
          ) : edition === 'liens' ? (
            editeurLiens
          ) : edition === 'identite' ? (
            <>
              {nom}
              <SimpleGrid cols={{ base: 1, xs: 2 }}>
                {choix('nature')}
                <TextInput
                  label="Catégorie"
                  value={valeur('category')}
                  onChange={(e) => set('category', e.currentTarget.value)}
                />
              </SimpleGrid>
              {object ? description : responsable}
              {registre}
            </>
          ) : edition === 'suivi' ? (
            <>
              {responsable}
              <TextInput
                label="Contact"
                value={valeur('contact')}
                onChange={(e) => set('contact', e.currentTarget.value)}
              />
              <TextInput
                type="date"
                label="Dernière revue"
                value={valeur('reviewedAt').slice(0, 10)}
                onChange={(e) => set('reviewedAt', e.currentTarget.value)}
              />
            </>
          ) : (
            <>
              {edition === 'treatment' && choix('addressed')}
              <Textarea
                data-autofocus
                label={titres[edition]}
                rows={4}
                value={valeur(edition)}
                onChange={(e) => set(edition, e.currentTarget.value)}
              />
            </>
          )}
          <Group justify="flex-end">
            <Button variant="default" disabled={saving} data-autofocus={suppression || undefined} onClick={retour}>
              Annuler
            </Button>
            {suppression ? (
              <Button color="red" loading={saving} onClick={() => supprimer(edition)}>
                Supprimer
              </Button>
            ) : (
              enregistrer
            )}
          </Group>
        </Stack>
      </Modal>
    );
  }
  if (!object) return null;
  const d = object.data;
  return (
    <Modal
      opened
      centered
      size="lg"
      title={object.name}
      onClose={fermer}
      closeButtonProps={{ 'aria-label': 'Fermer' }}
      classNames={{ content: 'fiche-defilement pi-lecture' }}
    >
      {erreur}
      <Tabs defaultValue="fiche" keepMounted={false}>
        <Tabs.List>
          <Tabs.Tab value="fiche">Fiche</Tabs.Tab>
          <Tabs.Tab value="liens">Liens et justificatifs</Tabs.Tab>
          <Tabs.Tab value="historique">Historique</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="fiche">
          <div className="ctx-lecture">
            <div className="ctx-titre">
              <Text>{[naturePartie(object), textePartie(d.category)].filter(Boolean).join(' · ')}</Text>
              {action('identite', 'Modifier')}
            </div>
            {d.description ? <p>{textePartie(d.description)}</p> : null}
            {textes.map((cle) => {
              const contenu = textePartie(d[cle]);
              return (
                <section key={cle}>
                  <div className="ctx-titre">
                    <h3>{titres[cle]}</h3>
                    <Group gap="xs">
                      {cle === 'treatment' && <EtatPartie object={object} />}
                      {!contenu && action(cle, 'Ajouter')}
                    </Group>
                  </div>
                  {contenu ? (
                    <div className="ctx-ligne">
                      <p>{contenu}</p>
                      <div className="ctx-outils">
                        {action(cle, 'Modifier')}
                        {action(cle, 'Supprimer')}
                      </div>
                    </div>
                  ) : (
                    readonly && <p>Non renseigné</p>
                  )}
                </section>
              );
            })}
            <section>
              <div className="ctx-titre">
                <h3>{titres.suivi}</h3>
                {action('suivi', 'Modifier')}
              </div>
              <p>Responsable · {owner}</p>
              {d.contact ? <p>Contact · {textePartie(d.contact)}</p> : null}
              <p>Dernière revue · {datePartie(d.reviewedAt)}</p>
            </section>
          </div>
        </Tabs.Panel>
        <Tabs.Panel value="liens" pt="md">
          <Stack>
            {liens}
            {!readonly && (
              <Group justify="flex-end">
                <Button variant="default" onClick={() => ouvrir('liens')}>
                  Modifier les liens
                </Button>
              </Group>
            )}
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel value="historique" pt="md">
          <Stack>
            <Text>Version {object.version}</Text>
            {historique}
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Modal>
  );
}
