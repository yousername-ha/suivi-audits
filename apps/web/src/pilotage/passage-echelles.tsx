/* Phrases de passage entre les deux échelles de mise en œuvre (décision du RSSI du 06/12/2026, constat F14 de la critique ;
   tous styles, textes seulement : aucune donnée ni aucun calcul ne change). Les deux échelles restent :
   - Bibliothèque de référentiels : évaluation de l'exigence dans le périmètre (applicabilité, mise en œuvre, test
     d'efficacité, validation métier), de « Non implémenté » à « Validé métier » (etatExigence, packages/shared/src/
     couverture.ts). Sans évaluation enregistrée, l'exigence reprend la décision de la DdA qui porte le même identifiant
     (apps/api/src/grc/couverture.ts, depuisDda) ;
   - Déclaration d'applicabilité (DdA) : mise en œuvre déclarée mesure par mesure, Total, Partiel ou Insuffisant
     (NIVEAUX_DDA, packages/shared/src/suivi-dda.ts), sans test d'efficacité ni validation métier.
   Chaque écran dit ce qu'il mesure et renvoie à l'autre ; le lien n'est proposé qu'avec le droit de lire l'écran visé. */
import { Anchor } from '@mantine/core';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Écran de la DdA visé depuis la Bibliothèque : les clauses ISO 27001, première page de la déclaration. */
export const LIEN_DDA = '/pilotage/dda-iso';
export const LIEN_BIBLIOTHEQUE = '/pilotage/bibliotheque';

function Renvoi({ lien, vers, children }: { lien: boolean; vers: string; children: ReactNode }) {
  return lien ? (
    <Anchor component={Link} to={vers} inherit>
      {children}
    </Anchor>
  ) : (
    <>{children}</>
  );
}

/** Bibliothèque (couverture du périmètre) : ce que mesurent ses états, et renvoi vers la mise en œuvre déclarée de la DdA. */
export function PassageVersDda({ lien }: { lien: boolean }) {
  return (
    <p className="passage-echelles">
      Évaluation de l’exigence : ces états combinent applicabilité, mise en œuvre, test d’efficacité et validation
      métier ; sans évaluation enregistrée, une exigence reprend la décision de la DdA de même identifiant. La mise en
      œuvre déclarée mesure par mesure (Total, Partiel, Insuffisant) se lit dans la{' '}
      <Renvoi lien={lien} vers={LIEN_DDA}>
        déclaration d’applicabilité (DdA)
      </Renvoi>
      .
    </p>
  );
}

/** DdA : ce que mesure le niveau déclaré, et renvoi vers l'évaluation des exigences de la Bibliothèque. */
export function PassageVersBibliotheque({ lien }: { lien: boolean }) {
  return (
    <p className="passage-echelles">
      Mise en œuvre déclarée : le niveau (Total, Partiel, Insuffisant) déclaré pour chaque mesure, sans test
      d’efficacité ni validation métier. L’évaluation de chaque exigence, de «&nbsp;Non implémenté&nbsp;» à
      «&nbsp;Validé métier&nbsp;», se lit dans la{' '}
      <Renvoi lien={lien} vers={LIEN_BIBLIOTHEQUE}>
        Bibliothèque de référentiels
      </Renvoi>
      .
    </p>
  );
}
