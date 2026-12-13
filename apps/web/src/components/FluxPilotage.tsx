import { useId } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { pluriel, nombreFr, type Synthese, type SyntheseCartes } from '@suivi/shared';
import { registreDocuments } from '../pages/registre-documents';
import { aRevoir } from '../pages/documents-verre';
import { get } from '../api';
import { useCan } from '../session';
import { PAGE_ALERTES_CRITIQUES, useCritiquesEnCours } from './tdb-verre-accueil';

export function fluxPilotage(s: Synthese, documents?: number, critiques?: number) {
  const o = s.objectifsSuivis;
  const ko = s.occurrencesNonRealisees;
  const retard = s.recurrences?.occurrencesEnRetard;
  return [
    {
      titre: 'Objectifs hors cible',
      page: 'objectifs',
      n: o?.rouges,
      incertain: !o?.total || !!o.incomplets,
      note: !o
        ? undefined
        : !o.total
          ? 'Aucun objectif'
          : o.incomplets
            ? nombreFr(o.incomplets) + ' à évaluer'
            : undefined,
    },
    { titre: 'Actions en retard', page: 'actions', n: s.actions?.enRetard },
    {
      titre: 'Tâches récurrentes',
      page: 'recurrences',
      n: retard != null && ko != null ? retard + ko : undefined,
      note:
        retard != null && ko != null
          ? retard + ko === 0
            ? 'À jour'
            : [retard ? nombreFr(retard) + ' en retard' : '', ko ? pluriel(ko, 'non réalisée', 'non réalisées') : '']
                .filter(Boolean)
                .join(' · ')
          : undefined,
    },
    { titre: 'Non-conformités ouvertes', page: 'amelioration', n: s.nonConformitesOuvertes },
    {
      titre: 'Revue documentaire',
      page: 'documents',
      vers: '/documents?revue=1',
      n: documents,
      note: documents == null ? undefined : documents ? 'À revoir · plus d’un an' : 'À jour',
    },
    { titre: 'Vulnérabilités critiques', page: 'vulnerabilites', vers: PAGE_ALERTES_CRITIQUES, n: critiques },
  ].map((l) => ({ ...l, etat: l.n ? 'alerte' : l.n == null || l.incertain ? 'inconnu' : 'ok' }));
}

export function referentielsActifs(cartes: SyntheseCartes['cartes']) {
  const noms = new Set<string>();
  for (const carte of cartes)
    for (const f of carte.compteurs.couverture?.parReferentiel ?? []) {
      const cle = f.identifiant + ' ' + f.nom;
      noms.add(
        /27001/.test(cle)
          ? 'SMSI'
          : /9001/.test(cle)
            ? 'ISO 9001'
            : /\bhds\b/i.test(cle)
              ? 'HDS'
              : f.identifiant || f.nom,
      );
    }
  return [...noms];
}

type Lignes = ReturnType<typeof fluxPilotage>;

/** Géométrie du dessin (unités du viewBox, étiré à la taille du bandeau : la hauteur suit les lignes de la liste). Pile et
    bouclier réduits, un nœud lumineux discret par flux (demande du RSSI du 13/12/2026 : bandeau moins haut, objets plus
    petits). Chaque flux va jusqu'au bord du dessin et rejoint le signe de son chiffre dans la liste : le lien entre le
    dessin et les chiffres est gardé (seconde demande du même jour). */
export const CIRCUIT = { largeur: 1200, hauteur: 240, pile: 110, bouclier: 300, noeud: 930, fin: 1200 } as const;

export function Circuit({ lignes }: { lignes: Lignes }) {
  const id = useId();
  const fond = (nom: string) => 'url(#' + id + nom + ')';
  const { largeur, hauteur, pile, bouclier, noeud, fin } = CIRCUIT;
  const milieu = hauteur / 2;
  const tronc = 'M' + pile + ' ' + milieu + 'H' + bouclier;
  return (
    <svg
      className="flux-circuit"
      viewBox={'0 0 ' + largeur + ' ' + hauteur}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id + 'metal'} x2="0.85" y2="1">
          <stop className="flux-arret-f4ffff" />
          <stop className="flux-arret-a5ecff" offset=".46" />
          <stop className="flux-arret-2b9bc7" offset="1" />
        </linearGradient>
        <linearGradient id={id + 'verre'}>
          <stop className="flux-arret-13638f" />
          <stop className="flux-arret-249fbe" offset=".32" />
          <stop className="flux-arret-073462" offset="1" />
        </linearGradient>
        {lignes.map((l) => (
          <linearGradient
            gradientUnits="userSpaceOnUse"
            x1={bouclier + 40}
            x2={fin}
            key={l.page}
            data-flux={l.etat}
            id={id + 'lueur' + l.page}
          >
            <stop stopColor="currentColor" stopOpacity=".3" />
            <stop offset=".7" stopColor="currentColor" stopOpacity=".9" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".75" />
          </linearGradient>
        ))}
        <filter id={id + 'halo'} filterUnits="userSpaceOnUse" x="0" y="0" width={largeur} height={hauteur}>
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <path className="flux-trait-38d7eb" d={tronc} strokeWidth="7" opacity=".28" filter={fond('halo')} />
      <path className="flux-trait-56dde8" d={tronc} strokeWidth="3" opacity=".6" />
      <path className="flux-impulsion flux-trait-e1ffff" d={tronc} />
      {lignes.map(({ etat, page }, i) => {
        const y = ((i + 0.5) * hauteur) / lignes.length;
        const d =
          'M' +
          bouclier +
          ' ' +
          milieu +
          ' H' +
          (bouclier + 70) +
          ' C' +
          (bouclier + 160) +
          ' ' +
          milieu +
          ' ' +
          (bouclier + 150) +
          ' ' +
          y +
          ' ' +
          (bouclier + 250) +
          ' ' +
          y +
          ' H' +
          fin;
        return (
          <g key={page} data-flux={etat}>
            <g fill="none" stroke={fond('lueur' + page)}>
              <path d={d} strokeWidth="7" opacity=".26" filter={fond('halo')} />
              <path d={d} strokeWidth="2.5" opacity=".85" />
              {etat !== 'inconnu' && <path d={d} className="flux-impulsion" stroke="currentColor" />}
            </g>
            <g className="flux-noeud" transform={'translate(' + noeud + ' ' + y + ')'}>
              <circle r="9" fill="currentColor" opacity=".14" filter={fond('halo')} />
              <circle className="flux-fond-072e57" r="5" stroke="currentColor" strokeOpacity=".75" strokeWidth="1.5" />
              <circle r="2.25" fill="currentColor" />
            </g>
          </g>
        );
      })}
      <g transform={'translate(' + pile + ' ' + milieu + ') scale(.68)'}>
        <ellipse className="flux-fond-062c58 flux-trait-317ba6" rx="72" ry="23" cy="3" strokeWidth="3" />
        <ellipse className="flux-fond-0c537a flux-trait-75eaff" rx="65" ry="19" />
        {[0, -17, -34].map((y) => (
          <g key={y} transform={'translate(0 ' + y + ')'}>
            <path className="flux-trait-55d5ea" d="M-48 -15L0 2 48 -15V-5L0 13 -48 -5Z" fill={fond('verre')} />
            <path d="M-48 -15L0 -33 48 -15 0 3Z" fill={fond('metal')} />
            <path className="flux-trait-78ffe4" d="M-40 -9l9 3" strokeWidth="3" />
          </g>
        ))}
        <path className="flux-fond-117d9e" d="M-16 -48l16 -6 16 6 -16 6Z" />
      </g>
      <g transform={'translate(' + bouclier + ' ' + milieu + ') scale(.68)'}>
        <ellipse className="flux-fond-09375f flux-trait-258fb3" rx="88" ry="33" cy="5" strokeWidth="3" />
        <ellipse className="flux-trait-6ad9e7" rx="88" ry="33" fill={fond('verre')} strokeWidth="2" />
        <ellipse className="flux-fond-09395e flux-trait-6ad9e7" rx="73" ry="26" strokeDasharray="4 5" />
        <path d="M-42 -61L-12 -79 49 -65V-2L21 15Z" fill={fond('metal')} />
        <path d="M21 -46L49 -65V-2L21 15Z" fill={fond('verre')} />
        <path d="M-42 -61L21 -46V15L-42 0Z" fill={fond('metal')} />
        <g transform="translate(-10 -23) skewY(13)">
          <path
            className="flux-fond-0a4166 flux-trait-f1ffff"
            d="M0 -23Q10 -17 22 -17V-4Q22 12 0 24Q-22 12 -22 -4V-17Q-10 -17 0 -23Z"
            strokeWidth="2"
          />
          <path
            className="flux-trait-5dffda"
            d="M-10 -1L-3 6 11 -8"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  );
}

export function FluxPilotage({ s }: { s: Synthese }) {
  const can = useCan();
  const lire = can('conformite', 'lire');
  const q = useQuery({
    queryKey: ['grc', 'perimetres', 'synthese'],
    queryFn: () => get<SyntheseCartes>('/api/grc/perimetres/synthese'),
    enabled: lire,
  });
  const lireDocuments = can('documents', 'lire');
  const registre = useQuery({ ...registreDocuments, enabled: lireDocuments });
  const maintenant = Date.now();
  const documents =
    lireDocuments && !registre.isError ? registre.data?.filter((d) => aRevoir(d, maintenant)).length : undefined;
  const critiques = useCritiquesEnCours(can('vulnerabilites', 'lire'));
  const lignes = fluxPilotage(s, documents, critiques);
  if (lignes.every((l) => l.n == null)) return null;
  const cartes = lire && !q.isError ? q.data?.cartes : undefined;
  const noms = cartes && referentielsActifs(cartes);
  const refs = noms?.length
    ? noms.join(' · ')
    : cartes?.some((c) => c.compteurs.couverture)
      ? 'Aucun référentiel actif'
      : lire && q.isPending
        ? 'Chargement…'
        : 'Référentiels indisponibles';
  return (
    <section className="flux-pilotage" aria-label="État du pilotage">
      <div className="flux-schema">
        <Circuit lignes={lignes} />
        <div className="flux-refs">
          <strong>{refs}</strong>
          {!!noms?.length && <span>Référentiels actifs</span>}
        </div>
      </div>
      <div className="flux-comptes">
        {lignes.map((l) => {
          const contenu = (
            <>
              <span className="flux-signe" aria-hidden="true">
                {l.etat === 'ok' ? '✓' : l.etat === 'alerte' ? '!' : '?'}
              </span>
              <strong>{l.n == null || (l.etat === 'inconnu' && !l.n) ? '—' : nombreFr(l.n)}</strong>
              <span>
                {l.titre}
                {(l.note || l.n == null) && <small>{l.note ?? 'Indisponible'}</small>}
              </span>
            </>
          );
          return l.n == null ? (
            <div key={l.page} data-flux={l.etat}>
              {contenu}
            </div>
          ) : (
            <Link key={l.page} data-flux={l.etat} to={l.vers ?? '/pilotage/' + l.page}>
              {contenu}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
