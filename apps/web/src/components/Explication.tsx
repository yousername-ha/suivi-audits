/* Explications d'écran (décision du RSSI du 02/12/2026, « moins de texte, moins de vide ») : le paragraphe d'explication
   devient l'aide « ? » (APropos, data-aide), nommée par son libellé, dont le texte s'ouvre au clic. Rien n'est retiré :
   le texte reste atteignable.
   Finitions du 02/12/2026 : l'aide « ? » ne reste plus seule sur sa ligne. Celle d'une section se place à droite de son
   titre (TitreAide) ; celle d'une page, sans titre propre, rejoint l'en-tête de la page, à droite du titre et des
   actions, comme dans le module Vulnérabilités (AideDePage). */
import { Group } from '@mantine/core';
import { APropos } from '@suivi/ui';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Explication : aide « ? » à sa place, ou dans l'en-tête de la page avec `enTete`. */
export function Explication({
  libelle,
  enTete = false,
  children,
}: {
  libelle: string;
  enTete?: boolean;
  children: ReactNode;
}) {
  if (enTete) return <AideDePage libelle={libelle}>{children}</AideDePage>;
  return <APropos label={libelle}>{children}</APropos>;
}

/** Titre de bloc suivi de son aide « ? », placée à droite du titre. */
export function TitreExplique({
  titre,
  libelle,
  children,
}: {
  titre: ReactNode;
  libelle: string;
  children: ReactNode;
}) {
  return (
    <Group gap="xs" wrap="nowrap" className="titre-explique">
      {titre}
      <APropos label={libelle}>{children}</APropos>
    </Group>
  );
}

/** Titre de section suivi de son aide (APropos) : l'aide « ? » se place à droite du titre, sur sa ligne. */
export function TitreAide({ titre, libelle, children }: { titre: ReactNode; libelle?: string; children: ReactNode }) {
  return (
    <Group gap="xs" wrap="nowrap" className="titre-explique">
      {titre}
      <APropos label={libelle}>{children}</APropos>
    </Group>
  );
}

/** Aide d'une page posée en tête de son contenu, sans titre propre. Elle rejoint l'en-tête de la page (.page-header de
    la zone principale), à droite du titre et des actions, au lieu d'occuper seule une ligne ; sans en-tête trouvé
    (fenêtre, page sans en-tête), elle reste à sa place. */
export function AideDePage({ libelle, children }: { libelle?: string; children: ReactNode }) {
  const repere = useRef<HTMLSpanElement>(null);
  const [hote, setHote] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const entete = repere.current?.closest('main')?.querySelector<HTMLElement>('.page-header');
    if (!entete) return;
    // Un hôte par aide, retiré avec elle : l'en-tête reste celui de la page (PageHeader).
    const place = document.createElement('div');
    place.className = 'page-header__aide';
    entete.append(place);
    // Les aides restent en fin d'en-tête (ordre du clavier = ordre affiché), même si des actions y apparaissent après
    // elles (sélecteur du périmètre chargé plus tard) ; deux aides ne se déplacent pas l'une l'autre.
    const enDernier = new MutationObserver(() => {
      let suivant = place.nextElementSibling;
      while (suivant?.classList.contains('page-header__aide')) suivant = suivant.nextElementSibling;
      if (suivant) entete.append(place);
    });
    enDernier.observe(entete, { childList: true });
    setHote(place);
    return () => {
      enDernier.disconnect();
      place.remove();
      setHote(null);
    };
  }, []);
  const aide = <APropos label={libelle}>{children}</APropos>;
  if (hote) return createPortal(aide, hote);
  return (
    <>
      <span ref={repere} hidden />
      {aide}
    </>
  );
}
