/* Module Vulnérabilités (ADR 0100, point 21 et lot V6) : fenêtre d'alerte critique, sur toutes les pages, pour la seule
   personne qui tient le rôle RSSI de la plateforme (décision du RSSI du 10/12/2026, « RSSI seul » ; le serveur en juge par
   `peutPrendreEnCompte`), tant qu'une alerte critique (faille présente chez nous en P1, exploitée ou non) n'est pas prise en
   compte. Les autres lecteurs du module n'ont plus de fenêtre : ils gardent le bandeau rouge de la vue d'ensemble, le
   rappel de l'en-tête du module et la pastille rouge de l'entrée « Vulnérabilités » du menu (alertes-menu.tsx).
   Ce qu'elle dit suit les faits de l'alerte : « Exploitation : Avérée » seulement si une source l'atteste, sinon
   « Non avérée » et le motif de la montée en P1 (fin de support, machine interne vulnérable), comme le bandeau de la vue
   d'ensemble (correction du 06/12/2026).
   Grande fenêtre rouge centrée d'après la maquette 07 (bandes diagonales animées, onde du pictogramme ; animations coupées
   par le mouvement réduit), sous la CSP stricte : aucun style en ligne, classes de packages/ui/src/neon-surface.css.
   L'entrée de la fenêtre n'anime que son opacité : les boutons sont à leur place dès la première image, un clic pendant
   l'animation tombe sur le bouton visé (décision du RSSI du 10/12/2026).
   Accessibilité : role="alertdialog", nom et description accessibles, focus piégé puis rendu à l'élément qui l'avait ;
   Échap ne ferme pas (une décision est attendue). Elle s'affiche au-dessus de la page sans la démonter : une saisie en cours
   garde son état.
   Boutons (lot V6b, décision B du 18/11/2026) : « Pris en compte » (pour tout le monde, tracé, If-Match), « Plus tard » et
   « Ouvrir la fiche » (la fenêtre est écartée pour la session, la fiche s'ouvre). Toute autre personne, même avec le droit
   de modifier ou d'administrer le module, ou le rôle Administrateur, ne voit pas la fenêtre (amendement du 10/12/2026 de
   l'ADR 0100, qui remplace son ancien bouton « Fermer pour cette session »). La route de la fenêtre sert aussi les nombres
   du tableau de bord, du rappel de l'en-tête et du menu : la liste est écartée ici, côté interface, d'après la réponse du
   serveur ; la même liste reste lisible de tous les lecteurs dans l'onglet « Alertes ».
   Plusieurs alertes : une seule fenêtre, la plus récente en tête, les autres listées (bornées). Aucun nom de machine, de
   domaine, d'adresse ni de périmètre : des nombres que la personne lit, et un drapeau sans nombre pour le reste. */
import { Button, FocusTrap, Group, Portal } from '@mantine/core';
import {
  type AlerteVulnerabiliteDto,
  type FenetreAlertesDto,
  MARQUE_RISQUE_ACCEPTE,
  PRISE_EN_COMPTE_RESERVEE,
  resumeNombreLisible,
} from '@suivi/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusReturn } from '@mantine/hooks';
import { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { api, ApiError, errorMessage, get } from '../api';
import { useCan, useMe } from '../session';
import {
  CLE_ALERTES,
  CLE_FENETRE,
  ecarter,
  ecartees,
  heureAlerte,
  libelleExploitation,
  libelleFaille,
  libellePresences,
  lienFicheAlerte,
  marqueAlerte,
  urlFenetre,
  urlPriseEnCompte,
} from './alertes';
import { PictosSources } from './PictoSource';
import { pictosExploitation } from './pictos-sources';
import { motifAlerteCritique } from './vue-ensemble';
import { langueSource } from './typographie';

/** Motif court de la montée en P1, sous « Non avérée » (décision du RSSI du 06/12/2026 : sans répéter « sans exploitation
    avérée »). */
export function motifCourt(a: Pick<AlerteVulnerabiliteDto, 'exploitation' | 'priorite'>): string {
  const motif = motifAlerteCritique(a).replace(/, sans exploitation avérée$/, '');
  return motif === 'P1' ? 'Priorité P1' : motif;
}

/** Alertes que la fenêtre montre : aucune hors du rôle RSSI (décision du RSSI du 10/12/2026, « RSSI seul »), ni sans droit
    de lire le module ; sinon celles que la personne n'a pas écartées pour la session. Fonction pure, testée. */
export function alertesDeLaFenetre(
  donnees: Pick<FenetreAlertesDto, 'alertes' | 'peutPrendreEnCompte'> | undefined,
  lire: boolean,
  ecart: ReadonlySet<string>,
): AlerteVulnerabiliteDto[] {
  if (!lire || !donnees?.peutPrendreEnCompte) return [];
  return donnees.alertes.filter((a) => !ecart.has(marqueAlerte(a)));
}

/** Fait principal de la présence, en nombre que la personne lit. */
function presence(a: AlerteVulnerabiliteDto): { libelle: string; valeur: string; detail: string } {
  if (a.machines.lisibles || a.machines.horsLecture)
    return {
      libelle: 'Machines touchées',
      valeur: String(a.machines.lisibles),
      detail: a.machines.horsLecture ? 'que vous pouvez lire, et d’autres hors de vos droits' : libellePresences(a),
    };
  if (a.actifs.lisibles || a.actifs.horsLecture)
    return {
      libelle: 'Actifs exposés',
      valeur: String(a.actifs.lisibles),
      detail: a.actifs.horsLecture ? 'que vous pouvez lire, et d’autres hors de vos droits' : libellePresences(a),
    };
  return { libelle: 'Présence', valeur: 'Avérée', detail: libellePresences(a) };
}

export interface FenetreAlerteCritiqueVueProps {
  alertes: AlerteVulnerabiliteDto[];
  /** Alertes critiques ouvertes non prises en compte (au-delà de celles listées comprises). */
  total: number;
  /** Rôle RSSI (réponse du serveur) : sans lui, la fenêtre ne s'affiche pas (décision du RSSI du 10/12/2026). */
  peutPrendreEnCompte: boolean;
  envoi?: boolean;
  erreur?: string | null;
  onPrendreEnCompte: (a: AlerteVulnerabiliteDto) => void;
  onPlusTard: () => void;
  onOuvrir: (a: AlerteVulnerabiliteDto) => void;
}

/** Contenu de la fenêtre (sans état) : rendu testable hors navigateur. */
export function FenetreAlerteCritiqueVue({
  alertes,
  total,
  peutPrendreEnCompte,
  envoi = false,
  erreur = null,
  onPrendreEnCompte,
  onPlusTard,
  onOuvrir,
}: FenetreAlerteCritiqueVueProps) {
  const id = useId();
  const a = alertes[0];
  if (!a || !peutPrendreEnCompte) return null;
  const autres = alertes.slice(1);
  const restantes = Math.max(0, total - alertes.length);
  const p = presence(a);
  const h = heureAlerte(a);
  return (
    <div
      className="alerte-critique"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={`${id}-titre`}
      aria-describedby={`${id}-description`}
      data-alerte-critique
    >
      <div className="ac-fenetre">
        <div className="ac-bande" aria-hidden="true" />
        <div className="ac-corps">
          <span className="ac-signal" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3l10 18H2z" />
              <path d="M12 10v5M12 18h0" />
            </svg>
          </span>
          <div>
            <p className="ac-kicker">
              Alerte critique · priorité {a.priorite.niveau}
              {a.risqueAccepte ? ` · ${MARQUE_RISQUE_ACCEPTE.toLowerCase()}` : ''}
            </p>
            <h2 className="ac-titre" id={`${id}-titre`}>
              {/* Lot PRIO-1 : une faille peut monter en P1 par la fin de support, sans exploitation avérée. */}
              {a.exploitation.length ? 'Faille exploitée présente chez nous' : 'Faille P1 présente chez nous'}
            </h2>
            <p className="ac-sous" id={`${id}-description`}>
              <b lang={langueSource(a.titre)}>{a.titre}</b> · <span className="veille-code">{libelleFaille(a)}</span>
              {a.produit ? ` · produit : ${a.produit}` : ''}
              {total > 1 ? ` · ${total} alertes critiques en attente` : ''}
            </p>
          </div>
        </div>
        <dl className="ac-faits">
          <div>
            <dt>{p.libelle}</dt>
            <dd>
              <strong>{p.valeur}</strong>
              <small>{p.detail}</small>
            </dd>
          </div>
          <div>
            <dt>Exploitation</dt>
            {/* « Avérée » seulement avec au moins une source ; sinon le motif réel de la P1 (motifCourt). */}
            {a.exploitation.length ? (
              <dd>
                <strong>Avérée</strong>
                <small>
                  <PictosSources sources={pictosExploitation(a.exploitation)} decoratif /> {libelleExploitation(a)}
                </small>
              </dd>
            ) : (
              <dd>
                <strong>Non avérée</strong>
                <small>{motifCourt(a)}</small>
              </dd>
            )}
          </div>
          <div>
            <dt>Reçue</dt>
            <dd>
              <strong className="horodatage">{h.heure}</strong>
              <small className="horodatage">{h.jour}</small>
            </dd>
          </div>
        </dl>
        {(autres.length > 0 || restantes > 0) && (
          <div className="ac-autres">
            <strong>Autres alertes critiques en attente</strong>
            <ul>
              {autres.map((x) => (
                <li key={x.id}>
                  {x.titre} · {libelleFaille(x)}
                  {x.machines.lisibles || x.machines.horsLecture
                    ? ` · machines : ${resumeNombreLisible(x.machines)}`
                    : ''}
                </li>
              ))}
              {restantes > 0 && <li>et {restantes} autres, dans l’onglet « Alertes » du module Vulnérabilités</li>}
            </ul>
          </div>
        )}
        {erreur && (
          <p className="ac-erreur" role="alert">
            {erreur}
          </p>
        )}
        <div className="ac-pied">
          <p>
            {`Cette fenêtre reste affichée tant que l’alerte n’est pas prise en compte. ${PRISE_EN_COMPTE_RESERVEE} La prise en compte vaut pour tout le monde et elle est tracée. « Plus tard » la masque jusqu’à votre prochaine connexion.`}
          </p>
          <Group gap="xs">
            <Button variant="default" loading={envoi} onClick={() => onPrendreEnCompte(a)}>
              Pris en compte
            </Button>
            <Button variant="subtle" color="red" onClick={onPlusTard}>
              Plus tard
            </Button>
            <Button color="red" onClick={() => onOuvrir(a)} data-autofocus>
              Ouvrir la fiche
            </Button>
          </Group>
        </div>
        <div className="ac-bande" aria-hidden="true" />
      </div>
    </div>
  );
}

/** Fenêtre montée une fois pour toutes les pages (Layout) : lit la fenêtre de l'API, ne s'ouvre que pour le rôle RSSI
    (alertesDeLaFenetre), garde les mises à l'écart de la session, piège le focus et le rend à la fermeture. La requête
    (CLE_FENETRE) est partagée avec la pastille du menu : elle reste lue pour tout lecteur du module. */
export function FenetreAlerteCritique() {
  const me = useMe();
  const can = useCan();
  const qc = useQueryClient();
  const nav = useNavigate();
  const utilisateur = me.user?.id ?? '';
  const lire = me.stage === 'ok' && can('vulnerabilites', 'lire');
  const q = useQuery({
    queryKey: CLE_FENETRE,
    queryFn: () => get<FenetreAlertesDto>(urlFenetre()),
    enabled: lire,
    refetchInterval: 60_000,
    retry: false,
  });
  const [ecart, setEcart] = useState<Set<string>>(() => ecartees(utilisateur));
  useEffect(() => setEcart(ecartees(utilisateur)), [utilisateur]);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const visibles = alertesDeLaFenetre(q.data, lire, ecart);
  const ouverte = visibles.length > 0;
  // Focus rendu à l'élément qui l'avait avant l'ouverture (crochet de Mantine, comme ses fenêtres).
  useFocusReturn({ opened: ouverte });
  if (!ouverte || !q.data) return null;
  const ecarterTout = () => {
    const marques = visibles.map(marqueAlerte);
    ecarter(utilisateur, marques);
    setEcart(new Set([...ecart, ...marques]));
    setErreur(null);
  };
  const prendre = async (a: AlerteVulnerabiliteDto) => {
    setEnvoi(true);
    setErreur(null);
    try {
      await api('POST', urlPriseEnCompte(a.id), { ifMatch: a.version });
    } catch (e) {
      setErreur(
        e instanceof ApiError && e.status === 412
          ? 'L’alerte a changé depuis son affichage : vérifiez-la, puis recommencez.'
          : errorMessage(e),
      );
    } finally {
      setEnvoi(false);
      await qc.invalidateQueries({ queryKey: CLE_ALERTES });
    }
  };
  return (
    <Portal>
      <FocusTrap active>
        <div>
          <FenetreAlerteCritiqueVue
            alertes={visibles}
            total={Math.max(visibles.length, q.data.total - (q.data.alertes.length - visibles.length))}
            peutPrendreEnCompte={q.data.peutPrendreEnCompte}
            envoi={envoi}
            erreur={erreur}
            onPrendreEnCompte={(a) => void prendre(a)}
            onPlusTard={ecarterTout}
            onOuvrir={(a) => {
              ecarterTout();
              nav(lienFicheAlerte(a.id));
            }}
          />
        </div>
      </FocusTrap>
    </Portal>
  );
}
