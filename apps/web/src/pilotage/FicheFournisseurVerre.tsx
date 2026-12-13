/* Fiche du fournisseur en style « Verre » (dessin FicheFournisseur validé par le RSSI le 27/11/2026). En-tête : logo du
   fournisseur s'il en a un (ADR 0119), sinon initiales ; nom, puces (criticité, hébergeur HDS déclaré, certificat à
   traiter) ; logo modifiable d'un clic selon les droits ; onglets « Fiche », « Contacts » (ADR 0120), « Contrats »
   (certificats et contrôles), « Évaluations » et « Machines et RACI » (groupes de machines en cartes, matrice RACI « Qui
   décide quoi »). Fenêtre compacte (demande du RSSI du 12/12/2026).
   Les champs, l'enregistrement et les droits sont ceux de la fiche existante (Fournisseurs.tsx), passés tels quels ;
   cette vue ne fait que les répartir. Pied : dernière modification de la matrice RACI (seule donnée signée disponible),
   « Fermer » et « Enregistrer la fiche » sur les onglets qui portent des champs de la fiche.
   Revue de goût visuel (demande du RSSI du 13/12/2026) : fenêtre ancrée en haut, corps de hauteur stable qui défile seul
   (en-tête et onglets fixes), pied plat sous un filet, une seule échelle de titres de section (h3.fsv-etiquette), boutons
   secondaires d'un seul style (fsv-action), matrice RACI sans cadre imbriqué. */
import { Button, Group, Stack, Tabs, Text, VisuallyHidden } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { MatriceRaciReponse } from '@suivi/shared';
import { get } from '../api';
import { useCan } from '../session';
import { GroupesDuFournisseurSection } from './GroupesDuFournisseur';
import { cleMatriceRaci, MatriceRaciFournisseur, urlMatriceRaci } from './MatriceRaci';
import type { Fournisseur } from './fournisseurs-types';
import { ligneModificationRaci, pucesFiche } from './fournisseurs-verre';
import { ContactsFournisseur } from './ContactsFournisseur';
import { LogoFicheVerre } from './LogoFournisseur';

export type OngletFiche = 'fiche' | 'contacts' | 'contrats' | 'evaluations' | 'responsabilites';
/* Libellés courts (fenêtre compacte, demande du RSSI du 12/12/2026) : les cinq onglets tiennent sur une ligne. */
const ONGLETS: [OngletFiche, string][] = [
  ['fiche', 'Fiche'],
  ['contacts', 'Contacts'],
  ['contrats', 'Contrats'],
  ['evaluations', 'Évaluations'],
  ['responsabilites', 'Machines et RACI'],
];
const estOnglet = (v: string | null): v is OngletFiche => ONGLETS.some(([o]) => o === v);

/** Titre de la fenêtre : logo du fournisseur s'il en a un (ADR 0119), sinon pastille aux initiales, et nom ; « Fiche de »
    reste lu par les lecteurs d'écran. Avec le droit de modifier, le carré du logo ouvre le sélecteur de fichier. */
export function TitreFicheVerre({ nom, id }: { nom: string; id: string }) {
  return (
    <span className="fsv-fiche-titre">
      <LogoFicheVerre fournisseurId={id} nom={nom} />
      <span>
        <VisuallyHidden component="span">Fiche de </VisuallyHidden>
        {nom}
      </span>
    </span>
  );
}

/** Auteur de la dernière modification de la matrice RACI (même requête et même cache que la matrice). */
function ModificationRaci({ fournisseurId }: { fournisseurId: string }) {
  const q = useQuery({
    queryKey: cleMatriceRaci(fournisseurId),
    queryFn: () => get<MatriceRaciReponse>(urlMatriceRaci(fournisseurId)),
  });
  const ligne = ligneModificationRaci(q.data?.matrice);
  return ligne ? <Text className="fsv-fiche-modif">{ligne}</Text> : <span />;
}

export function FicheFournisseurVerre({
  fournisseur,
  modifiable,
  ongletInitial,
  erreur,
  identite,
  certificats,
  controles,
  criteres,
  historique,
  enregistrer,
  onEvaluer,
  onDone,
}: {
  fournisseur: Fournisseur;
  modifiable: boolean;
  ongletInitial: OngletFiche;
  erreur: ReactNode;
  identite: ReactNode;
  certificats: ReactNode;
  controles: ReactNode;
  criteres: ReactNode;
  historique: ReactNode;
  /** Bouton « Enregistrer la fiche » (absent sans le droit de modifier). */
  enregistrer: ReactNode;
  onEvaluer: () => void;
  onDone: () => void;
}) {
  const [onglet, setOnglet] = useState<OngletFiche>(ongletInitial);
  const peutEvaluer = useCan()('fournisseurs', 'modifier');
  const puces = pucesFiche(fournisseur);
  const champsFiche = onglet === 'fiche' || onglet === 'contrats';
  return (
    <Stack className="fsv-fiche" gap="md">
      {puces.length > 0 && (
        <p className="fsv-fiche__puces">
          {puces.map((x) => (
            <span key={x.libelle} className="fsv-puce" data-tone={x.ton}>
              {x.libelle}
            </span>
          ))}
        </p>
      )}
      {erreur}
      <Tabs className="fsv-fiche__onglets" value={onglet} onChange={(v) => estOnglet(v) && setOnglet(v)} keepMounted>
        <Tabs.List aria-label="Rubriques de la fiche">
          {ONGLETS.map(([valeur, libelle]) => (
            <Tabs.Tab key={valeur} value={valeur}>
              {libelle}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {/* Contenu des onglets dans un simple bloc : une rangée de boutons en fin d'onglet (« Ajouter un contrôle »)
            n'est pas prise pour le pied de la fenêtre. Chaque panneau est la zone qui défile (en-tête, onglets et pied
            restent en place) : il reçoit le focus pour défiler au clavier (WCAG 2.1.1). */}
        <Tabs.Panel value="fiche" tabIndex={0}>
          <div className="fsv-onglet">{identite}</div>
        </Tabs.Panel>
        {/* Contacts (ADR 0120) : le champ texte « Contact » de l'onglet « Fiche » reste inchangé. */}
        <Tabs.Panel value="contacts" tabIndex={0}>
          <div className="fsv-onglet">
            <ContactsFournisseur fournisseurId={fournisseur.id} nom={fournisseur.name} />
          </div>
        </Tabs.Panel>
        <Tabs.Panel value="contrats" tabIndex={0}>
          <div className="fsv-onglet">
            <section className="fsv-section">{certificats}</section>
            <section className="fsv-section">{controles}</section>
          </div>
        </Tabs.Panel>
        <Tabs.Panel value="evaluations" tabIndex={0}>
          <div className="fsv-onglet">
            <section className="fsv-section">{criteres}</section>
            <section className="fsv-section">
              <div className="fsv-section__entete">
                <h3 className="fsv-etiquette">Historique des évaluations</h3>
                {peutEvaluer && (
                  <Button variant="default" className="fsv-action" onClick={onEvaluer}>
                    Évaluer le fournisseur
                  </Button>
                )}
              </div>
              {historique}
            </section>
          </div>
        </Tabs.Panel>
        {/* Dessin validé par le RSSI le 27/11/2026 : groupes de machines maintenus en cartes, puis « Qui décide quoi »
            (section sans cadre, séparée par l'espacement des sections). */}
        <Tabs.Panel value="responsabilites" tabIndex={0}>
          <div className="fsv-onglet">
            <GroupesDuFournisseurSection fournisseurId={fournisseur.id} cartes />
            <section className="fsv-raci" aria-label="Qui décide quoi">
              <MatriceRaciFournisseur fournisseurId={fournisseur.id} nomFournisseur={fournisseur.name} verre />
            </section>
          </div>
        </Tabs.Panel>
      </Tabs>
      <Group justify="space-between" className="fenetre-actions fsv-fiche__pied">
        {onglet === 'responsabilites' ? <ModificationRaci fournisseurId={fournisseur.id} /> : <span />}
        <Group>
          <Button variant="default" onClick={onDone}>
            Fermer
          </Button>
          {modifiable && champsFiche && enregistrer}
        </Group>
      </Group>
    </Stack>
  );
}
