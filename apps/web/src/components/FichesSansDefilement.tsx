/* Les fiches longues se lisent en parties. La fragmentation CSS conserve les éléments dans leur formulaire et ne
   démonte aucun champ : saisies, contraintes, références et callbacks restent ceux du composant métier.
   - Hauteur : la fenêtre prend la plus petite hauteur qui garde le même nombre de parties ; les parties sont ainsi
     remplies de façon équilibrée et la fenêtre ne s'étire pas sur toute la hauteur de l'écran.
   - Intitulés : une section déclarée par le formulaire (attribut data-fiche-section, sur le titre qui l'ouvre) commence
     une partie et la nomme ; sinon le titre placé en tête de partie, sinon « … (suite) » (voir fiches-parties.ts).
   - Élargissement : une fenêtre de formulaire trop haute s'élargit d'abord sur un écran de bureau (data-fiche-etendue).
   - Repli : si le découpage n'est pas sûr (document intégré, bloc plus haut qu'une partie, attribut
     data-fiche-defilement ou classe fiche-defilement posés par l'écran pour une fenêtre de consultation), la fenêtre
     garde son défilement vertical habituel. Il en va de même d'une fenêtre faite surtout d'un long tableau, et d'une
     fenêtre dont le découpage va et vient (découpée, puis au défilement, puis de nouveau découpée) sans que son contenu,
     l'écran ou les préférences d'affichage changent : elle garde son défilement jusqu'au prochain changement. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CIBLES_ERREUR } from '@suivi/ui';
import {
  decoupageInstable,
  nommerParties,
  noterIssue,
  SUIVI_INITIAL,
  titreCourt,
  trouverPied,
  type RepereDePartie,
  type SuiviIssues,
} from './fiches-parties';

interface Pagination {
  page: number;
  titres: string[];
  /** Style « Verre » : intitulés entiers, coupés par le CSS seulement si la place manque. */
  entier: boolean;
}

/** Contenus que la fragmentation ne sait pas découper : la fiche qui en contient un garde son défilement. */
const INDIVISIBLES = 'iframe, object, embed, canvas, video, [data-fiche-defilement]';
/** Fenêtre de consultation déclarée par l'écran (classe du cadre) : journal ou long tableau, jamais découpé. */
const CONSULTATION = '.fiche-defilement';
/** Un tableau qui occupe plus de cette part de la hauteur du contenu fait garder son défilement à la fenêtre. */
const PART_TABLEAU = 0.6;
/** Un texte en gras ne vaut titre de section que hors des tableaux, commandes, libellés et messages. */
const HORS_TITRE = 'td, th, li, button, a, label, summary, [role="alert"], .mantine-Alert-root, .mantine-Badge-root';
const TITRE_MAX = 80;
/** Hauteur minimale de la fenêtre découpée, en multiples de la taille de base du texte. */
const HAUTEUR_MIN = 18;
const PRECISION = 6;
/** Encadrés gardés entiers quand ils occupent au plus cette part de la hauteur d'une partie. */
const ENCADRES = '.mantine-Card-root, .mantine-Paper-root, .mantine-Alert-root, fieldset, details[open]';
const PART_ENTIERE = 0.5;
/** Éléments dont la place est contrôlée après découpage : un seul tronqué, à cheval sur deux parties ou recouvert par
    un autre, et la fiche garde son défilement habituel. */
const CONTROLES =
  '.mantine-InputWrapper-root, .mantine-Button-root, .mantine-Checkbox-root, .mantine-Radio-root, .mantine-Switch-root, summary, tr, [data-fiche-titre]';
const TOLERANCE = 3;
/** Fenêtres de formulaire (tailles lg et xl) qui s'élargissent sur un écran de bureau quand leur contenu dépasse la
    hauteur disponible : le formulaire passe sur davantage de colonnes et compte moins de parties. */
const ETENDABLES = '.mantine-Modal-content.fenetre-large:not([data-full-screen])';
const LARGEUR_BUREAU = 1200;
const CHAMPS_MIN = 4;
/** L'élargissement n'est gardé que si le contenu y perd au moins cette part de sa hauteur. */
const GAIN_MIN = 0.88;
const ERREURS = '[role="alert"], .mantine-InputWrapper-error';

function FichePaginee({ cadre }: { cadre: HTMLElement }) {
  const [hote, setHote] = useState<HTMLElement | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 0, titres: [], entier: false });
  const aller = useRef<(page: number, clavier?: boolean) => void>(() => {});
  useLayoutEffect(() => {
    const corps = cadre.querySelector<HTMLElement>(':scope > .mantine-Modal-body, :scope > .mantine-Drawer-body');
    if (!corps) return;
    const menu = document.createElement('div');
    menu.className = 'fiche-mini-menu-hote';
    menu.hidden = true;
    corps.before(menu);
    setHote(menu);
    // Rail d'accrochage : un repère invisible par partie. Le navigateur arrête ainsi lui-même tout défilement
    // horizontal sur une partie entière (mise en vue d'un champ au clavier, par un lecteur d'écran ou par un test),
    // avant le clic : rien ne bouge sous le pointeur.
    const rail = document.createElement('div');
    rail.className = 'fiche-rail';
    rail.setAttribute('aria-hidden', 'true');
    corps.append(rail);
    let courant = 0;
    let total = 0;
    let demande = 0;
    let fini = false;
    let pas = 1;
    let derniereErreur = '';
    let nouveauChamp: HTMLElement | null = null;
    // Hauteur retenue au dernier calcul : conservée tant qu'elle donne le même découpage, pour que la fenêtre ne
    // change pas de taille à chaque frappe.
    let retenue = { hauteur: 0, parties: 0, disponible: 0 };
    // Issues successives sans changement du contenu, de l'écran ni des préférences : un va-et-vient entre découpage et
    // défilement fait garder le défilement (voir noterIssue).
    let suivi: SuiviIssues = SUIVI_INITIAL;
    // Élargissement d'une fenêtre de formulaire trop haute (écran de bureau) : essayé une fois par ouverture et par
    // taille d'écran, gardé s'il réduit nettement la hauteur du contenu. null : pas encore essayé.
    let etendue: boolean | null = null;
    const modifiees = new Set<HTMLElement>();
    const publier = (titres: string[], page: number) => {
      const entier = document.documentElement.dataset.style === 'verre';
      setPagination((ancienne) =>
        ancienne.page === page && ancienne.entier === entier && ancienne.titres.join('\n') === titres.join('\n')
          ? ancienne
          : { page, titres, entier },
      );
    };
    let titres: string[] = [];
    const visible = (e: Element) => e.getClientRects().length > 0;
    const pageDe = (e: Element) => {
      const r = e.getBoundingClientRect();
      const b = corps.getBoundingClientRect();
      return Math.max(0, Math.min(total - 1, Math.floor((r.left - b.left + corps.scrollLeft) / pas)));
    };
    const afficher = (page: number, clavier = false) => {
      if (!total) return;
      courant = Math.max(0, Math.min(total - 1, page));
      corps.scrollLeft = courant * pas;
      corps.scrollTop = 0;
      cadre.style.setProperty('--fiche-defile', `${corps.scrollLeft}px`);
      publier(titres, courant);
      if (clavier) requestAnimationFrame(() => menu.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus());
    };
    aller.current = afficher;
    const retablir = () => {
      cadre.removeAttribute('data-fiche-paginee');
      cadre.removeAttribute('data-fiche-pied');
      cadre.removeAttribute('data-fiche-repli');
      cadre.style.removeProperty('--fiche-hauteur');
      cadre.style.removeProperty('--fiche-pied');
      cadre.style.removeProperty('--fiche-pas');
      cadre.style.removeProperty('--fiche-defile');
      rail.replaceChildren();
      menu.hidden = true;
      for (const e of modifiees) {
        e.removeAttribute('data-fiche-actions-fixes');
        e.removeAttribute('data-fiche-titre');
        e.removeAttribute('data-fiche-entier');
      }
      modifiees.clear();
    };
    /** Repli sur le défilement habituel ; la raison est posée sur le cadre (data-fiche-repli) pour la recette. */
    const defilementClassique = (
      raison?: 'indivisible' | 'tableau' | 'tronque' | 'chevauchement' | 'instable',
      detail?: string,
    ) => {
      retablir();
      if (raison) cadre.setAttribute('data-fiche-repli', detail ? `${raison} (${detail})` : raison);
      total = 0;
      courant = 0;
      titres = [];
      retenue = { hauteur: 0, parties: 0, disponible: 0 };
      suivi = noterIssue(suivi, 'defilement');
      publier([], 0);
    };
    const mesurer = () => {
      demande = 0;
      if (fini || !visible(cadre) || !corps.clientWidth) return;
      if (decoupageInstable(suivi)) {
        defilementClassique('instable');
        return;
      }
      const focus = document.activeElement;
      retablir();
      corps.scrollLeft = 0;
      if (corps.scrollHeight <= corps.clientHeight + 2) {
        defilementClassique();
        return;
      }
      if (etendue === null) {
        etendue = false;
        if (
          cadre.matches(ETENDABLES) &&
          window.innerWidth >= LARGEUR_BUREAU &&
          corps.querySelectorAll('.mantine-InputWrapper-root').length >= CHAMPS_MIN
        ) {
          const avant = corps.scrollHeight;
          const largeur = cadre.offsetWidth;
          cadre.setAttribute('data-fiche-etendue', '');
          if (cadre.offsetWidth > largeur && corps.scrollHeight <= avant * GAIN_MIN) etendue = true;
          else cadre.removeAttribute('data-fiche-etendue');
        }
        if (etendue && corps.scrollHeight <= corps.clientHeight + 2) {
          defilementClassique();
          return;
        }
      }
      if (cadre.matches(CONSULTATION) || corps.querySelector(INDIVISIBLES)) {
        defilementClassique('indivisible');
        return;
      }
      // Un long tableau n'est pas une fiche : découpé, il perdrait ses en-têtes de colonnes d'une partie à l'autre.
      const hauteurContenu = corps.scrollHeight;
      if (
        [...corps.querySelectorAll<HTMLElement>('table')].some((t) => t.offsetHeight > hauteurContenu * PART_TABLEAU)
      ) {
        defilementClassique('tableau');
        return;
      }
      // Un encadré reste entier s'il est petit devant une partie ; plus grand, il doit pouvoir se poursuivre sur la
      // partie suivante, sinon son contenu serait tronqué.
      const limite = corps.clientHeight * PART_ENTIERE;
      for (const e of corps.querySelectorAll<HTMLElement>(ENCADRES)) {
        if (e.offsetHeight <= limite) {
          e.setAttribute('data-fiche-entier', '');
          modifiees.add(e);
        }
      }
      const pied = trouverPied(corps, visible);
      if (pied) {
        pied.setAttribute('data-fiche-actions-fixes', '');
        modifiees.add(pied);
        cadre.setAttribute('data-fiche-pied', '');
      }
      for (const e of corps.querySelectorAll<HTMLElement>('h2, h3, h4, legend, .mantine-Text-root')) {
        if (
          parseInt(getComputedStyle(e).fontWeight) >= 600 &&
          !e.closest(HORS_TITRE) &&
          !e.closest('[data-fiche-actions-fixes]') &&
          (e.textContent?.trim().length ?? 0) <= TITRE_MAX
        ) {
          e.setAttribute('data-fiche-titre', '');
          modifiees.add(e);
        }
      }
      cadre.setAttribute('data-fiche-paginee', '');
      if (pied) cadre.style.setProperty('--fiche-pied', `${pied.offsetHeight}px`);
      menu.hidden = false;
      const style = getComputedStyle(corps);
      pas =
        corps.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight) +
        parseFloat(style.columnGap);
      const compter = () => Math.max(1, Math.round((corps.scrollWidth - corps.clientWidth) / pas) + 1);
      // Un bloc plus haut qu'une partie déborde vers le bas au lieu de passer à la suivante : il serait tronqué.
      const tronque = () => corps.scrollHeight > corps.clientHeight + 2;
      let parties = compter();
      if (parties < 2) {
        // Le pied une fois fixé, tout tient : une seule partie, donc pas de menu.
        menu.hidden = true;
        parties = compter();
      }
      if (tronque()) {
        defilementClassique('tronque');
        return;
      }
      // Contrôle du découpage : certains blocs ne se découpent pas (grille à requête de conteneur, bloc à défilement
      // interne) et le navigateur les laisse alors déborder ou se chevaucher. Chaque champ doit tenir en entier dans
      // une seule partie, sans en recouvrir un autre.
      const nomDe = (e: HTMLElement) => (e.textContent ?? '').trim().slice(0, 40) || e.tagName.toLowerCase();
      /** Défaut du découpage courant (texte court pour la recette), ou chaîne vide s'il est sain. */
      const defaut = (): string => {
        if (tronque()) return 'contenu plus haut qu’une partie';
        const cadreCorps = corps.getBoundingClientRect();
        const haut = cadreCorps.top + parseFloat(style.paddingTop) - TOLERANCE;
        const bas = cadreCorps.bottom - parseFloat(getComputedStyle(corps).paddingBottom) + TOLERANCE;
        const largeur = pas - parseFloat(style.columnGap);
        const places: { e: HTMLElement; g: number; d: number; h: number; b: number }[] = [];
        for (const e of corps.querySelectorAll<HTMLElement>(CONTROLES)) {
          if (e.closest('[data-fiche-actions-fixes]')) continue;
          const r = e.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (r.top < haut || r.bottom > bas) return `tronqué : ${nomDe(e)}`;
          const g = r.left - cadreCorps.left - parseFloat(style.paddingLeft) + corps.scrollLeft;
          const dansPartie = ((g % pas) + pas) % pas;
          if (dansPartie + r.width > largeur + TOLERANCE && dansPartie < pas - TOLERANCE)
            return `à cheval : ${nomDe(e)}`;
          places.push({ e, g, d: g + r.width, h: r.top, b: r.bottom });
        }
        places.sort((x, y) => x.g - y.g);
        for (let i = 0; i < places.length; i++) {
          const x = places[i]!;
          for (let j = i + 1; j < places.length && places[j]!.g < x.d - TOLERANCE; j++) {
            const y = places[j]!;
            if (y.h < x.b - TOLERANCE && x.h < y.b - TOLERANCE && !x.e.contains(y.e) && !y.e.contains(x.e))
              return `recouvert : ${nomDe(x.e)} / ${nomDe(y.e)}`;
          }
        }
        return '';
      };
      const sain = () => !defaut();
      // Hauteur : la plus petite qui garde ce nombre de parties (fenêtres centrées seulement ; un panneau latéral ou
      // une fenêtre plein écran occupe toute la hauteur).
      if (cadre.matches('.mantine-Modal-content:not([data-full-screen])')) {
        const disponible = cadre.offsetHeight;
        const convient = (hauteur: number) => {
          cadre.style.setProperty('--fiche-hauteur', `${Math.round(hauteur)}px`);
          return compter() === parties && !tronque();
        };
        const gardee =
          retenue.parties === parties &&
          retenue.disponible === disponible &&
          retenue.hauteur <= disponible &&
          convient(retenue.hauteur);
        if (!gardee) {
          const base = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
          let bas = Math.min(disponible, HAUTEUR_MIN * base);
          let haut = disponible;
          if (convient(bas)) haut = bas;
          else
            while (haut - bas > PRECISION) {
              const milieu = (bas + haut) / 2;
              if (convient(milieu)) haut = milieu;
              else bas = milieu;
            }
          cadre.style.setProperty('--fiche-hauteur', `${Math.round(haut)}px`);
          if (!sain()) {
            // La hauteur resserrée gêne le découpage : retour à toute la hauteur disponible.
            cadre.style.removeProperty('--fiche-hauteur');
            haut = disponible;
            parties = compter();
          }
          retenue = { hauteur: Math.round(haut), parties, disponible };
        }
      }
      const constat = defaut();
      if (constat) {
        defilementClassique('chevauchement', constat);
        return;
      }
      total = parties;
      suivi = noterIssue(suivi, 'decoupee');
      cadre.style.setProperty('--fiche-pas', `${pas}px`);
      rail.replaceChildren(...Array.from({ length: total }, () => document.createElement('i')));
      if (total < 2) {
        courant = 0;
        titres = [];
        corps.scrollLeft = 0;
        publier([], 0);
        return;
      }
      const haute = corps.getBoundingClientRect().top + parseFloat(style.paddingTop);
      const seuil = corps.clientHeight * 0.15;
      const reperes: RepereDePartie[] = [];
      // Style « Verre » : intitulés entiers, coupés à l'affichage seulement si la place manque (fiches-parties.ts).
      const entier = document.documentElement.dataset.style === 'verre';
      for (const e of corps.querySelectorAll<HTMLElement>('[data-fiche-section], [data-fiche-titre]')) {
        if (!visible(e)) continue;
        const declare = e.getAttribute('data-fiche-section');
        reperes.push({
          page: pageDe(e),
          titre: titreCourt(declare || (e.textContent ?? ''), entier),
          explicite: !!declare,
          enTete: e.getBoundingClientRect().top - haute <= seuil,
        });
      }
      // Libellé du premier champ de chaque partie : il nomme une partie sans titre (voir nommerParties).
      const champs: (string | undefined)[] = [];
      for (const e of corps.querySelectorAll<HTMLElement>('.mantine-InputWrapper-root')) {
        if (!visible(e) || e.closest('[data-fiche-actions-fixes]')) continue;
        const page = pageDe(e);
        if (champs[page] !== undefined) continue;
        const libelle = e.querySelector<HTMLElement>(':scope > .mantine-InputWrapper-label');
        champs[page] = [...(libelle?.childNodes ?? [])]
          .filter((n) => n.nodeType === Node.TEXT_NODE)
          .map((n) => n.textContent ?? '')
          .join(' ')
          .trim();
      }
      titres = nommerParties(total, reperes, champs, entier);
      if (
        focus instanceof HTMLElement &&
        focus !== corps &&
        corps.contains(focus) &&
        !focus.closest('[data-fiche-actions-fixes]')
      ) {
        courant = pageDe(focus);
      }
      if (nouveauChamp?.isConnected) courant = pageDe(nouveauChamp);
      nouveauChamp = null;
      const alerte = [...corps.querySelectorAll<HTMLElement>(ERREURS)].find(
        (e) => visible(e) && !e.closest('[data-fiche-actions-fixes]'),
      );
      const erreur = alerte?.textContent?.trim() ?? '';
      // Le focus déjà posé sur une erreur (premier champ invalide après un refus, voir focus-erreur.ts dans packages/ui)
      // garde sa partie : elle peut suivre celle du message d'erreur.
      const surErreur =
        focus instanceof HTMLElement && corps.contains(focus) && focus.matches(CIBLES_ERREUR) && visible(focus);
      if (alerte && erreur && erreur !== derniereErreur && !surErreur) courant = pageDe(alerte);
      derniereErreur = erreur;
      afficher(courant);
    };
    const planifier = () => {
      if (!demande && !fini) demande = requestAnimationFrame(mesurer);
    };
    /** Contenu, écran ou préférences changés : le découpage est réessayé, même après un va-et-vient. Un changement de
        taille seul (observateur de taille) ne le réessaie pas : il peut venir du calcul précédent. */
    const planifierApresChangement = () => {
      suivi = SUIVI_INITIAL;
      planifier();
    };
    const suivreFocus = (e: FocusEvent | Event) => {
      if (total > 1 && e.target instanceof HTMLElement && !e.target.closest('[data-fiche-actions-fixes]')) {
        afficher(pageDe(e.target));
      }
    };
    const suivreDefilement = () => {
      if (total > 1) {
        const page = Math.max(0, Math.min(total - 1, Math.round(corps.scrollLeft / pas)));
        if (page !== courant) {
          courant = page;
          publier(titres, courant);
        }
        // Le pied fixe suit la partie affichée (il est placé dans le contenu qui défile).
        cadre.style.setProperty('--fiche-defile', `${corps.scrollLeft}px`);
      }
    };
    const observer = new MutationObserver((mutations) => {
      if (mutations.every((m) => m.target === rail || (m.type === 'childList' && [...m.addedNodes].includes(rail))))
        return;
      const actif = document.activeElement;
      if (actif instanceof HTMLButtonElement && /^Ajouter\b/.test(actif.textContent?.trim() ?? '')) {
        for (const mutation of mutations) {
          for (const n of mutation.addedNodes) {
            if (n instanceof HTMLElement) {
              nouveauChamp ??= n.matches('input, select, textarea')
                ? n
                : n.querySelector<HTMLElement>('input:not([type="hidden"]), select, textarea');
            }
          }
        }
      }
      planifierApresChangement();
    });
    observer.observe(corps, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      // data-aide-ouverte : aide contextuelle d'un champ dépliée ou repliée (DescriptionChamp), qui change la hauteur.
      attributeFilter: ['style', 'hidden', 'open', 'data-active', 'data-aide-ouverte'],
    });
    const ecran = () => {
      etendue = null;
      cadre.removeAttribute('data-fiche-etendue');
      planifierApresChangement();
    };
    window.addEventListener('resize', ecran);
    const dimensions = new ResizeObserver(() => planifier());
    dimensions.observe(cadre);
    dimensions.observe(corps);
    if (corps.firstElementChild) dimensions.observe(corps.firstElementChild);
    const preferences = new MutationObserver(planifierApresChangement);
    preferences.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-densite', 'data-taille', 'data-style', 'data-mur'],
    });
    const clavierCorps = (e: KeyboardEvent) => {
      if (e.target === corps && total > 1 && ['PageDown', 'PageUp'].includes(e.key)) {
        e.preventDefault();
        afficher(courant + (e.key === 'PageDown' ? 1 : -1));
      }
    };
    corps.addEventListener('focusin', suivreFocus);
    corps.addEventListener('invalid', suivreFocus, true);
    corps.addEventListener('scroll', suivreDefilement);
    corps.addEventListener('toggle', planifierApresChangement, true);
    corps.addEventListener('keydown', clavierCorps);
    mesurer();
    return () => {
      fini = true;
      cancelAnimationFrame(demande);
      observer.disconnect();
      dimensions.disconnect();
      preferences.disconnect();
      window.removeEventListener('resize', ecran);
      cadre.removeAttribute('data-fiche-etendue');
      corps.removeEventListener('focusin', suivreFocus);
      corps.removeEventListener('invalid', suivreFocus, true);
      corps.removeEventListener('scroll', suivreDefilement);
      corps.removeEventListener('toggle', planifierApresChangement, true);
      corps.removeEventListener('keydown', clavierCorps);
      retablir();
      rail.remove();
      menu.remove();
    };
  }, [cadre]);
  if (!hote || pagination.titres.length < 2) return null;
  const premiere = pagination.page === 0;
  const derniere = pagination.page === pagination.titres.length - 1;
  /* Précédent et Suivant (critique Verre, constat F48, 11/12/2026) : les parties se parcourent comme des étapes, sans
     viser leur intitulé. Hors du menu des parties (dont les boutons restent un par partie) ; aux bornes, le bouton reste
     atteignable (aria-disabled) pour ne pas perdre le focus, et n'agit pas. */
  const commandesPas = (
    <div className="fiche-pas" role="group" aria-label="Changer de partie">
      <button
        type="button"
        className="fiche-pas__bouton"
        data-sans-focus-erreur
        aria-disabled={premiere || undefined}
        title={
          premiere ? 'Première partie de la fiche' : `Partie précédente : ${pagination.titres[pagination.page - 1]}`
        }
        onClick={() => !premiere && aller.current(pagination.page - 1)}
      >
        Précédent
      </button>
      <button
        type="button"
        className="fiche-pas__bouton"
        data-sans-focus-erreur
        aria-disabled={derniere || undefined}
        title={derniere ? 'Dernière partie de la fiche' : `Partie suivante : ${pagination.titres[pagination.page + 1]}`}
        onClick={() => !derniere && aller.current(pagination.page + 1)}
      >
        Suivant
      </button>
    </div>
  );
  return createPortal(
    <>
      <nav className="fiche-mini-menu" aria-label="Parties de la fiche">
        {pagination.titres.map((titre, i) => (
          <button
            key={i}
            type="button"
            aria-current={pagination.page === i ? 'page' : undefined}
            title={`${titre} — partie ${i + 1} sur ${pagination.titres.length}`}
            onClick={() => aller.current(i)}
            onKeyDown={(e) => {
              const page =
                e.key === 'ArrowRight'
                  ? i + 1
                  : e.key === 'ArrowLeft'
                    ? i - 1
                    : e.key === 'Home'
                      ? 0
                      : e.key === 'End'
                        ? pagination.titres.length - 1
                        : null;
              if (page !== null) {
                e.preventDefault();
                aller.current(page, true);
              }
            }}
          >
            <span aria-hidden="true">{i + 1}</span>
            {pagination.entier ? <span className="fiche-mini-menu__titre">{titre}</span> : titre}
          </button>
        ))}
      </nav>
      {commandesPas}
    </>,
    hote,
  );
}

/** Une seule surveillance pour les fenêtres et tiroirs de la plateforme, y compris ceux rendus en portail et les
    fenêtres ouvertes depuis une autre fenêtre (chacune a son propre découpage). Les fenêtres RETEX gardent leur mise en
    page propre. */
export function FichesSansDefilement() {
  const [cadres, setCadres] = useState<HTMLElement[]>([]);
  const cles = useRef(new WeakMap<HTMLElement, number>());
  const prochaine = useRef(0);
  useEffect(() => {
    let demande = 0;
    const lire = () => {
      demande = 0;
      const suivants = [
        ...document.querySelectorAll<HTMLElement>(
          '.mantine-Modal-content:not(.retex-modal), .mantine-Drawer-content:not(.nav-tiroir)',
        ),
      ];
      for (const e of suivants) if (!cles.current.has(e)) cles.current.set(e, prochaine.current++);
      setCadres((anciens) =>
        anciens.length === suivants.length && anciens.every((e, i) => e === suivants[i]) ? anciens : suivants,
      );
    };
    const observer = new MutationObserver(() => {
      if (!demande) demande = requestAnimationFrame(lire);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    lire();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(demande);
    };
  }, []);
  return cadres.map((cadre) => <FichePaginee key={cles.current.get(cadre)} cadre={cadre} />);
}
