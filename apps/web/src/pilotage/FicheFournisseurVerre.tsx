/* Fiche du fournisseur en style « Verre » (dessin FicheFournisseur validé par le RSSI le 27/11/2026). En-tête : logo du
   fournisseur s'il en a un (ADR 0119), sinon initiales ; nom ; logo modifiable d'un clic selon les droits ; onglets « Fiche »,
   « Contacts » (ADR 0120), « Contrôles et certificats », « Évaluations » et « Machines et RACI » (groupes de machines en
   cartes, matrice RACI « Qui décide quoi »). Fenêtre compacte (demande du RSSI du 12/12/2026).
   Les champs, l'enregistrement et les droits sont ceux de la fiche existante (Fournisseurs.tsx), passés tels quels ;
   cette vue ne fait que les répartir. Pied : dernière modification de la matrice RACI (seule donnée signée disponible),
   « Fermer » et « Enregistrer la fiche ».
   Revue de goût visuel (demande du RSSI du 13/12/2026) : fenêtre ancrée en haut, corps de hauteur stable qui défile seul
   (en-tête et onglets fixes), pied plat sous un filet, une seule échelle de titres de section (h3.fsv-etiquette), boutons
   secondaires d'un seul style (fsv-action), matrice RACI sans cadre imbriqué.
   Critique de la fenêtre, lot 1 (décision du RSSI du 13/12/2026) : fenêtre plus grande ; modifications non enregistrées
   suivies (champs de la fiche, brouillon RACI, contact en cours : edition-fiche.ts), repère « Modifications non
   enregistrées » au pied et confirmation avant toute sortie ; « Enregistrer la fiche » visible sur tous les onglets,
   désactivé sans modification, il enregistre la fiche et la matrice RACI puis annonce « Fiche enregistrée » ; ce qui
   s'enregistre immédiatement (contacts, critères) le dit.
   Critique de la fenêtre, lot 2 (décision du RSSI du 13/12/2026, « tout ») :
   - fenêtre composée (Modal.Root) : le titre (h2, nom du dialogue) ne contient que « Fiche de <nom> », le logo et ses
     boutons sont à côté ; l'en-tête est un simple bloc (pas un second repère « banner ») ; le corps n'est plus un arrêt de
     tabulation (seul le panneau de l'onglet défile) ; en-tête de hauteur fixe ;
   - bande de synthèse sous le titre (évaluation, criticité, SaaS, HDS, MFA, SSO, contacts, certificat, matrice RACI) et
     compteurs sur les onglets (fiche-fournisseur-synthese.ts) ;
   - onglet « Fiche » dans un formulaire (Entrée enregistre, une seule soumission) ; raison affichée quand « Enregistrer la
     fiche » est grisé ; repère « Contact en cours de saisie » quand seul un contact est en cours ;
   - évaluations par le clausier listées dans l'onglet « Évaluations » (GET /api/evaluations-clausier, déjà existant). */
import { Anchor, Button, Group, Modal, Stack, Tabs, Text, VisuallyHidden } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQuery } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  CONTACT_TYPES_LIBELLES,
  jourParis,
  nomContact,
  type ContactFournisseur,
  type MatriceRaciReponse,
} from '@suivi/shared';
import { rendreFocusFiche } from '@suivi/ui';
import { get } from '../api';
import { useCan } from '../session';
import { GroupesDuFournisseurSection } from './GroupesDuFournisseur';
import { cleMatriceRaci, MatriceRaciFournisseur, urlMatriceRaci } from './MatriceRaci';
import type { Fournisseur } from './fournisseurs-types';
import { ligneModificationRaci } from './fournisseurs-verre';
import { cleContacts, ContactsFournisseur } from './ContactsFournisseur';
import { EditionFicheContext, etatParties, type PartieModifiable } from './edition-fiche';
import {
  comptesOnglets,
  dateFr,
  evaluationsClausierDe,
  raisonBlocage,
  repereFiche,
  syntheseFiche,
  type CompteOnglet,
} from './fiche-fournisseur-synthese';
import { IconeFermer } from './icones-fiche';
import { LogoFicheVerre } from './LogoFournisseur';

export type OngletFiche = 'fiche' | 'contacts' | 'contrats' | 'evaluations' | 'responsabilites';
/* Libellés courts (fenêtre compacte, demande du RSSI du 12/12/2026). Lot 2 (constat F6) : l'onglet des certificats et des
   contrôles périodiques est nommé d'après son contenu (aucun contrat n'y est saisi). */
const ONGLETS: [OngletFiche, string][] = [
  ['fiche', 'Fiche'],
  ['contacts', 'Contacts'],
  ['contrats', 'Contrôles et certificats'],
  ['evaluations', 'Évaluations'],
  ['responsabilites', 'Machines et RACI'],
];
const estOnglet = (v: string | null): v is OngletFiche => ONGLETS.some(([o]) => o === v);

/** Passage d'un onglet à l'autre depuis le contenu (rappel du contact principal → onglet « Contacts »). */
const OngletFicheContext = createContext<((o: OngletFiche) => void) | null>(null);

/** Titre de la fenêtre : logo du fournisseur s'il en a un (ADR 0119), sinon pastille aux initiales, puis le nom ; « Fiche
    de » reste lu par les lecteurs d'écran. Avec le droit de modifier, le carré du logo ouvre le sélecteur de fichier.
    `titre` : enveloppe du nom (le titre de la fenêtre, Modal.Title) ; le logo et ses boutons restent hors du titre, pour
    que le nom du dialogue soit « Fiche de <nom> » (lot 2, constat A3). */
export function TitreFicheVerre({
  nom,
  id,
  titre,
}: {
  nom: string;
  id: string;
  titre?: (contenu: ReactNode) => ReactNode;
}) {
  const contenu = (
    <>
      <VisuallyHidden component="span">Fiche de </VisuallyHidden>
      {nom}
    </>
  );
  return (
    <div className="fsv-fiche-titre">
      <LogoFicheVerre fournisseurId={id} nom={nom} />
      {titre ? titre(contenu) : <span className="fsv-fiche-titre__nom">{contenu}</span>}
    </div>
  );
}

/** Fenêtre de la fiche (style « Verre ») : composée pièce à pièce pour garder le logo hors du titre. Mêmes réglages que
    les autres fenêtres du thème (pas de verrouillage du défilement : CSP stricte, ADR 0006 ; retour du focus à la ligne
    qui l'a ouverte ; fermeture nommée « Fermer la fenêtre »), sans arrêt de tabulation sur le corps, qui ne défile pas. */
export function FenetreFicheVerre({
  opened,
  onClose,
  nom,
  id,
  children,
}: {
  opened: boolean;
  onClose: () => void;
  nom: string;
  id: string;
  children: ReactNode;
}) {
  // L'en-tête de Mantine est un <header> : dans une fenêtre, il doublerait le repère « banner » de la page (axe,
  // landmark-no-duplicate-banner). Un simple bloc suffit.
  const entete = { component: 'div' };
  return (
    <Modal.Root
      opened={opened}
      onClose={onClose}
      size="xl"
      radius="lg"
      lockScroll={false}
      onExitTransitionEnd={() => requestAnimationFrame(rendreFocusFiche)}
      // « fenetre-large » vient du thème (taille xl), comme pour les autres fenêtres.
      classNames={{ content: 'fsv-fiche-fenetre fiche-defilement' }}
    >
      <Modal.Overlay />
      <Modal.Content>
        <Modal.Header {...entete}>
          <TitreFicheVerre
            nom={nom}
            id={id}
            titre={(contenu) => <Modal.Title className="fsv-fiche-titre__nom">{contenu}</Modal.Title>}
          />
          <Modal.CloseButton aria-label="Fermer la fenêtre" icon={<IconeFermer />} />
        </Modal.Header>
        <Modal.Body>{children}</Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
}

/** Matrice RACI du fournisseur (même requête et même cache que la matrice) : auteur de la dernière modification et nombre
    d'activités à revoir (null : aucune matrice ; undefined : pas encore lue). */
function useMatriceRaci(fournisseurId: string) {
  const q = useQuery({
    queryKey: cleMatriceRaci(fournisseurId),
    queryFn: () => get<MatriceRaciReponse>(urlMatriceRaci(fournisseurId)),
  });
  const alertes = !q.data ? undefined : q.data.matrice ? q.data.controle.filter((c) => c.ecarts.length).length : null;
  return { ligne: ligneModificationRaci(q.data?.matrice), alertes };
}
function useContacts(fournisseurId: string) {
  return useQuery({
    queryKey: cleContacts(fournisseurId),
    queryFn: () => get<ContactFournisseur[]>(`/api/suppliers/${encodeURIComponent(fournisseurId)}/contacts`),
  });
}
/** Évaluations natives (même clé que l'historique) et évaluations par le clausier (même clé que leur page). */
function useEvaluations(fournisseurId: string) {
  const natives = useQuery({
    queryKey: ['suppliers', fournisseurId, 'evaluations'],
    queryFn: () => get<unknown[]>(`/api/suppliers/${encodeURIComponent(fournisseurId)}/evaluations`),
  });
  const clausier = useQuery({
    queryKey: ['evaluations-clausier'],
    queryFn: () => get<DonneesClausier>('/api/evaluations-clausier'),
  });
  const liste = evaluationsClausierDe(clausier.data?.evaluations, fournisseurId);
  const total = natives.data && clausier.data ? natives.data.length + liste.length : undefined;
  return { clausier, liste, total };
}
interface EvaluationClausierResume {
  id: string;
  supplier: string;
  product: string;
  date: string;
  evaluator: string;
  score: { n: number; done: number; note: string; nc: number };
}
interface DonneesClausier {
  evaluations: EvaluationClausierResume[];
}

/** Évaluation et points de vigilance. Les valeurs courantes restent dans les champs. */
function SyntheseFiche({ elements }: { elements: ReturnType<typeof syntheseFiche> }) {
  const aller = useContext(OngletFicheContext);
  const cibles: Partial<Record<string, OngletFiche>> = {
    evaluation: 'evaluations',
    certificat: 'contrats',
    raci: 'responsabilites',
  };
  const visibles = elements.filter((x) => x.cle === 'evaluation' || x.ton === 'bad' || x.ton === 'warn');
  return (
    <ul className="fsv-synthese" aria-label="Synthèse du fournisseur">
      {visibles.map((x) => {
        const cible = cibles[x.cle];
        return (
          <li key={x.cle} className="fsv-puce" data-tone={x.ton}>
            {x.signe !== undefined ? (
              <>
                {x.libelle} <span aria-hidden="true">{x.signe}</span>
                <VisuallyHidden component="span"> : {x.texte}</VisuallyHidden>
              </>
            ) : cible && aller ? (
              <button type="button" onClick={() => aller(cible)}>
                {x.libelle}
              </button>
            ) : (
              x.libelle
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Compteur d'un onglet (lot 2, constat F16) : chiffre visible, phrase lue par les lecteurs d'écran. */
function CompteurOnglet({ compte }: { compte?: CompteOnglet }) {
  if (!compte || compte.texte === '0') return null;
  return (
    <span className="fsv-onglet-compte" data-alerte={compte.alerte || undefined}>
      <span aria-hidden="true">{compte.texte}</span>
      <VisuallyHidden component="span"> ({compte.lecteur})</VisuallyHidden>
    </span>
  );
}

/** Rappel du contact principal dans l'onglet « Fiche » (lot 2, constat F12) : les contacts se gèrent dans leur onglet ;
    le champ texte « Contact » du registre est gardé tel quel (données et API inchangées) et rappelé s'il est rempli. */
export function RappelContactVerre({
  fournisseurId,
  contactRegistre,
}: {
  fournisseurId: string;
  contactRegistre: string;
}) {
  const aller = useContext(OngletFicheContext);
  const q = useContacts(fournisseurId);
  const contacts = q.data ?? [];
  const principal = contacts[0];
  return (
    <div className="fsv-rappel-contact">
      <div className="fsv-contact-entete">
        <span className="fsv-rappel-contact__libelle">Contact principal</span>
        {aller && q.data && (
          <Anchor
            component="button"
            type="button"
            className="fsv-rappel-contact__lien"
            onClick={() => aller('contacts')}
          >
            {contacts.length > 1
              ? `Voir les ${contacts.length} contacts`
              : contacts.length
                ? 'Voir le contact'
                : 'Ajouter un contact'}
          </Anchor>
        )}
      </div>
      <span className="fsv-rappel-contact__valeur">
        {principal ? (
          <>
            {(principal.nom || principal.prenom) && <strong>{nomContact(principal)}</strong>}
            <span className="fsv-texte--discret">
              {[CONTACT_TYPES_LIBELLES[principal.type], principal.role].filter(Boolean).join(' · ')}
            </span>
            {principal.email && <Anchor href={`mailto:${principal.email}`}>{principal.email}</Anchor>}
          </>
        ) : q.error ? (
          <span>Contact indisponible.</span>
        ) : q.data ? (
          <span className="fsv-texte--discret">Aucun contact enregistré.</span>
        ) : (
          <span className="fsv-texte--discret">Chargement des contacts…</span>
        )}
        {contactRegistre && contactRegistre !== principal?.email && (
          <span className="fsv-texte--discret">Registre : {contactRegistre}</span>
        )}
      </span>
    </div>
  );
}

/** Évaluations par le clausier du fournisseur (lot 2, constat F13) : date, évaluateur, note indicative, points évalués ;
    chacune s'ouvre dans sa page (sortie de la fiche, confirmée s'il reste des modifications). */
function EvaluationsClausierFiche({
  liste,
  chargee,
  erreur,
  onOuvrir,
}: {
  liste: EvaluationClausierResume[];
  chargee: boolean;
  /** Échec de la lecture : annoncé à la place d'un chargement sans fin. */
  erreur: unknown;
  onOuvrir: (id: string) => void;
}) {
  return (
    <section className="fsv-section">
      <h3 className="fsv-etiquette">Évaluations de sécurité par le clausier</h3>
      {erreur && !chargee ? (
        <p className="fsv-texte" role="alert">
          Évaluations par le clausier indisponibles.
        </p>
      ) : !chargee ? (
        <p className="fsv-texte fsv-texte--discret">Chargement…</p>
      ) : !liste.length ? (
        <p className="fsv-texte fsv-texte--discret">Aucune évaluation par le clausier pour ce fournisseur.</p>
      ) : (
        <ul className="fsv-evaluations-clausier">
          {liste.map((e) => (
            <li key={e.id} className="fsv-evaluation-clausier">
              <span className="fsv-evaluation-clausier__titre">
                Évaluation du {dateFr(e.date) || 'jour non renseigné'}
                {e.evaluator && ` · ${e.evaluator}`}
                {e.product && ` · ${e.product}`}
              </span>
              <span className="fsv-texte fsv-texte--discret">
                {e.score.done}/{e.score.n} points évalués
                {e.score.nc ? ` · ${e.score.nc} non conforme${e.score.nc > 1 ? 's' : ''}` : ''}
              </span>
              <span className="fsv-puce" data-tone="neutral">
                Note indicative {e.score.note}
              </span>
              <Button
                variant="default"
                className="fsv-action"
                aria-label={`Ouvrir l’évaluation par le clausier du ${dateFr(e.date)}`}
                onClick={() => onOuvrir(e.id)}
              >
                Ouvrir
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function FicheFournisseurVerre({
  fournisseur,
  modifiable,
  ongletInitial,
  erreur,
  identite,
  certificats,
  controles,
  criteres,
  historique,
  nombreCertificats,
  nombreControles,
  ficheModifiee,
  ficheValide,
  enregistrerFiche,
  onEvaluer,
  onOuvrirClausier,
  onDone,
  onEnregistre,
  onModifiee,
  onQuitter,
  ongletDemande,
}: {
  fournisseur: Fournisseur;
  modifiable: boolean;
  ongletInitial: OngletFiche;
  erreur: ReactNode;
  identite: ReactNode;
  certificats: ReactNode;
  controles: ReactNode;
  criteres: ReactNode;
  historique: ReactNode;
  nombreCertificats: number;
  nombreControles: number;
  /** Champs des onglets « Fiche » et « Contrôles et certificats » modifiés depuis le dernier enregistrement. */
  ficheModifiee: boolean;
  /** Faux si la saisie de la fiche ne peut pas être enregistrée (nom trop court). */
  ficheValide: boolean;
  /** Écrit les champs de la fiche ; vrai si réussi. */
  enregistrerFiche: () => Promise<boolean>;
  onEvaluer: () => void;
  /** Ouvre une évaluation par le clausier dans sa page. */
  onOuvrirClausier?: (id: string) => void;
  /** Fermer (avec confirmation s'il reste des modifications). */
  onDone: () => void;
  /** Fermeture après enregistrement réussi. */
  onEnregistre: () => void;
  onModifiee?: (modifiee: boolean) => void;
  onQuitter?: (action: () => void) => void;
  /** Onglet à afficher (erreur du serveur sur un champ de l'onglet « Fiche ») ; change à chaque demande. */
  ongletDemande?: { onglet: OngletFiche; n: number };
}) {
  const [onglet, setOnglet] = useState<OngletFiche>(ongletInitial);
  const [parties, setParties] = useState<Record<string, PartieModifiable>>({});
  const [envoi, setEnvoi] = useState(false);
  const enCours = useRef(false);
  const idFormulaire = useId();
  const idRaison = useId();
  const peutEvaluer = useCan()('fournisseurs', 'modifier');
  const raci = useMatriceRaci(fournisseur.id);
  const contacts = useContacts(fournisseur.id);
  const evaluations = useEvaluations(fournisseur.id);
  useEffect(() => {
    if (ongletDemande) setOnglet(ongletDemande.onglet);
  }, [ongletDemande]);
  const signaler = useCallback((cle: string, partie: PartieModifiable | null) => {
    setParties((p) => {
      if (!partie) {
        if (!(cle in p)) return p;
        const { [cle]: retiree, ...reste } = p;
        void retiree;
        return reste;
      }
      return { ...p, [cle]: partie };
    });
  }, []);
  const etat = etatParties(parties);
  const modifiee = ficheModifiee || etat.modifiee;
  const aEnregistrer = ficheModifiee || etat.aEnregistrer.length > 0;
  const enregistrable = modifiable && aEnregistrer && ficheValide && etat.valides && !envoi;
  const raison = modifiable
    ? raisonBlocage({ aEnregistrer, ficheValide, partiesValides: etat.valides, reperes: etat.reperes, envoi })
    : null;
  const repere = repereFiche({ aEnregistrer, reperes: etat.reperes });
  useEffect(() => onModifiee?.(modifiee), [onModifiee, modifiee]);
  const quitter = useCallback((action: () => void) => (onQuitter ? onQuitter(action) : action()), [onQuitter]);
  const contexte = useMemo(() => ({ signaler, quitter, modifiee }), [signaler, quitter, modifiee]);
  /** Bouton du pied (ou Entrée dans l'onglet « Fiche ») : la fiche, puis la matrice RACI si elle a un brouillon ; « Fiche
      enregistrée » et fermeture si tout a réussi. Un échec de la matrice ouvre son onglet, où son message est affiché.
      Une seule soumission à la fois (verrou posé avant tout rendu). */
  const enregistrerTout = async () => {
    if (enCours.current || !enregistrable) return;
    enCours.current = true;
    setEnvoi(true);
    try {
      if (ficheModifiee && !(await enregistrerFiche())) return;
      for (const [cle, p] of Object.entries(parties))
        if (p.modifie && p.enregistrer && !(await p.enregistrer())) {
          if (cle === 'raci') setOnglet('responsabilites');
          return;
        }
      notifications.show({ color: 'teal', message: 'Fiche enregistrée.' });
      onEnregistre();
    } finally {
      enCours.current = false;
      setEnvoi(false);
    }
  };
  const aujourdhui = jourParis();
  const synthese = syntheseFiche(fournisseur, {
    contacts: contacts.data?.length,
    alertesRaci: raci.alertes,
    aujourdhui,
  });
  const comptes = comptesOnglets({
    contacts: contacts.data?.length,
    certificats: nombreCertificats,
    controles: nombreControles,
    evaluations: evaluations.total,
    alertesRaci: raci.alertes,
  });
  return (
    <EditionFicheContext.Provider value={contexte}>
      <OngletFicheContext.Provider value={setOnglet}>
        <Stack className="fsv-fiche" gap="md">
          {erreur}
          <Tabs
            className="fsv-fiche__onglets"
            value={onglet}
            onChange={(v) => estOnglet(v) && setOnglet(v)}
            keepMounted
          >
            <Tabs.List aria-label="Rubriques de la fiche">
              {ONGLETS.map(([valeur, libelle]) => (
                <Tabs.Tab
                  key={valeur}
                  value={valeur}
                  rightSection={valeur === 'fiche' ? undefined : <CompteurOnglet compte={comptes[valeur]} />}
                >
                  {libelle}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            {/* Contenu des onglets dans un simple bloc : une rangée de boutons en fin d'onglet (« Ajouter un contrôle »)
              n'est pas prise pour le pied de la fenêtre. Chaque panneau est la zone qui défile (en-tête, onglets et pied
              restent en place) : il reçoit le focus pour défiler au clavier (WCAG 2.1.1), avec un contour visible. */}
            <Tabs.Panel value="fiche" tabIndex={0}>
              {/* Formulaire (lot 2, constat F25) : Entrée dans un champ enregistre la fiche par le bouton du pied, rattaché
                au formulaire (attribut form) ; rien ne part s'il est grisé ou si un enregistrement est en cours. */}
              <form
                id={idFormulaire}
                className="fsv-onglet"
                aria-label={`Fiche de ${fournisseur.name}`}
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  void enregistrerTout();
                }}
              >
                <SyntheseFiche elements={synthese} />
                {identite}
              </form>
            </Tabs.Panel>
            {/* Contacts (ADR 0120) : l'onglet « Fiche » rappelle le contact principal (lot 2). */}
            <Tabs.Panel value="contacts" tabIndex={0}>
              <div className="fsv-onglet">
                <ContactsFournisseur fournisseurId={fournisseur.id} nom={fournisseur.name} />
              </div>
            </Tabs.Panel>
            <Tabs.Panel value="contrats" tabIndex={0}>
              <div className="fsv-onglet">
                {modifiable && (
                  <p className="fsv-texte fsv-texte--discret">
                    Certificats et contrôles s’enregistrent avec la fiche (« Enregistrer la fiche », en bas de la
                    fenêtre).
                  </p>
                )}
                <section className="fsv-section">{certificats}</section>
                <section className="fsv-section">{controles}</section>
              </div>
            </Tabs.Panel>
            <Tabs.Panel value="evaluations" tabIndex={0}>
              <div className="fsv-onglet">
                <section className="fsv-section">{criteres}</section>
                <section className="fsv-section">
                  <div className="fsv-section__entete">
                    <h3 className="fsv-etiquette">Historique des évaluations</h3>
                    {peutEvaluer && (
                      <Button variant="default" className="fsv-action" onClick={onEvaluer}>
                        Évaluer le fournisseur
                      </Button>
                    )}
                  </div>
                  {historique}
                </section>
                <EvaluationsClausierFiche
                  liste={evaluations.liste}
                  chargee={!!evaluations.clausier.data}
                  erreur={evaluations.clausier.error}
                  onOuvrir={(id) => onOuvrirClausier?.(id)}
                />
              </div>
            </Tabs.Panel>
            {/* Dessin validé par le RSSI le 27/11/2026 : « Qui décide quoi », puis groupes de machines maintenus en cartes
              (section sans cadre, séparée par l'espacement des sections). */}
            <Tabs.Panel value="responsabilites" tabIndex={0}>
              <div className="fsv-onglet">
                {/* Sur téléphone, l'auteur de la dernière modification de la matrice se lit ici (le pied garde sa hauteur). */}
                {raci.ligne && <p className="fsv-texte fsv-texte--discret fsv-fiche-modif--onglet">{raci.ligne}</p>}
                <section className="fsv-raci" aria-label="Qui décide quoi">
                  <MatriceRaciFournisseur fournisseurId={fournisseur.id} nomFournisseur={fournisseur.name} />
                </section>
                <GroupesDuFournisseurSection fournisseurId={fournisseur.id} />
              </div>
            </Tabs.Panel>
          </Tabs>
          <Group justify="space-between" wrap="nowrap" className="fenetre-actions fsv-fiche__pied">
            <div className="fsv-fiche__etat">
              {/* Repère discret, annoncé sans interrompre ; vide tant que rien n'est modifié. */}
              <span className="fsv-fiche__non-enregistre" role="status">
                {repere}
              </span>
              {raison && (
                <span id={idRaison} className="fsv-fiche__raison">
                  {raison}
                </span>
              )}
              {onglet === 'responsabilites' && raci.ligne && <Text className="fsv-fiche-modif">{raci.ligne}</Text>}
            </div>
            <Group gap="xs" wrap="nowrap" className="fsv-fiche__boutons">
              <Button variant="default" onClick={onDone}>
                Fermer
              </Button>
              {modifiable && (
                <Button
                  type="submit"
                  form={idFormulaire}
                  className="fiche-enregistrer"
                  loading={envoi}
                  disabled={!enregistrable}
                  aria-describedby={raison ? idRaison : undefined}
                >
                  Enregistrer la fiche
                </Button>
              )}
            </Group>
          </Group>
        </Stack>
      </OngletFicheContext.Provider>
    </EditionFicheContext.Provider>
  );
}
