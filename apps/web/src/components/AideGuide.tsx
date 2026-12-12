/* Aide « ? » des pages qui n'en avaient pas (critique Verre, constat F70, 11/12/2026) : sous le style « Verre », chaque
   page du Pilotage porte une aide dans son en-tête, comme celles qui en ont déjà une (AideDePage). Elle renvoie à l'article
   du guide d'utilisation qui décrit la page : celui dont le lien est l'adresse de la page, sinon celui de la rubrique la
   plus proche (par exemple /pilotage pour le plan d'actions), parmi les articles lisibles avec les droits de la personne.
   Le texte de la page (description sous le titre) n'est ni déplacé ni retiré. */
import { Anchor, Text } from '@mantine/core';
import type { Permission } from '@suivi/shared';
import { Link } from 'react-router';
import { HELP_ARTICLES, type HelpArticle } from '../help';
import { useMe } from '../session';
import { AideDePage } from './Explication';

/** Ancre d'un article dans la page du guide (/aide#aide-…), reprise par son sommaire. */
export const ancreArticle = (id: string) => `aide-${id}`;

/** Article du guide qui décrit une adresse : lien identique, sinon le lien parent le plus long (jamais « / » seul). */
export function articleDuGuide(
  chemin: string,
  permissions: readonly Permission[],
  articles: readonly HelpArticle[] = HELP_ARTICLES,
): HelpArticle | undefined {
  const lisibles = articles.filter((a) => !a.permission || permissions.includes(a.permission));
  const exact = lisibles.find((a) => a.link === chemin);
  if (exact) return exact;
  return lisibles
    .filter((a) => a.link !== '/' && chemin.startsWith(a.link + '/'))
    .sort((a, b) => b.link.length - a.link.length)[0];
}

/** Aide « ? » d'en-tête qui mène au guide d'utilisation (article de la page, ou le guide entier). */
export function AideGuide({ chemin }: { chemin: string }) {
  const me = useMe();
  const article = articleDuGuide(chemin, me.permissions);
  return (
    <AideDePage libelle="Aide de cette page">
      <Text size="sm">
        {article
          ? `Le guide d’utilisation décrit cette page pas à pas, dans l’article « ${article.title} ».`
          : 'Le guide d’utilisation décrit les écrans de l’application pas à pas.'}
      </Text>
      <Anchor component={Link} to={article ? `/aide#${ancreArticle(article.id)}` : '/aide'} size="sm">
        Ouvrir le guide d’utilisation
      </Anchor>
    </AideDePage>
  );
}
