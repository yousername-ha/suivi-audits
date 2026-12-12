/* Critique de la refonte « Verre » (11/12/2026), lot D : dates, nombres et vocabulaire des textes affichés (constats F7,
   F34, F36, F38, F67 et F101). Fonctions pures, rendu statique ou lecture des sources, sans réseau ni base. Données
   fictives. */
import { MantineProvider } from '@mantine/core';
import { type GrcObject, type StatsDda } from '@suivi/shared';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { fmtDate } from '../src/components/common';
import { DdaSynthese } from '../src/dda/DdaSynthese';
import { tonValidation, validationDe } from '../src/grc/etat-action';
import { echeanceCarte } from '../src/grc/Tasks';
import { rythmeSerie } from '../src/grc/timeline-calendrier';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ICI, '../src');
const lire = (p: string) => readFileSync(path.join(SRC, p), 'utf8');
const rendu = (el: ReactElement) => renderToStaticMarkup(createElement(MantineProvider, null, el));

/** Fichiers .ts et .tsx de l'interface (hors fichiers générés). */
function sources(dossier = SRC): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const p = path.join(dossier, nom);
    if (statSync(p).isDirectory()) return nom === 'generated' ? [] : sources(p);
    return /\.tsx?$/.test(nom) ? [p] : [];
  });
}

/** Source sans ses commentaires (blocs et fins de ligne), lignes conservées pour situer un constat. */
function sansCommentaires(t: string): string[] {
  const blocs = t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  return blocs.split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, ''));
}

/** Lignes (fichier:numéro) dont le code, hors commentaires, vérifie `motif`. */
function lignes(motif: RegExp, exclure: RegExp = /$^/): string[] {
  return sources().flatMap((f) =>
    sansCommentaires(readFileSync(f, 'utf8'))
      .map((l, i) => (motif.test(l) && !exclure.test(l) ? `${path.relative(SRC, f)}:${i + 1}` : ''))
      .filter(Boolean),
  );
}

/** Textes de l'interface : chaînes, parties fixes des gabarits et texte JSX (analyse par le compilateur TypeScript, sans
    commentaires, expressions régulières ni noms de modules importés). */
function textes(): { ou: string; texte: string }[] {
  return sources().flatMap((f) => {
    const src = ts.createSourceFile(
      f,
      readFileSync(f, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      f.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const out: { ou: string; texte: string }[] = [];
    const visiter = (n: ts.Node) => {
      const module = !!n.parent && (ts.isImportDeclaration(n.parent) || ts.isExportDeclaration(n.parent));
      if (
        !module &&
        (ts.isStringLiteral(n) ||
          ts.isNoSubstitutionTemplateLiteral(n) ||
          ts.isTemplateHead(n) ||
          ts.isTemplateMiddle(n) ||
          ts.isTemplateTail(n) ||
          ts.isJsxText(n))
      ) {
        const ligne = src.getLineAndCharacterOfPosition(n.getStart()).line + 1;
        out.push({ ou: `${path.relative(SRC, f)}:${ligne}`, texte: ts.isJsxText(n) ? n.text : n.text });
      }
      ts.forEachChild(n, visiter);
    };
    visiter(src);
    return out;
  });
}
const TEXTES = textes();
const fautifs = (motif: RegExp) => TEXTES.filter((x) => motif.test(x.texte)).map((x) => `${x.ou} ${x.texte.trim()}`);

describe('F7 : champs « date et heure » à l’heure de Paris, plus en UTC', () => {
  it('l’éditeur des actions convertit début et échéance par les fonctions communes', () => {
    const editeur = lire('grc/ObjectEditor.tsx');
    expect(editeur).toContain('champDateHeureParis(');
    expect(editeur).toContain('instantDepuisChampParis(e.currentTarget.value)');
    expect(editeur).not.toContain("+ 'Z'");
    expect(editeur).not.toContain('Date et heure en UTC');
  });
  it('aucun champ ne lit une saisie « date et heure » comme une heure UTC', () => {
    expect(lignes(/\.value \+ 'Z'|currentTarget\.value \+ 'Z'/)).toEqual([]);
    expect(lire('incidents/Declarations.tsx')).toContain('instantDepuisChampParis(date)');
    expect(lire('grc/RiskMap.tsx')).not.toContain("'T23:59:59Z'");
  });
});

describe('F38 : date seule au format jj/mm/aaaa, sans heure par défaut ni secondes', () => {
  it('un jour sans heure s’affiche sans « 01:00 » ; un instant sans les secondes', () => {
    expect(fmtDate('2026-12-11')).toBe('11/12/2026');
    expect(fmtDate('2026-12-11T08:30:45Z')).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
    expect(fmtDate(null)).toBe('');
  });
  it('Kanban : échéance en date seule', () => {
    expect(echeanceCarte('2027-01-14T08:00:00.000Z')).toBe('14/01/2027');
  });
  it('aide : date de la documentation en jj/mm/aaaa, plus en ISO', () => {
    const aide = lire('pages/Help.tsx');
    expect(aide).toContain('Documentation du ${jourFr(HELP_VERSION)}');
    expect(aide).not.toContain('Documentation ${HELP_VERSION}');
  });
  it('plus d’horodatage à la seconde par `toLocaleString` sans options de format', () => {
    expect(lignes(/new Date\([^)]*\)\)?\.toLocaleString\((\)|'fr-FR'\)|'fr-FR', \{ timeZone: '[^']+' \}\))/)).toEqual(
      [],
    );
  });
});

describe('F67 : un seul format de pourcentage (« 60 % », espace fine insécable)', () => {
  const stats: StatsDda = { total: 5, app: 4, na: 1, c: { Total: 2, Partiel: 1, Insuffisant: 1, '': 0 }, pct: 50 };
  it('DdA : l’anneau et le pied disent « 50 % », jamais « 50% »', () => {
    const html = rendu(createElement(DdaSynthese, { st: stats, reference: 'Annexe A', incoherentes: 0 }));
    expect(html).toContain('<b>50\u202f%</b>');
    expect(html).toContain('50\u202f% au niveau Total');
    expect(html).not.toMatch(/\d%/);
    const source = lire('dda/DdaSynthese.tsx');
    expect(source).toContain("{'\\u202f%'}");
    expect(source).toContain('{pourcentage(st.pct)}');
  });
  it('aucun pourcentage collé ni écrit avec une espace simple dans les textes de l’interface', () => {
    expect(lignes(/\$\{[^}]+\}%|\d%['`<]/, /setProperty|width|height|[xy]=|calc\(/)).toEqual([]);
    expect(lignes(/(\}|\d) %/)).toEqual([]);
  });
});

describe('F36 : pluriels accordés, plus de « (s) »', () => {
  it('aucun « (s) », « (x) » ni « (es) » dans les textes de l’interface', () => {
    // « http(s)://… » est une notation d'adresse, pas un pluriel.
    expect(fautifs(/[a-zàâçéèêëîïôûù]\((e?s|x)\)/).filter((x) => !x.includes('http(s)'))).toEqual([]);
  });
  it('une seule fonction `pluriel`, celle de @suivi/shared', () => {
    expect(lignes(/(const|function) pluriel\b/)).toEqual([]);
  });
  it('unités de périodicité accordées à l’intervalle', () => {
    const serie = (unit: string, interval: number) =>
      ({ id: 's', name: 'Série fictive', data: { recurrence: { unit, interval } } }) as unknown as GrcObject;
    expect(rythmeSerie(serie('day', 10))).toBe('Tous les 10 jours');
    expect(rythmeSerie(serie('week', 5))).toBe('Tous les 5 semaines');
  });
});

describe('F101 : apostrophe typographique et points de suspension', () => {
  it('aucune apostrophe droite entre deux lettres, aucun « ... » dans un texte', () => {
    expect(fautifs(/[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/)).toEqual([]);
    expect(fautifs(/\.\.\./)).toEqual([]);
  });
});

describe('F34 : vocabulaire français à l’écran', () => {
  it('résultats d’occurrence en français (valeurs enregistrées inchangées)', () => {
    const occ = (result: string) => ({ id: 'o', data: {}, validation: { result } }) as unknown as GrcObject;
    expect(validationDe(occ('ok'))).toBe('Réalisée');
    expect(validationDe(occ('ko'))).toBe('Non réalisée');
    expect(validationDe(occ('na'))).toBe('Non applicable');
  });
  it('ni Timeline, ni workflow, ni check-list, ni « Bon retour », ni « debug » dans les libellés', () => {
    expect(fautifs(/\b(Timeline|workflow|Workflow|check-lists?|Check-lists?|Bon retour|Debug)\b|\(debug/)).toEqual([]);
  });
  it('le second facteur se dit « application d’authentification », plus « TOTP »', () => {
    expect(fautifs(/\bTOTP\b/)).toEqual([]);
  });
});

/* Revue de code de la vague 2 (11/12/2026). */
describe('revue de code : heures, accords et tons', () => {
  it('fmtDate affiche l’heure de Paris, comme la saisie', () => {
    // 08:00 UTC en hiver = 09:00 à Paris ; 07:00 UTC en été = 09:00 à Paris.
    expect(fmtDate('2027-01-14T08:00:00.000Z')).toBe('14/01/2027 09:00');
    expect(fmtDate('2027-07-14T07:00:00.000Z')).toBe('14/07/2027 09:00');
  });
  it('une occurrence non réalisée n’a pas la puce de succès', () => {
    const occ = (result: string) => ({ validation: { result } }) as unknown as GrcObject;
    expect(tonValidation(occ('ok'))).toBe('succes');
    expect(tonValidation(occ('ko'))).toBe('erreur');
    expect(tonValidation(occ('na'))).toBe('neutre');
  });
  it('au singulier, ni nombre « 1 » derrière un article ni verbe resté au pluriel', () => {
    expect(lire('audit/Organisation.tsx')).toContain(
      "avecGuide > 1 ? `des ${pluriel(avecGuide, 'mesure')}` : 'de la mesure'",
    );
    expect(lire('pilotage/FichesObjectifs.tsx')).toContain("siens.length === 1 ? ' et son indicateur'");
    expect(lire('pilotage/Bibliotheque.tsx')).toContain("'n’est pas copié : il reste propre'");
    expect(lire('pilotage/BibliothequeStudio.tsx')).toContain("accord(c.etats.aDeterminer, 'son', 'leur')");
    expect(lire('pilotage/Couverture.tsx')).toContain("accord(f.etats.aDeterminer, 'son', 'leur')");
    expect(lire('components/TableauDeBord.tsx')).toContain(
      "accord(eo.actionsRealisees, 'action réalisée', 'actions réalisées')",
    );
  });
  it('échéance RETEX et dates EBIOS au jour de Paris', () => {
    expect(lire('incidents/MesContributionsRetex.tsx')).toContain('finDuJourParis(echeance)');
    expect(lire('grc/Ebios.tsx')).not.toMatch(/const jourFr =/);
  });
});
