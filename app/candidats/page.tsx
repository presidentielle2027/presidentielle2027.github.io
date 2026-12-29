import AppelQuestionnaire from '@/components/AppelQuestionnaire';
import EntetePage from '@/components/EntetePage';
import FiltresCandidats from '@/components/FiltresCandidats';
import { derniereMiseAJour, partis, statistiques } from '@/lib/data';
import { resumesCandidats } from '@/lib/vues';
import DonneesStructurees from '@/components/DonneesStructurees';
import { metadonnees } from '@/lib/metadonnees';

export const metadata = metadonnees('/candidats/');

export default function PageCandidats() {
  const candidats = resumesCandidats();
  const resumesPartis = partis.map((p) => ({
    id: p.id,
    nom: p.nom,
    sigle: p.sigle,
    couleur: p.couleur,
    famille: p.famille,
  }));

  return (
    <div className="space-y-8">
      <DonneesStructurees chemin="/candidats/" />
      <EntetePage etiquette={`${statistiques.enLice} candidatures déclarées`} titre="Les candidats" date={derniereMiseAJour}>
        <p>
          Ordre alphabétique. La liste officielle sera connue après le dépôt des parrainages.
        </p>
      </EntetePage>

      <FiltresCandidats candidats={candidats} partis={resumesPartis} />

      <AppelQuestionnaire />
    </div>
  );
}
