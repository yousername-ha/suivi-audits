/* « Conformité prouvée » (ADR 0128) : ce qui est déclaré, ce qu'une mesure couvre, ce que des preuves à jour démontrent, exigence
   par exigence et périmètre par périmètre ; à droite, ce qui manque pour prouver l'exigence choisie. Écran inspiré des
   maquettes montrées au RSSI le 31/12/2026. Les états sont calculés par le serveur ; la page ne modifie rien d'elle-même. */
import { ActionIcon, Button, Loader, Modal, Select, TextInput, UnstyledButton } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  codeEtNom,
  ETATS_PREUVE,
  jourFr,
  LIBELLES_ETAT_PREUVE,
  accord,
  pourcentage,
  type ConformiteProuvee,
  type DetailExigenceProuvee,
  type EtatPreuve,
  type ExigenceProuvee,
} from '@suivi/shared';
import { APropos, Compteur, Page, PageHeader } from '@suivi/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { useFiltreUrl } from '../components/filtre-url';
import { Evaluation } from '../pilotage/Couverture';
import { useCan } from '../session';
import {
  chemin,
  declaration,
  FICHES,
  lignesVisibles,
  parts,
  premiereCase,
  type Etape,
  type NatureFiche,
} from './chemin';
import { CreerAction, CreerTache, RelierMesure } from './Fenetres';

const CLE = ['grc', 'conformite-prouvee'] as const;
/** Parties pleines de chaque pastille, sur un disque de rayon 10 : la forme dit l'état sans la couleur. */
const PLEIN: Partial<Record<EtatPreuve, string>> = {
  couverte: 'M2 12a10 10 0 0 0 20 0z',
  perimee: 'M12 12V2a10 10 0 1 1-10 10z',
  prouvee: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0z',
  exclue: 'M6 11h12v2H6z',
};
export function Pastille({ etat }: { etat: EtatPreuve }) {
  return (
    <svg className="preuve-pastille" data-etat={etat} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      {PLEIN[etat] && <path d={PLEIN[etat]} />}
    </svg>
  );
}

function useLienFiche() {
  const can = useCan();
  const { pathname, search } = useLocation();
  /** Adresse de la fiche avec le retour vers cette case ; nulle si la personne ne peut pas ouvrir la rubrique. */
  return (smsi: string, nature: NatureFiche, id: string) =>
    can(FICHES[nature].module, 'lire')
      ? `/pilotage/${FICHES[nature].rubrique}?${new URLSearchParams({ perimetre: smsi, ouvrir: id, retour: pathname + search }).toString()}`
      : null;
}

function Bandeau({ data }: { data: ConformiteProuvee }) {
  const p = parts(data.exigences.flatMap((e) => e.etats));
  const ecart = p.declare - p.prouve;
  return (
    <section className="preuve-panneau preuve-bandeau" aria-label="Synthèse">
      <dl>
        {(
          [
            ['declare', 'Déclaré', p.declare, p.declarees],
            ['couvert', 'Couvert par une mesure', p.couvert, p.couvertes],
            ['prouve', 'Prouvé aujourd’hui', p.prouve, p.prouvees],
          ] as const
        ).map(([id, label, part, n]) => (
          <div key={id} data-niveau={id}>
            <dt>{label}</dt>
            <dd>
              <svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">
                <rect width="100" height="4" />
                <rect width={part} height="4" />
              </svg>
              <strong>{pourcentage(part)}</strong>
              <small>
                {n} sur {p.applicables}
              </small>
            </dd>
          </div>
        ))}
      </dl>
      <p>
        {ecart > 0 ? (
          <>
            <strong>
              {ecart} point{ecart > 1 ? 's' : ''} d’écart
            </strong>{' '}
            entre ce que nous déclarons et ce que nous savons prouver aujourd’hui. C’est là qu’un auditeur ira chercher.
          </>
        ) : p.declarees ? (
          'Tout ce que nous déclarons est prouvé aujourd’hui.'
        ) : (
          'Rien n’est encore déclaré : commencez par évaluer les exigences.'
        )}
      </p>
    </section>
  );
}

interface Case {
  exigence: string;
  site: string;
}
function Tableau({
  data,
  lignes,
  debut,
  taille,
  choisie,
  ouverts,
  onDomaine,
  onChoisir,
}: {
  data: ConformiteProuvee;
  lignes: ExigenceProuvee[];
  debut: number;
  taille: number;
  choisie: Case | null;
  ouverts: (domaine: string) => boolean;
  onDomaine: (domaine: string) => void;
  onChoisir: (c: Case) => void;
}) {
  const sites = data.perimetres.slice(debut, debut + taille);
  return (
    <table className="preuve-tableau" data-large={sites.length <= 5 || undefined}>
      <thead>
        <tr>
          <th scope="col">Exigence</th>
          {sites.map((s) => (
            <th key={s.id} scope="col" title={s.nom}>
              <span>{s.nom}</span>
            </th>
          ))}
        </tr>
      </thead>
      {data.domaines.map((dom) => {
        const l = lignes.filter((e) => e.domaine === dom.id);
        if (!l.length) return null;
        const ouvert = ouverts(dom.id);
        // Le compte porte sur tout le domaine, même quand la liste est filtrée.
        const tous = data.exigences.filter((e) => e.domaine === dom.id);
        return (
          <tbody key={dom.id}>
            <tr className="preuve-domaine">
              <th scope="colgroup">
                <UnstyledButton aria-expanded={ouvert} onClick={() => onDomaine(dom.id)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                  <span>{dom.nom}</span>
                </UnstyledButton>
              </th>
              {sites.map((s, i) => {
                const p = parts(tous.map((e) => e.etats[debut + i] ?? null));
                return (
                  <td
                    key={s.id}
                    title={`${s.nom} : ${p.prouvees} ${accord(p.prouvees, 'prouvée')} sur ${p.applicables}`}
                  >
                    {p.applicables ? `${p.prouvees}/${p.applicables}` : '–'}
                  </td>
                );
              })}
            </tr>
            {ouvert &&
              l.map((e) => (
                <tr key={e.id}>
                  <th scope="row">
                    <span className="preuve-ligne">
                      <small>{e.code}</small>
                      <span>{e.nom}</span>
                    </span>
                  </th>
                  {sites.map((s, i) => {
                    const etat = e.etats[debut + i] ?? null;
                    const actif = choisie?.exigence === e.id && choisie.site === s.id;
                    return (
                      <td key={s.id}>
                        {etat && (
                          <UnstyledButton
                            className="preuve-case"
                            aria-label={`${e.code} ${e.nom}, ${s.nom} : ${LIBELLES_ETAT_PREUVE[etat]}`}
                            title={LIBELLES_ETAT_PREUVE[etat]}
                            aria-pressed={actif}
                            onClick={() => onChoisir({ exigence: e.id, site: s.id })}
                          >
                            <Pastille etat={etat} />
                          </UnstyledButton>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
          </tbody>
        );
      })}
    </table>
  );
}

function Fait({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

type Fenetre = 'evaluer' | 'agir' | 'relier' | 'planifier';
function Detail({ c, site, frameworkId }: { c: Case; site: string; frameworkId: string }) {
  const can = useCan();
  const qc = useQueryClient();
  const lien = useLienFiche();
  const [fenetre, setFenetre] = useState<Fenetre | null>(null);
  const q = useQuery({
    queryKey: [...CLE, 'detail', c.site, frameworkId, c.exigence],
    queryFn: () =>
      get<DetailExigenceProuvee>(`/api/conformite-prouvee/${c.site}/${frameworkId}/${encodeURIComponent(c.exigence)}`),
  });
  const d = q.data;
  if (!d) return q.error ? <ErrorAlert error={q.error} /> : <Loader aria-label="Chargement de l’exigence" />;
  const { code, nom } = codeEtNom(d.id, d.title);
  const suite = chemin(d);
  const nomFiche = (nature: NatureFiche, id: string, texte: string) => {
    const to = lien(c.site, nature, id);
    return to ? <Link to={to}>{texte}</Link> : texte;
  };
  const bouton = (e: Etape) => {
    if (e.faire === 'ouvrir') {
      const to = lien(c.site, e.nature, e.id);
      return (
        to && (
          <Button component={Link} to={to} variant="filled" fullWidth>
            {e.bouton}
          </Button>
        )
      );
    }
    const permis = { evaluer: d.peut.evaluer, agir: d.peut.agir, relier: d.peut.relier, planifier: d.peut.planifier };
    return (
      permis[e.faire] && (
        <Button variant="filled" fullWidth onClick={() => setFenetre(e.faire)}>
          {e.bouton}
        </Button>
      )
    );
  };
  const principal = suite.etape && bouton(suite.etape);
  const enPlace = d.mesures.filter((m) => m.enPlace).length;
  const fermer = () => setFenetre(null);
  const fait = () => void qc.invalidateQueries({ queryKey: ['grc'] });
  const props = { smsi: c.site, site, frameworkId, d, onClose: fermer, onFait: fait };
  return (
    <>
      <div>
        <h2>
          {code} {nom}
        </h2>
        <p className="preuve-etat" data-etat={d.etat}>
          {site} · <strong>{LIBELLES_ETAT_PREUVE[d.etat]}</strong>
        </p>
      </div>
      <dl className="preuve-faits">
        <Fait label="Déclaration">{declaration(d)}</Fait>
        <Fait label={d.mesures.length > 1 ? 'Mesures reliées' : 'Mesure reliée'}>
          {!d.mesures.length
            ? 'Aucune'
            : d.mesures.length > 3
              ? `${d.mesures.length} reliées, dont ${enPlace} en place`
              : d.mesures.map((m) => (
                  <span key={m.id}>
                    {nomFiche(m.nature, m.id, m.nom)}
                    {!m.enPlace && ' (pas encore en place)'}
                  </span>
                ))}
        </Fait>
        {d.documentCite && <Fait label="Document cité">{d.documentCite}</Fait>}
        {d.testNonConforme && <Fait label="Test non conforme">{jourFr(d.testNonConforme)}</Fait>}
        <Fait label="Dernière preuve">
          {d.preuve ? (
            <>
              <span>
                {d.preuve.id && d.preuve.nature !== 'test'
                  ? nomFiche(d.preuve.nature, d.preuve.id, d.preuve.nom)
                  : d.preuve.nom}
              </span>
              <span>{jourFr(d.preuve.le)}</span>
            </>
          ) : (
            'Aucune'
          )}
        </Fait>
        {d.preuve && <Fait label="Valable jusqu’au">{jourFr(d.preuve.jusquau)}</Fait>}
      </dl>
      <div className="preuve-chemin" role="status">
        <h3>{suite.titre}</h3>
        <p>{suite.texte}</p>
        {suite.etape && !principal && <p>Un pilote de ce périmètre peut le faire.</p>}
      </div>
      {principal}
      {suite.etape?.faire !== 'evaluer' && (
        <Button variant="default" fullWidth onClick={() => setFenetre('evaluer')}>
          {d.peut.evaluer ? 'Évaluer l’exigence' : 'Voir l’évaluation'}
        </Button>
      )}
      {d.partiel && <p className="preuve-note">Des éléments que vous ne pouvez pas consulter ne sont pas comptés.</p>}
      {fenetre === 'agir' && <CreerAction {...props} />}
      {fenetre === 'relier' && <RelierMesure {...props} />}
      {fenetre === 'planifier' && <CreerTache {...props} />}
      <Modal
        opened={fenetre === 'evaluer' && can('conformite', 'lire')}
        onClose={fermer}
        size="lg"
        title={`Évaluation de l’exigence ${code}`}
      >
        <Evaluation
          smsi={c.site}
          frameworkId={frameworkId}
          ligne={d}
          onClose={() => {
            fermer();
            fait();
          }}
        />
      </Modal>
    </>
  );
}

export function ConformiteProuveePage() {
  const can = useCan();
  const [fw, setFw] = useFiltreUrl('referentiel', '');
  const [etatUrl, setEtat] = useFiltreUrl('etat', '');
  const [exigence, setExigence] = useFiltreUrl('exigence', '');
  const [site, setSite] = useFiltreUrl('site', '');
  const [recherche, setRecherche] = useState('');
  const [page, setPage] = useState<number | null>(null);
  const [bascules, setBascules] = useState<Record<string, boolean>>({});
  const panneau = useRef<HTMLElement>(null);
  const etroit = useMediaQuery('(max-width: 48em)', false);
  const moyen = useMediaQuery('(max-width: 88em)', false);
  const taille = etroit ? 3 : moyen ? 5 : 8;
  const q = useQuery({
    queryKey: [...CLE, 'liste', fw],
    queryFn: () => get<ConformiteProuvee>(`/api/conformite-prouvee${fw ? `?frameworkId=${fw}` : ''}`),
    placeholderData: (avant) => avant,
  });
  const data = q.data;
  const etat = ETATS_PREUVE.find((e) => e === etatUrl) ?? null;
  const lignes = useMemo(() => lignesVisibles(data?.exigences ?? [], etat, recherche), [data, etat, recherche]);
  const nombres = useMemo(() => {
    const n = new Map<EtatPreuve, number>();
    for (const e of data?.exigences.flatMap((x) => x.etats) ?? []) if (e) n.set(e, (n.get(e) ?? 0) + 1);
    return n;
  }, [data]);
  const sites = data?.perimetres ?? [];
  // La case demandée par l'adresse si elle existe encore, sinon la première à traiter.
  const demandee =
    data?.exigences.some((e) => e.id === exigence) && sites.some((s) => s.id === site) ? { exigence, site } : null;
  const premiere = premiereCase(lignes, etat);
  const choisie: Case | null =
    demandee ?? (premiere ? { exigence: premiere.exigence, site: sites[premiere.site]!.id } : null);
  const pages = Math.ceil(sites.length / taille);
  const pageCase = Math.max(0, Math.floor(sites.findIndex((s) => s.id === choisie?.site) / taille));
  const courante = Math.min(page ?? pageCase, Math.max(0, pages - 1));
  const debut = courante * taille;
  const domaineChoisi = data?.exigences.find((e) => e.id === choisie?.exigence)?.domaine;
  const filtree = !!etat || !!recherche.trim();
  const ouverts = (d: string) => bascules[d] ?? (filtree || d === domaineChoisi);
  const filtrer = (e: string) => {
    setEtat(e);
    setExigence('');
    setSite('');
    setBascules({});
    setPage(null);
  };
  const choisir = (c: Case) => {
    // Le domaine reste ouvert quand la case choisie passe dans un autre.
    if (domaineChoisi) setBascules((b) => ({ [domaineChoisi]: true, ...b }));
    setPage(courante);
    setExigence(c.exigence);
    setSite(c.site);
    // Écran étroit : le détail est au-dessus du tableau.
    if (window.matchMedia('(max-width: 61.99em)').matches) panneau.current?.scrollIntoView({ block: 'start' });
  };
  return (
    <Page className="page-preuve">
      <PageHeader
        title="Conformité prouvée"
        description="Ce que nous déclarons, ce qu’une mesure couvre, ce que des preuves à jour démontrent."
        actions={
          <>
            <APropos label="Comment ces états sont calculés">
              <p>
                Déclarée : l’évaluation ou la déclaration d’applicabilité dit que l’exigence est mise en œuvre, au moins
                en partie. Couverte : une mesure en place, un contrôle ou une tâche récurrente y répond. Prouvée : la
                mise en œuvre est déclarée complète et une preuve est encore valable.
              </p>
              <p>
                Comptent comme preuves : une preuve acceptée, un contrôle réussi, un test d’efficacité conforme, une
                tâche récurrente réalisée avec une pièce jointe ou des relevés. Sans date de fin, une preuve vaut un an.
              </p>
              <p>
                Les pourcentages sont des parts d’exigences applicables, tous périmètres réunis. Ce ne sont ni des taux
                de conformité ni une attestation.
              </p>
            </APropos>
            {data && data.referentiels.length > 0 && (
              <Select
                aria-label="Référentiel"
                allowDeselect={false}
                data={data.referentiels.map((r) => ({ value: r.id, label: r.nom }))}
                value={data.referentielId}
                onChange={(v) => {
                  if (!v) return;
                  filtrer('');
                  setRecherche('');
                  setFw(v);
                }}
              />
            )}
            {can('audit', 'lire') && (
              <Button component={Link} to="/pilotage/audit-pronostic" variant="filled">
                Préparer l’audit
              </Button>
            )}
          </>
        }
      />
      <ErrorAlert error={q.error} />
      {q.isPending && <Loader aria-label="Chargement des exigences" />}
      {data && !data.referentielId && (
        <section className="preuve-panneau">
          <p className="preuve-vide">
            Aucun référentiel n’est appliqué dans vos périmètres. Appliquez-en un depuis la{' '}
            <Link to="/pilotage/bibliotheque">bibliothèque de référentiels</Link>.
          </p>
        </section>
      )}
      {data?.referentielId && (
        <>
          <Bandeau data={data} />
          <div className="preuve-page">
            <section className="preuve-panneau" aria-label="Exigences par périmètre">
              <div className="preuve-outils">
                <div className="preuve-legende" role="group" aria-label="État à afficher">
                  {ETATS_PREUVE.filter((e) => nombres.get(e)).map((e) => (
                    <UnstyledButton key={e} aria-pressed={etat === e} onClick={() => filtrer(etat === e ? '' : e)}>
                      <Pastille etat={e} />
                      {LIBELLES_ETAT_PREUVE[e]}
                      <Compteur n={nombres.get(e)!} />
                    </UnstyledButton>
                  ))}
                </div>
                <TextInput
                  aria-label="Rechercher une exigence"
                  placeholder="Rechercher une exigence"
                  value={recherche}
                  onChange={(e) => {
                    setRecherche(e.currentTarget.value);
                    setBascules({});
                  }}
                />
                {pages > 1 && (
                  <div className="preuve-pages">
                    <ActionIcon
                      variant="default"
                      aria-label="Périmètres précédents"
                      disabled={!courante}
                      onClick={() => setPage(courante - 1)}
                    >
                      ‹
                    </ActionIcon>
                    <span>
                      Périmètres {debut + 1} à {Math.min(debut + taille, sites.length)} sur {sites.length}
                    </span>
                    <ActionIcon
                      variant="default"
                      aria-label="Périmètres suivants"
                      disabled={courante >= pages - 1}
                      onClick={() => setPage(courante + 1)}
                    >
                      ›
                    </ActionIcon>
                  </div>
                )}
              </div>
              {lignes.length ? (
                <Tableau
                  data={data}
                  lignes={lignes}
                  debut={debut}
                  taille={taille}
                  choisie={choisie}
                  ouverts={ouverts}
                  onDomaine={(d) => setBascules((b) => ({ ...b, [d]: !ouverts(d) }))}
                  onChoisir={choisir}
                />
              ) : (
                <p className="preuve-vide">Aucune exigence ne correspond.</p>
              )}
              {data.partiel && (
                <p className="preuve-note">
                  Certains éléments ne sont pas comptés, car vos droits ne permettent pas de les consulter.
                </p>
              )}
            </section>
            <aside ref={panneau} className="preuve-panneau preuve-detail" aria-label="Exigence choisie">
              {choisie ? (
                <Fragment key={choisie.site + choisie.exigence}>
                  <Detail
                    c={choisie}
                    site={sites.find((s) => s.id === choisie.site)!.nom}
                    frameworkId={data.referentielId}
                  />
                </Fragment>
              ) : (
                <p className="preuve-vide">Choisissez une exigence.</p>
              )}
            </aside>
          </div>
        </>
      )}
    </Page>
  );
}
