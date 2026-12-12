import { lignesContexte } from '@suivi/shared';
import { lignesClassees, type FamilleContexte } from './categories-contexte';

export interface ElementContexte {
  champ: FamilleContexte | 'organisation' | 'scope' | 'exclusions';
  titre: string;
  prefixe: string;
  index?: number;
  contenu?: string;
  supprimer?: boolean;
}

export function sectionsContexte(data: Record<string, unknown>) {
  const sections: { cible: ElementContexte; lignes: ElementContexte[]; ajout: boolean }[] = [];
  function texte(champ: ElementContexte['champ'], titre: string) {
    const contenu = String(data[champ] ?? '');
    const cible = { champ, titre, prefixe: '' };
    sections.push({ cible, lignes: contenu.trim() ? [{ ...cible, contenu }] : [], ajout: !contenu.trim() });
  }
  function liste(champ: FamilleContexte, titres: string[], prefixes: string[]) {
    const lignes = lignesClassees(String(data[champ] ?? ''), champ).filter((l) => l.contenu.trim());
    (['premier', 'second', 'aPreciser'] as const).forEach((groupe, i) => {
      const cible = { champ, titre: titres[i]!, prefixe: prefixes[i] ?? '' };
      const items = lignes.filter((l) => l.groupe === groupe).map((l) => ({ ...cible, ...l }));
      if (i < 2 || items.length) sections.push({ cible, lignes: items, ajout: i < 2 });
    });
  }
  texte('organisation', 'Organisation');
  liste('issues', ['Enjeux internes', 'Enjeux externes', 'Enjeux à préciser'], ['Internes : ', 'Externes : ']);
  texte('scope', 'Périmètre du SMSI');
  liste(
    'interfaces',
    ['Interfaces', 'Dépendances', 'Interfaces et dépendances à préciser'],
    ['Interfaces : ', 'Dépendances : '],
  );
  texte('exclusions', 'Exclusions et justification');
  return sections;
}

/** Ne changer que la ligne visée, avec ses séparateurs et son classement d’origine. */
export function modifierContexte(data: Record<string, unknown>, cible: ElementContexte, saisie: string) {
  const { champ, index, prefixe, supprimer } = cible;
  const valeur = saisie.trim();
  if (champ !== 'issues' && champ !== 'interfaces') return { ...data, [champ]: supprimer ? '' : valeur };
  const source = String(data[champ] ?? '');
  const lignes = source.split('\n');
  if (index === undefined)
    return { ...data, [champ]: source + (source && !source.endsWith('\n') ? '\n' : '') + prefixe + valeur };
  if (!supprimer) {
    lignes[index] = prefixe + valeur + (lignes[index]?.endsWith('\r') ? '\r' : '');
    return { ...data, [champ]: lignes.join('\n') };
  }
  const retrait: Record<string, unknown> = {};
  if (champ === 'issues') {
    const position = lignes.slice(0, index).filter((l) => l.trim()).length;
    const reserves = Array.isArray(data.rangsEnjeuxRetires) ? data.rangsEnjeuxRetires : [];
    const rang = lignesContexte(source, reserves)[position]!.rang;
    retrait.rangsEnjeuxRetires = [...reserves, rang];
  }
  lignes.splice(index, 1);
  return { ...data, ...retrait, [champ]: lignes.join('\n') };
}
