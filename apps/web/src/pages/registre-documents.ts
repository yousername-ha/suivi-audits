import type { DocumentOut } from '@suivi/shared';
import { get } from '../api';

/** Même registre hors corbeille pour le flux de pilotage et les tuiles documentaires. */
const parametres = 'tri=modifie&ordre=desc&trash=0';
export const registreDocuments = {
  queryKey: ['documents', parametres],
  queryFn: () => get<DocumentOut[]>('/api/documents?' + parametres),
};
