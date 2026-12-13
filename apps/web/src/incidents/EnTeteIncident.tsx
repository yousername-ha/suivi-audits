/* En-tête de la fiche d'un incident et marques du registre (critique du 06/12/2026) : priorité P1 et P2 d'un incident non clos
   marquée de la couleur d'action (F8), résumé en lecture au-dessus des champs (F39), bandeau des échéances réglementaires
   datées (F3) et mention courte sur la ligne du registre. Les échéances sont calculées à l'affichage (echeances.ts) ; le
   dépassement prend la couleur du retard des actions, un délai encore ouvert reste neutre. Jamais par la couleur seule : la
   priorité garde son libellé (« P1 Critique ») et l'échéance dit « dépassée de … » ou « reste … ». */
import { Badge } from '@mantine/core';
import {
  dateHeureParis,
  incidentOuvert,
  prioriteIncident,
  type Incident,
  type VueDeclarationsIncident,
} from '@suivi/shared';
import { StatusChip } from '@suivi/ui';
import { useQuery } from '@tanstack/react-query';
import { get } from '../api';
import { urlDeclarations } from './Declarations';
import { echeancesIncident, mentionEcheances, type EcheanceReglementaire } from './echeances';

const dateFr = (t: string) => (t ? `${t.slice(0, 10).split('-').reverse().join('/')} à ${t.slice(11, 16)}` : '');

/** P1 et P2 d'un incident non clos : à traiter en premier. */
export const prioriteHaute = (i: Pick<Incident, 'impact' | 'urgency' | 'status'>) =>
  incidentOuvert(i) && /^P[12] /.test(prioriteIncident(i.impact, i.urgency));

/** Priorité d'un incident : P1 et P2 d'un incident non clos en pastille pleine de la couleur d'action, les autres en texte
    neutre ; `vide` quand l'impact ou l'urgence manque. */
export function PastillePriorite({
  i,
  vide = '–',
}: {
  i: Pick<Incident, 'impact' | 'urgency' | 'status'>;
  vide?: string;
}) {
  const p = prioriteIncident(i.impact, i.urgency);
  if (!p) return <span className="texte-priorite-incident">{vide}</span>;
  return prioriteHaute(i) ? (
    <Badge variant="filled" className="priorite-incident-haute">
      {p}
    </Badge>
  ) : (
    <span className="texte-priorite-incident">{p}</span>
  );
}

/** Déclarations de l'incident (même cache que le bloc « Déclarations ») : chargées seulement pour un incident qualifié. */
export function useDeclarationsIncident(i: Pick<Incident, 'id' | 'qualifiedAt'>, actif = true) {
  return useQuery({
    queryKey: ['incidents', 'declarations', i.id],
    queryFn: () => get<VueDeclarationsIncident>(urlDeclarations(i.id)),
    enabled: actif && !!i.qualifiedAt,
  });
}

const classeEtat = (e: EcheanceReglementaire) =>
  e.etat === 'depassee' || e.etat === 'sans_delai'
    ? 'texte-echeance-incident texte-echeance-incident--retard'
    : 'texte-echeance-incident';

/** Bandeau des échéances réglementaires datées ; rien sans échéance. */
export function BandeauEcheances({
  echeances,
  qualifieeLe,
}: {
  echeances: EcheanceReglementaire[];
  qualifieeLe: string;
}) {
  if (!echeances.length) return null;
  return (
    <div className="echeances-incident" role="group" aria-label="Échéances réglementaires">
      <p className="texte-echeances-titre">Échéances réglementaires</p>
      <ul className="echeances-incident__liste">
        {echeances.map((e) => (
          <li key={e.cle} className="echeances-incident__ligne">
            <span className="texte-echeance-nom">
              {e.libelle} · {e.delai}
            </span>
            <span className="texte-echeance-limite">
              {e.limite
                ? `limite le ${dateHeureParis(e.limite)}`
                : e.delai === 'sans délai'
                  ? 'aucune heure limite'
                  : ''}
            </span>
            <span className={classeEtat(e)}>{e.ecart}</span>
          </li>
        ))}
      </ul>
      <p className="texte-echeances-depart">
        {qualifieeLe
          ? `Délais comptés depuis la qualification « Incident de sécurité » du ${dateHeureParis(qualifieeLe)} (prise de connaissance ; le RSSI la corrige dans le bloc « Déclarations »).`
          : 'Date de qualification non enregistrée : le RSSI la renseigne dans le bloc « Déclarations ».'}
      </p>
    </div>
  );
}

/** Résumé en lecture de l'en-tête de la fiche : priorité, statut, responsable, détection et échéances. */
export function ResumeIncident({ i, echeances }: { i: Incident; echeances: EcheanceReglementaire[] }) {
  return (
    <section className="resume-incident" aria-label="Résumé de l’incident">
      <dl className="resume-incident__grille">
        <div>
          <dt className="texte-resume-intitule">Priorité</dt>
          <dd className="texte-resume-valeur">
            <PastillePriorite i={i} vide="Impact et urgence à renseigner" />
          </dd>
        </div>
        <div>
          <dt className="texte-resume-intitule">Statut</dt>
          <dd className="texte-resume-valeur">
            <StatusChip etat={incidentOuvert(i) ? 'attention' : 'succes'}>{i.status}</StatusChip>
          </dd>
        </div>
        <div>
          <dt className="texte-resume-intitule">Responsable</dt>
          <dd className="texte-resume-valeur">{i.owner || 'Non désigné'}</dd>
        </div>
        <div>
          <dt className="texte-resume-intitule">Détecté le</dt>
          <dd className="texte-resume-valeur">{dateFr(i.detectedAt) || 'Non renseigné'}</dd>
        </div>
      </dl>
      <BandeauEcheances echeances={echeances} qualifieeLe={i.qualifiedAt} />
    </section>
  );
}

/** Résumé de la fiche, déclarations chargées : calcul au moment de l'affichage. */
export function ResumeIncidentCharge({ i, categorieEntite }: { i: Incident; categorieEntite: string }) {
  const q = useDeclarationsIncident(i);
  return (
    <ResumeIncident i={i} echeances={echeancesIncident(i, q.data?.declarations ?? null, categorieEntite, new Date())} />
  );
}

/** Mention courte de la ligne du registre (incident non clos) : échéance dépassée, due sans délai ou à moins de 24 heures. */
export function MentionEcheances({ i, categorieEntite }: { i: Incident; categorieEntite: string }) {
  const ouvert = incidentOuvert(i);
  const q = useDeclarationsIncident(i, ouvert);
  if (!ouvert) return null;
  const m = mentionEcheances(echeancesIncident(i, q.data?.declarations ?? null, categorieEntite, new Date()));
  return m ? <MentionEcheancesVue {...m} /> : null;
}

export const MentionEcheancesVue = ({ texte, depassee }: { texte: string; depassee: boolean }) => (
  <span className={depassee ? 'texte-mention-echeance texte-echeance-incident--retard' : 'texte-mention-echeance'}>
    {texte}
  </span>
);
