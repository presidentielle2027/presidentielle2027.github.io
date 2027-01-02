import {
  candidats,
  candidatsDuParti,
  documentsDuCandidat,
  getCandidat,
  getParti,
  listesMesures,
  getTheme,
  partis,
  propositionsDuCandidat,
  propositionsDuTheme,
  statistiques,
  themes,
  themesRenseignes,
} from './data';
import { famillesPeuplees, synthetiserFamille } from './familles';
import { formaterDate, initiales, nomComplet, pluriel } from './format';
import { FAMILLES, LIBELLES_STATUT, enLice, type Avis, type Candidat } from './schemas';
import { questionsActives } from './test';

/**
 * Ce que chaque page dit d'elle-même hors du site : titre et description pour
 * les moteurs, image pour les messageries, fil d'Ariane.
 *
 * Tout est calculé à partir des données et selon la même règle pour tout le
 * monde. Le mot « programme » n'apparaît que si un document de programme est
 * publié, et une candidature terminée est annoncée comme telle.
 */

export const NOM_SITE = 'Présidentielle 2027';
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

/** Contenu de l'image de partage d'une page. */
export interface Vignette {
  etiquette: string;
  titre: string;
  lignes: string[];
  /** Portrait ou monogramme, sur les fiches de candidat. */
  portrait?: { fichier: string | null; initiales: string; credit: string | null };
  /** Répartition des avis, sur les pages « pour ou contre ». */
  avis?: Record<Avis, number>;
}

export interface FichePage {
  /** Chemin de la page, avec ses deux barres : « /candidats/ ». */
  chemin: string;
  titre: string;
  description: string;
  /** Nom court, dans le fil d'Ariane. */
  court: string;
  parent: string | null;
  vignette: Vignette;
}

/** Longueur au-delà de laquelle un moteur coupe le titre. */
const TITRE_MAX = 70;

/** Le nom du site n'est ajouté que s'il tient. */
export function titreComplet(titre: string): string {
  if (titre.includes(NOM_SITE)) return titre;
  const complet = `${titre} - ${NOM_SITE}`;
  return complet.length <= TITRE_MAX ? complet : titre;
}

/** Nom du fichier image d'une page : « /themes/sante/ » → « themes-sante.png ». */
export function nomImage(chemin: string): string {
  return `${chemin.replace(/^\/|\/$/g, '').replaceAll('/', '-') || 'accueil'}.png`;
}

function enumerer(mots: string[], max: number): string {
  if (mots.length > max) return `${mots.slice(0, max).join(', ')}…`;
  return mots.length < 2 ? mots.join('') : `${mots.slice(0, -1).join(', ')} et ${mots.at(-1)}`;
}

const compter = (n: number, un: string, plusieurs: string) => `${n} ${pluriel(n, un, plusieurs)}`;

function sujetCandidat(c: Candidat, positions: number): string {
  if (positions === 0) return enLice(c.statut) ? 'candidature et parcours' : 'parcours';
  if (enLice(c.statut) && documentsDuCandidat(c.id).length > 0) return 'programme et positions';
  return 'positions et parcours';
}

function ficheCandidat(c: Candidat): FichePage {
  const nom = nomComplet(c);
  const parti = getParti(c.parti_id);
  const positions = propositionsDuCandidat(c.id).length;
  const couverts = themesRenseignes(c.id);
  const statut =
    LIBELLES_STATUT[c.statut] +
    (enLice(c.statut) && c.statut_date !== null ? ` le ${formaterDate(c.statut_date)}` : '');
  const etiquette = parti ? parti.nom : 'Sans étiquette';
  return {
    chemin: `/candidats/${c.id}/`,
    titre: `${nom} : ${sujetCandidat(c, positions)}`,
    description:
      `${nom} (${parti ? parti.sigle : 'sans étiquette'}) et la présidentielle 2027. ${statut}. ` +
      (positions > 0
        ? `${compter(positions, 'position sourcée', 'positions sourcées')} : ${enumerer(couverts.map((t) => t.libelle.toLowerCase()), 3)}`.replace(/…?$/, (fin) => fin || '.')
        : 'Parcours, parti et soutiens, avec les sources.'),
    court: nom,
    parent: '/candidats/',
    vignette: {
      etiquette: LIBELLES_STATUT[c.statut],
      titre: nom,
      lignes: [
        etiquette,
        positions > 0
          ? `${compter(positions, 'position', 'positions')} sur ${compter(couverts.length, 'thème', 'thèmes')}`
          : 'Parcours, parti et soutiens',
      ],
      portrait: {
        fichier: c.photo?.fichier ?? null,
        initiales: initiales(c),
        credit: c.photo ? `Photo : ${c.photo.auteur}, ${c.photo.licence}, recadrée` : null,
      },
    },
  };
}

function construire(): FichePage[] {
  const actives = questionsActives();
  const simple = (
    chemin: string,
    court: string,
    titre: string,
    description: string,
    vignette: Vignette,
  ): FichePage => ({ chemin, court, titre, description, parent: chemin === '/' ? null : '/', vignette });

  const { enLice: engages, propositionsEnLice: total } = statistiques;

  return [
    simple(
      '/',
      'Accueil',
      `${NOM_SITE} : candidats, programmes et comparateur`,
      `Qui propose quoi à l’élection présidentielle de 2027 ? ${engages} candidatures et ${total} positions comparées thème par thème, chacune avec sa source.`,
      {
        etiquette: 'Premier tour le 11 avril 2027',
        titre: 'Qui propose quoi en 2027 ?',
        lignes: ['Les positions des candidats, thème par thème,', 'avec la source de chacune.'],
      },
    ),
    simple(
      '/candidats/',
      'Candidats',
      'Liste des candidats, déclarés et pressentis',
      `Les ${engages} candidatures déclarées ou investies à l’élection présidentielle de 2027, les pressentis et ceux qui ne concourent plus. Parti, statut et positions de chacun.`,
      {
        etiquette: 'Les candidats',
        titre: `${engages} candidatures déclarées ou investies`,
        lignes: ['Parti, parcours et positions de chacun,', 'par ordre alphabétique.'],
      },
    ),
    simple(
      '/partis/',
      'Partis',
      'Les partis politiques et leurs candidats',
      `${partis.length} partis engagés dans l’élection présidentielle de 2027 : dirigeants, candidats et mode de désignation, avec les sources.`,
      {
        etiquette: 'Les partis',
        titre: `${partis.length} partis et leurs candidats`,
        lignes: ['Dirigeants, désignation et candidatures.'],
      },
    ),
    simple(
      '/themes/',
      'Thèmes',
      'Les programmes comparés par thème',
      `Retraites, immigration, pouvoir d’achat, écologie… Les positions des candidats à la présidentielle de 2027 sur ${themes.length} thèmes, avec leurs sources.`,
      {
        etiquette: 'Les thèmes',
        titre: `${themes.length} thèmes pour comparer les candidats`,
        lignes: ['Retraites, immigration, pouvoir d’achat, écologie…'],
      },
    ),
    simple(
      '/programmes/',
      'Programmes',
      'Les programmes officiels des candidats',
      `Les programmes publiés par les candidats à la présidentielle de 2027 et leurs partis, en lien direct : ${compter(statistiques.documentsEnPdf, 'document PDF', 'documents PDF')} et ${compter(statistiques.documentsEnPage, 'programme en ligne', 'programmes en ligne')}.`,
      {
        etiquette: 'Les programmes',
        titre: 'Les programmes officiels, en lien direct',
        lignes: ['Tels que publiés par les candidats et leurs partis.'],
      },
    ),
    simple(
      '/videos/',
      'Vidéos',
      'Interviews vidéo des candidats',
      'Les interviews filmées des candidats à la présidentielle de 2027, classées par candidat, avec le média, l’émission et la date.',
      {
        etiquette: 'Les vidéos',
        titre: 'Les interviews des candidats',
        lignes: ['Classées par candidat, avec le média et la date.'],
      },
    ),
    simple(
      '/comparateur/',
      'Comparateur',
      'Comparer les programmes des candidats',
      'Comparez les programmes de 2 à 4 candidats à l’élection présidentielle de 2027, côte à côte et thème par thème, avec la source de chaque position.',
      {
        etiquette: 'Le comparateur',
        titre: 'Comparez les candidats côte à côte',
        lignes: ['De 2 à 4 candidats, thème par thème.'],
      },
    ),
    simple(
      '/test/',
      'Questionnaire',
      'Test : de quel candidat êtes-vous proche ?',
      'Donnez votre avis sur des mesures concrètes et découvrez de quels candidats à la présidentielle de 2027 vous êtes proche. Vos réponses restent dans votre navigateur.',
      {
        etiquette: 'Le questionnaire',
        titre: 'De quel candidat êtes-vous proche ?',
        lignes: ['Des mesures concrètes, votre avis.', 'Vos réponses restent sur votre appareil.'],
      },
    ),
    simple(
      '/pour-ou-contre/',
      'Pour ou contre',
      'Pour ou contre : l’avis de chaque candidat',
      `${actives.length} mesures concrètes et ce que chaque candidat à la présidentielle de 2027 en a dit : pour, contre ou entre les deux, avec la source.`,
      {
        etiquette: 'Pour ou contre',
        titre: `${actives.length} mesures, l’avis de chaque candidat`,
        lignes: ['Pour, contre ou entre les deux, avec la source.'],
      },
    ),
    simple(
      '/familles/',
      'Familles politiques',
      'Familles politiques, de gauche à droite',
      'Les partis et les candidats de chaque famille politique pour l’élection présidentielle de 2027, et ce qu’ils ont déclaré, thème par thème.',
      {
        etiquette: 'Les familles politiques',
        titre: 'Partis et candidats par famille politique',
        lignes: ['Et ce que chacun a déclaré, thème par thème.'],
      },
    ),
    simple(
      '/methodologie/',
      'Méthodologie',
      'Méthodologie et sources',
      'Sources, règles de rédaction, critères d’inclusion et limites connues des données publiées sur ce site.',
      {
        etiquette: 'Méthodologie',
        titre: 'Comment ce site est fait',
        lignes: ['Sources, règles de rédaction et limites connues.'],
      },
    ),
    simple(
      '/a-propos/',
      'À propos',
      'À propos du site',
      'Qui publie ce site, comment signaler une erreur, et ce que le site ne fait pas.',
      {
        etiquette: 'À propos',
        titre: 'Qui publie ce site',
        lignes: ['Et comment signaler une erreur.'],
      },
    ),
    simple(
      '/journal/',
      'Journal',
      'Journal des mises à jour',
      'Ce qui a changé dans les données du site, à quelle date, et le lien vers la modification.',
      {
        etiquette: 'Le journal',
        titre: 'Ce qui a changé, et quand',
        lignes: ['Chaque modification des données est publique.'],
      },
    ),

    ...candidats.map(ficheCandidat),

    ...listesMesures.map((l): FichePage => {
      const nom = nomComplet(getCandidat(l.candidat_id)!);
      const nombre = compter(l.mesures.length, 'mesure', 'mesures');
      return {
        chemin: `/candidats/${l.candidat_id}/mesures/`,
        titre: `${nom} : les ${nombre} de son programme`,
        description: `Les ${nombre} relevées dans le programme de ${nom} pour la présidentielle de 2027, résumées simplement et classées par sujet, avec le lien vers chaque source.`,
        court: 'Toutes les mesures',
        parent: `/candidats/${l.candidat_id}/`,
        vignette: {
          etiquette: 'Programme',
          titre: `${nom} : ${nombre}`,
          lignes: ['Résumées simplement, classées par sujet.'],
        },
      };
    }),

    ...partis.map((p): FichePage => {
      const membres = candidatsDuParti(p.id);
      const engages = membres.filter((c) => enLice(c.statut)).length;
      const noms =
        `${pluriel(membres.length, 'Personnalité suivie', 'Personnalités suivies')} : ` +
        enumerer(membres.map(nomComplet), 3);
      const intitule = p.sigle === p.nom ? p.nom : `${p.nom} (${p.sigle})`;
      return {
        chemin: `/partis/${p.id}/`,
        titre: `${intitule} : ${engages > 0 ? `${pluriel(engages, 'candidat', 'candidats')} et positions` : 'fiche du parti'}`,
        description:
          `${intitule} et l’élection présidentielle de 2027 : dirigeant, histoire et mode de désignation.` +
          (membres.length > 0 ? ` ${noms}` : '') +
          (membres.length > 0 && !noms.endsWith('…') ? '.' : ''),
        court: p.nom,
        parent: '/partis/',
        vignette: {
          etiquette: 'Parti politique',
          titre: p.nom,
          lignes: [membres.length > 0 ? noms : 'Dirigeant, histoire et désignation'],
        },
      };
    }),

    ...themes.map((t): FichePage => {
      const relevees = propositionsDuTheme(t.id);
      const auteurs = new Set(relevees.map((p) => p.candidat_id)).size;
      return {
        chemin: `/themes/${t.id}/`,
        titre: `${t.libelle} : ce que proposent les candidats`,
        description: `${compter(relevees.length, 'position relevée', 'positions relevées')} pour la présidentielle de 2027. ${t.description}`,
        court: t.libelle,
        parent: '/themes/',
        vignette: {
          etiquette: 'Présidentielle 2027',
          titre: `${t.libelle} : que proposent les candidats ?`,
          lignes: [`Les positions de ${compter(auteurs, 'personnalité', 'personnalités')}, avec leurs sources.`],
        },
      };
    }),

    ...actives.map(({ question, positions }): FichePage => {
      const n = (avis: Avis) => positions.filter((p) => p.avis === avis).length;
      const avis = { favorable: n('favorable'), oppose: n('oppose'), nuance: n('nuance') };
      return {
        chemin: `/pour-ou-contre/${question.id}/`,
        titre: question.intitule,
        description:
          `${question.intitule} ${avis.favorable} pour, ${avis.oppose} contre` +
          (avis.nuance > 0 ? `, ${avis.nuance} entre les deux` : '') +
          ' parmi les candidats à la présidentielle de 2027, avec les sources.',
        court: question.intitule,
        parent: '/pour-ou-contre/',
        vignette: {
          etiquette: getTheme(question.theme_id)?.libelle ?? 'Pour ou contre',
          titre: question.intitule,
          lignes: [],
          avis,
        },
      };
    }),

    ...FAMILLES.map(synthetiserFamille).map(
      (f): FichePage => ({
        chemin: `/familles/${f.famille}/`,
        titre: `${f.libelle} : partis et candidats`,
        description: `Les partis et les candidats classés dans la famille « ${f.libelle} » pour l’élection présidentielle de 2027, et ce qu’ils ont déclaré, thème par thème.`,
        court: f.libelle,
        parent: '/familles/',
        vignette: {
          etiquette: 'Famille politique',
          titre: f.libelle,
          lignes: [
            `${compter(f.partis.length, 'parti', 'partis')}, ${compter(f.candidats.length, 'personnalité suivie', 'personnalités suivies')}`,
          ],
        },
      }),
    ),
  ];
}

export const pages: FichePage[] = construire();

const parChemin = new Map(pages.map((p) => [p.chemin, p]));

export function getPage(chemin: string): FichePage {
  const page = parChemin.get(chemin);
  if (!page) throw new Error(`Page sans titre ni image : ${chemin} (voir lib/pages.ts)`);
  return page;
}

/** De l'accueil à la page, elle comprise. */
export function filAriane(chemin: string): FichePage[] {
  const page = getPage(chemin);
  return page.parent === null ? [page] : [...filAriane(page.parent), page];
}

/** Familles vides : leur page existe, mais elle n'est pas proposée aux moteurs. */
export const cheminsFamilles = famillesPeuplees().map((f) => `/familles/${f.famille}/`);

