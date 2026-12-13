/* Matrice RACI d'un fournisseur (ADR 0113 ; décision du RSSI du 23/11/2026, maquette validée) : onglet « Machines et
   responsabilités » de la fiche. Activités en lignes, acteurs en colonnes (le fournisseur, puis les fonctions de
   l'établissement), une liste R / A / C / I / — par case, colonne « Contrôle » (Conforme, Aucun A, Plusieurs A, Aucun R)
   et résumé des activités à revoir (role=status). La règle avertit sans bloquer l'enregistrement. Lecture seule sans le
   droit de modifier les fournisseurs ; suppression de la matrice avec le droit « supprimer » (ADR 0068).
   La légende, la grille (GrilleRaci) et le résumé servent aussi à la matrice « Qui décide quoi » des rôles et
   responsabilités (ADR 0115, QuiDecideQuoi.tsx), avec leurs mots et leurs colonnes.
   Fiche en style « Verre » (critique de la fenêtre, lot 1, décision du RSSI du 13/12/2026) : lecture « qui décide quoi »
   en tableau ou par activité (MatriceRaciLecture.tsx), grille de saisie derrière « Modifier la matrice » ; le brouillon est enregistré par
   le bouton « Enregistrer la fiche » du pied (edition-fiche.ts), plus par un bouton propre à la matrice. */
import { ActionIcon, Alert, Button, Group, NativeSelect, Stack, Table, Text, Textarea, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import {
  RACI_LETTRES,
  RACI_LETTRES_LIBELLES,
  activitesARevoirRaci,
  controleRaci,
  libelleControleRaci,
  matriceRaciModele,
  nettoyerLibelleRaci,
  type ControleActiviteRaci,
  type LettreRaci,
  type MatriceRaciReponse,
} from '@suivi/shared';
import { ConfirmButton, DataTable, ErrorAlert, StatusChip } from '@suivi/ui';
import { api, ApiError, get } from '../api';
import { useCan } from '../session';
import { TitreAide } from '../components/Explication';
import { AIDES_FICHE_FOURNISSEUR } from '../help';
import { useSignalerModification } from './edition-fiche';
import { CadreDefilementRaci, LectureRaci } from './MatriceRaciLecture';
import { LegendeRaciVisuelle } from './MatriceRaciVisuelle';
import {
  ajouterActeur,
  ajouterActivite,
  avecLettre,
  colonnesGrilleFournisseur,
  deplacerActivite,
  lettreRaci,
  libellesVides,
  nomCaseRaci,
  peutAjouterActeur,
  peutAjouterActivite,
  renommer,
  retirerActeur,
  retirerActivite,
  type ColonneGrilleRaci,
  type ContenuRaci,
} from './raci';

const AUCUNE = '';
const OPTIONS = [{ value: AUCUNE, label: '—' }, ...RACI_LETTRES.map((l) => ({ value: l, label: l }))];
const cle = (id: string) => ['grc', 'fournisseurs-raci', id];
/** Clé et adresse de la matrice d'un fournisseur, partagées avec le pied de la fiche « Verre » (auteur de la modification). */
export const cleMatriceRaci = cle;
export const urlMatriceRaci = (id: string) => `/api/suppliers/${encodeURIComponent(id)}/raci`;

/** Légende de la maquette ; `libelles` : légende propre à une autre matrice (« Qui décide quoi »). */
export function LegendeRaci({
  libelles = RACI_LETTRES_LIBELLES,
  className,
}: {
  libelles?: Record<LettreRaci, string>;
  className?: string;
}) {
  return (
    <Text size="sm" c="dimmed" className={className}>
      Légende :{' '}
      {RACI_LETTRES.map((l, i) => (
        <span key={l}>
          {i > 0 && ' · '}
          <strong>{l}</strong> {libelles[l]}
        </span>
      ))}
      {' · '}
      <strong>—</strong> non concerné.
    </Text>
  );
}

/** Mots d'une matrice : nom des lignes (« activité », « décision », féminins) et des colonnes (« l’acteur », « le rôle »). */
export interface MotsRaci {
  /** En-tête de la colonne des lignes. */
  entete: string;
  /** Nom d'une ligne, au singulier et au pluriel. */
  ligne: string;
  lignes: string;
  /** Nom d'une ligne et d'une colonne avec leur article (« l’activité », « le rôle »). */
  laLigne: string;
  laColonne: string;
}
export const MOTS_ACTIVITES: MotsRaci = {
  entete: 'Activité',
  ligne: 'activité',
  lignes: 'activités',
  laLigne: 'l’activité',
  laColonne: 'l’acteur',
};

/** Résumé de la règle « exactement un A, au moins un R », annoncé sans interrompre (role=status). `controles` : contrôle
    déjà calculé (par défaut, celui de la matrice d'un fournisseur) ; `children` : précision ajoutée après le résumé. */
export function ResumeControleRaci({
  contenu,
  controles,
  mots = MOTS_ACTIVITES,
  children,
}: {
  contenu: ContenuRaci;
  controles?: readonly ControleActiviteRaci[];
  mots?: MotsRaci;
  children?: ReactNode;
}) {
  const aRevoir = activitesARevoirRaci(controles ?? controleRaci(contenu));
  return (
    <Alert role="status" color={aRevoir.length ? 'orange' : 'suivi'} title="Contrôle de la matrice">
      {!contenu.activites.length
        ? `Aucune ${mots.ligne} : ajoutez-en une.`
        : aRevoir.length
          ? `${aRevoir.length === 1 ? `1 ${mots.ligne} à revoir` : `${aRevoir.length} ${mots.lignes} à revoir`} (règle : exactement un A et au moins un R) : ${aRevoir
              .map((c) => `« ${c.libelle} » (${libelleControleRaci(c)})`)
              .join(' ; ')}. L’enregistrement reste possible.`
          : `Toutes les ${mots.lignes} ont exactement un A et au moins un R.`}
      {children}
    </Alert>
  );
}

export interface TableauRaciProps {
  contenu: ContenuRaci;
  nomFournisseur: string;
  modifiable: boolean;
  onChange: (c: ContenuRaci) => void;
  /** Noms d'activités sur plusieurs lignes (fiche « Verre ») : voir GrilleRaciProps. */
  libellesSurPlusieursLignes?: boolean;
}

/** Tableau de la matrice d'un fournisseur : la grille commune, avec la colonne du fournisseur puis les fonctions. */
export function TableauRaci({
  contenu,
  nomFournisseur,
  modifiable,
  onChange,
  libellesSurPlusieursLignes,
}: TableauRaciProps) {
  return (
    <GrilleRaci
      label={`Matrice RACI de ${nomFournisseur}`}
      contenu={contenu}
      colonnes={colonnesGrilleFournisseur(contenu, nomFournisseur)}
      controles={controleRaci(contenu)}
      modifiable={modifiable}
      onChange={onChange}
      lettresEnPuces={libellesSurPlusieursLignes}
      libellesSurPlusieursLignes={libellesSurPlusieursLignes}
    />
  );
}

export interface GrilleRaciProps {
  /** Nom accessible du tableau. */
  label: string;
  contenu: ContenuRaci;
  colonnes: readonly ColonneGrilleRaci[];
  /** Contrôle de chaque ligne (colonne « Contrôle »), dans n'importe quel ordre. */
  controles: readonly ControleActiviteRaci[];
  modifiable: boolean;
  onChange: (c: ContenuRaci) => void;
  mots?: MotsRaci;
  /** Taille des champs : « xs » pour la fiche du fournisseur, « sm » (14 px) pour une matrice de pleine page. */
  taille?: 'xs' | 'sm';
  className?: string;
  /** Lettres en puces colorées (matrice « Qui décide quoi » en style « Verre ») : chaque case porte sa lettre
      (data-lettre), la case « Contrôle » son état (data-controle : conforme ou a-revoir) et, en lecture, la lettre
      s'écrit dans une puce. Le texte lu reste la lettre, ou « — ». */
  lettresEnPuces?: boolean;
  /** Nom d'une ligne saisi dans une zone qui passe à la ligne (fiche du fournisseur en style « Verre », lot 1) : un nom
      long reste lisible en entier sans élargir la grille ; Entrée n'insère pas de saut de ligne. */
  libellesSurPlusieursLignes?: boolean;
}

/** Grille accessible commune : en-têtes de colonnes et de lignes, une liste nommée « <ligne> – <colonne> » par case,
    colonne « Contrôle ». Une colonne retirée ne propose que sa lettre actuelle et « — ». */
export function GrilleRaci({
  label,
  contenu,
  colonnes,
  controles: liste,
  modifiable,
  onChange,
  mots = MOTS_ACTIVITES,
  taille = 'xs',
  className,
  lettresEnPuces = false,
  libellesSurPlusieursLignes = false,
}: GrilleRaciProps) {
  const controles = new Map(liste.map((c) => [c.activite, c]));
  return (
    <DataTable label={label}>
      <Table className={className}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th scope="col">{mots.entete}</Table.Th>
            {colonnes.map((col) => (
              <Table.Th scope="col" key={col.id}>
                {modifiable && col.renommable ? (
                  <Group gap="xs" wrap="nowrap">
                    <TextInput
                      size={taille}
                      aria-label={`Nom de ${mots.laColonne} « ${col.libelle} »`}
                      value={col.libelle}
                      onChange={(e) => onChange(renommer(contenu, 'acteurs', col.id, e.currentTarget.value))}
                    />
                    {col.retirable && (
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        aria-label={`Retirer ${mots.laColonne} « ${col.libelle} »`}
                        onClick={() => onChange(retirerActeur(contenu, col.id))}
                      >
                        ×
                      </ActionIcon>
                    )}
                  </Group>
                ) : modifiable && col.retirable ? (
                  <Group gap="xs" wrap="nowrap">
                    {col.libelle}
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      aria-label={`Retirer ${mots.laColonne} « ${col.libelle} » et ses lettres`}
                      onClick={() => onChange(retirerActeur(contenu, col.id))}
                    >
                      ×
                    </ActionIcon>
                  </Group>
                ) : (
                  col.libelle
                )}
              </Table.Th>
            ))}
            <Table.Th scope="col">Contrôle</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {contenu.activites.map((act, i) => {
            const controle = controles.get(act.id);
            return (
              <Table.Tr key={act.id}>
                <Table.Th scope="row">
                  {modifiable ? (
                    <Group gap={libellesSurPlusieursLignes ? '2xs' : 'xs'} wrap="nowrap">
                      {libellesSurPlusieursLignes ? (
                        <Textarea
                          size={taille}
                          autosize
                          minRows={1}
                          maxRows={4}
                          aria-label={`Nom de ${mots.laLigne} « ${act.libelle} »`}
                          value={act.libelle}
                          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                          onChange={(e) => onChange(renommer(contenu, 'activites', act.id, e.currentTarget.value))}
                        />
                      ) : (
                        <TextInput
                          size={taille}
                          aria-label={`Nom de ${mots.laLigne} « ${act.libelle} »`}
                          value={act.libelle}
                          onChange={(e) => onChange(renommer(contenu, 'activites', act.id, e.currentTarget.value))}
                        />
                      )}
                      <ActionIcon
                        variant="subtle"
                        disabled={i === 0}
                        aria-label={`Monter ${mots.laLigne} « ${act.libelle} »`}
                        onClick={() => onChange(deplacerActivite(contenu, act.id, -1))}
                      >
                        ↑
                      </ActionIcon>
                      <ActionIcon
                        variant="subtle"
                        disabled={i === contenu.activites.length - 1}
                        aria-label={`Descendre ${mots.laLigne} « ${act.libelle} »`}
                        onClick={() => onChange(deplacerActivite(contenu, act.id, 1))}
                      >
                        ↓
                      </ActionIcon>
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        aria-label={`Retirer ${mots.laLigne} « ${act.libelle} »`}
                        onClick={() => onChange(retirerActivite(contenu, act.id))}
                      >
                        ×
                      </ActionIcon>
                    </Group>
                  ) : (
                    act.libelle
                  )}
                </Table.Th>
                {colonnes.map((col) => {
                  const lettre = lettreRaci(contenu, act.id, col.id);
                  return (
                    <Table.Td key={col.id} data-lettre={(lettresEnPuces && lettre) || undefined}>
                      {modifiable ? (
                        <NativeSelect
                          size={taille}
                          aria-label={nomCaseRaci(act.libelle, col.libelle)}
                          data={col.retiree ? OPTIONS.filter((o) => o.value === AUCUNE || o.value === lettre) : OPTIONS}
                          value={lettre ?? AUCUNE}
                          onChange={(e) =>
                            onChange(
                              avecLettre(
                                contenu,
                                act.id,
                                col.id,
                                e.currentTarget.value === AUCUNE ? null : (e.currentTarget.value as LettreRaci),
                              ),
                            )
                          }
                        />
                      ) : lettresEnPuces ? (
                        <span
                          className="raci-puce"
                          data-lettre={lettre ?? undefined}
                          title={className === 'fsv-matrice' && lettre ? RACI_LETTRES_LIBELLES[lettre] : undefined}
                        >
                          {lettre ?? '—'}
                        </span>
                      ) : (
                        (lettre ?? '—')
                      )}
                    </Table.Td>
                  );
                })}
                <Table.Td
                  data-controle={
                    lettresEnPuces && controle ? (controle.ecarts.length ? 'a-revoir' : 'conforme') : undefined
                  }
                >
                  {controle && (
                    <StatusChip etat={controle.ecarts.length ? 'attention' : 'succes'}>
                      {libelleControleRaci(controle)}
                    </StatusChip>
                  )}
                </Table.Td>
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
    </DataTable>
  );
}

/** Section « Matrice RACI » de la fiche : lecture, création à partir du modèle, saisie, enregistrement et suppression. */
export function MatriceRaciFournisseur({
  fournisseurId,
  nomFournisseur,
  verre = false,
}: {
  fournisseurId: string;
  nomFournisseur: string;
  /** Fiche « Verre » : étiquette de section de la fiche, aide raccourcie, bouton de création au style secondaire. */
  verre?: boolean;
}) {
  const can = useCan(),
    qc = useQueryClient(),
    modifiable = can('fournisseurs', 'modifier'),
    supprimable = can('fournisseurs', 'supprimer'),
    [brouillon, setBrouillon] = useState<{ version: number; contenu: ContenuRaci } | null>(null),
    [erreur, setErreur] = useState<unknown>(null),
    [envoi, setEnvoi] = useState(false),
    // Style « Verre » : lecture « qui décide quoi » par défaut, grille de saisie à la demande.
    [saisie, setSaisie] = useState(false);
  const url = urlMatriceRaci(fournisseurId);
  const lue = useQuery({ queryKey: cle(fournisseurId), queryFn: () => get<MatriceRaciReponse>(url) });
  const matrice = lue.data?.matrice ?? null;
  const contenu: ContenuRaci | null =
    brouillon?.contenu ??
    (matrice ? { activites: matrice.activites, acteurs: matrice.acteurs, cases: matrice.cases } : null);
  /** Vrai si la matrice est enregistrée. */
  const enregistrer = async (c: ContenuRaci, version: number): Promise<boolean> => {
    setEnvoi(true);
    try {
      setErreur(null);
      const r = await api<MatriceRaciReponse>('PUT', url, {
        ifMatch: version,
        body: {
          activites: c.activites.map((a) => ({ ...a, libelle: nettoyerLibelleRaci(a.libelle) })),
          acteurs: c.acteurs.map((a) => ({ ...a, libelle: nettoyerLibelleRaci(a.libelle) })),
          cases: c.cases,
        },
      });
      qc.setQueryData(cle(fournisseurId), r);
      setBrouillon(null);
      return true;
    } catch (e) {
      setErreur(e);
      return false;
    } finally {
      setEnvoi(false);
    }
  };
  const supprimer = async () => {
    if (!matrice) return;
    try {
      setErreur(null);
      await api('DELETE', url, { ifMatch: matrice.version });
      setBrouillon(null);
      await qc.invalidateQueries({ queryKey: cle(fournisseurId) });
    } catch (e) {
      setErreur(e);
    }
  };
  const recharger = async () => {
    setBrouillon(null);
    setErreur(null);
    await qc.invalidateQueries({ queryKey: cle(fournisseurId) });
  };
  const modifier = (c: ContenuRaci) =>
    setBrouillon({ version: brouillon?.version ?? matrice?.version ?? 0, contenu: c });
  const conflit = erreur instanceof ApiError && erreur.status === 412;
  // Fiche « Verre » : le brouillon compte comme modification de la fiche et s'enregistre par le bouton du pied.
  useSignalerModification('raci', verre && modifiable && !!brouillon, {
    valide: !contenu || !libellesVides(contenu),
    enregistrer: () => (brouillon ? enregistrer(brouillon.contenu, brouillon.version) : Promise.resolve(true)),
  });
  const [lectureListe, setLectureListe] = useState<boolean | null>(null);
  const colonnes = contenu ? colonnesGrilleFournisseur(contenu, nomFournisseur) : [];
  const parActivite = lectureListe ?? colonnes.length > 6;
  return (
    <Stack gap="sm">
      {verre ? (
        /* Bascule lecture / saisie à côté du titre : visible sans faire défiler l'onglet. */
        <div className="fsv-section__entete">
          {/* Aide courte du terme (critique de la fiche, lot 2, constat F24). */}
          <TitreAide
            titre={
              <h3 className="fsv-etiquette" data-fiche-section="Matrice RACI">
                Matrice RACI
              </h3>
            }
            libelle="Qu’est-ce que la matrice RACI ?"
          >
            {AIDES_FICHE_FOURNISSEUR.raci}
          </TitreAide>
          <Group gap="xs">
            {contenu && !saisie && (
              <Button variant="default" className="fsv-action" onClick={() => setLectureListe(!parActivite)}>
                {parActivite ? 'Vue matricielle' : 'Vue par activité'}
              </Button>
            )}
            {modifiable && contenu && (
              <Button variant="default" className="fsv-action" onClick={() => setSaisie((x) => !x)}>
                {saisie ? 'Revenir à la lecture' : 'Modifier la matrice'}
              </Button>
            )}
          </Group>
        </div>
      ) : (
        <Text className="texte-titre" data-fiche-section="Matrice RACI">
          Matrice RACI
        </Text>
      )}
      <ErrorAlert error={erreur ?? lue.error} />
      {conflit && (
        <Group>
          <Button variant="default" onClick={recharger}>
            Recharger la matrice enregistrée
          </Button>
        </Group>
      )}
      {lue.isPending ? (
        <Text size="sm">Chargement de la matrice…</Text>
      ) : !contenu ? (
        <Stack gap="xs">
          <Text size="sm">
            Aucune matrice RACI pour ce fournisseur.
            {modifiable &&
              (verre
                ? ' Créer la matrice RACI part d’un modèle de sept activités, modifiable ensuite.'
                : ' « Créer la matrice RACI » part du modèle (sept activités ; le fournisseur, RSSI, DSI et Référent métier), modifiable ensuite.')}
          </Text>
          {modifiable && (
            <Group>
              <Button
                loading={envoi}
                variant={verre ? 'default' : undefined}
                className={verre ? 'fsv-action' : undefined}
                onClick={async () => {
                  // Création immédiate, annoncée en style « Verre » (lot 1).
                  if ((await enregistrer(matriceRaciModele(), 0)) && verre)
                    notifications.show({ color: 'teal', message: 'Matrice RACI créée.' });
                }}
              >
                Créer la matrice RACI
              </Button>
            </Group>
          )}
        </Stack>
      ) : verre ? (
        <>
          <LegendeRaciVisuelle libelles={RACI_LETTRES_LIBELLES} />
          {modifiable && saisie ? (
            <CadreDefilementRaci>
              <TableauRaci
                contenu={contenu}
                nomFournisseur={nomFournisseur}
                modifiable
                onChange={modifier}
                libellesSurPlusieursLignes
              />
            </CadreDefilementRaci>
          ) : !parActivite ? (
            <CadreDefilementRaci>
              <GrilleRaci
                label={`Matrice RACI de ${nomFournisseur}`}
                contenu={contenu}
                colonnes={colonnes}
                controles={controleRaci(contenu)}
                modifiable={false}
                onChange={modifier}
                lettresEnPuces
                className="fsv-matrice"
              />
            </CadreDefilementRaci>
          ) : (
            <LectureRaci
              label={`Qui décide quoi chez ${nomFournisseur}, par activité`}
              contenu={contenu}
              colonnes={colonnes}
              controles={controleRaci(contenu)}
            />
          )}
          <ResumeControleRaci contenu={contenu} />
          {modifiable && (saisie || brouillon || (supprimable && matrice)) && (
            <div className="fsv-section__entete">
              <Group gap="xs">
                {saisie && (
                  <>
                    <Button
                      variant="default"
                      className="fsv-action"
                      disabled={!peutAjouterActeur(contenu)}
                      onClick={() => modifier(ajouterActeur(contenu))}
                    >
                      Ajouter un acteur
                    </Button>
                    <Button
                      variant="default"
                      className="fsv-action"
                      disabled={!peutAjouterActivite(contenu)}
                      onClick={() => modifier(ajouterActivite(contenu))}
                    >
                      Ajouter une activité
                    </Button>
                  </>
                )}
              </Group>
              <Group gap="xs">
                {brouillon && (
                  <Button variant="default" className="fsv-action" onClick={() => setBrouillon(null)}>
                    Annuler les modifications
                  </Button>
                )}
                {supprimable && matrice && (
                  <ConfirmButton
                    variant="subtle"
                    message={`Supprimer la matrice RACI de ${nomFournisseur} ? Ses activités, ses acteurs et ses lettres seront effacés.`}
                    onConfirm={supprimer}
                  >
                    Supprimer la matrice
                  </ConfirmButton>
                )}
              </Group>
            </div>
          )}
          {modifiable && (
            <p className="fsv-texte fsv-texte--discret">
              Les modifications de la matrice s’enregistrent avec la fiche (« Enregistrer la fiche », en bas de la
              fenêtre) ; sa suppression est immédiate.
            </p>
          )}
          {modifiable && libellesVides(contenu) && (
            <Text size="sm" c="red">
              Chaque activité et chaque acteur doit avoir un nom.
            </Text>
          )}
        </>
      ) : (
        <>
          <LegendeRaci />
          <TableauRaci contenu={contenu} nomFournisseur={nomFournisseur} modifiable={modifiable} onChange={modifier} />
          <ResumeControleRaci contenu={contenu} />
          {modifiable && (
            <Group justify="space-between">
              <Group>
                <Button
                  variant="default"
                  disabled={!peutAjouterActeur(contenu)}
                  onClick={() => modifier(ajouterActeur(contenu))}
                >
                  Ajouter un acteur
                </Button>
                <Button
                  variant="default"
                  disabled={!peutAjouterActivite(contenu)}
                  onClick={() => modifier(ajouterActivite(contenu))}
                >
                  Ajouter une activité
                </Button>
              </Group>
              <Group>
                {supprimable && matrice && (
                  <ConfirmButton
                    variant="subtle"
                    message={`Supprimer la matrice RACI de ${nomFournisseur} ? Ses activités, ses acteurs et ses lettres seront effacés.`}
                    onConfirm={supprimer}
                  >
                    Supprimer la matrice
                  </ConfirmButton>
                )}
                {brouillon && (
                  <Button variant="default" onClick={() => setBrouillon(null)}>
                    Annuler les modifications
                  </Button>
                )}
                <Button
                  loading={envoi}
                  disabled={!brouillon || libellesVides(contenu)}
                  onClick={() => brouillon && enregistrer(brouillon.contenu, brouillon.version)}
                >
                  Enregistrer la matrice RACI
                </Button>
              </Group>
            </Group>
          )}
          {modifiable && libellesVides(contenu) && (
            <Text size="sm" c="red">
              Chaque activité et chaque acteur doit avoir un nom.
            </Text>
          )}
        </>
      )}
    </Stack>
  );
}
