import { getCandidat, questions } from './data';
import { enLice, type Avis } from './schemas';

/** « {favorable:otan} » : les candidats en lice qui ont cet avis sur cette question. */
const MARQUE = /\{(favorable|oppose|nuance):([a-z0-9-]+)\}/g;

/**
 * Remplace les marques par les noms, lus dans le questionnaire. Les listes des
 * synthèses suivent donc les données, sans relecture.
 */
export function completerSynthese(texte: string): string {
  const complet = texte.replace(MARQUE, (_, avis: Avis, id: string) => {
    const question = questions.find((q) => q.id === id);
    if (!question) throw new Error(`Synthèse : question inconnue « ${id} »`);
    const noms = question.positions
      .filter((p) => p.avis === avis)
      .map((p) => getCandidat(p.candidat_id)!)
      .filter((c) => enLice(c.statut))
      .map((c) => c.nom.replace(/^de /, ''))
      .sort((a, b) => a.localeCompare(b, 'fr'));
    if (noms.length === 0) return 'aucun avis relevé';
    return noms.length === 1 ? noms[0] : `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}`;
  });
  // Espaces insécables : ni « : » en début de ligne, ni nombre coupé en deux.
  return complet
    .replace(/ ([:;?!%»])/g, '\u00a0$1')
    .replace(/« /g, '«\u00a0')
    .replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0');
}
