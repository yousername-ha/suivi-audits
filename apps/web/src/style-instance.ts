/* Style de l'instance : « Verre », style unique et officiel (décision du RSSI du 15/12/2026, ADR 0121 ; feuilles verre*.css
   de la charte, limitées à html[data-style='verre']). Les styles « Sauge » et « Clair bleuté » sont retirés : une valeur
   absente, ancienne ou inconnue vaut « verre ». L'attribut est aussi posé dans index.html, dès le premier rendu. */
import { STYLE_DEFAUT, STYLES, type StyleInstance } from '@suivi/shared';

export const styleInstance = (v: unknown): StyleInstance =>
  (STYLES as readonly unknown[]).includes(v) ? (v as StyleInstance) : STYLE_DEFAUT;
