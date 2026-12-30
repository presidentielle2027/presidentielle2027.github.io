/**
 * Lecture polie du web, commune à la veille et à la comparaison des sites.
 */

import { execFile } from 'node:child_process';
import { hoteDe } from '../lib/schemas.ts';

export const AGENT = 'presidentielle-2027-veille (+https://github.com/presidentielle2027/presidentielle2027.github.io)';

export type Reponse = { statut: number; html: string; adresse: string } | { statut: number; erreur: string };

/** Quelques sites coupent la connexion de Node et répondent à curl, même agent. */
function parCurl(url: string): Promise<Reponse> {
  return new Promise((fin) => {
    execFile(
      'curl',
      ['-sL', '--proto', '=http,https', '--max-time', '20', '-A', AGENT, '-w', '\n%{http_code} %{url_effective}', '--', url],
      { maxBuffer: 20_000_000 },
      (erreur, sortie) => {
        const coupe = sortie.lastIndexOf('\n');
        const [code, adresse] = sortie.slice(coupe + 1).split(' ');
        const statut = Number(code) || 0;
        if (erreur || statut < 200 || statut >= 300) fin({ statut, erreur: 'injoignable' });
        else fin({ statut, html: sortie.slice(0, coupe), adresse });
      },
    );
  });
}

const enCours = new Map<string, Promise<Reponse>>();

/** Une adresse n'est demandée qu'une fois par passage. */
export function recuperer(url: string): Promise<Reponse> {
  let promesse = enCours.get(url);
  if (!promesse) {
    promesse = (async () => {
      try {
        const reponse = await fetch(url, {
          redirect: 'follow',
          headers: { 'user-agent': AGENT, accept: 'text/html,application/xhtml+xml,application/xml' },
          signal: AbortSignal.timeout(20_000),
        });
        if (!reponse.ok) return { statut: reponse.status, erreur: reponse.statusText || 'réponse non OK' };
        return { statut: reponse.status, html: await reponse.text(), adresse: reponse.url };
      } catch {
        return parCurl(url);
      }
    })();
    enCours.set(url, promesse);
  }
  return promesse;
}

/** Huit adresses à la fois, une seule par site : rapide sans être impoli. */
export async function parcourir<T>(liste: T[], adresse: (t: T) => string, faire: (t: T) => Promise<void>) {
  const parHote = new Map<string, T[]>();
  for (const t of liste) {
    const hote = hoteDe(adresse(t));
    parHote.set(hote, [...(parHote.get(hote) ?? []), t]);
  }
  const files = [...parHote.values()];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let lot = files.shift(); lot; lot = files.shift()) for (const t of lot) await faire(t);
    }),
  );
}
