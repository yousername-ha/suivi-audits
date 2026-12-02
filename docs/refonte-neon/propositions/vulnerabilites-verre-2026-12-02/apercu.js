/* Interactions locales d'une maquette de validation ; aucune API ni écriture. */
const root = document.documentElement;
const themeButton = document.querySelector('#theme-button');
if (new URLSearchParams(location.search).get('theme') === 'sombre') root.dataset.theme = 'sombre';
function synchroniserTheme() {
  themeButton.setAttribute(
    'aria-label',
    root.dataset.theme === 'sombre' ? 'Passer en mode clair' : 'Passer en mode sombre',
  );
}
synchroniserTheme();
themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'sombre' ? 'clair' : 'sombre';
  synchroniserTheme();
});
const search = document.querySelector('#search-input');
const panel = document.querySelector('#filter-panel');
const filterButton = document.querySelector('#filter-button');
const priority = document.querySelector('#priority-filter');
let filtre = 'toutes';
const rows = [...document.querySelectorAll('tbody tr')];
function filtrer() {
  const q = search.value.toLocaleLowerCase('fr-FR').trim();
  for (const row of rows) {
    const presence = row.dataset.presence;
    row.hidden = !(
      (!q || row.dataset.search.includes(q)) &&
      (!priority.value || row.firstElementChild.textContent.trim() === priority.value) &&
      (filtre === 'toutes' ||
        (filtre === 'exploitees' && row.dataset.exploitee === 'oui') ||
        (filtre === 'detectees' && presence === 'Détectée') ||
        (filtre === 'a_confirmer' && presence === 'À confirmer'))
    );
  }
  const nombre = rows.filter((r) => !r.hidden).length;
  document.querySelector('#row-count').textContent = `${nombre} exemples affichés · 82 failles suivies`;
  document.querySelector('#empty-state').hidden = nombre > 0;
}
document.querySelector('#search-button').addEventListener('click', () => {
  search.hidden = !search.hidden;
  if (!search.hidden) search.focus();
  else {
    search.value = '';
    filtrer();
  }
});
search.addEventListener('input', filtrer);
priority.addEventListener('change', filtrer);
filterButton.addEventListener('click', () => {
  panel.hidden = !panel.hidden;
  filterButton.setAttribute('aria-expanded', String(!panel.hidden));
  if (!panel.hidden) priority.focus();
});
document.querySelector('#reset-filters').addEventListener('click', () => {
  priority.value = '';
  search.value = '';
  filtrer();
});
for (const tab of document.querySelectorAll('[data-filter]'))
  tab.addEventListener('click', () => {
    filtre = tab.dataset.filter;
    for (const t of document.querySelectorAll('[data-filter]')) t.setAttribute('aria-pressed', String(t === tab));
    filtrer();
  });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !panel.hidden) {
    panel.hidden = true;
    filterButton.setAttribute('aria-expanded', 'false');
    filterButton.focus();
  }
});
const dialog = document.querySelector('#row-detail');
for (const b of document.querySelectorAll('[data-detail]'))
  b.addEventListener('click', () => {
    document.querySelector('#detail-title').textContent = b.dataset.detail;
    const cellules = b.closest('tr').querySelectorAll('td');
    document.querySelector('#detail-information').textContent = [
      cellules[1].querySelector('.sub-cell').textContent,
      cellules[0].textContent + ' · ' + cellules[2].textContent,
      'EPSS : ' + cellules[3].textContent + ' · ' + cellules[4].textContent,
      'Responsable : ' + cellules[5].textContent,
    ].join('\n');
    dialog.showModal();
  });
document.querySelector('#close-detail').addEventListener('click', () => dialog.close());

for (const row of rows) {
  row.addEventListener('click', (event) => {
    if (!event.target.closest('button,a,input,select')) row.querySelector('[data-detail]').click();
  });
  row.addEventListener('keydown', (event) => {
    if (event.target === row && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      row.querySelector('[data-detail]').click();
    }
  });
}
