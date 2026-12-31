/* Critique Verre, constat F33 (11/12/2026) : le journal d'audit affiche des phrases françaises, des cibles nommées sans
   identifiant technique et des adresses sans masque ; le code brut reste en info-bulle. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { adresseAudit, libelleActionAudit, libelleCibleAudit } from '../src/journal-audit';

describe('journal d’audit lisible (F33)', () => {
  it('traduit les codes d’action en phrases françaises accordées', () => {
    expect(libelleActionAudit('auth.login')).toBe('Connexion');
    expect(libelleActionAudit('supplier.updated')).toBe('Fournisseur modifié');
    expect(libelleActionAudit('supplier.criterion.attached')).toBe('Fournisseurs : critère rattaché');
    expect(libelleActionAudit('carto.map_create')).toBe('Cartographie : carte créée');
    expect(libelleActionAudit('grc.object.created')).toBe('GRC : fiche créée');
    expect(libelleActionAudit('vulnerabilites.alertes.evaluees')).toBe('Vulnérabilités : alertes évaluées');
    expect(libelleActionAudit('integration.execution.demandee')).toBe('Intégrations : exécution demandée');
    expect(libelleActionAudit('integration.supprimee')).toBe('Intégration supprimée');
    expect(libelleActionAudit('audit.plan.slot-updated')).toBe('Planning d’audit : créneau modifié');
    expect(libelleActionAudit('sup-eval.created')).toBe('Évaluation fournisseur créée');
    expect(libelleActionAudit('settings.update')).toBe('Paramètres modifiés');
    expect(libelleActionAudit('operation.restore.request')).toBe('Restauration : demande');
    expect(libelleActionAudit('update.install.requested')).toBe('Mises à jour : installation demandée');
  });

  it('laisse un code inconnu tel quel plutôt que d’inventer une phrase', () => {
    expect(libelleActionAudit('inconnu.quelque_chose')).toBe('inconnu.quelque_chose');
    expect(libelleActionAudit('supplier.mot_inconnu')).toBe('supplier.mot_inconnu');
  });

  it('nomme les cibles sans UUID ni préfixe legacy', () => {
    const uuid = '5b2f0c1e-3a4d-4e5f-8a9b-0c1d2e3f4a5b';
    expect(libelleCibleAudit(`legacy:suppliers:${uuid}`)).toBe('Fournisseur');
    expect(libelleCibleAudit('legacy:incidents:INC-2026-003')).toBe('Incident INC-2026-003');
    expect(libelleCibleAudit('legacy:cycle')).toBe('Cycle d’audit');
    expect(libelleCibleAudit(`map:${uuid}`)).toBe('Carte');
    expect(libelleCibleAudit(uuid, { kind: 'risk' })).toBe('Risque');
    expect(libelleCibleAudit(uuid, {})).toBe('Fiche');
    expect(libelleCibleAudit('compte.fictif')).toBe('compte.fictif');
    // Cible composée : préfixe nommé, segments techniques tus ; une cible sans segment technique reste telle quelle.
    expect(libelleCibleAudit(`dda:${uuid}:${uuid}`)).toBe('Déclaration d’applicabilité');
    expect(libelleCibleAudit(`autre:${uuid}:A.5.1`)).toBe('autre A.5.1');
    expect(libelleCibleAudit('2001:db8::1')).toBe('2001:db8::1');
    expect(libelleCibleAudit('')).toBe('');
  });

  it('retire le masque d’hôte des adresses', () => {
    expect(adresseAudit('127.0.0.1/32')).toBe('127.0.0.1');
    expect(adresseAudit('::1/128')).toBe('::1');
    expect(adresseAudit('10.0.0.0/8')).toBe('10.0.0.0/8');
    expect(adresseAudit(null)).toBe('');
  });

  it('l’écran du journal affiche les libellés et garde le code en info-bulle', () => {
    const source = readFileSync(new URL('../src/pages/Admin.tsx', import.meta.url), 'utf8');
    expect(source).toContain('title={a.action}>{libelleActionAudit(a.action)}');
    expect(source).toContain('{libelleCibleAudit(a.target, a.details)}');
    expect(source).toContain('{adresseAudit(a.ip)}');
    expect(source).not.toContain('<Table.Td className="mono">{a.action}</Table.Td>');
  });
});
