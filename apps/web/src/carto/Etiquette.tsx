/* Nom complet d'un objet de la carte au survol ou au focus clavier (style « Verre », décisions du RSSI du 03/12/2026) :
   la carte reste entière ; sous le seuil de lisibilité, chaque case écrit son nom sur une ligne à 13 px à l'écran, coupé
   par « … » s'il ne tient pas (rendu.tsx). L'étiquette donne le nom complet, à taille fixe, au-dessus de l'objet survolé ou
   atteint au clavier (au-dessous s'il touche le haut de la zone), seulement quand le nom écrit dans la case est coupé ou
   masqué (attribut data-nom-coupe posé par le rendu). Dessinée dans une surcouche SVG positionnée par attributs
   (foreignObject) : aucun style en ligne, CSP stricte. L'état du survol est propre à ce composant : la carte n'est pas
   redessinée quand le pointeur passe d'un objet à l'autre. */
import { type MapNode, type MapObject, type Scene } from '@suivi/shared/carto';
import { useEffect, useLayoutEffect, useMemo, useState, type RefObject } from 'react';

/** Cadre de l'étiquette (coordonnées de la zone, en pixels CSS) : largeur, hauteur réservée et écart à l'objet. */
export const ETIQUETTE = { largeur: 320, hauteur: 96, ecart: 8, marge: 4 } as const;

export interface PlaceEtiquette {
  x: number;
  y: number;
  /** Étiquette sous l'objet (il touche le haut de la zone) ; sinon au-dessus. */
  dessous: boolean;
  /** Plaque centrée dans son cadre, ou calée sur le bord de la zone que le cadre touche (objet près d'un bord). */
  calage: 'centre' | 'gauche' | 'droite';
}

/** Place l'étiquette centrée au-dessus de l'objet, au-dessous s'il n'y a pas la place, sans sortir de la zone en largeur
    (près d'un bord, la plaque se cale du côté de ce bord pour rester près de l'objet). */
export function placerEtiquette(
  n: Pick<MapNode, 'x' | 'y' | 'w' | 'h'>,
  vp: { x: number; y: number; k: number },
  zone: { w: number; h: number },
): PlaceEtiquette {
  const { largeur, hauteur, ecart, marge } = ETIQUETTE;
  const centre = vp.x + (n.x + n.w / 2) * vp.k,
    haut = vp.y + n.y * vp.k,
    bas = vp.y + (n.y + n.h) * vp.k;
  const dessous = haut - ecart - hauteur < 0;
  const voulu = centre - largeur / 2,
    max = zone.w - largeur - marge;
  const x = Math.max(marge, Math.min(max, voulu));
  const calage = voulu > max ? 'droite' : voulu < marge ? 'gauche' : 'centre';
  return { x, y: dessous ? bas + ecart : haut - ecart - hauteur, dessous, calage };
}

/** Nom affiché d'un objet : son nom, ou le libellé conservé d'un objet indisponible. */
export const nomNoeud = (ref: string, n: MapNode, o: MapObject | undefined): string => (o ? o.name : n.label) || ref;

/** Étiquette seule (rendu statique) : nom de l'objet sur une plaque à taille fixe. */
export function EtiquetteNoeud({ nom, place }: { nom: string; place: PlaceEtiquette }) {
  return (
    <svg className="carte-surcouche carte-etiquettes" aria-hidden="true">
      <foreignObject x={place.x} y={place.y} width={ETIQUETTE.largeur} height={ETIQUETTE.hauteur}>
        <div
          className={`carte-etiquette carte-etiquette--${place.dessous ? 'dessous' : 'dessus'}${
            place.calage === 'centre' ? '' : ` carte-etiquette--${place.calage}`
          }`}
        >
          <span className="carte-etiquette-nom">{nom}</span>
        </div>
      </foreignObject>
    </svg>
  );
}

const refDe = (t: EventTarget | null): string | null =>
  t instanceof Element ? (t.closest('[data-n]')?.getAttribute('data-n') ?? null) : null;
const focusClavier = (t: EventTarget | null): boolean => {
  try {
    return t instanceof Element && t.matches(':focus-visible');
  } catch {
    return true;
  }
};

/** Suit le survol (souris, stylet) et le focus clavier des objets de la carte ; affiche le nom complet quand le nom écrit
    dans la case est coupé ou masqué. */
export function EtiquetteSurvol({
  svg,
  scene,
  vp,
  zone,
}: {
  svg: RefObject<SVGSVGElement | null>;
  scene: Scene;
  vp: { x: number; y: number; k: number };
  zone: { w: number; h: number };
}) {
  const [survol, setSurvol] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      setSurvol(e.buttons ? null : refDe(e.target));
    };
    const sortie = () => setSurvol(null);
    const entree = (e: FocusEvent) => setFocus(focusClavier(e.target) ? refDe(e.target) : null);
    const perte = () => setFocus(null);
    el.addEventListener('pointerover', over);
    el.addEventListener('pointerleave', sortie);
    el.addEventListener('pointerdown', sortie);
    el.addEventListener('focusin', entree);
    el.addEventListener('focusout', perte);
    return () => {
      el.removeEventListener('pointerover', over);
      el.removeEventListener('pointerleave', sortie);
      el.removeEventListener('pointerdown', sortie);
      el.removeEventListener('focusin', entree);
      el.removeEventListener('focusout', perte);
    };
  }, [svg]);
  const noeuds = useMemo(() => new Map(scene.nodes.map(([r, n, o]) => [r, [n, o] as const])), [scene.nodes]);
  const ref = survol ?? focus;
  // Nom coupé ou masqué dans la case, lu sur le dessin après chaque rendu (le zoom change la coupe).
  const [coupe, setCoupe] = useState(false);
  useLayoutEffect(() => {
    const el = ref ? svg.current?.querySelector(`[data-n="${CSS.escape(ref)}"]`) : null;
    const c = !!el?.hasAttribute('data-nom-coupe');
    if (c !== coupe) setCoupe(c);
  }, [ref, svg, coupe, vp, scene]);
  const trouve = ref ? noeuds.get(ref) : undefined;
  if (!ref || !trouve || !coupe) return null;
  const [n, o] = trouve;
  return <EtiquetteNoeud nom={nomNoeud(ref, n, o)} place={placerEtiquette(n, vp, zone)} />;
}
