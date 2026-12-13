/* Vue « Scénarios » de la carte des risques, style « Verre » seulement (ADR 0118, lot 3 ; dessin validé par le RSSI) :
   une ligne par scénario opérationnel, lue dans l'ordre EBIOS RM (source et objectif, partie prenante, bien support,
   événement redouté), puis la cotation du scénario, le niveau brut et résiduel du risque lié et les mesures en place.
   Triée par niveau résiduel décroissant ; une seule ligne ouverte à la fois, qui rejoue le chemin d'attaque (Connaître,
   Rentrer, Trouver, Exploiter), place chaque mesure de prévention sous l'étape qu'elle coupe, puis l'événement redouté,
   les mesures de protection et l'impact, et liste ce qui reste à faire. L'état d'une mesure se lit par sa forme et un mot
   (pleine : en place, hachurée : en cours, contour : prévue), jamais par la couleur seule. Aucun style en ligne : les
   couleurs des niveaux passent par des attributs SVG (verre-scenarios.css, ADR 0006). */
import { Button, Popover, Select } from '@mantine/core';
import {
  ETAT_MISE_EN_OEUVRE_LABELS,
  RESPONSABLE_LABELS,
  type GrcObject,
  type LigneScenario,
  type MesureScenario,
  type NiveauScenario,
  type ScenariosEtudeOut,
} from '@suivi/shared';
import { couleurRampe } from '@suivi/ui';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { useCan } from '../session';
import { Pastille } from './EchelleRisques';
import { useRampeVerre } from './rampe-verre';
import {
  ETATS_VUE,
  LIBELLES_ETAT,
  PAS_LIGNES,
  basculerLigne,
  compterMesures,
  dateFr,
  estStructure,
  etapesDeLigne,
  etatVue,
  etudeParDefaut,
  filtrerLignes,
  mesuresDeLigne,
  motEtat,
  niveauDeLigne,
  pluriel,
  resteAFaire,
  trierLignes,
  type Comptage,
  type EtatVue,
} from './scenarios-risques';

/** Forme d'état d'une mesure (pleine, hachurée, contour, neutre) ; toujours accompagnée de son mot. */
export function FormeEtat({ etat }: { etat: EtatVue }) {
  return <span className={`ris-scen__forme ris-scen__forme--${etat}`} aria-hidden="true" />;
}

/** Texte coupé à deux lignes au plus, entier au survol (attribut title). */
function Coupe({ texte, className = '', vide }: { texte: string; className?: string; vide?: string }) {
  if (!texte) return <span className="ris-scen__vide">{vide ?? '—'}</span>;
  return (
    <span className={`ris-scen__coupe ${className}`.trim()} title={texte}>
      {texte}
    </span>
  );
}

function Niveau({ base, niveau }: { base: string; niveau: NiveauScenario | null }) {
  return (
    <span className="ris-scen__niveau">
      <span className="ris-scen__niveau-base">{base}</span>
      {niveau ? (
        <span className="ris-scen__niveau-valeur">
          {niveau.couleur && (
            <Pastille
              couleur={niveau.couleur}
              className="ris-scen__pastille"
              rang={niveau.rang}
              niveaux={niveau.niveaux}
            />
          )}
          {niveau.libelle}
        </span>
      ) : (
        <span className="ris-scen__vide">Non apprécié</span>
      )}
    </span>
  );
}

/** Barre des mesures : une case par mesure distincte, groupées par état (forme de l'état), décorative. */
function BarreMesures({ comptage }: { comptage: Comptage }) {
  return (
    <span className="ris-scen__barre" aria-hidden="true">
      {ETATS_VUE.filter((e) => comptage[e] > 0).map((e) => (
        <span key={e} className={`ris-scen__barre-groupe ris-scen__barre-groupe--${e}`}>
          {Array.from({ length: comptage[e] }, (_, i) => (
            <span key={i} className={`ris-scen__case ris-scen__forme--${e}`} />
          ))}
        </span>
      ))}
    </span>
  );
}

function detailComptage(c: Comptage) {
  return [
    c['en-cours'] && pluriel(c['en-cours'], 'en cours', 'en cours'),
    c.prevue && pluriel(c.prevue, 'prévue', 'prévues'),
    c.inconnu && pluriel(c.inconnu, 'sans état', 'sans état'),
  ]
    .filter(Boolean)
    .join(', ');
}

function Mesure({ m }: { m: MesureScenario }) {
  const e = etatVue(m);
  return (
    <li className="ris-scen__mesure">
      <FormeEtat etat={e} />
      <span className="ris-scen__mesure-texte">
        <span className="ris-scen__mesure-nom" title={m.nom}>
          {m.nom}
        </span>
        <span className="ris-scen__mesure-etat">{motEtat(e)}</span>
      </span>
    </li>
  );
}

/* Pictogrammes (traits seulement, couleur du texte). */
const Picto = ({ children, className = 'ris-scen__picto' }: { children: ReactNode; className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    {children}
  </svg>
);
export function IconeScenarios() {
  return (
    <Picto className="nav-icone">
      <path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />
    </Picto>
  );
}
const IconeBien = () => (
  <Picto>
    <rect x="4" y="4" width="16" height="6.5" rx="1.5" />
    <rect x="4" y="13.5" width="16" height="6.5" rx="1.5" />
    <path d="M8 7.2h.01M8 16.8h.01" />
  </Picto>
);
const IconeEvenement = () => (
  <Picto>
    <path d="M12 4 2.8 19.5h18.4z" />
    <path d="M12 10v4.2M12 17h.01" />
  </Picto>
);
const IconeProtection = () => (
  <Picto>
    <path d="M12 3.5 19 6.3v5c0 4.2-2.9 7.5-7 9.2-4.1-1.7-7-5-7-9.2v-5z" />
  </Picto>
);
const IconeImpact = () => (
  <Picto>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 7.5v5l3 2" />
  </Picto>
);
const Chevron = () => (
  <Picto className="ris-scen__chevron">
    <path d="m6 9 6 6 6-6" />
  </Picto>
);

/** Colonne du chemin : nœud sur le trait, titre, contenu. `trait` : liaison vers la colonne suivante. */
function Colonne({
  groupe,
  noeud,
  ton = 'normal',
  trait,
  titre,
  children,
}: {
  groupe: 'prevention' | 'visee' | 'limite';
  noeud: ReactNode;
  ton?: 'normal' | 'alerte' | 'evenement' | 'discret';
  trait: 'plein' | 'pointille' | 'aucun';
  titre: string;
  children: ReactNode;
}) {
  return (
    <div className={`ris-scen__colonne ris-scen__colonne--${groupe}`} data-trait={trait}>
      <span className={`ris-scen__noeud ris-scen__noeud--${ton}`} aria-hidden="true">
        {noeud}
      </span>
      <p className="ris-scen__col-titre">{titre}</p>
      {children}
    </div>
  );
}

function Detail({
  ligne,
  mesures,
  peutModifier,
  onOuvrir,
}: {
  ligne: LigneScenario;
  mesures: ScenariosEtudeOut['mesures'];
  peutModifier: boolean;
  onOuvrir: (id: string) => void;
}) {
  const etapes = etapesDeLigne(ligne, mesures);
  const structure = estStructure(ligne);
  const protection = [...new Set(ligne.protection)].flatMap((r) => (mesures[r] ? [mesures[r]] : []));
  const reste = resteAFaire(ligne, mesures);
  const comptage = compterMesures(mesuresDeLigne(ligne, mesures));
  const ficheId = ligne.id;
  const libelleFiche = ligne.type === 'strategique' ? 'Ouvrir le scénario stratégique' : 'Ouvrir la fiche du scénario';
  const visee = (
    <>
      <Colonne groupe="visee" noeud={<IconeBien />} trait="plein" titre="Bien support">
        {ligne.biensSupports.length ? (
          <ul className="ris-scen__liste">
            {ligne.biensSupports.map((b, i) => (
              <li key={i} className="ris-scen__col-texte" title={b}>
                {b}
              </li>
            ))}
          </ul>
        ) : (
          <p className="ris-scen__vide">
            {ligne.type === 'strategique' ? 'Mode opératoire à décrire' : 'Aucun bien support'}
          </p>
        )}
      </Colonne>
      <Colonne groupe="visee" noeud={<IconeEvenement />} ton="evenement" trait="plein" titre="Événement redouté">
        {ligne.evenements.length ? (
          <ul className="ris-scen__liste">
            {ligne.evenements.map((e, i) => (
              <li key={i} className="ris-scen__evenement">
                <span className="ris-scen__col-texte ris-scen__col-texte--fort" title={e.nom}>
                  {e.nom}
                </span>
                {e.valeurMetier && <span className="ris-scen__sous">sur {e.valeurMetier.toLowerCase()}</span>}
                {e.gravite && (
                  <span className="ris-scen__cote">
                    {e.gravite.libelle}
                    {e.gravite.rang !== null && <span className="ris-scen__code">G{e.gravite.rang}</span>}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="ris-scen__vide">Aucun événement redouté</p>
        )}
      </Colonne>
    </>
  );
  const limite = (
    <>
      <Colonne groupe="limite" noeud={<IconeProtection />} trait="plein" titre="Mesures de protection">
        {protection.length ? (
          <ul className="ris-scen__mesures">
            {protection.map((m) => (
              <Mesure key={m.ref} m={m} />
            ))}
          </ul>
        ) : (
          <p className="ris-scen__alerte">Aucune mesure de protection</p>
        )}
      </Colonne>
      <Colonne groupe="limite" noeud={<IconeImpact />} ton="discret" trait="aucun" titre="Impact">
        {ligne.evenements.some((e) => e.consequences) ? (
          <ul className="ris-scen__liste">
            {ligne.evenements
              .filter((e) => e.consequences)
              .map((e, i) => (
                <li key={i} className="ris-scen__col-texte ris-scen__col-texte--long" title={e.consequences}>
                  {e.consequences}
                </li>
              ))}
          </ul>
        ) : (
          <p className="ris-scen__vide">Impact non décrit</p>
        )}
      </Colonne>
    </>
  );
  return (
    <>
      <div className="ris-scen__chemin">
        <p className="ris-scen__groupe ris-scen__groupe--prevention">
          {structure ? 'Mode opératoire et mesures de prévention' : 'Mode opératoire'}
        </p>
        <p className="ris-scen__groupe ris-scen__groupe--visee">Ce qui est visé</p>
        <p className="ris-scen__groupe ris-scen__groupe--limite">Ce qui limite l’impact</p>
        {structure ? (
          etapes.map((e) => (
            <Colonne
              key={e.phase.id}
              groupe="prevention"
              noeud={e.phase.numero}
              ton={e.ouverte ? 'alerte' : 'normal'}
              trait={e.ouverte ? 'pointille' : 'plein'}
              titre={`${e.phase.numero} · ${e.phase.label}`}
            >
              {e.decrite ? (
                <p className="ris-scen__col-texte ris-scen__col-texte--long" title={e.libelle}>
                  {e.libelle}
                </p>
              ) : (
                <p className="ris-scen__vide">Étape non décrite</p>
              )}
              {e.ouverte && <p className="ris-scen__alerte">Aucune mesure en place</p>}
              {e.mesures.length > 0 && (
                <ul className="ris-scen__mesures">
                  {e.mesures.map((m) => (
                    <Mesure key={m.ref} m={m} />
                  ))}
                </ul>
              )}
            </Colonne>
          ))
        ) : (
          <div className="ris-scen__libre" data-trait="pointille">
            <span className="ris-scen__noeud ris-scen__noeud--discret" aria-hidden="true">
              …
            </span>
            <p className="ris-scen__col-titre">
              {ligne.type === 'strategique' ? 'Chemin d’attaque (texte libre)' : 'Séquence d’attaque (texte libre)'}
            </p>
            {ligne.sequence ? (
              <p className="ris-scen__libre-texte">{ligne.sequence}</p>
            ) : (
              <p className="ris-scen__vide">Aucune séquence saisie</p>
            )}
            <p className="ris-scen__invite">
              {ligne.type === 'strategique'
                ? 'Mode opératoire à décrire : aucun scénario opérationnel ne décline encore ce scénario stratégique.'
                : 'Le mode opératoire n’est pas encore structuré en étapes (Connaître, Rentrer, Trouver, Exploiter).'}
            </p>
            {peutModifier && (
              <Button size="sm" variant="light" className="ris-scen__structurer" onClick={() => onOuvrir(ficheId)}>
                {ligne.type === 'strategique' ? 'Ouvrir le scénario stratégique' : 'Structurer le mode opératoire'}
              </Button>
            )}
          </div>
        )}
        {visee}
        {limite}
      </div>
      <div className="ris-scen__reste">
        <p className="ris-scen__reste-titre">
          <span className="ris-scen__reste-nom">Reste à faire</span>
          <span className="ris-scen__sous">{pluriel(reste.length, 'mesure', 'mesures')}</span>
        </p>
        {reste.length ? (
          <ul className="ris-scen__reste-liste">
            {reste.map((r) => (
              <li key={r.mesure.ref} className="ris-scen__reste-ligne">
                <FormeEtat etat={r.etat} />
                <span className="ris-scen__reste-mesure" title={r.mesure.nom}>
                  {r.mesure.nom}
                </span>
                <span className="ris-scen__sous">{motEtat(r.etat)}</span>
                <span className="ris-scen__reste-suivi">
                  <span
                    title={
                      r.mesure.porteur
                        ? `${RESPONSABLE_LABELS[r.mesure.porteur.type]} : ${r.mesure.porteur.libelle}`
                        : undefined
                    }
                  >
                    {r.mesure.porteur?.libelle ?? 'Porteur non désigné'}
                  </span>
                  {' · '}
                  {r.echeance ? (
                    <span title={r.echeance.dAprèsAction ? `Action : ${r.echeance.dAprèsAction}` : undefined}>
                      {dateFr(r.echeance.date)}
                      {r.echeance.dAprèsAction && ' d’après l’action'}
                    </span>
                  ) : (
                    'sans échéance'
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="ris-scen__sous">
            {comptage.total
              ? 'Rien en cours ni prévu parmi les mesures citées.'
              : 'Aucune mesure citée par ce scénario.'}
          </p>
        )}
      </div>
      <div className="ris-scen__pied-detail">
        <p className="ris-scen__sous">
          {comptage.total
            ? `${pluriel(comptage.total, 'mesure distincte', 'mesures distinctes')} : ${comptage['en-place']} en place${
                detailComptage(comptage) ? ', ' + detailComptage(comptage) : ''
              }.`
            : 'Aucune mesure lisible n’est citée.'}
          {ligne.risques.length > 0 &&
            ` Risque lié : ${ligne.risques.map((r) => (r.code ? `${r.code} ${r.nom}` : r.nom)).join(' ; ')}.`}
        </p>
        <Button size="sm" variant="subtle" onClick={() => onOuvrir(ficheId)}>
          {libelleFiche}
        </Button>
      </div>
    </>
  );
}

function Ligne({
  ligne,
  mesures,
  ouverte,
  onBascule,
  peutModifier,
  onOuvrir,
}: {
  ligne: LigneScenario;
  mesures: ScenariosEtudeOut['mesures'];
  ouverte: boolean;
  onBascule: () => void;
  peutModifier: boolean;
  onOuvrir: (id: string) => void;
}) {
  const base = useId();
  const rampe = useRampeVerre();
  const niveau = niveauDeLigne(ligne);
  // Bande gauche : niveau résiduel sur la rampe graduée des niveaux (constat F3), comme sa pastille.
  const residuel = niveau.residuel;
  const bande =
    residuel?.couleur && rampe && residuel.rang !== null && residuel.niveaux > 0
      ? couleurRampe(residuel.couleur, residuel.rang, residuel.niveaux, rampe).fond
      : residuel?.couleur;
  const comptage = compterMesures(mesuresDeLigne(ligne, mesures));
  const evenement = ligne.evenements[0];
  const valeurs = [...new Set(ligne.evenements.flatMap((e) => (e.valeurMetier ? [e.valeurMetier] : [])))];
  return (
    <li className="ris-scen__ligne" data-ouverte={ouverte || undefined}>
      <svg className="ris-scen__bande" viewBox="0 0 4 10" preserveAspectRatio="none" aria-hidden="true">
        {bande ? (
          <rect width="4" height="10" fill={bande} />
        ) : (
          <rect width="4" height="10" className="ris-scen__bande-vide" />
        )}
      </svg>
      <button
        type="button"
        className="ris-scen__resume"
        aria-expanded={ouverte}
        aria-controls={ouverte ? base + '-detail' : undefined}
        id={base + '-ligne'}
        onClick={onBascule}
      >
        <span className="ris-scen__cellule">
          <span className="sr-only">Scénario {ligne.nom}. </span>
          <span className="ris-scen__etiquette">Source · objectif</span>
          {ligne.source ? (
            <>
              <Coupe texte={ligne.source.nom} />
              {ligne.source.objectif && (
                <span className="ris-scen__sous ris-scen__une-ligne" title={ligne.source.objectif}>
                  {ligne.source.objectif}
                </span>
              )}
            </>
          ) : (
            <span className="ris-scen__vide">Source non renseignée</span>
          )}
        </span>
        <span className="ris-scen__cellule">
          <span className="ris-scen__etiquette">Partie prenante</span>
          <Coupe texte={ligne.partiesPrenantes.join(', ')} vide="Aucune" />
        </span>
        <span className="ris-scen__cellule">
          <span className="ris-scen__etiquette">Bien support</span>
          {ligne.type === 'strategique' ? (
            <span className="ris-scen__alerte-texte">Mode opératoire à décrire</span>
          ) : (
            <Coupe texte={ligne.biensSupports.join(', ')} vide="Aucun" />
          )}
        </span>
        <span className="ris-scen__cellule">
          <span className="ris-scen__etiquette">Événement redouté</span>
          {evenement ? (
            <>
              <Coupe texte={ligne.evenements.map((e) => e.nom).join(', ')} className="ris-scen__coupe--fort" />
              {valeurs.length > 0 && (
                <span className="ris-scen__sous ris-scen__une-ligne" title={valeurs.join(', ')}>
                  {valeurs.join(', ')}
                </span>
              )}
            </>
          ) : (
            <span className="ris-scen__vide">Aucun</span>
          )}
        </span>
        <span className="ris-scen__cellule">
          <span className="ris-scen__etiquette">Cotation brute</span>
          <span className="ris-scen__cote">
            {ligne.gravite ? (
              <>
                <span className="ris-scen__une-ligne" title={ligne.gravite.libelle}>
                  {ligne.gravite.libelle}
                </span>
                {ligne.gravite.rang !== null && <span className="ris-scen__code">G{ligne.gravite.rang}</span>}
              </>
            ) : (
              <span className="ris-scen__vide">Gravité non cotée</span>
            )}
          </span>
          <span className="ris-scen__cote">
            {ligne.vraisemblance ? (
              <>
                <span className="ris-scen__une-ligne" title={ligne.vraisemblance.libelle}>
                  {ligne.vraisemblance.libelle}
                </span>
                {ligne.vraisemblance.rang !== null && (
                  <span className="ris-scen__code">V{ligne.vraisemblance.rang}</span>
                )}
              </>
            ) : (
              <span className="ris-scen__vide">Vraisemblance non cotée</span>
            )}
          </span>
        </span>
        <span className="ris-scen__cellule">
          <span className="ris-scen__etiquette">Niveau</span>
          {niveau.risque ? (
            <>
              <Niveau base="Brut" niveau={niveau.brut} />
              <Niveau base="Résiduel" niveau={niveau.residuel} />
            </>
          ) : (
            <span className="ris-scen__vide">Non apprécié</span>
          )}
        </span>
        <span className="ris-scen__cellule">
          <span className="ris-scen__etiquette">Mesures</span>
          {comptage.total ? (
            <>
              <span className="ris-scen__compte">
                {comptage['en-place']} en place sur {comptage.total}
              </span>
              {detailComptage(comptage) && <span className="sr-only">, dont {detailComptage(comptage)}</span>}
              <BarreMesures comptage={comptage} />
            </>
          ) : (
            <span className="ris-scen__vide">Aucune mesure</span>
          )}
        </span>
        <Chevron />
      </button>
      {ouverte && (
        <div className="ris-scen__detail" id={base + '-detail'} role="region" aria-labelledby={base + '-ligne'}>
          <Detail ligne={ligne} mesures={mesures} peutModifier={peutModifier} onOuvrir={onOuvrir} />
        </div>
      )}
    </li>
  );
}

/** Tableau des scénarios (déjà triés et filtrés) : une seule ligne ouverte, `ouverte` étant l'identifiant de cette ligne. */
export function TableScenarios({
  lignes,
  mesures,
  ouverte,
  onBascule,
  limite,
  onSuite,
  peutModifier,
  onOuvrir,
}: {
  lignes: readonly LigneScenario[];
  mesures: ScenariosEtudeOut['mesures'];
  ouverte: string | null;
  onBascule: (id: string) => void;
  limite: number;
  onSuite: () => void;
  peutModifier: boolean;
  onOuvrir: (id: string) => void;
}) {
  const strategiques = lignes.filter((l) => l.type === 'strategique').length;
  return (
    <div className="ris-scen__table">
      <div className="ris-scen__entete" aria-hidden="true">
        <span>Source · objectif</span>
        <span>Partie prenante</span>
        <span>Bien support</span>
        <span>Événement redouté</span>
        <span>Cotation brute</span>
        <span className="ris-scen__tri" title="Trié par niveau résiduel, du plus fort au plus faible">
          Niveau
          <Picto className="ris-scen__tri-picto">
            <path d="M7 5v14M4 16l3 3 3-3M13 7h7M13 12h5M13 17h3" />
          </Picto>
        </span>
        <span>Mesures</span>
        <span />
      </div>
      {lignes.length ? (
        <ul className="ris-scen__lignes" aria-label="Scénarios, du niveau résiduel le plus fort au plus faible">
          {lignes.slice(0, limite).map((l) => (
            <Ligne
              key={l.id}
              ligne={l}
              mesures={mesures}
              ouverte={ouverte === l.id}
              onBascule={() => onBascule(l.id)}
              peutModifier={peutModifier}
              onOuvrir={onOuvrir}
            />
          ))}
        </ul>
      ) : (
        <p className="ris-scen__aucun">Aucun scénario ne correspond à la recherche.</p>
      )}
      <div className="ris-scen__pied">
        <span>
          {Math.min(limite, lignes.length)} {lignes.length > 1 ? 'scénarios' : 'scénario'} sur {lignes.length}
          {strategiques > 0 &&
            ` · dont ${pluriel(strategiques, 'scénario stratégique à décliner', 'scénarios stratégiques à décliner')}`}
        </span>
        {lignes.length > limite && (
          <Button size="sm" variant="default" onClick={onSuite}>
            Afficher la suite
          </Button>
        )}
      </div>
    </div>
  );
}

function Aide() {
  return (
    <Popover width={340} position="bottom-start" withArrow shadow="md">
      <Popover.Target>
        <button type="button" className="ris-scen__aide" aria-label="Aide : lecture de la vue Scénarios">
          ?
        </button>
      </Popover.Target>
      <Popover.Dropdown>
        <div className="ris-scen__aide-texte">
          <p>
            <strong>Valeur métier</strong> : ce que l’établissement doit protéger (une activité, une information).{' '}
            <strong>Bien support</strong> : ce qui la porte (logiciel, serveur, prestataire).
          </p>
          <p>
            <strong>Cotation brute</strong> : gravité du scénario stratégique et vraisemblance du scénario opérationnel
            (EBIOS RM, ateliers 3 et 4). <strong>Brut</strong> et <strong>Résiduel</strong> : niveaux enregistrés du
            risque lié, avant et avec les mesures.
          </p>
          <p>
            <strong>Mesures de prévention</strong> : elles coupent le chemin d’attaque à une étape.{' '}
            <strong>Mesures de protection</strong> : elles limitent l’impact après l’événement redouté.
          </p>
        </div>
      </Popover.Dropdown>
    </Popover>
  );
}

export function ScenariosRisques({
  smsi,
  onOpen,
  recherche,
  filtresIgnores,
}: {
  smsi: string;
  onOpen: (o: GrcObject) => void;
  /** Recherche de la carte, appliquée aux lignes. */
  recherche: string;
  /** Vrai quand des filtres de la carte (propres aux risques) sont actifs : ils ne s'appliquent pas ici. */
  filtresIgnores: boolean;
}) {
  const can = useCan();
  const peutModifier = can('pilotage', 'modifier');
  const [choisie, setChoisie] = useState<string | null>(null);
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [limite, setLimite] = useState(PAS_LIGNES);
  const [erreur, setErreur] = useState<unknown>(null);
  const etudes = useQuery({
    queryKey: ['grc', smsi, 'objects', 'risk_study'],
    queryFn: () => get<{ items: GrcObject[] }>(`/api/grc/${smsi}/objects?kind=risk_study`),
  });
  const liste = useMemo(
    () => [...(etudes.data?.items ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    [etudes.data],
  );
  const id = choisie && liste.some((e) => e.id === choisie) ? choisie : (etudeParDefaut(liste)?.id ?? null);
  const vue = useQuery({
    queryKey: ['grc', smsi, 'risk-studies', id, 'scenarios'],
    queryFn: () => get<ScenariosEtudeOut>(`/api/grc/${smsi}/risk-studies/${id}/scenarios`),
    enabled: !!id,
  });
  useEffect(() => {
    setOuverte(null);
    setLimite(PAS_LIGNES);
  }, [id, recherche]);
  const lignes = useMemo(
    () => (vue.data ? trierLignes(filtrerLignes(vue.data.lignes, vue.data.mesures, recherche)) : []),
    [vue.data, recherche],
  );
  const ouvrir = async (objet: string) => {
    try {
      setErreur(null);
      onOpen(await get<GrcObject>(`/api/grc/${smsi}/objects/${objet}`));
    } catch (e) {
      setErreur(e);
    }
  };
  const etude = vue.data?.etude;
  return (
    <section className="ris-scen" aria-label="Scénarios EBIOS RM de l’étude">
      <ErrorAlert error={erreur ?? etudes.error ?? vue.error} />
      {etudes.data && !liste.length ? (
        <div className="ris-scen__etat-vide">
          <p className="ris-scen__etat-titre">Aucune étude EBIOS RM dans ce périmètre</p>
          <p className="ris-scen__sous">
            Créez une étude dans « Études EBIOS RM » : ses scénarios opérationnels apparaîtront ici.
          </p>
        </div>
      ) : (
        <>
          <div className="ris-scen__bandeau">
            <div className="ris-scen__etude">
              {liste.length > 1 ? (
                <Select
                  className="ris-scen__choix"
                  label="Étude"
                  allowDeselect={false}
                  value={id}
                  title={liste.find((e) => e.id === id)?.name}
                  onChange={(v) => v && setChoisie(v)}
                  data={liste.map((e) => ({ value: e.id, label: e.name }))}
                />
              ) : (
                <span className="ris-scen__etude-nom" title={liste[0]?.name}>
                  {liste[0]?.name}
                </span>
              )}
              {etude && (
                <span className="ris-scen__dates">
                  {etude.assessedAt ? `évaluée le ${dateFr(etude.assessedAt)}` : 'évaluation non datée'}
                  {' · '}
                  {etude.reviewAt ? `prochaine revue le ${dateFr(etude.reviewAt)}` : 'prochaine revue non planifiée'}
                </span>
              )}
              <Aide />
            </div>
            <ul className="ris-scen__legende" aria-label="Légende des mesures">
              <li className="ris-scen__legende-titre">Mesures</li>
              {ETATS_VUE.map((e) => (
                <li key={e}>
                  <FormeEtat etat={e} />
                  {LIBELLES_ETAT[e]}
                </li>
              ))}
              <li className="ris-scen__legende-note">
                (une mesure {ETAT_MISE_EN_OEUVRE_LABELS.planned.toLowerCase()} ne coupe pas encore le chemin)
              </li>
            </ul>
          </div>
          {filtresIgnores && (
            <p className="ris-scen__note">
              Les filtres propres aux risques (méthode, domaine, entité, stratégie, dates…) ne s’appliquent pas à cette
              vue ; seule la recherche filtre les scénarios.
            </p>
          )}
          {vue.data?.tronque && (
            <p className="ris-scen__note">Étude très volumineuse : seules les 2 000 premières fiches sont lues.</p>
          )}
          {vue.isLoading || etudes.isLoading ? (
            <p className="ris-scen__sous">Chargement des scénarios…</p>
          ) : vue.data && !vue.data.lignes.length ? (
            <div className="ris-scen__etat-vide">
              <p className="ris-scen__etat-titre">Cette étude n’a pas encore de scénario opérationnel</p>
              <p className="ris-scen__sous">
                Décrivez les scénarios opérationnels à l’atelier 4 de l’étude : chacun deviendra une ligne de cette vue.
              </p>
            </div>
          ) : vue.data ? (
            <TableScenarios
              lignes={lignes}
              mesures={vue.data.mesures}
              ouverte={ouverte}
              onBascule={(l) => setOuverte((o) => basculerLigne(o, l))}
              limite={limite}
              onSuite={() => setLimite((n) => n + PAS_LIGNES)}
              peutModifier={peutModifier}
              onOuvrir={(x) => void ouvrir(x)}
            />
          ) : null}
        </>
      )}
    </section>
  );
}
