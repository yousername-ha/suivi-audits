import { IconePhase } from '@suivi/shared';

type Code = (typeof IconePhase.options)[number];
// Tracés originaux sur une grille 24 × 24.
const dessins: Record<Code, [string, string]> = {
  usb: ['Clé USB', 'M8 9V2h8v7M11 5v1m2-1v1M6 9h12v10l-3 3H9l-3-3zM11 18h2'],
  acteur: ['Acteur malveillant', 'M3 13 6 6Q12-2 18 6l3 7-3 6-6 3-6-3zM5 13q7-6 14 0l-4 5H9zM8 12l2 1m6-1-2 1'],
  rancon: [
    'Rançongiciel',
    'M6 10V8a6 6 0 0 1 12 0v2M4 10h16v12H4zM9 17v-2a3 3 0 0 1 6 0v2l-1 1v1h-4v-1zM11 15h.1m1.9 0h.1',
  ],
  sauvegarde: ['Sauvegarde', 'M3 10a9 9 0 1 1 1 7M3 4v6h6M12 7v5l4 2'],
  mail: ['Courriel', 'M2 5h20v14H2zM2 6l10 8L22 6'],
  nuage: ['Cloud', 'M6 19a5 5 0 0 1-1-10 7 7 0 0 1 14 1 4.5 4.5 0 0 1-1 9z'],
  serveur: ['Serveur', 'M3 3h18v7H3zM3 14h18v7H3zM6 6.5h1m-1 11h1m7-11h4m-4 11h4'],
  poste: ['Ordinateur', 'M2 4h20v13H2zM12 17v4m-5 0h10'],
  donnees: ['Base de données', 'M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0'],
  reseau: ['Réseau', 'M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM12 8v4M5 16v-4h14v4'],
  mobile: ['Téléphone', 'M6 2h12v20H6zM11 19h2'],
  cle: ['Identifiants', 'M14 13a6 6 0 1 0-3-3L2 19v3h4v-3h3zM16 7h1'],
  bouclier: ['Protection', 'M12 2 3 6v5q1 7 9 11 8-4 9-11V6zM8 12l3 3 5-6'],
  incident: ['Incident', 'M12 2 1 21h22zM12 9v5m0 3v.2'],
  recherche: ['Observation', 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zM15 15l7 7'],
  fournisseur: ['Fournisseur', 'M4 22V2h11v20M15 9h5v13M2 22h20M8 6h3M8 10h3M8 14h3M9 22v-4'],
};
function code(v: unknown) {
  return IconePhase.safeParse(v).data;
}
export function symbole(v: unknown) {
  const id = code(v);
  return id ? dessins[id][0] : '';
}
export function Icone({ valeur }: { valeur: unknown }) {
  const id = code(valeur);
  if (!id) return null;
  const [nom, d] = dessins[id];
  return (
    <svg
      className="co-icone"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
      role="img"
      aria-label={nom}
    >
      <title>{nom}</title>
      <path d={d} />
    </svg>
  );
}
export function LogoPhase({ valeur, logos }: { valeur: unknown; logos?: Map<string, string> }) {
  if (typeof valeur !== 'string' || !valeur.startsWith('legacy:suppliers:')) return null;
  const url = logos?.get(valeur.slice('legacy:suppliers:'.length));
  return url ? <img className="co-logo" src={url} alt="Logo du fournisseur" /> : null;
}
export function Palette({ valeur, changer }: { valeur: unknown; changer: (v: Code | null) => void }) {
  return (
    <div className="co-palette">
      {IconePhase.options.map((k) => (
        <button type="button" key={k} aria-label={symbole(k)} aria-pressed={valeur === k} onClick={() => changer(k)}>
          <Icone valeur={k} />
          {symbole(k)}
        </button>
      ))}
      <button type="button" aria-pressed={!valeur} onClick={() => changer(null)}>
        Sans icône
      </button>
    </div>
  );
}
