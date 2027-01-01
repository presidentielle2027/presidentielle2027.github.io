import Link from 'next/link';
import DonneesStructurees from '@/components/DonneesStructurees';
import EntetePage from '@/components/EntetePage';
import ListeVideos from '@/components/ListeVideos';
import PastilleParti from '@/components/PastilleParti';
import { candidats, getParti, videos, videosDuCandidat } from '@/lib/data';
import { nomComplet } from '@/lib/format';
import { metadonnees } from '@/lib/metadonnees';
import { enLice } from '@/lib/schemas';

export const metadata = metadonnees('/videos/');

export default function PageVideos() {
  const engages = candidats.filter((c) => enLice(c.statut));
  const avec = engages.filter((c) => videosDuCandidat(c.id).length > 0);
  const sans = engages.filter((c) => videosDuCandidat(c.id).length === 0);
  const releve = videos.map((v) => v.derniere_verification).sort().at(-1);

  return (
    <div className="space-y-10">
      <DonneesStructurees chemin="/videos/" />
      <EntetePage etiquette="Les vidéos" titre="Les interviews des candidats" date={releve}>
        <p>
          Retrouvez les candidats en interview, par ordre alphabétique. La vidéo s’ouvre ici, dans
          le lecteur de YouTube, qui n’est chargé qu’à ce moment-là.
        </p>
      </EntetePage>

      <nav aria-label="Aller à un candidat" className="flex flex-wrap gap-2">
        {avec.map((candidat) => (
          <a key={candidat.id} href={`#${candidat.id}`} className="pastille">
            {nomComplet(candidat)}
          </a>
        ))}
      </nav>

      {avec.map((candidat) => (
        <section key={candidat.id} id={candidat.id} className="scroll-mt-32 space-y-3">
          <h2 className="titre-section">
            <Link href={`/candidats/${candidat.id}/`} className="underline-offset-4 hover:underline">
              {nomComplet(candidat)}
            </Link>
          </h2>
          <PastilleParti parti={getParti(candidat.parti_id)} />
          <ListeVideos videos={videosDuCandidat(candidat.id)} />
        </section>
      ))}

      {sans.length > 0 && (
        <section aria-labelledby="sans" className="space-y-3">
          <h2 id="sans" className="titre-section">
            Pas encore de vidéo relevée
          </h2>
          <p className="max-w-2xl text-sm text-encre-600 dark:text-encre-400">
            C’est une lacune de nos relevés : ces candidats ont pu donner des interviews.
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {sans.map((candidat) => (
              <li key={candidat.id}>
                <Link href={`/candidats/${candidat.id}/`} className="lien inline-block py-1.5">
                  {nomComplet(candidat)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
