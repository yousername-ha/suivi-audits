import { Contours, libelle, modes, niveauCommun, type Mode, type Echelle, type Cotations } from './Contours';
import { Icone, LogoPhase } from './IconesPhase';
import { useEffect, useRef, useState } from 'react';
import { PHASES_MODE_OPERATOIRE, etapesModeOperatoire } from '@suivi/shared';
import type { ObjetEtude } from '../Ebios';
import { numeroScenario, teinteScenario, type Ligne } from './modele';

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

/** `ton` : teinte d'un chemin d'après le repère enregistré de son scénario (ADR 0122), pas d'après sa position. */
function Traces({ liens, actifs, ton }: { liens: Lien[]; actifs: number[]; ton: (route: number) => number }) {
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
        const milieu = (x + u) / 2 + ((l.route % 6) - 2.5) * 4;
        return (
          <g
            key={l.route + '-' + l.de}
            data-ton={ton(l.route)}
            data-efface={!!actifs.length && !actifs.includes(l.route)}
          >
            <path d={`M${x} ${y} H${milieu} V${v} H${u - 5}`} fill="none" stroke="currentColor" strokeWidth="2" />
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
  cotations = new Map(),
  echelle = [],
  logos,
  scenarios,
  ouvrir,
}: {
  objets: ObjetEtude[];
  cotations?: Cotations;
  echelle?: Echelle;
  logos?: Map<string, string>;
  scenarios: Ligne[];
  ouvrir: (id: string) => void;
}) {
  const [mode, afficher] = useState<Mode>('residuel');
  const [reduit, reduire] = useState(false);
  const carte = useRef<HTMLElement>(null);
  const [plein, pleinEcran] = useState(false);
  const [support, supporte] = useState(false);
  useEffect(() => {
    supporte(!!document.fullscreenEnabled);
    const etat = () => pleinEcran(!!carte.current && document.fullscreenElement === carte.current);
    document.addEventListener('fullscreenchange', etat);
    return () => document.removeEventListener('fullscreenchange', etat);
  }, []);
  function fiche(id: string) {
    if (document.fullscreenElement === carte.current && carte.current) void document.exitFullscreen().catch(() => {});
    ouvrir(id);
  }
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
  // `i` (route) est la position de tri du scénario dans la liste ; le numéro et la teinte montrés viennent de son repère
  // enregistré (ADR 0122), identiques dans les ateliers et la synthèse et inchangés au renommage.
  const numero = (i: number) => numeroScenario(routes[i]?.repere);
  const couleur = (i: number) => teinteScenario(routes[i]?.repere);
  const details = (i: number) => cotations.get(routes[i]!.id);
  const resume = (i: number) => details(i)?.map(libelle).join('\n') || 'Aucun risque lié';
  const actifs = survol.length && !seuls ? survol : courant ? [selection] : [];
  function selectionner(id: string) {
    choisir(id);
    surligner([]);
    if (!id) isoler(false);
  }
  if (!routes.length) return <p>Ajoutez un scénario opérationnel pour commencer la carte.</p>;
  return (
    <section ref={carte} className="em-bloc co" aria-label="Carte des scénarios opérationnels">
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
                <b data-ton={couleur(i)}>{numero(i)}</b> {routes[i]!.name}
              </button>
            ),
        )}
        <button onClick={() => boite.current?.close()}>Fermer</button>
      </dialog>
      <div className="co-outils">
        <button aria-expanded={!reduit} onClick={() => reduire(!reduit)}>
          {reduit ? 'Afficher les scénarios' : 'Masquer les scénarios'}
        </button>
        <div role="group" aria-label="Risque du scénario">
          {(Object.keys(modes) as Mode[]).map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => afficher(m)}>
              {modes[m]}
            </button>
          ))}
        </div>
        <small>
          {mode === 'comparaison'
            ? 'Extérieur · initial  Intérieur · résiduel'
            : 'Contour · risque ' + modes[mode].toLowerCase() + ' du scénario'}
        </small>
        {support && (
          <button
            onClick={() => {
              const operation = plein ? document.exitFullscreen() : carte.current?.requestFullscreen();
              void operation?.catch(() => supporte(false));
            }}
          >
            {plein ? 'Quitter le plein écran' : 'Plein écran'}
          </button>
        )}
      </div>
      <div className="co-plan" data-reduit={reduit}>
        <div hidden={reduit} className="co-choix" onMouseLeave={() => surligner([])}>
          <button aria-pressed={!courant} onClick={() => selectionner('')}>
            Vue d’ensemble
          </button>
          {routes.map((o, i) => (
            <button
              key={o.id}
              title={resume(i)}
              aria-pressed={i === selection}
              onMouseEnter={() => surligner([i])}
              onMouseLeave={() => surligner([])}
              onClick={() => selectionner(o.id)}
            >
              <b data-ton={couleur(i)}>{numero(i)}</b>
              <span>
                {o.name}
                <small>
                  {mode === 'comparaison'
                    ? niveauCommun([details(i)], 'brut') + ' → ' + niveauCommun([details(i)], 'residuel')
                    : niveauCommun([details(i)], mode)}
                  {details(i)?.some((e) => e.note.includes('Brouillon')) ? ' · Brouillon' : ''}
                </small>
              </span>
              <small>{scenarios[i]?.vraisemblanceTexte}</small>
            </button>
          ))}
        </div>
        <div className="co-corps">
          {' '}
          {courant && ligne && (
            <div className="co-info" aria-live="polite">
              <div>
                <strong>{courant.name}</strong>
                <small className="co-evaluation">{resume(selection)}</small>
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
                <button onClick={() => fiche(courant.id)}>Ouvrir la fiche ↗</button>
              </div>
            </div>
          )}
          <div className="co-defile" role="region" aria-label="Chemins par phase" tabIndex={0}>
            <div className="co-graphe" data-isole={seuls}>
              <Traces
                liens={seuls ? liens.filter((l) => l.route === selection) : liens}
                actifs={actifs}
                ton={couleur}
              />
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

                        const focus =
                          survol.length === 1 && !seuls && n.routes.includes(survol[0]!)
                            ? survol
                            : concerne
                              ? [selection]
                              : visibles;
                        const id = focus[0]!;
                        const groupes = focus.map(details);
                        const aide = focus
                          .map((i) => {
                            const refs = routes[i]?.data[phase.mesures];
                            return (
                              numero(i) +
                              ' · ' +
                              resume(i) +
                              '\nMesures liées à cette étape · ' +
                              (Array.isArray(refs) ? refs.length : 0)
                            );
                          })
                          .join('\n');
                        const mesures = routes[id]?.data[phase.mesures];
                        return (
                          <button
                            key={n.index}
                            data-noeud={n.index}
                            title={aide}
                            aria-description={aide}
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
                                fiche(routes[id]!.id);
                              } else {
                                partager(n);
                                boite.current?.showModal();
                              }
                            }}
                          >
                            <Contours mode={mode} groupes={groupes} echelle={echelle} />
                            <span>
                              <Icone valeur={routes[id]?.data[phase.id + 'Icon']} />
                              <LogoPhase valeur={routes[id]?.data[phase.id + 'SupplierRef']} logos={logos} />
                              {visibles.map((i) => (
                                <b key={i} data-ton={couleur(i)}>
                                  {numero(i)}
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
        </div>
      </div>
      <div className="co-legende">
        {echelle.map((n) => (
          <small key={n.label}>
            <svg width="12" height="12" aria-hidden="true">
              <rect x="1" y="1" width="10" height="10" rx="3" stroke={n.color} strokeWidth="2" fill="none" />
            </svg>
            {n.label}
          </small>
        ))}
        <small>┄ Niveau indisponible ou variable</small>
      </div>
    </section>
  );
}
