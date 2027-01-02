/* « Trajectoire d'un risque » (ADR 0130) : à gauche le chemin du risque sur la matrice de sa méthode, à droite ce qui a changé,
   l'étape suivante et le plan. Écran inspiré des maquettes montrées au RSSI le 31/12/2026. Le niveau ne vient que des
   appréciations enregistrées : la page ne calcule ni n'estime aucune baisse. */
import { Button, Loader } from '@mantine/core';
import {
  ETAT_MISE_EN_OEUVRE_LABELS,
  ETATS_ACCEPTATION,
  jourFr,
  libelleAcceptabilite,
  libelleOptionTraitement,
  LIBELLES_ETAT_TENUE,
  parcoursRisque,
  type AppreciationRisque,
  type ChangementRisque,
  type GrcObject,
  type TrajectoireRisque,
} from '@suivi/shared';
import { APropos, couleurRampe, Page, PageHeader } from '@suivi/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { CreerTraitement } from '../conformite/Fenetres';
import { Bloc, type LigneBloc } from '../conformite/FicheMesure';
import { useLienFiche } from '../conformite/lien-fiche';
import { Decision } from '../pilotage/Decision';
import { cheminRetourSur } from '../retour';
import { NiveauRisque } from './EchelleRisques';
import { niveauParLibelle } from './gestion-risques';
import { useRampeVerre } from './rampe-verre';
import { RiskEvaluation } from './Risks';
import { axes, conseil, COTE, horsMatrice, reperes, resume, traces } from './trajectoire';

function Matrice({ t }: { t: TrajectoireRisque }) {
  const mode = useRampeVerre();
  const m = t.methode?.definition;
  const a = axes(m);
  if (!m || !a)
    return <p className="mesure-vide">La méthode de ce risque n’a pas de matrice : seuls les niveaux sont affichés.</p>;
  const poses = reperes(t);
  const { parcouru, propose } = traces(
    t,
    a.impacts.map((i) => i.id),
    a.vraisemblances.map((v) => v.id),
  );
  return (
    <div className="traj-matrice" role="img" aria-label={`Position du risque sur la matrice. ${resume(t)}`}>
      <p className="traj-axe">{a.gravite} ↑</p>
      <div className="traj-plan">
        {a.impacts.map((i) => (
          <div key={i.id} className="traj-rang">
            <span className="traj-echelon">{i.label}</span>
            {a.vraisemblances.map((v) => {
              const n = a.niveau(i.id, v.id);
              const c = n && couleurRampe(n.color, n.rang, m.levels.length, mode);
              return (
                <div key={v.id} className="traj-case" data-texte={c?.texte}>
                  {c && (
                    <svg aria-hidden="true">
                      <rect width="100%" height="100%" rx="5" fill={c.fond} />
                    </svg>
                  )}
                  <small>{n?.label}</small>
                  {poses
                    .filter((p) => p.case.impact === i.id && p.case.vraisemblance === v.id)
                    .map((p) => (
                      <b key={p.type} data-type={p.type}>
                        {p.texte}
                      </b>
                    ))}
                </div>
              );
            })}
          </div>
        ))}
        {(parcouru || propose) && (
          <svg
            className="traj-trace"
            viewBox={`0 0 ${a.vraisemblances.length * COTE} ${a.impacts.length * COTE}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {parcouru && <path className="traj-trace-fond" d={parcouru} />}
            {parcouru && <path d={parcouru} />}
            {propose && <path className="traj-trace-fond" d={propose} />}
            {propose && <path d={propose} data-propose />}
          </svg>
        )}
      </div>
      <div className="traj-rang">
        <span className="traj-echelon" />
        {a.vraisemblances.map((v) => (
          <span key={v.id} className="traj-echelon">
            {v.label}
          </span>
        ))}
      </div>
      <p className="traj-axe traj-axe-fin">Vraisemblance →</p>
    </div>
  );
}

const CHANGEMENTS: Record<ChangementRisque['quoi'], string> = {
  action_close: 'Action close',
  action_rouverte: 'Action rouverte',
  mesure_en_place: 'Mesure en place',
  mesure_retiree: 'Mesure plus en place',
};
const TON_TENUE = { tient: 'bon', fragile: 'attention', ne_tient_pas: 'alerte', inconnue: 'neutre' } as const;

type Fenetre = 'apprecier' | 'decider' | 'traiter';
function Contenu({ t, ouvrir }: { t: TrajectoireRisque; ouvrir: (f: Fenetre) => void }) {
  const lien = useLienFiche();
  const mode = useRampeVerre();
  const s = t.perimetre.id;
  const m = t.methode?.definition ?? null;
  const { depart, retenue, proposee } = parcoursRisque(t.appreciations);
  const pastille = (niveau: string) => {
    const n = niveauParLibelle(m, niveau);
    return (
      <NiveauRisque libelle={niveau} niveau={n} rang={n && m ? m.levels.indexOf(n) : null} niveaux={m?.levels.length} />
    );
  };
  const etape = (titre: string, a: AppreciationRisque, base: 'brut' | 'residuel', note: string) => {
    const p = a[base];
    return (
      <div key={titre}>
        <dt>{titre}</dt>
        <dd>
          {pastille(p.niveau)}
          <span>{[p.gravite, p.vraisemblance].filter(Boolean).join(' × ')}</span>
          <span>{note}</span>
        </dd>
      </div>
    );
  };
  const historique = t.appreciations.map((a): LigneBloc => ({
    cle: a.id,
    titre: `${jourFr(a.le)} · ${a.validee ? 'validée' : 'non validée'}`,
    sous: `${a.par} : ${a.motif.length > 160 ? a.motif.slice(0, 157) + '…' : a.motif}`,
    valeur: a.residuel.niveau,
    ton: 'neutre',
    to: null,
  }));
  const changements = t.changements.map((c): LigneBloc => ({
    cle: c.id,
    titre: c.nom,
    sous: `Le ${jourFr(c.le)}`,
    valeur: CHANGEMENTS[c.quoi],
    ton: c.quoi === 'action_close' || c.quoi === 'mesure_en_place' ? 'bon' : 'alerte',
    to: c.nature === 'mesure' ? lien.mesure(s, c.id) : lien(s, 'action', c.id),
  }));
  const mesures = t.mesures.map((x): LigneBloc => {
    const prevue = x.miseEnOeuvre === 'planned' || x.miseEnOeuvre === 'in_progress';
    return {
      cle: x.id,
      titre: x.nom,
      sous: prevue ? 'Ne protège pas encore' : 'En place',
      valeur: prevue
        ? ETAT_MISE_EN_OEUVRE_LABELS[x.miseEnOeuvre as 'planned' | 'in_progress']
        : LIBELLES_ETAT_TENUE[x.tenue.etat],
      ton: prevue ? 'suivi' : TON_TENUE[x.tenue.etat],
      to: lien.mesure(s, x.id),
    };
  });
  const actions = t.actions.map((a): LigneBloc => ({
    cle: a.id,
    titre: a.nom,
    sous: a.echeance ? `Échéance ${jourFr(a.echeance)}` : 'Sans échéance',
    valeur: a.enRetard ? 'En retard' : a.etat,
    ton: a.enRetard ? 'retard' : a.close ? 'bon' : 'suivi',
    to: lien(s, 'action', a.id),
  }));
  const c = conseil(t);
  const suite = c.suite;
  const to =
    suite?.faire === 'ouvrir'
      ? suite.nature === 'mesure'
        ? lien.mesure(s, suite.id)
        : lien(s, suite.nature, suite.id)
      : null;
  const agir =
    suite?.faire === 'apprecier'
      ? t.peut.apprecier && 'apprecier'
      : suite?.faire === 'valider'
        ? t.peut.valider && 'apprecier'
        : suite?.faire === 'decider'
          ? t.peut.decider && 'decider'
          : suite?.faire === 'traiter'
            ? t.peut.traiter && 'traiter'
            : false;
  const d = t.acceptation;
  const ecart = horsMatrice(t);
  return (
    <>
      <p className="mesure-resume" role="status">
        {resume(t)}
      </p>
      <div className="traj-page">
        <section className="traj-carte" aria-label="Chemin du risque" data-mode={mode}>
          <h2>Chemin du risque</h2>
          <Matrice t={t} />
          {m && ecart && axes(m) && <p className="mesure-vide">{ecart}</p>}
          {depart && retenue && (
            <dl className="traj-etapes">
              {etape('Au départ, sans mesure', depart, 'brut', `Le ${jourFr(depart.le)}`)}
              {etape(
                'Aujourd’hui',
                retenue,
                'residuel',
                `${libelleAcceptabilite(retenue.residuel.acceptabilite)}${retenue.validee ? '' : ', non validé'}`,
              )}
              {proposee && etape('Proposé, à valider', proposee, 'residuel', `Le ${jourFr(proposee.le)}`)}
            </dl>
          )}
        </section>
        <div className="mesure-colonne">
          <section className="mesure-conseil" aria-label="Prochaine étape">
            <h2>Prochaine étape</h2>
            <p>{c.texte}</p>
            {to && (
              <Button component={Link} to={to} variant="filled">
                {suite!.bouton}
              </Button>
            )}
            {agir && (
              <Button variant="filled" onClick={() => ouvrir(agir)}>
                {suite!.bouton}
              </Button>
            )}
          </section>
          <Bloc titre="Changé depuis la dernière appréciation" lignes={changements} />
          <Bloc titre="Mesures qui réduisent ce risque" lignes={mesures} vide="Aucune mesure reliée." />
          <Bloc titre="Actions du plan" lignes={actions} vide="Aucune action reliée." />
          {t.tronque && <p className="mesure-vide">Le plan est très long : seule une partie est affichée.</p>}
        </div>
        <div className="mesure-colonne">
          <section className="mesure-conseil" aria-label="Décision">
            <h2>Décision</h2>
            <p>
              {t.strategie ? `Option : ${libelleOptionTraitement(t.strategie).toLowerCase()}.` : 'Option à choisir.'}{' '}
              {d.etat !== 'sans_objet' &&
                `${ETATS_ACCEPTATION[d.etat]}${d.le ? ` le ${jourFr(d.le)} par ${d.par}` : ''}${d.jusquau ? `, jusqu’au ${jourFr(d.jusquau)}` : ''}.`}
            </p>
            {t.peut.decider && !(agir === 'decider') && retenue && (
              <Button variant="default" onClick={() => ouvrir('decider')}>
                {d.le ? 'Revoir la décision' : 'Décider de l’acceptation'}
              </Button>
            )}
          </section>
          <Bloc titre="Appréciations" lignes={historique} vide="Aucune appréciation enregistrée." />
          <Bloc
            titre="Traitements"
            lignes={t.traitements.map((x) => ({
              cle: x.id,
              titre: x.nom,
              sous: x.effet,
              valeur: '',
              ton: 'neutre' as const,
              to: null,
            }))}
          />
        </div>
      </div>
    </>
  );
}

export function TrajectoireRisquePage() {
  const { smsi = '', id = '' } = useParams();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const lien = useLienFiche();
  const [fenetre, setFenetre] = useState<Fenetre | null>(null);
  const q = useQuery({
    queryKey: ['grc', smsi, 'trajectoire-risque', id],
    queryFn: () => get<TrajectoireRisque>(`/api/grc/${smsi}/risks/${id}/trajectoire`),
  });
  // Les fenêtres d'appréciation et de décision travaillent sur la fiche du risque, à sa version courante.
  const fiche = useQuery({
    queryKey: ['grc', smsi, 'objet', id],
    queryFn: () => get<GrcObject>(`/api/grc/${smsi}/objects/${id}`),
    enabled: fenetre === 'apprecier' || fenetre === 'decider',
  });
  const t = q.data;
  const retour = cheminRetourSur(params.get('retour'));
  const modifier = lien(smsi, 'risque', id);
  const fermer = () => setFenetre(null);
  // L'étape conseillée a déjà son bouton : ne pas le répéter dans l'en-tête.
  const conseille = t && conseil(t).suite?.faire;
  return (
    <Page className="page-mesure page-trajectoire">
      <PageHeader
        title={t ? `${t.code} ${t.nom}`.trim() : 'Risque'}
        description={
          t &&
          [
            'Trajectoire du risque',
            t.perimetre.nom,
            t.proprietaire ? `propriétaire : ${t.proprietaire}` : 'sans propriétaire',
            t.revue && `revue le ${jourFr(t.revue.le)}`,
          ]
            .filter(Boolean)
            .join(' · ')
        }
        actions={
          <>
            <APropos label="Comment lire la trajectoire">
              <p>
                Le chemin relie les appréciations validées, de la première à la dernière. Il part du niveau brut,
                c’est-à-dire sans aucune mesure, puis suit le niveau résiduel. Un trait en pointillé montre une
                appréciation qui attend d’être validée.
              </p>
              <p>
                Terminer une action ou mettre une mesure en place ne déplace jamais le risque. La page le signale, et
                c’est une nouvelle appréciation qui dit si le niveau a changé.
              </p>
            </APropos>
            <Button
              component={Link}
              to={retour ?? `/pilotage/risques?${new URLSearchParams({ perimetre: smsi }).toString()}`}
              variant="default"
            >
              {retour ? 'Retour' : 'Tous les risques'}
            </Button>
            {t && modifier && (
              <Button component={Link} to={modifier} variant="default">
                Ouvrir la fiche
              </Button>
            )}
            {t?.peut.traiter && conseille !== 'traiter' && (
              <Button variant="default" onClick={() => setFenetre('traiter')}>
                Ajouter un traitement
              </Button>
            )}
            {t?.peut.apprecier && conseille !== 'apprecier' && (
              <Button variant="default" onClick={() => setFenetre('apprecier')}>
                {t.appreciations.length ? 'Réapprécier' : 'Apprécier'}
              </Button>
            )}
          </>
        }
      />
      <ErrorAlert error={q.error ?? fiche.error} />
      {q.isPending && <Loader aria-label="Chargement du risque" />}
      {t && <Contenu key={t.id} t={t} ouvrir={setFenetre} />}
      {fenetre === 'apprecier' && fiche.data && (
        <RiskEvaluation smsi={smsi} risk={fiche.data} onClose={fermer} reprendre onEnregistree={fermer} />
      )}
      {fenetre === 'decider' && fiche.data && (
        <Decision smsi={smsi} object={fiche.data} operation="risk_acceptance" onClose={fermer} />
      )}
      {t && fenetre === 'traiter' && (
        <CreerTraitement
          smsi={smsi}
          site={t.perimetre.nom}
          risque={{ id: t.id, nom: t.nom }}
          onClose={fermer}
          onFait={() => void qc.invalidateQueries({ queryKey: ['grc'] })}
        />
      )}
    </Page>
  );
}
