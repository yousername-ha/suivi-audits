/* Registre et fiche d'un incident après la critique du 06/12/2026 : fenêtre de création qui n'écrit rien avant
   « Enregistrer l'incident » (F1), échéances réglementaires datées (F3), priorité P1 et P2 marquée (F8), résumé en lecture
   (F39) et suppression rangée dans « Autres actions » (F9). Données fictives. */
import { MantineProvider } from '@mantine/core';
import type { DeclarationIncidentDto, Incident } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HELP_ARTICLES } from '../src/help';
import {
  FormulaireCreationIncident,
  creationValide,
  enregistrerIncident,
  valeursCreation,
} from '../src/incidents/CreationIncident';
import {
  BandeauEcheances,
  MentionEcheancesVue,
  PastillePriorite,
  ResumeIncident,
  prioriteHaute,
} from '../src/incidents/EnTeteIncident';
import { dureeCourte, echeancesIncident, mentionEcheances } from '../src/incidents/echeances';
import { messageSuppression } from '../src/incidents/Incidents';

const rendre = (n: ReactNode) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false }, n),
    ),
  );
const source = (f: string) => readFileSync(new URL(`../src/incidents/${f}`, import.meta.url), 'utf8');
const H = 3_600_000;
const QUALIF = '2026-12-01T09:00:00.000Z';
const T = Date.parse(QUALIF);
const apres = (h: number) => new Date(T + h * H);

const incident = (i: Partial<Incident> = {}): Incident => ({
  id: 'INC-2026-901',
  smsi: '',
  detectedAt: '2026-12-01T08:30',
  reporter: 'Agent fictif',
  title: 'Fuite fictive',
  desc: '',
  kind: 'Incident de sécurité',
  cat: 'Fuite ou perte de données',
  impact: 'Élevé',
  urgency: 'Élevé',
  status: 'En cours',
  owner: 'RSSI fictif',
  actions: '',
  cause: '',
  resolvedAt: '',
  retex: '',
  answers: { cia: 'oui', dcp: 'oui' },
  notified: {},
  findingId: '',
  qualifiedAt: QUALIF,
  timeline: [],
  collecte: null,
  ...i,
});
type Decl = Pick<DeclarationIncidentDto, 'regime' | 'etape' | 'statut' | 'echeance' | 'envoi'>;
const decl = (d: Partial<Decl>): Decl => ({
  regime: 'nis2',
  etape: 'alerte_precoce',
  statut: 'proposee',
  echeance: new Date(T + 24 * H).toISOString(),
  envoi: null,
  ...d,
});

/* ---------------------------------------------------------------------------------------------- F3 */
describe('échéances réglementaires datées (fonction pure)', () => {
  it('sans obligation : rien pour un incident qui n’est pas de sécurité, ni sans données personnelles ni déclaration', () => {
    expect(echeancesIncident(incident({ kind: 'Incident' }), [], '', apres(1))).toEqual([]);
    expect(echeancesIncident(incident({ answers: { cia: 'oui', dcp: 'non' } }), [], 'importante', apres(1))).toEqual(
      [],
    );
    // « Je ne sais pas » ne déclenche pas la ligne CNIL (même règle que la liste « Obligations à vérifier »).
    expect(echeancesIncident(incident({ answers: { cia: 'oui', dcp: 'nsp' } }), null, '', apres(1))).toEqual([]);
  });

  it('CNIL dans les délais : 72 heures après la qualification, reste neutre et signalé à moins de 24 heures', () => {
    const [loin] = echeancesIncident(incident(), null, '', apres(10));
    expect(loin).toMatchObject({
      cle: 'cnil',
      etat: 'ouverte',
      limite: new Date(T + 72 * H).toISOString(),
      ecart: 'reste 2 j 14 h',
      urgente: false,
      faiteLe: null,
    });
    const [proche] = echeancesIncident(incident(), null, '', apres(50));
    expect(proche).toMatchObject({ etat: 'ouverte', ecart: 'reste 22 h', urgente: true });
  });

  it('dépassée : écart en heures puis en jours', () => {
    expect(echeancesIncident(incident(), null, '', apres(80))[0]).toMatchObject({
      etat: 'depassee',
      ecart: 'dépassée de 8 h',
      urgente: true,
    });
    expect(echeancesIncident(incident(), null, '', apres(72 + 96))[0]?.ecart).toBe('dépassée de 4 j');
  });

  it('faite : obligation « RGPD » cochée (rang 1 de la liste), faite le … à l’heure de Paris', () => {
    const [e] = echeancesIncident(incident({ notified: { '1': '2026-12-02T10:15:00.000Z' } }), null, '', apres(200));
    expect(e).toMatchObject({ etat: 'faite', faiteLe: '2026-12-02T10:15:00.000Z', urgente: false });
    expect(e?.ecart).toBe('faite le 02/12/2026 à 11:15');
    // La case « Qualification et réponse » (rang 0) ne vaut pas notification CNIL.
    expect(echeancesIncident(incident({ notified: { '0': QUALIF } }), null, '', apres(80))[0]?.etat).toBe('depassee');
  });

  it('date de qualification inconnue : échéance à dater, pas de dépassement inventé', () => {
    expect(echeancesIncident(incident({ qualifiedAt: '' }), null, '', apres(500))[0]).toMatchObject({
      etat: 'a_dater',
      limite: null,
      urgente: false,
    });
  });

  it('NIS 2 et santé : depuis les déclarations du bloc « Déclarations » (échéance du serveur, envoi, non requise)', () => {
    const l = echeancesIncident(
      incident({ answers: { cia: 'oui' } }),
      [
        decl({}),
        decl({
          etape: 'notification',
          statut: 'envoyee',
          echeance: new Date(T + 72 * H).toISOString(),
          envoi: { par: 'rssi.fictif', le: '2026-12-02T08:00:00.000Z', reference: 'ANSSI-FICTIF' },
        }),
        decl({ regime: 'sante', etape: 'signalement', echeance: null }),
        decl({ etape: 'rapport_final', echeance: null }),
      ],
      'importante',
      apres(30),
    );
    expect(l.map((e) => [e.cle, e.etat])).toEqual([
      ['nis2_alerte', 'depassee'],
      ['nis2_notification', 'faite'],
      ['sante', 'sans_delai'],
    ]);
    expect(l[0]?.ecart).toBe('dépassée de 6 h');
    expect(l[1]?.ecart).toBe('faite le 02/12/2026 à 09:00');
    expect(l[2]).toMatchObject({ limite: null, urgente: true, ecart: 'dès que possible, en attente depuis 30 h' });
    // Écartée « non requise » : l'obligation ne s'applique pas.
    expect(
      echeancesIncident(incident({ answers: {} }), [decl({ statut: 'non_requise' })], 'importante', apres(30)),
    ).toEqual([]);
  });

  it('mention du registre : la plus pressante, les autres comptées ; rien quand tout est loin ou fait', () => {
    const l = echeancesIncident(
      incident(),
      [decl({}), decl({ regime: 'sante', etape: 'signalement', echeance: null })],
      'importante',
      apres(30),
    );
    expect(mentionEcheances(l)).toEqual({ texte: 'NIS 2 alerte dépassée de 6 h (+1)', depassee: true });
    expect(mentionEcheances(l.filter((e) => e.cle === 'sante'))).toEqual({
      texte: 'Santé : à signaler sans délai',
      depassee: true,
    });
    expect(mentionEcheances(echeancesIncident(incident(), null, '', apres(50)))).toEqual({
      texte: 'CNIL : reste 22 h',
      depassee: false,
    });
    expect(mentionEcheances(echeancesIncident(incident(), null, '', apres(10)))).toBeNull();
    expect(mentionEcheances([])).toBeNull();
    expect(dureeCourte(12 * 60_000)).toBe('12 min');
    expect(dureeCourte(72 * H)).toBe('3 j');
  });

  it('bandeau : date et heure limites, couleur du retard réservée au dépassement, départ des délais indiqué', () => {
    const l = echeancesIncident(incident(), [decl({})], 'importante', apres(30));
    const html = rendre(createElement(BandeauEcheances, { echeances: l, qualifieeLe: QUALIF }));
    expect(html).toContain('Notification CNIL (RGPD, art. 33) · 72 h');
    expect(html).toContain('limite le 04/12/2026 à 10:00');
    expect(html).toContain('reste 42 h');
    expect(html).toContain('Alerte précoce NIS 2 (art. 23) · 24 h');
    expect(html).toMatch(/class="texte-echeance-incident texte-echeance-incident--retard">dépassée de 6 h</);
    expect(html).toMatch(/class="texte-echeance-incident">reste 42 h</);
    expect(html).toContain('Délais comptés depuis la qualification « Incident de sécurité » du 01/12/2026 à 10:00');
    expect(rendre(createElement(BandeauEcheances, { echeances: [], qualifieeLe: QUALIF }))).toBe('');
    expect(rendre(createElement(MentionEcheancesVue, { texte: 'CNIL : reste 22 h', depassee: false }))).toBe(
      '<span class="texte-mention-echeance">CNIL : reste 22 h</span>',
    );
  });

  it('le retard prend la couleur du retard des actions, jetons seulement', () => {
    const css = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');
    const regle = css.slice(css.indexOf('.texte-echeance-incident--retard {'));
    expect(regle).toMatch(/^\.texte-echeance-incident--retard \{\s*color: var\(--mantine-color-red-light-color\);/);
    const actions = readFileSync(new URL('../../../packages/ui/src/neon-taches.css', import.meta.url), 'utf8');
    expect(actions).toMatch(/\.taches-action__date--retard \{\s*color: var\(--mantine-color-red-light-color\);/);
  });
});

/* ---------------------------------------------------------------------------------------------- F8 et F39 */
describe('priorité P1 et P2 et résumé en tête de fiche', () => {
  it('P1 et P2 d’un incident non clos sont marquées ; P3, P4 et un incident clos restent neutres', () => {
    expect(prioriteHaute(incident())).toBe(true);
    expect(prioriteHaute(incident({ impact: 'Moyen' }))).toBe(true);
    expect(prioriteHaute(incident({ impact: 'Moyen', urgency: 'Moyen' }))).toBe(false);
    expect(prioriteHaute(incident({ status: 'Clos' }))).toBe(false);
    expect(prioriteHaute(incident({ status: 'Résolu' }))).toBe(false);
    expect(prioriteHaute(incident({ impact: '' }))).toBe(false);
    const p1 = rendre(createElement(PastillePriorite, { i: incident() }));
    expect(p1).toMatch(/data-variant="filled"/);
    expect(p1).toContain('priorite-incident-haute');
    expect(p1).toContain('P1 Critique');
    const clos = rendre(createElement(PastillePriorite, { i: incident({ status: 'Clos' }) }));
    expect(clos).toBe('<span class="texte-priorite-incident">P1 Critique</span>');
    expect(rendre(createElement(PastillePriorite, { i: incident({ impact: 'Faible', urgency: 'Moyen' }) }))).toBe(
      '<span class="texte-priorite-incident">P4 Basse</span>',
    );
    expect(rendre(createElement(PastillePriorite, { i: incident({ urgency: '' }) }))).toBe(
      '<span class="texte-priorite-incident">–</span>',
    );
  });

  it('résumé en lecture : priorité, statut, responsable, détection et échéances', () => {
    const i = incident();
    const html = rendre(createElement(ResumeIncident, { i, echeances: echeancesIncident(i, null, '', apres(80)) }));
    expect(html).toContain('aria-label="Résumé de l’incident"');
    for (const t of ['Priorité', 'P1 Critique', 'Statut', 'En cours', 'Responsable', 'RSSI fictif', 'Détecté le'])
      expect(html).toContain(t);
    expect(html).toContain('01/12/2026 à 08:30');
    expect(html).toContain('Échéances réglementaires');
    expect(html).toContain('dépassée de 8 h');
    // Aucun champ de saisie dans le résumé : les champs restent dans l'onglet Fiche, tous conservés.
    expect(html).not.toMatch(/<input|<textarea/);
    const vide = rendre(
      createElement(ResumeIncident, {
        i: incident({ owner: '', impact: '', kind: 'Incident' }),
        echeances: [],
      }),
    );
    expect(vide).toContain('Non désigné');
    expect(vide).toContain('Impact et urgence à renseigner');
    expect(vide).not.toContain('Échéances réglementaires');
    const fiche = source('Incidents.tsx');
    for (const champ of ['Intitulé', 'Détecté le', 'Signalé par', 'Responsable', 'Qualification', 'Catégorie'])
      expect(fiche).toContain(`label="${champ}"`);
    expect(fiche).toContain('<ResumeIncidentCharge i={i} categorieEntite={d.categorieEntite} />');
    expect(fiche).toContain('<MentionEcheances i={i} categorieEntite={d.categorieEntite} />');
    expect(fiche).toContain('<PastillePriorite i={i} />');
  });
});

/* ---------------------------------------------------------------------------------------------- F1 */
describe('création d’un incident par une fenêtre', () => {
  const espion = () => {
    const appels: [string, string, unknown][] = [];
    const agir = async <R>(m: string, c: string, b?: unknown): Promise<R | undefined> => {
      appels.push([m, c, b]);
      return (m === 'POST' ? { id: 'INC-2026-950', detectedAt: '2026-12-06T10:00' } : {}) as R;
    };
    return { appels, agir };
  };

  it('valeurs de départ : intitulé vide, détection à maintenant (heure de Paris)', () => {
    expect(valeursCreation(new Date('2026-12-06T09:05:00.000Z'))).toEqual({
      title: '',
      detectedAt: '2026-12-06T10:05',
      reporter: '',
    });
    expect(creationValide(valeursCreation())).toBe(false);
    expect(creationValide({ ...valeursCreation(), title: '   ' })).toBe(false);
    expect(creationValide({ ...valeursCreation(), title: 'Panne fictive' })).toBe(true);
  });

  it('la fenêtre n’écrit rien à l’ouverture ni sans intitulé ; « Enregistrer l’incident » crée puis date la détection', async () => {
    const { appels, agir } = espion();
    const html = rendre(
      createElement(FormulaireCreationIncident, {
        valeurs: valeursCreation(),
        envoi: false,
        onChange: () => appels.push(['onChange', '', null]),
        onEnregistrer: () => appels.push(['onEnregistrer', '', null]),
        onAnnuler: () => appels.push(['onAnnuler', '', null]),
      }),
    );
    expect(appels).toEqual([]);
    for (const l of ['Intitulé', 'Détecté le', 'Signalé par']) expect(html).toContain(l);
    expect(html).toMatch(/<input[^>]*required[^>]*>|required=""/);
    expect(html).toMatch(/type="datetime-local"[^>]*value="\d{4}-\d{2}-\d{2}T\d{2}:\d{2}"/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*type="submit"|<button[^>]*type="submit"[^>]*disabled=""/);
    expect(html).toContain('Enregistrer l’incident');
    expect(html).toContain('Annuler');

    expect(await enregistrerIncident(agir, valeursCreation(), 'perimetre')).toBeUndefined();
    expect(appels).toEqual([]);

    const i = await enregistrerIncident(
      agir,
      { title: '  Panne fictive  ', detectedAt: '2026-12-06T08:45', reporter: ' Agent fictif ' },
      '00000000-0000-4000-8000-000000000001',
    );
    expect(i?.id).toBe('INC-2026-950');
    expect(appels).toEqual([
      [
        'POST',
        '/api/incidents',
        { title: 'Panne fictive', reporter: 'Agent fictif', smsi: '00000000-0000-4000-8000-000000000001' },
      ],
      ['PATCH', '/api/incidents/INC-2026-950', { detectedAt: '2026-12-06T08:45' }],
    ]);
    // Détection égale à l'heure posée par le serveur : un seul appel.
    const deux = espion();
    await enregistrerIncident(deux.agir, { title: 'Panne fictive', detectedAt: '2026-12-06T10:00', reporter: '' });
    expect(deux.appels).toEqual([['POST', '/api/incidents', { title: 'Panne fictive' }]]);
  });

  it('Annuler, la croix et Échap ferment sans écrire ; le bouton du registre ouvre la fenêtre', () => {
    const creation = source('CreationIncident.tsx');
    expect(creation).toContain('onClose={onFermer}');
    expect(creation).toContain('onAnnuler={onFermer}');
    expect(creation).not.toMatch(/closeOnEscape=\{false\}/);
    expect(creation).toContain('lockScroll={false}');
    // Seul « Enregistrer l'incident » appelle l'API.
    expect(creation.match(/enregistrerIncident\(agir/g)?.length).toBe(1);
    const registre = source('Incidents.tsx');
    // Décision du RSSI du 09/12/2026 : le bouton dit ce qu'il fait (« Ajouter un incident ») ; la fenêtre garde son titre.
    expect(registre).toContain('<Button onClick={() => setCreation(true)}>Ajouter un incident</Button>');
    expect(registre).not.toContain('>Nouvel incident</Button>');
    expect(creation).toContain('title="Nouvel incident"');
    expect(registre).not.toContain("agir<Incident>('POST', '/api/incidents'");
    expect(registre).toMatch(/\{modifiable && \(\s*<FenetreCreationIncident/);
  });
});

/* ---------------------------------------------------------------------------------------------- F9 */
describe('suppression rangée dans « Autres actions »', () => {
  it('plus de bouton « Supprimer » en tête : menu « Autres actions », droit de suppression exigé', () => {
    const fiche = source('Incidents.tsx');
    expect(fiche).not.toContain('ConfirmButton');
    expect(fiche).toContain("const supprimable = modifiable && can('incidents', 'supprimer');");
    expect(fiche).toMatch(/\{supprimable && \(\s*<Menu position="bottom-end" withinPortal>/);
    expect(fiche).toMatch(/<Menu\.Item color="red" onClick=\{\(\) => setSuppression\(true\)\}>\s*Supprimer l’incident/);
    expect(fiche).toContain('confirmLabel="Supprimer définitivement"');
    expect(fiche).toContain('title="Supprimer l’incident"');
  });
  it('la confirmation dit la conséquence et ce que garde le journal', () => {
    const m = messageSuppression({ id: 'INC-2026-901', title: 'Fuite fictive' });
    expect(m).toContain('Supprimer INC-2026-901 « Fuite fictive » ?');
    expect(m).toContain('irréversible');
    expect(m).toContain('Le journal d’audit ne garde que la trace de la suppression');
    expect(m).toContain('pas le contenu de la fiche');
    expect(m).toContain('déclaration envoyée ou écartée');
    expect(messageSuppression({ id: 'INC-2026-902', title: '' })).toMatch(/^Supprimer INC-2026-902 \? /);
  });
});

describe('aide', () => {
  it('décrit la fenêtre de création et le bandeau des échéances', () => {
    const t = HELP_ARTICLES.find((a) => a.id === 'declarations-incidents')!.steps.join(' ');
    // Décision du RSSI du 09/12/2026 : l'aide nomme le bouton « Ajouter un incident » et la fenêtre « Nouvel incident ».
    for (const mot of [
      'Ajouter un incident',
      'Nouvel incident',
      'Enregistrer l’incident',
      'Échéances réglementaires',
      'CNIL',
      'Autres actions',
    ])
      expect(t).toContain(mot);
  });
});
