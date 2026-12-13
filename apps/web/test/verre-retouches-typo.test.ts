/* Retouches du lot typographie demandées par le RSSI le 07/12/2026 (style « Verre ») : l'aide « ? » de la DdA rejoint
   l'en-tête de la page au lieu de rester seule sur une ligne ; les identifiants CVE de la liste des failles sont posés
   dans des éléments à part, que le style « Verre » garde d'un seul tenant. Hors « Verre », rendu inchangé. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const lire = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

describe('DdA : aide dans l’en-tête de la page en Verre', () => {
  const dda = lire('dda/Dda.tsx');
  it('Verre : second titre seul et aide par AideDePage ; autres styles : TitreAide inchangé', () => {
    expect(dda).toContain('const verre = useStyleVerre();');
    // Critique Verre, constat F54 (11/12/2026) : l'aide contient aussi la phrase de passage vers la Bibliothèque
    // (avant : <AideDePage>{aideDda}</AideDePage> ; après : texte en paragraphe, puis le passage).
    expect(dda).toMatch(
      /verre \? \(\s*<>\s*<h2>Conformité — \{nom\} \(DdA\)<\/h2>\s*<AideDePage>\s*<p>\{aideDda\}<\/p>\s*<PassageVersBibliotheque/,
    );
    expect(dda).toMatch(/<TitreAide titre=\{<h2>Conformité — \{nom\} \(DdA\)<\/h2>\}>\{aideDda\}<\/TitreAide>/);
  });
});

describe('Failles : identifiants CVE d’un seul tenant', () => {
  const failles = lire('vulnerabilites/FaillesDetectees.tsx');
  it('Verre : chaque identifiant CVE de la liste dans un élément .cve-id, texte inchangé ; hors Verre, texte simple', () => {
    expect(failles).toContain('{verre ? cvesInsecables(resumeCves(c)) : resumeCves(c)}');
    expect(failles).toContain('texte.split(/(CVE-\\d{4}-\\d+)/)');
    expect(failles.match(/className="veille-code cve-id"/g)).toHaveLength(2);
  });
});
