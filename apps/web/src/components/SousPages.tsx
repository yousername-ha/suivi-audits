/* Essai du menu épuré, « Rail fixe + sous-pages en onglets » (décision du RSSI du 02/12/2026, menu-epure.ts) : les
   destinations de la famille de la page, en onglets sous l'en-tête (par exemple « Gestion des risques » et
   « Vulnérabilités » pour Risques), l'onglet de la page souligné. Même source que le menu (droits et ordre de la
   personne) ; rien quand la famille n'a qu'une destination lisible ou que la page n'est pas du menu. Les rubriques d'une
   destination gardent leur propre rangée d'onglets, plus bas dans la page (OngletsRubriques.tsx) : deux niveaux. */
import { Link, useLocation } from 'react-router';
import type { Destination, Famille } from '../navigation';
import { sousPages } from '../menu-epure';
import { LibelleAlerte, type AlertesMenu } from '../pilotage/alertes-menu';

export function SousPages({
  familles,
  alertes,
}: {
  familles: readonly { famille: Famille; destinations: readonly (Destination & { to: string })[] }[];
  alertes: AlertesMenu;
}) {
  const { pathname } = useLocation();
  const barre = sousPages(familles, pathname);
  if (!barre) return null;
  return (
    <nav aria-label={`Pages : ${barre.famille.label}`} className="sous-pages">
      {barre.onglets.map((o) => (
        <Link key={o.id} to={o.to} className="sous-pages__onglet" aria-current={o.actif ? 'page' : undefined}>
          <LibelleAlerte libelle={o.label} alerte={alertes[o.id]} />
        </Link>
      ))}
    </nav>
  );
}
