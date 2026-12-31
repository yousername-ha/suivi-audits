import { lignesContexte } from '@suivi/shared';
import { lignesClassees, type FamilleContexte } from './categories-contexte';

export interface ElementContexte {
  champ: FamilleContexte | 'organisation' | 'scope' | 'exclusions';
  titre: string;
  prefixe: string;
  index?: number;
  contenu?: string;
  /** Exclusion : justification écrite sous l'intitulé. */
  justification?: string;
  supprimer?: boolean;
}

/** Une exclusion par ligne du champ « exclusions », qui reste un texte libre : « Intitulé — Justification : texte ». Une
    ligne écrite avant cette présentation est lue comme un intitulé sans justification, sans être réécrite. */
const SEPARATEUR_JUSTIFICATION = ' — Justification : ';
export function lireExclusion(ligne: string): { intitule: string; justification: string } {
  const m = ligne.trim().match(/^(.*?)\s+—\s+Justification\s*:\s*(.*)$/i);
  return m ? { intitule: m[1]!.trim(), justification: m[2]!.trim() } : { intitule: ligne.trim(), justification: '' };
}
export function ecrireExclusion(intitule: string, justification = ''): string {
  const propre = (texte: string) => texte.replace(/\s*\r?\n\s*/g, ' ').trim();
  const j = propre(justification);
  return propre(intitule) + (j ? SEPARATEUR_JUSTIFICATION + j : '');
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
  const exclusion = { champ: 'exclusions' as const, titre: 'Exclusions et justification', prefixe: '' };
  sections.push({
    cible: exclusion,
    lignes: String(data.exclusions ?? '')
      .split('\n')
      .flatMap((ligne, index) => {
        if (!ligne.trim()) return [];
        const { intitule, justification } = lireExclusion(ligne);
        return [{ ...exclusion, index, contenu: intitule, justification }];
      }),
    ajout: true,
  });
  return sections;
}

/** Ne changer que la ligne visée, avec ses séparateurs et son classement d’origine. */
export function modifierContexte(
  data: Record<string, unknown>,
  cible: ElementContexte,
  saisie: string,
  justification = '',
) {
  const { champ, index, prefixe, supprimer } = cible;
  const valeur = champ === 'exclusions' ? ecrireExclusion(saisie, justification) : saisie.trim();
  if (champ === 'organisation' || champ === 'scope') return { ...data, [champ]: supprimer ? '' : valeur };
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
