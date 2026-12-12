/* Registre des enjeux (ADR 0116, décisions du RSSI du 29/11/2026) : sens de chaque enjeu du contexte (favorable,
   défavorable : ISO 9001:2015, 4.1, note 1), repris par le SWOT des processus, et risques et pistes de progrès qui
   découlent de chaque enjeu (traçabilité ISO/IEC 27001:2022, 4.1 → 6.1.1). Présentation seulement : les valeurs viennent de
   l'API PESTEL, les écritures passent par `onOrienter` et `onRelier` (Pestel.tsx). Le sens et les rattachements se règlent directement dans le facteur ou le registre. Les fiches proposées viennent des listes existantes du périmètre (déjà filtrées par droits). */
import { ActionIcon, Select, VisuallyHidden } from '@mantine/core';
import {
  LIBELLES_SENS_ENJEU,
  libelleFichesLiees,
  natureConstat,
  type EnjeuPestel,
  type GrcObject,
  type SensEnjeu,
} from '@suivi/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Symbole } from './ContexteLecture';
import { toutesLesPages } from './ContexteEnBref';
import { OPTIONS_SENS, sensAffiche, sensReglable } from './pestel-presentation';
import { lienAvecRetour } from './swot-presentation';

/** Pictogrammes des fiches rattachées (tracés des sources du SWOT : risque, piste de progrès), décoratifs. */
function Icone({ nom }: { nom: 'shield' | 'flag' }) {
  return (
    <svg className="pestel-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {nom === 'shield' ? <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z" /> : <path d="M5 21V4h11l-2 4 2 4H5" />}
    </svg>
  );
}

export type Orienter = (enjeu: EnjeuPestel, sens: SensEnjeu | null) => Promise<boolean>;
export type Relier = (enjeu: EnjeuPestel, ajouter: string[], retirer: string[]) => Promise<boolean>;

/** Liste « Sens » d'un enjeu du registre (même mécanisme que « Classement ») ; lecture seule sinon. Une ligne saisie d'un
    SWOT porte le sens de son quadrant, affiché sans liste. */
export function SensEnjeuChamp({
  enjeu,
  modifiable,
  enCours,
  onOrienter,
  dansFacteur = false,
}: {
  dansFacteur?: boolean;
  enjeu: EnjeuPestel;
  modifiable: boolean;
  enCours: boolean;
  onOrienter: Orienter;
}) {
  const sens = sensAffiche(enjeu);
  if (!modifiable || !sensReglable(enjeu))
    return (
      <div className="pestel-assignment pestel-sens">
        <span
          className="pestel-static-factor pestel-sens-statique"
          title={sensReglable(enjeu) ? undefined : 'Sens du quadrant de l’analyse SWOT'}
        >
          <VisuallyHidden>Sens : </VisuallyHidden>
          {sens ? LIBELLES_SENS_ENJEU[sens] : 'Sens non renseigné'}
        </span>
      </div>
    );
  return (
    <div className="pestel-assignment pestel-sens">
      <Select
        clearable
        label="Sens"
        aria-label={`Sens de l’enjeu ${enjeu.label}${dansFacteur ? '' : ' dans le registre'}`}
        placeholder="Non renseigné"
        clearButtonProps={{
          'aria-hidden': false,
          tabIndex: 0,
          'aria-label': `Retirer le sens de l’enjeu ${enjeu.label}`,
        }}
        disabled={enCours}
        data={OPTIONS_SENS}
        value={sens}
        onChange={(valeur) => void onOrienter(enjeu, (valeur as SensEnjeu | null) ?? null)}
      />
    </div>
  );
}

/** Mention « N risques liés » sous un enjeu : ouvre la liste des fiches (chacune ouvre sa fiche) ; dans le registre, pour
    qui peut modifier, la ligne rattache ou détache des fiches. Rien sans fiche hors du registre. */
export function FichesLiees({
  smsi,
  enjeu,
  edition,
  enCours,
  onRelier,
}: {
  smsi: string;
  enjeu: EnjeuPestel;
  /** Registre des enjeux, droit de modifier : rattacher et détacher. */
  edition: boolean;
  enCours: boolean;
  onRelier: Relier;
}) {
  const [ouvert, setOuvert] = useState(false);
  const libelle = libelleFichesLiees(enjeu.fiches);
  if (!libelle && !edition) return null;
  return (
    <>
      <button
        type="button"
        className="pestel-fiches-liees"
        data-vide={libelle ? undefined : 'oui'}
        aria-expanded={ouvert}
        onClick={() => setOuvert(!ouvert)}
      >
        <Icone nom="shield" />
        {libelle || 'Relier des risques'}
        <VisuallyHidden> : {enjeu.label}</VisuallyHidden>
      </button>
      {ouvert && <LiensEnLigne smsi={smsi} enjeu={enjeu} edition={edition} enCours={enCours} onRelier={onRelier} />}
    </>
  );
}

/** Risques et pistes de progrès du périmètre proposés au rattachement (listes existantes ; une liste illisible est omise). */
async function candidats(smsi: string) {
  const [risques, constats] = await Promise.allSettled([
    toutesLesPages(`/api/grc/${smsi}/objects?kind=risk`),
    toutesLesPages(`/api/grc/${smsi}/objects?kind=nonconformity`),
  ]);
  const liste = (r: PromiseSettledResult<GrcObject[]>) => (r.status === 'fulfilled' ? r.value : []);
  const option = (o: GrcObject) => ({ value: `object:${o.id}`, label: o.name });
  return {
    risques: liste(risques)
      .filter((o) => !o.archived)
      .map(option),
    pistes: liste(constats)
      .filter((o) => !o.archived && natureConstat(o.data) === 'piste')
      .map(option),
  };
}

function LiensEnLigne({
  smsi,
  enjeu,
  edition,
  enCours,
  onRelier,
}: {
  smsi: string;
  enjeu: EnjeuPestel;
  edition: boolean;
  enCours: boolean;
  onRelier: Relier;
}) {
  const adresse = useLocation();
  const retour = `${adresse.pathname}${adresse.search}`;
  const fiches = enjeu.fiches ?? [];
  const valeur = fiches.map((f) => f.ref);
  const [retrait, retirer] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ['grc', smsi, 'pestel-fiches-candidates'],
    queryFn: () => candidats(smsi),
    enabled: edition,
  });

  const choix = [
    { group: 'Risques', items: q.data?.risques ?? [] },
    { group: 'Pistes de progrès', items: q.data?.pistes ?? [] },
  ]
    .map((g) => ({ ...g, items: g.items.filter((o) => !valeur.includes(o.value)) }))
    .filter((g) => g.items.length);
  return (
    <div className="pestel-liens-ligne">
      {fiches.map((f) => (
        <div key={f.ref} className="pe-ligne">
          <Icone nom={f.source === 'risque' ? 'shield' : 'flag'} />
          <Link to={lienAvecRetour(f.lien, retour)}>
            <VisuallyHidden>{f.source === 'risque' ? 'Risque' : 'Piste de progrès'} · </VisuallyHidden>
            {f.intitule}
          </Link>
          {edition &&
            (retrait === f.ref ? (
              <div className="pe-confirm">
                <button type="button" disabled={enCours} onClick={() => retirer(null)}>
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={enCours}
                  onClick={async () => {
                    if (await onRelier(enjeu, [], [f.ref])) retirer(null);
                  }}
                >
                  Délier
                </button>
              </div>
            ) : (
              <ActionIcon
                variant="subtle"
                disabled={enCours}
                aria-label={'Délier · ' + f.intitule}
                title="Retirer le lien"
                className="ctx-retirer"
                onClick={() => retirer(f.ref)}
              >
                <Symbole action="Supprimer" />
              </ActionIcon>
            ))}
        </div>
      ))}
      {edition && (
        <Select
          allowDeselect={false}
          searchable
          size="xs"
          aria-label={'Lier une fiche · ' + enjeu.label}
          placeholder={q.isPending ? 'Chargement…' : '＋ Lier un risque ou une piste'}
          nothingFoundMessage="Aucune autre fiche disponible"
          data={choix}
          value={null}
          disabled={enCours || q.isPending}
          onChange={(ref) => {
            if (ref) void onRelier(enjeu, [ref], []);
          }}
        />
      )}
    </div>
  );
}
