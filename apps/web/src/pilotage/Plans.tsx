import { BarreFiltres } from '../components/BarreFiltres';
/* Plans du SMSI (reprise du Calendrier, du Planning, des plans de formation, de sensibilisation, d'audit interne et
   d'exercices de l'outil de suivi) : les données restent dans l'état historique (clé `plans`), l'écran les lit et les
   modifie sous verrou. Le planning annuel est un SVG (aucun style en ligne : CSP stricte, ADR 0006) dont les barres se
   décalent à la souris ou au clavier. */
import {
  Alert,
  Anchor,
  Button,
  Card,
  Group,
  Modal,
  Menu,
  SegmentedControl,
  MultiSelect,
  Select,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useElementSize } from '@mantine/hooks';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type ReactNode } from 'react';
import {
  PLANS,
  RESULTATS_EXERCICE,
  STATUTS_PLAN,
  TYPES_ACTION_PLAN,
  actionPlanEtat,
  actionPlanVierge,
  decalerDate,
  occurrenceRealisee,
  planStatistiques,
  plansDe,
  recurrenceOccurrences,
  type ActionPlan,
  type NiveauPlan,
  type TacheRecurrente,
  type TypePlan,
  pourcentage,
  pluriel,
  accord,
} from '@suivi/shared';
import { ConfirmButton, DataTable, StatusChip, type Etat } from '@suivi/ui';
import { AideDePage, TitreAide } from '../components/Explication';
import { api, get } from '../api';
import { ErrorAlert } from '../components/common';
import { useCan, useStyleVerre } from '../session';
import { ficheCliquable } from '../fiche-cliquable';

export type VuePlans = 'calendrier' | 'planning' | TypePlan;
interface Mesure {
  id: string;
  ref: string;
  code: string;
  titre: string;
}
interface Donnees {
  version: number;
  plans: ActionPlan[];
  recurrences: TacheRecurrente[];
  annees: number[];
  indicateurs: { id: string; name: string; auto: boolean }[];
  mesures: Mesure[];
}

const ETAT: Record<NiveauPlan, Etat> = { ok: 'succes', mid: 'info', hi: 'attention', bad: 'erreur', na: 'neutre' };
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const REF_MESURES: Record<string, string> = { ISO: 'ISO 27001 (clauses)', A: 'Annexe A', HDS: 'HDS' };
const jour = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? d.split('-').reverse().join('/') : '–');
const aujourdhui = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const estLien = (v: string) => /^https?:\/\//i.test(v);
const PLAN_DE: Record<string, { titre: string; description: string }> = {
  calendrier: {
    titre: 'Calendrier des plans',
    description:
      'Formation, sensibilisation, audit interne et exercices PRA ou de crise. Une action est « en retard » quand sa date est passée sans être réalisée.',
  },
  planning: {
    titre: 'Planning annuel des plans',
    description:
      'Diagramme annuel des actions. Glissez une barre (ou utilisez les flèches du clavier) pour décaler ses dates ; ouvrez la fiche en la sélectionnant. Le trait marque aujourd’hui, la coche la date de réalisation.',
  },
};

/** Lecture des plans du périmètre, partagée avec l'écran qui signale son erreur ailleurs (même cache). */
export function requetePlans(smsi?: string) {
  return {
    queryKey: ['plans', smsi ?? ''],
    queryFn: () => get<Donnees>(smsi ? `/api/plans?smsi=${smsi}` : '/api/plans'),
  };
}

function AjoutPlan({
  date,
  ajouter,
  occupe,
}: {
  date?: string;
  ajouter: (type: TypePlan, date?: string) => void;
  occupe: boolean;
}) {
  return (
    <Menu position="bottom-end">
      <Menu.Target>
        {date ? (
          <button type="button" className="vb-plus" disabled={occupe} aria-label={'Planifier le ' + jour(date)}>
            +
          </button>
        ) : (
          <Button loading={occupe}>+ Planifier</Button>
        )}
      </Menu.Target>
      <Menu.Dropdown>
        {TYPES_ACTION_PLAN.map((t) => (
          <Menu.Item key={t} onClick={() => ajouter(t, date)}>
            {PLANS[t].libelle}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}

/** `smsi` : périmètre affiché ; les plans et leurs actions relèvent d'un périmètre (BUG-062).
    `lectureSignaleeAilleurs` : l'échec de la lecture des plans est affiché par l'alerte unique de l'écran (registre des
    exercices, finition du 06/12/2026) ; ici, seules les erreurs des actions restent affichées. */
export function PlansSmsi({
  vue,
  smsi,
  lectureSignaleeAilleurs = false,
}: {
  vue: VuePlans;
  smsi?: string;
  lectureSignaleeAilleurs?: boolean;
}) {
  const can = useCan(),
    modifier = can('pilotage', 'modifier'),
    qc = useQueryClient(),
    [annee, setAnnee] = useState(new Date().getFullYear()),
    [fiche, setFiche] = useState<string | null>(null),
    [erreur, setErreur] = useState<unknown>(null);
  const verre = useStyleVerre();
  const central = verre && (vue === 'calendrier' || vue === 'planning');
  const [periode, setPeriode] = useState(vue === 'planning' ? 'planning' : 'annee');
  const [mois, setMois] = useState(new Date().getMonth());
  const [occupe, setOccupe] = useState(false);
  const q = useQuery(requetePlans(smsi));
  const donnees = q.data;
  const rafraichir = async () => {
    await qc.invalidateQueries({ queryKey: ['plans'] });
    await qc.invalidateQueries({ queryKey: ['synthese'] });
  };
  const [brouillon, setBrouillon] = useState<ActionPlan | null>(null);
  const [filtre, setFiltre] = useState<string>('all');
  const typeChoisi = TYPES_ACTION_PLAN.find((t) => t === filtre);
  const fermer = () => {
    setFiche(null);
    setBrouillon(null);
  };
  const ajouter = async (type: TypePlan, date = '') => {
    if (verre) {
      setBrouillon({ ...actionPlanVierge(type, '', ''), smsi: smsi ?? '', start: date });
      return;
    }
    if (occupe) return;
    setOccupe(true);
    try {
      setErreur(null);
      const p = await api<ActionPlan>('POST', '/api/plans', { body: smsi ? { type, smsi } : { type } });
      await rafraichir();
      setFiche(p.id);
    } catch (e) {
      setErreur(e);
    } finally {
      setOccupe(false);
    }
  };
  const cocher = async (p: ActionPlan) => {
    setOccupe(true);
    setErreur(null);
    try {
      await api('PATCH', '/api/plans/' + encodeURIComponent(p.id), {
        body: p.status === 'Réalisé' ? { status: 'Planifié', done: '' } : { status: 'Réalisé', done: aujourdhui() },
      });
      await rafraichir();
    } catch (e) {
      setErreur(e);
    } finally {
      setOccupe(false);
    }
  };
  const decaler = async (id: string, jours: number) => {
    try {
      setErreur(null);
      await api('POST', `/api/plans/${encodeURIComponent(id)}/decalage`, { body: { jours } });
      await rafraichir();
    } catch (e) {
      setErreur(e);
    }
  };
  const ouverte = brouillon ?? donnees?.plans.find((p) => p.id === fiche) ?? null;
  const entete = PLAN_DE[vue] ?? {
    titre: PLANS[vue as TypePlan].plan,
    description: `Références : ${PLANS[vue as TypePlan].reference}.`,
  };
  const choixAnnee = (
    <Group gap="xs">
      <Button variant="default" aria-label="Année précédente" onClick={() => setAnnee(annee - 1)}>
        ‹
      </Button>
      <Text className="texte-appuye">{annee}</Text>
      <Button variant="default" aria-label="Année suivante" onClick={() => setAnnee(annee + 1)}>
        ›
      </Button>
    </Group>
  );
  return (
    <Stack className={central ? 'vb-plans' : undefined}>
      <ErrorAlert error={(lectureSignaleeAilleurs ? null : q.error) ?? erreur} />
      {central && (
        <Group justify="center" className="vb-agenda-outils">
          <SegmentedControl
            aria-label="Vue des plans"
            value={periode}
            onChange={setPeriode}
            data={[
              { value: 'mois', label: 'Mois' },
              { value: 'annee', label: 'Année' },
              { value: 'planning', label: 'Planning' },
              { value: 'fiches', label: 'Fiches' },
            ]}
          />
          <Group gap="xs" className="vb-periode">
            {([-1, 1] as const).map((sens) => {
              const mensuel = periode === 'mois';
              const changer = () => {
                const cible = new Date(annee, mois + (mensuel ? sens : 0), 1);
                setAnnee(mensuel ? cible.getFullYear() : annee + sens);
                setMois(cible.getMonth());
              };
              return (
                <button
                  key={sens}
                  type="button"
                  aria-label={
                    mensuel
                      ? sens < 0
                        ? 'Mois précédent'
                        : 'Mois suivant'
                      : sens < 0
                        ? 'Année précédente'
                        : 'Année suivante'
                  }
                  onClick={changer}
                >
                  {sens < 0 ? '‹' : '›'}
                </button>
              );
            })}
            <strong aria-live="polite">
              {periode === 'mois'
                ? new Date(annee, mois, 1).toLocaleString('fr-FR', { month: 'long', year: 'numeric' })
                : annee}
            </strong>
          </Group>
          {periode !== 'planning' && (
            <Select
              aria-label="Type de plan"
              allowDeselect={false}
              value={filtre}
              onChange={(v) => setFiltre(v ?? 'all')}
              data={[
                { value: 'all', label: 'Tous les plans' },
                ...TYPES_ACTION_PLAN.map((t) => ({ value: t, label: PLANS[t].libelle })),
              ]}
            />
          )}
          {modifier &&
            donnees &&
            (typeChoisi && periode !== 'planning' ? (
              <Button disabled={occupe} onClick={() => void ajouter(typeChoisi)}>
                + {PLANS[typeChoisi].ajout}
              </Button>
            ) : (
              <AjoutPlan ajouter={ajouter} occupe={occupe} />
            ))}
        </Group>
      )}
      {!central && (
        <Group justify="space-between" align="flex-end">
          <div>
            {vue === 'audit' || vue === 'exo' ? (
              <TitreAide titre={<Text className="texte-moyen">{entete.titre}</Text>}>{entete.description}</TitreAide>
            ) : (
              <AideDePage>{entete.description}</AideDePage>
            )}
          </div>
          {(vue === 'calendrier' || vue === 'planning') && choixAnnee}
          {/* Libellé verbe et objet selon le plan : « Planifier un audit »… (décision du RSSI du 08/12/2026). */}
          {vue !== 'calendrier' && vue !== 'planning' && modifier && (
            <Button onClick={() => void ajouter(vue)}>{PLANS[vue].ajout}</Button>
          )}
        </Group>
      )}
      {central && donnees && (periode === 'annee' || periode === 'mois') && (
        <Agenda
          d={donnees}
          filtre={filtre}
          ajouter={modifier ? ajouter : undefined}
          annee={annee}
          mois={periode === 'mois' ? mois : null}
          ouvrir={setFiche}
          choisir={(m) => {
            setMois(m);
            setPeriode('mois');
          }}
          cocher={modifier ? cocher : undefined}
          occupe={occupe}
        />
      )}
      {verre && donnees && (!central || periode === 'fiches') && (
        <FichesPlans
          plans={donnees.plans}
          annee={central ? annee : undefined}
          filtre={central ? filtre : vue}
          ouvrir={setFiche}
          cocher={modifier ? cocher : undefined}
          occupe={occupe}
        />
      )}
      {donnees && !central && vue === 'calendrier' && <Calendrier d={donnees} annee={annee} onOuvrir={setFiche} />}
      {donnees && (central ? periode === 'planning' : vue === 'planning') && (
        <Planning
          d={donnees}
          annee={annee}
          modifiable={modifier}
          onOuvrir={setFiche}
          onDecaler={decaler}
          onAjouter={ajouter}
        />
      )}
      {!verre && donnees && vue !== 'calendrier' && vue !== 'planning' && (
        <Liste d={donnees} type={vue} annee={annee} onOuvrir={setFiche} />
      )}
      <Modal
        classNames={verre ? { content: 'fiche-defilement' } : undefined}
        opened={!!ouverte}
        onClose={fermer}
        size={verre ? '48rem' : 'xl'}
        lockScroll={false}
        title={brouillon ? PLANS[brouillon.type].ajout : ouverte ? `${ouverte.id} — ${PLANS[ouverte.type].plan}` : ''}
      >
        {ouverte && donnees && (
          <FicheAction
            key={ouverte.id}
            action={ouverte}
            d={donnees}
            modifiable={modifier}
            onDone={fermer}
            compact={verre}
            creer={
              brouillon
                ? async (champs) => {
                    const p = await api<ActionPlan>('POST', '/api/plans', {
                      body: { type: brouillon.type, ...(brouillon.smsi ? { smsi: brouillon.smsi } : {}), ...champs },
                    });
                    const date = p.start || p.done || p.end;
                    if (date) {
                      setAnnee(Number(date.slice(0, 4)));
                      setMois(Number(date.slice(5, 7)) - 1);
                    }
                    if (filtre !== p.type) setFiltre('all');
                    fermer();
                  }
                : undefined
            }
            onChange={rafraichir}
          />
        )}
      </Modal>
    </Stack>
  );
}

/* ------------------------------------------------------------------------------------------------ calendrier */
export function Agenda({
  ajouter,
  filtre,
  d,
  annee,
  mois,
  ouvrir,
  choisir,
  cocher,
  occupe,
}: {
  d: Donnees;
  annee: number;
  mois: number | null;
  ouvrir: (id: string) => void;
  choisir: (m: number) => void;
  ajouter?: (type: TypePlan, date?: string) => void;
  filtre: string;
  cocher?: (p: ActionPlan) => Promise<void>;
  occupe: boolean;
}) {
  const date = datePlan;
  const plans = d.plans
    .filter((p) => p.status !== 'Annulé' && (filtre === 'all' || p.type === filtre))
    .sort((a, b) => date(a).localeCompare(date(b)));
  const jourJ = aujourdhui();
  const entree = (p: ActionPlan) => {
    const [etat, niveau] = actionPlanEtat(p, jourJ);
    return (
      <div className="vb-action" data-type={p.type} data-niveau={niveau} key={p.id} data-fait={p.status === 'Réalisé'}>
        <input
          type="checkbox"
          checked={p.status === 'Réalisé'}
          aria-label={'Réalisé · ' + (p.title || p.id)}
          disabled={!cocher || occupe}
          onChange={() => void cocher?.(p)}
        />
        <button type="button" title={etat} onClick={() => ouvrir(p.id)}>
          <small>
            {mois === null && date(p) ? date(p).slice(8) + ' · ' : ''}
            {PLANS[p.type].libelle}
            {niveau === 'bad' && <b> · En retard</b>}
          </small>
          {p.title || p.id}
        </button>
      </div>
    );
  };
  const sansDate = plans.filter((p) => !date(p));
  const debut = mois === null ? 0 : (new Date(annee, mois, 1).getDay() + 6) % 7;
  return (
    <>
      {mois === null ? (
        <div className="vb-annee">
          {MOIS.map((_, i) => {
            const prefixe = annee + '-' + String(i + 1).padStart(2, '0');
            const actions = plans.filter((p) => date(p).startsWith(prefixe));
            const faits = actions.filter((a) => a.status === 'Réalisé').length;
            return (
              <section className="vb-dalle" key={i} aria-current={jourJ.startsWith(prefixe) ? 'date' : undefined}>
                <button className="vb-titre" onClick={() => choisir(i)}>
                  {new Date(annee, i, 1).toLocaleString('fr-FR', { month: 'long' })}{' '}
                  <small>
                    {actions.length ? faits + ' / ' + actions.length + ' réalisé' + (faits > 1 ? 's' : '') : '—'}
                  </small>
                </button>
                {actions.map(entree)}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="vb-mois">
          {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((j) => (
            <strong key={j}>{j}</strong>
          ))}
          {Array.from({ length: debut }, (_, i) => (
            <span key={'avant' + i} />
          ))}
          {Array.from({ length: new Date(annee, mois + 1, 0).getDate() }, (_, i) => {
            const cle = [annee, String(mois + 1).padStart(2, '0'), String(i + 1).padStart(2, '0')].join('-');
            return (
              <section className="vb-dalle" key={cle} aria-current={cle === jourJ ? 'date' : undefined}>
                <div className="vb-jour">
                  {i + 1}
                  {ajouter && <AjoutPlan date={cle} ajouter={ajouter} occupe={occupe} />}
                </div>
                {plans.filter((p) => date(p) === cle).map(entree)}
              </section>
            );
          })}
        </div>
      )}
      {!!sansDate.length && (
        <details>
          <summary>À programmer ({sansDate.length})</summary>
          {sansDate.map(entree)}
        </details>
      )}
      {!!d.recurrences.length && (
        <details>
          <summary>Calendrier croisé avec les tâches récurrentes</summary>
          <Calendrier d={d} annee={annee} onOuvrir={ouvrir} />
        </details>
      )}
    </>
  );
}
function Calendrier({ d, annee, onOuvrir }: { d: Donnees; annee: number; onOuvrir: (id: string) => void }) {
  const jourJ = aujourdhui();
  const toutes = plansDe(d.plans, null, annee).filter((p) => p.status !== 'Annulé');
  const enRetard = planStatistiques(d.plans, null, annee, jourJ).enRetard;
  const actives = d.recurrences.filter((r) => r.active);
  const mois = (date: string) => Number(date.slice(5, 7)) - 1;
  return (
    <Stack>
      <Group>
        {[
          [toutes.length, 'actions planifiées'],
          [toutes.filter((p) => p.status === 'Réalisé').length, 'réalisées'],
          [enRetard, 'en retard'],
          [
            toutes.filter((p) => p.status !== 'Réalisé' && actionPlanEtat(p, jourJ)[0] !== 'En retard').length,
            'à venir',
          ],
        ].map(([n, l]) => (
          <Card key={String(l)} withBorder padding="xs" className="carte-chiffre">
            <Text size="xs" c="dimmed" className="carte-chiffre__libelle">
              {l}
            </Text>
            <Text className="texte-appuye carte-chiffre__valeur" size="lg">
              {n}
            </Text>
          </Card>
        ))}
      </Group>
      <DataTable label={`Calendrier des plans ${annee}`}>
        {/* plan-calendrier : douze mois égaux et pastilles sur deux lignes en style « Verre » (verre-typo.css, F8). */}
        <Table className="plan-calendrier">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Plan</Table.Th>
              {MOIS.map((m) => (
                <Table.Th key={m}>{m}</Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {TYPES_ACTION_PLAN.map((type) => {
              const liste = plansDe(d.plans, type, annee);
              const s = planStatistiques(d.plans, type, annee, jourJ);
              return (
                <Table.Tr key={type}>
                  <Table.Td>
                    <Text className="texte-titre" size="sm">
                      {PLANS[type].plan}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {s.realises}/{s.total} {accord(s.realises, 'réalisé')}
                      {s.enRetard ? `, ${s.enRetard} en retard` : ''}
                    </Text>
                  </Table.Td>
                  {MOIS.map((m, i) => (
                    <Table.Td key={m} className="plan-cellule">
                      {liste
                        .filter((p) => (p.start || p.done) && mois(p.start || p.done) === i)
                        .map((p) => {
                          const [libelle, niveau] = actionPlanEtat(p, jourJ);
                          return (
                            <Button
                              key={p.id}
                              size="compact-xs"
                              variant="light"
                              className={`plan-pastille plan-pastille-${niveau}`}
                              title={`${p.title || '(sans titre)'} — ${libelle}`}
                              onClick={() => onOuvrir(p.id)}
                            >
                              {p.title || '(sans titre)'}
                            </Button>
                          );
                        })}
                    </Table.Td>
                  ))}
                </Table.Tr>
              );
            })}
            {actives.length > 0 && (
              <Table.Tr>
                <Table.Td>
                  <Text className="texte-titre" size="sm">
                    Tâches récurrentes
                  </Text>
                  <Text size="xs" c="dimmed">
                    {pluriel(actives.length, 'tâche active', 'tâches actives')}
                  </Text>
                </Table.Td>
                {MOIS.map((m, i) => (
                  <Table.Td key={m} className="plan-cellule">
                    {actives.flatMap((r) =>
                      recurrenceOccurrences(r, annee, jourJ)
                        .filter((o) => mois(o) === i)
                        .map((o) => {
                          const faite = occurrenceRealisee(r, o);
                          const niveau = faite ? 'ok' : o < jourJ ? 'bad' : 'na';
                          return (
                            <span
                              key={r.id + o}
                              className={`plan-pastille plan-pastille-${niveau}`}
                              title={`${r.title} — ${jour(o)}${faite ? ' — réalisée' : o < jourJ ? ' — non réalisée' : ''}`}
                            >
                              {r.title}
                            </span>
                          );
                        }),
                    )}
                  </Table.Td>
                ))}
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </DataTable>
    </Stack>
  );
}

/* ------------------------------------------------------------------------------------------------ liste d'un plan */
/** Taux saisi en texte libre : un nombre seul s'affiche au format commun (« 85 % », constat F67), un autre texte tel quel. */
const taux = (v: string) => {
  const s = v.trim();
  return /^\d+(?:[.,]\d+)?$/.test(s) ? pourcentage(Number(s.replace(',', '.')), 1) : s;
};
const participants = (p: ActionPlan) => `${p.attended || '–'} / ${p.planned || '–'}`;
const COLONNES: Record<TypePlan, { titre: string; valeur: (p: ActionPlan) => string }[]> = {
  formation: [
    { titre: 'Modalité', valeur: (p) => p.kind },
    { titre: 'Participants (présents / prévus)', valeur: participants },
  ],
  sensi: [
    { titre: 'Campagne', valeur: (p) => p.kind },
    { titre: 'Plateforme', valeur: (p) => p.provider },
    { titre: 'Participation', valeur: (p) => (p.participation ? taux(p.participation) : '–') },
    { titre: 'Réussite', valeur: (p) => (p.success ? taux(p.success) : '–') },
  ],
  audit: [
    { titre: 'Type', valeur: (p) => p.kind },
    { titre: 'Périmètre', valeur: (p) => p.scope },
    { titre: 'Mesures', valeur: (p) => String(p.items.length) },
    { titre: 'Auditeur', valeur: (p) => p.auditor },
  ],
  exo: [
    { titre: 'Type', valeur: (p) => p.kind },
    { titre: 'Périmètre ou SI', valeur: (p) => p.systems },
    { titre: 'Résultat', valeur: (p) => p.result || '–' },
  ],
};
const datePlan = (p: ActionPlan) => p.start || p.done || p.end;

function MesurePlan({
  label,
  valeur,
  max = 100,
  texte,
}: {
  label: string;
  valeur: string;
  max?: number;
  texte: string;
}) {
  const nombre = Number(valeur.replace(/%\s*$/, '').trim().replace(',', '.'));
  return (
    <span>
      <small>{label}</small>
      {texte}
      {valeur.trim() && Number.isFinite(nombre) && nombre >= 0 && max > 0 && Number.isFinite(max) && (
        <progress aria-label={label} max={max} value={Math.min(max, nombre)} />
      )}
    </span>
  );
}

function DetailsDalle({ p }: { p: ActionPlan }) {
  switch (p.type) {
    case 'formation':
      return (
        <>
          <MesurePlan label="Présents / prévus" texte={participants(p)} valeur={p.attended} max={Number(p.planned)} />
          <span>
            <small>Durée</small>
            {/^\d+([.,]\d+)?$/.test(p.duration) ? p.duration + ' h' : p.duration || '–'}
          </span>
        </>
      );
    case 'sensi':
      return (
        <>
          <MesurePlan label="Participation" valeur={p.participation} texte={taux(p.participation) || '–'} />
          <MesurePlan label="Réussite" valeur={p.success} texte={taux(p.success) || '–'} />
        </>
      );
    case 'audit':
      return (
        <>
          <span>
            <small>Auditeur</small>
            {p.auditor || '–'}
          </span>
          <span>
            <small>Mesures</small>
            {p.items.length}
          </span>
        </>
      );
    case 'exo':
      return (
        <>
          <span>
            <small>Résultat</small>
            {p.result || '–'}
          </span>
          <span>
            <small>Actions liées</small>
            {p.findings.length}
          </span>
        </>
      );
  }
}

export function FichesPlans({
  plans,
  annee,
  filtre,
  ouvrir,
  cocher,
  occupe,
}: {
  plans: ActionPlan[];
  annee?: number;
  filtre: string;
  ouvrir: (id: string) => void;
  cocher?: (p: ActionPlan) => Promise<void>;
  occupe: boolean;
}) {
  const date = aujourdhui();
  const liste = plans
    .filter(
      (p) => (filtre === 'all' || p.type === filtre) && (!annee || !datePlan(p) || datePlan(p).startsWith(annee + '-')),
    )
    .sort((a, b) => (datePlan(a) || '9').localeCompare(datePlan(b) || '9'));
  if (!liste.length) return <Text ta="center">Aucune action pour cette sélection.</Text>;
  const actives = liste.filter((p) => p.status !== 'Annulé');
  const realisees = actives.filter((p) => p.status === 'Réalisé').length;
  const retards = actives.filter((p) => actionPlanEtat(p, date)[1] === 'bad').length;
  return (
    <section className="vb-registre-plans" aria-label="Fiches des plans">
      <div className="vb-bilan-plans" aria-live="polite">
        <span>
          <b>{liste.length}</b> {accord(liste.length, 'fiche')}
        </span>
        <span>
          <b>
            {realisees} / {actives.length}
          </b>{' '}
          {realisees > 1 ? 'actions réalisées' : 'action réalisée'}
        </span>
        <span data-retard={retards > 0}>
          <b>{retards}</b> en retard
        </span>
      </div>
      <div className="vb-cartes-plans">
        {liste.map((p) => {
          const [etat, niveau] = actionPlanEtat(p, date);
          const detail = p.type === 'audit' ? p.scope : p.type === 'exo' ? p.systems : p.audience || p.provider;
          return (
            <article className="vb-carte-plan" key={p.id} data-type={p.type} data-niveau={niveau}>
              <button type="button" className="vb-ouvrir-plan" onClick={() => ouvrir(p.id)}>
                <span className="vb-plan-ligne">
                  <span>{PLANS[p.type].libelle}</span>
                  <time>
                    {p.start
                      ? jour(p.start)
                      : p.done
                        ? 'Réalisé le ' + jour(p.done)
                        : p.end
                          ? 'Fin le ' + jour(p.end)
                          : 'À programmer'}
                  </time>
                </span>
                <strong>{p.title || p.id}</strong>
                <span className="vb-plan-precision">{[p.kind, detail].filter(Boolean).join(' · ')}</span>
                <span className="vb-plan-chiffres">
                  <DetailsDalle p={p} />
                </span>
              </button>
              <div className="vb-plan-pied">
                <label>
                  <input
                    type="checkbox"
                    checked={p.status === 'Réalisé'}
                    aria-label={'Réalisé · ' + (p.title || p.id)}
                    disabled={!cocher || occupe || p.status === 'Annulé'}
                    onChange={() => void cocher?.(p)}
                  />
                  {etat}
                </label>
                <span>{p.owner || 'Non attribué'}</span>
                {estLien(p.proof) && (
                  <a href={p.proof} target="_blank" rel="noopener noreferrer">
                    Preuve
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Liste({
  d,
  type,
  annee,
  onOuvrir,
}: {
  d: Donnees;
  type: TypePlan;
  annee: number;
  onOuvrir: (id: string) => void;
}) {
  const jourJ = aujourdhui();
  const liste = d.plans.filter((p) => p.type === type).sort((a, b) => (a.start || '9').localeCompare(b.start || '9'));
  const s = planStatistiques(d.plans, type, annee, jourJ);
  return (
    <Stack>
      <Group>
        <Card withBorder padding="xs" className="carte-chiffre">
          <Text size="xs" c="dimmed" className="carte-chiffre__libelle">
            {accord(s.realises, 'réalisé')} en {annee}
          </Text>
          <Text className="texte-appuye carte-chiffre__valeur" size="lg">
            {s.realises}/{s.total}
          </Text>
        </Card>
        <Card withBorder padding="xs" className="carte-chiffre">
          <Text size="xs" c="dimmed" className="carte-chiffre__libelle">
            en retard
          </Text>
          <Text className="texte-appuye carte-chiffre__valeur" size="lg">
            {s.enRetard}
          </Text>
        </Card>
        <Card withBorder padding="xs" className="carte-chiffre">
          <Text size="xs" c="dimmed" className="carte-chiffre__libelle">
            au total
          </Text>
          <Text className="texte-appuye carte-chiffre__valeur" size="lg">
            {liste.length}
          </Text>
        </Card>
      </Group>
      {!liste.length && <Text size="sm">Aucune action dans ce plan.</Text>}
      {!!liste.length && (
        <DataTable label={PLANS[type].plan}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Réf.</Table.Th>
                <Table.Th>Intitulé</Table.Th>
                <Table.Th>Date prévue</Table.Th>
                <Table.Th>Réalisé le</Table.Th>
                <Table.Th>État</Table.Th>
                <Table.Th className="col-p2">Responsable</Table.Th>
                {COLONNES[type].map((c) => (
                  <Table.Th key={c.titre} className="col-p3">
                    {c.titre}
                  </Table.Th>
                ))}
                <Table.Th className="col-p3">Preuve</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {liste.map((p) => {
                const [libelle, niveau] = actionPlanEtat(p, jourJ);
                return (
                  <Table.Tr key={p.id} {...ficheCliquable(() => onOuvrir(p.id), `Afficher le plan ${p.id}`)}>
                    <Table.Td>
                      <Anchor component="button" type="button" onClick={() => onOuvrir(p.id)}>
                        {p.id}
                      </Anchor>
                    </Table.Td>
                    <Table.Td>
                      {p.title || '(sans titre)'}
                      {p.audience && (
                        <Text size="xs" c="dimmed">
                          {p.audience}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {jour(p.start)}
                      {p.end && p.end !== p.start && (
                        <Text size="xs" c="dimmed">
                          au {jour(p.end)}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>{jour(p.done)}</Table.Td>
                    <Table.Td>
                      <StatusChip etat={ETAT[niveau]}>{libelle}</StatusChip>
                    </Table.Td>
                    <Table.Td className="col-p2">{p.owner || '–'}</Table.Td>
                    {COLONNES[type].map((c) => (
                      <Table.Td key={c.titre} className="col-p3">
                        {c.valeur(p) || '–'}
                      </Table.Td>
                    ))}
                    <Table.Td className="col-p3">
                      {estLien(p.proof) ? (
                        <Anchor href={p.proof} target="_blank" rel="noopener noreferrer">
                          Preuve
                        </Anchor>
                      ) : (
                        p.proof || ''
                      )}
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </DataTable>
      )}
    </Stack>
  );
}

/* ------------------------------------------------------------------------------------------------ planning (SVG) */
const LARGEUR_MIN = 960,
  HAUTEUR_LIGNE = 28,
  ENTETE = 30;
const TEINTE: Record<NiveauPlan, string> = { ok: 'ok', mid: 'mid', hi: 'hi', bad: 'bad', na: 'na' };

function Planning({
  d,
  annee,
  modifiable,
  onOuvrir,
  onDecaler,
  onAjouter,
}: {
  d: Donnees;
  annee: number;
  modifiable: boolean;
  onOuvrir: (id: string) => void;
  onDecaler: (id: string, jours: number) => Promise<void>;
  onAjouter: (type: TypePlan) => Promise<void>;
}) {
  const [filtre, setFiltre] = useState<string>('all');
  const [glisse, setGlisse] = useState<{
    id: string;
    depart: number;
    dx: number;
    largeurPx: number;
    largeurDessin: number;
    echelle: number;
  } | null>(null);
  const mesure = useElementSize<HTMLDivElement>();
  const decoupe = useId();
  // Une unité du dessin correspond à un pixel disponible : étirer un viewBox fixe agrandissait également les
  // caractères et la hauteur des lignes sur grand écran. La petite fenêtre fait défiler le dessin à sa largeur minimale.
  const largeur = Math.max(LARGEUR_MIN, Math.floor(mesure.width || LARGEUR_MIN));
  const gauche = Math.min(420, Math.max(280, Math.round(largeur * 0.27)));
  const longueur = largeur - gauche;
  const jourJ = aujourdhui();
  const debut = Date.UTC(annee, 0, 1),
    fin = Date.UTC(annee + 1, 0, 1);
  const jours = (fin - debut) / 864e5;
  const echelle = longueur / jours;
  const position = (date: string) => ((Date.parse(date.slice(0, 10) + 'T00:00:00Z') - debut) / 864e5) * echelle;
  const bornees = (v: number) => Math.max(0, Math.min(longueur, v));
  const groupes = TYPES_ACTION_PLAN.filter((t) => filtre === 'all' || filtre === t).map((type) => ({
    type,
    actions: d.plans
      .filter((p) => p.type === type && p.status !== 'Annulé')
      .filter((p) => {
        const a = p.start || p.done,
          b = p.end || p.start || p.done;
        return a && b && Date.parse(b) >= debut && Date.parse(a) < fin;
      })
      .sort((a, b) => a.start.localeCompare(b.start)),
  }));
  let ligne = 0;
  const lignes = groupes.map((g) => ({ ...g, ligneDebut: (ligne += 1), lignes: (ligne += g.actions.length || 1) }));
  const hauteur = ENTETE + ligne * HAUTEUR_LIGNE + 10;
  const verre = useStyleVerre();
  const jourDansAnnee = jourJ >= `${annee}-01-01` && jourJ < `${annee + 1}-01-01`;
  const terminer = (p: ActionPlan, dx: number, echelleDepart: number) => {
    const delta = Math.round(dx / echelleDepart);
    if (delta) void onDecaler(p.id, delta);
  };
  return (
    <Stack>
      <Group justify="space-between" className="plan-planning-outils">
        {/* Un ajout par plan affiché, au bout de la barre (décision du RSSI du 08/12/2026, « Au bout de la barre »). */}
        <BarreFiltres
          label="Affichage et filtres"
          ajout={
            modifiable &&
            !verre &&
            TYPES_ACTION_PLAN.filter((t) => filtre === 'all' || filtre === t).map((t) => (
              <Button key={t} variant="default" onClick={() => void onAjouter(t)}>
                {PLANS[t].ajout}
              </Button>
            ))
          }
        >
          <Select
            label="Plan affiché"
            allowDeselect={false}
            value={filtre}
            onChange={(v) => setFiltre(v ?? 'all')}
            data={[
              { value: 'all', label: 'Tous les plans' },
              ...TYPES_ACTION_PLAN.map((t) => ({ value: t, label: PLANS[t].libelle })),
            ]}
          />
        </BarreFiltres>
        <Group gap="md" component="ul" className="plan-legende">
          {(
            [
              ['na', 'Planifié'],
              ['mid', 'En préparation'],
              ['ok', 'Réalisé'],
              ['hi', 'Reporté'],
              ['bad', 'En retard'],
            ] as const
          ).map(([n, l]) => (
            <li key={n}>
              <span className={`plan-pastille-pt plan-barre-${n}`} aria-hidden="true" />
              {l}
            </li>
          ))}
        </Group>
      </Group>
      <div ref={mesure.ref} className="plan-planning">
        <svg
          width={largeur}
          height={hauteur}
          viewBox={`0 0 ${largeur} ${hauteur}`}
          role="group"
          aria-label={`Planning des plans ${annee}`}
          className="plan-svg"
        >
          <defs>
            <clipPath id={decoupe}>
              <rect width={gauche - 8} height={hauteur} />
            </clipPath>
          </defs>
          {MOIS.map((m, i) => {
            const x = gauche + position(`${annee}-${String(i + 1).padStart(2, '0')}-01`);
            return (
              <g key={m}>
                <line x1={x} x2={x} y1={ENTETE - 6} y2={hauteur} className="plan-grille" />
                <text x={x + 4} y={ENTETE - 12} className="plan-mois">
                  {m}
                </text>
              </g>
            );
          })}
          {jourDansAnnee && (
            <line
              x1={gauche + position(jourJ)}
              x2={gauche + position(jourJ)}
              y1={ENTETE - 6}
              y2={hauteur}
              className="plan-aujourdhui"
            >
              <title>Aujourd’hui</title>
            </line>
          )}
          {lignes.map((g) => {
            const s = planStatistiques(d.plans, g.type, annee, jourJ);
            const y0 = ENTETE + (g.ligneDebut - 1) * HAUTEUR_LIGNE;
            const titreGroupe = `${PLANS[g.type].plan} — ${s.realises}/${s.total} ${accord(s.realises, 'réalisé')}${s.enRetard ? `, ${s.enRetard} en retard` : ''}`;
            return (
              <g key={g.type}>
                <text x={4} y={y0 + 18} className="plan-groupe" clipPath={`url(#${decoupe})`}>
                  <title>{titreGroupe}</title>
                  {PLANS[g.type].libelle} · {s.realises}/{s.total}
                  {s.enRetard ? ` · ${s.enRetard} en retard` : ''}
                </text>
                {g.actions.length === 0 && (
                  <text x={gauche + 6} y={y0 + HAUTEUR_LIGNE + 18} className="plan-vide">
                    Aucune action sur l’année.
                  </text>
                )}
                {g.actions.map((p, i) => {
                  const y = y0 + (i + 1) * HAUTEUR_LIGNE;
                  const [libelle, niveau] = actionPlanEtat(p, jourJ);
                  const a = p.start || p.done,
                    b = p.end || p.start || p.done;
                  const xa = bornees(position(a)),
                    xb = bornees(position(decalerDate(b, 1)));
                  const largeurBarre = Math.max(6, xb - xa);
                  const dx = glisse?.id === p.id ? glisse.dx : 0;
                  const titre = `${p.title || '(sans titre)'} — ${libelle} — ${jour(p.start)}${p.end && p.end !== p.start ? ' au ' + jour(p.end) : ''}${p.done ? ' — réalisé le ' + jour(p.done) : ''}`;
                  return (
                    <g key={p.id}>
                      <text x={4} y={y + 18} className="plan-etiquette" clipPath={`url(#${decoupe})`}>
                        <title>{`${p.id} ${p.title || '(sans titre)'}`}</title>
                        {p.id} {p.title || '(sans titre)'}
                      </text>
                      <rect
                        x={gauche + xa + dx}
                        y={y + 4}
                        width={largeurBarre}
                        height={HAUTEUR_LIGNE - 10}
                        rx={3}
                        className={`plan-barre plan-barre-${TEINTE[niveau]}${glisse?.id === p.id ? ' plan-barre-deplacee' : ''}`}
                        tabIndex={0}
                        role="button"
                        aria-label={`${titre}. Entrée : ouvrir la fiche.${modifiable ? ' Flèches gauche et droite : décaler d’un jour ; avec Maj, de sept jours.' : ''}`}
                        onPointerDown={(e) => {
                          if (!modifiable || !p.start) return;
                          const largeurPx = e.currentTarget.ownerSVGElement?.getBoundingClientRect().width ?? largeur;
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setGlisse({ id: p.id, depart: e.clientX, dx: 0, largeurPx, largeurDessin: largeur, echelle });
                        }}
                        onPointerMove={(e) => {
                          if (glisse?.id === p.id)
                            setGlisse({
                              ...glisse,
                              dx: ((e.clientX - glisse.depart) * glisse.largeurDessin) / glisse.largeurPx,
                            });
                        }}
                        onPointerUp={() => {
                          const g2 = glisse;
                          setGlisse(null);
                          if (g2?.id !== p.id) return;
                          if (Math.abs((g2.dx * g2.largeurPx) / g2.largeurDessin) < 4) onOuvrir(p.id);
                          else terminer(p, g2.dx, g2.echelle);
                        }}
                        onPointerCancel={() => setGlisse(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOuvrir(p.id);
                          } else if (modifiable && p.start && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
                            e.preventDefault();
                            void onDecaler(p.id, (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 7 : 1));
                          }
                        }}
                      >
                        <title>{titre}</title>
                      </rect>
                      {p.done && Date.parse(p.done) >= debut && Date.parse(p.done) < fin && (
                        <text x={gauche + position(p.done)} y={y + 19} className="plan-realise">
                          ✓<title>{`Réalisé le ${jour(p.done)}`}</title>
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
    </Stack>
  );
}

/* ------------------------------------------------------------------------------------------------ fiche d'une action */
type Champs = Omit<ActionPlan, 'id' | 'type' | 'createdAt' | 'pushedAt' | 'findings'>;
const MODIFIABLES: (keyof Champs)[] = [
  'title',
  'kind',
  'start',
  'end',
  'done',
  'status',
  'owner',
  'provider',
  'audience',
  'notes',
  'proof',
  'planned',
  'attended',
  'duration',
  'participation',
  'success',
  'indicator',
  'items',
  'scope',
  'auditor',
  'scenario',
  'systems',
  'objectives',
  'result',
  'retex',
];

function DetailsPlan({ compact, titre, children }: { compact: boolean; titre: string; children: ReactNode }) {
  return compact ? (
    <details className="vb-plan-details">
      <summary>{titre}</summary>
      {children}
    </details>
  ) : (
    <>{children}</>
  );
}

export function LecturePlan({ p, d }: { p: ActionPlan; d: Donnees }) {
  const dates = p.start
    ? jour(p.start) + (p.end && p.end !== p.start ? ' – ' + jour(p.end) : '')
    : p.end
      ? 'Fin le ' + jour(p.end)
      : 'À programmer';
  const donnees: [string, ReactNode][] = [
    ['Date prévue', dates],
    ['Responsable', p.owner || 'Non attribué'],
    [PLANS[p.type].libelleGenre, p.kind],
    ['Réalisé le', p.done && jour(p.done)],
    ['Organisme', p.provider],
    ['Public', p.audience],
  ];
  if (p.type === 'audit') donnees.push(['Périmètre ou thème', p.scope]);
  if (p.type === 'exo') donnees.push(['Systèmes concernés', p.systems]);
  if (p.type === 'sensi' && p.indicator)
    donnees.push(['Indicateur', d.indicateurs.find((i) => i.id === p.indicator)?.name || p.indicator]);
  return (
    <section className="vb-plan-lecture">
      <h3>{p.title || 'Action sans intitulé'}</h3>
      <dl>
        {donnees.map(([label, valeur]) =>
          valeur ? (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{valeur}</dd>
            </div>
          ) : null,
        )}
      </dl>
      <div className="vb-plan-chiffres">
        <DetailsDalle p={p} />
      </div>
      {p.type === 'audit' && p.items.length > 0 && (
        <details>
          <summary>Mesures auditées</summary>
          <ul>
            {p.items.map((id) => {
              const m = d.mesures.find((m) => m.id === id);
              return <li key={id}>{m ? m.code + ' · ' + m.titre : id}</li>;
            })}
          </ul>
        </details>
      )}
      {p.type === 'exo' && (p.scenario || p.objectives || p.retex) && (
        <details>
          <summary>Scénario et retour d’expérience</summary>
          {p.scenario && <p>{p.scenario}</p>}
          {p.objectives && <p>Objectifs · {p.objectives}</p>}
          {p.retex && <p>Retour · {p.retex}</p>}
        </details>
      )}
      {p.proof && (
        <p>
          {estLien(p.proof) ? (
            <Anchor href={p.proof} target="_blank" rel="noopener noreferrer">
              Ouvrir la preuve ↗
            </Anchor>
          ) : (
            <>
              <small>Preuve</small>
              {p.proof}
            </>
          )}
        </p>
      )}
      {p.notes && (
        <p>
          <small>Notes</small>
          {p.notes}
        </p>
      )}
    </section>
  );
}

function FicheAction({
  compact,
  creer,
  action,
  d,
  modifiable,
  onDone,
  onChange,
}: {
  compact: boolean;
  creer?: (champs: Partial<Champs>) => Promise<void>;
  action: ActionPlan;
  d: Donnees;
  modifiable: boolean;
  onDone: () => void;
  onChange: () => Promise<void>;
}) {
  const peutSupprimer = useCan()('pilotage', 'supprimer');
  const [edition, setEdition] = useState(false);
  const lecture = compact && !creer && !edition;
  const def = PLANS[action.type];
  const initial = Object.fromEntries(MODIFIABLES.map((k) => [k, action[k]])) as Champs;
  const [v, setV] = useState<Champs>(initial);
  const [erreur, setErreur] = useState<unknown>(null);
  const [info, setInfo] = useState('');
  const [occupe, setOccupe] = useState(false);
  const modifie = MODIFIABLES.filter((k) => JSON.stringify(v[k]) !== JSON.stringify(initial[k]));
  const regler = <K extends keyof Champs>(k: K, valeur: Champs[K]) => setV((x) => ({ ...x, [k]: valeur }));
  const texte = (k: keyof Champs, label: string, o: { type?: string; area?: boolean; placeholder?: string } = {}) =>
    o.area ? (
      <Textarea
        label={label}
        autosize
        minRows={2}
        disabled={!modifiable}
        value={v[k] as string}
        placeholder={o.placeholder}
        onChange={(e) => regler(k, e.currentTarget.value as never)}
      />
    ) : (
      <TextInput
        label={label}
        required={!!creer && k === 'title'}
        type={o.type}
        disabled={!modifiable}
        value={v[k] as string}
        placeholder={o.placeholder}
        onChange={(e) => regler(k, e.currentTarget.value as never)}
      />
    );
  const lancer = async (fn: () => Promise<string | void>) => {
    try {
      setErreur(null);
      setInfo('');
      setOccupe(true);
      const message = await fn();
      await onChange();
      if (message) setInfo(message);
    } catch (e) {
      setErreur(e);
    } finally {
      setOccupe(false);
    }
  };
  const enregistrer = () =>
    lancer(async () => {
      const corps = Object.fromEntries(modifie.map((k) => [k, v[k]]));
      if (creer) return creer({ ...corps, start: v.start });
      await api('PATCH', `/api/plans/${encodeURIComponent(action.id)}`, { body: corps });
      if (compact) {
        setEdition(false);
        return;
      }
      return 'Modifications enregistrées.';
    });
  const changerStatut = (statut: string | null) => {
    if (!statut) return;
    setV((x) => ({ ...x, status: statut, done: statut === 'Réalisé' && !x.done ? aujourdhui() : x.done }));
  };
  const [libelle, niveau] = actionPlanEtat(lecture ? action : v, aujourdhui());
  const action_ = (url: string, texteOk: (r: never) => string) => () =>
    lancer(async () => texteOk((await api('POST', `/api/plans/${encodeURIComponent(action.id)}/${url}`)) as never));
  const enregistre = lecture || (!creer && modifie.length === 0);
  const sensi = d.indicateurs;
  const mesures = (['ISO', 'A', 'HDS'] as const).map((ref) => ({
    group: REF_MESURES[ref]!,
    items: d.mesures.filter((m) => m.ref === ref).map((m) => ({ value: m.id, label: `${m.code} ${m.titre}` })),
  }));
  const supprimer =
    !creer && modifiable && peutSupprimer ? (
      <ConfirmButton
        message={`Supprimer ${action.id} ? Cette action disparaîtra aussi de l’outil historique.`}
        onConfirm={() =>
          lancer(async () => {
            await api('DELETE', `/api/plans/${encodeURIComponent(action.id)}`);
            onDone();
          })
        }
        disabled={occupe}
        aria-label="Supprimer l’action"
        variant={compact ? 'subtle' : 'light'}
      >
        {compact ? (
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
          </svg>
        ) : (
          'Supprimer'
        )}
      </ConfirmButton>
    ) : null;
  const ouvrirEdition = (actif: boolean) => {
    setV(initial);
    setInfo('');
    setErreur(null);
    setEdition(actif);
  };
  const actions =
    !creer &&
    (!compact || lecture) &&
    (action.type === 'audit' ||
      action.type === 'exo' ||
      (action.type === 'sensi' && action.status === 'Réalisé' && action.indicator));
  return (
    <Stack className={compact ? 'vb-plan-fiche' : undefined}>
      <ErrorAlert error={erreur} />
      {info && <Alert color="green">{info}</Alert>}
      {compact ? (
        <div className="vb-plan-barre">
          {!creer && <StatusChip etat={ETAT[niveau]}>{libelle}</StatusChip>}
          <span>{def.reference}</span>
          {modifiable &&
            (lecture ? (
              <button className="vb-plan-modifier" type="button" onClick={() => ouvrirEdition(true)} disabled={occupe}>
                <svg
                  viewBox="0 0 24 24"
                  width="15"
                  height="15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden="true"
                >
                  <path d="m4 16 13-13 4 4-13 13H4zM14 6l4 4" />
                </svg>
                Modifier
              </button>
            ) : (
              <>
                {supprimer}
                {!creer && (
                  <button type="button" disabled={occupe} onClick={() => ouvrirEdition(false)}>
                    Annuler
                  </button>
                )}
                <Button
                  size="compact-sm"
                  disabled={enregistre || occupe || (!!creer && !v.title.trim())}
                  onClick={() => void enregistrer()}
                >
                  Enregistrer
                </Button>
              </>
            ))}
        </div>
      ) : (
        <Group>
          <StatusChip etat={ETAT[niveau]}>{libelle}</StatusChip>
          <Text size="xs" c="dimmed">
            Références : {def.reference}
          </Text>
        </Group>
      )}
      {lecture ? (
        <LecturePlan p={action} d={d} />
      ) : (
        <>
          {texte('title', 'Intitulé de l’action')}
          <div className="grille-formulaire">
            <div className="grille-formulaire__champs">
              {texte('start', 'Date prévue', { type: 'date' })}
              {texte('end', 'Date de fin (facultatif)', { type: 'date' })}
              <Select
                label="Statut"
                allowDeselect={false}
                disabled={!modifiable}
                data={[...STATUTS_PLAN]}
                value={v.status || 'Planifié'}
                onChange={changerStatut}
              />
              {texte('done', 'Réalisé le', { type: 'date' })}
              {texte('owner', 'Responsable')}
            </div>
          </div>
          <DetailsPlan
            compact={compact}
            titre={
              action.type === 'formation'
                ? 'Organisme et participants'
                : action.type === 'audit'
                  ? 'Auditeur et mesures'
                  : action.type === 'sensi'
                    ? 'Public et résultats'
                    : 'Scénario et résultats'
            }
          >
            <div className="grille-formulaire">
              <div className="grille-formulaire__champs">
                {texte('provider', action.type === 'sensi' ? 'Plateforme ou prestataire' : 'Prestataire ou organisme')}
                {texte('audience', 'Public ou population cible')}
                <Select
                  label={def.libelleGenre}
                  allowDeselect={false}
                  disabled={!modifiable}
                  data={[...new Set([...def.genres, ...(v.kind ? [v.kind] : [])])]}
                  value={v.kind || def.genres[0]}
                  onChange={(x) => x && regler('kind', x)}
                />
                {action.type === 'formation' && (
                  <>
                    {texte('duration', 'Durée (heures)')}
                    {texte('planned', 'Participants prévus')}
                    {texte('attended', 'Participants présents')}
                  </>
                )}
                {action.type === 'sensi' && (
                  <>
                    {texte('participation', 'Taux de participation (%)')}
                    {texte('success', 'Taux de réussite (%)')}
                    <Select
                      label="Indicateur alimenté"
                      clearable
                      disabled={!modifiable}
                      data={sensi.map((i) => ({
                        value: i.id,
                        label: `${i.id} — ${i.name}${i.auto ? ' (calculé)' : ''}`,
                      }))}
                      value={v.indicator || null}
                      onChange={(x) => regler('indicator', x ?? '')}
                    />
                  </>
                )}
                {action.type === 'audit' && (
                  <>
                    {texte('scope', 'Périmètre ou thème')}
                    {texte('auditor', 'Auditeur (interne ou cabinet)')}
                  </>
                )}
                {action.type === 'exo' && (
                  <>
                    {texte('systems', 'Périmètre ou SI concernés')}
                    <Select
                      label="Résultat"
                      clearable
                      disabled={!modifiable}
                      data={[...RESULTATS_EXERCICE]}
                      value={v.result || null}
                      onChange={(x) => regler('result', (x ?? '') as never)}
                    />
                  </>
                )}
              </div>
            </div>
            {action.type === 'exo' && (
              <>
                {texte('scenario', 'Scénario', { area: true })}
                {texte('objectives', 'Objectifs (ex. RTO, RPO)', { area: true })}
                {texte('retex', 'Retour d’expérience (RETEX)', { area: true })}
              </>
            )}
            {action.type === 'audit' && (
              <MultiSelect
                label={`Mesures auditées (${v.items.length})`}
                searchable
                clearable
                disabled={!modifiable}
                data={mesures}
                value={v.items}
                onChange={(x) => regler('items', x)}
                nothingFoundMessage="Aucune mesure"
              />
            )}
          </DetailsPlan>
          <DetailsPlan compact={compact} titre="Preuve et notes">
            {texte('proof', 'Preuve (lien : attestation, rapport, compte rendu)', { placeholder: 'https://…' })}
            {estLien(v.proof) && (
              <Anchor href={v.proof} target="_blank" rel="noopener noreferrer">
                Ouvrir la preuve
              </Anchor>
            )}
            {texte('notes', 'Notes', { area: true })}
          </DetailsPlan>
        </>
      )}
      {actions && (
        <DetailsPlan compact={compact} titre="Actions associées">
          {action.type === 'audit' && (
            <Group>
              <Button
                variant="default"
                disabled={!modifiable || occupe || !enregistre || action.status !== 'Réalisé'}
                title={action.status !== 'Réalisé' ? 'Disponible quand l’audit est réalisé' : undefined}
                onClick={action_(
                  'couverture',
                  (r: { marquees: number }) =>
                    `${pluriel(r.marquees, 'mesure marquée', 'mesures marquées')} « auditée en interne ${(action.done || action.start).slice(0, 4)} ».`,
                )}
              >
                Reporter dans la couverture du cycle (audit interne {(action.done || action.start).slice(0, 4)})
              </Button>
            </Group>
          )}
          {!creer && action.type === 'sensi' && action.status === 'Réalisé' && action.indicator && (
            <Group>
              <Button
                variant="default"
                disabled={!modifiable || occupe || !enregistre}
                onClick={action_('indicateur', () => `Valeur enregistrée dans ${action.indicator}.`)}
              >
                Enregistrer le taux dans {action.indicator}
              </Button>
              {action.pushedAt && (
                <Text size="xs" c="dimmed">
                  Déjà enregistré le {jour(action.pushedAt.slice(0, 10))}
                </Text>
              )}
            </Group>
          )}
          {!creer && action.type === 'exo' && (
            <Group>
              <Button
                variant="default"
                disabled={!modifiable || occupe || !enregistre}
                onClick={action_(
                  'ecart',
                  (r: { ecart: string }) => `Action ${r.ecart} créée dans le registre des écarts.`,
                )}
              >
                Créer une action dans le registre des écarts
              </Button>
              {action.findings.length > 0 && (
                <Text size="xs" c="dimmed">
                  Actions créées : {action.findings.join(', ')}
                </Text>
              )}
            </Group>
          )}
        </DetailsPlan>
      )}
      {!compact && !creer && !enregistre && modifiable && (
        <Text size="xs" c="dimmed">
          Enregistrez d’abord vos modifications pour utiliser les actions ci-dessus.
        </Text>
      )}
      {!compact && (
        <Group justify="space-between">
          {supprimer || <span />}
          <Group>
            <Button variant="default" onClick={onDone}>
              Fermer
            </Button>
            {modifiable && (
              <Button
                disabled={enregistre || occupe || (!!creer && !v.title.trim())}
                onClick={() => void enregistrer()}
              >
                Enregistrer
              </Button>
            )}
          </Group>
        </Group>
      )}
    </Stack>
  );
}
