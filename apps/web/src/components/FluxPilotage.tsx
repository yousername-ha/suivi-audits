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
function Circuit({ lignes }: { lignes: Lignes }) {
  const id = useId();
  const fond = (nom: string) => 'url(#' + id + nom + ')';
  return (
    <svg className="flux-circuit" viewBox="0 0 900 264" preserveAspectRatio="none" aria-hidden="true">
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
            x1="345"
            x2="898"
            key={l.page}
            data-flux={l.etat}
            id={id + 'lueur' + l.page}
          >
            <stop stopColor="currentColor" stopOpacity=".33" />
            <stop offset=".75" stopColor="currentColor" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        ))}
        <filter id={id + 'halo'} filterUnits="userSpaceOnUse" x="100" y="0" width="820" height="264">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <path className="flux-trait-38d7eb" d="M125 132H350" strokeWidth="10" opacity=".34" filter={fond('halo')} />
      <path className="flux-trait-56dde8" d="M125 132H350" strokeWidth="5" opacity=".65" />
      <path className="flux-impulsion flux-trait-e1ffff" d="M125 132H350" />
      {lignes.map(({ etat, page }, i) => {
        const y = ((i + 0.5) * 264) / lignes.length;
        const d = 'M345 132 H410 C510 132 486 ' + y + ' 600 ' + y + ' H898';
        return (
          <g key={page} data-flux={etat}>
            <g fill="none" stroke={fond('lueur' + page)}>
              <path d={d} strokeWidth="11" opacity=".38" filter={fond('halo')} />
              <path d={d} strokeWidth="5" opacity=".82" />
              {etat !== 'inconnu' && <path d={d} className="flux-impulsion" stroke="currentColor" />}
            </g>
            <g transform={'translate(700 ' + y + ') scale(.85)'}>
              <ellipse className="flux-fond-072e57" cy="9" rx="26" ry="10" stroke="currentColor" strokeOpacity=".6" />
              <ellipse cy="7" rx="20" ry="7" fill="currentColor" opacity=".36" />
              <path
                className="flux-trait-9fe7ff"
                d="M-15 -15V6C-15 17 15 17 15 6V-15Z"
                fill={fond('verre')}
                strokeOpacity=".55"
              />
              <path d="M-15 -6V2C-15 13 15 13 15 2V-6Z" fill="currentColor" />
              <ellipse className="flux-trait-ffffff" cy="-6" rx="15" ry="6" fill="currentColor" strokeOpacity=".45" />
              <ellipse cy="-15" rx="15" ry="6" fill={fond('metal')} />
              <path d="M-10 -10V5" stroke="white" opacity=".45" strokeWidth="2" />
            </g>
          </g>
        );
      })}
      <g transform="translate(125 132)">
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
      <g transform="translate(345 132)">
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
