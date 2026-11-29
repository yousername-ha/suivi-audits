import { MantineProvider } from '@mantine/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Licence } from '../src/components/Licence';

it('propose licence et source local sans compte ni rôle et sans URL vers une branche mouvante', () => {
  const html = renderToStaticMarkup(
    <MantineProvider withCssVariables={false} withGlobalClasses={false}>
      <Licence />
    </MantineProvider>,
  );
  expect(html).toContain('AGPL-3.0-only');
  expect(html).toContain('href="/legal/LICENSE"');
  expect(html).toContain('href="/legal/source.tgz"');
  expect(html).toContain('Code source');
  expect(html).toContain('href="/legal/AUTHORS.md"');
  expect(html).toContain('aria-label="Licence et code source"');
  expect(html).not.toContain('/tree/main');
});
