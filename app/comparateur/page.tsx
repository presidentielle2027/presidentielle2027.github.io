import Link from 'next/link';
import ComparateurInteractif from '@/components/ComparateurInteractif';
import EntetePage from '@/components/EntetePage';
import { MAX_CANDIDATS, MIN_CANDIDATS, allegerPosition } from '@/lib/comparateur';
import { derniereMiseAJour, propositions, statistiques, themes } from '@/lib/data';
import { enLice } from '@/lib/schemas';
import { pluriel } from '@/lib/format';
import { resumesCandidats } from '@/lib/vues';
import DonneesStructurees from '@/components/DonneesStructurees';
import { metadonnees } from '@/lib/metadonnees';

export const metadata = metadonnees('/comparateur/');

export default function PageComparateur() {
  const candidats = resumesCandidats();
  const engages = new Set(candidats.filter((c) => enLice(c.statut)).map((c) => c.id));
  const parTheme = themes.map((theme) => ({
    theme,
    nombre: new Set(
      propositions
        .filter((p) => p.theme_id === theme.id && engages.has(p.candidat_id))
        .map((p) => p.candidat_id),
    ).size,
  }));

  return (
    <div className="space-y-8">
      <DonneesStructurees chemin="/comparateur/" />
      <EntetePage
        etiquette="2 à 4 candidats"
        titre="Comparer les programmes de la présidentielle 2027"
        date={derniereMiseAJour}
      >
        <p>
          Choisissez de {MIN_CANDIDATS} à {MAX_CANDIDATS} candidats : leurs positions s’affichent
          côte à côte, thème par thème. Vous pouvez aussi garder un seul thème, puis partager le
          lien de la page.
        </p>
        <p className="text-sm">
          Les chiffres ne sont alignés que s’ils portent sur la même grandeur :{' '}
          {statistiques.themesComparables} thèmes sur {statistiques.themes} aujourd’hui.
        </p>
      </EntetePage>

      <ComparateurInteractif
        candidats={candidats}
        themes={themes.map(({ id, libelle }) => ({ id, libelle }))}
        propositions={propositions.map(allegerPosition)}
      />

      <section aria-labelledby="par-theme" className="space-y-4">
        <h2 id="par-theme" className="titre-section">
          Comparer tous les candidats sur un thème
        </h2>
        <p className="max-w-2xl leading-relaxed text-encre-700 dark:text-encre-300">
          Chaque page de thème résume les désaccords, puis donne la position de chaque candidat,
          par ordre alphabétique.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {parTheme.map(({ theme, nombre }) => (
            <li key={theme.id}>
              <Link
                href={`/themes/${theme.id}/`}
                className="carte carte-interactive flex h-full flex-col gap-1 p-4"
              >
                <span className="font-titre text-lg font-bold leading-snug">{theme.libelle}</span>
                <span className="text-sm text-encre-600 dark:text-encre-400">
                  {nombre}{' '}
                  {pluriel(nombre, 'candidat avec une position', 'candidats avec une position')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
