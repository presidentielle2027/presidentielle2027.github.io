import { candidats, getCandidat, getParti, propositionsDuCandidat } from './data';
import { nomComplet } from './format';
import { NOM_SITE, SITE, filAriane, getPage, type FichePage } from './pages';

/**
 * Données structurées (schema.org), lues par les moteurs de recherche.
 *
 * Elles ne contiennent rien qui ne soit déjà affiché sur la page. Le parti
 * n'est pas déclaré comme une appartenance : certaines candidatures sont
 * portées par un parti dont la personne n'est pas membre.
 */

type Noeud = Record<string, unknown>;

const url = (chemin: string) => new URL(chemin, SITE).href;

function ariane(chemin: string): Noeud {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: filAriane(chemin).map((page, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: page.court,
      item: url(page.chemin),
    })),
  };
}

function site(): Noeud {
  return {
    '@type': 'WebSite',
    '@id': `${url('/')}#site`,
    name: NOM_SITE,
    alternateName: ['Élection 2027', 'presidentielle2027.github.io'],
    url: url('/'),
    inLanguage: 'fr',
    description: getPage('/').description,
  };
}

function personne(id: string): Noeud | null {
  const c = getCandidat(id);
  if (!c) return null;
  const { naissance, situation } = c.biographie;
  return {
    '@type': 'Person',
    '@id': `${url(`/candidats/${c.id}/`)}#personne`,
    name: nomComplet(c),
    givenName: c.prenom,
    familyName: c.nom,
    ...(naissance?.date && { birthDate: naissance.date }),
    ...(naissance?.lieu && { birthPlace: { '@type': 'Place', name: naissance.lieu } }),
    ...(situation && { jobTitle: situation.libelle }),
    ...(c.photo && {
      image: {
        '@type': 'ImageObject',
        contentUrl: url(`/photos/${c.photo.fichier}`),
        creditText: c.photo.auteur,
        acquireLicensePage: c.photo.source_url,
        ...(c.photo.licence_url && { license: c.photo.licence_url }),
      },
    }),
  };
}

function organisation(id: string): Noeud | null {
  const p = getParti(id);
  if (!p) return null;
  return {
    '@type': 'Organization',
    additionalType: 'https://schema.org/PoliticalParty',
    name: p.nom,
    alternateName: p.sigle,
    ...(p.fondation && { foundingDate: String(p.fondation.annee) }),
    ...(p.site_officiel && { url: p.site_officiel }),
  };
}

function page(fiche: FichePage): Noeud {
  const [, rubrique, id] = fiche.chemin.split('/');
  const base = {
    '@id': url(fiche.chemin),
    url: url(fiche.chemin),
    name: fiche.titre,
    description: fiche.description,
    inLanguage: 'fr',
    isPartOf: { '@id': `${url('/')}#site` },
  };
  if (rubrique === 'candidats' && id) {
    return {
      '@type': 'ProfilePage',
      ...base,
      dateModified: [getCandidat(id)!, ...propositionsDuCandidat(id)]
        .map((e) => e.derniere_verification)
        .sort()
        .at(-1),
      mainEntity: personne(id),
    };
  }
  if (rubrique === 'partis' && id) {
    return {
      '@type': 'WebPage',
      ...base,
      dateModified: getParti(id)?.derniere_verification,
      mainEntity: organisation(id),
    };
  }
  if (rubrique === 'candidats') {
    return {
      '@type': 'CollectionPage',
      ...base,
      mainEntity: {
        '@type': 'ItemList',
        itemListOrder: 'https://schema.org/ItemListOrderAscending',
        numberOfItems: candidats.length,
        itemListElement: candidats.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: nomComplet(c),
          url: url(`/candidats/${c.id}/`),
        })),
      },
    };
  }
  return { '@type': 'WebPage', ...base };
}

export function donneesStructurees(chemin: string): Noeud {
  const fiche = getPage(chemin);
  return {
    '@context': 'https://schema.org',
    '@graph': chemin === '/' ? [site()] : [page(fiche), ariane(chemin)],
  };
}
