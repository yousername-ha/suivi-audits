/* Processus Studio (refonte Neon, lot 5, ADR 0093) : cartes regroupées par type du registre, pilotes et cinq catégories
   de rattachements ; liste compacte et critères par icônes. Présentation uniquement : la requête reste dans
   CartesProcessus et les écritures dans FicheCarteProcessus. Le corps d'une carte ouvre la consultation (clic, Entrée,
   Espace) ; le bouton centré déplie la finalité et les sous-processus. Les résultats défilent dans leur propre zone.
   Recherche et filtres des listes (refonte Verre, 27/11/2026) : vues, recherche (nom, code, pilote, finalité, type),
   puces Type, Pilote et Rattachement présent avec leur nombre, création au bout de la ligne ; les en-têtes de la liste
   compacte restent décoratifs (aria-hidden), sans filtre. */
import { useStyleVerre } from '../session';
import { Button } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { retenirFocusFiche } from '@suivi/ui';
import {
  LIBELLES_RATTACHEMENT,
  NATURES_RATTACHEMENT,
  type CarteProcessus,
  type NatureRattachement,
  type ProcessusCartes,
} from '@suivi/shared';
import { useId, useState } from 'react';
import { BoiteOutils, Surligne, type CriterePuces } from '../components/BarreOutils';
import { compterPuces } from '../components/recherche-liste';
import { ficheCliquable } from '../fiche-cliquable';
import {
  filtrerProcessus,
  regrouperProcessus,
  SANS_TYPE_PROCESSUS,
  type FiltresProcessus,
} from './processus-presentation';
import { ProcessusIcone as Icone } from './ProcessusIcone';

/** Compteurs d'une carte : une catégorie inaccessible (« — ») se distingue d'une catégorie vide (0). */
export function CompteursProcessus({
  carte,
  indisponibles,
}: {
  carte: CarteProcessus;
  indisponibles: NatureRattachement[];
}) {
  return (
    <span className="pr-counts">
      {NATURES_RATTACHEMENT.map((n) => {
        const inaccessible = carte.rattaches[n] === null || indisponibles.includes(n);
        const nombre = inaccessible ? null : (carte.rattaches[n]?.length ?? 0);
        return (
          <span
            key={n}
            data-filled={!!nombre}
            title={inaccessible ? `${LIBELLES_RATTACHEMENT[n]} : accès non disponible` : undefined}
          >
            {LIBELLES_RATTACHEMENT[n]} <b>{nombre === null ? '—' : nombre}</b>
          </span>
        );
      })}
    </span>
  );
}

const FILTRES_VIDES: FiltresProcessus = { recherche: '', type: '', pilote: '', rattachement: '' };

export function ProcessusStudio({
  donnees,
  modifiable,
  onOpen,
  onCreate,
}: {
  donnees: ProcessusCartes;
  /** Nom du périmètre : affiché par la liste « Périmètre affiché » de l'en-tête de page, plus dans le studio. */
  scopeName?: string;
  modifiable: boolean;
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  const id = useId();
  const verre = useStyleVerre();
  const [vue, setVue] = useState<'cartes' | 'liste'>('cartes');
  const [filtres, setFiltres] = useState<FiltresProcessus>(FILTRES_VIDES);
  const [deplies, setDeplies] = useState<Record<string, boolean>>({});
  // Animations en continu (ADR 0099) : seule la préférence système de mouvement réduit les arrête.
  const anime = !useReducedMotion();
  const indisponibles = NATURES_RATTACHEMENT.filter((n) => donnees.candidats[n] === null);
  const visibles = filtrerProcessus(donnees.processus, donnees.types, filtres, indisponibles);
  const groupes = regrouperProcessus(visibles, donnees.types);
  const typeDe = (p: CarteProcessus) => donnees.types.find((t) => t.code === p.family);
  const libelleType = (p: CarteProcessus) => typeDe(p)?.label || p.family || 'Sans type';
  // Les sous-processus d'une carte affichée sont tous présentés : les critères portent sur les cartes.
  const enfantsDe = (p: CarteProcessus) => donnees.processus.filter((x) => x.parent === p.id);
  const champ = (cle: keyof FiltresProcessus, valeur: string) => setFiltres((old) => ({ ...old, [cle]: valeur }));
  const reinitialiser = () => setFiltres(FILTRES_VIDES);
  const filtresActifs = Object.values(filtres).filter(Boolean).length;
  const codesTypes = [
    ...new Set([...donnees.types.map((t) => t.code), ...donnees.processus.map((p) => p.family).filter(Boolean)]),
  ];
  const optionsTypes = codesTypes.map((code) => {
    const t = donnees.types.find((x) => x.code === code);
    return { value: code, label: t ? t.label + (t.archived ? ' (archivé)' : '') : code };
  });
  const puces: CriterePuces[] = [
    {
      cle: 'type',
      libelle: 'Type de processus',
      valeur: filtres.type || null,
      options: compterPuces(donnees.processus, (p) => p.family || SANS_TYPE_PROCESSUS, {
        ordre: [...codesTypes, SANS_TYPE_PROCESSUS],
        libelle: (v) =>
          v === SANS_TYPE_PROCESSUS ? 'Sans type' : (optionsTypes.find((t) => t.value === v)?.label ?? v),
      }),
      onChange: (v) => champ('type', v ?? ''),
    },
    {
      cle: 'pilote',
      libelle: 'Pilote',
      valeur: filtres.pilote || null,
      options: compterPuces(donnees.processus, (p) => p.owner),
      onChange: (v) => champ('pilote', v ?? ''),
    },
    {
      cle: 'rattachement',
      libelle: 'Rattachement présent',
      valeur: filtres.rattachement || null,
      options: compterPuces(
        donnees.processus,
        (p) => NATURES_RATTACHEMENT.filter((n) => !indisponibles.includes(n) && !!p.rattaches[n]?.length),
        { ordre: NATURES_RATTACHEMENT, libelle: (v) => LIBELLES_RATTACHEMENT[v as NatureRattachement] ?? v },
      ),
      onChange: (v) => champ('rattachement', (v ?? '') as NatureRattachement | ''),
    },
  ];
  const sousProcessus = (p: CarteProcessus, vus = new Set<string>()) => {
    if (vus.has(p.id)) return null;
    const deja = new Set([...vus, p.id]),
      enfants = enfantsDe(p).filter((k) => !deja.has(k.id));
    return enfants.length ? (
      <ul className="pr-children">
        {enfants.map((k) => (
          <li key={k.id}>
            <button
              type="button"
              className="pr-child"
              id={`processus-open-${k.id}`}
              {...ficheCliquable(() => onOpen(k.id), `Afficher ${k.name}`)}
            >
              <span>{k.id}</span>
              {k.name}
            </button>
            {sousProcessus(k, deja)}
          </li>
        ))}
      </ul>
    ) : null;
  };
  const carte = (p: CarteProcessus) => {
    const deplie = !!deplies[p.id],
      enfants = enfantsDe(p);
    const objet = enfants.length ? `les sous-processus (${enfants.length})` : 'la finalité';
    return (
      <article key={p.id} className="pr-card carte-processus" data-id={p.id}>
        <button
          type="button"
          className="pr-card-open"
          id={`processus-open-${p.id}`}
          {...ficheCliquable(() => onOpen(p.id), `Afficher ${p.name}`)}
        >
          <span className="pr-card-header">
            <span className="pr-card-glyph">
              <Icone name="cycle" />
            </span>
            <span className="pr-code">{p.id}</span>
            <span>
              {enfants.length ? `${enfants.length} sous-processus` : p.parent ? 'Sous-processus' : 'Processus'}
            </span>
          </span>
          <strong>
            <Surligne texte={p.name} recherche={filtres.recherche} />
          </strong>
          <span className="pr-pilot">
            <Icone name="user" />
            {p.owner || 'Pilote non renseigné'}
          </span>
          <CompteursProcessus carte={p} indisponibles={indisponibles} />
        </button>
        {deplie && (
          <div className="pr-inline" id={`${id}-inline-${p.id}`}>
            <p>{p.purpose || 'Finalité non renseignée'}</p>
            {p.parent && <small>Parent : {donnees.processus.find((x) => x.id === p.parent)?.name ?? p.parent}</small>}
            {enfants.length ? sousProcessus(p) : <small>Aucun sous-processus enregistré.</small>}
          </div>
        )}
        <div className="pr-card-foot">
          <button
            type="button"
            className="pr-expand"
            aria-expanded={deplie}
            aria-controls={deplie ? `${id}-inline-${p.id}` : undefined}
            aria-label={`${deplie ? 'Masquer' : 'Afficher'} ${objet} de ${p.name}`}
            onClick={() => setDeplies((old) => ({ ...old, [p.id]: !old[p.id] }))}
          >
            {verre ? (
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d={deplie ? 'M3 10l5-5 5 5' : 'M3 6l5 5 5-5'}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              </svg>
            ) : (
              <span aria-hidden="true">{deplie ? '−' : '+'}</span>
            )}
          </button>
        </div>
      </article>
    );
  };
  return (
    <section
      className="processus-studio pr-module"
      data-motion={anime ? 'on' : 'off'}
      aria-label="Processus du périmètre"
    >
      <div className="pr-workspace">
        <BoiteOutils
          label="Outils des processus"
          total={donnees.processus.length}
          affiches={visibles.length}
          vues={[
            { value: 'cartes', label: 'Vue cartes', icone: <Icone name="grid" /> },
            { value: 'liste', label: 'Vue liste compacte', icone: <Icone name="list" /> },
          ]}
          vue={vue}
          onVue={(v) => setVue(v === 'liste' ? 'liste' : 'cartes')}
          recherche={{
            label: 'Rechercher dans les processus',
            value: filtres.recherche,
            onChange: (v) => champ('recherche', v),
            placeholder: 'Nom, code, pilote, finalité…',
          }}
          puces={verre ? [] : puces}
          onToutEffacer={reinitialiser}
          ajout={
            modifiable && (
              <Button
                onClick={(e) => {
                  retenirFocusFiche(e.currentTarget);
                  onCreate();
                }}
              >
                Ajouter un processus
              </Button>
            )
          }
        />
        {/* Chiffres du périmètre en une ligne : le bandeau « Périmètre affiché », qui répétait la liste de l'en-tête de
            page, est retiré (décision du RSSI du 18/11/2026). */}
        {!verre && (
          <p className="pr-resume">
            <span>
              <b>{donnees.processus.length}</b> processus
            </span>
            <span>
              <b>{new Set(donnees.processus.map((p) => p.family).filter(Boolean)).size}</b> types utilisés
            </span>
            <span>
              <b>{donnees.processus.filter((p) => p.owner).length}</b> pilotes renseignés
            </span>
          </p>
        )}
        <div className="pr-content" role="region" tabIndex={0} aria-label="Processus affichés">
          {!visibles.length ? (
            <div className="pr-empty">
              <h2>{filtresActifs ? 'Aucun processus dans cette vue' : 'Aucun processus pour l’instant'}</h2>
              <p>
                {filtresActifs
                  ? 'Adaptez les critères pour retrouver les activités du périmètre.'
                  : 'Créez le premier, ou dessinez-le depuis la cartographie : il apparaîtra ici.'}
              </p>
              {!!filtresActifs && (
                <Button variant="default" onClick={reinitialiser}>
                  Réinitialiser les filtres
                </Button>
              )}
            </div>
          ) : vue === 'cartes' ? (
            <div className="pr-board">
              {groupes.map((g) => {
                const libelle = g.type?.label || g.code || 'Sans type';
                return (
                  <section className="pr-lane" data-tone={g.type?.tint ?? 'gris'} key={g.code} aria-label={libelle}>
                    <header className="pr-lane-header">
                      <Icone name="tree" />
                      <h2>
                        {libelle}
                        {g.type?.archived && ' · type archivé'}
                      </h2>
                      <span>{g.racines.length}</span>
                    </header>
                    <p className="pr-lane-description">{g.type?.description || 'Processus de ce type'}</p>
                    <div className="pr-cards">{g.racines.map(carte)}</div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="pr-list">
              <div className="pr-list-head" aria-hidden="true">
                <span>Processus</span>
                <span>Type</span>
                <span>Pilote</span>
                <span>Rattachements</span>
                <span />
              </div>
              {visibles.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className="pr-row"
                  data-id={p.id}
                  data-tone={typeDe(p)?.tint ?? 'gris'}
                  id={`processus-open-${p.id}`}
                  {...ficheCliquable(() => onOpen(p.id), `Afficher ${p.name}`)}
                >
                  <span>
                    <strong>{p.name}</strong>
                    <small>
                      {p.id}
                      {p.parent && ' · sous-processus'}
                    </small>
                  </span>
                  <span>{libelleType(p)}</span>
                  <span>{p.owner || 'Non renseigné'}</span>
                  <CompteursProcessus carte={p} indisponibles={indisponibles} />
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <footer className="pr-footer">
          <span role="status">
            {visibles.length} processus affiché{visibles.length > 1 ? 's' : ''} sur {donnees.processus.length}
          </span>
          <span>Les rattachements restent dans leurs fiches d’origine.</span>
        </footer>
      </div>
    </section>
  );
}
