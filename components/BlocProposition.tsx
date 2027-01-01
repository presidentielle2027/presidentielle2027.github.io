import BadgeNature from './BadgeNature';
import EnSavoirPlus from './EnSavoirPlus';
import { formaterIndicateur } from '@/lib/comparateur';
import type { Proposition } from '@/lib/schemas';

export default function BlocProposition({ proposition }: { proposition: Proposition }) {
  return (
    <article className="carte space-y-3.5 p-5">
      <BadgeNature proposition={proposition} />

      <p className="text-lg font-medium leading-relaxed">{proposition.resume}</p>

      {proposition.indicateurs.length > 0 && (
        <dl className="flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-papier-ombre/60 px-3.5 py-2.5 text-sm dark:bg-nuit/50">
          {proposition.indicateurs.map((indicateur) => (
            <div key={indicateur.libelle} className="min-w-0">
              <dt className="text-xs text-encre-600 dark:text-encre-400">{indicateur.libelle}</dt>
              <dd className="font-medium tabular-nums">{formaterIndicateur(indicateur)}</dd>
            </div>
          ))}
        </dl>
      )}

      {proposition.citation !== null && (
        <blockquote className="border-l-3 border-primaire/40 pl-3.5 italic leading-relaxed text-encre-700 dark:border-primaire-clair/50 dark:text-encre-300">
          «&nbsp;{proposition.citation}&nbsp;»
        </blockquote>
      )}

      <EnSavoirPlus proposition={proposition} />
    </article>
  );
}
