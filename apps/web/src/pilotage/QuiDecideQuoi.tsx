/* « Qui décide quoi » (ADR 0115 ; décision du RSSI du 27/11/2026) : matrice RACI des décisions de l'organisation, avec la
   liste des fiches de « Rôles et responsabilités », pour le périmètre affiché. Décisions en lignes (saisies librement,
   aucune au départ), rôles du registre en colonnes (libellés de leur nom ; un rôle retiré du registre garde ses lettres
   dans une colonne « Rôle retiré », effaçables). Même grille et même règle que la matrice des fournisseurs (ADR 0113) :
   une liste R / A / C / I / — par case, colonne « Contrôle », résumé des décisions à revoir (role=status), sans bloquer
   l'enregistrement. Lecture seule sans le droit de modifier le pilotage. Textes de 14 px au moins, graisse 500 à 700
   (classe qui-decide-quoi, app.css). */
import { Button, Group, Modal, Stack, Text, Title } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { libelleControleRaci, RACI_DECISIONS_LETTRES_LIBELLES, type MatriceDecisionsReponse } from '@suivi/shared';
import { ErrorAlert } from '@suivi/ui';
import { api, ApiError, get } from '../api';
import { useCan, useMe } from '../session';
import { GrilleRaci, LegendeRaci, ResumeControleRaci, type MotsRaci } from './MatriceRaci';
import { LegendeRaciVisuelle, MatriceRaciVisuelle } from './MatriceRaciVisuelle';
import {
  ajouterDecision,
  colonnesDecisions,
  contenuDecisions,
  controleSaisieDecisions,
  corpsDecisions,
  decisionsSansNom,
  peutAjouterDecision,
  rolesRetiresAvecLettres,
} from './qui-decide-quoi';
import { ANCRE_QUI_DECIDE_QUOI } from './role-verre';
import type { ContenuRaci } from './raci';

export const MOTS_DECISIONS: MotsRaci = {
  entete: 'Décision',
  ligne: 'décision',
  lignes: 'décisions',
  laLigne: 'la décision',
  laColonne: 'le rôle',
};
/** Clé de cache et adresse de la matrice d'un périmètre, partagées avec la fenêtre d'un rôle en style « Verre ». */
export const cleQuiDecideQuoi = (smsi: string) => ['grc', smsi, 'responsabilites-raci'];
export const urlQuiDecideQuoi = (smsi: string) => `/api/grc/${smsi}/pilotage/responsabilites/raci`;
const cle = cleQuiDecideQuoi;

/** Note du résumé : rôles retirés dont les lettres sont gardées hors du contrôle. */
export function NoteRolesRetires({ nombre }: { nombre: number }) {
  if (!nombre) return null;
  return (
    <Text className="texte-moyen" size="sm" mt="xs">
      {nombre === 1 ? 'Un rôle a quitté' : `${nombre} rôles ont quitté`} le registre : ses lettres sont conservées dans
      la colonne « Rôle retiré » mais ne comptent plus dans le contrôle. Reportez-les sur un rôle actuel, puis
      effacez-les (bouton × de la colonne).
    </Text>
  );
}

/** Dans le résumé seuls les rôles encore présents participent aux décisions. */
export function ApercuDecisions({ contenu }: { contenu: ContenuRaci }) {
  const controles = controleSaisieDecisions(contenu);
  const roles = new Map(contenu.acteurs.map((a) => [a.id, a.libelle]));
  const ecarts = controles.filter((c) => c.ecarts.length).length;
  if (!contenu.activites.length) return <p>Aucune décision enregistrée pour ce périmètre.</p>;
  return (
    <>
      <p className="rolev-bilan" data-alerte={ecarts > 0}>
        {contenu.activites.length} décision{contenu.activites.length > 1 ? 's' : ''} ·{' '}
        {ecarts ? ecarts + ' à revoir' : 'Répartition conforme'}
      </p>
      <ul className="rolev-decisions">
        {contenu.activites.map((d) => {
          const controle = controles.find((c) => c.activite === d.id);
          const cases = contenu.cases.filter((c) => c.activite === d.id && roles.has(c.acteur));
          return (
            <li key={d.id}>
              <strong>{d.libelle || 'Décision sans nom'}</strong>
              {(['A', 'R'] as const).map((lettre) => (
                <div key={lettre}>
                  <span className="rolev-lettre" data-lettre={lettre}>
                    {lettre}
                  </span>
                  <span>{lettre === 'A' ? 'Approuve' : 'Réalise'}</span>
                  <span>
                    {cases
                      .filter((c) => c.lettre === lettre)
                      .map((c) => roles.get(c.acteur))
                      .join(', ') || 'À désigner'}
                  </span>
                </div>
              ))}
              {!!controle?.ecarts.length && <span className="rolev-ecart">{libelleControleRaci(controle)}</span>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function QuiDecideQuoi({ smsi }: { smsi: string }) {
  const can = useCan(),
    qc = useQueryClient(),
    titre = useId(),
    modifiable = can('pilotage', 'modifier'),
    // Style « Verre » : panneau de verre et lettres en puces colorées (verre-roles.css) ; mêmes opérations et règles.
    verre = useMe().appearance.style === 'verre',
    [brouillon, setBrouillon] = useState<{ version: number; contenu: ContenuRaci } | null>(null),
    // Style « Verre » : matrice visuelle par défaut ; la grille de saisie sert à nommer, ordonner et retirer les lignes.
    [saisieLignes, setSaisieLignes] = useState(false),
    [erreur, setErreur] = useState<unknown>(null),
    [envoi, setEnvoi] = useState(false);
  const [ouverte, setOuverte] = useState(false);
  const url = urlQuiDecideQuoi(smsi);
  const lue = useQuery({ queryKey: cle(smsi), queryFn: () => get<MatriceDecisionsReponse>(url) });
  const roles = lue.data?.roles ?? [];
  const matrice = lue.data?.matrice ?? null;
  const enregistree = contenuDecisions(matrice, roles);
  // Les colonnes suivent toujours le registre, même pendant une saisie (rôle ajouté, renommé ou retiré entre-temps).
  const contenu: ContenuRaci = brouillon ? { ...brouillon.contenu, acteurs: enregistree.acteurs } : enregistree;
  const colonnes = colonnesDecisions(roles, contenu);
  const retires = rolesRetiresAvecLettres(roles, contenu);
  const modifier = (c: ContenuRaci) =>
    setBrouillon({ version: brouillon?.version ?? matrice?.version ?? 0, contenu: c });
  const enregistrer = async () => {
    if (!brouillon) return;
    setEnvoi(true);
    try {
      setErreur(null);
      const r = await api<MatriceDecisionsReponse>('PUT', url, {
        ifMatch: brouillon.version,
        body: corpsDecisions(contenu),
      });
      qc.setQueryData(cle(smsi), r);
      setBrouillon(null);
      setSaisieLignes(false);
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  const recharger = async () => {
    setBrouillon(null);
    setErreur(null);
    await qc.invalidateQueries({ queryKey: cle(smsi) });
  };
  const conflit = erreur instanceof ApiError && erreur.status === 412;
  const tableau = (
    <Stack gap="sm">
      {verre ? (
        <LegendeRaciVisuelle libelles={RACI_DECISIONS_LETTRES_LIBELLES} />
      ) : (
        <LegendeRaci libelles={RACI_DECISIONS_LETTRES_LIBELLES} className="qui-decide-quoi__legende" />
      )}
      <ErrorAlert error={erreur ?? lue.error} />
      {conflit && (
        <Group>
          <Button variant="default" onClick={recharger}>
            Recharger le tableau enregistré
          </Button>
        </Group>
      )}
      {lue.isPending ? (
        <Text size="sm">Chargement du tableau…</Text>
      ) : (
        <>
          {!roles.length && (
            <Text className="texte-moyen" size="sm">
              Aucun rôle dans le registre de ce périmètre : les rôles ajoutés au registre forment les colonnes du
              tableau.
            </Text>
          )}
          {!contenu.activites.length ? (
            <Text className="texte-moyen" size="sm">
              Aucune décision pour le moment.
              {modifiable &&
                ' « Ajouter une décision » ouvre une ligne à nommer ; chaque rôle du registre a sa colonne.'}
            </Text>
          ) : (
            <>
              {verre && !saisieLignes ? (
                <MatriceRaciVisuelle
                  label="Qui décide quoi : décisions et rôles"
                  contenu={contenu}
                  colonnes={colonnes}
                  controles={controleSaisieDecisions(contenu)}
                  modifiable={modifiable}
                  onChange={modifier}
                  mots={MOTS_DECISIONS}
                  libelles={RACI_DECISIONS_LETTRES_LIBELLES}
                />
              ) : (
                <GrilleRaci
                  label="Qui décide quoi : décisions et rôles"
                  className="qui-decide-quoi__grille"
                  contenu={contenu}
                  colonnes={colonnes}
                  controles={controleSaisieDecisions(contenu)}
                  modifiable={modifiable}
                  onChange={modifier}
                  mots={MOTS_DECISIONS}
                  taille="sm"
                  lettresEnPuces={verre}
                />
              )}
              <ResumeControleRaci contenu={contenu} controles={controleSaisieDecisions(contenu)} mots={MOTS_DECISIONS}>
                <NoteRolesRetires nombre={retires.length} />
              </ResumeControleRaci>
            </>
          )}
          {modifiable && (
            <Group justify="space-between">
              <Button
                variant="default"
                disabled={!peutAjouterDecision(contenu)}
                onClick={() => {
                  modifier(ajouterDecision(contenu));
                  setSaisieLignes(true);
                }}
              >
                Ajouter une décision
              </Button>
              {verre && contenu.activites.length > 0 && (
                <Button variant="default" aria-pressed={saisieLignes} onClick={() => setSaisieLignes(!saisieLignes)}>
                  {saisieLignes ? 'Revenir à la matrice' : 'Modifier les décisions'}
                </Button>
              )}
              <Group>
                {brouillon && (
                  <Button variant="default" onClick={() => setBrouillon(null)}>
                    Annuler les modifications
                  </Button>
                )}
                <Button loading={envoi} disabled={!brouillon || decisionsSansNom(contenu)} onClick={enregistrer}>
                  Enregistrer le tableau
                </Button>
              </Group>
            </Group>
          )}
          {modifiable && decisionsSansNom(contenu) && (
            <Text size="sm" c="red">
              Chaque décision doit avoir un nom.
            </Text>
          )}
        </>
      )}
    </Stack>
  );
  if (!verre)
    return (
      <section className="qui-decide-quoi" id={ANCRE_QUI_DECIDE_QUOI} tabIndex={-1} aria-labelledby={titre}>
        <Title order={2} size="h3" id={titre}>
          Qui décide quoi
        </Title>
        {tableau}
      </section>
    );
  return (
    <aside className="rolev-volet" aria-labelledby={titre}>
      <div className="rolev-entete">
        <h2 id={titre}>Qui décide quoi</h2>
        <button
          id={ANCRE_QUI_DECIDE_QUOI}
          type="button"
          onClick={() => setOuverte(true)}
          aria-label="Voir la matrice complète"
          aria-haspopup="dialog"
        >
          Matrice RACI{' '}
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M3 13 13 3M4 3h9v9" />
          </svg>
        </button>
      </div>
      <ErrorAlert error={lue.error} />
      {lue.isPending ? (
        <Text size="sm">Chargement des décisions…</Text>
      ) : (
        !lue.error && <ApercuDecisions contenu={contenu} />
      )}
      {brouillon && (
        <span className="rolev-ecart" role="status">
          Modifications non enregistrées
        </span>
      )}
      <Modal
        stackId="matrice-roles"
        opened={ouverte}
        onClose={() => setOuverte(false)}
        size="92%"
        title="Qui décide quoi"
        classNames={{ content: 'rolev-matrice' }}
        closeButtonProps={{ 'aria-label': 'Fermer la matrice' }}
      >
        <div className="qui-decide-quoi">{tableau}</div>
      </Modal>
    </aside>
  );
}
