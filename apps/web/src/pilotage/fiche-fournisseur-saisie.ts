/* Saisie de la fiche d'un fournisseur (onglets « Fiche » et « Contrats ») : corps de la modification envoyée au serveur et
   détection des modifications non enregistrées (critique de la fiche « Verre », lot 1, décision du RSSI du 13/12/2026).
   Fonctions pures : le corps est celui qu'envoyait déjà la fiche, la comparaison porte sur ce même corps.
   Lot 2 (constat F10) : SSO, MFA et hébergeur HDS se règlent aussi dans la fiche « Verre » ; comme le bastion, ils ne
   sont envoyés que s'ils ont changé (corps inchangé pour les autres styles, qui ne les modifient pas ici). */
import type { CertificatFournisseur, ControleFournisseur, Fournisseur } from './fournisseurs-types';

export interface SaisieFiche {
  nom: string;
  saas: boolean;
  bastion: string;
  sso: string;
  mfa: string;
  hds: string;
  critique: boolean;
  rattachement: string;
  contact: string;
  notes: string;
  certs: CertificatFournisseur[];
  controles: ControleFournisseur[];
}

/** Saisie de départ : les valeurs enregistrées du fournisseur. */
export const saisieDe = (f: Fournisseur): SaisieFiche => ({
  nom: f.name,
  saas: f.saas,
  bastion: f.bastion ?? '',
  sso: f.sso ?? '',
  mfa: f.mfa ?? '',
  hds: f.hds ?? '',
  critique: f.critical === 'Oui',
  rattachement: f.rattachement,
  contact: f.contact,
  notes: f.notes,
  certs: f.certs,
  controles: f.controls,
});

/** Corps de PATCH /api/suppliers/:id. Bastion, SSO, MFA et HDS envoyés seulement s'ils ont changé ; criticité : case
    cochée « Oui », décochée « Non », sauf si la valeur n'a pas changé (« N/A » ou vide conservés). */
export function corpsFiche(s: SaisieFiche, base: Pick<Fournisseur, 'bastion' | 'critical' | 'sso' | 'mfa' | 'hds'>) {
  return {
    name: s.nom,
    saas: s.saas,
    ...(s.bastion !== (base.bastion ?? '') && { bastion: s.bastion }),
    ...(s.sso !== (base.sso ?? '') && { sso: s.sso }),
    ...(s.mfa !== (base.mfa ?? '') && { mfa: s.mfa }),
    ...(s.hds !== (base.hds ?? '') && { hds: s.hds }),
    critical: s.critique ? 'Oui' : base.critical === 'Oui' ? 'Non' : base.critical,
    rattachement: s.rattachement,
    contact: s.contact,
    notes: s.notes,
    certs: s.certs.map((c) => ({
      type: c.type,
      validUntil: c.validUntil ?? '',
      received: c.received ?? '',
      scope: c.scope ?? '',
      location: c.location ?? '',
    })),
    controls: s.controles.map((c) => ({
      ...(c.id ? { id: c.id } : {}),
      t: c.t,
      ref: c.ref ?? '',
      freq: c.freq ?? 12,
      last: c.last ?? '',
      result: c.result ?? '',
      comment: c.comment ?? '',
    })),
  };
}

/** Vrai si la saisie diffère des valeurs enregistrées (même corps que celui qui serait envoyé). */
export const ficheModifiee = (base: Fournisseur, s: SaisieFiche) =>
  JSON.stringify(corpsFiche(s, base)) !== JSON.stringify(corpsFiche(saisieDe(base), base));

/** En-tête If-Match de la modification : l'empreinte de la fiche lue, si le serveur l'a rendue. */
export const ifMatchFiche = (f: Pick<Fournisseur, 'sourceSha'>) => (f.sourceSha ? { ifMatch: `"${f.sourceSha}"` } : {});
