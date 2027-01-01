/**
 * Suivi quotidien de PresiTracker2027.
 *
 *   npm run presitracker              # rapport, sans rien enregistrer
 *   npm run presitracker -- --ecrire  # remplit la file d'attente
 *
 * Télécharge le jeu de données ouvert (Licence Ouverte 2.0), le compare au
 * dernier passage et range les nouveautés dans la file. N'écrit jamais dans
 * data/ : chaque piste se vérifie à son adresse d'origine.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adressesConnues, pistesInedites, type Memoire, type Piste } from '../lib/benchmark.ts';
import { Releve, pistesDuReleve } from '../lib/presitracker.ts';
import { Candidats, Propositions, enLice, hoteDe, toutesLesSources } from '../lib/schemas.ts';
import { ajouterConstat, type File } from '../lib/veille.ts';
import { recuperer } from './reseau.ts';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const lire = (...chemin: string[]) => JSON.parse(readFileSync(join(racine, ...chemin), 'utf8'));
const jour = new Date().toISOString().slice(0, 10);
const ecrire = process.argv.includes('--ecrire');

const DEPOT = 'https://raw.githubusercontent.com/fcroiseaux/presitracker2027-data/main/presitracker-data.json';
/** Adresse stable du même fichier, si le dépôt déménage. */
const SECOURS = 'https://www.data.gouv.fr/api/1/datasets/r/812975bd-4029-4147-8f82-10031caca752';
/** Au-delà, la file devient illisible : la suite va dans un autre élément. */
const PAR_ELEMENT = 8;

const CHEMIN = join(racine, 'veille', 'presitracker.json');
const CHEMIN_FILE = join(racine, 'veille', 'file-attente.json');
const etat: { donnees_du: string; vus: Memoire } = existsSync(CHEMIN)
  ? lire('veille', 'presitracker.json')
  : { donnees_du: '', vus: {} };
const file: File = existsSync(CHEMIN_FILE) ? lire('veille', 'file-attente.json') : {};

async function telecharger(): Promise<Releve | null> {
  for (const url of [DEPOT, SECOURS]) {
    const reponse = await recuperer(url);
    if ('erreur' in reponse) continue;
    try {
      return Releve.parse(JSON.parse(reponse.html));
    } catch {
      // Fichier illisible ou réorganisé : on tente l'autre adresse.
    }
  }
  return null;
}

function enregistrer(): void {
  if (!ecrire) return;
  writeFileSync(CHEMIN_FILE, `${JSON.stringify(file, null, 1)}\n`);
}

const releve = await telecharger();
if (!releve) {
  const detail = `PresiTracker2027 illisible : fichier absent ou réorganisé ${DEPOT}`;
  ajouterConstat(file, `presitracker panne ${jour}`, 'source', hoteDe(DEPOT), detail, jour);
  enregistrer();
  console.log(detail);
  process.exit(0);
}

const candidats = Candidats.parse(lire('data', 'candidats.json'));
const propositions = Propositions.parse(lire('data', 'propositions.json'));
const citees = adressesConnues(propositions.flatMap((p) => toutesLesSources(p).map((s) => s.url)));
const dejaCitee = (url: string) => [...adressesConnues([url])].some((u) => citees.has(u));

const premier = Object.keys(etat.vus).length === 0;
const pistes = pistesDuReleve(
  releve,
  new Set(candidats.filter((c) => enLice(c.statut)).map((c) => c.id)),
  candidats,
  dejaCitee,
);
const inedites = pistesInedites(pistes, etat.vus);

const groupes = new Map<string, Piste[]>();
for (const p of inedites) {
  const cle = `${p.genre}/${p.sujet}`;
  groupes.set(cle, [...(groupes.get(cle) ?? []), p]);
}

const donneesDu = releve.updatedAt.slice(0, 10);
const lignes = [`# PresiTracker2027, données du ${donneesDu}`, '', `${inedites.length} nouveauté(s).`];
for (const groupe of groupes.values()) {
  for (let i = 0; i < groupe.length; i += PAR_ELEMENT) {
    const lot = groupe.slice(i, i + PAR_ELEMENT);
    const { genre, sujet } = lot[0];
    const detail = `Signalé par PresiTracker2027 : ${lot.map((p) => p.detail).join(' | ')}`;
    // Trois passages par jour : l'empreinte évite qu'un lot en masque un autre.
    const empreinte = createHash('sha256').update(lot.map((p) => p.cle + p.signature).join()).digest('hex').slice(0, 8);
    ajouterConstat(file, `presitracker ${empreinte} ${genre} ${sujet}`, genre, sujet, detail, jour);
    for (const p of lot) etat.vus[p.cle] = p.signature;
    lignes.push(`- **${sujet}** : ${detail}`);
  }
}
if (premier) lignes.push('', 'Premier passage : les données sont mémorisées, les nouveautés seront signalées ensuite.');
console.log(lignes.join('\n'));

enregistrer();
if (ecrire) {
  const vus = Object.fromEntries(Object.entries(etat.vus).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(CHEMIN, `${JSON.stringify({ donnees_du: donneesDu, vus }, null, 1)}\n`);
}
