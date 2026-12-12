/* Fiches de synthèse par fournisseur et détail dépliable. Pastille de la carte : logo du fournisseur s'il en a un (ADR
   0119), sinon initiales. Cartes (demande du RSSI du 12/12/2026) : entièrement cliquables (le nom ouvre la fiche, lien
   étiré), en-tête, puces d'accès, pied aligné ; une seule carte dépliée, son détail sous la rangée entière (finDeRangee),
   recalculé quand la largeur change ; la carte cliquée garde sa place à l'écran. */
import { ActionIcon, Button, Menu } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { Fragment, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { retenirFocusFiche } from '@suivi/ui';
import { get } from '../api';
import { Surligne } from '../components/BarreOutils';

import {
  attentionFournisseur,
  jourFr,
  resumeCriteresLigne,
  type ChampFournisseur,
  type Fournisseur,
  type TonFournisseur,
} from './fournisseurs-types';
import {
  basculerDepli,
  colonnesOccupees,
  echeanceCertificat,
  etatEvaluation,
  ligneControle,
  finDeRangee,
  ligneEvaluee,
  moisAnnee,
  pistesDeGrille,
  signeAcces,
} from './fournisseurs-verre';
import { PastilleFournisseur } from './LogoFournisseur';

function Puce({ children, ton = 'neutral' }: { children: ReactNode; ton?: TonFournisseur }) {
  return (
    <span className="fsv-puce" data-tone={ton}>
      {children}
    </span>
  );
}

/** « SSO ✓ · MFA ✕ · HDS — » : signe coloré, valeur dite en toutes lettres aux lecteurs d'écran. */
export function AccesFournisseur({ champs }: { champs: readonly (readonly [string, string])[] }) {
  return (
    <span className="fsv-acces">
      {champs.map(([nom, valeur], i) => {
        const s = signeAcces(valeur);
        return (
          <Fragment key={nom}>
            {i > 0 && <span aria-hidden="true"> · </span>}
            <span className="fsv-acces__champ">
              {nom}{' '}
              <span className="fsv-signe" data-tone={s.ton}>
                <span aria-hidden="true">{s.signe}</span>
                <span className="fs-visually-hidden">{s.texte}</span>
              </span>
            </span>
          </Fragment>
        );
      })}
    </span>
  );
}

function Chevron() {
  return (
    <svg
      className="fsv-chevron__icone"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

interface Historique {
  id: string;
  conclusion: string;
}
/** Conclusion de l'évaluation courante : lue dans l'historique existant (même cache que la fenêtre « Historique »). */
function Conclusion({ f }: { f: Fournisseur }) {
  const q = useQuery({
    queryKey: ['suppliers', f.id, 'evaluations'],
    queryFn: () => get<Historique[]>(`/api/suppliers/${encodeURIComponent(f.id)}/evaluations`),
    enabled: !!f.current,
  });
  if (!f.current || !q.data) return null;
  const c = q.data.find((e) => e.id === f.current!.id)?.conclusion ?? q.data[0]?.conclusion ?? '';
  return <p className="fsv-texte">{c || 'Aucune conclusion rédigée.'}</p>;
}

export interface ListeFournisseursVerreProps {
  affiches: Fournisseur[];
  modifier: boolean;
  recherche: string;
  /** Date du jour (AAAA-MM-JJ), pour l'échéance des certificats et des contrôles. */
  aujourdhui: string;
  /** Ligne dépliée au premier affichage (tests) ; aucune par défaut. */
  ouvertInitial?: string | null;
  onFiche: (f: Fournisseur) => void;
  onEvaluer: (f: Fournisseur) => void;
  /** Évaluation par le clausier Conformité Numérique (Club RSSI Santé), proposée par la puce « Non évalué ». */
  onClausier?: (f: Fournisseur) => void;
  onHistorique: (f: Fournisseur) => void;
  onPerimetres: (f: Fournisseur) => void;
  onRaci: (f: Fournisseur) => void;
  cellule: (f: Fournisseur, champ: ChampFournisseur) => ReactNode;
}

const LIBELLES_EDITION: [ChampFournisseur, string][] = [
  ['sso', 'SSO'],
  ['mfa', 'MFA'],
  ['critical', 'Critique'],
  ['hds', 'HDS'],
];

function Detail({
  f,
  p,
  id,
  colonnes,
}: {
  f: Fournisseur;
  p: ListeFournisseursVerreProps;
  id: string;
  colonnes: number;
}) {
  const commande = (libelle: string, nom: string, action: () => void) => (
    <Button
      variant="default"
      className="fsv-commande"
      aria-label={`${libelle} ${nom}`}
      onClick={(e: MouseEvent<HTMLButtonElement>) => {
        retenirFocusFiche(e.currentTarget);
        action();
      }}
    >
      {libelle}
    </Button>
  );
  const criteres = resumeCriteresLigne(f.criteria);
  return (
    <div id={id} className="fsv-detail" data-colonnes={colonnes || undefined}>
      <section className="fsv-detail__corps" aria-label={`Détail de ${f.name}`}>
        <div className="fsv-detail__blocs">
          <div className="fsv-bloc">
            <h3 className="fsv-etiquette">Accès et rattachement</h3>
            <AccesFournisseur
              champs={[
                ['SSO', f.sso],
                ['MFA', f.mfa],
                ['HDS', f.hds],
              ]}
            />
            <p className="fsv-texte">{f.saas ? 'Service SaaS' : 'Hors SaaS'}</p>
            <p className="fsv-texte">
              {f.rattachement ? `Rattachement : ${f.rattachement}` : 'Rattachement non renseigné'}
            </p>
            {f.contact && <p className="fsv-texte fsv-texte--fort">{f.contact}</p>}
            {p.modifier && (
              <div className="fsv-edition" role="group" aria-label={`Modifier le suivi de ${f.name}`}>
                {LIBELLES_EDITION.map(([champ, libelle]) => (
                  <span className="fsv-edition__champ" key={champ}>
                    <span aria-hidden="true">{libelle}</span>
                    {p.cellule(f, champ)}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="fsv-bloc">
            <h3 className="fsv-etiquette">Certificats</h3>
            {!f.certs.length && (
              <p className="fsv-texte">
                {f.hds === 'Oui' || f.critical === 'Oui'
                  ? 'Certificat attendu (fournisseur critique ou hébergeur HDS).'
                  : 'Aucun certificat enregistré.'}
              </p>
            )}
            {f.certs.map((c, i) => {
              const e = echeanceCertificat(c, p.aujourdhui);
              return (
                <div className="fsv-certificat" key={i}>
                  <p className="fsv-ligne-puce">
                    <Puce ton={e.ton}>{c.type}</Puce>
                    <span>{c.validUntil ? `jusqu’au ${jourFr(c.validUntil)}` : 'validité non renseignée'}</span>
                  </p>
                  {e.alerte && (
                    <p className="fsv-alerte" data-tone={e.ton}>
                      {e.alerte}
                    </p>
                  )}
                  {(c.received || c.scope) && (
                    <p className="fsv-texte fsv-texte--discret">
                      {[c.received && `Reçu le ${jourFr(c.received)}`, c.scope && `périmètre : ${c.scope}`]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="fsv-bloc">
            <h3 className="fsv-etiquette">Contrôles périodiques</h3>
            {!f.controls.length && <p className="fsv-texte">Aucun contrôle.</p>}
            {f.controls.length > 0 && (
              <ul className="fsv-controles">
                {f.controls.map((c, i) => {
                  const l = ligneControle(c, p.aujourdhui);
                  return (
                    <li key={c.id ?? i}>
                      <span>{l.intitule}</span>
                      {l.ton ? <Puce ton={l.ton}>{l.etat}</Puce> : <span className="fsv-prevu">{l.etat}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="fsv-bloc">
            <h3 className="fsv-etiquette">Dernière évaluation</h3>
            {f.current ? (
              <p className="fsv-score">
                <span className="fsv-score__chiffre">
                  {f.current.meets} / {f.current.items}
                </span>
                <span>critère{f.current.items > 1 ? 's satisfaits' : ' satisfait'}</span>
              </p>
            ) : (
              <p className="fsv-texte">Aucune évaluation enregistrée.</p>
            )}
            <Conclusion f={f} />
            <p className="fsv-texte fsv-texte--discret">{ligneEvaluee(f)}</p>
          </div>
        </div>
        <div className="fsv-detail__commandes">
          {commande('Ouvrir la fiche', `de ${f.name}`, () => p.onFiche(f))}
          {p.modifier && commande('Nouvelle évaluation', `de ${f.name}`, () => p.onEvaluer(f))}
          {commande('Qui décide quoi', `pour ${f.name}`, () => p.onRaci(f))}
          {commande('Historique des évaluations', `de ${f.name}`, () => p.onHistorique(f))}
          {commande('Périmètres de rattachement', `de ${f.name}`, () => p.onPerimetres(f))}
          <span className="fsv-detail__note">
            <Puce ton={criteres.ton}>{criteres.texte}</Puce>
          </span>
        </div>
      </section>
    </div>
  );
}

/** Ascendant qui défile (sinon la fenêtre), pour garder la carte ouverte à sa place à l'écran. */
function defileur(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

/** Puce d'accès de la carte : « SSO ✓ », « MFA ✕ », « MFA — » ; la valeur est dite en toutes lettres. */
function PuceAcces({ nom, valeur }: { nom: string; valeur: string }) {
  const s = signeAcces(valeur);
  return (
    <span className="fsv-attribut" data-tone={s.ton}>
      {nom} <span aria-hidden="true">{s.signe}</span>
      <span className="fs-visually-hidden">{s.texte}</span>
    </span>
  );
}

/** État d'évaluation au pied de la carte. « Non évalué » devient, avec le droit de modifier, un bouton qui propose les
    deux évaluations (demande du RSSI du 12/12/2026) : clausier Conformité Numérique, ou critères personnalisés. */
function EtatEvaluationCarte({ f, p }: { f: Fournisseur; p: ListeFournisseursVerreProps }) {
  const e = etatEvaluation(f);
  if (f.current || !p.modifier) return <Puce ton={e.ton}>{e.libelle}</Puce>;
  return (
    <Menu position="bottom-start" withArrow>
      <Menu.Target>
        <button
          type="button"
          className="fsv-puce fsv-puce--bouton fsv-carte__commande"
          data-tone={e.ton}
          aria-label={`Non évalué : évaluer ${f.name}`}
        >
          {e.libelle}
          <span aria-hidden="true" className="fsv-puce__fleche">
            ▾
          </span>
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>Évaluer {f.name}</Menu.Label>
        {p.onClausier && (
          <Menu.Item onClick={() => p.onClausier?.(f)}>Clausier Conformité Numérique (Club RSSI Santé)</Menu.Item>
        )}
        <Menu.Item onClick={() => p.onEvaluer(f)}>Critères personnalisés</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}

export function ListeFournisseursVerre(p: ListeFournisseursVerreProps) {
  const [ouvert, setOuvert] = useState<string | null>(p.ouvertInitial ?? null);
  const [pistes, setPistes] = useState(0);
  const grille = useRef<HTMLDivElement>(null);
  const ancre = useRef<{ id: string; haut: number } | null>(null);
  // Pistes de la grille, relues à chaque changement de largeur (fenêtre, menu replié) : le détail suit la rangée.
  useLayoutEffect(() => {
    const g = grille.current;
    if (!g) return;
    const mesurer = () => setPistes(pistesDeGrille(getComputedStyle(g).gridTemplateColumns));
    mesurer();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', mesurer);
      return () => window.removeEventListener('resize', mesurer);
    }
    const obs = new ResizeObserver(mesurer);
    obs.observe(g);
    return () => obs.disconnect();
  }, []);
  // La carte cliquée garde sa place à l'écran quand le détail d'une rangée au-dessus se referme.
  useLayoutEffect(() => {
    const a = ancre.current;
    ancre.current = null;
    const carte = a && grille.current?.querySelector<HTMLElement>(`[data-carte="${CSS.escape(a.id)}"]`);
    if (!a || !carte) return;
    const ecart = carte.getBoundingClientRect().top - a.haut;
    if (Math.abs(ecart) >= 1) (defileur(carte) ?? window).scrollBy(0, ecart);
  }, [ouvert]);
  const basculer = (id: string, carte: HTMLElement | null) => {
    if (carte) ancre.current = { id, haut: carte.getBoundingClientRect().top };
    setOuvert((o) => basculerDepli(o, id));
  };
  const n = p.affiches.length;
  const colonnes = colonnesOccupees(pistes, n);
  const rangOuvert = p.affiches.findIndex((f) => f.id === ouvert);
  const apres = rangOuvert < 0 ? -1 : finDeRangee(rangOuvert, n, colonnes);
  const ficheOuverte = rangOuvert < 0 ? null : p.affiches[rangOuvert]!;
  const idDetail = 'fsv-detail-' + rangOuvert;
  return (
    <div ref={grille} className="vb-dalles vb-fournisseurs">
      {p.affiches.map((f, rang) => {
        const deplie = ouvert === f.id;
        const c = f.controlSummary;
        return (
          <Fragment key={f.id}>
            <article
              className="vb-dalle fsv-carte"
              data-carte={f.id}
              data-attention={attentionFournisseur(f)}
              data-ouverte={deplie || undefined}
            >
              <div className="fsv-carte__tete">
                <PastilleFournisseur id={f.id} nom={f.name} />
                <div className="fsv-carte__identite">
                  {/* Lien étiré : le bouton du nom couvre toute la carte (::after) ; les commandes restent au-dessus. */}
                  <button type="button" className="vb-titre fsv-carte__lien" onClick={() => p.onFiche(f)}>
                    <strong className="fsv-nom">
                      <Surligne texte={f.name} recherche={p.recherche} />
                    </strong>
                  </button>
                  <small className="fsv-sous">
                    {f.saas ? 'Service SaaS' : 'Hors SaaS'}
                    {f.rattachement && (
                      <>
                        {' · '}
                        <Surligne texte={f.rattachement} recherche={p.recherche} />
                      </>
                    )}
                  </small>
                </div>
              </div>
              <div className="fsv-carte__attributs">
                <PuceAcces nom="SSO" valeur={f.sso} />
                <PuceAcces nom="MFA" valeur={f.mfa} />
                {f.critical === 'Oui' && <Puce ton="bad">Critique</Puce>}
                {f.hds === 'Oui' && <Puce ton="info">HDS</Puce>}
              </div>
              <div className="fsv-carte__pied">
                <EtatEvaluationCarte f={f} p={p} />
                <span className="fsv-carte__controle">
                  <small>Contrôle · {moisAnnee(c.prochain)}</small>
                  {c.enRetard > 0 && <small className="fsv-retard">{c.enRetard} en retard</small>}
                  <ActionIcon
                    variant="default"
                    className="fsv-chevron fsv-carte__commande"
                    aria-expanded={deplie}
                    aria-controls={deplie ? idDetail : undefined}
                    aria-label={`${deplie ? 'Replier' : 'Déplier'} ${f.name}`}
                    onClick={(e: MouseEvent<HTMLButtonElement>) =>
                      basculer(f.id, e.currentTarget.closest<HTMLElement>('[data-carte]'))
                    }
                  >
                    <Chevron />
                  </ActionIcon>
                </span>
              </div>
            </article>
            {/* Détail sous la rangée entière de la carte ouverte : aucune carte de cette rangée ne bouge. */}
            {rang === apres && ficheOuverte && <Detail f={ficheOuverte} p={p} id={idDetail} colonnes={colonnes} />}
          </Fragment>
        );
      })}
    </div>
  );
}
