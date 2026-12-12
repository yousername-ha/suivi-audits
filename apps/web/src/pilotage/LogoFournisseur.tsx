/* Logo du fournisseur en style « Verre » (ADR 0119 ; demande du RSSI du 12/12/2026). Une seule requête pour toute la liste
   (GET /api/suppliers/logos, sans contenu) dit quels fournisseurs ont un logo : aucune image n'est demandée pour un
   fournisseur qui n'en a pas. Le logo prend la place de la pastille aux initiales, près du nom (cartes de la liste, titre
   de la fiche) ; il est décoratif (alt vide), le nom suit. Dépôt (PNG ou JPEG, 256 Ko au plus) avec le droit de modifier,
   retrait avec le droit de supprimer (ADR 0068). Aucun style en ligne (ADR 0006) : classes de verre.css. */
import { Button, FileButton, Group } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { ConfirmButton, ErrorAlert } from '@suivi/ui';
import { LOGO_OCTETS_MAX, urlLogoFournisseur, type LogosFournisseursReponse } from '@suivi/shared';
import { api, errorMessage, get } from '../api';
import { useCan } from '../session';
import { initiales, libelleDepotLogo, refusLogo, teinteInitiales } from './fournisseurs-verre';

export const CLE_LOGOS_FOURNISSEURS = ['suppliers', 'logos'] as const;
const urlDepot = (id: string) => `/api/suppliers/${encodeURIComponent(id)}/logo`;

/** Adresse de l'image de chaque fournisseur qui a un logo (identifiant → adresse versionnée). */
export function useLogosFournisseurs(): Map<string, string> {
  const q = useQuery({
    queryKey: CLE_LOGOS_FOURNISSEURS,
    queryFn: () => get<LogosFournisseursReponse>('/api/suppliers/logos'),
  });
  return useMemo(() => new Map((q.data ?? []).map((l) => [l.fournisseurId, urlLogoFournisseur(l)])), [q.data]);
}

/** Pastille près du nom : le logo s'il existe, sinon les initiales. Décorative dans les deux cas. */
export function PastilleFournisseur({ id, nom, grand = false }: { id: string; nom: string; grand?: boolean }) {
  const logo = useLogosFournisseurs().get(id);
  if (logo) return <img className={grand ? 'fsv-logo fsv-logo--grand' : 'fsv-logo'} src={logo} alt="" />;
  return (
    <span
      className={grand ? 'fsv-initiales fsv-initiales--grand' : 'fsv-initiales'}
      data-teinte={teinteInitiales(id)}
      aria-hidden="true"
    >
      {initiales(nom)}
    </span>
  );
}

/** Commandes du logo dans la fiche : « Déposer un logo » ou « Remplacer le logo » (droit de modifier), « Retirer le logo »
    (droit de supprimer, logo présent). Rien pour qui n'a aucun de ces droits. */
export function CommandesLogo({ fournisseurId, nom }: { fournisseurId: string; nom: string }) {
  const can = useCan();
  const qc = useQueryClient();
  const existe = useLogosFournisseurs().has(fournisseurId);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const peutDeposer = can('fournisseurs', 'modifier');
  const peutRetirer = can('fournisseurs', 'supprimer') && existe;
  if (!peutDeposer && !peutRetirer) return null;
  const recharger = () => qc.invalidateQueries({ queryKey: CLE_LOGOS_FOURNISSEURS });
  const deposer = async (f: File | null) => {
    if (!f) return;
    setErreur(null);
    // Taille contrôlée avant toute lecture ; puis signature PNG ou JPEG (le serveur refait les deux contrôles).
    if (f.size > LOGO_OCTETS_MAX) return setErreur(refusLogo(f.size, new Uint8Array()));
    const octets = await f.arrayBuffer();
    const refus = refusLogo(f.size, new Uint8Array(octets, 0, Math.min(16, octets.byteLength)));
    if (refus) return setErreur(refus);
    setEnvoi(true);
    try {
      await api('PUT', urlDepot(fournisseurId), { raw: octets });
      await recharger();
    } catch (e) {
      setErreur(errorMessage(e));
    } finally {
      setEnvoi(false);
    }
  };
  const retirer = async () => {
    setErreur(null);
    try {
      await api('DELETE', urlDepot(fournisseurId));
      await recharger();
    } catch (e) {
      setErreur(errorMessage(e));
    }
  };
  return (
    <div className="fsv-logo-commandes" role="group" aria-label={`Logo de ${nom}`}>
      <Group gap="xs">
        {peutDeposer && (
          <FileButton accept="image/png,image/jpeg" onChange={(f) => void deposer(f)}>
            {(props) => (
              <Button variant="default" loading={envoi} {...props}>
                {libelleDepotLogo(existe)}
              </Button>
            )}
          </FileButton>
        )}
        {peutRetirer && (
          <ConfirmButton
            variant="subtle"
            message={`Retirer le logo de ${nom} ? Les initiales du fournisseur s’afficheront à sa place.`}
            onConfirm={retirer}
          >
            Retirer le logo
          </ConfirmButton>
        )}
      </Group>
      <ErrorAlert error={erreur} title="Logo" />
    </div>
  );
}
