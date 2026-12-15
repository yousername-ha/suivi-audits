/* Les explications restent disponibles à la demande : les données et commandes commencent sous un en-tête court. Décision
   du RSSI du 02/12/2026 (« couper franchement ») : l'aide « ? » rejoint les actions de l'en-tête au lieu d'occuper une
   ligne sous le titre. */
import { APropos, PageHeader } from '@suivi/ui';
import type { ComponentProps } from 'react';

export function EnteteVulnerabilites({ description, actions, ...props }: ComponentProps<typeof PageHeader>) {
  return (
    <PageHeader
      {...props}
      actions={
        description ? (
          <>
            {actions}
            <APropos>{description}</APropos>
          </>
        ) : (
          actions
        )
      }
    />
  );
}
