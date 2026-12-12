/* Fiches de synthèse par fournisseur et détail dépliable. */
import { useQuery } from '@tanstack/react-query';
import { Fragment, useState, type MouseEvent, type ReactNode } from 'react';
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
  echeanceCertificat,
  etatEvaluation,
  initiales,
  ligneControle,
  ligneEvaluee,
  prochainControleLisible,
  signeAcces,
  teinteInitiales,
} from './fournisseurs-verre';

function Puce({ children, ton = 'neutral' }: { children: ReactNode; ton?: TonFournisseur }) {
  return (
    <span className="fsv-puce" data-tone={ton}>
      {children}
    </span>
  );
}

/** « SSO ✓ · MFA ✕ · HDS — » : signe coloré, valeur dite en toutes lettres aux lecteurs d'écran. */
export function AccesFournisseur({ champs }: { champs: readonly (readonly [string, string])[] }) {
  // Critique Verre, constat F37 (11/12/2026) : une valeur inconnue se dit « non renseigné » au lieu de « ? » ; aucune
  // valeur connue : « Non renseigné » seul.
  const inconnu = (valeur: string) => signeAcces(valeur).signe === '?';
  if (champs.length && champs.every(([, v]) => inconnu(v)))
    return (
      <span className="fsv-acces fsv-vide">
        Non renseigné
        <span className="fs-visually-hidden"> ({champs.map(([nom]) => nom).join(', ')})</span>
      </span>
    );
  return (
    <span className="fsv-acces">
      {champs.map(([nom, valeur], i) => {
        const s = signeAcces(valeur);
        if (inconnu(valeur))
          return (
            <Fragment key={nom}>
              {i > 0 && <span aria-hidden="true"> · </span>}
              <span className="fsv-acces__champ fsv-vide">{nom} non renseigné</span>
            </Fragment>
          );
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

function AccesDalle({ nom, valeur }: { nom: 'SSO' | 'MFA' | 'Bastion'; valeur: string }) {
  const etat = signeAcces(valeur);
  return (
    <div>
      <dt>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {nom === 'Bastion' ? (
            <path d="M4 21V10L2 8V3h4v3h4V3h4v3h4V3h4v5l-2 2v11h-5v-5a3 3 0 0 0-6 0v5ZM4 10h16" />
          ) : nom === 'MFA' ? (
            <path d="M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 12l3 3 5-6" />
          ) : (
            <path d="M14 13a6 6 0 1 1-3-3L19 2h3v4l-3 3h-3v3h-2Z M6 16h1" />
          )}
        </svg>
        {nom}
      </dt>
      <dd data-tone={etat.ton}>{etat.texte.charAt(0).toUpperCase() + etat.texte.slice(1)}</dd>
    </div>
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
  onHistorique: (f: Fournisseur) => void;
  onPerimetres: (f: Fournisseur) => void;
  onRaci: (f: Fournisseur) => void;
  cellule: (f: Fournisseur, champ: ChampFournisseur) => ReactNode;
}

const LIBELLES_EDITION: [ChampFournisseur, string][] = [
  ['sso', 'SSO'],
  ['mfa', 'MFA'],
  ['bastion', 'Bastion'],
  ['critical', 'Critique'],
  ['hds', 'HDS'],
];

function Detail({ f, p, id }: { f: Fournisseur; p: ListeFournisseursVerreProps; id: string }) {
  const commande = (libelle: string, nom: string, action: () => void) => (
    <button
      type="button"
      className="fsv-commande"
      aria-label={`${libelle} ${nom}`}
      onClick={(e: MouseEvent<HTMLButtonElement>) => {
        retenirFocusFiche(e.currentTarget);
        action();
      }}
    >
      {libelle}
    </button>
  );
  const criteres = resumeCriteresLigne(f.criteria);
  return (
    <div id={id} className="fsv-detail">
      <section className="fsv-detail__corps" aria-label={`Détail de ${f.name}`}>
        <div className="fsv-detail__blocs">
          <div className="fsv-bloc">
            <h3 className="fsv-etiquette">Accès et rattachement</h3>
            <p className="fsv-texte">{f.saas ? 'Service SaaS' : 'Hors SaaS'}</p>
            <p className="fsv-texte">
              {f.rattachement ? `Rattachement : ${f.rattachement}` : 'Rattachement non renseigné'}
            </p>
            {f.contact && <p className="fsv-texte fsv-texte--fort">{f.contact}</p>}
          </div>
          <div className="fsv-bloc">
            <h3 className="fsv-etiquette">Sécurité</h3>
            <div
              className="fsv-suivi"
              role="group"
              aria-label={`${p.modifier ? 'Modifier le suivi' : 'Suivi'} de ${f.name}`}
            >
              {LIBELLES_EDITION.map(([champ, libelle]) => (
                <div key={champ}>
                  <span>{libelle}</span>
                  {p.cellule(f, champ)}
                </div>
              ))}
            </div>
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

export function ListeFournisseursVerre(p: ListeFournisseursVerreProps) {
  const [ouvert, setOuvert] = useState<string | null>(p.ouvertInitial ?? null);
  const basculer = (id: string) => setOuvert((o) => basculerDepli(o, id));
  return (
    <div className="vb-dalles vb-fournisseurs">
      {p.affiches.map((f, rang) => {
        const deplie = ouvert === f.id;
        const idDetail = 'fsv-detail-' + rang;
        const evaluation = etatEvaluation(f);
        const c = f.controlSummary;
        const pc = prochainControleLisible(c, p.aujourdhui);
        return (
          <Fragment key={f.id}>
            <article className="vb-dalle" data-attention={attentionFournisseur(f)} data-ouvert={deplie}>
              <button
                type="button"
                className="fsv-ouvrir"
                aria-label={`Ouvrir la fiche de ${f.name}`}
                onClick={(e) => {
                  retenirFocusFiche(e.currentTarget);
                  p.onFiche(f);
                }}
              >
                <span className="fsv-initiales" data-teinte={teinteInitiales(f.id)} aria-hidden="true">
                  <svg viewBox="0 0 48 52">
                    <path
                      d="M24 1 46 13v26L24 51 2 39V13Z"
                      fill="currentColor"
                      fillOpacity=".12"
                      stroke="currentColor"
                      strokeOpacity=".7"
                    />
                    <path d="M2 13 24 1l22 12-22-5Z" fill="currentColor" opacity=".8" />
                    <path d="M2 39 24 51l22-12-22 5Z" fill="currentColor" opacity=".48" />
                  </svg>
                  {initiales(f.name)}
                </span>
                <span>
                  <strong>
                    <Surligne texte={f.name} recherche={p.recherche} />
                  </strong>
                  <small>
                    {f.saas ? 'Service SaaS' : 'Hors SaaS'}
                    {f.rattachement && (
                      <>
                        {' '}
                        · <Surligne texte={f.rattachement} recherche={p.recherche} />
                      </>
                    )}
                    {f.critical === 'Oui' && <span data-tone="bad"> · Critique</span>}
                    {f.hds === 'Oui' && <span data-tone="info"> · HDS</span>}
                  </small>
                </span>
                <svg className="fsv-fleche" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 19 19 5M6 5h13v13" />
                </svg>
              </button>
              <dl className="fsv-protections">
                <AccesDalle nom="SSO" valeur={f.sso} />
                <AccesDalle nom="MFA" valeur={f.mfa} />
                <AccesDalle nom="Bastion" valeur={f.bastion} />
              </dl>
              <div className="fsv-pied">
                <div>
                  <span className="fsv-bilan" data-tone={evaluation.ton}>
                    {evaluation.libelle}
                  </span>
                  {(pc.titre || c.enRetard > 0) && (
                    <small
                      className="fsv-prochain"
                      data-retard={c.enRetard > 0 || pc.texte.startsWith('En retard') || undefined}
                      title={pc.titre ?? undefined}
                    >
                      Contrôle · {pc.titre ? pc.texte : `${c.enRetard} en retard`}
                      {pc.retard && ' · ' + pc.retard}
                    </small>
                  )}
                </div>
                <button
                  type="button"
                  className="fsv-deplier"
                  aria-expanded={deplie}
                  aria-controls={deplie ? idDetail : undefined}
                  aria-label={`${deplie ? 'Replier' : 'Déplier'} ${f.name}`}
                  onClick={() => basculer(f.id)}
                >
                  {deplie ? 'Replier' : 'Détails'} <Chevron />
                </button>
              </div>
            </article>
            {deplie && <Detail f={f} p={p} id={idDetail} />}
          </Fragment>
        );
      })}
    </div>
  );
}
