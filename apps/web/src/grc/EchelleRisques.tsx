/* Échelle des risques de la méthode d'appréciation du périmètre (décision 2 du RSSI, 27/11/2026) : niveaux, couleurs et
   libellés viennent de la méthode publiée et choisie pour le périmètre, jamais d'une échelle codée en dur. Les couleurs
   sont des données : la CSP interdit les styles en ligne, elles passent donc par des attributs SVG (fill). */
import type { RiskMethod } from '@suivi/shared';
import { libelleAcceptabilite } from '@suivi/shared';
import { couleurRampe } from '@suivi/ui';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { get } from '../api';
import { legendeMethode, segmentsRepartition, type NiveauMethode } from './gestion-risques';
import { useRampeVerre } from './rampe-verre';
import type { MethodVersion } from './Risks';

/** Méthode d'appréciation du périmètre : la version choisie pour le périmètre ; à défaut de choix, la seule méthode publiée
    du périmètre (dernière version). Plusieurs méthodes publiées sans choix, ou aucune : null (rien n'est deviné). */
export function useMethodePerimetre(smsi: string): { methode: RiskMethod | null; chargement: boolean } {
  const perimetres = useQuery({
    queryKey: ['grc', 'smsis'],
    queryFn: () =>
      get<{ id: string; riskMethodId: string | null; riskMethodVersion: number | null }[]>('/api/grc/smsis'),
  });
  const choix = perimetres.data?.find((s) => s.id === smsi);
  const versions = useQuery({
    queryKey: ['grc', smsi, 'method-version', choix?.riskMethodId],
    queryFn: () => get<MethodVersion[]>(`/api/grc/${smsi}/methods/${choix!.riskMethodId}/history`),
    enabled: !!choix?.riskMethodId,
  });
  const publiees = useQuery({
    queryKey: ['grc', smsi, 'methods'],
    queryFn: () => get<MethodVersion[]>(`/api/grc/${smsi}/methods`),
    enabled: !!perimetres.data && !choix?.riskMethodId,
  });
  const methode = choix?.riskMethodId
    ? (versions.data?.find((m) => m.version === choix.riskMethodVersion)?.definition ?? null)
    : publiees.data?.length === 1
      ? publiees.data[0]!.definition
      : null;
  return {
    methode,
    chargement: perimetres.isPending || (choix?.riskMethodId ? versions.isPending : publiees.isPending),
  };
}

/** Pastille de couleur d'un niveau (disque SVG rempli de la couleur publiée). Avec son rang dans l'échelle (0 : le plus
    faible), le style « Verre » la passe sur la rampe graduée des niveaux (constat F3), cerclée pour rester visible sur
    le fond. */
export function Pastille({
  couleur,
  className = 'ris-pastille',
  rang = null,
  niveaux = 0,
}: {
  couleur: string;
  className?: string;
  rang?: number | null;
  niveaux?: number;
}) {
  const rampe = useRampeVerre();
  const gradue =
    rampe && rang !== null && rang >= 0 && niveaux > 0 ? couleurRampe(couleur, rang, niveaux, rampe) : null;
  return (
    <svg
      className={className}
      viewBox="0 0 10 10"
      aria-hidden="true"
      focusable="false"
      data-rampe={gradue ? 'oui' : undefined}
    >
      <circle cx="5" cy="5" r={gradue ? 4.4 : 5} fill={gradue?.fond ?? couleur} />
    </svg>
  );
}

/** Niveau de risque en gélule : pastille de la couleur de la méthode, libellé ; teinte de la gélule selon
    l'acceptabilité du niveau. Libellé absent de la méthode : gélule neutre, libellé tel qu'enregistré. Avec le rang du
    niveau dans l'échelle (`rang`, `niveaux`), la pastille suit la même rampe graduée que la légende et la matrice : la
    légende montre exactement les pastilles de la liste (critique Verre, constat F59, 11/12/2026). */
export function NiveauRisque({
  libelle,
  niveau,
  vide = '—',
  rang = null,
  niveaux = 0,
  children,
}: {
  libelle: string | null;
  niveau: NiveauMethode | null;
  vide?: string;
  rang?: number | null;
  niveaux?: number;
  children?: ReactNode;
}) {
  if (!libelle) return <span className="ris-niveau ris-niveau--vide">{vide}</span>;
  return (
    <span className="ris-niveau" data-acceptabilite={niveau?.acceptability ?? 'inconnue'}>
      {niveau && <Pastille couleur={niveau.color} rang={rang} niveaux={niveaux} />}
      <span className="ris-niveau__libelle">{libelle}</span>
      {children}
    </span>
  );
}

/** Barre de répartition (segments de la couleur de chaque niveau), décorative : les nombres sont écrits à côté. Une part
    qui porte son rang dans l'échelle (`rang`, avec `niveaux`) prend, dans le style « Verre », la couleur graduée de la
    rampe, comme sa pastille et sa case de matrice (constat F59). */
export function BarreRepartition({
  parts,
  niveaux = 0,
  className = 'ris-barre',
}: {
  parts: readonly { id: string; color: string; nombre: number; rang?: number }[];
  niveaux?: number;
  className?: string;
}) {
  const rampe = useRampeVerre();
  const segments = segmentsRepartition(
    parts.map((p) =>
      rampe && p.rang !== undefined && p.rang >= 0 && niveaux > 0 && p.color !== 'transparent'
        ? { ...p, color: couleurRampe(p.color, p.rang, niveaux, rampe).fond }
        : p,
    ),
  );
  return (
    <svg className={className} viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect className="ris-barre__fond" width="100" height="10" rx="2" />
      {segments.map((s) => (
        <rect key={s.id} x={s.x} width={Math.max(s.largeur - 0.6, 0.4)} height="10" rx="2" fill={s.color} />
      ))}
    </svg>
  );
}

/** Légende de l'échelle de la méthode : formule, niveaux avec couleur et plage de score, seuil d'acceptation. */
export function LegendeEchelle({ methode, compacte }: { methode: RiskMethod; compacte?: boolean }) {
  const l = legendeMethode(methode);
  return (
    <div className="ris-legende" data-compacte={compacte ? 'oui' : undefined}>
      <p className="ris-legende__formule">{l.formule}</p>
      <ul className="ris-legende__niveaux" aria-label="Niveaux de risque de la méthode">
        {l.niveaux.map((n, k) => (
          <li key={n.id}>
            <Pastille couleur={n.color} rang={k} niveaux={l.niveaux.length} />
            <span className="ris-legende__libelle">{n.label}</span>
            {n.plage && <span className="ris-legende__plage chiffres">{n.plage}</span>}
          </li>
        ))}
      </ul>
      <p className="ris-legende__seuil">
        {l.acceptabilite.map((g) => `${libelleAcceptabilite(g.acceptabilite)} : ${g.niveaux.join(', ')}`).join(' · ')}
      </p>
    </div>
  );
}
