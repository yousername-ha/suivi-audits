import { Icone, LogoPhase } from './IconesPhase';
import { useEffect, useRef, useState } from 'react';
import { PHASES_MODE_OPERATOIRE, etapesModeOperatoire } from '@suivi/shared';
import type { ObjetEtude } from '../Ebios';
import type { Ligne } from './modele';

type Noeud = { index: number; nom: string; routes: number[] };
type Lien = { de: number; vers: number; route: number };

// Un même libellé dans deux scénarios stratégiques distincts ne suffit pas à établir un lien.
export function grapheOperations(objets: ObjetEtude[]) {
  const liens: Lien[] = [];
  const colonnes = PHASES_MODE_OPERATOIRE.map(() => new Map<string, Noeud>());
  let index = 0;
  // Conserver les numéros de la matrice, mais rapprocher les branches du même parent.
  const ordre = new Map<unknown, number>();
  objets.forEach((o, i) => {
    const parent = o.data.strategicScenarioRef;
    if (!ordre.has(parent)) ordre.set(parent, i);
  });
  const rang = (o: ObjetEtude) => ordre.get(o.data.strategicScenarioRef)!;
  objets
    .map((o, route) => ({ o, route }))
    .sort((a, b) => rang(a.o) - rang(b.o))
    .forEach(({ o, route }) => {
      let precedent: Noeud | undefined;
      PHASES_MODE_OPERATOIRE.forEach((phase, col) => {
        const valeur = o.data[phase.etape];
        const nom = typeof valeur === 'string' ? valeur.trim() : '';
        const parent = o.data.strategicScenarioRef;
        const cle = JSON.stringify([
          nom && parent ? parent : o.id,
          nom,
          o.data[phase.id + 'Icon'],
          o.data[phase.id + 'SupplierRef'],
        ]);
        const groupe = colonnes[col]!;
        let n = groupe.get(cle);
        if (!n) {
          n = { index: index++, nom, routes: [] };
          groupe.set(cle, n);
        }
        n.routes.push(route);
        if (precedent) liens.push({ de: precedent.index, vers: n.index, route });
        precedent = n;
      });
    });
  return { colonnes: colonnes.map((c) => [...c.values()]), liens };
}

const couleur = (i: number) => i % 6;
function Traces({ liens, actifs }: { liens: Lien[]; actifs: number[] }) {
  const svg = useRef<SVGSVGElement>(null);
  const [positions, placer] = useState<Map<number, { x: number; y: number; fin: number; height: number }>>(new Map());
  useEffect(() => {
    const zone = svg.current?.parentElement;
    if (!zone) return;
    const cartes = zone.querySelectorAll<HTMLElement>('[data-noeud]');
    function mesurer() {
      if (!svg.current) return;
      const origine = svg.current.getBoundingClientRect();
      const points = new Map();
      cartes.forEach((c) => {
        const r = c.getBoundingClientRect();
        points.set(Number(c.dataset.noeud), {
          x: r.left - origine.left,
          y: r.top - origine.top + r.height / 2,
          fin: r.right - origine.left,
          height: r.height,
        });
      });
      placer(points);
    }
    const observer = new ResizeObserver(mesurer);
    observer.observe(zone);
    cartes.forEach((c) => observer.observe(c));
    mesurer();
    return () => observer.disconnect();
  }, [liens]);
  const ports = new Map<string, Lien[]>();
  for (const l of liens)
    for (const k of ['s' + l.de, 'e' + l.vers]) {
      const groupe = ports.get(k) ?? [];
      groupe.push(l);
      ports.set(k, groupe);
    }
  function decalage(k: string, l: Lien, h: number) {
    const groupe = ports.get(k)!;
    return (groupe.indexOf(l) - (groupe.length - 1) / 2) * Math.min(12, (h - 12) / groupe.length);
  }
  return (
    <svg ref={svg} aria-hidden="true" className="co-traces">
      {liens.map((l) => {
        const a = positions.get(l.de),
          b = positions.get(l.vers);
        if (!a || !b) return null;
        const x = a.fin,
          y = a.y + decalage('s' + l.de, l, a.height),
          u = b.x,
          v = b.y + decalage('e' + l.vers, l, b.height);
        const dx = (u - x) * 0.55;
        return (
          <g
            key={l.route + '-' + l.de}
            data-ton={couleur(l.route)}
            data-efface={!!actifs.length && !actifs.includes(l.route)}
          >
            <path
              d={`M${x} ${y} C${x + dx} ${y} ${u - dx} ${v} ${u - 5} ${v}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <circle cx={x} cy={y} r={3} fill="currentColor" />
            <path d={`M${u - 8} ${v - 4} l8 4 -8 4z`} fill="currentColor" />
          </g>
        );
      })}
    </svg>
  );
}

export function CarteOperations({
  objets,
  logos,
  scenarios,
  ouvrir,
}: {
  objets: ObjetEtude[];
  logos?: Map<string, string>;
  scenarios: Ligne[];
  ouvrir: (id: string) => void;
}) {
  const boite = useRef<HTMLDialogElement>(null);
  const [partage, partager] = useState<Noeud | null>(null);
  const [choix, choisir] = useState('');
  const [survol, surligner] = useState<number[]>([]);
  const [isole, isoler] = useState(false);
  const index = new Map(objets.map((o) => [o.id, o]));
  const routes = scenarios.map((l) => index.get(l.id)!).filter(Boolean);
  const selection = routes.findIndex((o) => o.id === choix);
  const courant = routes[selection];
  const ligne = scenarios[selection];
  const seuls = isole && !!courant;
  const { colonnes, liens } = grapheOperations(routes);
  const actifs = survol.length && !seuls ? survol : courant ? [selection] : [];
  function selectionner(id: string) {
    choisir(id);
    surligner([]);
    if (!id) isoler(false);
  }
  if (!routes.length) return <p>Ajoutez un scénario opérationnel pour commencer la carte.</p>;
  return (
    <section className="em-bloc co" aria-label="Carte des scénarios opérationnels">
      <dialog ref={boite} aria-label="Choisir le scénario à suivre" onClose={() => partager(null)}>
        <h3>{partage?.nom}</h3>
        <p>Quel scénario veux-tu suivre ?</p>
        {partage?.routes.map(
          (i) =>
            routes[i] && (
              <button
                key={i}
                onClick={() => {
                  selectionner(routes[i]!.id);
                  boite.current?.close();
                }}
              >
                <b data-ton={couleur(i)}>S{i + 1}</b> {routes[i]!.name}
              </button>
            ),
        )}
        <button onClick={() => boite.current?.close()}>Fermer</button>
      </dialog>
      <div className="co-choix" onMouseLeave={() => surligner([])}>
        <button aria-pressed={!courant} onClick={() => selectionner('')}>
          Vue d’ensemble
        </button>
        {routes.map((o, i) => (
          <button
            key={o.id}
            aria-pressed={i === selection}
            onMouseEnter={() => surligner([i])}
            onMouseLeave={() => surligner([])}
            onClick={() => selectionner(o.id)}
          >
            <b data-ton={couleur(i)}>S{i + 1}</b>
            {o.name}
            <small>{scenarios[i]?.vraisemblanceTexte}</small>
          </button>
        ))}
      </div>
      {courant && ligne && (
        <div className="co-info" aria-live="polite">
          <div>
            <strong>{courant.name}</strong>
            <small>
              {ligne.strategique} · {ligne.graviteTexte} · {ligne.vraisemblanceTexte}
            </small>
            {typeof courant.data.attackSequence === 'string' && courant.data.attackSequence && (
              <p>{courant.data.attackSequence}</p>
            )}
            {etapesModeOperatoire(courant.data).protection > 0 && (
              <small>Mesures de protection · {etapesModeOperatoire(courant.data).protection}</small>
            )}
          </div>
          <div className="em-actions">
            <button aria-pressed={seuls} onClick={() => isoler(!seuls)}>
              {seuls ? 'Afficher tous les chemins' : 'Isoler ce chemin'}
            </button>
            <button onClick={() => ouvrir(courant.id)}>Ouvrir la fiche ↗</button>
          </div>
        </div>
      )}
      <div className="co-defile" role="region" aria-label="Chemins par phase" tabIndex={0}>
        <div className="co-graphe" data-isole={seuls}>
          <Traces liens={seuls ? liens.filter((l) => l.route === selection) : liens} actifs={actifs} />
          {colonnes.map((nodes, j) => {
            const phase = PHASES_MODE_OPERATOIRE[j]!;
            return (
              <div key={phase.id} className="co-colonne">
                <h3>
                  <span>0{j + 1}</span> {phase.label}
                </h3>
                <div>
                  {nodes.map((n) => {
                    const concerne = n.routes.includes(selection);
                    if (seuls && !concerne) return null;
                    const visibles = seuls ? [selection] : n.routes;
                    const id = concerne ? selection : n.routes[0]!;
                    const mesures = routes[id]?.data[phase.mesures];
                    return (
                      <button
                        key={n.index}
                        data-noeud={n.index}
                        data-vide={!n.nom}
                        data-ton={couleur(id)}
                        data-actif={concerne}
                        data-efface={!!actifs.length && !n.routes.some((i) => actifs.includes(i))}
                        onMouseEnter={() => surligner(concerne ? [selection] : n.routes)}
                        onFocus={() => surligner(concerne ? [selection] : n.routes)}
                        onBlur={() => surligner([])}
                        onMouseLeave={() => surligner([])}
                        onClick={() => {
                          if (concerne || n.routes.length === 1) {
                            selectionner(routes[id]!.id);
                            ouvrir(routes[id]!.id);
                          } else {
                            partager(n);
                            boite.current?.showModal();
                          }
                        }}
                      >
                        <span>
                          <Icone valeur={routes[id]?.data[phase.id + 'Icon']} />
                          <LogoPhase valeur={routes[id]?.data[phase.id + 'SupplierRef']} logos={logos} />
                          {visibles.map((i) => (
                            <b key={i} data-ton={couleur(i)}>
                              S{i + 1}
                            </b>
                          ))}
                        </span>
                        <strong>{n.nom || 'À préciser'}</strong>
                        {(concerne || n.routes.length === 1) && Array.isArray(mesures) && mesures.length > 0 && (
                          <small>
                            {mesures.length} {mesures.length === 1 ? 'mesure' : 'mesures'}
                          </small>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
