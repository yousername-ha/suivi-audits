/* Synthèse : cartes du tableau de bord, communes à l'accueil et à l'écran mural (/mur).
   Grille « grille-cartes » : on ajoute des colonnes sur les grands écrans au lieu d'élargir les cartes. */
import { Card, Stack, Table, Text, Title } from '@mantine/core';
import { type Synthese, pourcentage, pluriel } from '@suivi/shared';
import { Anneau, Histogramme, IconeAdministration, Jauge, StatusChip, type TeinteGraphique } from '@suivi/ui';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export type SyntheseApi = Synthese & { ecran: string | null };
export const VUES = ['synthese', 'ecarts', 'echeances', 'plan'] as const;
export type Vue = (typeof VUES)[number];
export const VUE_LABELS: Record<Vue, string> = {
  synthese: 'Synthèse',
  ecarts: 'Écarts ouverts',
  echeances: 'Échéances',
  plan: 'Plan d’audit',
};

export const fmtJour = (d: string) =>
  /^\d{4}-\d{2}-\d{2}/.test(d) ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString('fr-FR') : d || '—';

function Carte({
  titre,
  children,
  large = false,
  className = '',
  lien,
}: {
  titre: string;
  children: ReactNode;
  large?: boolean;
  className?: string;
  lien?: string;
}) {
  return (
    <Card
      withBorder
      className={`carte${large ? ' carte-large' : ''} ${className}`}
      component="section"
      aria-label={titre}
    >
      <Title order={2} size="h4" mb="xs">
        {lien ? (
          <Link className="sp-lien" to={lien}>
            {titre}
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M3 13 13 3M4 3h9v9" />
            </svg>
          </Link>
        ) : (
          titre
        )}
      </Title>
      {children}
    </Card>
  );
}

/** Chiffre d'une carte. Synthèse du Pilotage : libellé puis chiffre (décision du RSSI du 08/12/2026, `libelleEnTete`) ;
    l'écran mural (/mur, autre lot) garde pour l'instant le chiffre puis le libellé. */
function Chiffre({
  valeur,
  libelle,
  etat,
  libelleEnTete = false,
}: {
  valeur: number;
  libelle: string;
  etat?: 'erreur' | 'attention';
  libelleEnTete?: boolean;
}) {
  const texte = (
    <Text size="sm" c="dimmed" className="chiffre-cle__libelle">
      {libelle}
    </Text>
  );
  return (
    <div
      className={`chiffre-cle${etat ? ` chiffre-cle--${etat}` : ''}`}
      data-ordre={libelleEnTete ? 'libelle-chiffre' : undefined}
    >
      {libelleEnTete && texte}
      <Text className="chiffre-cle__valeur chiffres" c={etat === 'erreur' ? 'red' : etat ? 'orange' : undefined}>
        {valeur}
      </Text>
      {!libelleEnTete && texte}
    </div>
  );
}

function Repartition({ titre, valeurs }: { titre: string; valeurs: Record<string, number> }) {
  const lignes = Object.entries(valeurs).sort((a, b) => b[1] - a[1]);
  const total = lignes.reduce((s, [, n]) => s + n, 0);
  return (
    <Carte titre={titre} className="repartition-carte">
      {lignes.length ? (
        <Table>
          <Table.Tbody>
            {lignes.map(([k, n]) => (
              <Table.Tr key={k}>
                <Table.Td>
                  <span className="repartition-label">{k}</span>
                  <svg className="repartition-barre" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">
                    <rect width="100" height="4" rx="2" className="repartition-piste" />
                    <rect width={total ? (n / total) * 100 : 0} height="4" rx="2" className="repartition-valeur" />
                  </svg>
                </Table.Td>
                <Table.Td ta="right" className="chiffres">
                  {n}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      ) : (
        <Text size="sm" c="dimmed">
          Aucune donnée.
        </Text>
      )}
    </Carte>
  );
}

function Echeances({ s, large }: { s: Synthese; large?: boolean }) {
  return (
    <Carte titre="Prochaines échéances" large={large} className="echeances-carte">
      {s.echeances.length ? (
        <div className="table-wrap" role="region" aria-label="Prochaines échéances" tabIndex={0}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Échéance</Table.Th>
                <Table.Th>Élément</Table.Th>
                <Table.Th>Pilote</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {s.echeances.map((e) => (
                <Table.Tr key={e.id + e.echeance}>
                  <Table.Td className="nowrap">
                    {e.enRetard ? <StatusChip etat="erreur">{fmtJour(e.echeance)}</StatusChip> : fmtJour(e.echeance)}
                  </Table.Td>
                  <Table.Td>
                    <b>{e.type}</b> · {e.texte || e.id}
                    {e.perimetre && (
                      <Text size="xs" c="dimmed">
                        {e.perimetre}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>{e.pilote}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      ) : (
        <Text size="sm" c="dimmed">
          Aucune échéance dans la période.
        </Text>
      )}
    </Carte>
  );
}

function Plan({ s, large }: { s: Synthese; large?: boolean }) {
  if (!s.plan) return null;
  return (
    <Carte titre="Plan d’audit" large={large} className="plan-carte">
      <Stack gap="xs">
        <Text size="sm">Statut : {s.plan.statut || 'non renseigné'}</Text>
        {s.plan.jours.length ? (
          <Table>
            <Table.Tbody>
              {s.plan.jours.map((j) => (
                <Table.Tr key={j.label + j.date}>
                  <Table.Td>{j.label || 'Journée'}</Table.Td>
                  <Table.Td className="nowrap">{fmtJour(j.date)}</Table.Td>
                  <Table.Td ta="right" className="chiffres">
                    {j.creneaux} créneau{j.creneaux > 1 ? 'x' : ''}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        ) : (
          <Text size="sm" c="dimmed">
            Aucune journée planifiée.
          </Text>
        )}
      </Stack>
    </Carte>
  );
}

export const TEINTE_ECART: Record<string, TeinteGraphique> = {
  'NC maj': 'rouge',
  'NC min': 'orange',
  PS: 'violet',
  PP: 'bleu',
  Remarque: 'gris',
};

/** Écarts ouverts par type (anneau) et actions réalisées (jauge), comme le tableau de bord historique. */
function EcartsOuverts({ lien, s }: { lien?: string; s: Synthese }) {
  const e = s.ecartsOuverts;
  if (!e) return null;
  const retard = s.ecarts?.enRetard ?? 0;
  return (
    <Carte lien={lien} titre="Écarts ouverts" className="graph-carte">
      <Anneau
        titre="Écarts ouverts par type"
        parts={e.parType
          .filter((t) => t.n || t.type)
          .map((t) => ({ libelle: t.libelle, valeur: t.n, teinte: TEINTE_ECART[t.type] ?? 'gris' }))}
        centre={String(e.ouverts)}
        sousCentre="ouverts"
      />
      <Jauge
        libelle="Actions réalisées"
        valeur={e.actionsRealisees}
        max={e.actionsTotal}
        texte={`${e.actionsRealisees}/${e.actionsTotal}`}
        detail={retard ? `${pluriel(retard, 'écart')} en retard` : 'Aucun écart en retard'}
      />
    </Carte>
  );
}

/** `objectifs` : liste des objectifs du périmètre, posée sous l'anneau dans la Synthèse du Pilotage (une seule carte
    « Objectifs et indicateurs », critique Verre, constat F52, 11/12/2026). */
function Indicateurs({ lien, s, objectifs }: { lien?: string; s: Synthese; objectifs?: ReactNode }) {
  const i = s.indicateurs;
  if (!i) return null;
  return (
    <Carte lien={lien} titre="Objectifs et indicateurs" className="graph-carte">
      <Anneau
        titre="Indicateurs"
        parts={[
          { libelle: 'Atteints', valeur: i.atteints, teinte: 'vert' },
          { libelle: 'Non atteints', valeur: i.nonAtteints, teinte: 'rouge' },
          { libelle: 'Non mesurés', valeur: i.nonMesures, teinte: 'gris' },
        ]}
        centre={`${i.atteints}/${i.total}`}
        sousCentre="atteints"
      />
      {objectifs}
    </Carte>
  );
}

const pc = (n: number, d: number) => (d ? (n * 100) / d : 0);

/** Chaque segment repose sur un effectif. Les pourcentages utilisent seulement les exigences applicables. */
function BarresPilotage({
  series,
  lignes,
  proportion = false,
}: {
  series: readonly [string, TeinteGraphique][];
  lignes: { nom: string; valeurs: number[]; base: number }[];
  proportion?: boolean;
}) {
  const max = Math.max(1, ...lignes.map((l) => l.base));
  return (
    <div className="sp-barres">
      {lignes.map(({ nom, valeurs, base }) => {
        const echelle = proportion ? base : max;
        const detail = series
          .map(
            ([label], i) =>
              label + ' ' + (proportion ? (base ? pourcentage(pc(valeurs[i]!, base), 1) : '–') : valeurs[i]!),
          )
          .join(' · ');
        return (
          <div className="sp-ligne" key={nom}>
            <div>
              <span>{nom}</span>
              <b>
                {proportion
                  ? base
                    ? pourcentage(pc(valeurs[0]!, base), 1)
                    : 'Non applicable'
                  : valeurs[0]! + ' / ' + base}
              </b>
            </div>
            <svg role="img" aria-label={nom + ' · ' + detail} viewBox="0 0 100 8" preserveAspectRatio="none">
              <title>{detail}</title>
              <rect width="100" height="8" className="graph-piste-jauge" />
              {series.map(
                ([label, teinte], i) =>
                  valeurs[i]! > 0 && (
                    <rect
                      key={label}
                      x={pc(
                        valeurs.slice(0, i).reduce((a, b) => a + b, 0),
                        echelle,
                      )}
                      width={pc(valeurs[i]!, echelle)}
                      height="8"
                      className={'graph-barre graph-' + teinte}
                    />
                  ),
              )}
            </svg>
          </div>
        );
      })}
      <div className="sp-legende">
        {series.map(([label, teinte], i) => (
          <span key={label}>
            <i className={'graph-pastille graph-' + teinte} />
            {label}
            {!proportion && <b>{lignes.reduce((n, l) => n + l.valeurs[i]!, 0)}</b>}
          </span>
        ))}
      </div>
    </div>
  );
}

function Conformite({ verre, lien, s }: { verre?: boolean; lien?: string; s: Synthese }) {
  const c = s.conformite;
  if (!c || !c.some((r) => r.exigences)) return null;
  return (
    <Carte lien={lien} titre="Conformité par référentiel" className="graph-carte">
      {verre ? (
        <BarresPilotage
          proportion
          series={[
            ['Mise en œuvre totale', 'vert'],
            ['Partielle', 'orange'],
            ['Insuffisante', 'rouge'],
            ['Non renseignée', 'gris'],
          ]}
          lignes={c
            .filter((r) => r.exigences)
            .map((r) => ({
              nom: r.libelle,
              base: r.applicables,
              valeurs: [r.total, r.partiel, r.insuffisant, r.nonRenseigne],
            }))}
        />
      ) : (
        <Histogramme
          titre="Niveau de mise en œuvre des exigences applicables, en pourcentage (déclaration d’applicabilité)"
          categories={c
            .filter((r) => r.exigences)
            .map((r) => ({
              libelle: r.libelle,
              valeurs: {
                t: pc(r.total, r.applicables),
                p: pc(r.partiel, r.applicables),
                i: pc(r.insuffisant, r.applicables),
                n: pc(r.nonRenseigne, r.applicables),
              },
            }))}
          series={[
            { cle: 't', libelle: 'Total', teinte: 'vert' },
            { cle: 'p', libelle: 'Partiel', teinte: 'orange' },
            { cle: 'i', libelle: 'Insuffisant', teinte: 'rouge' },
            { cle: 'n', libelle: 'Non renseigné', teinte: 'gris' },
          ]}
          max={100}
          format={(v) => pourcentage(v)}
        />
      )}
      <Text size="xs" c="dimmed" mt="xs">
        Déclaration interne : ce n’est ni un taux de conformité certifié ni le résultat d’un audit.
      </Text>
    </Carte>
  );
}

function Plans({ verre, lien, s }: { verre?: boolean; lien?: string; s: Synthese }) {
  const p = s.plans;
  if (!p) return null;
  return (
    <Carte lien={lien} titre={`Plans du SMSI ${p.annee}`} className="graph-carte">
      {verre ? (
        p.types.some((t) => t.realises + t.aVenir + t.enRetard > 0) ? (
          <BarresPilotage
            series={[
              ['Réalisé', 'vert'],
              ['À venir', 'bleu'],
              ['En retard', 'rouge'],
            ]}
            lignes={p.types.map((t) => ({
              nom: t.libelle,
              base: t.realises + t.aVenir + t.enRetard,
              valeurs: [t.realises, t.aVenir, t.enRetard],
            }))}
          />
        ) : (
          <p>Aucune action planifiée en {p.annee}.</p>
        )
      ) : (
        <Histogramme
          titre={`Actions des plans ${p.annee} par type et par état`}
          categories={p.types.map((t) => ({
            libelle: t.libelle,
            valeurs: { r: t.realises, v: t.aVenir, l: t.enRetard },
          }))}
          series={[
            { cle: 'r', libelle: 'Réalisé', teinte: 'vert' },
            { cle: 'v', libelle: 'À venir', teinte: 'bleu' },
            { cle: 'l', libelle: 'En retard', teinte: 'rouge' },
          ]}
          vide={`Aucune action planifiée en ${p.annee}.`}
        />
      )}
    </Carte>
  );
}

/** Actions et tâches récurrentes des registres (tous les périmètres lisibles, chaque élément compté une fois).
    `libelleEnTete` : libellé puis chiffre (synthèse du Pilotage) ; l'écran mural garde son ordre (autre lot). */
function Actions({ lien, s, libelleEnTete = false }: { lien?: string; s: Synthese; libelleEnTete?: boolean }) {
  const a = s.actions,
    r = s.recurrences;
  if (!a && !r) return null;
  return (
    <Carte lien={lien} titre="Actions et tâches récurrentes" className="ecarts-carte">
      <div className="chiffres-grille">
        {a && <Chiffre libelleEnTete={libelleEnTete} valeur={a.ouvertes} libelle="actions ouvertes" />}
        {a && (
          <Chiffre
            libelleEnTete={libelleEnTete}
            valeur={a.enRetard}
            libelle="actions en retard"
            etat={a.enRetard ? 'erreur' : undefined}
          />
        )}
        {r && <Chiffre libelleEnTete={libelleEnTete} valeur={r.series} libelle="séries actives" />}
        {r && (
          <Chiffre
            libelleEnTete={libelleEnTete}
            valeur={r.occurrencesEnRetard}
            libelle="occurrences en retard"
            etat={r.occurrencesEnRetard ? 'erreur' : undefined}
          />
        )}
      </div>
      {a && a.total > 0 && (
        <Jauge
          libelle="Actions terminées"
          valeur={a.terminees}
          max={a.total}
          texte={`${a.terminees}/${a.total}`}
          detail={pluriel(r?.occurrencesOuvertes ?? 0, 'occurrence ouverte', 'occurrences ouvertes')}
        />
      )}
    </Carte>
  );
}

/** Risques et continuité d'activité. */
function Risques({ lien, s, libelleEnTete = false }: { lien?: string; s: Synthese; libelleEnTete?: boolean }) {
  const r = s.risques,
    c = s.continuite,
    inc = s.incidents;
  if (!r && !c && !inc) return null;
  // Cinq chiffres : grille régulière de cinq colonnes sur grand écran, au lieu de quatre puis un seul (constat F52).
  const nombre = (r ? 3 : 0) + (c ? 1 : 0) + (inc ? 1 : 0);
  return (
    <Carte lien={lien} titre="Risques et continuité" className="ecarts-carte">
      <div className={`chiffres-grille${nombre === 5 ? ' chiffres-grille--cinq' : ''}`}>
        {r && <Chiffre libelleEnTete={libelleEnTete} valeur={r.total} libelle="risques" />}
        {r && (
          <Chiffre
            libelleEnTete={libelleEnTete}
            valeur={r.sansDecision}
            libelle="sans appréciation validée"
            etat={r.sansDecision ? 'attention' : undefined}
          />
        )}
        {r && (
          <Chiffre
            libelleEnTete={libelleEnTete}
            valeur={r.revueEchue}
            libelle="revues échues"
            etat={r.revueEchue ? 'attention' : undefined}
          />
        )}
        {c && <Chiffre libelleEnTete={libelleEnTete} valeur={c.plans} libelle="plans de continuité et de reprise" />}
        {inc && (
          <Chiffre
            libelleEnTete={libelleEnTete}
            valeur={inc.ouverts}
            libelle="incidents ouverts"
            etat={inc.securiteOuverts ? 'attention' : undefined}
          />
        )}
      </div>
    </Carte>
  );
}

/** Tableau de bord graphique du Pilotage (lot U2) : mêmes agrégats que la synthèse, centrés sur le SMSI. */
export function CartesPilotage({
  s,
  objectifs,
  liens,
  verre,
}: {
  verre?: boolean;
  liens?: { pilotage: boolean; ecarts: boolean };
  s: Synthese;
  objectifs?: ReactNode;
}) {
  return (
    <div className="grille-cartes synthese-grille">
      <Indicateurs lien={liens?.pilotage ? '/pilotage/indicateurs' : undefined} s={s} objectifs={objectifs} />
      <EcartsOuverts lien={liens?.ecarts ? '/pilotage/amelioration' : undefined} s={s} />
      <Conformite verre={verre} lien={liens?.pilotage ? '/pilotage/applicabilite' : undefined} s={s} />
      <Plans verre={verre} lien={liens?.pilotage ? '/pilotage/plans-calendrier' : undefined} s={s} />
      <Actions lien={liens?.ecarts ? '/pilotage/actions' : undefined} s={s} libelleEnTete />
      <Risques lien={liens?.pilotage ? '/pilotage/risques' : undefined} s={s} libelleEnTete />
    </div>
  );
}

/** Cartes de la synthèse. vue : sous-ensemble affiché (rotation de l'écran mural). */
export function SyntheseCartes({ s, vue = 'synthese', extra }: { s: Synthese; vue?: Vue; extra?: ReactNode }) {
  const e = s.ecarts;
  const chiffres = e && (
    <Carte titre="Écarts" className="ecarts-carte">
      <div className="chiffres-grille">
        <Chiffre valeur={e.ouverts} libelle="ouverts" />
        <Chiffre valeur={e.enRetard} libelle="en retard" etat={e.enRetard ? 'erreur' : undefined} />
        <Chiffre valeur={e.aEcheance} libelle="à échéance proche" etat={e.aEcheance ? 'attention' : undefined} />
        <Chiffre valeur={e.total} libelle="au total" />
      </div>
    </Carte>
  );
  const audit = (
    <Carte titre="Prochain audit" className="audit-carte">
      <span className="audit-symbole" aria-hidden="true">
        <IconeAdministration />
      </span>
      {s.prochainAudit ? (
        <Stack gap="2xs">
          <Text className="chiffre-cle__valeur chiffres">{fmtJour(s.prochainAudit.date)}</Text>
          <Text size="sm" c="dimmed">
            {[s.prochainAudit.annee, s.prochainAudit.libelle].filter(Boolean).join(' — ') || 'Date à confirmer'}
          </Text>
          {s.auditInterne && <Text size="sm">Audit interne : {fmtJour(s.auditInterne)}</Text>}
        </Stack>
      ) : (
        <Text size="sm" c="dimmed">
          Non planifié ou non visible avec vos droits.
        </Text>
      )}
    </Carte>
  );
  const mesures = s.mesures && (
    <Repartition
      titre={`Mesures suivies (${s.mesures.total})`}
      valeurs={Object.fromEntries(
        Object.entries(s.mesures.parReferentiel).map(([k, n]) => [
          k === 'A' ? 'ISO 27001, Annexe A' : k === 'ISO' ? 'ISO 27001, clauses' : k || 'Autre',
          n,
        ]),
      )}
    />
  );
  return (
    <div className="grille-cartes synthese-grille">
      {vue === 'synthese' && (
        <>
          {audit}
          {chiffres}
          <Conformite s={s} />
          <EcartsOuverts s={s} />
          <Indicateurs s={s} />
          <Plans s={s} />
          <Actions s={s} />
          <Risques s={s} />
          {e && <Repartition titre="Écarts par statut" valeurs={e.parStatut} />}
          {e && <Repartition titre="Écarts par classification" valeurs={e.parType} />}
          {e && <Repartition titre="Écarts par audit à l’origine" valeurs={e.parSource} />}
          {mesures}
          <Plan s={s} />
          <Echeances s={s} />
          {extra}
        </>
      )}
      {vue === 'ecarts' && (
        <>
          {chiffres}
          <EcartsOuverts s={s} />
          {e && <Repartition titre="Écarts par statut" valeurs={e.parStatut} />}
          {e && <Repartition titre="Écarts par classification" valeurs={e.parType} />}
          <Actions s={s} />
          <Echeances s={s} />
        </>
      )}
      {vue === 'echeances' && <Echeances s={s} large />}
      {vue === 'plan' && (
        <>
          {audit}
          <Plan s={s} />
        </>
      )}
    </div>
  );
}
