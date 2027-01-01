import { describe, expect, it } from 'vitest';
import { idYoutube } from '@/lib/youtube';
import { candidats, getCandidat, getTheme, questions, videos, videosDuCandidat } from '@/lib/data';

describe('vidéos', () => {
  it('ne pointent que vers YouTube et ne sont pas datées du futur', () => {
    for (const v of videos) {
      expect(new URL(v.url).hostname).toBe('www.youtube.com');
      expect(idYoutube(v.url), v.id).not.toBeNull();
      expect(v.date <= v.derniere_verification).toBe(true);
    }
  });
  it('retrouvent une émission partagée chez chacun de ses invités', () => {
    for (const v of videos)
      for (const id of v.candidat_ids) expect(videosDuCandidat(id)).toContain(v);
  });
});

describe('synthèse retraites', () => {
  /* Le texte nomme des candidats : il doit suivre le questionnaire quand celui-ci change. */
  it('range les candidats sur la capitalisation comme le questionnaire', () => {
    const texte = getTheme('retraites')!
      .synthese!.blocs.flatMap((b) => b.texte)
      .find((t) => t.startsWith('La capitalisation'))!;
    const [pour, contre] = texte.split('y sont favorables');
    const noms = (t: string) =>
      candidats.filter((c) => t.includes(c.nom.replace(/^de /, ''))).map((c) => c.id).sort();
    const avis = (a: string) =>
      questions
        .find((q) => q.id === 'capitalisation')!
        .positions.filter((p) => p.avis === a && getCandidat(p.candidat_id))
        .map((p) => p.candidat_id)
        .sort();
    expect(noms(pour)).toEqual(avis('favorable'));
    expect(noms(contre)).toEqual(avis('oppose'));
  });
});
