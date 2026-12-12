import { BarreFiltres } from '../components/BarreFiltres';
import { Surligne } from '../components/BarreOutils';
import { compterPuces, correspond } from '../components/recherche-liste';
/* Couverture d'un référentiel dans le périmètre (ADR 0031, 0041 et 0089) : l'état de chaque exigence — applicabilité, mise en
   œuvre, test d'efficacité, validation métier — et les mesures qui la portent. Les états décrivent ce qui est établi dans le
   périmètre ; ils ne constituent ni un taux de conformité ni une preuve de conformité. Affichée dans la page « Bibliothèque de
   référentiels » : résumé d'états (EtatsCouverture) et détail exigence par exigence (DetailExigences). */
import { Alert, Button, Card, Group, Modal, Select, Stack, Table, Text, Textarea, TextInput } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  APPLICABILITES,
  ETATS_EXIGENCE,
  LIBELLES_APPLICABILITE,
  LIBELLES_ETAT,
  LIBELLES_MISE_EN_OEUVRE,
  LIBELLES_RESULTAT_TEST,
  MISES_EN_OEUVRE,
  RESULTATS_TEST,
  exigenceConforme,
  incoherencesEvaluation,
  type Applicabilite,
  type EtatExigence,
  type EvaluationExigence,
  type MiseEnOeuvre,
  type ResultatTest,
  type SyntheseEtats,
  pluriel,
  accord,
} from '@suivi/shared';
import { DataTable, StatusChip, type Etat } from '@suivi/ui';
import { api, get } from '../api';
import { ErrorAlert } from '../components/common';
import { useCan } from '../session';
import { PlanEcarts } from './PlanEcarts';

export interface CouvertureReferentiel {
  frameworkId: string;
  /** Identifiant du référentiel de la bibliothèque dont la copie est appliquée (clé de lien avec la carte). */
  identifier: string;
  name: string;
  version: number;
  requirements: number;
  covered: number;
  uncovered: number;
  etats: SyntheseEtats & { applicables: number; aDeterminer: number; obligatoiresNonConformes: number };
}
interface Detail {
  id: string;
  title: string;
  status: 'covered' | 'uncovered';
  measures: { ref: string; name: string }[];
  evaluation: (EvaluationExigence & { frameworkVersion: number }) | null;
  etat: EtatExigence;
  /** Exigence obligatoire (clauses 4 à 10 de l'ISO/IEC 27001) : jamais excluable. */
  obligatoire: boolean;
  /** Une exclusion enregistrée avant l'interdiction : à corriger. */
  exclusionIllicite: boolean;
  sansMesure: boolean;
}
const COULEUR_ETAT: Record<EtatExigence, Etat> = {
  non_implemente: 'neutre',
  partiel: 'attention',
  implemente: 'info',
  teste: 'info',
  valide_metier: 'succes',
  non_applicable: 'neutre',
};
const ETATS_LIEN: Record<Detail['status'], string> = {
  covered: 'Mesure reliée',
  uncovered: 'Aucune mesure reliée',
};

interface Formulaire {
  applicability: Applicabilite;
  justification: string;
  implementation: MiseEnOeuvre;
  implementationNote: string;
  testedAt: string;
  testResult: ResultatTest | null;
  testNote: string;
  testRef: string;
  validatedAt: string;
  validationNote: string;
  reason: string;
}
const depuis = (e: Detail['evaluation'], obligatoire: boolean): Formulaire => ({
  applicability: obligatoire && e?.applicability !== 'applicable' ? 'applicable' : (e?.applicability ?? 'a_determiner'),
  justification: e?.justification ?? '',
  implementation: e?.implementation ?? 'aucune',
  implementationNote: e?.implementationNote ?? '',
  testedAt: e?.testedAt ?? '',
  testResult: e?.testResult ?? null,
  testNote: e?.testNote ?? '',
  testRef: e?.testRef ?? '',
  validatedAt: e?.validatedAt ?? '',
  validationNote: e?.validationNote ?? '',
  reason: '',
});

function Evaluation({
  smsi,
  frameworkId,
  ligne,
  onClose,
}: {
  smsi: string;
  frameworkId: string;
  ligne: Detail;
  onClose: () => void;
}) {
  const can = useCan(),
    qc = useQueryClient(),
    peutValider = can('pilotage', 'administrer'),
    [f, setF] = useState<Formulaire>(depuis(ligne.evaluation, ligne.obligatoire)),
    [erreur, setErreur] = useState<unknown>(null),
    [envoi, setEnvoi] = useState(false);
  const historique = useQuery({
    queryKey: ['grc', smsi, 'evaluations', frameworkId, ligne.id],
    queryFn: () =>
      get<(EvaluationExigence & { etat: EtatExigence })[]>(
        `/api/grc/${smsi}/exigences/${frameworkId}/${encodeURIComponent(ligne.id)}/evaluations`,
      ),
  });
  const corps = {
    applicability: f.applicability,
    justification: f.justification,
    implementation: f.implementation,
    implementationNote: f.implementationNote,
    testedAt: f.testedAt || null,
    testResult: f.testResult,
    testNote: f.testNote,
    testRef: f.testRef,
    validatedAt: f.validatedAt || null,
    validationNote: f.validationNote,
  };
  const problemes = incoherencesEvaluation(corps);
  const maj = <K extends keyof Formulaire>(k: K, v: Formulaire[K]) => setF((x) => ({ ...x, [k]: v }));
  const enregistrer = async () => {
    setEnvoi(true);
    try {
      setErreur(null);
      await api('POST', `/api/grc/${smsi}/exigences/${frameworkId}/${encodeURIComponent(ligne.id)}/evaluations`, {
        body: { ...corps, reason: f.reason, confirm: 'EVALUER' },
        ifMatch: ligne.evaluation?.version ?? 0,
      });
      await qc.invalidateQueries({ queryKey: ['grc', smsi, 'couverture'] });
      await qc.invalidateQueries({ queryKey: ['grc', smsi, 'evaluations', frameworkId, ligne.id] });
      onClose();
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <Stack>
      <ErrorAlert error={erreur} />
      <Text size="sm">{ligne.title}</Text>
      <Select
        label="Applicabilité"
        allowDeselect={false}
        description={
          ligne.obligatoire
            ? 'Exigence obligatoire (ISO/IEC 27001, clauses 4 à 10) : elle ne peut pas être exclue.'
            : undefined
        }
        data={APPLICABILITES.filter((a) => !(ligne.obligatoire && a === 'exclue')).map((a) => ({
          value: a,
          label: LIBELLES_APPLICABILITE[a],
        }))}
        value={f.applicability}
        onChange={(v) => v && maj('applicability', v as Applicabilite)}
      />
      {f.applicability === 'exclue' && (
        <Textarea
          label="Justification de l’exclusion"
          required
          autosize
          minRows={2}
          value={f.justification}
          onChange={(e) => maj('justification', e.currentTarget.value)}
        />
      )}
      <Select
        label="Mise en œuvre"
        allowDeselect={false}
        data={MISES_EN_OEUVRE.map((a) => ({ value: a, label: LIBELLES_MISE_EN_OEUVRE[a] }))}
        value={f.implementation}
        onChange={(v) => v && maj('implementation', v as MiseEnOeuvre)}
      />
      <Textarea
        label="Note sur la mise en œuvre"
        autosize
        minRows={2}
        value={f.implementationNote}
        onChange={(e) => maj('implementationNote', e.currentTarget.value)}
      />
      <Group grow align="flex-end">
        <TextInput
          type="date"
          label="Date du test d’efficacité"
          value={f.testedAt}
          onChange={(e) => maj('testedAt', e.currentTarget.value)}
        />
        <Select
          label="Résultat du test"
          clearable
          data={RESULTATS_TEST.map((a) => ({ value: a, label: LIBELLES_RESULTAT_TEST[a] }))}
          value={f.testResult}
          onChange={(v) => maj('testResult', (v as ResultatTest | null) ?? null)}
        />
      </Group>
      <TextInput
        label="Référence de la preuve du test"
        description="Document, rapport ou lien : texte libre."
        value={f.testRef}
        onChange={(e) => maj('testRef', e.currentTarget.value)}
      />
      <Textarea
        label="Note sur le test"
        autosize
        minRows={2}
        value={f.testNote}
        onChange={(e) => maj('testNote', e.currentTarget.value)}
      />
      <TextInput
        type="date"
        label="Date de validation métier"
        description={
          peutValider
            ? 'Décision de pilotage : suppose une exigence applicable, complètement mise en œuvre et testée conforme.'
            : 'Réservée à l’administration du Pilotage.'
        }
        disabled={!peutValider}
        value={f.validatedAt}
        onChange={(e) => maj('validatedAt', e.currentTarget.value)}
      />
      {f.validatedAt && (
        <Textarea
          label="Note de validation"
          autosize
          minRows={2}
          value={f.validationNote}
          onChange={(e) => maj('validationNote', e.currentTarget.value)}
        />
      )}
      {problemes.length > 0 && (
        <Alert color="orange" role="alert">
          {problemes.map((p) => (
            <Text key={p} size="sm">
              {p}
            </Text>
          ))}
        </Alert>
      )}
      <TextInput
        label="Motif de cette version"
        required
        value={f.reason}
        onChange={(e) => maj('reason', e.currentTarget.value)}
      />
      <Group justify="flex-end">
        <Button variant="default" onClick={onClose}>
          Annuler
        </Button>
        <Button loading={envoi} disabled={problemes.length > 0 || !f.reason.trim()} onClick={enregistrer}>
          Enregistrer une nouvelle version
        </Button>
      </Group>
      <Text className="texte-titre">Historique des versions</Text>
      <ErrorAlert error={historique.error} />
      {historique.data && !historique.data.length && <Text size="sm">Aucune évaluation enregistrée.</Text>}
      {(historique.data ?? []).map((h) => (
        <Text key={h.version} size="sm">
          v{h.version} · {LIBELLES_ETAT[h.etat]} · {h.createdBy} · {String(h.createdAt).slice(0, 10)} — {h.reason}
        </Text>
      ))}
    </Stack>
  );
}

const COULEURS_BARRE: Record<EtatExigence, string> = {
  non_implemente: 'couv-barre-rouge',
  partiel: 'couv-barre-orange',
  implemente: 'couv-barre-bleu',
  teste: 'couv-barre-teal',
  valide_metier: 'couv-barre-vert',
  non_applicable: 'couv-barre-gris',
};

/** Barre des états des exigences d'un référentiel : SVG (aucun style en ligne, CSP stricte), une part par état non vide. */
function BarreEtats({ etats }: { etats: CouvertureReferentiel['etats'] }) {
  const total = ETATS_EXIGENCE.reduce((n, e) => n + etats[e], 0);
  if (!total) return null;
  let x = 0;
  return (
    <svg
      className="couv-barre"
      viewBox="0 0 100 3"
      preserveAspectRatio="none"
      role="img"
      aria-label={ETATS_EXIGENCE.map((e) => `${etats[e]} ${LIBELLES_ETAT[e].toLowerCase()}`).join(', ')}
    >
      {ETATS_EXIGENCE.filter((e) => etats[e] > 0).map((e) => {
        const largeur = (etats[e] / total) * 100;
        const rect = <rect key={e} className={COULEURS_BARRE[e]} x={x} y={0} width={largeur} height={3} />;
        x += largeur;
        return rect;
      })}
    </svg>
  );
}

/** Résumé d'un référentiel dans le périmètre : alertes de clauses, barre et états des exigences, mesures reliées. */
export function EtatsCouverture({ f }: { f: CouvertureReferentiel }) {
  return (
    <Stack gap="xs">
      <Text size="xs" c="dimmed">
        Version active v{f.version} · {pluriel(f.etats.applicables, 'applicable')} ou à déterminer
      </Text>
      <BarreEtats etats={f.etats} />
      <Group gap="xs">
        {ETATS_EXIGENCE.map((e) => (
          <StatusChip key={e} etat={COULEUR_ETAT[e]}>
            {f.etats[e]} · {LIBELLES_ETAT[e]}
          </StatusChip>
        ))}
      </Group>
      <Group gap="xs">
        <StatusChip etat="succes">{f.covered} avec mesure reliée</StatusChip>
        <StatusChip etat="neutre">{f.uncovered} sans mesure reliée</StatusChip>
      </Group>
      {f.etats.obligatoiresNonConformes > 0 && (
        <Alert color="red" role="alert">
          {pluriel(f.etats.obligatoiresNonConformes, 'clause obligatoire', 'clauses obligatoires')} (4 à 10) pas encore{' '}
          {accord(f.etats.obligatoiresNonConformes, 'conforme')}. Une clause est conforme quand sa mise en œuvre est
          complète et son test d’efficacité conforme ; elle ne peut pas être exclue.
        </Alert>
      )}
      {f.etats.aDeterminer > 0 && (
        <Alert color="orange" role="alert">
          {pluriel(f.etats.aDeterminer, 'exigence')} à déterminer : {accord(f.etats.aDeterminer, 'son', 'leur')}{' '}
          applicabilité n’a pas encore été tranchée. À revoir : chaque exigence doit être déclarée applicable ou exclue
          (avec justification).
        </Alert>
      )}
    </Stack>
  );
}

/** Détail exigence par exigence d'un référentiel dans le périmètre : évaluation, plan d'action des écarts. */
export function DetailExigences({
  smsi,
  frameworkId,
  nom,
  onClose,
}: {
  smsi: string;
  frameworkId: string;
  nom: string;
  onClose: () => void;
}) {
  const can = useCan(),
    [filtre, setFiltre] = useState<string | null>(null),
    [recherche, setRecherche] = useState(''),
    [ouverte, setOuverte] = useState<Detail | null>(null),
    [plan, setPlan] = useState(false);
  const q = useQuery({
    queryKey: ['grc', smsi, 'couverture', frameworkId],
    queryFn: () =>
      get<{ frameworks: CouvertureReferentiel[]; detail: Detail[] | null }>(
        `/api/grc/${smsi}/couverture?frameworkId=${frameworkId}`,
      ),
  });
  // Recherche et filtres des listes (refonte Verre, 27/11/2026) : recherche dans le numéro, l'intitulé et les mesures
  // reliées ; état en puces avec leur nombre.
  const toutes = q.data?.detail ?? [];
  const lignes = toutes.filter(
    (r) =>
      (!filtre || r.etat === filtre) &&
      correspond([r.id, r.title, ...r.measures.flatMap((m) => [m.ref, m.name])], recherche),
  );
  return (
    <Card withBorder id="couverture-detail">
      <Stack>
        <Group justify="space-between">
          <Text className="texte-titre">Exigences de {nom} dans le périmètre</Text>
          <Button variant="default" onClick={onClose}>
            Fermer le détail
          </Button>
        </Group>
        <Alert>
          L’état d’une exigence se déduit de son évaluation dans ce périmètre : mise en œuvre, test d’efficacité puis
          validation métier. Une mesure ou une preuve partagée avec un autre référentiel ne rend jamais une exigence «
          testée » ou « validée » : chaque exigence s’évalue pour elle-même. Ces états aident à piloter : ils ne
          constituent ni un taux de conformité ni une preuve de conformité à un référentiel.
        </Alert>
        <ErrorAlert error={q.error} />
        <BarreFiltres
          label="Couverture des exigences"
          total={q.isPending ? 0 : toutes.length}
          affiches={lignes.length}
          puces={[
            {
              cle: 'etat',
              libelle: 'État',
              valeur: filtre,
              options: compterPuces(toutes, (r) => r.etat, {
                ordre: ETATS_EXIGENCE,
                libelle: (v) => LIBELLES_ETAT[v as EtatExigence] ?? v,
              }),
              onChange: setFiltre,
            },
          ]}
        >
          {can('ecarts', 'modifier') && (
            <Button variant="default" onClick={() => setPlan(true)}>
              Créer le plan d’action des écarts
            </Button>
          )}
          <TextInput
            label="Rechercher dans les exigences"
            placeholder="Numéro, intitulé, mesure…"
            value={recherche}
            onChange={(e) => setRecherche(e.currentTarget.value)}
          />
        </BarreFiltres>
        {q.data?.detail && (
          <DataTable label="Exigences du référentiel, défilement horizontal possible">
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Exigence</Table.Th>
                  <Table.Th>Applicabilité</Table.Th>
                  <Table.Th>État</Table.Th>
                  <Table.Th>Mesures reliées</Table.Th>
                  <Table.Th>Dernière évaluation</Table.Th>
                  <Table.Th>Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {lignes.map((r) => (
                  <Table.Tr key={r.id}>
                    <Table.Td>
                      <b>{r.id}</b> · <Surligne texte={r.title} recherche={recherche} />
                    </Table.Td>
                    <Table.Td>
                      {r.obligatoire ? (
                        'Applicable (obligatoire)'
                      ) : (r.evaluation?.applicability ?? 'a_determiner') === 'a_determiner' ? (
                        <StatusChip etat="attention">À déterminer : à revoir</StatusChip>
                      ) : (
                        LIBELLES_APPLICABILITE[r.evaluation!.applicability]
                      )}
                      {r.exclusionIllicite && <StatusChip etat="erreur">Exclusion non permise</StatusChip>}
                      {r.obligatoire &&
                        (exigenceConforme(r.etat) ? (
                          <StatusChip etat="succes">Clause conforme</StatusChip>
                        ) : (
                          <StatusChip etat={r.evaluation?.testResult === 'non_conforme' ? 'erreur' : 'attention'}>
                            Clause pas encore conforme
                          </StatusChip>
                        ))}
                    </Table.Td>
                    <Table.Td>
                      <StatusChip etat={COULEUR_ETAT[r.etat]}>{LIBELLES_ETAT[r.etat]}</StatusChip>
                      {r.evaluation?.testResult === 'non_conforme' && (
                        <StatusChip etat="erreur">Test non conforme</StatusChip>
                      )}
                      {r.sansMesure && <StatusChip etat="attention">Aucune mesure reliée</StatusChip>}
                    </Table.Td>
                    <Table.Td>{r.measures.map((m) => m.name || m.ref).join(', ') || ETATS_LIEN[r.status]}</Table.Td>
                    <Table.Td>
                      {r.evaluation
                        ? `v${r.evaluation.version} · ${r.evaluation.createdBy} · ${String(r.evaluation.createdAt).slice(0, 10)}`
                        : '—'}
                    </Table.Td>
                    <Table.Td>
                      {can('conformite', 'lire') && (
                        <Button
                          size="xs"
                          variant="default"
                          aria-label={`${can('conformite', 'modifier') ? 'Évaluer' : 'Consulter'} l’exigence ${r.id}`}
                          onClick={() => setOuverte(r)}
                        >
                          {can('conformite', 'modifier') ? 'Évaluer' : 'Historique'}
                        </Button>
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </DataTable>
        )}
        {plan && <PlanEcarts smsi={smsi} frameworkId={frameworkId} onClose={() => setPlan(false)} />}
        <Modal
          opened={!!ouverte}
          onClose={() => setOuverte(null)}
          size="lg"
          title={ouverte ? `Évaluation de l’exigence ${ouverte.id}` : ''}
        >
          {ouverte && (
            <Evaluation
              key={ouverte.id}
              smsi={smsi}
              frameworkId={frameworkId}
              ligne={ouverte}
              onClose={() => setOuverte(null)}
            />
          )}
        </Modal>
      </Stack>
    </Card>
  );
}
