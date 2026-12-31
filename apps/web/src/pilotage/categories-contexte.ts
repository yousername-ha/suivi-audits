/* Catégories de la présentation « Périmètre et contexte » (refonte Neon, lot 3, ADR 0093). Les champs Interfaces et
   Enjeux restent des textes libres : seule une catégorie écrite explicitement par la personne classe une ligne ; le reste
   est présenté dans « À préciser ». Aucune donnée n'est réécrite, ni à l'ouverture ni à l'enregistrement. */
export type FamilleContexte = 'issues' | 'interfaces';
export type TextesContexte = { premier: string; second: string; aPreciser: string };

export const CATEGORIES_CONTEXTE = {
  issues: [
    { id: 'interne', titre: 'Enjeux internes', repere: 'IN', aide: 'Dans l’organisation' },
    { id: 'externe', titre: 'Enjeux externes', repere: 'EXT', aide: 'Dans son environnement' },
  ],
  interfaces: [
    { id: 'interface', titre: 'Interfaces', repere: 'INT', aide: 'Échanges et points de contact' },
    { id: 'dependance', titre: 'Dépendances', repere: 'DEP', aide: 'Services et ressources nécessaires' },
  ],
} as const;

const normaliser = (texte: string) => texte.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr').trim();

/** Présentation fidèle des deux champs historiques : seule une catégorie explicite autorise un classement.
 * Les préfixes « Interne : … », « [Externe] … » et les titres sur leur propre ligne sont reconnus.
 * Le contenu des catégories reste brut pour pouvoir aussi l'utiliser dans les zones de saisie. */
export function lignesClassees(texte: string, famille: FamilleContexte) {
  const lignes: { index: number; groupe: keyof TextesContexte; contenu: string; prefixe: string }[] = [];
  const noms: Record<string, keyof TextesContexte> = {
    'a preciser': 'aPreciser',
    'non classe': 'aPreciser',
    'non classes': 'aPreciser',
    ...(famille === 'issues'
      ? {
          interne: 'premier',
          internes: 'premier',
          'enjeu interne': 'premier',
          'enjeux internes': 'premier',
          externe: 'second',
          externes: 'second',
          'enjeu externe': 'second',
          'enjeux externes': 'second',
        }
      : { interface: 'premier', interfaces: 'premier', dependance: 'second', dependances: 'second' }),
  };
  let groupe: keyof TextesContexte = 'aPreciser';
  for (const [index, ligne] of texte.split(/\r?\n/).entries()) {
    const recherche = ligne.trim().replace(/^[-*•]\s+/, '');
    const prefixe = recherche.match(/^\[([^\]]+)\]\s*(.*)$/) ?? recherche.match(/^([^:]+):\s?(.*)$/);
    const nom = prefixe?.[1] ?? recherche;
    const cle = normaliser(nom);
    const cible = Object.hasOwn(noms, cle) ? noms[cle] : undefined;
    if (cible) {
      if (prefixe?.[2]) {
        lignes.push({
          index,
          groupe: cible,
          contenu: prefixe[2],
          prefixe: ligne.slice(0, ligne.lastIndexOf(prefixe[2])),
        });
        groupe = 'aPreciser';
      } else groupe = cible;
    } else lignes.push({ index, groupe, contenu: ligne, prefixe: '' });
  }
  return lignes;
}
export function repartirContexte(texte: string, famille: FamilleContexte): TextesContexte {
  const groupes: Record<keyof TextesContexte, string[]> = { premier: [], second: [], aPreciser: [] };
  for (const ligne of lignesClassees(texte, famille)) groupes[ligne.groupe].push(ligne.contenu);
  return {
    premier: groupes.premier.join('\n'),
    second: groupes.second.join('\n'),
    aPreciser: groupes.aPreciser.join('\n'),
  };
}

/** Date de mise à jour réellement connue : l'API date au 1er janvier 1970 les fiches reprises de l'ancien outil qui n'en
    portent pas (pilotage/legacy.ts) ; la présentation les affiche alors « Non renseignée » plutôt que 01/01/1970. */
export const dateConnue = (d: string | null | undefined): string | null => {
  if (!d) return null;
  const t = Date.parse(d);
  return Number.isNaN(t) || t <= 0 ? null : d;
};
