import { Alert, Button, Card, Group, Select, Stack, Textarea, Text } from '@mantine/core';
import { AideDePage } from '../components/Explication';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { methodTemplate, type FrameworkDefinition, type GrcObject } from '@suivi/shared';
import { api, get, saveBlob } from '../api';
import { ErrorAlert, fmtDate } from '../components/common';
import { PromotionBouton } from '../pilotage/Bibliotheque';
import { LegacyFrameworks } from './LegacyFrameworks';
import { ConfigurationEditor } from './ConfigurationEditor';
import { EpinglagesMethode } from '../config-grc/EpinglagesMethode';
import type { MethodVersion } from './Risks';
import { useCan } from '../session';
export const exampleFramework: FrameworkDefinition = {
  name: 'PSSI — exemple fictif',
  identifier: 'PSSI-EXEMPLE',
  source: {
    organisation: 'Organisation fictive',
    document: 'Politique de sécurité fictive',
    url: 'https://example.invalid/pssi',
    version: '1',
    date: '2026-10-10',
    license: 'Exemple fictif libre ; ne reproduit aucun référentiel officiel.',
    verifiedAt: '',
    normative: false,
    status: 'organisation',
  },
  domains: [{ id: 'governance', label: 'Gouvernance' }],
  requirements: [
    {
      id: 'PSSI-01',
      domain: 'governance',
      title: 'Revue périodique de la politique',
      description: 'Exemple fictif : organiser et documenter la revue de la politique.',
      applicability: 'Périmètre de l’organisation fictive',
      measureRefs: [],
    },
  ],
};
/** Épinglages, objets et livrables ont leur propre éditeur : l'éditeur générique ne les voit pas. */
const GEREES = ['bindings', 'objects', 'deliverables'] as const;
const withoutBindings = (d: unknown) => {
  if (!d || typeof d !== 'object') return d;
  const reste = { ...(d as Record<string, unknown>) };
  for (const k of GEREES) delete reste[k];
  return reste;
};
const withManaged = (next: unknown, d: unknown) => {
  if (!d || typeof d !== 'object') return next;
  const out = { ...(next as Record<string, unknown>) };
  for (const k of GEREES) if (k in d) out[k] = (d as Record<string, unknown>)[k];
  return out;
};
export function Publication({ smsi, type }: { smsi: string; type: 'methods' | 'frameworks' }) {
  const can = useCan(),
    qc = useQueryClient(),
    [id, setId] = useState<string | null>(null),
    [editing, setEditing] = useState(false),
    [draft, setDraft] = useState<unknown>(null),
    [reason, setReason] = useState(''),
    [preview, setPreview] = useState<{ previewId: string; version: number; warning?: string | null } | null>(null),
    [error, setError] = useState<unknown>(null),
    [confirm, setConfirm] = useState(false),
    [advanced, setAdvanced] = useState(''),
    [historicalVersion, setHistoricalVersion] = useState<string | null>(null),
    [requirementLimit, setRequirementLimit] = useState(50);
  const list = useQuery({
    queryKey: ['grc', smsi, type],
    queryFn: async () =>
      type === 'methods'
        ? await get<MethodVersion[]>(`/api/grc/${smsi}/methods`)
        : (await get<{ items: GrcObject[] }>(`/api/grc/${smsi}/objects?kind=framework`)).items,
  });
  const history = useQuery({
    queryKey: ['grc', smsi, type, 'history', id],
    queryFn: () =>
      get<{ version: number; definition: unknown; reason: string; createdBy: string; createdAt: string }[]>(
        `/api/grc/${smsi}/${type}/${id}/history`,
      ),
    enabled: !!id,
  });
  const historical = history.data?.find((h) => String(h.version) === historicalVersion);
  const choices = (list.data ?? []).map((o) =>
    'methodId' in o ? { value: o.methodId, label: o.definition.name } : { value: o.id, label: o.name },
  );
  const edit = (value: string | null) => {
    setId(value);
    setEditing(false);
    setHistoricalVersion(null);
    setPreview(null);
    setConfirm(false);
    const o = list.data?.find((o) => ('methodId' in o ? o.methodId : o.id) === value);
    setDraft(o ? ('definition' in o ? o.definition : o.data.definition) : null);
  };
  const execute = async (save = false) => {
    try {
      setError(null);
      const body = { id, definition: draft };
      if (save && preview) {
        await api('POST', `/api/grc/${smsi}/${type}/publish`, {
          ifMatch: preview.version,
          body: { ...body, previewId: preview.previewId, reason, confirm: 'PUBLIER' },
        });
        setDraft(null);
        setPreview(null);
        setConfirm(false);
        await qc.invalidateQueries({ queryKey: ['grc', smsi] });
      } else setPreview(await api('POST', `/api/grc/${smsi}/${type}/preview`, { body }));
    } catch (e) {
      setError(e);
    }
  };
  const write = can(type === 'methods' ? 'pilotage' : 'conformite', type === 'methods' ? 'administrer' : 'modifier');
  return (
    <Stack>
      <AideDePage>
        {type === 'methods'
          ? 'Chaque périmètre conserve ses méthodes et versions. Les modèles sont des propositions organisationnelles à adapter ; aucun calcul unique n’est imposé.'
          : 'Activez les référentiels correspondant au périmètre. Les exigences sont issues de leurs publications ; aucun texte ISO sous licence n’est fourni.'}
      </AideDePage>
      <Select
        label={type === 'methods' ? 'Méthode publiée' : 'Référentiel publié'}
        data={choices}
        clearable
        value={id}
        onChange={edit}
      />
      {id && (
        <Stack>
          <Select
            label="Consulter une version publiée"
            clearable
            value={historicalVersion}
            onChange={setHistoricalVersion}
            data={(history.data ?? []).map((h) => ({
              value: String(h.version),
              label: `Version ${h.version} · ${h.createdBy}`,
            }))}
          />
          <ErrorAlert error={history.error} />
          {historical && (
            <Card withBorder>
              <Text>
                {fmtDate(historical.createdAt)} · {historical.reason}
              </Text>
              <Text component="pre">{JSON.stringify(historical.definition, null, 2)}</Text>
            </Card>
          )}
        </Stack>
      )}
      {write && (
        <Group>
          {type === 'methods' ? (
            (['ebios_rm', 'iso27005', 'mehari', 'custom'] as const).map((f) => (
              <Button
                key={f}
                variant="light"
                onClick={() => {
                  setId(null);
                  setDraft(methodTemplate(f));
                  setEditing(true);
                  setPreview(null);
                }}
              >
                Créer{' '}
                {f === 'ebios_rm'
                  ? 'EBIOS RM'
                  : f === 'iso27005'
                    ? 'ISO 27005'
                    : f === 'mehari'
                      ? 'MÉHARI'
                      : 'une méthode personnalisée'}
              </Button>
            ))
          ) : (
            <Button
              onClick={() => {
                setId(null);
                setDraft(structuredClone(exampleFramework));
                setEditing(true);
                setPreview(null);
              }}
            >
              Créer un référentiel
            </Button>
          )}
        </Group>
      )}
      <ErrorAlert error={error ?? list.error} />
      {draft !== null && (
        <>
          <Button
            variant="subtle"
            disabled={
              id !== null &&
              (!can('import_export', 'exporter') ||
                !can(type === 'methods' ? 'cartographie' : 'conformite', 'exporter'))
            }
            onClick={async () => {
              try {
                if (id)
                  await get(`/api/grc/${smsi}/export/authorize?kind=${type === 'methods' ? 'risks' : 'frameworks'}`);
                saveBlob(type + '.json', JSON.stringify(draft, null, 2));
              } catch (e) {
                setError(e);
              }
            }}
          >
            Exporter la définition JSON
          </Button>
          {write && !editing && (
            <Button variant="light" onClick={() => setEditing(true)}>
              Préparer une nouvelle version
            </Button>
          )}
          {write && editing ? (
            <>
              {type === 'methods' && (
                <EpinglagesMethode
                  value={draft as Parameters<typeof EpinglagesMethode>[0]['value']}
                  onChange={(next) => {
                    setDraft(next);
                    setPreview(null);
                    setConfirm(false);
                  }}
                />
              )}
              <ConfigurationEditor
                value={type === 'methods' ? withoutBindings(draft) : draft}
                onChange={(next) => {
                  setDraft(type === 'methods' ? withManaged(next, draft) : next);
                  setPreview(null);
                  setConfirm(false);
                }}
              />
            </>
          ) : (
            <Text>Consultez les exigences ci-dessous. Pour adapter le contenu, préparez une nouvelle version.</Text>
          )}
          {write && editing && (
            <>
              <Button variant="subtle" onClick={() => setAdvanced(JSON.stringify(draft, null, 2))}>
                Ouvrir le mode JSON avancé
              </Button>
              {advanced && (
                <>
                  <Textarea
                    label="Définition JSON avancée"
                    minRows={12}
                    value={advanced}
                    onChange={(e) => setAdvanced(e.currentTarget.value)}
                  />
                  <Button
                    variant="light"
                    onClick={() => {
                      try {
                        setDraft(JSON.parse(advanced));
                        setPreview(null);
                        setAdvanced('');
                      } catch (e) {
                        setError(e);
                      }
                    }}
                  >
                    Appliquer au brouillon
                  </Button>
                </>
              )}
              <Textarea
                label="Motif de publication"
                value={reason}
                onChange={(e) => setReason(e.currentTarget.value)}
              />
              <Button onClick={() => void execute()}>Simuler la publication</Button>
              {preview && (
                <Card withBorder>
                  <Text>Configuration valide · publication après version {preview.version}</Text>
                  {preview.warning && <Alert>{preview.warning}</Alert>}
                  <Button onClick={() => setConfirm(true)}>Publier cette version</Button>
                </Card>
              )}
              {confirm && (
                <Alert>
                  <Text>
                    Confirmer cette publication ? Les décisions existantes conservent leur version précédente.
                  </Text>
                  <Button onClick={() => void execute(true)}>Confirmer la publication</Button>
                  <Button variant="subtle" onClick={() => setConfirm(false)}>
                    Annuler
                  </Button>
                </Alert>
              )}
            </>
          )}
        </>
      )}
      {type === 'methods' &&
        write &&
        (list.data as MethodVersion[] | undefined)?.map((m) => (
          <Card withBorder key={m.methodId}>
            <Text className="texte-titre">
              {m.definition.name} · version {m.version}
            </Text>
            {/* Bouton à la largeur de son libellé (critique Verre, constat F68, 11/12/2026). */}
            <Group>
              <Button
                variant="light"
                onClick={async () => {
                  try {
                    const scopes = await get<{ id: string; version: number }[]>('/api/grc/smsis');
                    await api('PUT', `/api/grc/${smsi}/method`, {
                      ifMatch: scopes.find((s) => s.id === smsi)?.version,
                      body: { methodId: m.methodId, version: m.version, confirm: 'CHOISIR' },
                    });
                    await qc.invalidateQueries({ queryKey: ['grc'] });
                  } catch (e) {
                    setError(e);
                  }
                }}
              >
                Utiliser pour les nouveaux risques
              </Button>
            </Group>
          </Card>
        ))}
      {type === 'frameworks' &&
        (list.data as GrcObject[] | undefined)?.map((o) => (
          <Card withBorder key={o.id}>
            <Text className="texte-titre">{o.name}</Text>
            <Text>
              Version de fiche {o.version} · {o.data.enabled ? 'Actif' : 'Inactif'}
            </Text>
            {write && (
              <Button
                variant="light"
                onClick={async () => {
                  try {
                    await api('PUT', `/api/grc/${smsi}/frameworks/${o.id}/activation`, {
                      ifMatch: o.version,
                      body: { enabled: !o.data.enabled },
                    });
                    await qc.invalidateQueries({ queryKey: ['grc', smsi] });
                  } catch (e) {
                    setError(e);
                  }
                }}
              >
                {o.data.enabled ? 'Désactiver' : 'Activer'}
              </Button>
            )}
            {write && can('pilotage', 'administrer') && <PromotionBouton smsi={smsi} id={o.id} />}
            {(o.data.definition as FrameworkDefinition).requirements.slice(0, requirementLimit).map((r) => (
              <Text key={r.id}>
                {r.id} · {r.title}
              </Text>
            ))}
            {(o.data.definition as FrameworkDefinition).requirements.length > requirementLimit && (
              <Button variant="subtle" onClick={() => setRequirementLimit((n) => n + 50)}>
                Afficher 50 exigences supplémentaires
              </Button>
            )}
          </Card>
        ))}
      {type === 'frameworks' && <LegacyFrameworks smsi={smsi} />}
    </Stack>
  );
}
