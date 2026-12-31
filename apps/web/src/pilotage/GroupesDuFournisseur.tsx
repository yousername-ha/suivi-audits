/* Fiche du fournisseur, onglet « Machines et responsabilités » : groupes de machines maintenus par le fournisseur (maquette
   validée par le RSSI le 23/11/2026 ; route du lot GRP-MACHINES, ADR 0100). Sans aucun détail de machine : nom et description
   du groupe, machines que la personne lit, mention quand d'autres lui échappent, failles critiques ouvertes de ces seules
   machines (décision du RSSI du 23/11/2026), lien vers le parc filtré sur le groupe. Section affichée seulement avec le droit
   de lire le module Vulnérabilités ; le rattachement d'un groupe part de la fenêtre du groupe. Dessin validé par le RSSI le
   27/11/2026 : informations en cartes (nom, machines, failles critiques ouvertes, « Voir le parc »).
   « Voir le parc » quitte la fiche : avec des modifications non enregistrées, il demande d'abord confirmation (critique de la
   fiche « Verre », lot 1). */
import { Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import type { GroupesDuFournisseur } from '@suivi/shared';
import { ApiError, get } from '../api';
import { ErrorAlert } from '../components/common';
import { useCan } from '../session';
import { useEditionFiche } from './edition-fiche';

export const urlGroupesDuFournisseur = (id: string) =>
  `/api/vulnerabilites/fournisseurs/${encodeURIComponent(id)}/groupes`;
export const lienParcDuGroupe = (id: string) => `/vulnerabilites/machines?groupe=${encodeURIComponent(id)}`;

/** Nombre de machines lues, avec la mention des machines hors de la lecture de la personne (sans nombre). */
export function libelleMachinesLues(n: number, horsLecture: boolean): string {
  const base = `${n} machine${n > 1 ? 's' : ''}`;
  return horsLecture ? `${base} (d’autres hors de votre lecture)` : base;
}

/** Module désactivé (409) ou droit retiré entre-temps (403) : la section se tait plutôt que d'afficher une erreur. */
const silencieuse = (e: unknown) => e instanceof ApiError && (e.status === 403 || e.status === 409);

/** Failles critiques ouvertes : « 1 faille critique ouverte », « 3 failles critiques ouvertes ». */
export const libelleFaillesCritiques = (n: number) =>
  n > 1 ? 'failles critiques ouvertes' : 'faille critique ouverte';

export function GroupesDuFournisseurSection({ fournisseurId }: { fournisseurId: string }) {
  const can = useCan();
  const edition = useEditionFiche();
  const navigate = useNavigate();
  const visible = can('vulnerabilites', 'lire') && can('fournisseurs', 'lire');
  const q = useQuery({
    queryKey: ['vulnerabilites', 'groupes', 'fournisseur', fournisseurId],
    queryFn: () => get<GroupesDuFournisseur>(urlGroupesDuFournisseur(fournisseurId)),
    enabled: visible,
    retry: false,
  });
  if (!visible || (q.isError && silencieuse(q.error))) return null;
  const groupes = q.data?.groupes ?? [];
  return (
    <Stack gap="xs">
      {/* Étiquette de section de la fiche (même échelle que les autres onglets), aide raccourcie. */}
      <h3 className="fsv-etiquette">Groupes de machines maintenus</h3>
      <p className="fsv-texte">Rattachez un groupe depuis Vulnérabilités › Machines.</p>
      <ErrorAlert error={q.isError ? q.error : null} />
      {q.isSuccess && !groupes.length && (
        <Text size="sm">Aucun groupe de machines n’est rattaché à ce fournisseur.</Text>
      )}
      {groupes.length > 0 && (
        <ul className="fsv-groupes" aria-label="Groupes de machines maintenus par le fournisseur">
          {groupes.map((g) => (
            <li className="fsv-groupe" key={g.id}>
              <div className="fsv-groupe__nom">
                <strong>{g.nom}</strong>
                <span>{libelleMachinesLues(g.machinesLues, g.horsLecture)}</span>
                {g.description && <span>{g.description}</span>}
              </div>
              <p className="fsv-groupe__failles" data-tone={g.faillesCritiquesOuvertes ? 'bad' : 'good'}>
                <span className="fsv-groupe__nombre">{g.faillesCritiquesOuvertes}</span>
                <span>{libelleFaillesCritiques(g.faillesCritiquesOuvertes)}</span>
              </p>
              <Link
                to={lienParcDuGroupe(g.id)}
                aria-label={`Voir le parc du groupe « ${g.nom} »`}
                onClick={(e) => {
                  // Ouverture dans un nouvel onglet (touche ou clic du milieu) : la fiche reste ouverte, rien à confirmer.
                  if (!edition?.modifiee || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  edition.quitter(() => void navigate(lienParcDuGroupe(g.id)));
                }}
              >
                Voir le parc
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
