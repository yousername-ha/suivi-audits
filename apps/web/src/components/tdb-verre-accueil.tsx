/* Première rangée du tableau de bord en style « Verre » (critique du 05/12/2026, constats F4 et F5) : la dalle « À traiter »
   prend la place du bandeau décoratif « ISO 27001 / HDS » (même emplacement de la disposition, identifiant `bandeau`), et
   une dalle « Vulnérabilités » rappelle le niveau d'alerte du module. Ton sobre, comme la vue « Scénarios » : une ligne par
   point, son nombre et un lien vers la liste qui le montre ; rouge réservé à ce qui est en retard ou critique.
   Lectures existantes seulement, avec les droits de la personne : la synthèse du tableau de bord (déjà filtrée par le
   serveur), la fenêtre des alertes critiques (GET /api/vulnerabilites/alertes/fenetre) et la vue d'ensemble du module
   (GET /api/vulnerabilites/vue-ensemble), interrogées seulement avec le droit de lire les vulnérabilités. Sans ce droit,
   la ligne des alertes disparaît de « À traiter » et la dalle « Vulnérabilités » n'est pas proposée (tdb-neon.tsx).
   Aucun nombre n'est inventé : un compteur que la synthèse ne donne pas (module non lisible) n'a pas de ligne. */
import { type FenetreAlertesDto, fmtJour, type Synthese, type VueEnsembleDto } from '@suivi/shared';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { get } from '../api';
import { CLE_FENETRE, urlFenetre } from '../vulnerabilites/alertes';
import { ADRESSE_VUE, CLE_VUE, TEINTE_NIVEAU, URL_VUE } from '../vulnerabilites/vue-ensemble';
import type { RenduDalle } from './tdb-types';
import { Cadre, Cle, Pied, Vide } from './tdb-verre';
import { PAGE_ACTIONS, PAGE_RISQUES } from './tdb-verre-calculs';

/** Liste des alertes critiques du module (filtre de l'onglet « Alertes »). */
export const PAGE_ALERTES_CRITIQUES = '/vulnerabilites/alertes?niveau=critique';
export const PAGE_CONSTATS = '/pilotage/amelioration';
export const PAGE_RECURRENCES = '/pilotage/recurrences';

/** Une ligne de « À traiter » : nombre, libellé (selon le nombre), page qui montre ces éléments. `alerte` : rouge quand le
    nombre n'est pas nul (retard, alerte critique) ; sinon couleur neutre. */
export interface LigneATraiter {
  cle: string;
  n: number;
  libelle: string;
  vers: string;
  alerte: boolean;
}

/** Lignes de « À traiter », dans l'ordre d'urgence, à partir des seuls compteurs disponibles (null : ligne absente). */
export function lignesATraiter(s: Synthese, alertesCritiques: number | null): LigneATraiter[] {
  const lignes: (LigneATraiter | null)[] = [
    alertesCritiques === null
      ? null
      : {
          cle: 'alertes',
          n: alertesCritiques,
          libelle: alertesCritiques > 1 ? 'alertes critiques de vulnérabilités' : 'alerte critique de vulnérabilités',
          vers: PAGE_ALERTES_CRITIQUES,
          alerte: true,
        },
    s.actions
      ? {
          cle: 'actions',
          n: s.actions.enRetard,
          libelle: s.actions.enRetard > 1 ? 'actions en retard' : 'action en retard',
          vers: PAGE_ACTIONS,
          alerte: true,
        }
      : null,
    s.ecarts
      ? {
          cle: 'constats',
          n: s.ecarts.enRetard,
          libelle: s.ecarts.enRetard > 1 ? 'constats en retard' : 'constat en retard',
          vers: PAGE_CONSTATS,
          alerte: true,
        }
      : null,
    s.recurrences
      ? {
          cle: 'recurrences',
          n: s.recurrences.occurrencesEnRetard,
          libelle:
            s.recurrences.occurrencesEnRetard > 1 ? 'tâches récurrentes en retard' : 'tâche récurrente en retard',
          vers: PAGE_RECURRENCES,
          alerte: true,
        }
      : null,
    s.risques
      ? {
          cle: 'revues',
          n: s.risques.revueEchue,
          libelle: s.risques.revueEchue > 1 ? 'revues de risque échues' : 'revue de risque échue',
          vers: PAGE_RISQUES,
          alerte: true,
        }
      : null,
  ];
  return lignes.filter((l): l is LigneATraiter => !!l);
}

/** Échéances proches (pas encore dépassées) de la synthèse, les plus proches d'abord, `max` au plus. */
export function echeancesProches(s: Synthese, max = 3): Synthese['echeances'] {
  return s.echeances.filter((e) => !e.enRetard).slice(0, max);
}

/** Lien de la liste, ou simple texte en mode modification de la disposition. */
function Vers({ interactif, vers, children }: { interactif: boolean; vers: string; children: ReactNode }) {
  return interactif ? (
    <Link to={vers} className="tdbv-traiter__lien">
      {children}
    </Link>
  ) : (
    <span className="tdbv-traiter__lien">{children}</span>
  );
}

/** Dalle « À traiter ». `alertes` : la ligne des alertes critiques est lue (droit de lire les vulnérabilités, et tableau
    aux chiffres de la personne). */
export function ATraiterVerre({ p, s, alertes }: { p: RenduDalle; s: Synthese; alertes: boolean }) {
  const fenetre = useQuery({
    queryKey: CLE_FENETRE,
    queryFn: () => get<FenetreAlertesDto>(urlFenetre()),
    enabled: alertes,
    refetchInterval: 60_000,
    retry: false,
  });
  const lignes = lignesATraiter(s, alertes && fenetre.data ? fenetre.data.enCours : null);
  const proches = echeancesProches(s);
  const interactif = !!p.interactif;
  return (
    <Cadre
      p={p}
      titre="À traiter"
      variante="traiter"
      centre={
        lignes.length || proches.length ? (
          <div className="tdbv-traiter">
            {lignes.length > 0 && (
              <ul className="tdbv-traiter__liste" aria-label="Points à traiter">
                {lignes.map((l) => (
                  <li key={l.cle}>
                    <Vers interactif={interactif} vers={l.vers}>
                      <span
                        className={`tdbv-traiter__n chiffres${l.alerte && l.n > 0 ? ' tdbv-traiter__n--alerte' : ''}`}
                      >
                        {l.n}
                      </span>
                      <span>{l.libelle}</span>
                    </Vers>
                  </li>
                ))}
              </ul>
            )}
            {proches.length > 0 && (
              <div className="tdbv-traiter__echeances">
                <p className="tdbv-traiter__titre">Prochaines échéances</p>
                <ul aria-label="Prochaines échéances">
                  {proches.map((e) => (
                    <li key={e.id}>
                      <Vers interactif={interactif} vers={e.type === 'Action' ? PAGE_ACTIONS : PAGE_CONSTATS}>
                        <span className="tdbv-traiter__date chiffres">{fmtJour(e.echeance)}</span>
                        <span className="tdbv-traiter__texte" title={e.texte}>
                          {e.texte}
                        </span>
                      </Vers>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <Vide>Rien à traiter dans les modules que vous pouvez lire.</Vide>
        )
      }
      pied={null}
    />
  );
}

/** Dalle « Vulnérabilités » : niveau d'alerte du module, alertes critiques en cours, cible prioritaire. Proposée seulement
    avec le droit de lire les vulnérabilités. */
export function VulnerabilitesVerre({ p }: { p: RenduDalle }) {
  const vue = useQuery({
    queryKey: CLE_VUE,
    queryFn: () => get<VueEnsembleDto>(URL_VUE),
    refetchInterval: 60_000,
  });
  const fenetre = useQuery({
    queryKey: CLE_FENETRE,
    queryFn: () => get<FenetreAlertesDto>(urlFenetre()),
    refetchInterval: 60_000,
    retry: false,
  });
  const v = vue.data;
  const interactif = !!p.interactif;
  if (!v)
    return (
      <Cadre
        p={p}
        titre="Vulnérabilités"
        variante="vulnerabilites"
        centre={<Vide>{vue.error ? 'Données indisponibles.' : 'Chargement…'}</Vide>}
        pied={null}
      />
    );
  const critiques = fenetre.data?.enCours ?? null;
  const cible = v.cibles[0];
  return (
    <Cadre
      p={p}
      titre="Vulnérabilités"
      variante="vulnerabilites"
      centre={
        <>
          <Cle
            valeur={v.niveau.niveau}
            etiquette={`/ 4 · niveau d’alerte ${v.niveau.libelle.toLocaleLowerCase('fr')}`}
            teinte={TEINTE_NIVEAU[v.niveau.niveau]}
          />
          <ul className="tdbv-traiter__liste" aria-label="Vulnérabilités à traiter">
            {critiques !== null && (
              <li>
                <Vers interactif={interactif} vers={PAGE_ALERTES_CRITIQUES}>
                  <span className={`tdbv-traiter__n chiffres${critiques > 0 ? ' tdbv-traiter__n--alerte' : ''}`}>
                    {critiques}
                  </span>
                  <span>{critiques > 1 ? 'alertes critiques en cours' : 'alerte critique en cours'}</span>
                </Vers>
              </li>
            )}
            {cible && (
              <li>
                <Vers interactif={interactif} vers={ADRESSE_VUE}>
                  <span className="tdbv-traiter__n chiffres">{cible.priorite.niveau}</span>
                  <span className="tdbv-traiter__texte" title={cible.titre}>
                    {/* Critique Verre, constat F88 (11/12/2026) : l'identifiant CVE ne se coupe pas au trait d'union. */}
                    Cible prioritaire : {cible.cve ? <span className="cve-id">{cible.cve}</span> : cible.titre}
                  </span>
                </Vers>
              </li>
            )}
          </ul>
        </>
      }
      pied={
        <Pied
          chiffres={[
            { libelle: 'P1', valeur: v.tuiles.aTraiter.p1, teinte: v.tuiles.aTraiter.p1 ? 'rouge' : 'gris' },
            { libelle: 'P2', valeur: v.tuiles.aTraiter.p2, teinte: 'orange' },
            {
              libelle: 'Exploitées',
              valeur: v.tuiles.exploiteesPresentes,
              teinte: v.tuiles.exploiteesPresentes ? 'rouge' : 'gris',
            },
          ]}
        />
      }
    />
  );
}
