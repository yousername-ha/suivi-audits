/* Écran mural et style de l'instance (critique de la refonte Verre, constat F72) : le mur n'est pas dans la coquille qui pose
   le style ailleurs ; il le pose lui-même, depuis /api/me, qui le donne aussi à un écran activé sans session. Sans cela, le mur
   restait dans le style par défaut (police Lexend, graisse 400, textes de 10 px, capitales). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const lire = (chemin: string) => readFileSync(new URL(chemin, import.meta.url), 'utf8');
const mur = lire('../src/pages/Mur.tsx');

describe('écran mural : style de l’instance', () => {
  it('lit le style de l’instance comme la page de connexion et le pose sur la page', () => {
    expect(mur).toContain("import { useMe } from '../session';");
    expect(mur).toContain("import { styleInstance } from '../style-instance';");
    expect(mur).toContain('const style = styleInstance(useMe().appearance?.style);');
    expect(mur).toContain('document.documentElement.dataset.style = style;');
  });

  it('le pose sur le tableau de bord mural et sur la page d’activation', () => {
    const tableau = mur.slice(
      mur.indexOf('export function MurPage()'),
      mur.indexOf('export function MurActiverPage()'),
    );
    const activation = mur.slice(mur.indexOf('export function MurActiverPage()'));
    expect(tableau).toMatch(/useMurPlein\(\);\s*useStyleMur\(\);/);
    expect(activation).toMatch(/export function MurActiverPage\(\) \{\s*useStyleMur\(\);/);
  });

  it('le style vient de /api/me, public, que lit aussi un écran activé sans session', () => {
    const auth = lire('../../api/src/routes/auth.ts');
    expect(auth).toContain("appearance: svc.settings.get('apparence'),");
  });
});
