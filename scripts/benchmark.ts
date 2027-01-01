/**
 * Comparaison hebdomadaire avec les autres questionnaires.
 *
 *   npm run benchmark                        # rapport, sans rien enregistrer
 *   npm run benchmark -- --ecrire            # remplit la file, une fois par semaine
 *   npm run benchmark -- --ecrire --forcer   # sans attendre la semaine
 *
 * Lit les données ouvertes d'Isoloir 2027 (CC BY 4.0) et de Swipe Your
 * President (Licence Ouverte 2.0, et ses pages de sujet), et range dans la file
 * d'attente ce qu'ils signalent et que ce site n'a pas. Aucun de leurs textes
 * n'est repris : seules l'adresse d'origine et la question concernée le sont.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  adressesConnues,
  lireCsv,
  nu,
  pisteDuReleve,
  pistesInedites,
  priorites,
  regrouper,
  type Correspondances,
  type Memoire,
  type Piste,
  type Releve,
  type Reponse,
} from '../lib/benchmark.ts';
import { Candidats, Propositions, enLice, hoteDe, toutesLesSources } from '../lib/schemas.ts';
import { seuilDeClassement } from '../lib/test-calcul.ts';
import { ajouterConstat, aplatir, joursEntre, lienMort, type File, type Genre } from '../lib/veille.ts';
import { parcourir, recuperer } from './reseau.ts';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const lire = (...chemin: string[]) => JSON.parse(readFileSync(join(racine, ...chemin), 'utf8'));
const jour = new Date().toISOString().slice(0, 10);
const ecrire = process.argv.includes('--ecrire');
const JOURS_ENTRE_DEUX = 6;

const CHEMIN = join(racine, 'veille', 'benchmark.json');
const etat: { fait_le: string; vus: Memoire } = existsSync(CHEMIN)
  ? lire('veille', 'benchmark.json')
  : { fait_le: '2026-01-01', vus: {} };

if (ecrire && !process.argv.includes('--forcer') && joursEntre(etat.fait_le, jour) < JOURS_ENTRE_DEUX) {
  console.log(`Comparaison déjà faite le ${etat.fait_le} : prochaine dans la semaine.`);
  process.exit(0);
}

type Question = {
  id: string;
  positions: { candidat_id: string; avis: Reponse['avis']; extrait: string; source: { url: string } }[];
};
const candidats = Candidats.parse(lire('data', 'candidats.json'));
const propositions = Propositions.parse(lire('data', 'propositions.json'));
const questions: Question[] = lire('data', 'questions.json');
const sujets: { isoloir: Correspondances; swipe: Correspondances } = lire('veille', 'correspondances.json');
const file: File = existsSync(join(racine, 'veille', 'file-attente.json')) ? lire('veille', 'file-attente.json') : {};

const connus = new Set(candidats.map((c) => c.id));
const concourent = candidats.filter((c) => enLice(c.statut)).map((c) => c.id);
const reponses: Record<string, Reponse> = {};
for (const q of questions) {
  for (const p of q.positions) reponses[`${q.id}/${p.candidat_id}`] = { avis: p.avis, url: p.source.url };
}
const sources = adressesConnues([
  ...propositions.flatMap((p) => toutesLesSources(p).map((s) => s.url)),
  ...Object.values(reponses).map((r) => r.url),
]);

const pistes: Piste[] = [];
const pannes: string[] = [];
const court = (texte: string) => createHash('sha256').update(texte).digest('hex').slice(0, 10);

/** Un site muet ou réécrit se signale : sinon, la comparaison s'arrêterait sans bruit. */
function panne(site: string, raison: string): void {
  pannes.push(`${site} : ${raison}`);
}

async function json(url: string): Promise<unknown> {
  const reponse = await recuperer(url);
  if ('erreur' in reponse) return null;
  try {
    return JSON.parse(reponse.html);
  } catch {
    return null;
  }
}

function examiner(releves: Releve[], correspondances: Correspondances): void {
  for (const r of releves) {
    if (!concourent.includes(r.candidat)) continue;
    const piste = pisteDuReleve(r, correspondances, reponses, sources);
    if (piste) pistes.push(piste);
  }
}

function candidatInconnu(site: string, id: string, nom: string, url: string): void {
  if (connus.has(id)) return;
  pistes.push({ cle: `${site}/candidat/${id}`, signature: 'vu', genre: 'candidature', sujet: nom, detail: `suivi par ${site}, absent d’ici ${url}` });
}

/* ---------------------------------------------------------------- Isoloir */

const ISOLOIR = 'https://isoloir2027.fr/donnees-ouvertes';

type Isoloir = {
  affirmations: { id: string; text: string }[];
  positions: Record<string, Record<string, { stance: number; source: string; date: string } | null>>;
};

async function lireIsoloir(): Promise<void> {
  const [donnees, liste, programmes] = (await Promise.all(
    ['positions', 'candidats', 'programmes'].map((f) => json(`${ISOLOIR}/${f}.json`)),
  )) as [
    Isoloir | null,
    { slug: string; name: string }[] | null,
    Record<string, { status?: string; mainSource?: { url?: string } }> | null,
  ];
  if (!donnees?.affirmations?.length || !donnees.positions) return panne('Isoloir 2027', `positions illisibles ${ISOLOIR}`);
  examiner(
    Object.entries(donnees.positions).flatMap(([candidat, parSujet]) =>
      Object.entries(parSujet).flatMap(([sujet, p]) =>
        p?.source ? [{ site: 'isoloir', candidat, sujet, sens: Math.sign(p.stance) as Releve['sens'], url: p.source, date: p.date }] : [],
      ),
    ),
    sujets.isoloir,
  );
  for (const a of donnees.affirmations) nouveauSujet('isoloir', a.id, a.text, sujets.isoloir);
  for (const c of Array.isArray(liste) ? liste : []) candidatInconnu('isoloir', c.slug, c.name, ISOLOIR);
  for (const [id, p] of Object.entries(programmes ?? {})) {
    const url = p.mainSource?.url;
    if (!concourent.includes(id) || !url) continue;
    pistes.push({ cle: `isoloir/programme/${id}`, signature: `${p.status} ${url}`, genre: 'programme', sujet: id, detail: `programme signalé (${p.status}) ${url}` });
  }
}

/** Un sujet posé ailleurs est une idée de question, à soumettre à un humain. */
function nouveauSujet(site: string, id: string, texte: string, liens: Correspondances): void {
  if (liens[id]) return;
  pistes.push({ cle: `${site}/sujet/${id}`, signature: 'vu', genre: 'questionnaire', sujet: 'nouvelles questions', detail: `sujet posé ailleurs : ${texte}` });
}

/* --------------------------------------------------- Swipe Your President */

const SWIPE = 'https://swipeyourpresident.com/sujets';
const JEU =
  'https://www.data.gouv.fr/api/1/datasets/presidentielle-2027-positions-sourcees-silences-et-revirements-des-candidats-boussole-electorale-swipe-your-president/';

const brut = (html = '') =>
  html.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function lireSujet(sujet: string, html: string): Releve[] {
  return html.split('<details').slice(1).flatMap((suite) => {
    const bloc = suite.split('</details>')[0];
    const textes = [...bloc.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)].map((m) => brut(m[1]));
    const avis = textes.find((t) => /^(plutôt )?(pour|contre)$/i.test(t));
    const candidat = candidats.find((c) => textes.some((t) => aplatir(t) === aplatir(`${c.prenom} ${c.nom}`)));
    const url = bloc.match(/<a href="(https?:[^"]+)"/)?.[1]?.replace(/&amp;/g, '&');
    const date = brut(bloc).match(/(?:\d{1,2}(?:er)? )?\p{L}+\.? 20\d\d/u)?.[0] ?? '';
    if (!avis || !candidat || !url) return [];
    return [{ site: 'swipe', candidat: candidat.id, sujet, sens: /contre/i.test(avis) ? -1 : 1, url, date } as Releve];
  });
}

async function lireSwipe(): Promise<void> {
  const lus: Releve[] = [];
  await parcourir(Object.keys(sujets.swipe), () => SWIPE, async (sujet) => {
    const reponse = await recuperer(`${SWIPE}/${sujet}`);
    const releves = 'erreur' in reponse ? [] : lireSujet(sujet, reponse.html);
    if (releves.length === 0) panne('Swipe Your President', `page illisible ${SWIPE}/${sujet}`);
    lus.push(...releves);
  });
  examiner(lus, sujets.swipe);

  const jeu = (await json(JEU)) as { resources?: { title: string; latest: string }[] } | null;
  const tableau = async (titre: RegExp) => {
    const adresse = jeu?.resources?.find((r) => titre.test(r.title))?.latest;
    const reponse = adresse ? await recuperer(adresse) : null;
    const lignes = reponse && !('erreur' in reponse) ? lireCsv(reponse.html) : [];
    if (lignes.length === 0) panne('Swipe Your President', `tableau illisible ${titre.source} ${JEU}`);
    return lignes;
  };
  for (const c of await tableau(/^Couverture par candidat$/)) candidatInconnu('swipe', c.candidat, c.nom, c.page_candidat);
  for (const r of await tableau(/^Revirements/)) {
    if (r.nature !== 'evolution' || !concourent.includes(r.candidat)) continue;
    pistes.push({ cle: `swipe/revirement/${r.candidat}/${r.code_affirmation}`, signature: r.date_apres, genre: 'mesure', sujet: r.candidat, detail: `changement de position (${r.date_apres}) : ${r.affirmation} ${r.source_apres_url}` });
  }
}

/* ------------------------------------------------------ nos propres extraits */

/** Une phrase citée puis effacée de sa page : la réponse est à relire. */
async function relireLesExtraits(): Promise<void> {
  const cites = questions.flatMap((q) => q.positions.map((p) => ({ q: q.id, ...p })));
  await parcourir(cites, (p) => p.source.url, async (p) => {
    if (/\.pdf($|\?)/i.test(p.source.url)) return;
    const cle = `extrait/${p.q}/${p.candidat_id}`;
    const empreinte = court(p.extrait);
    const reponse = await recuperer(p.source.url);
    // Un refus ou une panne ne dit rien ; une page supprimée, si.
    if ('erreur' in reponse && !lienMort(reponse.statut)) return;
    if (!('erreur' in reponse) && nu(reponse.html).includes(nu(p.extrait))) etat.vus[cle] = empreinte;
    else if (etat.vus[cle] === empreinte) {
      // La signature change une fois signalée : l'alerte ne se répète pas.
      pistes.push({ cle, signature: 'disparu', genre: 'questionnaire', sujet: p.candidat_id, detail: `phrase disparue de sa page, question « ${p.q} » ${p.source.url}` });
    }
  });
}

/* ----------------------------------------------------------------- rapport */

await Promise.all([lireIsoloir(), lireSwipe(), relireLesExtraits()]);

const premiere = Object.keys(etat.vus).every((c) => c.startsWith('extrait/'));
const inedites = pistesInedites(pistes, etat.vus);
const lignes = [`# Comparaison du ${jour}`, '', `${pistes.length} piste(s) relevée(s), ${inedites.length} nouvelle(s).`, ''];

const TITRES: Partial<Record<Genre, string>> = {
  questionnaire: 'Questionnaire',
  mesure: 'Positions citées ailleurs',
  programme: 'Programme signalé ailleurs',
  candidature: 'Candidature suivie ailleurs',
};
for (const { genre, sujet, pistes: groupe } of regrouper(inedites)) {
  const detail = `${TITRES[genre]}. ${groupe.map((p) => p.detail).join(' | ')}`;
  lignes.push(`- **${sujet}** : ${detail}`);
  ajouterConstat(file, `comparaison ${genre} ${sujet} ${jour}`, genre, sujet, detail, jour);
  for (const p of groupe) etat.vus[p.cle] = p.signature;
}
const cibles = priorites(questions, concourent, seuilDeClassement(questions.length));
const objectif =
  `Travail de la semaine : chercher des réponses pour les questions ${cibles.questions.join(', ')}`
  + ` et pour ${cibles.candidats.join(', ')}. Voir PROTOCOLE_AUTONOME.md, §2.`;
ajouterConstat(file, `comparaison semaine ${jour}`, 'questionnaire', 'semaine', objectif, jour);
lignes.push(`- ${objectif}`);

if (pannes.length > 0) {
  const detail = `Comparaison incomplète : ${pannes.slice(0, 6).join(' | ')}`;
  ajouterConstat(file, `comparaison panne ${jour}`, 'source', hoteDe(SWIPE), detail, jour);
  lignes.push(`- ${detail}`);
}
if (premiere) lignes.push('', 'Premier passage : les sites sont mémorisés, les nouveautés seront signalées ensuite.');
console.log(lignes.join('\n'));

if (ecrire) {
  const vus = Object.fromEntries(Object.entries(etat.vus).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(CHEMIN, `${JSON.stringify({ fait_le: jour, vus }, null, 1)}\n`);
  writeFileSync(join(racine, 'veille', 'file-attente.json'), `${JSON.stringify(file, null, 1)}\n`);
}
