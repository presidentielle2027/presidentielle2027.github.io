import { describe, expect, it } from 'vitest';
import correspondances from '@/veille/correspondances.json';
import { questions } from '@/lib/data';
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
} from '@/lib/benchmark';

const releve: Releve = {
  site: 'swipe',
  candidat: 'x',
  sujet: 'parcoursup',
  sens: 1,
  url: 'https://www.exemple.fr/page/',
  date: '3 oct. 2026',
};
/** « Supprimer Parcoursup » ailleurs, « conserver Parcoursup » ici. */
const liens: Correspondances = { parcoursup: { question: 'parcoursup', sens: -1 } };
const favorable = { 'parcoursup/x': { avis: 'favorable' as const, url: 'https://a.fr' } };
const oppose = { 'parcoursup/x': { avis: 'oppose' as const, url: 'https://a.fr' } };

describe('comparaison avec les autres sites', () => {
  it('relie chaque sujet à une question qui existe', () => {
    const ids = new Set(questions.map((q) => q.id));
    for (const site of [correspondances.isoloir, correspondances.swipe]) {
      for (const lien of Object.values(site)) expect(ids).toContain(lien.question);
    }
  });

  it('signale un écart en tenant compte d’une question posée à l’envers', () => {
    expect(pisteDuReleve(releve, liens, favorable, new Set())?.detail).toContain('écart');
    expect(pisteDuReleve(releve, liens, oppose, new Set())).toBeNull();
  });

  it('ne compare pas les réponses de deux questions trop différentes', () => {
    const proche: Correspondances = { parcoursup: { question: 'parcoursup', sens: 0 } };
    expect(pisteDuReleve(releve, proche, favorable, new Set())).toBeNull();
  });

  it('signale une réponse manquante, avec l’adresse d’origine', () => {
    const piste = pisteDuReleve(releve, liens, {}, new Set());
    expect(piste?.genre).toBe('questionnaire');
    expect(piste?.detail).toContain(releve.url);
  });

  it('ignore les sources d’avant 2026 et celles déjà citées', () => {
    expect(pisteDuReleve({ ...releve, date: 'juin 2024' }, liens, {}, new Set())).toBeNull();
    const connues = adressesConnues(['https://exemple.fr/page']);
    expect(pisteDuReleve({ ...releve, sujet: 'zfe' }, liens, {}, connues)).toBeNull();
  });
});

describe('mémoire', () => {
  const piste = (cle: string, signature = 'a'): Piste => ({ cle, signature, genre: 'questionnaire', sujet: 'x', detail: cle });

  it('se tait au premier passage, puis ne dit chaque nouveauté qu’une fois', () => {
    const memoire: Memoire = {};
    expect(pistesInedites([piste('s/1'), piste('s/2')], memoire)).toEqual([]);
    expect(pistesInedites([piste('s/1'), piste('s/3')], memoire).map((p) => p.cle)).toEqual(['s/3']);
    memoire['s/3'] = 'a';
    expect(pistesInedites([piste('s/3')], memoire)).toEqual([]);
    expect(pistesInedites([piste('s/3', 'b')], memoire)).toHaveLength(1);
  });

  it('limite un élément de file à huit pistes, sans perdre les autres', () => {
    const [groupe] = regrouper(Array.from({ length: 11 }, (_, i) => piste(`s/${i}`)));
    expect(groupe.pistes).toHaveLength(8);
  });
});

describe('lecture', () => {
  it('retrouve une phrase malgré les guillemets, les espaces et les entités', () => {
    expect(nu('<p>L&rsquo;&eacute;cole&nbsp;: &laquo; un cap &raquo;</p>')).toContain(nu('L’école : un cap'));
    expect(nu('<p>SMIC à 1 600 €</p>')).not.toContain(nu('SMIC à 1 700 €'));
  });

  it('lit un CSV avec virgules et guillemets', () => {
    expect(lireCsv('a,b\r\n1,"x, ""y"""\n')).toEqual([{ a: '1', b: 'x, "y"' }]);
  });

  it('vise les questions pauvres et les candidats proches du classement', () => {
    const q = (id: string, ...noms: string[]) => ({ id, positions: noms.map((n) => ({ candidat_id: n, avis: 'oppose' })) });
    const cible = priorites([q('a', 'x', 'y'), q('b', 'x')], ['x', 'y'], 2);
    expect(cible.questions[0]).toBe('b (1)');
    expect(cible.candidats).toEqual(['y (1 sur 2)']);
  });
});
