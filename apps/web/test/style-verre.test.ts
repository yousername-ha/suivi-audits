/* Style d'instance « Verre » (refonte verre, lot 1, décision du RSSI du 26/11/2026), style unique et officiel depuis le
   15/12/2026 (ADR 0121) : plus de choix dans Paramètres > Apparence, appliqué par html[data-style] dès le premier rendu
   (index.html), thème sombre par défaut, feuille de la charte chargée en dernier. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { styleInstance } from '../src/style-instance';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const lire = (...p: string[]) => readFileSync(path.resolve(ICI, ...p), 'utf8');

describe('style « Verre »', () => {
  it('toujours « verre » : ancienne valeur (« sage », « clair »), absente ou inconnue comprise', () => {
    for (const v of ['verre', 'sage', 'clair', undefined, null, '', 'Verre', 'glass', 3])
      expect(styleInstance(v), String(v)).toBe('verre');
  });

  it('plus de sélecteur de style dans Paramètres > Apparence ; thème, densité, fenêtres et police restent réglables', () => {
    const settings = lire('../src/pages/Settings.tsx');
    expect(settings).not.toMatch(/<Radio\s+value="(?:verre|sage|clair)"/);
    expect(settings).not.toContain('StyleGlobal');
    expect(settings).not.toContain("p.set('style'");
    expect(settings).not.toMatch(/Clair bleuté|Référence 08|Sauge/);
    expect(settings).toContain('aria-label="Thème par défaut"');
    expect(settings).toContain('aria-label="Densité par défaut"');
    expect(settings).toContain('<FenetresEssai p={p} />');
    expect(settings).toContain('<PoliceEssaiChoix p={p} />');
    expect(lire('../src/help.ts')).not.toMatch(/Clair bleuté|Référence 08/);
  });

  it('posé dès le premier rendu, en thème sombre par défaut (connexion, installation, erreurs comprises)', () => {
    const index = lire('../index.html');
    expect(index).toContain('<html lang="fr" data-style="verre" data-mantine-color-scheme="dark">');
    expect(lire('../src/main.tsx')).toMatch(/<MantineProvider[^>]*defaultColorScheme="dark"/);
  });

  it('feuille exportée par la charte et chargée après toutes les autres', () => {
    expect(lire('../../../packages/ui/package.json')).toContain('"./verre.css": "./src/verre.css"');
    const main = lire('../src/main.tsx');
    const feuilles = [...main.matchAll(/^import '(@suivi\/ui\/[^']+\.css)';/gm)].map((m) => m[1]);
    // Seuls ses compléments par famille (verre-*.css, mêmes règles) la suivent (famille Documents, puis rôles et
    // responsabilités, puis SWOT par processus, 28/11/2026, puis PESTEL des enjeux externes, 29/11/2026, puis vue
    // « Scénarios » EBIOS RM de la carte des risques, 05/12/2026), puis la typographie sobre des deux modes et le mode
    // clair sobre (02/12/2026), en dernier pour alléger les graisses, puis la lisibilité et la sobriété issues de la
    // critique du 05/12/2026, puis la typographie et les menus du 06/12/2026. L'essai du style « Nuit technique » (verre-nuit.css) est retiré le 06/12/2026.
    const rang = feuilles.indexOf('@suivi/ui/verre.css');
    expect(feuilles.slice(rang + 1)).toEqual([
      '@suivi/ui/verre-documents.css',
      '@suivi/ui/verre-roles.css',
      '@suivi/ui/verre-swot.css',
      '@suivi/ui/verre-pestel.css',
      '@suivi/ui/verre-scenarios.css',
      '@suivi/ui/verre-sobre.css',
      // Refonte visuelle du module Vulnérabilités (15/12/2026) : feuille propre au module, avant le mode clair, le système,
      // la gouvernance, la lisibilité et la typographie, qui restent en dernier.
      '@suivi/ui/verre-vulnerabilites.css',
      // Refonte visuelle de la page Tâches récurrentes (15/12/2026) : feuille propre à la page, juste après le module
      // Vulnérabilités dont elle reprend le vocabulaire.
      '@suivi/ui/verre-recurrences.css',
      // Registre en fenêtre des pages Plan d'actions et Tâches récurrentes (16/12/2026) : feuille propre à la fenêtre.
      '@suivi/ui/verre-registre.css',
      '@suivi/ui/verre-metriques.css',
      '@suivi/ui/verre-clair.css',
      // Critique Verre, lot S (11/12/2026) : cohérence du système visuel, avant la gouvernance.
      '@suivi/ui/verre-systeme.css',
      // Critique Verre, lot R2 (11/12/2026) : gouvernance et plateforme, avant la lisibilité et la typographie.
      '@suivi/ui/verre-gouvernance.css',
      '@suivi/ui/verre-lisibilite.css',
      '@suivi/ui/verre-bureau.css',
      '@suivi/ui/verre-typo.css',
    ]);
    expect(feuilles.filter((f) => f === '@suivi/ui/verre.css')).toHaveLength(1);
    expect(feuilles).not.toContain('@suivi/ui/verre-nuit.css');
  });

  it('dalle phare du tableau de bord en acrylique lumineux (26/11/2026)', () => {
    const verre = lire('../../../packages/ui/src/verre.css');
    expect(verre).toContain('.tdb .tdb-dalle.tdb-bandeau {');
    // Repli : fond uni, sans lueur, pour la transparence réduite, le contraste renforcé et les couleurs forcées.
    expect(verre).toMatch(
      /@media \(prefers-reduced-transparency: reduce\), \(prefers-contrast: more\), \(forced-colors: active\) \{\s*html\[data-style='verre'\]\[data-mantine-color-scheme\] \.tdb \.tdb-dalle\.tdb-bandeau \{\s*background: #82a346;/,
    );
  });

  it('connexion : maquette 1 du canevas avec la touche acrylique, en-tête masqué par la règle de base et affiché par verre.css', () => {
    const login = lire('../src/pages/Login.tsx');
    expect(login).toContain('const style = styleInstance(me.appearance?.style);');
    expect(login).toContain('document.documentElement.dataset.style = style;');
    expect(login).toMatch(/<div className="auth-verre-tete" aria-hidden="true">/);
    // critique Verre, constat F34 (11/12/2026) : « Bon retour » (calque de l'anglais) devient « Bienvenue ».
    expect(login).toContain('Bienvenue');
    expect(lire('../../../packages/ui/src/styles.css')).toMatch(/\.auth-verre-tete \{\s*display: none;/);
    const verre = lire('../../../packages/ui/src/verre.css');
    expect(verre).toMatch(/html\[data-style='verre'\] \.auth-connexion \.auth-verre-tete \{\s*display: flex;/);
    expect(verre).toContain("html[data-style='verre'] .auth-connexion .auth-carte--valider {");
  });

  it('lots 2 et 3, Organisation et Pilotage : famille de la page posée par la coquille, en-tête et compteurs habillés en style « Verre »', () => {
    const layout = lire('../src/components/Layout.tsx');
    // Décision du RSSI du 09/12/2026 (surtitre sur toutes les pages, F15) : la coquille pose la famille calculée par
    // `familleEntete`, qui reprend la famille du menu (`localiser`) et, hors menu, celle de la table des pages hors menu.
    expect(layout).toContain('const surtitre = familleEntete(loc.pathname);');
    expect(layout).toContain('data-famille={surtitre?.id}');
    expect(layout).toContain('data-famille-libelle={surtitre?.label}');
    const navigation = lire('../src/navigation.ts');
    expect(navigation).toContain('const lieu = localiser(chemin);');
    expect(navigation).toContain('if (lieu) return { id: lieu.famille.id, label: lieu.famille.label };');
    const verre = lire('../../../packages/ui/src/verre.css');
    // Prettier coupe les longs sélecteurs : comparaison sur le texte aux blancs normalisés.
    const plat = verre.replace(/\s+/g, ' ');
    expect(plat).toContain(
      "html[data-style='verre'] .app-main:is([data-famille='organisation'], [data-famille='pilotage']) > .page:has(> .page-header) {",
    );
    expect(verre).toContain('content: attr(data-famille-libelle);');
    expect(verre).toContain("html[data-style='verre'] .app-main[data-famille='organisation'] .pr-lane {");
    expect(verre).toContain("html[data-style='verre'] .app-main[data-famille='pilotage'] .revue-temps {");
  });
});
