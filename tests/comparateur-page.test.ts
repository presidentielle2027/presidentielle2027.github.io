import { describe, expect, it } from 'vitest';
import { allegerPosition, construireComparaison } from '@/lib/comparateur';
import { propositions, themes } from '@/lib/data';

describe('positions allégées du comparateur', () => {
  const legeres = propositions.map(allegerPosition);

  it('donnent la même comparaison que les positions complètes', () => {
    const choix = [...new Set(propositions.map((p) => p.candidat_id))]
      .slice(0, 4)
      .map((id) => ({ id }));
    const a = construireComparaison(choix, themes, propositions);
    const b = construireComparaison(choix, themes, legeres);
    expect(b.lignes.map((l) => [l.theme.id, l.statut, l.indicateurs])).toEqual(
      a.lignes.map((l) => [l.theme.id, l.statut, l.indicateurs]),
    );
  });

  it('ne présentent jamais une ancienne mesure comme actuelle', () => {
    propositions.forEach((p, i) => {
      const anciennes = p.mesures.filter((m) => m.ancienne).map((m) => m.resume);
      for (const resume of anciennes) expect(legeres[i].mesures).not.toContain(resume);
    });
  });
});
