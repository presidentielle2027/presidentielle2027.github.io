/**
 * Comparaison avec les autres sites, sans réseau ni fichier.
 *
 * Un autre site n'est jamais une source : il dit seulement où regarder. Chaque
 * piste porte donc l'adresse d'origine qu'il cite, et finit dans la file
 * d'attente, où quelqu'un l'ouvre et la lit.
 */
import { aplatir, type Genre } from './veille.ts';

/** Position relevée ailleurs. `sens` : 1 pour, -1 contre, 0 nuancé. */
export type Releve = {
  site: string;
  candidat: string;
  sujet: string;
  sens: -1 | 0 | 1;
  url: string;
  date: string;
};

/**
 * Sujet d'un autre site → notre question. `sens` vaut -1 si la question y est
 * posée à l'envers, 0 si elle est trop différente pour comparer les réponses.
 */
export type Correspondances = Record<string, { question: string; sens: -1 | 0 | 1 }>;

export type Reponse = { avis: 'favorable' | 'nuance' | 'oppose'; url: string };

export type Piste = {
  /** Identité stable, et état : une piste ne revient que si son état change. */
  cle: string;
  signature: string;
  genre: Genre;
  sujet: string;
  detail: string;
};

export type Memoire = Record<string, string>;

const AVIS = { favorable: 1, nuance: 0, oppose: -1 } as const;

/** Une source de 2025 ou d'avant ne dit rien de la campagne de 2027. */
const recente = (date: string) => /\b202[67]\b/.test(date);

const sansBarre = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');

/** Ce qu'un relevé apprend, ou `null` si le site le sait déjà. */
export function pisteDuReleve(
  releve: Releve,
  correspondances: Correspondances,
  reponses: Record<string, Reponse | undefined>,
  sourcesConnues: Set<string>,
): Piste | null {
  if (!recente(releve.date) || !releve.url) return null;
  const commun = {
    cle: `${releve.site}/${releve.sujet}/${releve.candidat}`,
    signature: `${releve.sens} ${sansBarre(releve.url)}`,
    sujet: releve.candidat,
  };
  const lien = correspondances[releve.sujet];
  if (!lien) {
    if (sourcesConnues.has(sansBarre(releve.url))) return null;
    return { ...commun, genre: 'mesure', detail: `${releve.sujet} (${releve.date}) ${releve.url}` };
  }
  const notre = reponses[`${lien.question}/${releve.candidat}`];
  if (!notre) {
    return {
      ...commun,
      genre: 'questionnaire',
      detail: `réponse manquante à « ${lien.question} » (${releve.date}) ${releve.url}`,
    };
  }
  if (releve.sens * lien.sens * AVIS[notre.avis] >= 0) return null;
  return {
    ...commun,
    genre: 'questionnaire',
    detail: `écart sur « ${lien.question} », nous : ${notre.avis} (${releve.date}) ${releve.url}`,
  };
}

/** Prépare les adresses déjà citées pour les comparer sans « www » ni barre finale. */
export const adressesConnues = (urls: Iterable<string>) => new Set([...urls].map(sansBarre));

/**
 * Garde les pistes jamais vues ou qui ont changé. Un site lu pour la première
 * fois est mémorisé sans rien signaler, sinon tout son contenu arriverait d'un
 * coup dans la file.
 */
export function pistesInedites(pistes: Piste[], memoire: Memoire): Piste[] {
  const connus = new Set(Object.keys(memoire).map((c) => c.split('/')[0]));
  const inedites: Piste[] = [];
  for (const p of pistes) {
    if (memoire[p.cle] === p.signature) continue;
    if (connus.has(p.cle.split('/')[0])) inedites.push(p);
    else memoire[p.cle] = p.signature;
  }
  return inedites;
}

/** Au-delà, la suite attend la semaine suivante. */
export const PISTES_PAR_ELEMENT = 8;

/** Un seul élément de file par candidat et par genre, avec huit pistes au plus. */
export function regrouper(inedites: Piste[]): { genre: Genre; sujet: string; pistes: Piste[] }[] {
  const groupes = new Map<string, { genre: Genre; sujet: string; pistes: Piste[] }>();
  for (const p of inedites) {
    const cle = `${p.genre}/${p.sujet}`;
    const groupe = groupes.get(cle) ?? { genre: p.genre, sujet: p.sujet, pistes: [] };
    if (groupe.pistes.length < PISTES_PAR_ELEMENT) groupe.pistes.push(p);
    groupes.set(cle, groupe);
  }
  return [...groupes.values()];
}

/** Questions les moins documentées, et candidats à quelques réponses du classement. */
export function priorites(
  questions: { id: string; positions: { candidat_id: string; avis: string }[] }[],
  candidats: string[],
  seuil: number,
): { questions: string[]; candidats: string[] } {
  const enLice = new Set(candidats);
  const tranchees = (id: string) =>
    questions.filter((q) => q.positions.some((p) => p.candidat_id === id && p.avis !== 'nuance')).length;
  return {
    questions: questions
      .map((q) => ({ id: q.id, n: q.positions.filter((p) => enLice.has(p.candidat_id)).length }))
      .sort((a, b) => a.n - b.n)
      .slice(0, 3)
      .map((q) => `${q.id} (${q.n})`),
    candidats: candidats
      .map((id) => ({ id, n: tranchees(id) }))
      .filter((c) => c.n < seuil)
      .sort((a, b) => b.n - a.n)
      .slice(0, 3)
      .map((c) => `${c.id} (${c.n} sur ${seuil})`),
  };
}

const ENTITES: Record<string, string> = {
  nbsp: ' ', amp: '&', quot: '"', apos: "'", rsquo: "'", lsquo: "'", laquo: '"', raquo: '"',
  eacute: 'e', egrave: 'e', ecirc: 'e', agrave: 'a', acirc: 'a', ccedil: 'c', ocirc: 'o', icirc: 'i',
  ugrave: 'u', ucirc: 'u', iuml: 'i', euml: 'e', oelig: 'œ', hellip: '…', euro: '€', ndash: '–', mdash: '—',
};

/** Lettres et chiffres seulement : un guillemet ou une espace changés ne comptent pas. */
export function nu(texte: string): string {
  return aplatir(
    texte
      .replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
      .replace(/&([a-z]+);/gi, (tout, nom) => ENTITES[nom.toLowerCase()] ?? tout),
  ).replace(/[^a-z0-9œ%€]+/g, '');
}

/** Lit un CSV simple, guillemets doubles compris. */
export function lireCsv(texte: string): Record<string, string>[] {
  const lignes: string[][] = [[]];
  let cellule = '';
  let cite = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (cite) {
      if (c !== '"') cellule += c;
      else if (texte[i + 1] === '"') cellule += texte[++i];
      else cite = false;
    } else if (c === '"') cite = true;
    else if (c === ',' || c === '\n') {
      lignes.at(-1)!.push(cellule);
      cellule = '';
      if (c === '\n') lignes.push([]);
    } else if (c !== '\r') cellule += c;
  }
  if (cellule || lignes.at(-1)!.length) lignes.at(-1)!.push(cellule);
  const [entete, ...corps] = lignes.filter((l) => l.length > 1);
  return corps.map((l) => Object.fromEntries((entete ?? []).map((nom, i) => [nom, l[i] ?? ''])));
}
