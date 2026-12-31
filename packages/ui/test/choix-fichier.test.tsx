import { FileButton, MantineProvider } from '@mantine/core';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { theme, viderChoixFichier } from '../src/theme.ts';

describe('Boutons de choix de fichier', () => {
  it('le thème vide le choix précédent à l’ouverture du sélecteur, pour tous les FileButton', () => {
    const props = theme.components?.FileButton?.defaultProps as { inputProps?: { onClick?: unknown } } | undefined;
    expect(props?.inputProps?.onClick).toBe(viderChoixFichier);
    const champ = { value: 'C:\\fakepath\\logo.png' } as HTMLInputElement;
    viderChoixFichier({ currentTarget: champ });
    expect(champ.value).toBe('');
  });
  it('le bouton se rend avec le thème', () => {
    const html = renderToStaticMarkup(
      <MantineProvider theme={theme}>
        <FileButton onChange={() => undefined}>{() => <button type="button">Choisir</button>}</FileButton>
      </MantineProvider>,
    );
    expect(html).toContain('type="file"');
  });
});
