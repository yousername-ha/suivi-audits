/** Lecture des fragments produits par renderToStaticMarkup, uniquement pour les assertions de texte. */
export function texteRendu(html: string, separation = '') {
  const fragments = html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>|<[^>]*>|([^<>]+)/gi);
  return Array.from(fragments, (m) => m[1] ?? separation).join('');
}
