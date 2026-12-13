/* Les explications restent disponibles à la demande : les données et commandes commencent sous un en-tête court. Style
   « Verre » (décision du RSSI du 02/12/2026, « couper franchement ») : l'aide « ? » rejoint les actions de l'en-tête au
   lieu d'occuper une ligne sous le titre. */
import { APropos, PageHeader } from '@suivi/ui';
import type { ComponentProps } from 'react';
import { useStyleVerre } from '../session';

export function EnteteVulnerabilites({ description, actions, ...props }: ComponentProps<typeof PageHeader>) {
  const verre = useStyleVerre();
  if (verre && description)
    return (
      <PageHeader
        {...props}
        actions={
          <>
            {actions}
            <APropos>{description}</APropos>
          </>
        }
      />
    );
  return (
    <>
      <PageHeader {...props} actions={actions} />
      {description && <APropos>{description}</APropos>}
    </>
  );
}
