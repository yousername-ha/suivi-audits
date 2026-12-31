import { BarreFiltres } from '../components/BarreFiltres';
import { Anchor, Card, Stack, Text, TextInput, Title } from '@mantine/core';
import { jourFr } from '@suivi/shared';
import { Page, PageHeader } from '@suivi/ui';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { ancreArticle } from '../components/AideGuide';
import { HELP_ARTICLES, HELP_VERSION } from '../help';
import { useMe } from '../session';

const searchable = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
export function HelpPage() {
  const me = useMe();
  const [search, setSearch] = useState('');
  const permitted = HELP_ARTICLES.filter((a) => !a.permission || me.permissions.includes(a.permission));
  const articles = permitted.filter((a) =>
    searchable([a.title, ...a.steps].join(' ')).includes(searchable(search.trim())),
  );
  // Lien vers un article (aide « ? » d'une page, /aide#aide-…) : l'article demandé vient à l'écran à l'ouverture.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash]);
  return (
    <Page>
      <PageHeader
        title="Guide d’utilisation"
        description={`Documentation du ${jourFr(HELP_VERSION)} · Application ${me.version}`}
      />
      <Stack>
        <BarreFiltres label="Rechercher dans le guide">
          <TextInput
            label="Rechercher dans le guide"
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
        </BarreFiltres>
        <Text size="sm" c="dimmed">
          Les fonctions disponibles dépendent de vos droits. Ce guide décrit les écrans livrés, pas une attestation de
          conformité.
        </Text>
        {articles.length === 0 && <Text role="status">Aucun article ne correspond à votre recherche.</Text>}
        {/* Sommaire fixe (critique Verre, constat F94, 11/12/2026) : les articles affichés, à droite sur ordinateur et
            immobile pendant la lecture, au-dessus des articles ailleurs. */}
        <div className="aide-disposition">
          {articles.length > 0 && (
            <nav aria-label="Sommaire du guide" className="aide-sommaire">
              <Text className="texte-titre" size="sm" mb="xs">
                Sommaire
              </Text>
              <ol>
                {articles.map((article) => (
                  <li key={article.id}>
                    <Anchor href={`#${ancreArticle(article.id)}`} size="sm">
                      {article.title}
                    </Anchor>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <Stack>
            {articles.map((article) => (
              <Card key={article.id} withBorder id={ancreArticle(article.id)} className="aide-article">
                <Stack gap="sm">
                  <Title order={2} size="h4">
                    {article.title}
                  </Title>
                  <ol>
                    {article.steps.map((step) => (
                      <li key={step}>
                        <Text size="sm">{step}</Text>
                      </li>
                    ))}
                  </ol>
                  <Anchor href={article.link}>Ouvrir le module</Anchor>
                </Stack>
              </Card>
            ))}
          </Stack>
        </div>
      </Stack>
    </Page>
  );
}
