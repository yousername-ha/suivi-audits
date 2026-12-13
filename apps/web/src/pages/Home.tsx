/* Accueil : tableaux de bord de la personne, favoris en barre (ADR 0109), au style de la vue analytique (ADR 0108) ; le
   premier favori s'ouvre à l'arrivée. Ses tableaux se modifient et se partagent ; ceux des autres (proposés d'office, partagés,
   publics) restent en lecture seule, avec les chiffres de leur auteur quand ils sont ouverts. Puis accès aux modules et
   activité en cours. Sans droit métier, seuls les tableaux aux chiffres ouverts ont des données. */
import { ActionIcon, Button, Card, Stack, Text, Title, Tooltip, VisuallyHidden } from '@mantine/core';
import { ErrorAlert, IconeAdministration, IconeDocuments, IconeHistorique, Page, PageHeader } from '@suivi/ui';
import type { ChiffresPublics, TableauDetail } from '@suivi/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { cartesVisibles } from '../administration-droits';
import { api, get } from '../api';
import type { SyntheseApi } from '../components/Synthese';
import { EditionTableauDeBord } from '../components/DispositionTableauDeBord';
import { syntheseOuverte, TableauDeBordConformite } from '../components/TableauDeBord';
import {
  BandeauTableau,
  CLE_TABLEAUX,
  BoutonCreer,
  FenetreCreer,
  MenuTableaux,
  OngletsTableaux,
  PartageTableau,
  descriptifTableau,
  useTableaux,
} from '../components/TableauxDeBord';
import { useLive, usePresence } from '../realtime';
import { canAdminArea, canReadBusiness, useCan, useMe } from '../session';

const RESOURCE_LABELS: [RegExp, string][] = [
  [/^documents\/.+/, 'un document'],
  [/^documents$/, 'les documents'],
  [/^admin/, 'l’administration'],
  [/^account$/, 'son compte'],
  [/^home$/, 'l’accueil'],
];
const resourceLabel = (r: string) => RESOURCE_LABELS.find(([re]) => re.test(r))?.[1] ?? r;

/** Adresse du site de l'organisation, acceptée seulement en https : lien ouvert par clic explicite, jamais chargé. */
const siteHttps = (u: string) => {
  try {
    return new URL(u).protocol === 'https:' ? u : '';
  } catch {
    return '';
  }
};
function LienSite({ url, nom }: { url: string; nom: string }) {
  return (
    <Button
      component="a"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      variant="default"
      rightSection={
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M7 17L17 7M9 7h8v8" />
        </svg>
      }
    >
      Site {nom}
      <VisuallyHidden> (nouvel onglet)</VisuallyHidden>
    </Button>
  );
}

export function HomePage() {
  const me = useMe();
  const can = useCan();
  const site = siteHttps(me.orgSite);
  usePresence('home');
  const { presence } = useLive();
  const synthese = useQuery({
    queryKey: ['synthese'],
    queryFn: () => get<SyntheseApi>('/api/mur/synthese'),
    enabled: canReadBusiness(can),
  });
  const qc = useQueryClient();
  const tableaux = useTableaux();
  const t = tableaux.data;
  const [choisi, setChoisi] = useState<string | null>(null);
  const [mode, setMode] = useState<'lecture' | 'edition' | 'partage'>('lecture');
  const [catalogueAuDepart, setCatalogueAuDepart] = useState(false);
  const [creation, setCreation] = useState(false);
  const [erreurOnglet, setErreurOnglet] = useState<unknown>(null);
  // Tableau choisi hors des favoris, depuis la liste du bouton déroulant : lu à part.
  const horsFavoris = !!t && !!choisi && !t.onglets.some((o) => o.id === choisi);
  const choisiHors = useQuery({
    queryKey: [...CLE_TABLEAUX, choisi, 'detail'],
    queryFn: () => get<TableauDetail>(`/api/tableaux-de-bord/${choisi}`),
    enabled: horsFavoris,
  });
  // Premier favori à l'arrivée (ADR 0109) ; un tableau supprimé ou devenu invisible ramène au premier.
  const actif: TableauDetail | undefined = t
    ? (t.onglets.find((o) => o.id === choisi) ?? (horsFavoris ? choisiHors.data : undefined) ?? t.onglets[0])
    : undefined;
  const ouverts = useQuery({
    queryKey: [...CLE_TABLEAUX, actif?.id, 'chiffres'],
    queryFn: () => get<ChiffresPublics>(`/api/tableaux-de-bord/${actif!.id}/chiffres`),
    enabled: !!actif?.chiffresOuverts,
  });
  const chiffres = actif?.chiffresOuverts ? (ouverts.data ?? null) : null;
  const s = chiffres ? syntheseOuverte(chiffres, synthese.data, me.orgName) : synthese.data;
  // Style Verre : le « Bonjour » se place dans la barre du haut, à l'emplacement que Layout réserve.
  const [bonjour, setBonjour] = useState<HTMLElement | null>(null);
  useEffect(() => setBonjour(document.getElementById('entete-bonjour')), []);
  const peutPartager =
    !!actif &&
    ((actif.origine === 'mien' && !!t?.droits.creer) || (actif.origine === 'propose' && !!t?.droits.modeles));

  function choisir(id: string) {
    setChoisi(id);
    setMode('lecture');
  }
  async function retirer(id: string) {
    setErreurOnglet(null);
    try {
      await api('PUT', '/api/tableaux-de-bord/onglets', {
        body: { tableaux: (t?.onglets ?? []).map((o) => o.id).filter((x) => x !== id) },
      });
      await qc.invalidateQueries({ queryKey: CLE_TABLEAUX });
    } catch (e) {
      setErreurOnglet(e);
    }
  }
  const online = [...new Map(presence.map((p) => [p.username, p])).values()];

  const acces = (
    <>
      {canReadBusiness(can) && (
        <Card withBorder className="acces-carte">
          <Stack gap="sm">
            <span className="acces-icone" aria-hidden="true">
              <IconeHistorique />
            </span>
            <Title order={2} size="h4">
              Pilotage
            </Title>
            <Text size="sm" c="dimmed">
              Retrouvez vos mesures, vos écarts, votre plan d’audit et vos modules de pilotage.
            </Text>
            <Button component={Link} to="/pilotage">
              Ouvrir le pilotage
            </Button>
          </Stack>
        </Card>
      )}
      {can('documents', 'lire') && (
        <Card withBorder className="acces-carte">
          <Stack gap="sm">
            <span className="acces-icone" aria-hidden="true">
              <IconeDocuments />
            </span>
            <Title order={2} size="h4">
              Documents et liens
            </Title>
            <Text size="sm" c="dimmed">
              Preuves et documents chiffrés, versions, liens vers les partages réseau.
            </Text>
            <Button component={Link} to="/documents" variant="light">
              Voir les documents
            </Button>
          </Stack>
        </Card>
      )}
      {canAdminArea(can) && (
        <Card withBorder className="acces-carte">
          <Stack gap="sm">
            <span className="acces-icone" aria-hidden="true">
              <IconeAdministration />
            </span>
            <Title order={2} size="h4">
              Administration
            </Title>
            <Text size="sm" c="dimmed">
              Plateforme (comptes, référentiels, import) et configuration système (sauvegardes, versions, journal
              d’audit).
            </Text>
            <Button
              component={Link}
              to={cartesVisibles(can, 'plateforme').length ? '/plateforme' : '/systeme'}
              variant="light"
            >
              Administrer
            </Button>
          </Stack>
        </Card>
      )}
      <Card withBorder className="presence-liste">
        <Title order={2} size="h4" mb="xs">
          En ce moment
        </Title>
        {online.length ? (
          <Stack gap="2xs">
            {online.map((p) => (
              <Text size="sm" key={p.username}>
                <b>{p.name}</b> {p.mode === 'edit' ? 'modifie' : 'consulte'} {resourceLabel(p.resource)}
              </Text>
            ))}
          </Stack>
        ) : (
          <Text size="sm" c="dimmed">
            Personne d’autre n’est connecté.
          </Text>
        )}
      </Card>
    </>
  );

  const verre = me.appearance.style === 'verre';
  const salut = `Bonjour ${me.user?.displayName || me.user?.username}`;
  const peutModifier = !!(s && actif && mode === 'lecture' && actif.modifiable);
  const peutOuvrirPartage = !!(actif && mode === 'lecture' && peutPartager);
  const modifier = () => {
    setCatalogueAuDepart(false);
    setMode('edition');
  };
  return (
    <Page>
      {!verre && <Text className="page-eyebrow">Vue d’ensemble</Text>}
      {verre ? (
        bonjour && createPortal(<Title order={1}>{salut}</Title>, bonjour)
      ) : (
        <PageHeader
          title={salut}
          description={s ? `Tableau de bord — ${s.organisation}` : undefined}
          actions={
            (site || peutModifier || peutOuvrirPartage) && (
              <>
                {peutModifier && (
                  <Button variant="default" onClick={modifier}>
                    Modifier la disposition
                  </Button>
                )}
                {peutOuvrirPartage && (
                  <Button variant="default" onClick={() => setMode('partage')}>
                    Partager
                  </Button>
                )}
                {site && <LienSite url={site} nom={me.orgName} />}
              </>
            )
          }
        />
      )}
      {synthese.error && <ErrorAlert error={synthese.error} />}
      <ErrorAlert error={ouverts.error ?? erreurOnglet} />
      {actif && mode === 'lecture' && (
        <BandeauTableau
          tableau={actif}
          onRetirer={
            t && t.onglets.length > 1 && t.onglets.some((o) => o.id === actif.id)
              ? () => void retirer(actif.id)
              : undefined
          }
        />
      )}
      {actif && mode === 'partage' && t && (
        <PartageTableau tableau={actif} peutPublier={t.droits.publier} onFin={() => setMode('lecture')} />
      )}
      {s &&
        (mode === 'edition' && actif?.modifiable && synthese.data ? (
          <EditionTableauDeBord
            key={actif.id}
            s={synthese.data}
            tableau={actif}
            ouvrirCatalogue={catalogueAuDepart}
            onFin={() => setMode('lecture')}
          />
        ) : (
          // Module « tableau de bord » désactivé ou onglets indisponibles : disposition standard, sans onglets.
          <TableauDeBordConformite
            key={actif?.id ?? 'standard'}
            s={s}
            disposition={actif?.disposition ?? null}
            ouverts={chiffres}
            gauche={t && actif && <OngletsTableaux donnees={t} actif={actif.id} onChoisir={choisir} />}
            titre={
              t && actif && !t.onglets.some((o) => o.id === actif.id)
                ? { nom: actif.nom, description: descriptifTableau(actif) }
                : undefined
            }
            outils={
              t &&
              mode === 'lecture' && (
                <>
                  <MenuTableaux donnees={t} actif={actif?.id ?? ''} onChoisir={choisir} />
                  {t.droits.creer && <BoutonCreer onCreer={() => setCreation(true)} />}
                  {verre && peutModifier && (
                    <OutilAccueil label="Modifier la disposition" onClick={modifier}>
                      <path d="M2.5 13.5l.6-2.9 7.6-7.6 2.3 2.3-7.6 7.6-2.9.6zM9.6 4.1l2.3 2.3" />
                    </OutilAccueil>
                  )}
                  {verre && peutOuvrirPartage && (
                    <OutilAccueil label="Partager" onClick={() => setMode('partage')}>
                      <circle cx="4" cy="8" r="1.8" />
                      <circle cx="12" cy="3.8" r="1.8" />
                      <circle cx="12" cy="12.2" r="1.8" />
                      <path d="M5.6 7.2l4.8-2.6M5.6 8.8l4.8 2.6" />
                    </OutilAccueil>
                  )}
                  {verre && site && <LienSite url={site} nom={me.orgName} />}
                </>
              )
            }
          />
        ))}
      {t && (
        <>
          <FenetreCreer
            ouverte={creation}
            donnees={t}
            onFermer={() => setCreation(false)}
            onCree={(nouveau) => {
              setCreation(false);
              setChoisi(nouveau.id);
              setCatalogueAuDepart(nouveau.disposition.dalles.every((x) => x.masquee));
              setMode('edition');
            }}
          />
        </>
      )}
      {(!s || me.appearance.style !== 'verre') && (
        <div className="grille-cartes">
          {s && (
            <div className="section-label carte-large">
              <Text className="page-eyebrow">Votre espace de travail</Text>
              <Text size="sm" c="dimmed">
                Accès aux modules et activité de l’équipe
              </Text>
            </div>
          )}
          {acces}
        </div>
      )}
    </Page>
  );
}

/** Commande ronde de l'accueil en style Verre, à côté des outils du tableau de bord ; le libellé reste le nom du bouton. */
function OutilAccueil({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Tooltip label={label} withArrow>
      <ActionIcon variant="default" size="lg" className="tdb-outil" aria-label={label} onClick={onClick}>
        <svg
          viewBox="0 0 16 16"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {children}
        </svg>
      </ActionIcon>
    </Tooltip>
  );
}
