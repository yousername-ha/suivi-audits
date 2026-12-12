import { expect, it } from 'vitest';
import { lignesContexte } from '@suivi/shared';
import { modifierContexte, sectionsContexte } from '../src/pilotage/contexte-edition';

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
