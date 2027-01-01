import { formaterDate } from '@/lib/format';
import type { Theme } from '@/lib/schemas';
import { completerSynthese } from '@/lib/synthese-theme';

/** Mise en contexte d'un thème, avant le détail des positions. */
export default function SyntheseTheme({ synthese }: { synthese: NonNullable<Theme['synthese']> }) {
  return (
    <section aria-labelledby="synthese" className="space-y-6">
      <h2 id="synthese" className="titre-section">
        L’essentiel
      </h2>
      {synthese.blocs.map((bloc) => (
        <div key={bloc.titre} className="max-w-2xl space-y-2">
          <h3 className="font-titre text-xl font-bold">{bloc.titre}</h3>
          {bloc.texte.map((paragraphe) => (
            <p key={paragraphe} className="leading-relaxed text-encre-700 dark:text-encre-300">
              {completerSynthese(paragraphe)}
            </p>
          ))}
        </div>
      ))}
      <div className="max-w-2xl space-y-1 text-sm text-encre-600 dark:text-encre-400">
        <p>
          Synthèse vérifiée le {formaterDate(synthese.derniere_verification)}. Un candidat
          absent d’une liste n’a pas de position relevée sur la question. Les sources de chacun sont
          dans le tableau.
        </p>
        <ul>
          {synthese.liens.map((lien) => (
            <li key={lien.url}>
              <a
                href={lien.url}
                target="_blank"
                rel="noopener noreferrer"
                className="lien inline-block py-1"
              >
                {lien.libelle}
                <span aria-hidden="true"> ↗</span>
                <span className="sr-only"> (nouvelle fenêtre)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
