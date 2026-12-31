import { ActionIcon, Button, Group, Modal, Stack, Tabs } from '@mantine/core';
import type { GrcObject } from '@suivi/shared';
import { useState, type ReactNode } from 'react';
import { ErrorAlert } from '../components/common';
import { Symbole } from './ContexteLecture';
import { elementsSwot, modifierSwot, QUADRANTS_SWOT, type EditionSwot, type QuadrantSwot } from './swot-presentation';

function CommandesSwot({
  quadrant,
  index,
  ouvrir,
}: {
  quadrant: QuadrantSwot;
  index?: number;
  ouvrir: (cible: EditionSwot) => void;
}) {
  function bouton(action: 'Ajouter' | 'Modifier' | 'Supprimer') {
    const nom = action + ' · ' + quadrant.label + (index === undefined ? '' : ' · ' + (index + 1));
    return (
      <ActionIcon
        variant="subtle"
        aria-label={nom}
        title={nom}
        className={action === 'Supprimer' ? 'ctx-retirer' : 'ctx-action'}
        onClick={() => ouvrir({ quadrant, index, supprimer: action === 'Supprimer' })}
      >
        <Symbole action={action} />
      </ActionIcon>
    );
  }
  return index === undefined ? (
    bouton('Ajouter')
  ) : (
    <div className="ctx-outils">
      {bouton('Modifier')}
      {bouton('Supprimer')}
    </div>
  );
}

/** Une seule ligne active par vue. Le formulaire ne remplace jamais la fenêtre qui le contient. */
export function useLigneSwot(
  version: string,
  actif: boolean,
  data: Record<string, unknown>,
  appliquer: (data: Record<string, unknown>) => Promise<void>,
) {
  const [edition, ouvrir] = useState<EditionSwot>();
  const [texte, saisir] = useState('');
  const [attente, patienter] = useState(false);
  const [erreur, signaler] = useState<unknown>(null);
  const [origine, memoriser] = useState(version);
  if (origine !== version) {
    memoriser(version);
    ouvrir(undefined);
    signaler(null);
  }
  function fermer() {
    ouvrir(undefined);
    signaler(null);
  }
  function commandes(quadrant: QuadrantSwot, index?: number) {
    if (!actif || edition) return null;
    return (
      <CommandesSwot
        quadrant={quadrant}
        index={index}
        ouvrir={(cible) => {
          saisir(index === undefined ? '' : (elementsSwot(data, quadrant)[index] ?? ''));
          ouvrir(cible);
        }}
      />
    );
  }
  function formulaire(q: QuadrantSwot, index?: number) {
    if (!actif || !edition || edition.quadrant.key !== q.key || edition.index !== index) return null;
    const suppression = edition.supprimer;
    const action = suppression ? 'Supprimer' : index === undefined ? 'Ajouter' : 'Valider';
    return (
      <form
        className="swot-ligne"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            if (!attente) fermer();
          }
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (attente || (!suppression && !texte.trim())) return;
          patienter(true);
          signaler(null);
          try {
            await appliquer(modifierSwot(data, edition, texte));
            fermer();
          } catch (err) {
            signaler(err);
          } finally {
            patienter(false);
          }
        }}
      >
        {suppression ? (
          <span>Retirer « {texte} » ?</span>
        ) : (
          <input
            autoFocus
            aria-label={q.label}
            placeholder="Saisir un élément"
            disabled={attente}
            value={texte}
            onChange={(e) => saisir(e.target.value)}
          />
        )}
        <button
          type="button"
          autoFocus={suppression}
          disabled={attente}
          onClick={fermer}
          aria-label="Annuler"
          title="Annuler"
        >
          ×
        </button>
        <button
          type="submit"
          className={suppression ? 'swot-danger' : 'swot-valider'}
          disabled={attente || (!suppression && !texte.trim())}
          aria-label={action}
          title={action}
        >
          {suppression ? 'Supprimer' : '✓'}
        </button>
        <ErrorAlert error={erreur} />
      </form>
    );
  }
  return { commandes, formulaire, enCours: !!edition };
}

export function SwotEdition({
  object,
  data,
  changer,
  readonly,
  fermer,
  erreur,
  saving,
  identite,
  liens,
  historique,
  enregistrer,
}: {
  object?: GrcObject | null;
  data: Record<string, unknown>;
  changer: (data: Record<string, unknown>) => void;
  readonly: boolean;
  fermer: () => void;
  erreur: unknown;
  saving: boolean;
  identite: ReactNode;
  liens: ReactNode;
  historique: ReactNode;
  enregistrer: ReactNode;
}) {
  const ligne = useLigneSwot(String(object?.version), !readonly && !saving, data, async (suivant) => changer(suivant));
  const elements = (
    <div className="ctx-lecture">
      {QUADRANTS_SWOT.map((quadrant) => {
        const lignes = elementsSwot(data, quadrant);
        return (
          <section key={quadrant.key}>
            <div className="ctx-titre">
              <h3>{quadrant.label}</h3>
              {ligne.commandes(quadrant)}
            </div>
            {ligne.formulaire(quadrant)}
            {lignes.map((texte, index) => (
              <div key={index} className="ctx-ligne">
                {ligne.formulaire(quadrant, index) ?? (
                  <>
                    <p>{texte}</p>
                    {ligne.commandes(quadrant, index)}
                  </>
                )}
              </div>
            ))}
            {readonly && !lignes.length && <p>Aucun élément saisi</p>}
          </section>
        );
      })}
    </div>
  );
  const actions = (
    <Group justify="flex-end">
      <Button variant="default" disabled={saving} onClick={fermer}>
        {readonly ? 'Fermer' : 'Annuler'}
      </Button>
      {!ligne.enCours && enregistrer}
    </Group>
  );
  return (
    <Modal
      opened
      closeOnEscape={!ligne.enCours}
      centered
      size={object ? 'lg' : 'md'}
      title={object?.name ?? 'Ajouter une analyse SWOT'}
      onClose={fermer}
      closeButtonProps={{ 'aria-label': 'Fermer' }}
      classNames={{ content: 'fiche-defilement ctx-dialogue' }}
    >
      <Stack>
        <ErrorAlert error={erreur} />
        {!object ? (
          <>
            {identite}
            <details className="swot-premiers">
              <summary
                onClick={(e) => {
                  if (ligne.enCours) e.preventDefault();
                }}
              >
                Éléments SWOT
              </summary>
              {elements}
            </details>
            {!ligne.enCours && actions}
          </>
        ) : (
          <Tabs defaultValue="analyse" keepMounted={false}>
            <Tabs.List>
              <Tabs.Tab value="analyse">Éléments saisis</Tabs.Tab>
              <Tabs.Tab disabled={ligne.enCours} value="identite">
                Analyse
              </Tabs.Tab>
              <Tabs.Tab disabled={ligne.enCours} value="liens">
                Liens et justificatifs
              </Tabs.Tab>
              <Tabs.Tab disabled={ligne.enCours} value="historique">
                Historique
              </Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="analyse">
              {elements}
              {!readonly && !ligne.enCours && actions}
            </Tabs.Panel>
            <Tabs.Panel value="identite" pt="md">
              <Stack>
                {identite}
                {actions}
              </Stack>
            </Tabs.Panel>
            <Tabs.Panel value="liens" pt="md">
              <Stack>
                {liens}
                {actions}
              </Stack>
            </Tabs.Panel>
            <Tabs.Panel value="historique" pt="md">
              <Stack>{historique}</Stack>
            </Tabs.Panel>
          </Tabs>
        )}
      </Stack>
    </Modal>
  );
}
