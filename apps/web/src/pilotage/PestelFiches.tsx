/* Registre des enjeux (ADR 0116, décisions du RSSI du 29/11/2026) : sens de chaque enjeu du contexte (favorable,
   défavorable : ISO 9001:2015, 4.1, note 1), repris par le SWOT des processus, et risques et pistes de progrès qui
   découlent de chaque enjeu (traçabilité ISO/IEC 27001:2022, 4.1 → 6.1.1). Présentation seulement : les valeurs viennent de
   l'API PESTEL, les écritures passent par `onOrienter` et `onRelier` (Pestel.tsx). Le sens et les rattachements se posent
   dans le registre des enjeux ; ailleurs, la mention « N risques liés » ouvre la liste en lecture, chaque fiche s'ouvrant
   dans son écran. Les fiches proposées viennent des listes existantes du périmètre (déjà filtrées par droits). */
import { Modal, MultiSelect, Select, Text, VisuallyHidden } from '@mantine/core';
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
}: {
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
        aria-label={`Sens de l’enjeu ${enjeu.label} dans le registre`}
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
    qui peut modifier, la même fenêtre rattache ou détache des fiches. Rien sans fiche hors du registre. */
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
        aria-haspopup="dialog"
        onClick={() => setOuvert(true)}
      >
        <Icone nom="shield" />
        {libelle || 'Relier des risques'}
        <VisuallyHidden> : {enjeu.label}</VisuallyHidden>
      </button>
      {ouvert && (
        <FenetreFiches
          smsi={smsi}
          enjeu={enjeu}
          edition={edition}
          enCours={enCours}
          onRelier={onRelier}
          onClose={() => setOuvert(false)}
        />
      )}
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

function FenetreFiches({
  smsi,
  enjeu,
  edition,
  enCours,
  onRelier,
  onClose,
}: {
  smsi: string;
  enjeu: EnjeuPestel;
  edition: boolean;
  enCours: boolean;
  onRelier: Relier;
  onClose: () => void;
}) {
  const adresse = useLocation();
  const retour = `${adresse.pathname}${adresse.search}`;
  const fiches = enjeu.fiches ?? [];
  const valeur = fiches.map((f) => f.ref);
  const q = useQuery({
    queryKey: ['grc', smsi, 'pestel-fiches-candidates'],
    queryFn: () => candidats(smsi),
    enabled: edition,
  });
  // Les fiches déjà liées restent dans les choix, même hors des listes chargées.
  const deja = (source: 'risque' | 'piste') =>
    fiches.filter((f) => f.source === source).map((f) => ({ value: f.ref, label: f.intitule }));
  const fusion = (a: { value: string; label: string }[], b: { value: string; label: string }[]) => [
    ...b,
    ...a.filter((x) => !b.some((y) => y.value === x.value)),
  ];
  const choix = [
    { group: 'Risques', items: fusion(q.data?.risques ?? [], deja('risque')) },
    { group: 'Pistes de progrès', items: fusion(q.data?.pistes ?? [], deja('piste')) },
  ].filter((g) => g.items.length);
  const changer = (suite: string[]) => {
    const ajouter = suite.filter((r) => !valeur.includes(r));
    const retirer = valeur.filter((r) => !suite.includes(r));
    if (ajouter.length || retirer.length) void onRelier(enjeu, ajouter, retirer);
  };
  return (
    <Modal
      opened
      size="lg"
      lockScroll={false}
      onClose={onClose}
      classNames={{ content: 'fiche-defilement' }}
      title={`Risques liés · ${enjeu.label}`}
      closeButtonProps={{ 'aria-label': 'Fermer les risques liés' }}
    >
      <div className="pestel-studio pestel-fiches-fenetre">
        <p className="pestel-fiches-note">
          Risques et pistes de progrès qui découlent de cet enjeu (ISO/IEC 27001:2022, 6.1.1, en tenant compte des
          enjeux du 4.1).
        </p>
        {fiches.length ? (
          <ul className="pestel-fiches-liste">
            {fiches.map((f) => (
              <li key={f.ref} data-source={f.source}>
                <Icone nom={f.source === 'risque' ? 'shield' : 'flag'} />
                <Link to={lienAvecRetour(f.lien, retour)}>
                  <VisuallyHidden>{f.source === 'risque' ? 'Risque' : 'Piste de progrès'} : </VisuallyHidden>
                  {f.intitule}
                  <VisuallyHidden> : ouvrir la fiche</VisuallyHidden>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Text size="sm">Aucun risque ni aucune piste de progrès lié à cet enjeu.</Text>
        )}
        {edition && (
          <MultiSelect
            searchable
            label="Risques et pistes de progrès liés"
            placeholder={q.isPending ? 'Chargement des fiches…' : 'Rechercher une fiche'}
            nothingFoundMessage="Aucune fiche"
            data={choix}
            value={valeur}
            disabled={enCours || q.isPending}
            onChange={changer}
            comboboxProps={{ withinPortal: true }}
          />
        )}
      </div>
    </Modal>
  );
}
