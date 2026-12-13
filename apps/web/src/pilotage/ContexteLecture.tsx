import { ActionIcon, Button, Group, Modal, Stack, Text, Textarea, TextInput } from '@mantine/core';
import type { GrcObject } from '@suivi/shared';
import { useState } from 'react';
import { ErrorAlert } from '../components/common';
import { sectionsContexte, type ElementContexte } from './contexte-edition';
import type { ProprietesDossier } from './ContexteDossier';

export function Symbole({ action }: { action: 'Ajouter' | 'Modifier' | 'Supprimer' }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d={
          action === 'Ajouter'
            ? 'M12 5v14M5 12h14'
            : action === 'Modifier'
              ? 'M4 20l4-1L21 6l-3-3L5 16zM15 6l3 3'
              : 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
        }
      />
    </svg>
  );
}

export function ContexteLecture({
  fiche,
  writable,
  onOpen,
}: {
  fiche: GrcObject;
  writable: boolean;
  onOpen: ProprietesDossier['onOpen'];
}) {
  function commande(cible: ElementContexte, action: 'Ajouter' | 'Modifier' | 'Supprimer') {
    const nom = action + ' · ' + cible.titre + (cible.contenu ? ' · ' + cible.contenu.slice(0, 70) : '');
    return (
      <ActionIcon
        variant="subtle"
        aria-label={nom}
        title={nom}
        className={action === 'Supprimer' ? 'ctx-retirer' : 'ctx-action'}
        onClick={() => onOpen(fiche, { edition: { ...cible, supprimer: action === 'Supprimer' } })}
      >
        <Symbole action={action} />
      </ActionIcon>
    );
  }
  const sections = sectionsContexte(fiche.data);
  const editable = writable && fiche.data.status !== 'closed';
  return (
    <div className="ctx-lecture">
      {(['organisation', 'issues', 'interfaces'] as const).map((groupe) => (
        <article key={groupe} className="vb-dalle">
          {sections
            .filter(({ cible }) =>
              groupe === 'organisation'
                ? ['organisation', 'scope', 'exclusions'].includes(cible.champ)
                : cible.champ === groupe,
            )
            .map(({ cible, lignes, ajout }) => (
              <section key={cible.titre}>
                <div className="ctx-titre">
                  <h3>{cible.titre}</h3>
                  {editable && ajout && commande(cible, 'Ajouter')}
                </div>
                {lignes.map((ligne) => (
                  <div key={ligne.index ?? cible.champ} className="ctx-ligne">
                    <div className="ctx-texte">
                      <p>{ligne.contenu}</p>
                      {ligne.justification && <p className="ctx-justification">{ligne.justification}</p>}
                    </div>
                    {editable && (
                      <div className="ctx-outils">
                        {commande(ligne, 'Modifier')}
                        {commande(ligne, 'Supprimer')}
                      </div>
                    )}
                  </div>
                ))}
                {!lignes.length && !editable && <p>Non renseigné</p>}
              </section>
            ))}
        </article>
      ))}
    </div>
  );
}

export function EditionContexte({
  cible,
  enregistrer,
  fermer,
  erreur,
  saving,
}: {
  cible: ElementContexte;
  enregistrer: (texte: string, justification?: string) => void;
  fermer: () => void;
  erreur: unknown;
  saving: boolean;
}) {
  const [texte, setTexte] = useState(cible.contenu ?? ''),
    [justification, setJustification] = useState(cible.justification ?? '');
  const exclusion = cible.champ === 'exclusions';
  const action = cible.supprimer ? 'Supprimer' : cible.contenu ? 'Modifier' : 'Ajouter';
  const ligne = cible.champ === 'issues' || cible.champ === 'interfaces';
  return (
    <Modal
      opened
      centered
      size="md"
      title={action + ' · ' + cible.titre}
      onClose={fermer}
      closeButtonProps={{ 'aria-label': 'Fermer' }}
      classNames={{ content: 'fiche-defilement ctx-dialogue' }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!saving && (cible.supprimer || texte.trim())) enregistrer(texte, justification);
        }}
      >
        <Stack>
          <ErrorAlert error={erreur} />
          {cible.supprimer ? (
            <>
              <Text>Supprimer cet élément de la fiche ?</Text>
              <Text className="ctx-extrait">{cible.contenu}</Text>
            </>
          ) : exclusion ? (
            <>
              <TextInput
                data-autofocus
                label="Intitulé de l’exclusion"
                value={texte}
                onChange={(e) => setTexte(e.currentTarget.value)}
              />
              <Textarea
                rows={3}
                label="Justification"
                value={justification}
                onChange={(e) => setJustification(e.currentTarget.value)}
              />
            </>
          ) : ligne ? (
            <TextInput
              data-autofocus
              label="Intitulé"
              value={texte}
              onChange={(e) => setTexte(e.currentTarget.value)}
            />
          ) : (
            <Textarea
              data-autofocus
              rows={4}
              label={cible.champ === 'scope' ? 'Activités, entités et services concernés' : cible.titre}
              value={texte}
              onChange={(e) => setTexte(e.currentTarget.value)}
            />
          )}
          <Group justify="flex-end">
            <Button variant="default" disabled={saving} data-autofocus={cible.supprimer || undefined} onClick={fermer}>
              Annuler
            </Button>
            <Button
              type="submit"
              className={cible.supprimer ? undefined : 'fiche-enregistrer'}
              color={cible.supprimer ? 'red' : undefined}
              loading={saving}
              disabled={!cible.supprimer && !texte.trim()}
            >
              {action === 'Modifier' ? 'Enregistrer' : action}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
