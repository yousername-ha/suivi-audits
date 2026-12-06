/* États de lecture d'un écran, tous styles (décision du RSSI du 06/12/2026, constats F2, F30 et F31 de la critique) :
   - pendant la lecture, un indicateur (roue et texte, rôle « status ») plutôt qu'un écran vide ou un zéro ;
   - après un échec, une seule alerte par écran, formulée pour la personne (« Les constats n'ont pas pu être lus. »), le
     détail technique en second et un bouton « Réessayer » qui relance les lectures en échec.
   Aucun compteur ni « Aucun élément » tant que la liste n'est pas lue : c'est à l'écran de ne pas les afficher (voir le
   registre du Pilotage, Registry.tsx). Sous la CSP stricte : composants Mantine, aucun style en ligne. */
import { Alert, Button, Group, Loader, Stack, Text } from '@mantine/core';

/** Une lecture de données de l'écran (le plus souvent une requête TanStack Query). */
export interface Lecture {
  /** Phrase pour la personne, qui dit ce qui n'a pas pu être lu : « Les constats n'ont pas pu être lus. » */
  message: string;
  /** Erreur de la lecture ; nulle ou absente quand la lecture a réussi ou est en cours. */
  error: unknown;
  /** Relance la lecture. */
  relire: () => unknown;
  /** Relecture en cours (le bouton « Réessayer » patiente). */
  enCours?: boolean;
}

/** Lecture tirée d'un résultat de requête (useQuery ou useInfiniteQuery). */
export function lectureDe(
  message: string,
  q: { error: unknown; isFetching: boolean; refetch: () => unknown },
): Lecture {
  return { message, error: q.error, enCours: q.isFetching, relire: () => q.refetch() };
}

/** Texte technique d'une erreur (message du serveur ou du navigateur). */
export const detailErreur = (e: unknown): string => (e instanceof Error ? e.message : String(e ?? '')).trim();

/** Présentation de l'alerte : titre pour la personne, autres lectures en échec, détail technique, « Réessayer ».
    data-alerte-erreur : même cible de focus que les autres messages d'erreur (focus-erreur.ts). */
export function AlerteLectureVue({
  titre,
  autres = [],
  detail,
  enCours = false,
  onReessayer,
}: {
  titre: string;
  autres?: string[];
  detail: string;
  enCours?: boolean;
  onReessayer: () => void;
}) {
  return (
    <Alert color="red" role="alert" data-alerte-erreur="" title={titre}>
      <Stack gap="xs">
        {autres.map((m) => (
          <Text key={m} size="sm">
            {m}
          </Text>
        ))}
        {detail && <Text size="sm">Détail technique : {detail}</Text>}
        <Group>
          <Button variant="default" size="xs" loading={enCours} onClick={onReessayer}>
            Réessayer
          </Button>
        </Group>
      </Stack>
    </Alert>
  );
}

/** Une seule alerte pour toutes les lectures en échec de l'écran (rien si aucune n'échoue). Le titre est le message de la
    première lecture en échec, dans l'ordre donné (la liste principale en tête) ; « Réessayer » relance toutes les lectures
    en échec. */
export function AlerteLecture({ lectures }: { lectures: Lecture[] }) {
  const echecs = lectures.filter((l) => !!l.error);
  if (!echecs.length) return null;
  const details = [...new Set(echecs.map((l) => detailErreur(l.error)).filter(Boolean))];
  return (
    <AlerteLectureVue
      titre={echecs[0]!.message}
      autres={echecs.slice(1).map((l) => l.message)}
      detail={details.join(' ; ')}
      enCours={echecs.some((l) => l.enCours)}
      onReessayer={() => {
        for (const l of echecs) void l.relire();
      }}
    />
  );
}

/** Indicateur de chargement commun (roue et texte, annoncé par le rôle « status »), au motif des autres écrans (PESTEL,
    cartographie). */
export function ChargementLecture({ libelle }: { libelle: string }) {
  return (
    <Group justify="center" gap="xs" py="md" role="status">
      <Loader size="sm" aria-hidden="true" />
      <Text size="sm">{libelle}</Text>
    </Group>
  );
}
