/* Validation d'une occurrence de tâche récurrente : OK, KO ou NA avec compte rendu et référence de preuve, journal
   immuable, réouverture motivée (migration 030). Chaque commande porte un identifiant de requête : un double clic ou un
   rejeu réseau n'enregistre rien de plus. */
import { Badge, Button, Checkbox, Group, Select, Stack, Table, Text, Textarea, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import {
  fenetreOccurrence,
  RESULTAT_LABELS,
  RESULTATS_VALIDATION,
  lireMetrique,
  type EtatValidation,
  type GrcObject,
  type MetriqueAttendue,
  type SeriesData,
  type ValidationDto,
} from '@suivi/shared';
import { DataTable } from '@suivi/ui';
import { api, get } from '../api';
import { ErrorAlert, fmtDate } from '../components/common';
import type { AccesElement } from './Contribution';
import { actualiserObjectifsEtProcessus } from '../processus/actualisation';
import { listeCourante } from './liste-courante';

const ETAT_LABELS: Record<EtatValidation, string> = {
  ouverte: 'À valider',
  validee: 'Validée',
  rouverte: 'Rouverte, à valider',
};
const RESULTAT_OPTIONS = RESULTATS_VALIDATION.map((r) => ({ value: r, label: RESULTAT_LABELS[r] }));

const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'UTC' });

/** Fenêtre de réalisation de l'occurrence, calculée par le même moteur que le serveur (qui reste seul juge). */
function useFenetre(smsi: string, object: GrcObject) {
  const serie = useQuery({
    queryKey: ['grc', smsi, 'serie', object.data.seriesId],
    queryFn: () => get<GrcObject>(`/api/grc/${smsi}/objects/${String(object.data.seriesId)}`),
  });
  const dueAt = typeof object.data.dueAt === 'string' ? object.data.dueAt : null;
  const recurrence = (serie.data?.data as Partial<SeriesData> | undefined)?.recurrence;
  if (!recurrence?.window || !dueAt) return null;
  const f = fenetreOccurrence(recurrence, dueAt);
  const texte =
    f.etat === 'a_venir'
      ? `Fenêtre de réalisation : ouvre le ${dateFr(f.ouvreLe!)}`
      : f.etat === 'fermee'
        ? `Fenêtre de réalisation : fermée depuis le ${dateFr(f.fermeLe!)}`
        : `Fenêtre de réalisation : ouverte jusqu’au ${dateFr(f.fermeLe!)}`;
  return { etat: f.etat, texte };
}
function EtatFenetre({ fenetre }: { fenetre: { etat: string; texte: string } | null }) {
  if (!fenetre) return null;
  return (
    <Badge variant="light" color={fenetre.etat === 'ouverte' ? 'teal' : 'orange'} aria-label={fenetre.texte}>
      {fenetre.texte}
    </Badge>
  );
}

/** Sélecteur de preuve : versions de documents et fiches de preuve que la personne peut lire (recherche côté serveur). */
export function SelecteurPreuve({
  smsi,
  value,
  onChange,
}: {
  smsi: string;
  value: string;
  onChange: (ref: string) => void;
}) {
  const [recherche, setRecherche] = useState('');
  const q = useQuery({
    queryKey: ['grc', smsi, 'sources', 'preuves', recherche],
    queryFn: () =>
      get<{ items: { ref: string; name: string }[] }>(
        `/api/grc/${smsi}/sources?search=${encodeURIComponent(recherche)}&cibles=${encodeURIComponent('document,object:evidence')}`,
      ),
  });
  const options = (q.data?.items ?? []).map((i) => ({ value: i.ref, label: i.name }));
  if (value && !options.some((o) => o.value === value)) options.push({ value, label: 'Preuve choisie' });
  return (
    <Select
      label="Preuve"
      description="Version d’un document ou fiche de preuve que vous pouvez consulter ; facultative."
      placeholder="Rechercher un document…"
      searchable
      clearable
      data={options}
      value={value || null}
      onChange={(v) => onChange(v ?? '')}
      onSearchChange={setRecherche}
      filter={({ options: o }) => o}
      nothingFoundMessage="Aucune preuve accessible ne correspond."
    />
  );
}

/** Métriques de la tâche récurrente (ADR 0123) : une valeur par métrique, exigée pour la déclarer réalisée. */
export function MetriquesValidation({
  metriques,
  valeurs,
  onChange,
}: {
  metriques: MetriqueAttendue[];
  valeurs: Record<string, string>;
  onChange: (id: string, valeur: string) => void;
}) {
  if (!metriques.length) return null;
  return (
    <Stack gap="xs" role="group" aria-label="Métriques à renseigner">
      <Text className="texte-titre">Métriques à renseigner</Text>
      <Text size="sm" c="dimmed">
        Ces valeurs alimentent les objectifs et les tableaux de bord, à la date du jour.
      </Text>
      <div className="metriques-validation">
        {metriques.map((m) => {
          const saisie = valeurs[m.id] ?? '';
          return (
            <TextInput
              key={m.id}
              label={m.nom}
              description={[
                m.cible ? `Cible ${m.cible}` : 'Cible à définir',
                m.derniere
                  ? `dernière valeur ${m.derniere.valeur}${m.derniere.date ? ` le ${dateFr(m.derniere.date)}` : ''}`
                  : 'jamais mesurée',
              ].join(' · ')}
              descriptionProps={{ 'data-aide-permanente': true }}
              required
              maxLength={120}
              inputMode={m.nombre ? 'decimal' : undefined}
              value={saisie}
              error={saisie.trim() ? erreurMetrique(m, saisie) : undefined}
              onChange={(e) => onChange(m.id, e.currentTarget.value)}
            />
          );
        })}
      </div>
    </Stack>
  );
}
/** Même lecture que le serveur, qui reste seul juge. */
export function erreurMetrique(m: MetriqueAttendue, saisie: string): string | undefined {
  const lu = lireMetrique({ dir: m.nombre ? '≤' : m.cible.startsWith('=') ? '=' : '' }, saisie);
  return 'erreur' in lu ? lu.erreur : undefined;
}

export function ValidationOccurrence({
  smsi,
  object,
  acces,
  onOpenObject,
  onEnregistre,
}: {
  smsi: string;
  object: GrcObject;
  acces: AccesElement;
  /** Ouvre une autre fiche : sert à enchaîner sur l'occurrence suivante. */
  onOpenObject?: (o: GrcObject) => void;
  /** Appelé après chaque enregistrement réussi (validation ou réouverture), par exemple pour rafraîchir une Timeline. */
  onEnregistre?: () => void;
}) {
  const qc = useQueryClient();
  const cle = ['validations', object.id];
  const journal = useQuery({
    queryKey: cle,
    queryFn: () =>
      get<{ etat: EtatValidation; metriques?: MetriqueAttendue[]; items: ValidationDto[] }>(
        `/api/grc/${smsi}/objects/${object.id}/validations`,
      ),
  });
  const fenetre = useFenetre(smsi, object);
  const [resultat, setResultat] = useState<string | null>('ok');
  const [commentaire, setCommentaire] = useState('');
  const [preuve, setPreuve] = useState('');
  const [motif, setMotif] = useState('');
  const [valeurs, setValeurs] = useState<Record<string, string>>({});
  const [erreur, setErreur] = useState<unknown>(null);
  const [envoi, setEnvoi] = useState(false);
  // Un identifiant par intention : il ne change qu'après un succès, pour qu'un rejeu ne duplique rien.
  const requete = useRef(crypto.randomUUID());
  const etat = journal.data?.etat ?? 'ouverte';
  // Enchaînement : après un succès, ouvre l'occurrence suivante éligible (préférence de la personne, jamais imposée).
  const [enchainer, setEnchainer] = useState(() => {
    try {
      return localStorage.getItem('validation-enchainer') === '1';
    } catch {
      return false;
    }
  });
  const suivante = async () => {
    setErreur(null);
    try {
      // La liste courante de la personne (filtres compris) prime quand elle contient cette occurrence ; sinon, la série.
      const liste = listeCourante();
      const r = await get<{ occurrence: { actionId: string } | null }>(
        liste.includes(object.id)
          ? `/api/grc/${smsi}/occurrences/prochaine?apres=${object.id}&liste=${liste.join(',')}`
          : `/api/grc/${smsi}/series/${String(object.data.seriesId)}/prochaine?apres=${object.id}`,
      );
      if (!r.occurrence) {
        notifications.show({ color: 'gray', message: 'Aucune autre occurrence à traiter pour le moment.' });
        return;
      }
      onOpenObject?.(await get<GrcObject>(`/api/grc/${smsi}/objects/${r.occurrence.actionId}`));
    } catch (e) {
      setErreur(e);
    }
  };
  const metriques = resultat === 'ok' ? (journal.data?.metriques ?? []) : [];
  const mesurees = metriques.every((m) => valeurs[m.id]?.trim() && !erreurMetrique(m, valeurs[m.id]!));
  const avecMesures = !!journal.data?.items.some((l) => l.mesures?.length);
  const justifie = resultat === 'ok' || commentaire.trim().length >= 10;
  const envoyer = async (chemin: string, body: Record<string, unknown>, message: string) => {
    setEnvoi(true);
    setErreur(null);
    try {
      await api('POST', `/api/grc/${smsi}/objects/${object.id}/validations${chemin}`, { body });
      requete.current = crypto.randomUUID();
      setCommentaire('');
      setPreuve('');
      setMotif('');
      setValeurs({});
      if (chemin === '' && metriques.length) {
        await qc.invalidateQueries({ queryKey: ['grc', smsi] });
        await actualiserObjectifsEtProcessus(qc, smsi);
      }
      await qc.invalidateQueries({ queryKey: cle });
      onEnregistre?.();
      notifications.show({ color: 'teal', message });
      if (enchainer && chemin === '' && onOpenObject) await suivante();
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <Stack gap="xs" role="group" aria-label="Validation de l’occurrence">
      <Group gap="xs">
        <Text className="texte-titre">Validation de l’occurrence</Text>
        <Badge variant="light" color={etat === 'validee' ? 'teal' : 'gray'}>
          {ETAT_LABELS[etat]}
        </Badge>
      </Group>
      <EtatFenetre fenetre={fenetre} />
      <ErrorAlert error={erreur ?? journal.error} />
      {etat === 'validee' && onOpenObject && (
        <Button variant="default" onClick={() => void suivante()}>
          Occurrence suivante
        </Button>
      )}
      {etat !== 'validee' && acces.peut.contribuer && onOpenObject && (
        <Checkbox
          label="Passer automatiquement à l’occurrence suivante après la validation"
          checked={enchainer}
          onChange={(e) => {
            setEnchainer(e.currentTarget.checked);
            try {
              localStorage.setItem('validation-enchainer', e.currentTarget.checked ? '1' : '0');
            } catch {
              /* préférence facultative */
            }
          }}
        />
      )}
      {etat !== 'validee' && acces.peut.contribuer && (
        <Stack gap="xs">
          <Select
            label="Résultat"
            allowDeselect={false}
            data={RESULTAT_OPTIONS}
            value={resultat}
            onChange={setResultat}
          />
          <MetriquesValidation
            metriques={metriques}
            valeurs={valeurs}
            onChange={(id, v) => setValeurs((old) => ({ ...old, [id]: v }))}
          />
          <Textarea
            label="Compte rendu"
            description={
              resultat === 'ok'
                ? 'Facultatif.'
                : '10 caractères au moins pour un résultat « Non réalisée » ou « Non applicable ».'
            }
            autosize
            minRows={2}
            value={commentaire}
            onChange={(e) => setCommentaire(e.currentTarget.value)}
          />
          <SelecteurPreuve smsi={smsi} value={preuve} onChange={setPreuve} />
          {fenetre && fenetre.etat !== 'ouverte' && (
            <Text size="sm" role="status">
              {fenetre.etat === 'a_venir'
                ? 'La validation n’est pas encore possible : la fenêtre de réalisation n’est pas ouverte.'
                : 'La validation n’est plus possible : la fenêtre de réalisation est fermée.'}
            </Text>
          )}
          <Button
            loading={envoi}
            disabled={!journal.data || !resultat || !justifie || !mesurees || (!!fenetre && fenetre.etat !== 'ouverte')}
            onClick={() =>
              void envoyer(
                '',
                {
                  requestId: requete.current,
                  result: resultat,
                  comment: commentaire,
                  proofRef: preuve,
                  ...(metriques.length
                    ? { mesures: metriques.map((m) => ({ id: m.id, value: valeurs[m.id]!.trim() })) }
                    : {}),
                },
                'Validation enregistrée.',
              )
            }
          >
            Enregistrer la validation
          </Button>
        </Stack>
      )}
      {etat === 'validee' && acces.peut.gerer && (
        <Stack gap="xs">
          <Textarea
            label="Motif de la réouverture"
            description="10 caractères au moins ; inscrit au journal, la validation d’origine est conservée."
            autosize
            minRows={2}
            value={motif}
            onChange={(e) => setMotif(e.currentTarget.value)}
          />
          <Button
            variant="default"
            loading={envoi}
            disabled={motif.trim().length < 10}
            onClick={() =>
              void envoyer('/reouverture', { requestId: requete.current, reason: motif }, 'Occurrence rouverte.')
            }
          >
            Rouvrir l’occurrence
          </Button>
        </Stack>
      )}
      {journal.data && journal.data.items.length > 0 && (
        <DataTable label="Journal de validation, défilement horizontal possible">
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>N°</Table.Th>
                <Table.Th>Événement</Table.Th>
                <Table.Th>Compte rendu</Table.Th>
                {avecMesures && <Table.Th>Métriques</Table.Th>}
                <Table.Th>Preuve</Table.Th>
                <Table.Th>Par</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {journal.data.items.map((l) => (
                // Repères de présentation (liseré et pastille du résultat), utilisés par la page Tâches récurrentes
                // (verre-recurrences.css) ; sans règle ailleurs.
                <Table.Tr key={l.id} className="journal-validation__ligne" data-resultat={l.result ?? 'reouverture'}>
                  <Table.Td>{l.seq}</Table.Td>
                  <Table.Td>
                    <span className="journal-validation__evenement">
                      {l.result ? RESULTAT_LABELS[l.result] : 'Réouverture'}
                    </span>
                  </Table.Td>
                  <Table.Td>{l.comment || '—'}</Table.Td>
                  {avecMesures && (
                    <Table.Td>
                      {l.mesures?.length
                        ? l.mesures.map((m) => (
                            <div key={m.id}>
                              {m.nom} : {m.valeur}
                            </div>
                          ))
                        : '—'}
                    </Table.Td>
                  )}
                  <Table.Td>{l.proofRef ? (l.proofName ?? `${l.proofRef} (non consultable)`) : '—'}</Table.Td>
                  <Table.Td>
                    {l.createdBy}, {fmtDate(l.createdAt)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </DataTable>
      )}
    </Stack>
  );
}
