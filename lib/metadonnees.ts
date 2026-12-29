import type { Metadata } from 'next';
import { NOM_SITE, getPage, nomImage, titreComplet } from './pages';

/**
 * Métadonnées d'une page. Next ne fusionne pas `openGraph` entre la page et la
 * mise en page générale : le bloc est donc toujours écrit en entier.
 */
export function metadonnees(chemin: string): Metadata {
  const page = getPage(chemin);
  const titre = titreComplet(page.titre);
  const image = {
    url: `/partage/${nomImage(chemin)}`,
    width: 1200,
    height: 630,
    alt: [page.vignette.titre, ...page.vignette.lignes].join(' '),
  };
  return {
    title: { absolute: titre },
    description: page.description,
    alternates: { canonical: chemin },
    openGraph: {
      type: 'website',
      locale: 'fr_FR',
      siteName: NOM_SITE,
      title: titre,
      description: page.description,
      url: chemin,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: titre,
      description: page.description,
      images: [image],
    },
  };
}
