import { donneesStructurees } from '@/lib/structure';

/** Le chevron est échappé : aucune donnée ne peut refermer la balise. */
export default function DonneesStructurees({ chemin }: { chemin: string }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(donneesStructurees(chemin)).replaceAll('<', '\\u003c'),
      }}
    />
  );
}
