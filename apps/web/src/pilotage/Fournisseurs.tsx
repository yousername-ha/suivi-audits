/* Fournisseurs de l'organisation (ADR 0032, lot M4) : le registre est celui de l'outil historique, l'évaluation est
   indépendante des périmètres, le rattachement à un périmètre ne porte aucune donnée d'évaluation.
   Présentation « registre compact Studio » de la refonte Neon (lot 5, ADR 0093) : FournisseursStudio. Requêtes, droits,
   écritures, fiche, évaluation, historique, suites et rattachements restent ceux de ce fichier. */
import {
  Alert,
  Anchor,
  Button,
  Checkbox,
  Group,
  Modal,
  NumberInput,
  Select,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { FREQUENCES_CONTROLE, TYPES_CERTIFICAT, jourParis, partSaas, libelleUnite } from '@suivi/shared';
import { ConfirmDialog, DataTable, StatusChip } from '@suivi/ui';
import { api, ApiError, get, post } from '../api';
import { ErrorAlert, fenetreAuDessus } from '../components/common';
import { AIDES_FICHE_FOURNISSEUR as AIDES } from '../help';
import { useCan, useMe } from '../session';
import {
  FenetreFicheVerre,
  FicheFournisseurVerre,
  RappelContactVerre,
  type OngletFiche,
} from './FicheFournisseurVerre';
import { champErreurFiche, controlesTypesManquants, dateFr } from './fiche-fournisseur-synthese';
import { ligneControle } from './fournisseurs-verre';
import { IconeChevron, IconeCorbeille } from './icones-fiche';
import { FournisseursStudio, PuceFournisseur } from './FournisseursStudio';
import { GroupesDuFournisseurSection } from './GroupesDuFournisseur';
import { MatriceRaciFournisseur } from './MatriceRaci';
import { corpsFiche, ficheModifiee, ifMatchFiche, saisieDe, type SaisieFiche } from './fiche-fournisseur-saisie';
import {
  filtrerFournisseurs,
  jourFr,
  libelleReponse,
  tonChamp,
  tonReponse,
  type CertificatFournisseur,
  type ChampFournisseur,
  type ControleFournisseur,
  type Fournisseur,
} from './fournisseurs-types';

export type { CritereRattache, EvaluationCourante, Fournisseur } from './fournisseurs-types';

export interface Critere {
  id: string;
  label: string;
  description: string;
  purposes: string[];
  requirementRefs: string[];
  version: number;
  archived: boolean;
}
interface Perimetre {
  id: string;
  name: string;
}
interface Historique {
  id: string;
  evaluatedAt: string;
  evaluator: string;
  conclusion: string;
  nextReviewAt: string | null;
  items: {
    criterionId: string;
    criterionLabel: string;
    criterionVersion: number;
    meets: boolean | null;
    result: string;
  }[];
}

const REPONSE: Record<string, string> = { oui: 'Répond', non: 'Ne répond pas', nonevalue: 'Non évalué' };
const versOption = (m: boolean | null) => (m === true ? 'oui' : m === false ? 'non' : 'nonevalue');
const depuisOption = (v: string | null) => (v === 'oui' ? true : v === 'non' ? false : null);
const FILTRES = [
  { value: 'all', label: 'Tous' },
  { value: 'nomfa', label: 'Sans MFA' },
  { value: 'ctl', label: 'Contrôles à faire' },
  { value: 'cert', label: 'Certificats à traiter' },
  { value: 'crit', label: 'Critiques' },
];
/* Style « Verre » : situations ajoutées par les indicateurs « Non évalués » et « À réévaluer » (demande du RSSI du
   12/12/2026), pour que la puce du filtre actif porte un libellé. */
const FILTRES_VERRE = [
  ...FILTRES,
  { value: 'noneval', label: 'Non évalués' },
  { value: 'reeval', label: 'À réévaluer' },
];
const OPTIONS_SSO_MFA = ['', 'Oui', 'En cours', 'Non', 'N/A'].map((v) => ({ value: v, label: v || '–' }));
function ChampBastion({
  valeur,
  modifier,
  disabled,
  pleineLargeur = false,
  description,
}: {
  valeur: string;
  modifier: (v: string) => void;
  disabled?: boolean;
  /** Occupe toute sa colonne (grille de la fiche « Verre ») au lieu de 17rem au plus. */
  pleineLargeur?: boolean;
  /** Aide courte sous le champ (fiche « Verre », lot 2). */
  description?: string;
}) {
  return (
    <Select
      label="Accès via un bastion"
      description={description}
      maw={pleineLargeur ? undefined : '17rem'}
      disabled={disabled}
      data={OPTIONS_SSO_MFA.map((o) => ({ value: o.value, label: o.value || 'Non renseigné' }))}
      allowDeselect={false}
      value={valeur}
      onChange={(v) => modifier(v ?? '')}
    />
  );
}
const OPTIONS_OUI_NON = ['', 'Oui', 'Non', 'N/A'].map((v) => ({ value: v, label: v || '–' }));
const LIBELLE_CHAMP: Record<ChampFournisseur, string> = {
  sso: 'SSO',
  mfa: 'MFA',
  bastion: 'Bastion',
  critical: 'Critique',
  hds: 'Hébergeur HDS',
};

/** Liste « Fournisseurs et applications » : colonnes et filtres de l'outil de suivi (type, SSO, MFA, criticité, hébergeur
    HDS, certificats, contrôles, prochain contrôle), plus l'évaluation propre à l'organisation. */
export function Fournisseurs() {
  const can = useCan(),
    qc = useQueryClient(),
    verre = useMe().appearance.style === 'verre',
    modifier = can('fournisseurs', 'modifier'),
    [nom, setNom] = useState<string | null>(null),
    [evaluer, setEvaluer] = useState<Fournisseur | null>(null),
    [historique, setHistorique] = useState<Fournisseur | null>(null),
    [perimetres, setPerimetres] = useState<Fournisseur | null>(null),
    [fiche, setFiche] = useState<Fournisseur | null>(null),
    [ongletFiche, setOngletFiche] = useState<OngletFiche>('fiche'),
    // Style « Verre » : modifications non enregistrées dans la fiche ouverte, et sortie en attente de confirmation.
    [ficheEnCours, setFicheEnCours] = useState(false),
    [sortie, setSortie] = useState<{ action: () => void } | null>(null),
    // Style « Verre » : fiche à rouvrir (onglet « Évaluations ») après « Évaluer le fournisseur » (lot 2, constat F14).
    [retourFiche, setRetourFiche] = useState<string | null>(null),
    [rechargement, setRechargement] = useState(0),
    [filtre, setFiltre] = useState('all'),
    [type, setType] = useState('all'),
    [recherche, setRecherche] = useState(''),
    [erreur, setErreur] = useState<unknown>(null),
    [params, setParams] = useSearchParams();
  const liste = useQuery({ queryKey: ['suppliers'], queryFn: () => get<Fournisseur[]>('/api/suppliers') });
  const navigate = useNavigate();
  const [bastionAjout, setBastionAjout] = useState('');
  const [mode, setMode] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  /** Nouvelle évaluation par le clausier Conformité Numérique (Club RSSI Santé) : créée, puis ouverte dans sa page.
      Commune à l'ajout d'un fournisseur et à la puce « Non évalué » des cartes (style « Verre »). */
  const lancerClausier = async (f: Pick<Fournisseur, 'id'>, echec: string) => {
    try {
      const e = await api<{ id: string }>('POST', '/api/evaluations-clausier', { body: { supplier: f.id } });
      await qc.invalidateQueries({ queryKey: ['evaluations-clausier'] });
      navigate('/pilotage/evaluations-clausier?evaluation=' + encodeURIComponent(e.id));
    } catch {
      setErreur(new Error(echec));
    }
  };
  const creer = async () => {
    if (nom === null || enCours || (verre && !mode)) return;
    setEnCours(true);
    try {
      setErreur(null);
      const f = await api<Fournisseur>('POST', '/api/suppliers', {
        body: { name: nom.trim(), ...(bastionAjout && { bastion: bastionAjout }) },
      });
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
      await qc.invalidateQueries({ queryKey: ['grc'] });
      setNom(null);
      if (verre && mode === 'securite')
        await lancerClausier(
          f,
          'Fournisseur ajouté. La grille de sécurité n’a pas pu être créée. Relancez l’évaluation depuis les clausiers.',
        );
      else if (verre) ouvrirFiche(f, 'evaluations');
    } catch (e) {
      setErreur(e);
    } finally {
      setEnCours(false);
    }
  };
  const modifierChamp = async (f: Fournisseur, champ: ChampFournisseur, valeur: string | null) => {
    try {
      setErreur(null);
      await api('PATCH', `/api/suppliers/${encodeURIComponent(f.id)}`, { body: { [champ]: valeur ?? '' } });
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
      await qc.invalidateQueries({ queryKey: ['synthese'] });
    } catch (e) {
      setErreur(e);
    }
  };
  const tous = liste.data ?? [];
  /* Adresse directe de la fiche (lien « maintenu par » des groupes de machines) : ?fiche=<id>, et &onglet=machines pour
     l'onglet « Machines et responsabilités ». Un identifiant inconnu n'ouvre rien. */
  const ficheAdresse = tous.find((f) => f.id === params.get('fiche')) ?? null,
    ficheOuverte = fiche ?? ficheAdresse,
    ongletInitial: OngletFiche = fiche
      ? ongletFiche
      : ficheAdresse && params.get('onglet') === 'machines'
        ? 'responsabilites'
        : 'fiche';
  const ouvrirFiche = (f: Fournisseur, onglet: OngletFiche = 'fiche') => {
    setOngletFiche(onglet);
    setFiche(f);
  };
  const fermerFiche = () => {
    setFiche(null);
    setFicheEnCours(false);
    if (params.has('fiche') || params.has('onglet')) {
      const suite = new URLSearchParams(params);
      suite.delete('fiche');
      suite.delete('onglet');
      setParams(suite, { replace: true });
    }
  };
  /** Style « Verre » : toute sortie de la fiche (Échap, voile, croix, Fermer, « Évaluer le fournisseur », « Voir le parc »)
      demande confirmation s'il reste des modifications non enregistrées (critique de la fiche, lot 1). */
  const demanderSortie = (action: () => void) => {
    if (verre && ficheEnCours) setSortie({ action });
    else action();
  };
  /** Conflit d'écriture : la fiche est relue telle qu'enregistrée par l'autre personne, la saisie en cours est abandonnée. */
  const rechargerFiche = async (id: string) => {
    // staleTime 0 : relue au serveur même si la liste en cache paraît fraîche.
    const l = await qc.fetchQuery({
      queryKey: ['suppliers'],
      queryFn: () => get<Fournisseur[]>('/api/suppliers'),
      staleTime: 0,
    });
    const f = l.find((x) => x.id === id);
    if (!f) return fermerFiche();
    setFicheEnCours(false);
    setFiche(f);
    setRechargement((n) => n + 1);
  };
  const affiches = filtrerFournisseurs(tous, filtre, type, recherche);
  const mfa = partSaas(tous, 'mfa'),
    sso = partSaas(tous, 'sso');
  // Édition directe des sélecteurs autorisés, sans ouvrir la ligne ; lecture seule : valeur colorée.
  const cellule = (f: Fournisseur, champ: ChampFournisseur) => {
    const options = champ === 'critical' || champ === 'hds' ? OPTIONS_OUI_NON : OPTIONS_SSO_MFA;
    if (verre)
      return modifier ? (
        <span className="fsv-valeur" data-tone={tonChamp(champ, f[champ])}>
          <select
            aria-label={`${LIBELLE_CHAMP[champ]} de ${f.name}`}
            value={f[champ] ?? ''}
            onChange={(e) => void modifierChamp(f, champ, e.currentTarget.value)}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.value || 'Non renseigné'}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3 6 5 5 5-5" />
          </svg>
        </span>
      ) : (
        <span data-tone={tonChamp(champ, f[champ])}>{f[champ] || 'Non renseigné'}</span>
      );
    return modifier ? (
      <Select
        size="xs"
        className="select-compact fs-select"
        data-tone={tonChamp(champ, f[champ])}
        aria-label={`${LIBELLE_CHAMP[champ]} de ${f.name}`}
        allowDeselect={false}
        data={options}
        value={f[champ]}
        onChange={(v) => void modifierChamp(f, champ, v)}
      />
    ) : (
      <PuceFournisseur ton={tonChamp(champ, f[champ])}>{f[champ] || '–'}</PuceFournisseur>
    );
  };
  /** Rouvre la fiche, onglet « Évaluations », après l'évaluation lancée depuis elle (style « Verre »), avec la ligne
      relue après l'enregistrement. */
  const fermerEvaluation = () => {
    const f = evaluer;
    setEvaluer(null);
    if (verre && f && retourFiche === f.id) {
      setRetourFiche(null);
      ouvrirFiche(qc.getQueryData<Fournisseur[]>(['suppliers'])?.find((x) => x.id === f.id) ?? f, 'evaluations');
    }
  };
  const fiche_ = (f: Fournisseur) => (
    <FicheFournisseur
      key={`${f.id}-${rechargement}`}
      fournisseur={f}
      modifiable={modifier}
      ongletInitial={ongletInitial}
      verre={verre}
      onEvaluer={() => {
        demanderSortie(() => {
          fermerFiche();
          setEvaluer(f);
          if (verre) setRetourFiche(f.id);
        });
      }}
      onOuvrirClausier={(id) =>
        demanderSortie(() => {
          fermerFiche();
          navigate('/pilotage/evaluations-clausier?evaluation=' + encodeURIComponent(id));
        })
      }
      onDone={() => demanderSortie(fermerFiche)}
      onEnregistre={fermerFiche}
      onModifiee={setFicheEnCours}
      onQuitter={demanderSortie}
      onRecharger={() => void rechargerFiche(f.id)}
    />
  );
  return (
    <Stack className="fs-host">
      <ErrorAlert error={erreur ?? liste.error} />
      <FournisseursStudio
        tous={tous}
        affiches={affiches}
        chargement={liste.isPending}
        disponible={liste.data !== undefined}
        modifier={modifier}
        recherche={recherche}
        filtre={filtre}
        type={type}
        situations={verre ? FILTRES_VERRE : FILTRES}
        mfa={mfa}
        sso={sso}
        onRecherche={setRecherche}
        onFiltre={setFiltre}
        onType={setType}
        onCreer={() => {
          setMode(null);
          setBastionAjout('');
          setNom('');
        }}
        onFiche={(f) => ouvrirFiche(f)}
        onEvaluer={setEvaluer}
        onClausier={(f) => {
          setErreur(null);
          void lancerClausier(
            f,
            `L’évaluation de ${f.name} par le clausier n’a pas pu être créée. Réessayez depuis les évaluations de sécurité.`,
          );
        }}
        onHistorique={setHistorique}
        onPerimetres={setPerimetres}
        cellule={cellule}
        verre={verre}
        onRaci={(f) => ouvrirFiche(f, 'responsabilites')}
      />
      <Modal opened={nom !== null} onClose={() => setNom(null)} title="Ajouter un fournisseur">
        <Stack>
          <ErrorAlert error={erreur} />
          <TextInput label="Nom" required value={nom ?? ''} onChange={(e) => setNom(e.currentTarget.value)} />
          <ChampBastion valeur={bastionAjout} modifier={setBastionAjout} />
          {verre && (
            <Select
              label="Clausier d’évaluation"
              allowDeselect={false}
              required
              placeholder="Choisir le mode d’évaluation"
              data={[
                { value: 'securite', label: 'Clausier de sécurité' },
                { value: 'perso', label: 'Clausier personnalisé · mes critères' },
              ]}
              value={mode}
              onChange={setMode}
            />
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setNom(null)}>
              Annuler
            </Button>
            <Button loading={enCours} disabled={(nom ?? '').trim().length < 2 || (verre && !mode)} onClick={creer}>
              Ajouter
            </Button>
          </Group>
        </Stack>
      </Modal>
      {verre ? (
        <FenetreFicheVerre
          opened={!!ficheOuverte}
          onClose={() => {
            // Une confirmation (sortie, retrait d'un contact, suppression de la matrice) est au-dessus : Échap la ferme seule.
            if (fenetreAuDessus()) return;
            // Confirmation ouverte après l'évènement (Échap, clic sur le voile) : sinon le même évènement, encore en cours
            // de diffusion, la refermerait aussitôt.
            window.setTimeout(() => demanderSortie(fermerFiche));
          }}
          nom={ficheOuverte?.name ?? ''}
          id={ficheOuverte?.id ?? ''}
        >
          {ficheOuverte && fiche_(ficheOuverte)}
        </FenetreFicheVerre>
      ) : (
        <Modal
          opened={!!ficheOuverte}
          onClose={fermerFiche}
          size="xl"
          centered
          title={ficheOuverte ? `Fiche de ${ficheOuverte.name}` : ''}
        >
          {ficheOuverte && fiche_(ficheOuverte)}
        </Modal>
      )}
      <ConfirmDialog
        opened={sortie !== null}
        title="Quitter sans enregistrer ?"
        message="Les modifications de cette fiche n’ont pas été enregistrées. Elles seront perdues si vous quittez."
        confirmLabel="Quitter sans enregistrer"
        cancelLabel="Rester"
        color="orange"
        onClose={() => setSortie(null)}
        onConfirm={() => sortie?.action()}
      />
      <Modal opened={!!evaluer} onClose={fermerEvaluation} size="xl" title={evaluer ? `Évaluer ${evaluer.name}` : ''}>
        {evaluer && <EvaluationForm fournisseur={evaluer} onDone={fermerEvaluation} />}
      </Modal>
      <Modal
        opened={!!historique}
        onClose={() => setHistorique(null)}
        size="xl"
        title={historique ? `Évaluations de ${historique.name}` : ''}
      >
        {historique && <HistoriqueEvaluations fournisseur={historique} verre={verre} />}
      </Modal>
      <Modal
        opened={!!perimetres}
        onClose={() => setPerimetres(null)}
        title={perimetres ? `Périmètres de ${perimetres.name}` : ''}
      >
        {perimetres && <RattachementPerimetres fournisseurId={perimetres.id} />}
      </Modal>
    </Stack>
  );
}

/** Contrôles types proposés à un fournisseur (références propres à l'outil de suivi historique, modifiables). */
function controlesTypes(hds: boolean): ControleFournisseur[] {
  const base: [string, string][] = [
    ['Vérifier l’activation de l’authentification multifacteur', 'A.8.5 ; INDOBJ3.2 ; ReCyF 8.3'],
    ['Vérifier l’intégration au SSO', 'INDOBJ3.3'],
    ['Revue des comptes et des droits d’accès', 'A.5.18 ; ReCyF 10.A.6 et 10.C.4 (au moins annuelle)'],
    ['Revue du service et de la sécurité du fournisseur', 'A.5.22 ; ReCyF 3.B.2'],
  ];
  if (hds) base.push(['Vérifier la validité du certificat HDS', 'HDS EXI 06 et 14']);
  return base.map(([t, ref]) => ({ t, ref, freq: 12, last: '', result: '', comment: '' }));
}

/** Fiche d'un fournisseur : identité, certificats et contrôles périodiques (mêmes informations que l'outil de suivi) ;
    onglet « Machines et responsabilités » : matrice RACI (ADR 0113). Style « Verre » : mêmes champs et mêmes écritures,
    répartis dans les quatre onglets du dessin validé par le RSSI le 27/11/2026 (FicheFournisseurVerre). */
function FicheFournisseur({
  fournisseur,
  modifiable,
  ongletInitial = 'fiche',
  verre = false,
  onEvaluer,
  onOuvrirClausier,
  onDone,
  onEnregistre = onDone,
  onModifiee,
  onQuitter,
  onRecharger,
}: {
  fournisseur: Fournisseur;
  modifiable: boolean;
  ongletInitial?: OngletFiche;
  verre?: boolean;
  onEvaluer: () => void;
  /** Style « Verre » : ouvrir une évaluation par le clausier dans sa page. */
  onOuvrirClausier?: (id: string) => void;
  /** Fermer (après confirmation s'il reste des modifications, style « Verre »). */
  onDone: () => void;
  /** Fermeture après enregistrement réussi, sans confirmation. */
  onEnregistre?: () => void;
  /** Style « Verre » : modifications non enregistrées dans la fiche (champs, brouillon RACI, contact en cours). */
  onModifiee?: (modifiee: boolean) => void;
  /** Style « Verre » : action qui quitte la fenêtre (« Voir le parc »), après confirmation si besoin. */
  onQuitter?: (action: () => void) => void;
  /** Conflit d'écriture : relire la fiche enregistrée. */
  onRecharger?: () => void;
}) {
  const qc = useQueryClient(),
    // Valeurs enregistrées : la fiche ouverte, puis la réponse du dernier enregistrement (empreinte comprise).
    [base, setBase] = useState(fournisseur),
    [nom, setNom] = useState(fournisseur.name),
    [saas, setSaas] = useState(fournisseur.saas),
    [bastion, setBastion] = useState(fournisseur.bastion ?? ''),
    [sso, setSso] = useState(fournisseur.sso ?? ''),
    [mfa, setMfa] = useState(fournisseur.mfa ?? ''),
    [hds, setHds] = useState(fournisseur.hds ?? ''),
    [critique, setCritique] = useState(fournisseur.critical === 'Oui'),
    [rattachement, setRattachement] = useState(fournisseur.rattachement),
    [contact, setContact] = useState(fournisseur.contact),
    [notes, setNotes] = useState(fournisseur.notes),
    [certs, setCerts] = useState<CertificatFournisseur[]>(fournisseur.certs),
    [controles, setControles] = useState<ControleFournisseur[]>(fournisseur.controls),
    [erreur, setErreur] = useState<unknown>(null),
    [envoi, setEnvoi] = useState(false),
    // Style « Verre » : contrôle déplié pour la saisie (un à la fois), onglet demandé après une erreur sur un champ.
    [controleOuvert, setControleOuvert] = useState<number | null>(null),
    [ongletDemande, setOngletDemande] = useState<{ onglet: OngletFiche; n: number } | undefined>(undefined);
  const majCert = (i: number, p: Partial<CertificatFournisseur>) =>
    setCerts((l) => l.map((c, k) => (k === i ? { ...c, ...p } : c)));
  const majCtl = (i: number, p: Partial<ControleFournisseur>) =>
    setControles((l) => l.map((c, k) => (k === i ? { ...c, ...p } : c)));
  const saisie: SaisieFiche = {
    nom,
    saas,
    bastion,
    sso,
    mfa,
    hds,
    critique,
    rattachement,
    contact,
    notes,
    certs,
    controles,
  };
  const appliquer = (f: Fournisseur) => {
    const s = saisieDe(f);
    setBase(f);
    setNom(s.nom);
    setSaas(s.saas);
    setBastion(s.bastion);
    setSso(s.sso);
    setMfa(s.mfa);
    setHds(s.hds);
    setCritique(s.critique);
    setRattachement(s.rattachement);
    setContact(s.contact);
    setNotes(s.notes);
    setCerts(s.certs);
    setControles(s.controles);
  };
  /** Écrit la fiche (If-Match : empreinte de la fiche lue ; 412 si quelqu'un l'a modifiée entre-temps). Vrai si réussi. */
  const ecrire = async (): Promise<boolean> => {
    try {
      setErreur(null);
      const f = await api<Fournisseur>('PATCH', `/api/suppliers/${encodeURIComponent(fournisseur.id)}`, {
        body: corpsFiche(saisie, base),
        ...ifMatchFiche(base),
      });
      appliquer({ ...base, ...f, current: base.current, scopes: base.scopes, criteria: base.criteria });
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
      await qc.invalidateQueries({ queryKey: ['grc'] });
      return true;
    } catch (e) {
      setErreur(e);
      // Erreur portée par un champ de l'onglet « Fiche » (nom déjà pris…) : l'onglet s'ouvre sur le champ (lot 2, F27).
      if (verre && champErreurFiche(e)) setOngletDemande((d) => ({ onglet: 'fiche', n: (d?.n ?? 0) + 1 }));
      return false;
    }
  };
  const enregistrer = async () => {
    setEnvoi(true);
    try {
      if (await ecrire()) onEnregistre();
    } finally {
      setEnvoi(false);
    }
  };
  // Style « Verre » (lot 2, constats F23 et F27) : le nom dit pourquoi il bloque l'enregistrement, et porte l'erreur du
  // serveur qui le vise (nom déjà pris) ; les autres erreurs restent en tête de la fiche.
  const erreurNom =
    verre && modifiable
      ? nom.trim().length < 2
        ? 'Au moins 2 caractères.'
        : champErreurFiche(erreur) === 'nom' && erreur instanceof Error
          ? erreur.message
          : undefined
      : undefined;
  const champNom = (
    <TextInput
      label="Nom"
      disabled={!modifiable}
      value={nom}
      error={erreurNom}
      onChange={(e) => setNom(e.currentTarget.value)}
    />
  );
  const caseSaas = (
    <Checkbox
      label="Service SaaS"
      description={verre ? AIDES.saas : undefined}
      disabled={!modifiable}
      checked={saas}
      onChange={(e) => setSaas(e.currentTarget.checked)}
    />
  );
  const caseCritique = (
    <Checkbox
      label="Fournisseur critique"
      description={
        verre
          ? `${AIDES.critique} Affiché aussi sur le périmètre relié.`
          : 'Affiché aussi sur le périmètre fournisseur relié à cette fiche.'
      }
      disabled={!modifiable}
      checked={critique}
      onChange={(e) => setCritique(e.currentTarget.checked)}
    />
  );
  const champRattachement = (
    <TextInput
      label="Rattachement (annuaire)"
      disabled={!modifiable}
      value={rattachement}
      onChange={(e) => setRattachement(e.currentTarget.value)}
    />
  );
  const champContact = (
    <TextInput
      label="Contact"
      disabled={!modifiable}
      value={contact}
      onChange={(e) => setContact(e.currentTarget.value)}
    />
  );
  const champBastion = (
    <ChampBastion
      valeur={bastion}
      modifier={setBastion}
      disabled={!modifiable}
      pleineLargeur={verre}
      description={verre ? AIDES.bastion : undefined}
    />
  );
  /** Style « Verre » (lot 2, constat F10) : SSO, MFA et hébergeur HDS réglables dans la fiche (PATCH /api/suppliers/:id
      les accepte), avec les mêmes valeurs que les sélecteurs de la liste. */
  const choix = (label: string, description: string, valeur: string, modifier: (v: string) => void, oui: boolean) => (
    <Select
      label={label}
      description={description}
      disabled={!modifiable}
      data={(oui ? OPTIONS_OUI_NON : OPTIONS_SSO_MFA).map((o) => ({
        value: o.value,
        label: o.value || 'Non renseigné',
      }))}
      allowDeselect={false}
      value={valeur}
      onChange={(v) => modifier(v ?? '')}
    />
  );
  const champNotes = (
    <Textarea
      label="Notes"
      autosize
      minRows={2}
      disabled={!modifiable}
      value={notes}
      onChange={(e) => setNotes(e.currentTarget.value)}
    />
  );
  /* Style « Verre » (lot 2, constat F11) : le bandeau ne vise qu'un service SaaS dont la MFA n'est ni confirmée ni sans
     objet, d'après la saisie en cours ; autres styles inchangés. */
  const mfaAlerte = verre ? saas && mfa !== 'Oui' && mfa !== 'N/A' : fournisseur.mfa !== 'Oui';
  const mfaLue = verre ? mfa : fournisseur.mfa;
  const messageMfa = mfaAlerte && (
    <>
      {mfaLue === 'Non' ? 'MFA non activée.' : 'MFA non confirmée.'} Activer la MFA ou documenter une mesure de
      réduction du risque.
    </>
  );
  const identite = (
    <>
      <Group grow align="flex-start">
        {champNom}
        <Stack gap="xs">
          {caseSaas}
          {caseCritique}
        </Stack>
      </Group>
      <Group grow align="flex-start">
        {champRattachement}
        {champContact}
      </Group>
      {champBastion}
      {champNotes}
      {messageMfa && <Alert>{messageMfa}</Alert>}
    </>
  );
  /* Style « Verre » : grille à deux colonnes égales, lignes alignées (Nom ; Rattachement | contact principal ; Bastion |
     HDS ; MFA | SSO ; cases ; Notes), bandeau MFA au ton « attention » de la charte, filet à gauche. Lot 2 (constat F12) :
     le contact se gère dans l'onglet « Contacts » ; la fiche en rappelle le principal, le champ texte du registre est
     gardé tel quel (envoyé inchangé). */
  const identiteVerre = (
    <div className="fsv-identite">
      <h3 className="fsv-etiquette fsv-identite__large">Identité et rattachement</h3>
      <div className="fsv-identite__large">{champNom}</div>
      {champRattachement}
      <RappelContactVerre fournisseurId={fournisseur.id} contactRegistre={contact} />
      <h3 className="fsv-etiquette fsv-identite__large">Accès et sécurité</h3>
      <div className="fsv-identite__large fsv-acces">
        {champBastion}
        {choix('Hébergeur HDS', AIDES.hds, hds, setHds, true)}
        {choix('MFA', AIDES.mfa, mfa, setMfa, false)}
        {choix('SSO', AIDES.sso, sso, setSso, false)}
      </div>
      <div className="fsv-identite__large fsv-identite__cases">
        {caseSaas}
        {caseCritique}
      </div>
      <div className="fsv-identite__large">{champNotes}</div>
      {messageMfa && <Alert className="fsv-identite__large fsv-alerte-mfa">{messageMfa}</Alert>}
    </div>
  );
  /** Titre de section : étiquette de section Verre (une seule échelle dans la fiche), texte-titre ailleurs. */
  const titreSection = (titre: string) =>
    verre ? <h3 className="fsv-etiquette">{titre}</h3> : <Text className="texte-titre">{titre}</Text>;
  /** Boutons secondaires de la fiche (ajouts) : un seul style en Verre (classe fsv-action, sans effet ailleurs). */
  const action = verre ? 'fsv-action' : undefined;
  const certificats = (
    <>
      {titreSection('Certificats')}
      {!certs.length && (
        <Text size="sm">
          {fournisseur.hds === 'Oui' || fournisseur.critical === 'Oui'
            ? 'Certificat attendu (fournisseur critique ou hébergeur HDS).'
            : 'Aucun certificat enregistré.'}
        </Text>
      )}
      {certs.map((c, i) => (
        <Group key={i} align="flex-end" wrap="wrap">
          <Select
            label="Certificat"
            allowDeselect={false}
            disabled={!modifiable}
            data={[...TYPES_CERTIFICAT]}
            value={(TYPES_CERTIFICAT as readonly string[]).includes(c.type) ? c.type : 'Autre'}
            onChange={(v) => majCert(i, { type: v ?? 'Autre' })}
          />
          <TextInput
            label="Valide jusqu’au"
            type="date"
            disabled={!modifiable}
            value={c.validUntil ?? ''}
            onChange={(e) => majCert(i, { validUntil: e.currentTarget.value })}
          />
          <TextInput
            label="Reçu le"
            type="date"
            disabled={!modifiable}
            value={c.received ?? ''}
            onChange={(e) => majCert(i, { received: e.currentTarget.value })}
          />
          <TextInput
            label="Périmètre couvert"
            disabled={!modifiable}
            value={c.scope ?? ''}
            onChange={(e) => majCert(i, { scope: e.currentTarget.value })}
          />
          <TextInput
            label="Emplacement du fichier"
            disabled={!modifiable}
            value={c.location ?? ''}
            onChange={(e) => majCert(i, { location: e.currentTarget.value })}
          />
          {modifiable &&
            (verre ? (
              /* Vrai bouton discret (lot 2, constat F9) : corbeille et texte, rouge au survol. */
              <Button
                variant="subtle"
                className="fsv-retirer"
                leftSection={<IconeCorbeille />}
                onClick={() => setCerts((l) => l.filter((_, k) => k !== i))}
              >
                Retirer le certificat
              </Button>
            ) : (
              <Button variant="subtle" onClick={() => setCerts((l) => l.filter((_, k) => k !== i))}>
                Retirer le certificat
              </Button>
            ))}
        </Group>
      ))}
      {modifiable && (
        <Group>
          <Button variant="default" className={action} onClick={() => setCerts((l) => [...l, { type: 'ISO 27001' }])}>
            Ajouter un certificat
          </Button>
        </Group>
      )}
    </>
  );
  const controlesFiche = (
    <>
      {titreSection('Contrôles à effectuer')}
      {!controles.length && <Text size="sm">Aucun contrôle.</Text>}
      {verre ? (
        controles.length > 0 && (
          /* Lot 2 (constat F7) : une ligne de résumé par contrôle (intitulé, référence, fréquence, état) ; « Modifier »
             déplie ses champs, un contrôle à la fois. */
          <ul className="fsv-fiche-controles">
            {controles.map((c, i) => {
              const ligne = ligneControle(c, jourParis());
              const ouvert = controleOuvert === i;
              const idChamps = `controle-${fournisseur.id}-${i}`;
              return (
                <li key={c.id ?? i} className="fsv-fiche-controle" data-ouvert={ouvert || undefined}>
                  <div className="fsv-fiche-controle__resume">
                    <span className="fsv-fiche-controle__texte">
                      <span className="fsv-fiche-controle__intitule">{c.t || 'Contrôle sans intitulé'}</span>
                      <span className="fsv-texte--discret">
                        {[
                          c.ref,
                          FREQUENCES_CONTROLE[c.freq ?? 12] ?? `${c.freq ?? 12} mois`,
                          c.last ? `dernier le ${dateFr(c.last)}` : 'jamais réalisé',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="fsv-puce" data-tone={ligne.ton ?? 'neutral'}>
                      {ligne.etat}
                    </span>
                    <Button
                      variant="subtle"
                      className="fsv-fiche-deplier"
                      aria-expanded={ouvert}
                      aria-controls={ouvert ? idChamps : undefined}
                      aria-label={`${ouvert ? 'Replier le' : modifiable ? 'Modifier le' : 'Détails du'} contrôle ${c.t}`}
                      rightSection={<IconeChevron />}
                      onClick={() => setControleOuvert(ouvert ? null : i)}
                    >
                      {ouvert ? 'Replier' : modifiable ? 'Modifier' : 'Détails'}
                    </Button>
                  </div>
                  {ouvert && (
                    <div id={idChamps} className="fsv-fiche-controle__champs">
                      <TextInput
                        label="Contrôle"
                        disabled={!modifiable}
                        value={c.t}
                        onChange={(e) => majCtl(i, { t: e.currentTarget.value })}
                      />
                      <TextInput
                        label="Référence"
                        disabled={!modifiable}
                        value={c.ref ?? ''}
                        onChange={(e) => majCtl(i, { ref: e.currentTarget.value })}
                      />
                      <Select
                        label="Fréquence"
                        allowDeselect={false}
                        disabled={!modifiable}
                        data={Object.entries(FREQUENCES_CONTROLE).map(([m, l]) => ({ value: m, label: l }))}
                        value={String(c.freq ?? 12)}
                        onChange={(v) => majCtl(i, { freq: Number(v ?? 12) })}
                      />
                      <TextInput
                        label="Dernier contrôle"
                        type="date"
                        disabled={!modifiable}
                        value={c.last ?? ''}
                        onChange={(e) => majCtl(i, { last: e.currentTarget.value })}
                      />
                      <Select
                        label="Résultat"
                        allowDeselect={false}
                        disabled={!modifiable}
                        data={[
                          { value: '', label: '–' },
                          { value: 'Conforme', label: 'Conforme' },
                          { value: 'Non conforme', label: 'Non conforme' },
                        ]}
                        value={c.result ?? ''}
                        onChange={(v) => majCtl(i, { result: v ?? '' })}
                      />
                      <TextInput
                        label="Commentaire"
                        disabled={!modifiable}
                        value={c.comment ?? ''}
                        onChange={(e) => majCtl(i, { comment: e.currentTarget.value })}
                      />
                      {modifiable && (
                        <Button
                          variant="subtle"
                          className="fsv-retirer"
                          leftSection={<IconeCorbeille />}
                          onClick={() => {
                            setControleOuvert(null);
                            setControles((l) => l.filter((_, k) => k !== i));
                          }}
                        >
                          Retirer le contrôle
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )
      ) : (
        <>
          {controles.map((c, i) => (
            <Group key={c.id ?? i} align="flex-end" wrap="wrap">
              <TextInput
                label="Contrôle"
                disabled={!modifiable}
                value={c.t}
                onChange={(e) => majCtl(i, { t: e.currentTarget.value })}
              />
              <TextInput
                label="Référence"
                disabled={!modifiable}
                value={c.ref ?? ''}
                onChange={(e) => majCtl(i, { ref: e.currentTarget.value })}
              />
              <Select
                label="Fréquence"
                allowDeselect={false}
                disabled={!modifiable}
                data={Object.entries(FREQUENCES_CONTROLE).map(([m, l]) => ({ value: m, label: l }))}
                value={String(c.freq ?? 12)}
                onChange={(v) => majCtl(i, { freq: Number(v ?? 12) })}
              />
              <TextInput
                label="Dernier contrôle"
                type="date"
                disabled={!modifiable}
                value={c.last ?? ''}
                onChange={(e) => majCtl(i, { last: e.currentTarget.value })}
              />
              <Select
                label="Résultat"
                allowDeselect={false}
                disabled={!modifiable}
                data={[
                  { value: '', label: '–' },
                  { value: 'Conforme', label: 'Conforme' },
                  { value: 'Non conforme', label: 'Non conforme' },
                ]}
                value={c.result ?? ''}
                onChange={(v) => majCtl(i, { result: v ?? '' })}
              />
              <TextInput
                label="Commentaire"
                disabled={!modifiable}
                value={c.comment ?? ''}
                onChange={(e) => majCtl(i, { comment: e.currentTarget.value })}
              />
              {modifiable && (
                <Button variant="subtle" onClick={() => setControles((l) => l.filter((_, k) => k !== i))}>
                  Retirer le contrôle
                </Button>
              )}
            </Group>
          ))}
        </>
      )}
      {modifiable && (
        <Group>
          <Button
            variant="default"
            className={action}
            onClick={() => {
              if (verre) setControleOuvert(controles.length);
              setControles((l) => [...l, { t: 'Nouveau contrôle', freq: 12 }]);
            }}
          >
            Ajouter un contrôle
          </Button>
          <Button
            variant="default"
            className={action}
            onClick={() => {
              if (!verre) return setControles((l) => [...l, ...controlesTypes(fournisseur.hds === 'Oui')]);
              // Style « Verre » (lot 2, constat F8) : seuls les contrôles types absents sont ajoutés, et la fiche le dit.
              const manquants = controlesTypesManquants(controles, controlesTypes(hds === 'Oui'));
              if (manquants.length) setControles((l) => [...l, ...manquants]);
              notifications.show({
                color: manquants.length ? 'teal' : 'gray',
                message: manquants.length
                  ? `${manquants.length} contrôle${manquants.length > 1 ? 's' : ''} type${manquants.length > 1 ? 's' : ''} ajouté${manquants.length > 1 ? 's' : ''} (à enregistrer avec la fiche).`
                  : 'Les contrôles types sont déjà tous dans la fiche : rien à ajouter.',
              });
            }}
          >
            Ajouter les contrôles types
          </Button>
        </Group>
      )}
    </>
  );
  const enregistrerFiche = modifiable && (
    <Button className="fiche-enregistrer" loading={envoi} disabled={nom.trim().length < 2} onClick={enregistrer}>
      Enregistrer la fiche
    </Button>
  );
  if (verre) {
    // Conflit d'écriture (412) : message clair et relecture de la fiche enregistrée, au lieu du texte brut du serveur.
    const conflit = erreur instanceof ApiError && erreur.status === 412;
    return (
      <FicheFournisseurVerre
        fournisseur={fournisseur}
        modifiable={modifiable}
        ongletInitial={ongletInitial}
        erreur={
          conflit ? (
            <Alert color="orange" role="alert" title="Fiche modifiée entre-temps" data-alerte-erreur="">
              <Stack gap="xs" align="flex-start">
                <span>
                  La fiche a été modifiée par quelqu’un d’autre depuis son ouverture ; vos modifications n’ont pas été
                  enregistrées. Rechargez la fiche, puis refaites-les.
                </span>
                {onRecharger && (
                  <Button variant="default" className="fsv-action" onClick={onRecharger}>
                    Recharger la fiche
                  </Button>
                )}
              </Stack>
            </Alert>
          ) : champErreurFiche(erreur) ? null : (
            <ErrorAlert error={erreur} />
          )
        }
        identite={identiteVerre}
        certificats={certificats}
        controles={controlesFiche}
        nombreCertificats={certs.length}
        nombreControles={controles.length}
        criteres={<CriteresDuFournisseur fournisseur={fournisseur} verre />}
        historique={<HistoriqueEvaluations fournisseur={fournisseur} verre />}
        ficheModifiee={modifiable && ficheModifiee(base, saisie)}
        ficheValide={nom.trim().length >= 2}
        enregistrerFiche={ecrire}
        onEvaluer={onEvaluer}
        onOuvrirClausier={onOuvrirClausier}
        ongletDemande={ongletDemande}
        onDone={onDone}
        onEnregistre={onEnregistre}
        onModifiee={onModifiee}
        onQuitter={onQuitter}
      />
    );
  }
  return (
    <Tabs defaultValue={ongletInitial === 'responsabilites' ? 'responsabilites' : 'fiche'}>
      <Tabs.List>
        <Tabs.Tab value="fiche">Fiche</Tabs.Tab>
        <Tabs.Tab value="responsabilites">Machines et responsabilités</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="fiche" pt="md">
        <Stack>
          <ErrorAlert error={erreur} />
          {identite}
          <CriteresDuFournisseur fournisseur={fournisseur} />
          {certificats}
          {controlesFiche}
          {/* Pied déclaré : la fiche est rangée dans un onglet, hors de la structure reconnue d'office. */}
          <Group justify="flex-end" className="fenetre-actions">
            <Button variant="default" onClick={onDone}>
              Fermer
            </Button>
            {enregistrerFiche}
          </Group>
        </Stack>
      </Tabs.Panel>
      {/* Onglet de la maquette validée par le RSSI (23/11/2026) : groupes de machines maintenus par le fournisseur (lot
          GRP-MACHINES, migration 105), puis matrice RACI (ADR 0113). */}
      <Tabs.Panel value="responsabilites" pt="md">
        <Stack>
          <GroupesDuFournisseurSection fournisseurId={fournisseur.id} />
          <MatriceRaciFournisseur fournisseurId={fournisseur.id} nomFournisseur={fournisseur.name} />
        </Stack>
      </Tabs.Panel>
    </Tabs>
  );
}

/** Critères rattachés au fournisseur (ADR 0098), avec la dernière réponse donnée et sa date. Rattacher ou détacher
    s'enregistre aussitôt (même droit que la définition des critères) ; un critère retiré reste affiché, il n'est plus proposé. */
function CriteresDuFournisseur({ fournisseur, verre = false }: { fournisseur: Fournisseur; verre?: boolean }) {
  const can = useCan(),
    qc = useQueryClient(),
    modifier = can('fournisseurs', 'modifier'),
    [choisi, setChoisi] = useState<string | null>(null),
    // Style « Verre » (lot 2, constat F15) : critère à détacher, en attente de confirmation.
    [aDetacher, setADetacher] = useState<{ id: string; label: string } | null>(null),
    [erreur, setErreur] = useState<unknown>(null);
  // La fiche reçoit une ligne figée : la liste du registre donne l'état à jour après un rattachement.
  const liste = useQuery({ queryKey: ['suppliers'], queryFn: () => get<Fournisseur[]>('/api/suppliers') });
  const criteres = useQuery({
    queryKey: ['suppliers', 'criteria'],
    queryFn: () => get<Critere[]>('/api/suppliers/criteria'),
    enabled: modifier,
  });
  const rattaches = liste.data?.find((f) => f.id === fournisseur.id)?.criteria ?? fournisseur.criteria;
  const proposes = (criteres.data ?? []).filter((k) => !rattaches.some((r) => r.id === k.id));
  const changer = async (critereId: string, rattacher: boolean) => {
    try {
      setErreur(null);
      await api(
        rattacher ? 'PUT' : 'DELETE',
        `/api/suppliers/${encodeURIComponent(fournisseur.id)}/criteria/${encodeURIComponent(critereId)}`,
      );
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
      setChoisi(null);
      // Style « Verre » : l'enregistrement immédiat est annoncé (critique de la fiche, lot 1).
      if (verre) notifications.show({ color: 'teal', message: rattacher ? 'Critère rattaché.' : 'Critère détaché.' });
    } catch (e) {
      setErreur(e);
    }
  };
  return (
    <Stack gap="xs">
      {verre ? (
        <>
          <h3 className="fsv-etiquette">Critères d’évaluation rattachés</h3>
          {modifier && (
            <p className="fsv-texte fsv-texte--discret">Rattacher ou détacher un critère s’enregistre immédiatement.</p>
          )}
        </>
      ) : (
        <Text className="texte-titre">Critères d’évaluation rattachés</Text>
      )}
      <ErrorAlert error={erreur ?? liste.error} />
      {!rattaches.length ? (
        <Text size="sm">
          Aucun critère rattaché. Les critères rattachés sont proposés d’office dans « Évaluer » et suivis ici.
        </Text>
      ) : (
        <DataTable label={`Critères rattachés à ${fournisseur.name}`}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Critère</Table.Th>
                <Table.Th>Dernière réponse</Table.Th>
                <Table.Th>Date</Table.Th>
                {modifier && <Table.Th>Actions</Table.Th>}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rattaches.map((k) => (
                <Table.Tr key={k.id}>
                  <Table.Td>
                    {k.label} {k.archived && <StatusChip etat="neutre">Retiré</StatusChip>}
                  </Table.Td>
                  <Table.Td>
                    <PuceFournisseur ton={tonReponse(k)}>{libelleReponse(k)}</PuceFournisseur>
                  </Table.Td>
                  <Table.Td>{k.answer ? jourFr(k.answer.evaluatedAt) : '–'}</Table.Td>
                  {modifier && (
                    <Table.Td>
                      <Button
                        size="xs"
                        variant="default"
                        aria-label={`Détacher le critère ${k.label}`}
                        onClick={() => (verre ? setADetacher(k) : changer(k.id, false))}
                      >
                        Détacher
                      </Button>
                    </Table.Td>
                  )}
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </DataTable>
      )}
      {modifier && proposes.length > 0 && (
        <Group align="flex-end">
          <Select
            label="Rattacher un critère"
            placeholder="Choisir un critère"
            data={proposes.map((k) => ({ value: k.id, label: k.label }))}
            value={choisi}
            onChange={setChoisi}
            allowDeselect={false}
            searchable
          />
          <Button variant="default" disabled={!choisi} onClick={() => choisi && changer(choisi, true)}>
            Rattacher
          </Button>
        </Group>
      )}
      {verre && (
        <ConfirmDialog
          opened={aDetacher !== null}
          title="Détacher le critère ?"
          message={
            aDetacher
              ? `Détacher le critère « ${aDetacher.label} » de ${fournisseur.name} ? Ses évaluations passées sont conservées ; il ne sera plus proposé d’office.`
              : ''
          }
          confirmLabel="Détacher"
          onConfirm={() => aDetacher && changer(aDetacher.id, false)}
          onClose={() => setADetacher(null)}
        />
      )}
    </Stack>
  );
}

function EvaluationForm({ fournisseur, onDone }: { fournisseur: Fournisseur; onDone: () => void }) {
  const can = useCan(),
    qc = useQueryClient(),
    [date, setDate] = useState(jourParis()),
    [prochaine, setProchaine] = useState(''),
    [conclusion, setConclusion] = useState(''),
    // Les critères rattachés au fournisseur (ADR 0098) sont proposés d'office ; un critère retiré ne l'est plus.
    [choix, setChoix] = useState<Record<string, { meets: string; result: string }>>(() =>
      Object.fromEntries(
        fournisseur.criteria.filter((k) => !k.archived).map((k) => [k.id, { meets: 'nonevalue', result: '' }]),
      ),
    ),
    [erreur, setErreur] = useState<unknown>(null);
  const criteres = useQuery({
    queryKey: ['suppliers', 'criteria'],
    queryFn: () => get<Critere[]>('/api/suppliers/criteria'),
  });
  const rattaches = new Set(fournisseur.criteria.map((k) => k.id));
  const actifs = criteres.data ?? [];
  // Seuls les critères actifs s'enregistrent : un critère retiré entre-temps n'est plus envoyé.
  const retenus = Object.keys(choix).filter((id) => actifs.some((k) => k.id === id));
  const groupes = [
    { titre: 'Critères rattachés à ce fournisseur', liste: actifs.filter((k) => rattaches.has(k.id)) },
    { titre: 'Autres critères', liste: actifs.filter((k) => !rattaches.has(k.id)) },
  ].filter((g) => g.liste.length);
  const avecRattaches = actifs.some((k) => rattaches.has(k.id));
  const enregistrer = async () => {
    try {
      setErreur(null);
      await api('POST', `/api/suppliers/${encodeURIComponent(fournisseur.id)}/evaluations`, {
        body: {
          evaluatedAt: date,
          conclusion,
          nextReviewAt: prochaine || null,
          items: retenus.map((id) => ({
            criterionId: id,
            meets: depuisOption(choix[id]!.meets),
            result: choix[id]!.result,
          })),
          confirm: 'ENREGISTRER',
        },
      });
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
      await qc.invalidateQueries({ queryKey: ['grc'] });
      onDone();
    } catch (e) {
      setErreur(e);
    }
  };
  return (
    <Stack>
      <Alert>
        Une évaluation enregistrée ne se modifie plus : pour la corriger, enregistrez-en une nouvelle (la plus récente
        devient l’évaluation courante). « Répond » est un oui, un non ou un non évalué : il n’y a ni note ni seuil.
      </Alert>
      <ErrorAlert error={erreur ?? criteres.error} />
      {criteres.data && !criteres.data.length && (
        <Text>
          Aucun critère n’est défini.{' '}
          {can('fournisseurs', 'administrer') ? (
            <Anchor component={Link} to="/pilotage/criteres-fournisseurs">
              Définir les critères d’évaluation
            </Anchor>
          ) : (
            'Une personne habilitée doit d’abord les définir (rubrique « Critères d’évaluation »).'
          )}
        </Text>
      )}
      <Group grow align="flex-start">
        <TextInput
          label="Date de l’évaluation"
          type="date"
          value={date}
          onChange={(e) => setDate(e.currentTarget.value)}
        />
        <TextInput
          label="Prochaine réévaluation (facultatif)"
          type="date"
          value={prochaine}
          onChange={(e) => setProchaine(e.currentTarget.value)}
        />
      </Group>
      {groupes.map((g) => (
        <Stack key={g.titre} gap="xs">
          {avecRattaches && <Text className="texte-titre">{g.titre}</Text>}
          {g.liste.map((k) => {
            const c = choix[k.id];
            return (
              <Stack key={k.id} gap="xs">
                <Checkbox
                  label={k.label}
                  description={k.description || undefined}
                  checked={!!c}
                  onChange={(e) => {
                    // La valeur est lue avant la mise à jour d'état : l'événement n'est plus valable ensuite (BUG-054).
                    const coche = e.currentTarget.checked;
                    setChoix((v) => {
                      const next = { ...v };
                      if (coche) next[k.id] = { meets: 'nonevalue', result: '' };
                      else delete next[k.id];
                      return next;
                    });
                  }}
                />
                {c && (
                  <Group grow align="flex-start">
                    <Select
                      label={`Répond au critère « ${k.label} » ?`}
                      allowDeselect={false}
                      data={Object.entries(REPONSE).map(([value, label]) => ({ value, label }))}
                      value={c.meets}
                      onChange={(v) => setChoix((x) => ({ ...x, [k.id]: { ...c, meets: v ?? 'nonevalue' } }))}
                    />
                    <TextInput
                      label={`Résultat pour « ${k.label} »`}
                      value={c.result}
                      onChange={(e) => {
                        const valeur = e.currentTarget.value;
                        setChoix((x) => ({ ...x, [k.id]: { ...c, result: valeur } }));
                      }}
                    />
                  </Group>
                )}
              </Stack>
            );
          })}
        </Stack>
      ))}
      <Textarea label="Conclusion" value={conclusion} onChange={(e) => setConclusion(e.currentTarget.value)} />
      <Group justify="flex-end">
        <Button variant="default" onClick={onDone}>
          Annuler
        </Button>
        <Button disabled={!retenus.length || !date} onClick={enregistrer}>
          Enregistrer l’évaluation
        </Button>
      </Group>
    </Stack>
  );
}

/** Historique des évaluations ; style « Verre » (lot 2, constat F18) : dates au format français. */
function HistoriqueEvaluations({ fournisseur, verre = false }: { fournisseur: Fournisseur; verre?: boolean }) {
  const jour = (d: string) => (verre ? dateFr(d) : d);
  const modifier = useCan()('fournisseurs', 'modifier'),
    [suite, setSuite] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ['suppliers', fournisseur.id, 'evaluations'],
    queryFn: () => get<Historique[]>(`/api/suppliers/${encodeURIComponent(fournisseur.id)}/evaluations`),
  });
  return (
    <Stack>
      <ErrorAlert error={q.error} />
      {q.data && !q.data.length && <Text>Aucune évaluation enregistrée.</Text>}
      {(q.data ?? []).map((e, i) => (
        <Stack key={e.id} gap="xs">
          <Group>
            <Text className="texte-titre">
              Évaluation du {jour(e.evaluatedAt)} · {e.evaluator}
            </Text>
            {i === 0 && <StatusChip etat="succes">Courante</StatusChip>}
            {e.nextReviewAt && <Text size="sm">Réévaluation prévue le {jour(e.nextReviewAt)}</Text>}
          </Group>
          {e.conclusion && <Text>{e.conclusion}</Text>}
          {modifier &&
            (suite === e.id ? (
              <SuiteEvaluation fournisseur={fournisseur} evaluation={e} onClose={() => setSuite(null)} />
            ) : (
              <div>
                <Button
                  size="xs"
                  variant="default"
                  aria-label={`Donner suite à l’évaluation du ${jour(e.evaluatedAt)}`}
                  onClick={() => setSuite(e.id)}
                >
                  Donner suite
                </Button>
              </div>
            ))}
          <DataTable label={`Critères de l’évaluation du ${jour(e.evaluatedAt)}`}>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Critère (version au moment de l’évaluation)</Table.Th>
                  <Table.Th>Répond</Table.Th>
                  <Table.Th>Résultat</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {e.items.map((it) => (
                  <Table.Tr key={it.criterionId}>
                    <Table.Td>
                      {it.criterionLabel} (v{it.criterionVersion})
                    </Table.Td>
                    <Table.Td>{REPONSE[versOption(it.meets)]}</Table.Td>
                    <Table.Td>{it.result || '—'}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </DataTable>
        </Stack>
      ))}
    </Stack>
  );
}

function RattachementPerimetres({ fournisseurId }: { fournisseurId: string }) {
  const can = useCan(),
    qc = useQueryClient(),
    modifier = can('fournisseurs', 'modifier'),
    [erreur, setErreur] = useState<unknown>(null);
  const scopes = useQuery({ queryKey: ['grc', 'smsis'], queryFn: () => get<Perimetre[]>('/api/grc/smsis') });
  const liste = useQuery({ queryKey: ['suppliers'], queryFn: () => get<Fournisseur[]>('/api/suppliers') });
  const rattaches = new Set(liste.data?.find((f) => f.id === fournisseurId)?.scopes ?? []);
  const changer = async (smsi: string, rattacher: boolean) => {
    try {
      setErreur(null);
      await api(rattacher ? 'PUT' : 'DELETE', `/api/grc/${smsi}/suppliers/${encodeURIComponent(fournisseurId)}`);
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
      await qc.invalidateQueries({ queryKey: ['grc'] });
    } catch (e) {
      setErreur(e);
    }
  };
  return (
    <Stack>
      <Text size="sm">
        Le rattachement ne contient aucune donnée d’évaluation : le retirer ne supprime ni le fournisseur ni ses
        évaluations.
      </Text>
      <ErrorAlert error={erreur ?? scopes.error ?? liste.error} />
      {(scopes.data ?? []).map((p) => (
        <Group key={p.id} justify="space-between">
          <Text>{p.name}</Text>
          {rattaches.has(p.id) ? (
            <Group gap="xs">
              <StatusChip etat="succes">Rattaché</StatusChip>
              {modifier && (
                <Button
                  size="xs"
                  variant="default"
                  aria-label={`Retirer le rattachement au périmètre ${p.name}`}
                  onClick={() => changer(p.id, false)}
                >
                  Retirer
                </Button>
              )}
            </Group>
          ) : (
            modifier && (
              <Button size="xs" aria-label={`Rattacher au périmètre ${p.name}`} onClick={() => changer(p.id, true)}>
                Rattacher
              </Button>
            )
          )}
        </Group>
      ))}
    </Stack>
  );
}

/** Unités accordées à l'intervalle saisi (« 1 jour », « 10 jours ») : plus de « (s) » (critique Verre, constat F36). */
const unites = (n: number) =>
  (['day', 'week', 'month', 'year'] as const).map((u) => ({ value: u, label: libelleUnite(u, n) }));

/* Suite donnée à une évaluation (ADR 0032) : une action ou une série de tâches de réévaluation, créée dans le
   périmètre choisi et liée au fournisseur. Aucune fréquence n'est proposée par défaut : elle vient de l'organisation. */
function SuiteEvaluation({
  fournisseur,
  evaluation,
  onClose,
}: {
  fournisseur: Fournisseur;
  evaluation: Historique;
  onClose: () => void;
}) {
  const scopes = useQuery({ queryKey: ['grc', 'smsis'], queryFn: () => get<Perimetre[]>('/api/grc/smsis') });
  const [kind, setKind] = useState<string | null>('action'),
    [smsi, setSmsi] = useState<string | null>(() => {
      try {
        return sessionStorage.getItem('pilotage-scope');
      } catch {
        return null;
      }
    }),
    [name, setName] = useState(''),
    [note, setNote] = useState(''),
    [dueAt, setDueAt] = useState(''),
    [start, setStart] = useState(''),
    [interval, setIntervalle] = useState<number | string>(''),
    [unit, setUnit] = useState<string | null>(null),
    [erreur, setErreur] = useState<unknown>(null),
    [cree, setCree] = useState<{ kind: string; name: string; smsiId: string } | null>(null);
  const serie = kind === 'task_series';
  const valide = !!smsi && name.trim().length >= 3 && (!serie || (!!start && Number(interval) >= 1 && !!unit));
  const creer = async () => {
    try {
      setErreur(null);
      const r = await post<{ kind: string; name: string; smsiId: string }>(
        `/api/suppliers/${encodeURIComponent(fournisseur.id)}/evaluations/${encodeURIComponent(evaluation.id)}/follow-up`,
        serie
          ? { smsi, kind, name: name.trim(), note, start, interval: Number(interval), unit }
          : { smsi, kind, name: name.trim(), note, dueAt: dueAt || null },
      );
      setCree(r);
    } catch (e) {
      setErreur(e);
    }
  };
  if (cree)
    return (
      <Alert color="green" title="Suite créée" role="status">
        <Stack gap="xs">
          <Text>
            « {cree.name} » a été créée et liée au fournisseur {fournisseur.name}.
          </Text>
          <Group>
            <Anchor component={Link} to={cree.kind === 'action' ? '/pilotage/actions' : '/pilotage/recurrences'}>
              Ouvrir {cree.kind === 'action' ? 'le plan d’actions' : 'les tâches récurrentes'}
            </Anchor>
            <Button size="xs" variant="default" onClick={onClose}>
              Fermer
            </Button>
          </Group>
        </Stack>
      </Alert>
    );
  return (
    <Stack gap="xs">
      <ErrorAlert error={erreur ?? scopes.error} />
      <Group align="flex-end">
        <Select
          label="Type de suite"
          data={[
            { value: 'action', label: 'Action corrective ou d’amélioration' },
            { value: 'task_series', label: 'Série de réévaluation' },
          ]}
          value={kind}
          onChange={setKind}
          allowDeselect={false}
        />
        <Select
          label="Périmètre où la créer"
          placeholder="Choisir un périmètre"
          data={(scopes.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
          value={smsi}
          onChange={setSmsi}
          allowDeselect={false}
        />
      </Group>
      <TextInput label="Intitulé" value={name} onChange={(e) => setName(e.currentTarget.value)} required />
      <Textarea label="Précisions" value={note} onChange={(e) => setNote(e.currentTarget.value)} />
      {serie ? (
        <Group align="flex-end">
          <TextInput
            label="Première échéance"
            type="date"
            value={start}
            onChange={(e) => setStart(e.currentTarget.value)}
            required
          />
          <NumberInput label="Tous les" min={1} max={365} value={interval} onChange={setIntervalle} required />
          <Select
            allowDeselect={false}
            label="Unité"
            data={unites(Number(interval) || 1)}
            value={unit}
            onChange={setUnit}
            required
          />
        </Group>
      ) : (
        <TextInput
          label="Échéance (facultative)"
          type="date"
          value={dueAt}
          min={evaluation.evaluatedAt}
          onChange={(e) => setDueAt(e.currentTarget.value)}
        />
      )}
      <Group justify="flex-end">
        <Button variant="default" onClick={onClose}>
          Annuler
        </Button>
        <Button disabled={!valide} onClick={creer}>
          {serie ? 'Planifier la réévaluation' : 'Créer l’action'}
        </Button>
      </Group>
    </Stack>
  );
}
