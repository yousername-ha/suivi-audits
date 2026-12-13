/* Jetons de la charte (Dark / Light Neon Analytics) : couleurs, rayons, espacements, points de rupture.
   Source unique : le thème Mantine (theme.ts), la feuille statique (styles.css) et les tests de contraste
   s'y réfèrent. Aucune couleur ni aucun espacement ne doit être codé en dur ailleurs. */

/** Couleurs de marque. */
export const BRAND = {
  encre: '#273049',
  vert: '#7930C5', // alias public historique : accent d'action, sans changement de contrat
  violet: '#7930C5',
  fond: '#F5F4F7',
  surface: '#FFFFFF',
} as const;

/** Signature décorative. Les couleurs de criticité et de méthode restent indépendantes. */
export const NEON = {
  rose: '#F653B5',
  violet: '#A461FF',
  bleu: '#458DFF',
  cyan: '#28C7E8',
  orange: '#FF985B',
  menthe: '#39D6BD',
  clair: { navigation: '#FFFFFF', titre: '#151D38', accent: '#7930C5', doux: '#F1ECF8' },
  sombre: { navigation: '#0C1429', titre: '#FFFFFF', accent: '#CE97FF', doux: '#1C2946' },
} as const;

/** Fiches de travail sobres : proposition claire retenue par le RSSI le 22/11/2026 ; déclinaison sombre assortie. */
export const FICHES = {
  clair: {
    fond: '#FFFFFF',
    encre: '#203244',
    secondaire: '#637184',
    trait: '#B5C2CF',
    separateur: '#E1E7ED',
    accent: '#165463',
    focus: '#2E8999',
    doux: '#F3F7F9',
    bord: '#CCD6DF',
    ombre: '#0F1E30',
  },
  sombre: {
    fond: '#131D2F',
    encre: '#EDF2FA',
    secondaire: '#A8B7CB',
    trait: '#52627A',
    separateur: '#344258',
    accent: '#83C9D5',
    focus: '#77CAD9',
    doux: '#1A293D',
    bord: '#43516A',
    ombre: '#030A16',
  },
} as const;

/** Matrice des risques : encre du texte sur les cases claires et fond d'une case sans niveau défini (les couleurs de niveau
    viennent de la méthode publiée, jamais d'ici). */
export const MATRICE = { encre: '#173f34', neutre: '#e5e9e2' } as const;

/** Calque « santé des indicateurs » de la cartographie : liseré de la couleur d'état au bas d'un processus. Le rouge est
    réservé à un indicateur non atteint ; l'orange signale des indicateurs non mesurés ou sans cible. */
export const SANTE = { ok: '#2f8f5b', ko: '#c2312a', mesure: '#d98a1d' } as const;

type Tuple = readonly [string, string, string, string, string, string, string, string, string, string];

/** Accent violet principal ; nom VERT conservé pour les consommateurs historiques. */
export const VERT: Tuple = [
  '#F7F0FF',
  '#EDDEFC',
  '#DCC0FA',
  '#CE97FF',
  '#BE79F1',
  '#AE61E6',
  '#984BD0',
  '#8436BD',
  '#7930C5',
  '#61239F',
];
/** Encre (textes, en-têtes) : nuance 8 = encre de marque. */
export const ENCRE: Tuple = [
  '#eef1f6',
  '#dce2ec',
  '#b6c2d8',
  '#8ea0c3',
  '#6c83b1',
  '#5672a7',
  '#4a68a3',
  '#3b578f',
  '#14213d',
  '#0b1529',
];
/** Violet (accent) : nuance 7 = violet de marque. */
export const VIOLET: Tuple = [
  '#F7F0FF',
  '#EDDEFC',
  '#DCC0FA',
  '#CE97FF',
  '#BE79F1',
  '#AE61E6',
  '#984BD0',
  '#7930C5',
  '#6925AF',
  '#57208F',
];
/** Gris neutres, assez soutenus pour que le texte secondaire (nuance 6) reste lisible (WCAG AA). */
export const GRIS: Tuple = [
  '#FAF9FC',
  '#F1EFF5',
  '#E5E1EC',
  '#D3CEDF',
  '#B4ADC2',
  '#877D96',
  '#655D74',
  '#51495F',
  '#3D354F',
  '#2A233C',
];
/** Mode sombre (palette « dark » de Mantine) : fond = nuance 7, texte = nuance 0, texte secondaire = nuance 2. */
export const SOMBRE: Tuple = [
  '#F4F5FF',
  '#D5DCEF',
  '#AAB7D3',
  '#7D8DB0',
  '#526181',
  '#334363',
  '#1C2946',
  '#18233E',
  '#0C1328',
  '#080E20',
];

/** Fonds de page et de surface, par mode. En clair, la page est blanche comme les surfaces (décision du RSSI du
    18/11/2026) ; le gris de marque BRAND.fond reste réservé aux en-têtes de tableau des rapports imprimables. */
export const FONDS = {
  clair: { page: BRAND.surface, surface: BRAND.surface, texte: BRAND.encre, secondaire: GRIS[6] },
  sombre: { page: SOMBRE[8], surface: SOMBRE[7], texte: SOMBRE[0], secondaire: SOMBRE[2] },
} as const;

/** Cartographie du SMSI (ADR 0013, CARTO-06) : teintes des objets de la carte, en clair et en sombre.
    marine = SMSI ; bleu = interne (processus de réalisation, SI, périmètre) ; violet = externe (parties intéressées,
    fournisseurs, pilotage) ; orange = enjeux ; vert = support ; gris = hors périmètre, indisponible ; rouge = KO.
    Pour chaque teinte : accent (texte, icône, lien), doux (pastille), fond (boîte, bande), trait (bordure). */
export const TEINTES_CARTE = ['marine', 'bleu', 'violet', 'orange', 'vert', 'gris', 'rouge'] as const;
export type TeinteCarte = (typeof TEINTES_CARTE)[number];
interface Teinte {
  accent: string;
  doux: string;
  fond: string;
  trait: string;
}
interface PaletteCarte {
  /** Fond du canevas, surface des boîtes, textes, surbrillance de recherche, texte sur le SMSI. */
  canevas: string;
  boite: string;
  texte: string;
  secondaire: string;
  surbrillance: string;
  surMarine: string;
  surMarineSecondaire: string;
  teintes: Record<TeinteCarte, Teinte>;
}
export const CARTE: { clair: PaletteCarte; sombre: PaletteCarte } = {
  clair: {
    canevas: '#F5F8FC',
    boite: '#FFFFFF',
    texte: '#102445',
    secondaire: '#56657D',
    surbrillance: '#B07A00',
    surMarine: '#FFFFFF',
    surMarineSecondaire: '#C9D7EE',
    teintes: {
      marine: { accent: '#0B2B55', doux: '#E3EAF5', fond: '#0B2B55', trait: '#0B2B55' },
      bleu: { accent: '#1662D6', doux: '#EAF3FF', fond: '#F2F7FF', trait: '#9DBFF2' },
      violet: { accent: '#6A3FD0', doux: '#F1EAFF', fond: '#F8F5FF', trait: '#C9B5F2' },
      orange: { accent: '#A85808', doux: '#FFF1DE', fond: '#FFF9F1', trait: '#E3B27A' },
      vert: { accent: '#18763F', doux: '#E5F6EC', fond: '#F1FAF4', trait: '#A6D9BA' },
      gris: { accent: '#56657D', doux: '#EEF1F5', fond: '#F8F9FB', trait: '#B9C3D0' },
      rouge: { accent: '#C2312A', doux: '#FDECEC', fond: '#FFF6F6', trait: '#EBA9A5' },
    },
  },
  sombre: {
    canevas: '#0F1726',
    boite: '#18233A',
    texte: '#E6ECF5',
    secondaire: '#A9B6CA',
    surbrillance: '#F2C14E',
    surMarine: '#FFFFFF',
    surMarineSecondaire: '#D3DEF2',
    teintes: {
      marine: { accent: '#9DB8E8', doux: '#22355A', fond: '#2B4C80', trait: '#5B7DB5' },
      bleu: { accent: '#7FB0FF', doux: '#1B2E4F', fond: '#16243D', trait: '#3B5D94' },
      violet: { accent: '#B9A2FF', doux: '#2C2550', fond: '#1D1B36', trait: '#5B4C9A' },
      orange: { accent: '#F4B060', doux: '#3A2A14', fond: '#241C14', trait: '#8A6332' },
      vert: { accent: '#6FD69A', doux: '#173A29', fond: '#14261E', trait: '#2F6B4B' },
      gris: { accent: '#A9B6CA', doux: '#253247', fond: '#1A2333', trait: '#4A5870' },
      rouge: { accent: '#FF8F87', doux: '#41201F', fond: '#2A1819', trait: '#8A3E3A' },
    },
  },
};
/** Variables CSS de la carte (--carte-*) pour un mode. */
export function variablesCarte(p: PaletteCarte): Record<string, string> {
  const v: Record<string, string> = {
    '--carte-canevas': p.canevas,
    '--carte-boite': p.boite,
    '--carte-texte': p.texte,
    '--carte-secondaire': p.secondaire,
    '--carte-surbrillance': p.surbrillance,
    '--carte-sur-marine': p.surMarine,
    '--carte-sur-marine-secondaire': p.surMarineSecondaire,
  };
  for (const [k, t] of Object.entries(p.teintes)) for (const [n, c] of Object.entries(t)) v[`--carte-${k}-${n}`] = c;
  return v;
}

/** Tableau de bord « verre et relief » de l'accueil (ADR 0069) : teintes des seuils et des métriques.
    remplissage : barre, arc ou part, toujours cerné du contour, qui porte le contraste de l'élément graphique
    (WCAG 1.4.11) ; texte : chiffre coloré ; doux : fond de pastille ; surface : verre posé sur le fond de page. */
export const TEINTES_SEUIL = ['vert', 'orange', 'rouge', 'violet', 'bleu', 'gris'] as const;
export type TeinteSeuil = (typeof TEINTES_SEUIL)[number];
interface PaletteTableauDeBord {
  remplissage: Record<TeinteSeuil, string>;
  texte: Record<TeinteSeuil, string>;
  doux: Record<TeinteSeuil, string>;
  contour: string;
  surface: string;
}
export const TABLEAU_DE_BORD: { clair: PaletteTableauDeBord; sombre: PaletteTableauDeBord } = {
  clair: {
    remplissage: {
      vert: '#278A58',
      orange: '#EA8A1A',
      rouge: '#D63A30',
      violet: '#A461FF',
      bleu: '#458DFF',
      gris: '#7A887F',
    },
    texte: {
      vert: '#17633F',
      orange: '#8F4D00',
      rouge: '#9E1F18',
      violet: '#4F3FA1',
      bleu: '#24478A',
      gris: '#51495F',
    },
    doux: {
      vert: '#CBE9D6',
      orange: '#FDE2B9',
      rouge: '#F8CFCB',
      violet: '#DDD8F4',
      bleu: '#D6E0F1',
      gris: '#E5E1EC',
    },
    contour: '#273049',
    surface: '#FFFFFF',
  },
  sombre: {
    remplissage: {
      vert: '#3FAE74',
      orange: '#E89A3C',
      rouge: '#E5645A',
      violet: '#A461FF',
      bleu: '#458DFF',
      gris: '#8E9B92',
    },
    texte: {
      vert: '#7FD9A6',
      orange: '#F6BD77',
      rouge: '#FF9C93',
      violet: '#C3B8FF',
      bleu: '#A9C4F5',
      gris: '#D5DCEF',
    },
    doux: {
      vert: '#173A29',
      orange: '#3A2A14',
      rouge: '#41201F',
      violet: '#2C2550',
      bleu: '#1B2E4F',
      gris: '#253247',
    },
    contour: '#AAB7D3',
    surface: '#18233E',
  },
};
/** Variables CSS du tableau de bord (--tdb-*) pour un mode. */
export function variablesTableauDeBord(p: PaletteTableauDeBord): Record<string, string> {
  const v: Record<string, string> = { '--tdb-contour': p.contour };
  for (const k of TEINTES_SEUIL) {
    v[`--tdb-${k}-remplissage`] = p.remplissage[k];
    v[`--tdb-${k}-texte`] = p.texte[k];
    v[`--tdb-${k}-doux`] = p.doux[k];
  }
  return v;
}

/** Rayons : de 6 à 12 px, conformément à la charte (inchangés par la refonte Neon : le test de contraste les borne). */
export const RAYONS = { xs: '6px', sm: '8px', md: '10px', lg: '12px', xl: '12px' } as const;

/** Densités de travail (21/11/2026). Le normal est plus resserré que l'ancien compact : les grandes marges,
    commandes et lignes suivent maintenant le même réglage. La taille d'affichage reste une préférence distincte. */
export const DENSITES = {
  /* 7.6.1 (retour du RSSI du 23/11/2026 : la 7.6.0 « trop compacte et trop petite ») : la densité normale retrouve les
     espacements de la 7.5 et des commandes à la hauteur par défaut de la charte ; l'ancienne densité normale de la 7.6.0
     devient la densité compacte, au choix de chacun. */
  normale: {
    espacements: {
      '2xs': '0.25rem',
      xs: '0.5rem',
      sm: '0.75rem',
      md: '1rem',
      lg: '1.5rem',
      xl: '2rem',
      '2xl': '3rem',
    },
    variables: {
      '--suivi-entete-h': '3.25rem',
      '--suivi-nav-l': '15rem',
      '--suivi-marge-page': 'clamp(0.75rem, 1vw, 1.5rem)',
      '--suivi-controle-h': '2.25rem',
      '--suivi-petit-controle-h': '1.875rem',
      '--suivi-controle-px': '0.875rem',
      '--suivi-ligne-h': '2.75rem',
      '--suivi-ligne-riche-h': '5.5rem',
      '--suivi-nav-ligne-h': '2.5rem',
      '--suivi-nav-enfant-h': '2.25rem',
      '--suivi-carte-padding': '1rem',
      '--suivi-cellule-py': '0.5rem',
      '--suivi-section-gap': '1rem',
      '--suivi-titre-page': '1.625rem',
      '--suivi-titre-section': '1.1875rem',
      '--suivi-chiffre': '1.75rem',
      '--suivi-graphique-h': '17rem',
      '--suivi-padding-dialogue': '1rem',
      '--suivi-statut-h': '1.5rem',
    },
  },
  compacte: {
    espacements: {
      '2xs': '0.125rem',
      xs: '0.25rem',
      sm: '0.375rem',
      md: '0.625rem',
      lg: '0.75rem',
      xl: '1rem',
      '2xl': '1.5rem',
    },
    variables: {
      '--suivi-entete-h': '2.75rem',
      '--suivi-nav-l': '14rem',
      '--suivi-marge-page': 'clamp(0.625rem, 0.8vw, 1.25rem)',
      '--suivi-controle-h': '1.875rem',
      '--suivi-petit-controle-h': '1.625rem',
      '--suivi-controle-px': '0.625rem',
      '--suivi-ligne-h': '2.25rem',
      '--suivi-ligne-riche-h': '4.5rem',
      '--suivi-nav-ligne-h': '2.125rem',
      '--suivi-nav-enfant-h': '1.875rem',
      '--suivi-carte-padding': '0.75rem',
      '--suivi-cellule-py': '0.375rem',
      '--suivi-section-gap': '0.75rem',
      '--suivi-titre-page': '1.375rem',
      '--suivi-titre-section': '1.0625rem',
      '--suivi-chiffre': '1.5rem',
      '--suivi-graphique-h': '15rem',
      '--suivi-padding-dialogue': '0.875rem',
      '--suivi-statut-h': '1.375rem',
    },
  },
  confortable: {
    espacements: {
      '2xs': '0.25rem',
      xs: '0.625rem',
      sm: '1rem',
      md: '1.25rem',
      lg: '2rem',
      xl: '2rem',
      '2xl': '3rem',
    },
    variables: {
      '--suivi-entete-h': '3.75rem',
      '--suivi-nav-l': '15.5rem',
      '--suivi-marge-page': 'clamp(0.75rem, 1vw, 2rem)',
      '--suivi-controle-h': '2.25rem',
      '--suivi-petit-controle-h': '1.875rem',
      '--suivi-controle-px': '0.875rem',
      '--suivi-ligne-h': '3rem',
      '--suivi-ligne-riche-h': '6.5rem',
      '--suivi-nav-ligne-h': '2.75rem',
      '--suivi-nav-enfant-h': '2.5rem',
      '--suivi-carte-padding': '1.25rem',
      '--suivi-cellule-py': '0.625rem',
      '--suivi-section-gap': '1.25rem',
      '--suivi-titre-page': '1.625rem',
      '--suivi-titre-section': '1.25rem',
      '--suivi-chiffre': '2rem',
      '--suivi-graphique-h': '19rem',
      '--suivi-padding-dialogue': '1.25rem',
      '--suivi-statut-h': '1.625rem',
    },
  },
} as const;
export const ESPACEMENTS = DENSITES.normale.espacements;

/** Même source pour les styles statiques CSP et pour les contrôles de géométrie. */
export function variablesDensite(densite: keyof typeof DENSITES): Record<string, string> {
  const profil = DENSITES[densite];
  return {
    ...Object.fromEntries(
      Object.entries(profil.espacements).map(([nom, valeur]) => [`--mantine-spacing-${nom}`, valeur]),
    ),
    ...profil.variables,
  };
}

/** Points de rupture (largeur de fenêtre) : téléphone < 576, tablette 576 à 1024, bureau 1024 à 1440,
    large 1440 à 1920, très large 1920 à 2560, ultra au-delà de 2560 px. « sm » (768) reste pour les menus. */
export const POINTS_DE_RUPTURE = {
  xs: '36em',
  sm: '48em',
  md: '64em',
  lg: '90em',
  xl: '120em',
  xxl: '160em',
} as const;

/** « Lexend repli » (styles.css) : police locale aux dimensions de Lexend, affichée tant que Lexend se charge (lot « charte
    CSS » du 24/11/2026) ; limitée aux caractères de Lexend, elle ne remplace aucune autre police une fois Lexend chargée. */
export const POLICE =
  '"Lexend", "Lexend repli", -apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif';
export const POLICE_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';

/* ---------------------------------------------------------------- Contraste (WCAG 2.1) */
const lin = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
export function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const v =
    h.length === 3 ? [...h].map((x) => parseInt(x + x, 16)) : [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * lin(v[0]!) + 0.7152 * lin(v[1]!) + 0.0722 * lin(v[2]!);
}
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

/** Couleurs d'état de Mantine (rouge, orange, jaune, vert, sarcelle, bleu, violet), assombries pour le contraste WCAG AA
    (l'audit d'accessibilité automatique a relevé 2,1 à 3,9 pour 4,5 attendus avec les nuances par défaut).
    fond : fond plein sous texte blanc ; survol : fond plein survolé ; texte : texte des variantes légère et contour
    sur la teinte de l'état (nuance 6 de Mantine, 10 à 15 % d'opacité) ; teinte : cette nuance 6. */
export const ETATS = {
  red: { fond: '#C92A2A', survol: '#B12525', texte: '#A82424', teinte: '#FA5252' },
  orange: { fond: '#CE440E', survol: '#B53C0C', texte: '#A03E08', teinte: '#FD7E14' },
  yellow: { fond: '#AC5900', survol: '#974E00', texte: '#925500', teinte: '#FAB005' },
  green: { fond: '#29833B', survol: '#247334', texte: '#206D2F', teinte: '#40C057' },
  teal: { fond: '#087F5B', survol: '#077050', texte: '#066A4C', teinte: '#12B886' },
  blue: { fond: '#1971C2', survol: '#1663AB', texte: '#145B9C', teinte: '#228BE6' },
  violet: { fond: '#6741D9', survol: '#5B37C4', texte: '#5A2FB0', teinte: '#7950F2' },
} as const;
export type EtatCouleur = keyof typeof ETATS;

/** Fonds du style global « Clair » (Paramètres > Apparence), posés par `html[data-style='clair']` en mode clair. */
export const STYLE_CLAIR = { page: '#faf9fc', surfaceDouce: '#f5f2fa' } as const;

/** Style « Verre », cohérence du système visuel (critique Verre du 11/12/2026, lot S, verre-systeme.css) : couleurs posées
    par la feuille et fonds contre lesquels COUPLES_CONTRASTE les vérifie.
    surface : surface opaque du verre (--verre-surface-opaque de verre.css), mêlée à la teinte des pastilles légères ;
    surfaceFenetre : celle des fenêtres teintées de bleu (essai « verre 2 », sombre) ; texteIndicatif : textes indicatifs des
    champs en clair (--verre-discret) ; rouge et orange : accents de la carte d'un cran plus foncés en clair (ETATS) ou plus
    clair en sombre ; pastillesSombre : nuance 2 pour indigo et encre sur le bleu, sinon 3 de chaque teinte, texte des variantes légères en sombre (Mantine pour les
    teintes par défaut, la charte pour violet, suivi et encre). */
export const VERRE_SYSTEME = {
  clair: {
    surface: '#F8F9FC',
    texteIndicatif: '#5D6380',
    rouge: ETATS.red.texte,
    orange: ETATS.orange.texte,
  },
  sombre: { surface: '#102966', surfaceFenetre: '#0E1631', rouge: '#FFB3AD' },
  pastillesSombre: {
    red: '#FFA8A8',
    pink: '#FAA2C1',
    grape: '#E599F7',
    violet: VIOLET[3],
    indigo: '#BAC8FF',
    blue: '#74C0FC',
    cyan: '#66D9E8',
    teal: '#63E6BE',
    green: '#8CE99A',
    lime: '#C0EB75',
    yellow: '#FFE066',
    orange: '#FFC078',
    suivi: VERT[3],
    encre: ENCRE[2],
  },
} as const;

/** Sceau décoratif de l'écran de connexion : écu tricolore assombri, posé sur le fond de la navigation vert profond. */
export const SCEAU = { bleu: '#00005E', blanc: '#B9C4BD', rouge: '#9C0A14' } as const;

/** Menu latéral bleu nuit opaque (refonte Neon, retenu le 13/11/2026) : identique dans les deux thèmes, le contenu
    garde son propre thème. Une teinte par identité d'entrée (famille ou page), jamais par position : réordonner le menu
    ne change pas la couleur d'une entrée. Les pictogrammes sont décoratifs, le libellé porte l'information. */
export const IDENTITES_MENU = [
  'dashboard',
  'organisation',
  'pilotage',
  'risques',
  'conformite',
  'actions',
  'resilience',
  'documents',
  'plateforme',
  'parametres',
  'compte',
  'aide',
  'mur',
] as const;
export type IdentiteMenu = (typeof IDENTITES_MENU)[number];
export const MENU = {
  /** Dégradé linéaire (haut → milieu → bas) et halo pétrole en bas à gauche ; aucune transparence globale. */
  fond: { haut: '#14233D', milieu: '#142C45', bas: '#143239', halo: '#173F45' },
  texte: '#EDF4FF',
  secondaire: '#BDCFE0',
  destination: '#C4D5E6',
  selection: '#FFFFFF',
  trait: '#42617B',
  survol: '#213E53',
  survolTrait: '#56758D',
  focus: '#A9E6F2',
  commande: '#E2EFF9',
  commandeTrait: '#52758B',
  /** Fonds de sélection, mêlés à la teinte de l'entrée : famille dépliée et destination ouverte. */
  selectionTrait: '#284959',
  familleFond: '#142B40',
  familleFin: '#173244',
  destinationFond: '#102B40',
  destinationFin: '#204351',
  teintes: {
    dashboard: '#BB96F5',
    organisation: '#78D69A',
    pilotage: '#7AAFFF',
    risques: '#F2BE57',
    conformite: '#62D4DC',
    actions: '#F0A265',
    resilience: '#F37B86',
    documents: '#D0B28B',
    plateforme: '#B5C1D6',
    parametres: '#B6D17D',
    compte: '#CFB4F4',
    aide: '#CAB0D7',
    mur: '#7FC5EF',
  } satisfies Record<IdentiteMenu, string>,
} as const;
/** Barres de défilement (`scrollbar-color`, lot « charte CSS » du 24/11/2026) : pouce et piste par thème, menu bleu nuit
    (commun aux deux thèmes) et teintes nettement contrastées sous « contraste renforcé » (`prefers-contrast: more`).
    La piste est transparente : le pouce garde au moins 3:1 avec chaque fond qu'il survole (WCAG 1.4.11, couples
    vérifiés par le test de contraste). */
export const BARRES_DEFILEMENT = {
  clair: { pouce: GRIS[5], piste: 'transparent' },
  sombre: { pouce: SOMBRE[3], piste: 'transparent' },
  menu: { pouce: MENU.secondaire, piste: 'transparent' },
  contraste: {
    clair: { pouce: FONDS.clair.texte, piste: FONDS.clair.surface },
    sombre: { pouce: FONDS.sombre.texte, piste: FONDS.sombre.page },
    menu: { pouce: MENU.selection, piste: MENU.fond.haut },
  },
} as const;

/** Variables CSS du menu (--menu-*), communes aux deux thèmes. */
export function variablesMenu(): Record<string, string> {
  const v: Record<string, string> = {
    '--menu-fond-haut': MENU.fond.haut,
    '--menu-fond-milieu': MENU.fond.milieu,
    '--menu-fond-bas': MENU.fond.bas,
    '--menu-fond-halo': MENU.fond.halo,
    '--menu-texte': MENU.texte,
    '--menu-secondaire': MENU.secondaire,
    '--menu-destination': MENU.destination,
    '--menu-selection': MENU.selection,
    '--menu-trait': MENU.trait,
    '--menu-survol': MENU.survol,
    '--menu-survol-trait': MENU.survolTrait,
    '--menu-focus': MENU.focus,
    '--menu-commande': MENU.commande,
    '--menu-commande-trait': MENU.commandeTrait,
    '--menu-selection-trait': MENU.selectionTrait,
    '--menu-famille-fond': MENU.familleFond,
    '--menu-famille-fin': MENU.familleFin,
    '--menu-destination-fond': MENU.destinationFond,
    '--menu-destination-fin': MENU.destinationFin,
  };
  for (const [id, c] of Object.entries(MENU.teintes)) v[`--menu-teinte-${id}`] = c;
  return v;
}

/** Couleur `#rgb` ou `#rrggbb` à l'opacité `alpha` (bornée entre 0 et 1), pour un dessin sur canevas dont la teinte
    vient d'une variable de la charte. Une valeur non hexadécimale est rendue telle quelle. */
export function transparence(couleur: string, alpha: number): string {
  const h = couleur.trim().replace('#', '');
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(h)) return couleur;
  const n = parseInt(h.length === 3 ? [...h].map((c) => c + c).join('') : h, 16);
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 1000) / 1000;
  return `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${a})`;
}

/** Couleur obtenue en posant `couleur` à l'opacité `alpha` sur `fond` (variantes légères de Mantine). */
export function melange(couleur: string, alpha: number, fond: string): string {
  const v = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [c, f] = [v(couleur), v(fond)];
  return (
    '#' +
    c
      .map((x, i) =>
        Math.round(x! * alpha + f[i]! * (1 - alpha))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** Couples texte / fond utilisés par l'interface, avec le seuil WCAG AA attendu (4,5 texte, 3 composants). */
export const COUPLES_CONTRASTE: { nom: string; texte: string; fond: string; seuil: number }[] = [
  // Menu bleu nuit : textes sur les deux extrémités du dégradé et sur le survol ; pictogrammes (objets graphiques, 3:1).
  ...(
    [
      ['haut', MENU.fond.haut],
      ['bas', MENU.fond.bas],
      ['halo', MENU.fond.halo],
      ['survol', MENU.survol],
    ] as const
  ).flatMap(([lieu, fond]) => [
    { nom: `Menu : libellé de famille (${lieu})`, texte: MENU.texte, fond, seuil: 4.5 },
    { nom: `Menu : texte secondaire (${lieu})`, texte: MENU.secondaire, fond, seuil: 4.5 },
    { nom: `Menu : destination (${lieu})`, texte: MENU.destination, fond, seuil: 4.5 },
  ]),
  ...IDENTITES_MENU.flatMap((id) =>
    (['haut', 'bas'] as const).map((lieu) => ({
      nom: `Menu : pictogramme ${id} (${lieu})`,
      texte: MENU.teintes[id],
      fond: MENU.fond[lieu],
      seuil: 3,
    })),
  ),
  // Pastilles du menu (décision du RSSI du 10/12/2026, « Rouge = critique seul », styles.css et verre-typo.css) : rouge des
  // alertes critiques ; gris neutre de tout autre compteur, en clair (gray.9 sur gray.3) et en sombre (gray.0 sur gray.7).
  { nom: 'Menu : pastille rouge des alertes critiques', texte: '#FFFFFF', fond: '#C92A2A', seuil: 4.5 },
  { nom: 'Menu : pastille neutre (clair)', texte: GRIS[9], fond: GRIS[3], seuil: 4.5 },
  { nom: 'Menu : pastille neutre (sombre)', texte: GRIS[0], fond: GRIS[7], seuil: 4.5 },
  ...(['clair', 'sombre'] as const).flatMap((mode) => [
    { nom: `Neon : titre navigation (${mode})`, texte: NEON[mode].titre, fond: NEON[mode].navigation, seuil: 4.5 },
    {
      nom: `Neon : texte secondaire navigation (${mode})`,
      texte: FONDS[mode].secondaire,
      fond: NEON[mode].navigation,
      seuil: 4.5,
    },
    { nom: `Neon : sélection et focus (${mode})`, texte: NEON[mode].accent, fond: NEON[mode].doux, seuil: 4.5 },
  ]),
  { nom: 'texte sur fond de page (clair)', texte: FONDS.clair.texte, fond: FONDS.clair.page, seuil: 4.5 },
  { nom: 'texte sur surface (clair)', texte: FONDS.clair.texte, fond: FONDS.clair.surface, seuil: 4.5 },
  { nom: 'texte secondaire sur surface (clair)', texte: FONDS.clair.secondaire, fond: FONDS.clair.surface, seuil: 4.5 },
  { nom: 'texte secondaire sur fond (clair)', texte: FONDS.clair.secondaire, fond: FONDS.clair.page, seuil: 4.5 },
  { nom: 'bouton principal (clair)', texte: '#FFFFFF', fond: VERT[8], seuil: 4.5 },
  { nom: 'lien vert sur surface (clair)', texte: VERT[8], fond: FONDS.clair.surface, seuil: 4.5 },
  { nom: 'accent violet (clair)', texte: '#FFFFFF', fond: VIOLET[7], seuil: 4.5 },
  { nom: 'puce légère verte (clair)', texte: VERT[8], fond: VERT[0], seuil: 4.5 },
  { nom: 'puce légère violette (clair)', texte: VIOLET[7], fond: VIOLET[0], seuil: 4.5 },
  ...(
    [
      ['page', STYLE_CLAIR.page],
      ['surface douce', STYLE_CLAIR.surfaceDouce],
    ] as const
  ).flatMap(([nom, fond]) => [
    { nom: `style Clair : texte sur ${nom}`, texte: FONDS.clair.texte, fond, seuil: 4.5 },
    { nom: `style Clair : texte secondaire sur ${nom}`, texte: FONDS.clair.secondaire, fond, seuil: 4.5 },
    { nom: `style Clair : lien vert sur ${nom}`, texte: VERT[8], fond, seuil: 4.5 },
    ...(Object.keys(ETATS) as EtatCouleur[]).map((k) => ({
      nom: `style Clair : état ${k}, texte léger sur ${nom}, teinte 15 %`,
      texte: ETATS[k].texte,
      fond: melange(ETATS[k].teinte, 0.15, fond),
      seuil: 4.5,
    })),
  ]),
  { nom: 'texte sur fond de page (sombre)', texte: FONDS.sombre.texte, fond: FONDS.sombre.page, seuil: 4.5 },
  { nom: 'texte sur surface (sombre)', texte: FONDS.sombre.texte, fond: FONDS.sombre.surface, seuil: 4.5 },
  {
    nom: 'texte secondaire sur surface (sombre)',
    texte: FONDS.sombre.secondaire,
    fond: FONDS.sombre.surface,
    seuil: 4.5,
  },
  { nom: 'bouton principal (sombre)', texte: '#FFFFFF', fond: VERT[7], seuil: 4.5 },
  { nom: 'lien vert sur surface (sombre)', texte: VERT[3], fond: FONDS.sombre.surface, seuil: 4.5 },
  ...(Object.keys(ETATS) as EtatCouleur[]).flatMap((k) => [
    { nom: `état ${k} : texte blanc sur fond plein`, texte: '#FFFFFF', fond: ETATS[k].fond, seuil: 4.5 },
    { nom: `état ${k} : texte blanc sur fond plein survolé`, texte: '#FFFFFF', fond: ETATS[k].survol, seuil: 4.5 },
    ...(
      [
        ['page (clair)', FONDS.clair.page],
        ['surface (clair)', FONDS.clair.surface],
      ] as const
    ).flatMap(([nom, fond]) =>
      [0.1, 0.15, 0.3].map((alpha) => ({
        nom: `état ${k} : texte léger sur ${nom}, teinte ${alpha * 100} %`,
        texte: ETATS[k].texte,
        fond: melange(ETATS[k].teinte, alpha, fond),
        seuil: 4.5,
      })),
    ),
  ]),
  { nom: 'onglet actif (sombre)', texte: VERT[2], fond: FONDS.sombre.page, seuil: 4.5 },
  // Style « Verre », lot S (critique du 11/12/2026, verre-systeme.css). Pastilles légères sur fond opaque : en sombre, la
  // nuance 3 sur sa teinte à 16 % de la surface ; en clair, le texte léger de la charte sur sa teinte à 10 %.
  ...(Object.entries(VERRE_SYSTEME.pastillesSombre) as [string, string][]).flatMap(([k, texte]) =>
    (
      [
        ['surface', VERRE_SYSTEME.sombre.surface],
        ['fenêtre teintée', VERRE_SYSTEME.sombre.surfaceFenetre],
      ] as const
    ).map(([lieu, surface]) => ({
      nom: `Verre sombre : pastille ${k} sur ${lieu}`,
      texte,
      fond: melange(texte, 0.16, surface),
      seuil: 4.5,
    })),
  ),
  ...(Object.keys(ETATS) as EtatCouleur[]).map((k) => ({
    nom: `Verre clair : pastille ${k}`,
    texte: ETATS[k].texte,
    fond: melange(ETATS[k].texte, 0.1, VERRE_SYSTEME.clair.surface),
    seuil: 4.5,
  })),
  ...(
    [
      ['suivi', VERT[9]],
      ['gris', GRIS[9]],
      ['encre', ENCRE[9]],
    ] as const
  ).map(([k, texte]) => ({
    nom: `Verre clair : pastille ${k}`,
    texte,
    fond: melange(texte, 0.1, VERRE_SYSTEME.clair.surface),
    seuil: 4.5,
  })),
  // Fonds les plus défavorables relevés par la critique (pixels mesurés sous le verre, halos et teintes compris).
  { nom: 'Verre clair : surtitre de l’alerte critique', texte: VERRE_SYSTEME.clair.rouge, fond: '#EED4D5', seuil: 4.5 },
  { nom: 'Verre clair : niveau « Maximale »', texte: VERRE_SYSTEME.clair.rouge, fond: '#E8D6D9', seuil: 4.5 },
  { nom: 'Verre clair : puce « Exploitable »', texte: VERRE_SYSTEME.clair.orange, fond: '#ECEAEA', seuil: 4.5 },
  { nom: 'Verre sombre : priorité P1', texte: VERRE_SYSTEME.sombre.rouge, fond: '#534C52', seuil: 4.5 },
  {
    nom: 'Verre sombre : surtitre de l’alerte critique',
    texte: VERRE_SYSTEME.sombre.rouge,
    fond: '#463337',
    seuil: 4.5,
  },
  { nom: 'Verre clair : texte indicatif', texte: VERRE_SYSTEME.clair.texteIndicatif, fond: '#FFFFFF', seuil: 4.5 },
  {
    nom: 'Verre clair : texte indicatif sur surface',
    texte: VERRE_SYSTEME.clair.texteIndicatif,
    fond: VERRE_SYSTEME.clair.surface,
    seuil: 4.5,
  },
  ...(['teal', 'yellow', 'blue', 'violet', 'orange'] as const).map((k) => ({
    nom: `Verre clair : étape ou présence du parcours ISO (${k})`,
    texte: ETATS[k].texte,
    fond: '#EDEEF2',
    seuil: 4.5,
  })),
  { nom: 'bordure de champ (clair)', texte: GRIS[5], fond: FONDS.clair.surface, seuil: 3 },
  { nom: 'bordure de champ (sombre)', texte: SOMBRE[3], fond: FONDS.sombre.surface, seuil: 3 },
  ...(['clair', 'sombre'] as const).flatMap((m) => {
    const p = CARTE[m];
    return [
      { nom: `carte : texte sur boîte (${m})`, texte: p.texte, fond: p.boite, seuil: 4.5 },
      { nom: `carte : texte secondaire sur boîte (${m})`, texte: p.secondaire, fond: p.boite, seuil: 4.5 },
      { nom: `carte : texte sur canevas (${m})`, texte: p.texte, fond: p.canevas, seuil: 4.5 },
      { nom: `carte : texte sur le SMSI (${m})`, texte: p.surMarine, fond: p.teintes.marine.fond, seuil: 4.5 },
      {
        nom: `carte : sous-titre du SMSI (${m})`,
        texte: p.surMarineSecondaire,
        fond: p.teintes.marine.fond,
        seuil: 4.5,
      },
      { nom: `carte : surbrillance sur canevas (${m})`, texte: p.surbrillance, fond: p.canevas, seuil: 3 },
      ...TEINTES_CARTE.filter((k) => k !== 'marine').flatMap((k) => {
        const t = p.teintes[k];
        return [
          { nom: `carte ${k} : accent sur fond (${m})`, texte: t.accent, fond: t.fond, seuil: 4.5 },
          { nom: `carte ${k} : accent sur pastille (${m})`, texte: t.accent, fond: t.doux, seuil: 4.5 },
          { nom: `carte ${k} : accent sur boîte (${m})`, texte: t.accent, fond: p.boite, seuil: 4.5 },
          { nom: `carte ${k} : lien sur canevas (${m})`, texte: t.accent, fond: p.canevas, seuil: 3 },
          { nom: `carte ${k} : texte sur fond (${m})`, texte: p.texte, fond: t.fond, seuil: 4.5 },
          { nom: `carte ${k} : texte secondaire sur fond (${m})`, texte: p.secondaire, fond: t.fond, seuil: 4.5 },
          // Graphiques du tableau de bord (UI-02) : élément graphique sur la surface des cartes (WCAG 1.4.11).
          { nom: `graphique ${k} sur surface (${m})`, texte: t.accent, fond: FONDS[m].surface, seuil: 3 },
        ];
      }),
    ];
  }),
  // Tableau de bord « verre et relief » (ADR 0069) : textes et pastilles sur le verre, contour des métriques.
  ...(['clair', 'sombre'] as const).flatMap((m) => {
    const p = TABLEAU_DE_BORD[m];
    return [
      { nom: `tableau de bord : contour des métriques sur verre (${m})`, texte: p.contour, fond: p.surface, seuil: 3 },
      { nom: `tableau de bord : texte sur verre (${m})`, texte: FONDS[m].texte, fond: p.surface, seuil: 4.5 },
      {
        nom: `tableau de bord : texte secondaire sur verre (${m})`,
        texte: FONDS[m].secondaire,
        fond: p.surface,
        seuil: 4.5,
      },
      ...TEINTES_SEUIL.flatMap((k) => [
        { nom: `tableau de bord ${k} : chiffre sur verre (${m})`, texte: p.texte[k], fond: p.surface, seuil: 4.5 },
        { nom: `tableau de bord ${k} : texte de pastille (${m})`, texte: p.texte[k], fond: p.doux[k], seuil: 4.5 },
      ]),
    ];
  }),
  // Barres de défilement (WCAG 1.4.11, 3:1) : piste transparente, le pouce est vérifié sur chaque fond qu'il survole.
  ...(
    [
      ['clair', 'surface', FONDS.clair.surface],
      ['clair', 'surface douce', GRIS[0]],
      ['clair', 'page du style Clair', STYLE_CLAIR.page],
      ['clair', 'surface douce du style Clair', STYLE_CLAIR.surfaceDouce],
      ['clair', 'fiche, fond doux', FICHES.clair.doux],
      ['sombre', 'surface', FONDS.sombre.surface],
      ['sombre', 'page', FONDS.sombre.page],
      ['sombre', 'surface douce', SOMBRE[6]],
      ['sombre', 'fiche', FICHES.sombre.fond],
    ] as const
  ).map(([m, nom, fond]) => ({
    nom: `barre de défilement : pouce sur ${nom} (${m})`,
    texte: BARRES_DEFILEMENT[m].pouce,
    fond,
    seuil: 3,
  })),
  ...(['haut', 'milieu', 'bas', 'halo'] as const).map((lieu) => ({
    nom: `barre de défilement : pouce sur le menu (${lieu})`,
    texte: BARRES_DEFILEMENT.menu.pouce,
    fond: MENU.fond[lieu],
    seuil: 3,
  })),
  // Contraste renforcé (prefers-contrast: more) : pouce et piste nettement séparés, au niveau du texte (7:1).
  ...(['clair', 'sombre', 'menu'] as const).map((m) => ({
    nom: `barre de défilement, contraste renforcé : pouce sur piste (${m})`,
    texte: BARRES_DEFILEMENT.contraste[m].pouce,
    fond: BARRES_DEFILEMENT.contraste[m].piste,
    seuil: 7,
  })),
];
