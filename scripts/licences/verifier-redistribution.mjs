/** Une déclaration AGPL du code ne vaut pas autorisation sur les contenus tiers. */
import { readFileSync } from 'node:fs';
const policy = JSON.parse(readFileSync(new URL('../../docs/licences/CONTENUS-TIERS.json', import.meta.url), 'utf8'));
const blocked = policy.contents.filter((item) =>
  ['blocking', 'legal-review', 'binary-audit-required'].includes(item.status),
);
if (blocked.length) {
  console.error('Redistribution déclarée intégralement libre bloquée : ' + blocked.map((item) => item.id).join(', '));
  console.error(
    'Voir docs/licences/RAPPORT-AGPL.md ; accord des titulaires ou retrait/remplacement à valider avant publication.',
  );
  process.exitCode = 1;
} else console.log('Aucun blocage déclaré dans le registre des contenus ; la validation juridique reste distincte.');
