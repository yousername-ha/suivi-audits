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
          <stop stopColor="#f4ffff" />
          <stop offset=".46" stopColor="#a5ecff" />
          <stop offset="1" stopColor="#2b9bc7" />
        </linearGradient>
        <linearGradient id={id + 'verre'}>
          <stop stopColor="#13638f" />
          <stop offset=".32" stopColor="#249fbe" />
          <stop offset="1" stopColor="#073462" />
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
      <path d="M125 132H350" stroke="#38d7eb" strokeWidth="10" opacity=".34" filter={fond('halo')} />
      <path d="M125 132H350" stroke="#56dde8" strokeWidth="5" opacity=".65" />
      <path className="flux-impulsion" d="M125 132H350" stroke="#e1ffff" />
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
              <ellipse cy="9" rx="26" ry="10" fill="#072e57" stroke="currentColor" strokeOpacity=".6" />
              <ellipse cy="7" rx="20" ry="7" fill="currentColor" opacity=".36" />
              <path d="M-15 -15V6C-15 17 15 17 15 6V-15Z" fill={fond('verre')} stroke="#9fe7ff" strokeOpacity=".55" />
              <path d="M-15 -6V2C-15 13 15 13 15 2V-6Z" fill="currentColor" />
              <ellipse cy="-6" rx="15" ry="6" fill="currentColor" stroke="#ffffff" strokeOpacity=".45" />
              <ellipse cy="-15" rx="15" ry="6" fill={fond('metal')} />
              <path d="M-10 -10V5" stroke="white" opacity=".45" strokeWidth="2" />
            </g>
          </g>
        );
      })}
      <g transform="translate(125 132)">
        <ellipse rx="72" ry="23" cy="3" fill="#062c58" stroke="#317ba6" strokeWidth="3" />
        <ellipse rx="65" ry="19" fill="#0c537a" stroke="#75eaff" />
        {[0, -17, -34].map((y) => (
          <g key={y} transform={'translate(0 ' + y + ')'}>
            <path d="M-48 -15L0 2 48 -15V-5L0 13 -48 -5Z" fill={fond('verre')} stroke="#55d5ea" />
            <path d="M-48 -15L0 -33 48 -15 0 3Z" fill={fond('metal')} />
            <path d="M-40 -9l9 3" stroke="#78ffe4" strokeWidth="3" />
          </g>
        ))}
        <path d="M-16 -48l16 -6 16 6 -16 6Z" fill="#117d9e" />
      </g>
      <g transform="translate(345 132)">
        <ellipse rx="88" ry="33" cy="5" fill="#09375f" stroke="#258fb3" strokeWidth="3" />
        <ellipse rx="88" ry="33" fill={fond('verre')} stroke="#6ad9e7" strokeWidth="2" />
        <ellipse rx="73" ry="26" fill="#09395e" stroke="#6ad9e7" strokeDasharray="4 5" />
        <path d="M-42 -61L-12 -79 49 -65V-2L21 15Z" fill={fond('metal')} />
        <path d="M21 -46L49 -65V-2L21 15Z" fill={fond('verre')} />
        <path d="M-42 -61L21 -46V15L-42 0Z" fill={fond('metal')} />
        <g transform="translate(-10 -23) skewY(13)">
          <path
            d="M0 -23Q10 -17 22 -17V-4Q22 12 0 24Q-22 12 -22 -4V-17Q-10 -17 0 -23Z"
            fill="#0a4166"
            stroke="#f1ffff"
            strokeWidth="2"
          />
          <path d="M-10 -1L-3 6 11 -8" fill="none" stroke="#5dffda" strokeWidth="4" strokeLinecap="round" />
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
