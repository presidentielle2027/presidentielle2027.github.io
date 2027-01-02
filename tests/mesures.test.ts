import { describe, expect, it } from 'vitest';
import { candidats, getCandidat, listesMesures } from '@/lib/data';
import { getPage } from '@/lib/pages';
import { LIBELLES_RUBRIQUE, ListeMesures, RUBRIQUES, enLice, hoteDe } from '@/lib/schemas';

describe('listes complètes de mesures', () => {
  it('ne porte que sur des candidatures en cours', () => {
    for (const l of listesMesures) expect(enLice(getCandidat(l.candidat_id)!.statut), l.candidat_id).toBe(true);
  });

  it('a sa page, rattachée à la fiche du candidat', () => {
    for (const l of listesMesures) {
      expect(getPage(`/candidats/${l.candidat_id}/mesures/`).parent).toBe(`/candidats/${l.candidat_id}/`);
    }
  });

  it('renvoie chaque mesure vers un site du candidat, jamais vers un tiers', () => {
    for (const l of listesMesures) {
      const hotes = new Set(l.documents.map((d) => hoteDe(d.url)));
      for (const m of l.mesures) expect(hotes.has(hoteDe(m.url)), `${l.candidat_id} ${m.id}`).toBe(true);
      for (const d of l.documents) expect(d.type).toBe('programme-officiel');
    }
  });

  it('ne répète pas une mesure et n’en fait pas un slogan', () => {
    for (const l of listesMesures) {
      const textes = l.mesures.map((m) => m.resume);
      expect(new Set(textes).size).toBe(textes.length);
      for (const t of textes) expect(t, l.candidat_id).not.toMatch(/[!?…]|\b(nous|notre|nos)\b/i);
    }
  });

  it('range les rubriques par ordre alphabétique', () => {
    const cles = [...RUBRIQUES];
    expect(cles).toEqual([...cles].sort((a, b) => a.localeCompare(b, 'fr')));
    expect(Object.values(LIBELLES_RUBRIQUE).every((t) => t.length > 3)).toBe(true);
  });

  it('refuse une liste dite complète à laquelle il manque des mesures', () => {
    const l = listesMesures.find((x) => x.total_annonce !== null && x.complet)!;
    expect(ListeMesures.safeParse({ ...l, mesures: l.mesures.slice(1) }).success).toBe(false);
    expect(candidats.length).toBeGreaterThan(0);
  });
});
