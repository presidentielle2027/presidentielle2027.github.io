/**
 * Suivi de PresiTracker2027 (Licence Ouverte 2.0), sans réseau ni fichier.
 *
 * PresiTracker dit où regarder, jamais quoi écrire : ce module ne produit que
 * des pistes, avec l'adresse d'origine. Aucune donnée du site n'en découle sans
 * lecture de cette adresse.
 */
import { z } from 'zod';
import type { Piste } from './benchmark.ts';
import { siteDeParti } from './schemas.ts';
import { aplatir } from './veille.ts';

const Mesure = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  lastChanged: z.string(),
  sourceIds: z.array(z.string()),
});

/** Seuls les champs utiles sont exigés : le reste peut changer sans gêner. */
export const Releve = z.object({
  updatedAt: z.string(),
  sources: z.record(z.string(), z.object({ url: z.string().url(), kind: z.string() })),
  candidates: z
    .array(
      z.object({
        id: z.string(),
        firstName: z.string(),
        lastName: z.string(),
        status: z.string(),
        statusSourceIds: z.array(z.string()).default([]),
        measures: z.array(Mesure),
      }),
    )
    .min(1),
});
export type Releve = z.infer<typeof Releve>;

type Candidat = { id: string; prenom: string; nom: string };

const lettres = (texte: string) => aplatir(texte).replace(/[^a-z]/g, '');

/** Une adresse, ou `null` si la source n'est pas une page web. */
const pageWeb = (url: string | undefined) => (url && /^https?:/.test(url) ? url : null);

/**
 * Une piste par mesure et par statut. Sa signature change avec la mesure : elle
 * ne revient que si PresiTracker la modifie.
 *
 * @param suivis candidats du site encore en lice
 * @param connus tous les candidats du site
 * @param dejaCitees vrai si l'adresse figure déjà dans nos sources
 */
export function pistesDuReleve(
  releve: Releve,
  suivis: ReadonlySet<string>,
  connus: readonly Candidat[],
  dejaCitees: (url: string) => boolean,
): Piste[] {
  const pistes: Piste[] = [];
  for (const c of releve.candidates) {
    const nom = `${c.firstName} ${c.lastName}`;
    const ici = connus.find((x) => lettres(x.prenom + x.nom) === lettres(nom));
    const adresses = (ids: string[]) => ids.flatMap((id) => pageWeb(releve.sources[id]?.url) ?? []);

    pistes.push({
      cle: `presitracker/statut/${c.id}`,
      signature: c.status,
      genre: ici ? 'statut' : 'candidature',
      sujet: ici?.id ?? nom,
      detail: `statut « ${c.status} » ${adresses(c.statusSourceIds)[0] ?? ''}`.trim(),
    });

    if (!ici || !suivis.has(ici.id)) continue;
    for (const m of c.measures) {
      const pages = adresses(m.sourceIds);
      // Un texte de parti passe en dernier : le candidat doit y parler.
      const page = pages.find((u) => !siteDeParti(u)) ?? pages[0];
      if (!page) continue;
      const reserves = [
        siteDeParti(page) && 'site de parti, vérifier que le candidat parle',
        dejaCitees(page) && 'page déjà citée ici',
      ].filter(Boolean);
      pistes.push({
        cle: `presitracker/${m.id}`,
        signature: `${m.lastChanged} ${m.status}`,
        genre: 'mesure',
        sujet: ici.id,
        detail: `${m.title}${reserves.length > 0 ? ` (${reserves.join(' ; ')})` : ''} ${page}`,
      });
    }
  }
  return pistes;
}
