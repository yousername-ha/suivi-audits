/* « Mon travail » (ADR 0125) : tout ce qui attend une réponse de la personne, du plus urgent au moins urgent ; la liste à
   gauche, la réponse à droite, et l'élément suivant s'ouvre après chaque enregistrement. Repris du prototype validé par le RSSI
   le 01/01/2027. L'écran n'apporte aucune règle : il appelle les commandes de validation, de contribution et de décision. */
import {
  Alert,
  Button,
  Loader,
  Modal,
  Progress,
  SegmentedControl,
  Stack,
  TextInput,
  Textarea,
  UnstyledButton,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  dateReleve,
  jourFr,
  jourParis,
  TRAVAIL_JOURS_TRAITES,
  type DetailTravail,
  type ElementTraite,
  type ElementTravail,
  type EtatValidation,
  type MetriqueAttendue,
  type MonTravail,
  type ValidationDto,
} from '@suivi/shared';
import { Compteur, Page, PageHeader } from '@suivi/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { api, ApiError, get } from '../api';
import { ErrorAlert } from '../components/common';
import { actualiserObjectifsEtProcessus } from '../processus/actualisation';
import { IndicateursAlimentes } from '../registres/IndicateursAlimentes';
import { erreurMetrique, saisiesLisibles, TuilesMetriques } from '../registres/TuilesMetriques';
import { SelecteurPreuve } from '../registres/Validation';
import { useCan } from '../session';
import {
  aideTexte,
  brouillonVide,
  FILTRES,
  finsPlusTard,
  GROUPES,
  jourEcheance,
  jusquauMax,
  manque,
  MINIMUM,
  NATURE_LABELS,
  quand,
  QUESTIONS,
  regles,
  reponseLisible,
  reponsesPossibles,
  suivant,
  urgence,
  visibles,
  type Brouillon,
  type Filtre,
} from './reponses';

const CLE = ['grc', 'mon-travail'] as const;
type Journal = { etat: EtatValidation; metriques?: MetriqueAttendue[]; items: ValidationDto[] };
const objetUrl = (e: Pick<ElementTravail, 'smsiId' | 'id'>) => `/api/grc/${e.smsiId}/objects/${e.id}`;
const PAGES = { tache: 'recurrences', action: 'actions', decision: 'risques' } as const;

/** Fiche complète, avec le retour vers cette page ; seulement pour qui peut ouvrir la rubrique. */
function LienFiche({ e }: { e: ElementTravail }) {
  const can = useCan();
  if (!can(e.nature === 'decision' ? 'pilotage' : 'ecarts', 'lire')) return null;
  const q = new URLSearchParams({ perimetre: e.smsiId, ouvrir: e.id, retour: '/mon-travail' });
  return (
    <Link className="travail-lien" to={`/pilotage/${PAGES[e.nature]}?${q.toString()}`}>
      Ouvrir la fiche
    </Link>
  );
}

export function LigneTravail({
  e,
  actif,
  aujourdhui,
  onOuvrir,
}: {
  e: ElementTravail | ElementTraite;
  actif: boolean;
  aujourdhui: string;
  onOuvrir: () => void;
}) {
  const traite = 'reponse' in e;
  return (
    <li>
      <UnstyledButton className="travail-ligne" aria-current={actif || undefined} onClick={onOuvrir}>
        <span className="travail-ligne__texte">
          <strong>{e.nom}</strong>
          <small>
            {NATURE_LABELS[e.nature]} · {e.lieu}
            {!traite && e.etat ? ` · ${e.etat}` : ''}
            {e.equipe && (
              <span className="travail-equipe">
                {' · '}
                {e.equipe.prisPar
                  ? e.equipe.prisPar.moi
                    ? 'vous vous en chargez'
                    : `${e.equipe.prisPar.nom} s’en charge`
                  : e.equipe.nom}
              </span>
            )}
          </small>
        </span>
        <small
          className="travail-ligne__quand"
          data-retard={(!traite && urgence(e, aujourdhui) === 'retard') || undefined}
        >
          {traite ? `✓ ${reponseLisible(e)}` : quand(e, aujourdhui)}
        </small>
      </UnstyledButton>
    </li>
  );
}

function Liste({
  items,
  traites,
  actif,
  aujourdhui,
  onOuvrir,
}: {
  items: ElementTravail[];
  traites: ElementTraite[];
  actif: string | null;
  aujourdhui: string;
  onOuvrir: (id: string) => void;
}) {
  const [montre, setMontre] = useState(false);
  return (
    <section className="travail-panneau travail-liste" aria-label="À faire">
      {!items.length && <p className="travail-vide">Rien à faire ici.</p>}
      {GROUPES.map((g) => {
        const l = items.filter((i) => urgence(i, aujourdhui) === g.id);
        return (
          !!l.length && (
            <section key={g.id} className="travail-groupe" data-urgence={g.id}>
              <h2>
                {g.label} <span>{l.length}</span>
              </h2>
              <ul>
                {l.map((e) => (
                  <LigneTravail
                    key={e.id}
                    e={e}
                    actif={e.id === actif}
                    aujourdhui={aujourdhui}
                    onOuvrir={() => onOuvrir(e.id)}
                  />
                ))}
              </ul>
            </section>
          )
        );
      })}
      {!!traites.length && (
        <div className="travail-traites">
          <Button variant="default" size="xs" fullWidth aria-expanded={montre} onClick={() => setMontre(!montre)}>
            {montre ? 'Masquer' : 'Voir'} les éléments traités ({traites.length})
          </Button>
          {montre && (
            <ul>
              {traites.map((e) => (
                <LigneTravail
                  key={e.id}
                  e={e}
                  actif={e.id === actif}
                  aujourdhui={aujourdhui}
                  onOuvrir={() => onOuvrir(e.id)}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/** Pourquoi l'élément existe : ce que la personne peut en lire, jusqu'à l'élément lui-même. */
export function Origine({ detail, nom }: { detail: Pick<DetailTravail, 'origine'>; nom: string }) {
  return (
    <section>
      <h3>Pourquoi me le demande-t-on ?</h3>
      <ol className="travail-origine">
        {[...detail.origine, { type: 'Vous êtes ici', nom }].map((o, i, l) => (
          <li key={i} data-ici={i === l.length - 1 || undefined}>
            <small>{o.type}</small>
            <strong>{o.nom}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

function PriseEnCharge({ e }: { e: ElementTravail }) {
  const qc = useQueryClient();
  const [erreur, setErreur] = useState<unknown>(null);
  const [envoi, setEnvoi] = useState(false);
  if (!e.equipe) return null;
  const { prisPar, nom } = e.equipe;
  const changer = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      await api('PUT', `/api/mon-travail/${e.smsiId}/${e.id}/prise-en-charge`, { body: { pris: !prisPar } });
    } catch (x) {
      setErreur(x);
    }
    await qc.invalidateQueries({ queryKey: CLE });
    setEnvoi(false);
  };
  return (
    <div className="travail-charge">
      <span>
        {!prisPar ? `Confié au groupe ${nom}` : prisPar.moi ? 'Vous vous en chargez' : `${prisPar.nom} s’en charge`}
      </span>
      {(!prisPar || prisPar.moi || e.peutGerer) && (
        <Button variant="default" size="xs" loading={envoi} onClick={() => void changer()}>
          {prisPar ? 'Rendre au groupe' : 'Je m’en charge'}
        </Button>
      )}
      <ErrorAlert error={erreur} />
    </div>
  );
}

function Entete({ e, aujourdhui, children }: { e: ElementTravail; aujourdhui: string; children?: ReactNode }) {
  const jour = jourEcheance(e);
  const traite = 'reponse' in e;
  return (
    <div className="travail-tete">
      <div>
        <h2>{e.nom}</h2>
        <p>
          {NATURE_LABELS[e.nature]} · {e.lieu}
          {jour && ` · échéance le ${jourFr(jour)}`}
          {jour && !traite && (
            <span data-retard={urgence(e, aujourdhui) === 'retard' || undefined}> ({quand(e, aujourdhui)})</span>
          )}{' '}
          <LienFiche e={e} />
        </p>
      </div>
      {children}
    </div>
  );
}

/** Détail de l'élément et, pour une tâche, son journal de validation (métriques à relever). */
function useElement(e: ElementTravail) {
  const detail = useQuery({
    queryKey: [...CLE, 'detail', e.id],
    queryFn: () => get<DetailTravail>(`/api/mon-travail/${e.smsiId}/${e.id}`),
  });
  const journal = useQuery({
    queryKey: [...CLE, 'validations', e.id],
    queryFn: () => get<Journal>(`${objetUrl(e)}/validations`),
    enabled: e.nature === 'tache',
  });
  return { detail, journal };
}

function Repondre({
  e,
  aujourdhui,
  brouillon,
  onBrouillon,
  onPasser,
  onEnregistre,
}: {
  e: ElementTravail;
  aujourdhui: string;
  brouillon: Brouillon | undefined;
  onBrouillon: (b: Brouillon | undefined) => void;
  onPasser: () => void;
  onEnregistre: (message: string) => void;
}) {
  const qc = useQueryClient();
  const can = useCan();
  const { detail, journal } = useElement(e);
  const [erreur, setErreur] = useState<unknown>(null);
  const [refus, setRefus] = useState('');
  const [envoi, setEnvoi] = useState(false);
  // Un identifiant par commande et par élément (le composant est remonté à chaque élément) : un rejeu n'enregistre rien de plus.
  const requetes = useRef({ texte: crypto.randomUUID(), preuve: crypto.randomUUID(), reponse: crypto.randomUUID() });
  const d = detail.data;
  const pret = !!d && (e.nature !== 'tache' || !!journal.data);
  if (!pret)
    return (
      <section className="travail-panneau travail-detail" aria-label="Élément ouvert">
        <Entete e={e} aujourdhui={aujourdhui} />
        {detail.error || journal.error ? (
          <ErrorAlert error={detail.error ?? journal.error} />
        ) : (
          <Loader aria-label="Chargement de l’élément" />
        )}
      </section>
    );
  const vide = brouillonVide(e.nature);
  const b: Brouillon = brouillon ?? { ...vide, reponse: e.nature === 'action' ? (d.etat ?? '') : vide.reponse };
  const changer = (x: Partial<Brouillon>) => {
    setRefus('');
    onBrouillon({ ...b, ...x });
  };
  const metriques = e.nature === 'tache' && b.reponse === 'ok' ? (journal.data?.metriques ?? []) : [];
  const mesurees = metriques.every((m) => b.valeurs[m.id]?.trim() && !erreurMetrique(m, b.valeurs[m.id]!));
  const r = regles(e.nature, b.reponse, d.etats, metriques.length);
  const choix = reponsesPossibles(e.nature, d.etats);
  const plusTard = finsPlusTard(e.nature, d.etats);

  const envoyer = async () => {
    const texte = b.texte.trim();
    if (e.nature === 'tache')
      await api('POST', `${objetUrl(e)}/validations`, {
        body: {
          requestId: requetes.current.reponse,
          result: b.reponse,
          comment: texte,
          proofRef: b.preuve,
          ...(metriques.length
            ? { mesures: metriques.map((m) => ({ id: m.id, value: b.valeurs[m.id]!.trim() })) }
            : {}),
        },
      });
    else if (e.nature === 'decision')
      await api('POST', `/api/grc/${e.smsiId}/pilotage/decisions`, {
        ifMatch: d.version,
        body: {
          ref: 'object:' + e.id,
          decision: {
            operation: 'risk_acceptance',
            requestId: requetes.current.reponse,
            note: texte,
            date: aujourdhui,
            result: b.reponse,
            refs: b.preuve ? [b.preuve] : [],
            ...(b.reponse === 'accepted' ? { until: b.jusquau } : {}),
            confirm: 'ENREGISTRER',
          },
        },
      });
    else {
      // Le compte rendu et la preuve d'abord : si l'état est refusé ensuite, un nouvel essai ne les enregistre pas deux fois.
      if (texte)
        await api('POST', `${objetUrl(e)}/contributions/commentaire`, {
          body: { requestId: requetes.current.texte, comment: texte },
        });
      if (b.preuve)
        await api('POST', `${objetUrl(e)}/contributions/preuve`, {
          body: { requestId: requetes.current.preuve, proofRef: b.preuve },
        });
      if (b.reponse !== d.etat)
        await api('POST', `${objetUrl(e)}/contribution`, {
          ifMatch: d.version,
          body: { status: b.reponse, ...(r.reste ? {} : { justification: texte }) },
        });
    }
  };
  const valider = async () => {
    const m = manque(e.nature, b, d, d.etat, mesurees, aujourdhui);
    setRefus(m ?? '');
    setErreur(null);
    if (m) return;
    setEnvoi(true);
    try {
      await envoyer();
      const libelle = choix.find((c) => c.value === b.reponse)?.label.toLowerCase() ?? '';
      onBrouillon(undefined);
      if (e.nature === 'tache') await actualiserObjectifsEtProcessus(qc, e.smsiId);
      onEnregistre(`« ${e.nom} » : ${libelle}.`);
      await qc.invalidateQueries({ queryKey: ['grc'] });
    } catch (x) {
      setErreur(x);
      // La fiche a changé entre-temps : relue, pour que le prochain essai parte de sa version actuelle.
      if (x instanceof ApiError && (x.status === 412 || x.status === 409))
        await qc.invalidateQueries({ queryKey: CLE });
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <section className="travail-panneau travail-detail" aria-label="Élément ouvert">
      <Entete e={e} aujourdhui={aujourdhui}>
        <PriseEnCharge e={e} />
      </Entete>
      <div className="travail-colonnes">
        <div className="travail-reponse">
          {d.description && <p className="travail-description">{d.description}</p>}
          {e.fermeeLe ? (
            <Alert color="orange" title="La validation n’est plus possible">
              La fenêtre de réalisation s’est fermée le {jourFr(jourParis(new Date(e.fermeeLe)))}. Demandez à un pilote
              d’élargir la fenêtre de la tâche récurrente.
            </Alert>
          ) : (
            <>
              <h3>{QUESTIONS[e.nature]}</h3>
              <SegmentedControl
                aria-label={QUESTIONS[e.nature]}
                className="travail-choix"
                data={choix}
                value={b.reponse}
                onChange={(reponse) => changer({ reponse })}
              />
              {plusTard && <p className="travail-note">{plusTard}</p>}
              {d.niveauResiduel && (
                <p className="travail-note">
                  Niveau de risque restant : <strong>{d.niveauResiduel}</strong>
                </p>
              )}
              {d.dernier && (
                <p className="travail-note">
                  Dernier compte rendu, le {jourFr(jourParis(new Date(d.dernier.le)))} par {d.dernier.par} :{' '}
                  {d.dernier.texte}
                </p>
              )}
              <TuilesMetriques
                smsi={e.smsiId}
                metriques={metriques}
                dueAt={e.echeance}
                valeurs={b.valeurs}
                onChange={(id, v) => changer({ valeurs: { ...b.valeurs, [id]: v } })}
              />
              {e.nature === 'decision' && b.reponse === 'accepted' && (
                <TextInput
                  type="date"
                  className="travail-date"
                  label="Accepté jusqu’au"
                  description="Un an au plus."
                  min={aujourdhui}
                  max={jusquauMax(aujourdhui)}
                  value={b.jusquau}
                  onChange={(x) => changer({ jusquau: x.currentTarget.value })}
                />
              )}
              <div className="travail-champs">
                <Textarea
                  label={r.libelleTexte}
                  description={aideTexte(r.texteExige, b.texte)}
                  autosize
                  minRows={3}
                  maxRows={8}
                  maxLength={5000}
                  value={b.texte}
                  onChange={(x) => changer({ texte: x.currentTarget.value })}
                />
                <SelecteurPreuve smsi={e.smsiId} value={b.preuve} onChange={(preuve) => changer({ preuve })} />
              </div>
            </>
          )}
          <ErrorAlert error={erreur} />
          <div className="travail-fins">
            <Button variant="default" onClick={onPasser}>
              Passer pour l’instant
            </Button>
            <p role="alert">{refus}</p>
            {!e.fermeeLe && (
              <Button variant="filled" loading={envoi} onClick={() => void valider()}>
                {r.reste ? 'Enregistrer' : 'Valider'} et ouvrir le suivant
              </Button>
            )}
          </div>
        </div>
        <aside className="travail-contexte">
          <Origine detail={d} nom={e.nom} />
          {!e.fermeeLe && (
            <p className="travail-effet" role="status">
              <strong>Ce que votre réponse change.</strong> {r.effet}
            </p>
          )}
          {metriques.length > 0 && can('pilotage', 'lire') && (
            <IndicateursAlimentes
              smsi={e.smsiId}
              metriques={metriques}
              saisies={saisiesLisibles(metriques, b.valeurs)}
              date={dateReleve(e.echeance)}
            />
          )}
        </aside>
      </div>
    </section>
  );
}

function Traite({ e, aujourdhui, onRetour }: { e: ElementTraite; aujourdhui: string; onRetour: (() => void) | null }) {
  const qc = useQueryClient();
  const { detail, journal } = useElement(e);
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<unknown>(null);
  const [envoi, setEnvoi] = useState(false);
  const requete = useRef(crypto.randomUUID());
  const d = detail.data;
  const v = journal.data?.items.at(-1);
  // Une action ne se rouvre que si la politique du périmètre le permet depuis son état final.
  const reprise = d?.etats.find((s) => s.permis && !s.terminal);
  const peutRouvrir = e.peutGerer && (e.nature === 'tache' || (e.nature === 'action' && !!reprise));
  const texte = e.nature === 'tache' ? v?.comment : d?.dernier?.texte;
  const rouvrir = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      if (e.nature === 'tache')
        await api('POST', `${objetUrl(e)}/validations/reouverture`, {
          body: { requestId: requete.current, reason: motif.trim() },
        });
      else {
        await api('POST', `${objetUrl(e)}/contributions/commentaire`, {
          body: { requestId: requete.current, comment: `Réouverture : ${motif.trim()}` },
        });
        await api('POST', `${objetUrl(e)}/contribution`, { ifMatch: d!.version, body: { status: reprise!.id } });
      }
      setOuvert(false);
      notifications.show({ color: 'teal', message: 'Élément rouvert : il revient dans la liste.' });
      await qc.invalidateQueries({ queryKey: ['grc'] });
    } catch (x) {
      setErreur(x);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <section className="travail-panneau travail-detail" aria-label="Élément ouvert">
      <Entete e={e} aujourdhui={aujourdhui} />
      <div className="travail-colonnes">
        <div className="travail-reponse">
          <h3>✓ {reponseLisible(e)}</h3>
          <p className="travail-note">Répondu par vous le {jourFr(jourParis(new Date(e.le)))}.</p>
          {!!v?.mesures?.length && (
            <dl className="travail-releves">
              {v.mesures.map((m) => (
                <div key={m.id}>
                  <dt>{m.nom}</dt>
                  <dd>{m.valeur}</dd>
                </div>
              ))}
            </dl>
          )}
          {texte && (
            <div>
              <h3>Compte rendu</h3>
              <p className="travail-description">{texte}</p>
            </div>
          )}
          {v?.proofRef && (
            <div>
              <h3>Preuve</h3>
              <p>{v.proofName ?? 'Preuve non consultable'}</p>
            </div>
          )}
          <ErrorAlert error={detail.error ?? journal.error} />
          <div className="travail-fins">
            {peutRouvrir ? (
              <Button variant="default" onClick={() => setOuvert(true)}>
                Rouvrir
              </Button>
            ) : (
              <p>
                {e.nature === 'decision'
                  ? 'Une nouvelle décision se prend depuis la fiche du risque.'
                  : 'Seul un pilote peut rouvrir cet élément.'}
              </p>
            )}
            {onRetour && (
              <Button variant="filled" onClick={onRetour}>
                Revenir à la liste
              </Button>
            )}
          </div>
        </div>
        <aside className="travail-contexte">{d && <Origine detail={d} nom={e.nom} />}</aside>
      </div>
      <Modal
        opened={ouvert}
        onClose={() => setOuvert(false)}
        title="Rouvrir cet élément"
        closeButtonProps={{ 'aria-label': 'Fermer la réouverture' }}
      >
        <Stack>
          <p>Il revient dans la liste. La première réponse reste dans l’historique.</p>
          <Textarea
            label="Motif"
            description={aideTexte(true, motif)}
            autosize
            minRows={2}
            maxRows={6}
            maxLength={4000}
            data-autofocus
            value={motif}
            onChange={(x) => setMotif(x.currentTarget.value)}
          />
          <ErrorAlert error={erreur} />
          <div className="travail-fins">
            <Button variant="default" onClick={() => setOuvert(false)}>
              Annuler
            </Button>
            <Button
              variant="filled"
              loading={envoi}
              disabled={motif.trim().length < MINIMUM}
              onClick={() => void rouvrir()}
            >
              Rouvrir
            </Button>
          </div>
        </Stack>
      </Modal>
    </section>
  );
}

function ToutEstFait({ filtre, reste, onTout }: { filtre: Filtre; reste: number; onTout: () => void }) {
  return (
    <section className="travail-panneau travail-fini" role="status">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M7.5 12.5l3 3 6-7" />
      </svg>
      <h2>{reste ? `Rien à faire dans « ${FILTRES.find((f) => f.value === filtre)!.label} »` : 'Tout est à jour'}</h2>
      <p>
        {reste
          ? `Il reste ${reste} élément${reste > 1 ? 's' : ''} dans les autres catégories.`
          : 'Rien ne vous attend. Les prochaines tâches apparaîtront ici à l’approche de leur échéance.'}
      </p>
      {reste > 0 && (
        <Button variant="filled" onClick={onTout}>
          Voir tout ce qui reste
        </Button>
      )}
    </section>
  );
}

export function MonTravailPage() {
  const q = useQuery({ queryKey: CLE, queryFn: () => get<MonTravail>('/api/mon-travail') });
  const [filtre, setFiltre] = useState<Filtre>('tout');
  const [choisi, setChoisi] = useState<string | null>(null);
  const [brouillons, setBrouillons] = useState<Record<string, Brouillon | undefined>>({});
  const aujourdhui = jourParis();
  const data = q.data;
  const items = data?.items ?? [];
  const liste = visibles(items, filtre, aujourdhui);
  const traites = (data?.traites ?? []).filter((t) => filtre === 'tout' || t.nature === filtre);
  // Sans choix encore valable, le premier de la liste s'ouvre.
  const ouvert = liste.find((i) => i.id === choisi);
  const traite = ouvert ? undefined : traites.find((i) => i.id === choisi);
  const element = ouvert ?? liste[0];
  const total = items.length + (data?.traites.length ?? 0);
  const faits = data?.traites.length ?? 0;
  const filtres = FILTRES.filter((f) => f.value !== 'decision' || data?.decide);
  return (
    <Page className="page-travail">
      <PageHeader
        title="Mon travail"
        description={
          data?.decide
            ? 'Tout ce qui attend une réponse de votre part, du plus urgent au moins urgent.'
            : 'Les tâches et les actions qui vous sont confiées, à vous ou à votre groupe.'
        }
        actions={
          total > 0 && (
            <div className="travail-avance" title={`Réponses des ${TRAVAIL_JOURS_TRAITES} derniers jours comprises`}>
              <span>
                {faits} traité{faits > 1 ? 's' : ''} sur {total}
              </span>
              <span>
                {items.length} restant{items.length > 1 ? 's' : ''}
              </span>
              <Progress value={(faits / total) * 100} aria-label="Avancement" />
            </div>
          )
        }
      />
      <ErrorAlert error={q.error} />
      {q.isPending && <Loader aria-label="Chargement de votre travail" />}
      {data && (
        <>
          <div className="travail-filtres" role="group" aria-label="Nature des éléments">
            {filtres.map((f) => (
              <Button
                key={f.value}
                variant={filtre === f.value ? 'filled' : 'default'}
                size="xs"
                aria-pressed={filtre === f.value}
                rightSection={<Compteur n={items.filter((i) => f.value === 'tout' || i.nature === f.value).length} />}
                onClick={() => setFiltre(f.value)}
              >
                {f.label}
              </Button>
            ))}
            {data.tronque && <p>Seuls vos éléments les plus urgents sont affichés.</p>}
          </div>
          <div className="travail-page">
            <Liste
              items={liste}
              traites={traites}
              actif={(traite ?? element)?.id ?? null}
              aujourdhui={aujourdhui}
              onOuvrir={setChoisi}
            />
            {traite ? (
              <Traite
                key={traite.id}
                e={traite}
                aujourdhui={aujourdhui}
                onRetour={element ? () => setChoisi(element.id) : null}
              />
            ) : !element ? (
              <ToutEstFait filtre={filtre} reste={items.length} onTout={() => setFiltre('tout')} />
            ) : (
              <Repondre
                key={element.id}
                e={element}
                aujourdhui={aujourdhui}
                brouillon={brouillons[element.id]}
                onBrouillon={(b) => setBrouillons((old) => ({ ...old, [element.id]: b }))}
                onPasser={() => {
                  const s = suivant(liste, element.id);
                  if (s) setChoisi(s);
                  else notifications.show({ color: 'gray', message: 'C’est le seul élément de la liste.' });
                }}
                onEnregistre={(message) => {
                  setChoisi(suivant(liste, element.id));
                  notifications.show({ color: 'teal', message });
                }}
              />
            )}
          </div>
        </>
      )}
    </Page>
  );
}
