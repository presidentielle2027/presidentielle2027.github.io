import Sources from './Sources';
import { formaterDateCourte, pluriel } from '@/lib/format';
import { toutesLesSources, type Mesure, type Proposition } from '@/lib/schemas';

function Mesures({ mesures }: { mesures: Mesure[] }) {
  return (
    <ul className="space-y-3">
      {mesures.map((mesure) => (
        <li key={mesure.resume} className="border-l-2 border-encre-200 pl-3 dark:border-nuit-bord">
          <p className="leading-relaxed">{mesure.resume}</p>
          {mesure.citation !== null && (
            <p className="mt-0.5 italic text-encre-600 dark:text-encre-400">
              «&nbsp;{mesure.citation}&nbsp;»
            </p>
          )}
          <Sources sources={mesure.sources} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Le détail d'une position et toutes ses sources, repliés sous le résumé.
 *
 * Le résumé suffit à la plupart des lecteurs. Le bouton annonce combien de
 * sources il cache : la vérification reste à un geste, sans encombrer la page.
 */
export default function EnSavoirPlus({
  proposition,
  nom,
}: {
  proposition: Proposition;
  /** Ajouté au libellé lu par les lecteurs d'écran, quand la page en aligne plusieurs. */
  nom?: string;
}) {
  const nombre = toutesLesSources(proposition).length;
  const actuelles = proposition.mesures.filter((m) => !m.ancienne);
  const anciennes = proposition.mesures.filter((m) => m.ancienne);

  return (
    <details className="group">
      <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm text-encre-600 transition-colors hover:text-encre-900 dark:text-encre-400 dark:hover:text-encre-100">
        <span aria-hidden="true" className="transition-transform group-open:rotate-90">
          ›
        </span>
        <span className="underline decoration-encre-300 underline-offset-2 dark:decoration-encre-600">
          En savoir plus
        </span>
        {nom !== undefined && <span className="sr-only"> sur la position de {nom}</span>}
        <span className="text-xs">
          ({nombre} {pluriel(nombre, 'source', 'sources')})
        </span>
      </summary>

      <div className="space-y-4 pb-1 pt-1 text-sm text-encre-700 dark:text-encre-300">
        <div className="space-y-2 leading-relaxed">
          {proposition.detail.split('\n').map((paragraphe) => (
            <p key={paragraphe}>{paragraphe}</p>
          ))}
          <Sources sources={proposition.sources} />
        </div>
        {actuelles.length > 0 && (
          <div className="space-y-2">
            <p className="font-semibold text-encre-900 dark:text-encre-100">Ses autres mesures</p>
            <Mesures mesures={actuelles} />
          </div>
        )}
        {anciennes.length > 0 && (
          <div className="space-y-2">
            <p className="font-semibold text-encre-900 dark:text-encre-100">Ce qui a changé</p>
            <Mesures mesures={anciennes} />
          </div>
        )}
        <p className="text-xs text-encre-600 dark:text-encre-400">
          Relevé le {formaterDateCourte(proposition.derniere_verification)}
        </p>
      </div>
    </details>
  );
}
