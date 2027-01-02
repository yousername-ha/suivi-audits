/* « Fiche d'une mesure » (ADR 0129) : à gauche ce qui la fait vivre, au centre si elle tient, à droite ce qu'elle protège.
   Écran inspiré des maquettes montrées au RSSI le 31/12/2026. La tenue est calculée par le serveur à partir des contrôles
   réalisés ; « Et si cette mesure s'arrêtait ? » ne fait qu'afficher un autre calcul, rien n'est enregistré. */
import { Button, Loader, UnstyledButton } from '@mantine/core';
import {
  accord,
  ETAT_MISE_EN_OEUVRE_LABELS,
  ISSUES_CONTROLE,
  jourFr,
  LIBELLES_ETAT_PREUVE,
  LIBELLES_ETAT_TENUE,
  LIBELLES_ISSUE_CONTROLE,
  pourcentage,
  TENUE_SEUILS,
  type EtatPreuve,
  type FicheMesure,
} from '@suivi/shared';
import { APropos, Page, PageHeader } from '@suivi/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Fragment, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { libelleEtatFiche } from '../pilotage/etats-fiches';
import { cheminRetourSur } from '../retour';
import { useCan } from '../session';
import { CreerTache } from './Fenetres';
import { useLienFiche } from './lien-fiche';
import { conseil, exigencesPerdues, resume, type Ton } from './tenue';

export interface LigneBloc {
  cle: string;
  titre: string;
  sous: string;
  valeur: string;
  ton: Ton;
  to: string | null;
}
const VISIBLES = 4;
export function Bloc({ titre, lignes, vide }: { titre: string; lignes: LigneBloc[]; vide?: string }) {
  const [tout, setTout] = useState(false);
  if (!lignes.length && !vide) return null;
  const reste = lignes.length - VISIBLES;
  return (
    <section className="mesure-bloc" aria-label={titre}>
      <h2>{titre}</h2>
      {lignes.length ? (
        <ul>
          {(tout ? lignes : lignes.slice(0, VISIBLES)).map((l) => (
            <li key={l.cle} className="mesure-ligne" data-ton={l.ton}>
              <span>
                {l.to ? <Link to={l.to}>{l.titre}</Link> : <strong>{l.titre}</strong>}
                {l.sous && <small>{l.sous}</small>}
              </span>
              <b>{l.valeur}</b>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mesure-vide">{vide}</p>
      )}
      {reste > 0 && (
        <UnstyledButton className="mesure-plus" aria-expanded={tout} onClick={() => setTout(!tout)}>
          {tout ? 'Réduire la liste' : `Voir ${accord(reste, 'l’autre', `les ${reste} autres`)}`}
        </UnstyledButton>
      )}
    </section>
  );
}

const Fleche = () => (
  <svg className="mesure-fleche" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 12h17M14 6l6 6-6 6" />
  </svg>
);

const MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const INITIALE = new Intl.DateTimeFormat('fr-FR', { month: 'narrow', timeZone: 'UTC' });
/** Une colonne par mois : pleine si tout a été fait à temps, en partie sinon, pointillée quand rien n'était attendu. */
function DouzeMois({ mois }: { mois: FicheMesure['tenue']['mois'] }) {
  return (
    <ol className="mesure-mois" aria-label="Contrôles réalisés à temps, mois par mois">
      {mois.map((m) => {
        const date = new Date(m.mois + '-01T12:00:00Z');
        const dit = m.attendus ? `${m.aTemps} sur ${m.attendus} à temps` : 'rien d’attendu';
        const h = m.attendus ? (m.aTemps / m.attendus) * 30 : 0;
        return (
          <li key={m.mois} title={`${MOIS.format(date)} : ${dit}`}>
            <svg viewBox="0 0 16 30" preserveAspectRatio="none" aria-hidden="true" data-vide={!m.attendus || undefined}>
              <rect width="16" height="30" />
              {m.attendus > 0 && <rect y={30 - h} width="16" height={h} />}
            </svg>
            <span aria-hidden="true">{INITIALE.format(date)}</span>
            <span className="sr-only">{`${MOIS.format(date)} : ${dit}`}</span>
          </li>
        );
      })}
    </ol>
  );
}

const TON_PREUVE: Record<EtatPreuve, Ton> = {
  rien: 'alerte',
  declaree: 'attention',
  couverte: 'suivi',
  perimee: 'retard',
  prouvee: 'bon',
  exclue: 'neutre',
};
const TON_TENUE = { tient: 'bon', fragile: 'attention', ne_tient_pas: 'alerte', inconnue: 'neutre' } as const;
const TON_INDICATEUR = { ok: 'bon', ko: 'alerte', na: 'neutre', undef: 'neutre' } as const;

function Contenu({ f, arret, onPlanifier }: { f: FicheMesure; arret: boolean; onPlanifier: () => void }) {
  const can = useCan();
  const lien = useLienFiche();
  const s = f.perimetre.id;
  const arretee = (l: LigneBloc): LigneBloc => (arret ? { ...l, valeur: 'Arrêtée', ton: 'alerte' } : l);
  const taches = f.taches.map((t) =>
    arretee({
      cle: t.id,
      titre: t.nom,
      sous: [
        t.frequence,
        t.prochaine && `${t.prochaine.enRetard ? 'attendue' : 'prochaine'} le ${jourFr(t.prochaine.le)}`,
      ]
        .filter(Boolean)
        .join(' · '),
      valeur: t.prochaine?.enRetard ? 'En retard' : t.active ? 'À jour' : 'Suspendue',
      ton: t.prochaine?.enRetard ? 'retard' : t.active ? 'bon' : 'neutre',
      to: lien(s, 'tache', t.prochaine?.id ?? t.id),
    }),
  );
  const controles = f.controles.map((c) =>
    arretee({
      cle: c.id,
      titre: c.nom,
      sous: c.echeance ? `Échéance ${jourFr(c.echeance)}` : 'Sans échéance',
      valeur: c.enRetard ? 'En retard' : c.resultat ? libelleEtatFiche(c.resultat) : 'À réaliser',
      ton: c.enRetard ? 'retard' : c.resultat === 'pass' ? 'bon' : c.resultat ? 'alerte' : 'neutre',
      to: lien(s, 'controle', c.id),
    }),
  );
  const indicateurs = f.indicateurs.map((i): LigneBloc => ({
    cle: i.id,
    titre: i.nom,
    sous: i.cible ? `Cible ${i.cible}` : 'Cible à définir',
    valeur: arret ? 'Plus relevé' : i.valeur,
    ton: arret ? 'alerte' : TON_INDICATEUR[i.etat],
    to: can('pilotage', 'lire') ? `/pilotage/indicateurs?${new URLSearchParams({ perimetre: s }).toString()}` : null,
  }));
  const actions = f.actions.map((a): LigneBloc => ({
    cle: a.id,
    titre: a.nom,
    sous: a.echeance ? `Échéance ${jourFr(a.echeance)}` : 'Sans échéance',
    valeur: a.enRetard ? 'En retard' : a.etat,
    ton: a.enRetard ? 'retard' : a.close ? 'bon' : 'suivi',
    to: lien(s, 'action', a.id),
  }));
  // Pendant la simulation, les exigences touchées passent devant.
  const perdues = new Set(arret ? exigencesPerdues(f).map((e) => e.ref) : []);
  const rangees = [...f.exigences].sort((a, b) => Number(perdues.has(b.ref)) - Number(perdues.has(a.ref)));
  const exigences = rangees.map((e): LigneBloc => {
    const etat = arret ? e.sansElle : e.etat;
    const [, fw, , ...id] = e.ref.split(':');
    return {
      cle: e.ref,
      titre: `${e.code} ${e.nom}`.trim(),
      sous: [e.referentiel, !e.couverte && 'seulement citée, non couverte par la mesure'].filter(Boolean).join(' · '),
      valeur: etat ? LIBELLES_ETAT_PREUVE[etat] : '–',
      ton: etat ? TON_PREUVE[etat] : 'neutre',
      to: e.etat
        ? `/conformite-prouvee?${new URLSearchParams({ referentiel: fw!, site: s, exigence: id.join(':') }).toString()}`
        : null,
    };
  });
  const risques = f.risques.map((r): LigneBloc => ({
    cle: r.id,
    titre: `${r.code} ${r.nom}`.trim(),
    sous: 'Niveau résiduel, dernière appréciation',
    valeur: arret ? 'À réapprécier' : (r.niveau ?? 'Pas apprécié'),
    ton: arret ? 'alerte' : 'neutre',
    to: lien.risque(s, r.id),
  }));
  const constats = f.constats.map((c): LigneBloc => ({
    cle: c.id,
    titre: c.nom,
    sous: '',
    valeur: libelleEtatFiche(c.etat),
    ton: c.etat === 'closed' ? 'bon' : 'suivi',
    to: lien(s, 'constat', c.id),
  }));
  const t = f.tenue;
  const c = conseil(f);
  const to =
    c.suite?.faire === 'ouvrir'
      ? lien(s, c.suite.nature, c.suite.id)
      : c.suite?.faire === 'modifier' && f.peut.modifier
        ? lien(s, 'mesure', f.id)
        : null;
  return (
    <>
      <p className="mesure-resume" role="status" data-arret={arret || undefined}>
        {resume(f, arret)}
      </p>
      <div className="mesure-page">
        <div className="mesure-colonne" role="group" aria-label="Ce qui fait vivre la mesure">
          <Bloc titre="Tâches récurrentes" lignes={taches} vide="Aucune tâche ne contrôle cette mesure." />
          <Bloc titre="Contrôles" lignes={controles} />
          <Bloc titre="Indicateurs relevés par ces tâches" lignes={indicateurs} />
          <Bloc titre="Actions d’amélioration" lignes={actions} vide="Aucune action reliée." />
        </div>
        <Fleche />
        <section
          className="mesure-tenue"
          aria-label="Tenue de la mesure"
          data-ton={arret ? 'alerte' : TON_TENUE[t.etat]}
        >
          <div>
            <h2>Tenue de la mesure</h2>
            <p className="mesure-part">
              <strong>{arret ? pourcentage(0) : t.part === null ? '–' : pourcentage(t.part)}</strong>
              <span>{arret ? 'Elle s’arrête' : LIBELLES_ETAT_TENUE[t.etat]}</span>
            </p>
            <p>
              {arret
                ? 'Plus aucun contrôle ne serait réalisé. Ci-dessous, la situation réelle.'
                : t.part === null
                  ? 'Aucun contrôle n’était attendu depuis 12 mois.'
                  : `${t.issues.a_temps} ${accord(t.issues.a_temps, 'contrôle réalisé', 'contrôles réalisés')} à temps sur ${t.attendus} ${accord(t.attendus, 'attendu')} depuis 12 mois.`}
            </p>
          </div>
          <DouzeMois mois={t.mois} />
          {t.attendus > 0 && (
            <dl>
              {ISSUES_CONTROLE.filter((i) => t.issues[i] > 0).map((i) => (
                <div key={i}>
                  <dt>{LIBELLES_ISSUE_CONTROLE[i]}</dt>
                  <dd>{t.issues[i]}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mesure-note">
            Personne ne saisit la tenue : elle suit le travail fait.
            {f.partiel && ' Des éléments que vous ne pouvez pas consulter ne sont pas comptés.'}
          </p>
          <div className="mesure-conseil">
            <h3>Prochaine étape</h3>
            <p>{c.texte}</p>
            {to && (
              <Button component={Link} to={to} variant="filled" fullWidth>
                {c.suite!.bouton}
              </Button>
            )}
            {c.suite?.faire === 'planifier' && f.peut.planifier && (
              <Button variant="filled" fullWidth onClick={onPlanifier}>
                {c.suite.bouton}
              </Button>
            )}
          </div>
        </section>
        <Fleche />
        <div className="mesure-colonne" role="group" aria-label="Ce que la mesure protège">
          <Bloc titre="Exigences couvertes" lignes={exigences} vide="Aucune exigence reliée." />
          <Bloc titre="Risques réduits" lignes={risques} vide="Aucun risque relié." />
          <Bloc titre="Constats à l’origine" lignes={constats} />
        </div>
      </div>
    </>
  );
}

export function FicheMesurePage() {
  const { smsi = '', id = '' } = useParams();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const lien = useLienFiche();
  const [arret, setArret] = useState(false);
  const [planifier, setPlanifier] = useState(false);
  const q = useQuery({
    queryKey: ['grc', smsi, 'fiche-mesure', id],
    queryFn: () => get<FicheMesure>(`/api/grc/${smsi}/mesures/${id}/fiche`),
  });
  const f = q.data;
  const retour = cheminRetourSur(params.get('retour'));
  const modifier = f?.peut.modifier ? lien(smsi, 'mesure', id) : null;
  return (
    <Page className="page-mesure">
      <PageHeader
        title={f?.nom ?? 'Mesure'}
        description={
          f &&
          [
            'Mesure de sécurité',
            f.perimetre.nom,
            f.porteur ? `responsable : ${f.porteur}` : 'sans responsable',
            f.miseEnOeuvre && ETAT_MISE_EN_OEUVRE_LABELS[f.miseEnOeuvre].toLowerCase(),
          ]
            .filter(Boolean)
            .join(' · ')
        }
        actions={
          <>
            <APropos label="Comment la tenue est calculée">
              <p>
                La tenue est la part des contrôles réalisés à temps parmi ceux qui étaient attendus pendant le mois en
                cours et les onze précédents. Comptent les échéances des tâches récurrentes et les contrôles reliés à la
                mesure.
              </p>
              <p>
                « À temps » : répondu « Réalisée » avant la fin du jour prévu, ou du délai laissé par la tâche. Une
                réponse « Non applicable » n’est pas comptée. Un contrôle non réussi ne compte pas comme tenu.
              </p>
              <p>
                À partir de {pourcentage(TENUE_SEUILS.tient)}, la mesure tient ; à partir de{' '}
                {pourcentage(TENUE_SEUILS.fragile)}, elle est fragile. Ce n’est ni un taux de conformité ni une preuve
                d’efficacité technique.
              </p>
            </APropos>
            <Button
              component={Link}
              to={retour ?? `/pilotage/mesures?${new URLSearchParams({ perimetre: smsi }).toString()}`}
              variant="default"
            >
              {retour ? 'Retour' : 'Toutes les mesures'}
            </Button>
            {f && (
              <Button variant="default" aria-pressed={arret} onClick={() => setArret(!arret)}>
                {arret ? 'Revenir à la situation réelle' : 'Et si cette mesure s’arrêtait ?'}
              </Button>
            )}
            {modifier && (
              <Button component={Link} to={modifier} variant="filled">
                Modifier la mesure
              </Button>
            )}
          </>
        }
      />
      <ErrorAlert error={q.error} />
      {q.isPending && <Loader aria-label="Chargement de la mesure" />}
      {f && (
        <Fragment key={f.id}>
          <Contenu f={f} arret={arret} onPlanifier={() => setPlanifier(true)} />
        </Fragment>
      )}
      {f && planifier && (
        <CreerTache
          smsi={smsi}
          site={f.perimetre.nom}
          cible={f.nom}
          refs={['object:' + f.id]}
          message="Tâche récurrente créée. Chaque réalisation à temps comptera dans la tenue de la mesure."
          onClose={() => setPlanifier(false)}
          onFait={() => void qc.invalidateQueries({ queryKey: ['grc'] })}
        />
      )}
    </Page>
  );
}
