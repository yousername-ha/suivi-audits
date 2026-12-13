/* Tuile chiffrée commune (décision du RSSI du 08/12/2026, « Libellé, chiffre, précision ») : rendu statique de TuileChiffre
   (tuile pleine, lien, bouton de filtre) et de RangeeChiffres (rangée compacte). Partout, le libellé précède le chiffre
   (« / total » compris), puis la précision, dans l'ordre du balisage ; aucun style en ligne (CSP, ADR 0006). */
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RangeeChiffres, TuileChiffre } from '../src/index.ts';

const html = (n: ReactNode) => renderToStaticMarkup(n);
/** Position de chaque morceau dans le rendu : l'ordre du balisage, morceau par morceau. */
const positions = (h: string, morceaux: string[]) => morceaux.map((m) => h.indexOf(m));
const croissant = (p: number[]) => p.every((x, i) => x >= 0 && (i === 0 || x > p[i - 1]!));

describe('TuileChiffre : tuile pleine', () => {
  const h = html(
    createElement(TuileChiffre, {
      titre: 'Sans appréciation validée',
      valeur: 3,
      sur: 24,
      detail: 'À apprécier ou à valider',
      ton: 'alerte',
      illustration: createElement('span', { className: 'ris-tuile__icone', 'aria-hidden': 'true' }),
    }),
  );

  it('libellé, puis chiffre et « / total », puis précision, puis illustration', () => {
    expect(
      croissant(
        positions(h, [
          '>Sans appréciation validée</h2>',
          '<span class="ris-tuile__nombre">3</span>',
          '<span class="ris-tuile__sur"> / 24</span>',
          '>À apprécier ou à valider</p>',
          'ris-tuile__icone',
        ]),
      ),
    ).toBe(true);
  });

  it('section titrée h2 par défaut, teinte d’état, aucun style en ligne', () => {
    expect(h.startsWith('<section class="ris-tuile" data-ton="alerte">')).toBe(true);
    expect(h).toContain('<div class="ris-tuile__corps"><h2 class="ris-tuile__titre">');
    expect(h).toContain('<p class="ris-tuile__valeur chiffres">');
    expect(h).not.toContain('style=');
  });

  it('niveau de titre selon le contexte, racine en élément de liste, repères data-* de l’écran', () => {
    const li = html(
      createElement(TuileChiffre, {
        titre: 'Rattachés',
        valeur: 2,
        niveau: 3,
        element: 'li',
        className: 'docv-tuile',
        'data-tuile': 'rattaches',
      }),
    );
    expect(li).toMatch(/^<li class="ris-tuile docv-tuile" data-tuile="rattaches">/);
    expect(li).toContain('<h3 class="ris-tuile__titre">Rattachés</h3>');
    expect(li).not.toContain('<h2');
  });

  it('sans total ni précision : ni « / » ni paragraphe vide ; sans teinte : pas de data-ton', () => {
    const nu = html(createElement(TuileChiffre, { titre: 'Risques', valeur: 0 }));
    expect(nu).not.toContain('ris-tuile__sur');
    expect(nu).not.toContain('ris-tuile__detail');
    expect(nu).not.toContain('data-ton');
    expect(nu).toContain('<span class="ris-tuile__nombre">0</span>');
  });

  it('les cinq teintes d’état sont acceptées', () => {
    for (const ton of ['alerte', 'danger', 'seuil', 'avance', 'succes'] as const)
      expect(html(createElement(TuileChiffre, { titre: 'T', valeur: 1, ton }))).toContain(`data-ton="${ton}"`);
  });
});

describe('TuileChiffre : tuile cliquable', () => {
  it('lien : un <a href>, libellé en texte (pas de titre dans un lien), même ordre', () => {
    const h = html(
      createElement(TuileChiffre, {
        titre: 'Parties intéressées',
        valeur: 12,
        detail: '3 non revues depuis un an',
        lien: { vers: '/pilotage/parties' },
        className: 'contexte-bref__tuile',
      }),
    );
    expect(h).toMatch(/^<a href="\/pilotage\/parties" class="ris-tuile ris-tuile--action contexte-bref__tuile">/);
    expect(h).not.toMatch(/<h\d/);
    expect(h).not.toContain('<p');
    expect(
      croissant(positions(h, ['>Parties intéressées</span>', '>12</span>', '>3 non revues depuis un an</span>'])),
    ).toBe(true);
  });

  it('lien par un composant de routage : il reçoit `to`', () => {
    const Lien = ({ to, children, ...p }: { to: string; children?: ReactNode; className?: string }) =>
      createElement('a', { href: `#${to}`, 'data-routeur': 'oui', ...p }, children);
    const h = html(
      createElement(TuileChiffre, { titre: 'Enjeux PESTEL', valeur: 4, lien: { vers: '/x', composant: Lien } }),
    );
    expect(h).toMatch(/^<a href="#\/x" data-routeur="oui" class="ris-tuile ris-tuile--action">/);
  });

  it('bouton de filtre : type button, aria-pressed rendu (vrai ou faux), libellé puis chiffre, pas de titre', () => {
    const rendu = (presse: boolean) =>
      html(
        createElement(TuileChiffre, {
          titre: 'À qualifier',
          valeur: '7',
          className: 'vr-verre__tuile',
          'data-statut': 'a-qualifier',
          bouton: { onClick: () => undefined, presse },
        }),
      );
    const actif = rendu(true);
    expect(actif).toMatch(
      /^<button type="button" class="ris-tuile ris-tuile--action vr-verre__tuile" data-statut="a-qualifier" aria-pressed="true">/,
    );
    expect(rendu(false)).toContain('aria-pressed="false"');
    expect(actif).not.toMatch(/<(h\d|p|div)[\s>]/);
    expect(croissant(positions(actif, ['>À qualifier</span>', '>7</span>']))).toBe(true);
  });

  it('bouton sans état de filtre : pas d’aria-pressed', () => {
    const h = html(createElement(TuileChiffre, { titre: 'T', valeur: 1, bouton: { onClick: () => undefined } }));
    expect(h).not.toContain('aria-pressed');
  });

  it('tuile cliquable dans une liste : l’élément de liste enveloppe le lien', () => {
    const h = html(createElement(TuileChiffre, { titre: 'T', valeur: 1, element: 'li', lien: { vers: '/t' } }));
    expect(h).toMatch(/^<li class="ris-tuile__case"><a href="\/t" class="ris-tuile ris-tuile--action">/);
  });
});

describe('RangeeChiffres : rangée compacte', () => {
  const h = html(
    createElement(RangeeChiffres, {
      className: 'impv-chiffres',
      chiffres: [
        { libelle: 'Domaines', valeur: 4 },
        { libelle: 'Exigences', valeur: 42, sur: 50, detail: 'dont 8 à revoir', ton: 'succes' },
      ],
    }),
  );

  it('liste de définitions : libellé (dt) au-dessus de chaque valeur (dd), précision ensuite', () => {
    expect(h.startsWith('<dl class="rangee-chiffres impv-chiffres">')).toBe(true);
    expect(
      croissant(
        positions(h, [
          '<dt class="rangee-chiffres__libelle">Domaines</dt>',
          '<dd class="rangee-chiffres__valeur chiffres">4</dd>',
          '<dt class="rangee-chiffres__libelle">Exigences</dt>',
          '<dd class="rangee-chiffres__valeur chiffres">42<span class="rangee-chiffres__sur"> / 50</span></dd>',
          '<dd class="rangee-chiffres__detail">dont 8 à revoir</dd>',
        ]),
      ),
    ).toBe(true);
  });

  it('teinte d’état par chiffre, aucun style en ligne', () => {
    expect(h).toContain('<div class="rangee-chiffres__chiffre" data-ton="succes">');
    expect(h).toContain('<div class="rangee-chiffres__chiffre"><dt');
    expect(h).not.toContain('style=');
  });
});
