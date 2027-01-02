import { notFound } from 'next/navigation';
import BoutonPartager from '@/components/BoutonPartager';
import DonneesStructurees from '@/components/DonneesStructurees';
import EntetePage from '@/components/EntetePage';
import LienRetour from '@/components/LienRetour';
import LienSource from '@/components/LienSource';
import { getCandidat, getListeMesures, listesMesures } from '@/lib/data';
import { nomComplet, pluriel } from '@/lib/format';
import { metadonnees } from '@/lib/metadonnees';
import { LIBELLES_RUBRIQUE, RUBRIQUES } from '@/lib/schemas';

export const dynamicParams = false;

export function generateStaticParams() {
  return listesMesures.map((l) => ({ slug: l.candidat_id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return metadonnees(`/candidats/${(await params).slug}/mesures/`);
}

/**
 * Le programme entier, mesure par mesure. La fiche du candidat reste courte :
 * cette page sert à qui veut tout voir. Même présentation pour tout le monde,
 * rubriques par ordre alphabétique, mesures dans l'ordre du programme.
 */
export default async function PageMesures({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const candidat = getCandidat(slug);
  const liste = getListeMesures(slug);
  if (!candidat || !liste) notFound();

  const nom = nomComplet(candidat);
  const nombre = liste.mesures.length;
  const rubriques = RUBRIQUES.map((id) => ({
    id,
    mesures: liste.mesures.filter((m) => m.rubrique === id),
  })).filter((r) => r.mesures.length > 0);

  return (
    <div className="space-y-8">
      <DonneesStructurees chemin={`/candidats/${slug}/mesures/`} />
      <EntetePage
        etiquette={nom}
        titre={`${nombre} ${pluriel(nombre, 'mesure', 'mesures')}`}
        date={liste.derniere_verification}
        barre={
          <>
            <LienRetour href={`/candidats/${slug}/`} libelle={`Fiche de ${nom}`} />
            <BoutonPartager
              titre={`${nom} - les mesures de son programme`}
              chemin={`/candidats/${slug}/mesures/`}
            />
          </>
        }
      >
        <p>
          Les mesures de son programme, résumées par nous en une phrase. Chaque lien mène au texte
          du candidat.
        </p>
      </EntetePage>

      <div className="space-y-2 text-sm text-encre-600 dark:text-encre-400">
        {!liste.complet && (
          <p>
            Cette liste est incomplète
            {liste.total_annonce !== null &&
              ` : ${nombre} mesures sur les ${liste.total_annonce.toLocaleString('fr-FR')} annoncées`}
            .
          </p>
        )}
        {liste.note !== null && <p>{liste.note}</p>}
        <p>
          Le nombre de mesures dépend de la longueur du programme publié. Il ne dit rien de sa
          qualité.
        </p>
        <ul>
          {liste.documents.map((document) => (
            <li key={document.url}>
              <LienSource source={document} />
            </li>
          ))}
        </ul>
      </div>

      <nav aria-label="Aller à un sujet" className="flex flex-wrap gap-2">
        {rubriques.map((r) => (
          <a key={r.id} href={`#${r.id}`} className="pastille">
            {LIBELLES_RUBRIQUE[r.id]} ({r.mesures.length})
          </a>
        ))}
      </nav>

      {rubriques.map((r) => (
        <section key={r.id} id={r.id} aria-labelledby={`titre-${r.id}`} className="scroll-mt-32 space-y-3">
          <h2 id={`titre-${r.id}`} className="titre-section">
            {LIBELLES_RUBRIQUE[r.id]}
          </h2>
          <ul className="divide-y divide-encre-900/10 dark:divide-white/15">
            {r.mesures.map((m) => (
              <li key={m.id} className="py-3 leading-relaxed">
                {m.resume}{' '}
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-block whitespace-nowrap py-1 text-xs text-encre-600 underline decoration-encre-300 underline-offset-2 dark:text-encre-400 dark:decoration-encre-600"
                >
                  {m.repere ?? 'Source'}
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> (nouvelle fenêtre)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
