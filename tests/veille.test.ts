import { describe, expect, it } from 'vitest';
import {
  ajouterArticle,
  ajouterConstat,
  candidatsCites,
  enRetard,
  genreDuTitre,
  lienMort,
  lirePlan,
  ouverts,
  pageIntrouvable,
  deplacee,
  passages,
  trancher,
  type File,
} from '@/lib/veille';

const noms = [
  { prenom: 'Édouard', nom: 'Philippe' },
  { prenom: 'David', nom: 'Lisnard' },
  { prenom: 'Marine', nom: 'Le Pen' },
];
const article = (url: string, date = '2026-12-28') => ({ titre: 't', url, date, media: 'm' });

describe('lecture des titres', () => {
  it('reconnaît un candidat, sans confondre un patronyme et un prénom', () => {
    expect(candidatsCites('Edouard Philippe veut des votations', noms)).toHaveLength(1);
    expect(candidatsCites('Philippe Juvin répond à Lisnard', noms)).toEqual([noms[1]]);
    expect(candidatsCites('Marine Le Pen à Lyon', noms)).toEqual([noms[2]]);
  });

  it('range une mesure, un statut et un programme', () => {
    expect(genreDuTitre('David Lisnard propose le retour du septennat', true)).toBe('mesure');
    expect(genreDuTitre('Le candidat Teddy Riner est arrivé en Guadeloupe', true)).toBeNull();
    expect(genreDuTitre('Bruno Le Maire renonce', true)).toBe('statut');
    expect(genreDuTitre('Villepin dévoile ses propositions pour les jeunes', true)).toBe('programme');
    expect(genreDuTitre('Édouard Philippe éliminé', true)).toBe('statut');
  });

  it('n’attrape un nom inconnu que s’il se déclare', () => {
    expect(genreDuTitre('Natacha Polony annonce sa candidature', false)).toBe('candidature');
    expect(genreDuTitre('Un maire propose une réforme', false)).toBeNull();
  });
});

describe('file d’attente', () => {
  it('regroupe les articles proches et n’ajoute jamais deux fois le même', () => {
    const file: File = {};
    expect(ajouterArticle(file, 'mesure', 'x', article('a'), '2026-12-28')).toBe(true);
    expect(ajouterArticle(file, 'mesure', 'x', article('b'), '2026-12-28')).toBe(true);
    expect(ajouterArticle(file, 'mesure', 'x', article('a'), '2026-12-29')).toBe(false);
    ajouterArticle(file, 'mesure', 'x', article('c', '2026-12-10'), '2026-12-28');
    expect(ouverts(file).map(([, e]) => e.articles.length)).toEqual([2, 1]);
  });

  it('garde un élément ouvert jusqu’à une décision motivée, et signale le retard', () => {
    const file: File = {};
    ajouterConstat(file, 'nom x', 'candidature', 'X', 'détail', '2026-12-20');
    expect(enRetard(file, '2026-12-22')).toHaveLength(0);
    expect(enRetard(file, '2026-12-23')).toHaveLength(1);
    const [cle] = ouverts(file)[0];
    expect(() => trancher(file, cle, 'ecarte', '', '2026-12-23')).toThrow();
    trancher(file, cle, 'ecarte', 'homonyme', '2026-12-23');
    expect(ouverts(file)).toHaveLength(0);
    expect(ajouterConstat(file, 'nom x', 'candidature', 'X', 'détail', '2026-12-24')).toBe(false);
  });
});

describe('pages', () => {
  it('compare le texte lisible, pas le code', () => {
    const page = (n: number) =>
      `<script>${n}</script><p id="${n}">La retraite à <b>60 ans</b> pour tous les salariés</p>`;
    expect(passages(page(1))).toEqual(passages(page(2)));
    expect(passages(page(1))).toEqual(['La retraite à 60 ans pour tous les salariés']);
  });

  it('ignore l’année des mentions de bas de page', () => {
    expect(passages('<p>© 2027 Site édité dans le cadre de la campagne</p>')).toEqual([]);
  });

  it('repère une page déplacée, sans se tromper sur une barre ou un « www. »', () => {
    expect(deplacee('https://www.a.fr/programme/ecole', 'https://a.fr/programme/ecole/')).toBe(false);
    expect(deplacee('https://a.fr/priorites/ecole', 'https://a.fr/programme')).toBe(true);
  });

  it('ignore un compteur qui bouge, jamais un chiffre de programme', () => {
    const lire = (...lignes: string[]) => passages(lignes.map((l) => `<p>${l}</p>`).join(''));
    expect(lire('29 décembre 2026 · 5 932 j’aime', '48,5 % de l&#039;objectif : 1,5 M€')).toEqual([]);
    expect(lire('Rejoignez les 215 630 adhérents du mouvement')).toEqual(
      lire('Rejoignez les 215 702 adhérents du mouvement'),
    );
    expect(lire('215 630 adhérents au 29 décembre 2026 · 10 € par an')).not.toEqual(
      lire('215 630 adhérents au 30 décembre 2026 · 20 € par an'),
    );
    for (const mesure of [
      'Porter le SMIC à 1 700 euros net par mois',
      'Atteindre 50 % de l’objectif climatique dès 2030',
      'Débattre des pétitions de plus de 500 000 signatures',
    ]) {
      expect(lire(mesure)).toHaveLength(1);
      expect(lire(mesure)).not.toEqual(lire(mesure.replace(/\d+/, '9')));
    }
  });

  it('reconnaît une page d’erreur servie en 200', () => {
    expect(pageIntrouvable('<h1>Page introuvable</h1>')).toBe(true);
    expect(pageIntrouvable('<title>Notre programme</title><p>404 mesures</p>')).toBe(false);
  });
});

describe('plan de site', () => {
  it('rend les pages, ou les sous-plans qui en contiennent', () => {
    expect(lirePlan('<urlset><url><loc> https://a.fr/projet?x=1&amp;y=2 </loc></url></urlset>')).toEqual({
      pages: ['https://a.fr/projet?x=1&y=2'],
      sousPlans: [],
    });
    const index = ['page-sitemap.xml', 'post_tag-sitemap.xml', 'image-sitemap.xml']
      .map((f) => `<sitemap><loc><![CDATA[https://a.fr/${f}]]></loc></sitemap>`)
      .join('');
    expect(lirePlan(`<sitemapindex>${index}</sitemapindex>`)).toEqual({
      pages: [],
      sousPlans: ['https://a.fr/page-sitemap.xml'],
    });
    expect(lirePlan('<h1>Page introuvable</h1>')).toEqual({ pages: [], sousPlans: [] });
  });
});

describe('lien mort', () => {
  it('ne confond pas une page disparue avec une panne ou un refus', () => {
    expect([404, 410].every(lienMort)).toBe(true);
    expect([0, 401, 403, 429, 500, 503].some(lienMort)).toBe(false);
  });
});
