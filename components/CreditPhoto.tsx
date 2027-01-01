import type { Photo } from '@/lib/schemas';

/** Nom du site d'où vient l'image : toutes ne viennent pas de Wikimedia Commons. */
export function origineDeLaPhoto(url: string): string {
  const hote = new URL(url).hostname.replace(/^www\./, '');
  if (hote === 'commons.wikimedia.org') return 'Wikimedia Commons';
  return hote === 'youtube.com' ? 'YouTube' : hote;
}

/** Attribution exigée par les licences Creative Commons, affichée sous le portrait. */
export default function CreditPhoto({ photo }: { photo: Photo }) {
  return (
    <p className="text-xs leading-snug text-encre-600 dark:text-encre-400">
      Photo&nbsp;: {photo.auteur} ·{' '}
      {photo.licence_url !== null ? (
        <a
          href={photo.licence_url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="lien"
        >
          {photo.licence}
        </a>
      ) : (
        photo.licence
      )}{' '}
      ·{' '}
      <a
        href={photo.source_url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="lien"
      >
        {origineDeLaPhoto(photo.source_url)}
        <span aria-hidden="true"> ↗</span>
        <span className="sr-only"> (nouvelle fenêtre)</span>
      </a>
    </p>
  );
}
