import { expect, it } from 'vitest';
import { lignesContexte } from '@suivi/shared';
import { lireExclusion, modifierContexte, sectionsContexte } from '../src/pilotage/contexte-edition';

it('modifie uniquement la ligne choisie en conservant les préfixes et les retours', () => {
  const data = { interfaces: 'Interfaces :\r\nRéseau\r\n\r\n- [Dépendance] Cloud\r\nAutre', scope: 'Lyon' };
  const cible = sectionsContexte(data).find((s) => s.cible.titre === 'Dépendances')!.lignes[0]!;
  expect(modifierContexte(data, cible, 'Hébergement')).toEqual({
    ...data,
    interfaces: data.interfaces.replace('Cloud', 'Hébergement'),
  });
});

it('ne réattribue pas le rang PESTEL après un retrait puis un ajout', () => {
  const data = { issues: 'Externes : Loi\n\nInternes : Équipe\nExternes : Marché' };
  const section = sectionsContexte(data).find((s) => s.cible.titre === 'Enjeux externes')!;
  const retrait = modifierContexte(data, { ...section.lignes[0]!, supprimer: true }, '');
  const ajout: Record<string, unknown> = modifierContexte(retrait, section.cible, 'Climat');
  expect(lignesContexte(ajout.issues, ajout.rangsEnjeuxRetires)).toEqual([
    { rang: 1, nature: 'int', label: 'Équipe' },
    { rang: 2, nature: 'ext', label: 'Marché' },
    { rang: 3, nature: 'ext', label: 'Climat' },
  ]);
});

it('exclusions : une ligne par exclusion, avec son intitulé et sa justification', () => {
  const ancien = { exclusions: 'Postes des adhérents ; site grand public.' };
  const section = () => sectionsContexte(data).find((s) => s.cible.champ === 'exclusions')!;
  let data: Record<string, unknown> = ancien;
  // Un texte écrit avant cette présentation est lu comme un intitulé, sans être réécrit.
  expect(section().ajout).toBe(true);
  expect(section().lignes.map((l) => [l.contenu, l.justification])).toEqual([[ancien.exclusions, '']]);
  data = modifierContexte(data, section().cible, ' Site vitrine ', 'Aucune donnée\nde santé.');
  expect(data.exclusions).toBe(`${ancien.exclusions}\nSite vitrine — Justification : Aucune donnée de santé.`);
  expect(section().lignes[1]).toMatchObject({ contenu: 'Site vitrine', justification: 'Aucune donnée de santé.' });
  data = modifierContexte(data, section().lignes[0]!, 'Postes des adhérents', 'Gérés par chaque adhérent.');
  expect(section().lignes.map((l) => l.contenu)).toEqual(['Postes des adhérents', 'Site vitrine']);
  expect(section().lignes[0]!.justification).toBe('Gérés par chaque adhérent.');
  data = modifierContexte(data, { ...section().lignes[0]!, supprimer: true }, '');
  expect(data.exclusions).toBe('Site vitrine — Justification : Aucune donnée de santé.');
  data = modifierContexte(data, { ...section().lignes[0]!, supprimer: true }, '');
  expect(data.exclusions).toBe('');
  expect(section().lignes).toEqual([]);
  expect(lireExclusion('Sans justification')).toEqual({ intitule: 'Sans justification', justification: '' });
});
