/* Logo du fournisseur en style « Verre » (ADR 0119 ; demande du RSSI du 12/12/2026). Une seule requête pour toute la liste
   (GET /api/suppliers/logos, sans contenu) dit quels fournisseurs ont un logo : aucune image n'est demandée pour un
   fournisseur qui n'en a pas. Le logo prend la place de la pastille aux initiales, près du nom (cartes de la liste, titre
   de la fiche) ; il est décoratif (alt vide), le nom suit. Dépôt (PNG ou JPEG, 256 Ko au plus) avec le droit de modifier,
   d'un clic sur le carré du logo en tête de fiche ; retrait avec le droit de supprimer (ADR 0068). Aucun style en ligne (ADR 0006) : classes de verre.css. */
import { ActionIcon, FileButton, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '@suivi/ui';
import { LOGO_OCTETS_MAX, urlLogoFournisseur, type LogosFournisseursReponse } from '@suivi/shared';
import { api, errorMessage, get } from '../api';
import { useCan } from '../session';
import { initiales, libelleDepotLogo, refusLogo, teinteInitiales } from './fournisseurs-verre';
import { IconeCorbeille, IconeCrayon } from './icones-fiche';

export const CLE_LOGOS_FOURNISSEURS = ['suppliers', 'logos'] as const;
const urlDepot = (id: string) => `/api/suppliers/${encodeURIComponent(id)}/logo`;

/** Adresse de l'image de chaque fournisseur qui a un logo (identifiant → adresse versionnée). */
export function useLogosFournisseurs(enabled = true): Map<string, string> {
  const q = useQuery({
    enabled,
    queryKey: CLE_LOGOS_FOURNISSEURS,
    queryFn: () => get<LogosFournisseursReponse>('/api/suppliers/logos'),
  });
  return useMemo(
    () =>
      new Map((enabled && Array.isArray(q.data) ? q.data : []).map((l) => [l.fournisseurId, urlLogoFournisseur(l)])),
    [enabled, q.data],
  );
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

/** Logo en tête de la fiche (demande du RSSI du 12/12/2026) : avec le droit de modifier, le carré du logo (ou la pastille
    aux initiales) est lui-même le bouton qui ouvre le sélecteur de fichier, signalé par un petit crayon en surimpression ;
    avec le droit de supprimer et un logo présent, une petite corbeille le retire (confirmé) : elle n'apparaît qu'au survol
    ou au focus du logo sur un écran à pointeur (lot 2, constat F19 : plus de seconde croix à côté de la fermeture). Sans
    droit, le carré seul. Messages de refus (format, taille) annoncés par une notification : l'en-tête garde sa hauteur
    (constat F21). */
export function LogoFicheVerre({ fournisseurId, nom }: { fournisseurId: string; nom: string }) {
  const can = useCan();
  const qc = useQueryClient();
  const existe = useLogosFournisseurs().has(fournisseurId);
  const signalerRefus = (message: string | null, title = 'Logo refusé') => {
    if (message) notifications.show({ color: 'red', title, message });
  };
  const [envoi, setEnvoi] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  const peutDeposer = can('fournisseurs', 'modifier');
  const peutRetirer = can('fournisseurs', 'supprimer') && existe;
  const recharger = () => qc.invalidateQueries({ queryKey: CLE_LOGOS_FOURNISSEURS });
  const deposer = async (f: File | null) => {
    if (!f) return;
    // Taille contrôlée avant toute lecture ; puis signature PNG ou JPEG (le serveur refait les deux contrôles).
    if (f.size > LOGO_OCTETS_MAX) return signalerRefus(refusLogo(f.size, new Uint8Array()));
    const octets = await f.arrayBuffer();
    const refus = refusLogo(f.size, new Uint8Array(octets, 0, Math.min(16, octets.byteLength)));
    if (refus) return signalerRefus(refus);
    setEnvoi(true);
    try {
      await api('PUT', urlDepot(fournisseurId), { raw: octets });
      await recharger();
    } catch (e) {
      signalerRefus(errorMessage(e));
    } finally {
      setEnvoi(false);
    }
  };
  const retirer = async () => {
    try {
      await api('DELETE', urlDepot(fournisseurId));
      await recharger();
    } catch (e) {
      signalerRefus(errorMessage(e), 'Retrait du logo impossible');
    }
  };
  const pastille = <PastilleFournisseur id={fournisseurId} nom={nom} grand />;
  return (
    <span className="fsv-logo-edition">
      {peutDeposer ? (
        <FileButton accept="image/png,image/jpeg" onChange={(f) => void deposer(f)}>
          {(props) => (
            <Tooltip label={libelleDepotLogo(existe)} withArrow>
              <button
                type="button"
                className="fsv-logo-bouton"
                aria-label={`Modifier le logo de ${nom}`}
                aria-busy={envoi || undefined}
                disabled={envoi}
                onClick={props.onClick}
              >
                {pastille}
                <span className="fsv-logo-bouton__crayon" aria-hidden="true">
                  <IconeCrayon />
                </span>
              </button>
            </Tooltip>
          )}
        </FileButton>
      ) : (
        pastille
      )}
      {peutRetirer && (
        <Tooltip label="Retirer le logo" withArrow>
          <ActionIcon
            variant="subtle"
            size="md"
            className="fsv-logo-retirer"
            aria-label={`Retirer le logo de ${nom}`}
            onClick={() => setConfirmer(true)}
          >
            <IconeCorbeille />
          </ActionIcon>
        </Tooltip>
      )}
      <ConfirmDialog
        opened={confirmer}
        message={`Retirer le logo de ${nom} ? Les initiales du fournisseur s’afficheront à sa place.`}
        confirmLabel="Retirer le logo"
        onConfirm={retirer}
        onClose={() => setConfirmer(false)}
      />
    </span>
  );
}
