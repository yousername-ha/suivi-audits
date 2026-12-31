/* Contrats des barres harmonisées : les filtres restent contrôlés par leur page, le bouton garde la soumission et
   une commande métier ne devient pas un filtre. Données fictives ; aucun appel réseau. */
import {
  Button,
  Checkbox,
  Group,
  MantineProvider,
  SegmentedControl,
  Select,
  Text,
  TextInput,
  type SelectProps,
} from '@mantine/core';
import { Children, createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BarreFiltres, compterFiltres, NOM_BARRE_NEUTRE } from '../src/components/BarreFiltres';
import { PlusDeFiltres, THEME_PANNEAU_FILTRES, type VueBoite } from '../src/components/BarreOutils';

type Element = ReactElement<Record<string, unknown> & { children?: ReactNode }>;
const enfants = (n: ReactNode): Element[] => Children.toArray(n).filter(isValidElement) as Element[];
/* Décision du RSSI du 09/12/2026 : les commandes annexes (filtre à segments, nombre de résultats, export) ne passent plus
   par la case d'ajout (`ajout`, réservée au bouton d'ajout, au bout de la barre) mais par leur propre case
   `div.barre-outils__annexes`, parmi les enfants de la boîte. */
const caseAnnexes = (boite: { props: { children?: ReactNode } }): Element | undefined =>
  enfants(boite.props.children).find((e) => e.props.className === 'barre-outils__annexes');

describe('contrats des outils de registre', () => {
  it('garde les dates comme critères et ne les transforme pas en recherche', () => {
    const boite = BarreFiltres({
      label: 'Rapport',
      children: (
        <>
          <TextInput label="Du" type="date" value="2026-11-01" />
          <TextInput label="Au" type="date" value="2026-11-21" />
        </>
      ),
    });
    expect(boite.props.champRecherche).toBeUndefined();
    expect(boite.props.filtres?.actifs).toBe(2);
  });
  it('ne donne jamais à la barre le nom de son champ de recherche (un seul élément par nom accessible)', () => {
    const memeNom = BarreFiltres({
      label: 'Rechercher dans le guide',
      children: <TextInput label="Rechercher dans le guide" value="" onChange={() => {}} />,
    });
    expect(memeNom.props.label).toBe(NOM_BARRE_NEUTRE);
    expect(NOM_BARRE_NEUTRE.toLowerCase()).not.toContain('recherch');
    const nomAria = BarreFiltres({
      label: 'Rechercher une dalle',
      children: <TextInput aria-label="rechercher une dalle" value="" onChange={() => {}} />,
    });
    expect(nomAria.props.label).toBe(NOM_BARRE_NEUTRE);
    const nomsDistincts = BarreFiltres({
      label: 'Journal d’audit',
      children: <TextInput label="Rechercher" value="" onChange={() => {}} />,
    });
    expect(nomsDistincts.props.label).toBe('Journal d’audit');
  });
  it('laisse visible le filtre à segments d’un registre et ne replie que les autres critères', () => {
    const changer = vi.fn();
    const segments = (
      <SegmentedControl
        aria-label="Filtre du registre"
        value="open"
        onChange={changer}
        data={[
          { value: 'open', label: 'Ouverts' },
          { value: 'all', label: 'Tous' },
        ]}
      />
    );
    const boite = BarreFiltres({
      label: 'Incidents',
      children: (
        <>
          {segments}
          <Select label="RETEX" value="tous" data={[{ value: 'tous', label: 'Tous les RETEX' }]} />
        </>
      ),
    });
    // Pas de choix de vue en pictogrammes : ce sélecteur filtre, il ne change pas de présentation.
    expect(boite.props.vues).toBeUndefined();
    // Décision du RSSI du 09/12/2026 : le filtre à segments est lu dans la case des annexes, plus dans `ajout`.
    expect(boite.props.ajout).toBeUndefined();
    const visibles = enfants(caseAnnexes(boite)?.props.children);
    expect(visibles[0]?.type).toBe(SegmentedControl);
    expect(visibles[0]?.props).toMatchObject({ value: 'open', onChange: changer });
    const replies = enfants(boite.props.filtres!.contenu.props.children);
    expect(replies.map((e) => e.type)).toEqual([Select]);
    expect(changer).not.toHaveBeenCalled();
  });
  it('garde les contraintes et le callback du champ existant, sans soumettre au rendu', () => {
    const modifier = vi.fn();
    const champ = (
      <TextInput
        label="Rechercher"
        name="terme"
        form="recherche-archive"
        value="recette"
        required
        maxLength={40}
        onChange={modifier}
      />
    );
    const boite = BarreFiltres({ label: 'Archives', children: champ });
    expect(boite.props.champRecherche?.type).toBe(TextInput);
    expect(boite.props.champRecherche?.props).toMatchObject({
      name: 'terme',
      form: 'recherche-archive',
      value: 'recette',
      required: true,
      maxLength: 40,
      onChange: modifier,
    });
    expect(modifier).not.toHaveBeenCalled();
  });

  it('préserve type, rattachement de formulaire, état et action du bouton devenu pictogramme', () => {
    const action = vi.fn();
    const boite = BarreFiltres({
      label: 'Journal',
      children: (
        <Button type="submit" form="journal" disabled onClick={action}>
          Filtrer
        </Button>
      ),
    });
    const commande = enfants(boite.props.children)[0]!;
    expect(commande.props).toMatchObject({
      type: 'submit',
      form: 'journal',
      disabled: true,
      title: 'Filtrer',
      onClick: action,
    });
    // Le nom du bouton est son texte, masqué à l'écran : pas d'aria-label, pour qu'un bouton « Rechercher » ne
    // réponde pas à la recherche du champ « Rechercher » par son libellé.
    expect(commande.props['aria-label']).toBeUndefined();
    const contenu = enfants((commande.props.children as Element).props.children);
    expect(contenu.at(-1)?.props.children).toBe('Filtrer');
    expect(action).not.toHaveBeenCalled();
  });

  it('laisse les filtres contrôlés et les commandes de réinitialisation dans le panneau', () => {
    const changer = vi.fn(),
      effacer = vi.fn();
    const filtre = (
      <Select
        label="Périmètre"
        value="recette"
        data={[{ value: 'recette', label: 'Périmètre fictif' }]}
        onChange={changer}
      />
    );
    const reset = <Button onClick={effacer}>Réinitialiser</Button>;
    const boite = BarreFiltres({
      label: 'Machines',
      children: (
        <>
          {filtre}
          {reset}
        </>
      ),
    });
    expect(boite.props.filtres?.actifs).toBe(1);
    const controles = enfants(boite.props.filtres?.contenu.props.children);
    expect(controles[0]?.props.onChange).toBe(changer);
    expect(controles[1]?.props.onClick).toBe(effacer);
    expect(changer).not.toHaveBeenCalled();
    expect(effacer).not.toHaveBeenCalled();
  });

  it('ne range pas une action métier ou un nombre de résultats parmi les filtres', () => {
    const agir = vi.fn();
    const boite = BarreFiltres({
      label: 'Registre',
      children: (
        <>
          <TextInput label="Recherche" />
          <Text role="status">6 résultats fictifs</Text>
          <Button onClick={agir}>Exporter</Button>
        </>
      ),
    });
    expect(boite.props.filtres).toBeUndefined();
    // Décision du RSSI du 09/12/2026 : le nombre de résultats et l'export sont lus dans la case des annexes, plus dans
    // `ajout` (réservée au bouton d'ajout).
    expect(boite.props.ajout).toBeUndefined();
    const annexes = enfants(caseAnnexes(boite)?.props.children);
    expect(annexes.map((e) => e.props.children)).toEqual(['6 résultats fictifs', 'Exporter']);
    expect(annexes[1]?.props.onClick).toBe(agir);
  });

  it('ne remplace par des icônes que les présentations, avec noms et état désactivé', () => {
    const changer = vi.fn();
    const boite = BarreFiltres({
      label: 'Machines',
      children: (
        <SegmentedControl
          aria-label="Présentation des machines"
          value="liste"
          onChange={changer}
          data={[
            { value: 'liste', label: 'Liste' },
            { value: 'parc', label: 'Parc', disabled: true },
          ]}
        />
      ),
    });
    expect(boite.props.vues?.map((v: VueBoite) => [v.value, v.label, v.disabled])).toEqual([
      ['liste', 'Liste', undefined],
      ['parc', 'Parc', true],
    ]);
    expect(boite.props.vue).toBe('liste');
    boite.props.onVue?.('parc');
    expect(changer).toHaveBeenCalledExactlyOnceWith('parc');
    const filtre = BarreFiltres({
      label: 'Incidents',
      children: <SegmentedControl aria-label="Filtre du registre" value="open" data={['open', 'all']} />,
    });
    // Un filtre à segments n'est ni une vue en pictogrammes ni un critère replié : il reste visible à côté de la barre.
    expect(filtre.props.vues).toBeUndefined();
    expect(filtre.props.filtres).toBeUndefined();
    // Décision du RSSI du 09/12/2026 : il est lu dans la case des annexes, plus dans `ajout`.
    expect(filtre.props.ajout).toBeUndefined();
    expect(enfants(caseAnnexes(filtre)?.props.children)[0]?.type).toBe(SegmentedControl);
  });

  it('compte les critères annoncés par un composant qui en regroupe plusieurs', () => {
    const Groupe = (_: { filtresActifs?: number }) => null;
    expect(compterFiltres([<Groupe key="a" filtresActifs={2} />, <Groupe key="b" filtresActifs={0} />])).toBe(2);
    expect(compterFiltres([<Groupe key="c" />])).toBe(0);
  });

  it('compte les critères renseignés, y compris dans un groupe, sans compter Tous ni les cases décochées', () => {
    const controles = [
      createElement(Select, { value: null }),
      createElement(Select, { value: 'all' }),
      createElement(Checkbox, { checked: false }),
      <div key="g">
        <Select value="recette" />
        <Checkbox checked />
      </div>,
    ];
    expect(compterFiltres(controles)).toBe(2);
  });
});

/* Défaut du 03/12/2026 (Délais et exceptions, « Statut de l’exception ») : une liste de choix rendue dans le panneau des
   filtres, positionnée en absolu dans une boîte qui défile, était rognée par le panneau et un clic sur une option tombait
   sur les pastilles voisines. Les listes du panneau sont désormais en position fixe : elles sortent de la boîte qui défile
   et se retournent selon la place à l'écran. */
describe('listes de choix du panneau des filtres', () => {
  // Balise ouvrante de la liste qui suit le champ `id` (Mantine ne donne pas d'identifiant à la liste elle-même).
  const liste = (html: string, id: string) => {
    const champ = html.indexOf(`id="${id}"`);
    expect(champ).toBeGreaterThan(-1);
    const classe = html.indexOf('mantine-Select-dropdown', champ);
    expect(classe).toBeGreaterThan(-1);
    return html.slice(html.lastIndexOf('<div', classe), html.indexOf('>', classe) + 1);
  };
  const choix = (nom: string, props: Partial<SelectProps> = {}) => (
    <Select
      id={nom}
      label={nom}
      defaultDropdownOpened
      data={['En cours', 'Échue', 'Sans échéance, à compléter']}
      comboboxProps={{ withinPortal: false }}
      {...props}
    />
  );
  const rendu = (e: ReactElement) => renderToStaticMarkup(<MantineProvider>{e}</MantineProvider>);

  it('place en position fixe toute liste rendue dans le panneau, même imbriquée, sans toucher au panneau', () => {
    const html = rendu(
      <PlusDeFiltres actifs={0}>
        <div className="barre-filtres-champs">
          {choix('statut')}
          <Group>{choix('periode')}</Group>
        </div>
      </PlusDeFiltres>,
    );
    for (const id of ['statut', 'periode']) {
      const dropdown = liste(html, id);
      expect(dropdown).toContain('data-fixed="true"');
    }
    // Le panneau lui-même reste ancré à son bouton (position absolue dans la boîte d'outils).
    const classePanneau = html.indexOf('filtres-avances');
    expect(classePanneau).toBeGreaterThan(-1);
    const panneau = html.slice(html.lastIndexOf('<div', classePanneau), html.indexOf('>', classePanneau) + 1);
    expect(panneau).toContain('aria-label="Plus de filtres"');
    expect(panneau).not.toContain('data-fixed');
    expect(THEME_PANNEAU_FILTRES.components?.Popover?.defaultProps).toEqual({ floatingStrategy: 'fixed' });
  });

  it('ne change pas les listes hors du panneau et laisse prioritaire le réglage propre à une liste', () => {
    const hors = rendu(choix('hors'));
    expect(liste(hors, 'hors')).not.toContain('data-fixed');
    const local = rendu(
      <PlusDeFiltres actifs={0}>
        {choix('local', { comboboxProps: { withinPortal: false, floatingStrategy: 'absolute' } })}
      </PlusDeFiltres>,
    );
    expect(liste(local, 'local')).not.toContain('data-fixed');
  });
});
