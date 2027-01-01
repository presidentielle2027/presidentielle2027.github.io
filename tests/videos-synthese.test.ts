import { describe, expect, it } from 'vitest';
import { idYoutube } from '@/lib/youtube';
import { candidats, propositionsDuCandidat, themes, videos, videosDuCandidat } from '@/lib/data';
import { enLice } from '@/lib/schemas';
import { completerSynthese } from '@/lib/synthese-theme';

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

describe('synthèses des thèmes', () => {
  it('existent pour chaque thème, et leurs marques sont toutes remplacées', () => {
    for (const theme of themes) {
      expect(theme.synthese, theme.id).toBeDefined();
      for (const texte of theme.synthese!.blocs.flatMap((b) => b.texte))
        expect(completerSynthese(texte)).not.toMatch(/[{}]/);
    }
  });

  /* Un candidat nommé en toutes lettres doit encore concourir et avoir une position sur le thème. */
  it('ne nomment que des candidats en lice dont la position est relevée', () => {
    for (const theme of themes)
      for (const texte of theme.synthese!.blocs.flatMap((b) => b.texte))
        for (const c of candidats)
          if (new RegExp(`(^|[^\\p{L}-])${c.nom.replace(/^de /, '')}(?![\\p{L}-])`, 'u').test(texte)) {
            expect(enLice(c.statut), `${theme.id} : ${c.nom}`).toBe(true);
            expect(propositionsDuCandidat(c.id, theme.id).length, `${theme.id} : ${c.nom}`).toBeGreaterThan(0);
          }
  });
});
