'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconeBalance, IconeColonnes, IconeListe, IconePersonnes, IconeQuestion } from './Icones';
import { estCourant, type LienNav } from './NavigationPrincipale';

const ICONES: Record<string, typeof IconeListe> = {
  '/test/': IconeQuestion,
  '/pour-ou-contre/': IconeBalance,
  '/candidats/': IconePersonnes,
  '/themes/': IconeListe,
  '/comparateur/': IconeColonnes,
};

/**
 * Navigation sur téléphone : les cinq rubriques visibles d'un coup, sous le
 * pouce. En rangée défilante dans l'en-tête, « Thèmes » et « Comparer »
 * restaient hors de l'écran, même une fois la rubrique ouverte.
 */
export default function BarreMobile({ liens }: { liens: LienNav[] }) {
  const chemin = usePathname();

  return (
    <nav
      aria-label="Navigation principale"
      className="zone-sure-bas fixed inset-x-0 bottom-0 z-40 border-t border-encre-900/10 bg-white sm:hidden dark:border-nuit-bord dark:bg-nuit-clair"
    >
      <ul className="flex justify-between px-1">
        {liens.map((lien) => {
          const courant = estCourant(chemin, lien.href);
          const Icone = ICONES[lien.href] ?? IconeListe;
          return (
            <li key={lien.href} className="flex-auto">
              <Link
                href={lien.href}
                aria-current={courant ? 'page' : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 whitespace-nowrap text-xs ${
                  courant
                    ? 'font-semibold text-primaire dark:text-primaire-clair'
                    : 'text-encre-600 dark:text-encre-300'
                }`}
              >
                <span
                  className={`grid h-6 w-11 place-items-center rounded-full ${
                    courant ? 'bg-primaire/12 dark:bg-primaire-clair/20' : ''
                  }`}
                >
                  <Icone taille={20} />
                </span>
                {lien.court ?? lien.libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
