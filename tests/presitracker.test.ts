import { describe, expect, it } from 'vitest';
import { pistesInedites, type Memoire } from '@/lib/benchmark';
import { Releve, pistesDuReleve } from '@/lib/presitracker';

const mesure = (id: string, sourceIds: string[], lastChanged = '2027-01-01') => ({
  id,
  title: `Mesure ${id}`,
  status: 'active',
  lastChanged,
  sourceIds,
});

const releve = (mesures: ReturnType<typeof mesure>[], status = 'declare') =>
  Releve.parse({
    updatedAt: '2027-01-02T05:00:00Z',
    sources: {
      presse: { url: 'https://www.publicsenat.fr/article', kind: 'presse' },
      parti: { url: 'https://www.les-patriotes.fr/page', kind: 'programme' },
    },
    candidates: [
      { id: 'lepen', firstName: 'Élodie', lastName: 'Le Pré', status, measures: mesures },
      { id: 'autre', firstName: 'Jean', lastName: 'Inconnu', status: 'declare', measures: mesures },
    ],
  });

const connus = [{ id: 'elodie-le-pre', prenom: 'Élodie', nom: 'Le Pré' }];
const lire = (r: Releve, suivis = ['elodie-le-pre'], citees: string[] = []) =>
  pistesDuReleve(r, new Set(suivis), connus, (u) => citees.includes(u));
const mesures = (r: Releve, ...reste: [string[]?, string[]?]) =>
  lire(r, ...reste).filter((p) => p.genre === 'mesure');

describe('suivi de PresiTracker2027', () => {
  it('reconnaît un candidat par son nom, avec l’adresse d’origine', () => {
    const [piste] = mesures(releve([mesure('a', ['presse'])]));
    expect(piste.sujet).toBe('elodie-le-pre');
    expect(piste.detail).toContain('https://www.publicsenat.fr/article');
  });

  it('préfère une autre source à un site de parti, et le signale sinon', () => {
    expect(mesures(releve([mesure('a', ['parti', 'presse'])]))[0].detail).not.toContain('site de parti');
    expect(mesures(releve([mesure('a', ['parti'])]))[0].detail).toContain('vérifier que le candidat parle');
  });

  it('signale une page déjà citée', () => {
    const r = releve([mesure('a', ['presse'])]);
    expect(mesures(r, ['elodie-le-pre'], ['https://www.publicsenat.fr/article'])[0].detail).toContain('déjà citée');
  });

  it('ignore les mesures d’un candidat qui ne concourt plus, et celles sans source', () => {
    expect(mesures(releve([mesure('a', ['presse'])]), [])).toEqual([]);
    expect(mesures(releve([mesure('a', ['absente'])]))).toEqual([]);
  });

  it('range un nom inconnu parmi les candidatures, sans ses mesures', () => {
    const pistes = lire(releve([mesure('a', ['presse'])])).filter((p) => p.sujet === 'Jean Inconnu');
    expect(pistes.map((p) => p.genre)).toEqual(['candidature']);
  });

  it('mémorise le premier passage, puis ne signale que les nouveautés', () => {
    const memoire: Memoire = {};
    const retenir = (r: Releve) => {
      const inedites = pistesInedites(lire(r), memoire);
      for (const p of inedites) memoire[p.cle] = p.signature;
      return inedites.map((p) => p.cle);
    };
    expect(retenir(releve([mesure('a', ['presse'])]))).toEqual([]);
    expect(retenir(releve([mesure('a', ['presse']), mesure('b', ['presse'])]))).toEqual(['presitracker/b']);
    expect(retenir(releve([mesure('a', ['presse'], '2027-01-02'), mesure('b', ['presse'])]))).toEqual(['presitracker/a']);
    expect(retenir(releve([mesure('a', ['presse'], '2027-01-02'), mesure('b', ['presse'])], 'retire'))).toEqual([
      'presitracker/statut/lepen',
    ]);
  });
});
