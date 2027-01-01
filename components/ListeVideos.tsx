'use client';

import { useEffect, useRef, useState } from 'react';
import { formaterDate } from '@/lib/format';
import type { Video } from '@/lib/schemas';
import { idYoutube } from '@/lib/youtube';

const LIBELLES_FORMAT = { integrale: 'Version intégrale', extrait: 'Extrait' } as const;

/** « BFMTV, 18 décembre 2026 », sans le jour quand il n'est pas confirmé. */
function origine(video: Video): string {
  const date = formaterDate(video.date);
  const quand =
    video.date_precision === 'jour' ? date : `mise en ligne en ${date.split(' ').slice(1).join(' ')}`;
  if (video.media !== null) return `${video.media}, ${quand}`;
  return quand.charAt(0).toUpperCase() + quand.slice(1);
}

/** Émission et média, pour le titre de la fenêtre. */
const intitule = (video: Video) => [video.emission, video.media].filter(Boolean).join(', ');

/**
 * Les vidéos s'ouvrent dans la page, après un accord explicite : YouTube n'est
 * pas contacté avant. L'accord n'est pas enregistré sur l'appareil : il vaut
 * jusqu'au rechargement de la page, et se retire depuis la fenêtre de lecture.
 */
export default function ListeVideos({ videos }: { videos: Video[] }) {
  const [ouverte, setOuverte] = useState<Video | null>(null);
  const [accord, setAccord] = useState(false);
  const dialogue = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (ouverte) dialogue.current?.showModal();
  }, [ouverte]);

  return (
    <>
      <ul className="grid gap-3 md:grid-cols-2">
        {videos.map((video) => (
          <li key={video.id}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setOuverte(video)}
              className="carte carte-interactive flex h-full w-full cursor-pointer items-start gap-4 p-4 text-left"
            >
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primaire text-white dark:bg-primaire-clair dark:text-nuit"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M7 4v16l13-8Z" />
                </svg>
              </span>
              <span className="min-w-0 space-y-1">
                <span className="sr-only">Lire la vidéo : </span>
                <span className="block font-semibold leading-snug">{video.emission}</span>
                <span className="block text-sm text-encre-600 dark:text-encre-400">
                  {origine(video)}
                </span>
                {(video.format !== null ||
                  video.chaine_du_candidat ||
                  video.candidat_ids.length > 1) && (
                  <span className="block text-xs text-encre-600 dark:text-encre-400">
                    {[
                      video.format !== null ? LIBELLES_FORMAT[video.format] : null,
                      video.candidat_ids.length > 1 ? 'Émission avec plusieurs candidats' : null,
                      video.chaine_du_candidat ? 'Publiée sur la chaîne du candidat' : null,
                    ]
                      .filter(Boolean)
                      .join(' - ')}
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {ouverte && (
        <dialog
          ref={dialogue}
          aria-label={intitule(ouverte)}
          onClose={() => setOuverte(null)}
          onClick={(e) => e.target === e.currentTarget && dialogue.current?.close()}
          className="m-auto w-[min(60rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-2xl bg-white p-0 text-encre-900 backdrop:bg-black/75 dark:bg-nuit-clair dark:text-encre-100"
        >
          <div className="flex items-center justify-between gap-3 py-2 pl-4 pr-2">
            <p className="min-w-0 text-sm font-semibold">
              {intitule(ouverte)}
            </p>
            <button
              type="button"
              onClick={() => dialogue.current?.close()}
              className="min-h-11 shrink-0 cursor-pointer rounded-full px-4 text-sm font-semibold"
            >
              Fermer
            </button>
          </div>
          {accord ? (
            <>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${idYoutube(ouverte.url)}?autoplay=1&playsinline=1&rel=0`}
                title={intitule(ouverte)}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="block aspect-video w-full border-0 bg-black"
              />
              <div className="flex flex-wrap items-center gap-x-6 px-4 py-1 text-sm">
                <a
                  href={ouverte.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="lien inline-block py-2.5"
                >
                  Voir sur YouTube<span className="sr-only"> (nouvelle fenêtre)</span>
                </a>
                <button
                  type="button"
                  onClick={() => setAccord(false)}
                  className="lien cursor-pointer py-2.5"
                >
                  Retirer mon accord
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4 px-4 pb-5 pt-2">
              <p className="font-titre text-xl font-bold">Autoriser la lecture par YouTube ?</p>
              <p className="text-sm leading-relaxed">
                Cette vidéo est hébergée par YouTube (Google). En la lançant, vous acceptez que
                YouTube dépose des traceurs sur votre appareil, qui peuvent servir à mesurer
                l’audience et à personnaliser les contenus et la publicité.{' '}
                <a
                  href="https://policies.google.com/privacy?hl=fr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lien"
                >
                  Règles de confidentialité de Google
                  <span className="sr-only"> (nouvelle fenêtre)</span>
                </a>
              </p>
              <p className="text-sm leading-relaxed">
                Si vous refusez, la vidéo ne se lance pas et le reste du site fonctionne
                normalement. Votre accord vaut jusqu’à ce que vous quittiez la page, et vous pouvez
                le retirer sous la vidéo.
              </p>
              <div className="flex flex-wrap gap-3">
                {[
                  { libelle: 'Accepter et lire', action: () => setAccord(true) },
                  { libelle: 'Refuser', action: () => dialogue.current?.close() },
                ].map(({ libelle, action }) => (
                  <button
                    key={libelle}
                    type="button"
                    onClick={action}
                    className="min-h-11 flex-1 cursor-pointer whitespace-nowrap rounded-full border border-encre-900/30 px-5 text-sm font-semibold dark:border-white/40"
                  >
                    {libelle}
                  </button>
                ))}
              </div>
            </div>
          )}
        </dialog>
      )}
    </>
  );
}
