import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { candidats, documentsDuCandidat, partis, propositionsDuCandidat, themes } from '@/lib/data';
import { dessiner } from '@/lib/image-partage';
import { metadonnees } from '@/lib/metadonnees';
import { filAriane, getPage, nomImage, pages, titreComplet } from '@/lib/pages';
import { FAMILLES, enLice } from '@/lib/schemas';
import { donneesStructurees } from '@/lib/structure';
import { questionsActives } from '@/lib/test';

const doublons = (liste: string[]) => liste.filter((v, i) => liste.indexOf(v) !== i);

describe('titres et descriptions', () => {
  it('couvre toutes les pages du site', () => {
    for (const dossier of readdirSync('app', { withFileTypes: true })) {
      if (dossier.isDirectory() && existsSync(`app/${dossier.name}/page.tsx`)) {
        expect(() => getPage(`/${dossier.name}/`)).not.toThrow();
      }
    }
    const attendus = [
      ...candidats.map((c) => `/candidats/${c.id}/`),
      ...partis.map((p) => `/partis/${p.id}/`),
      ...themes.map((t) => `/themes/${t.id}/`),
      ...FAMILLES.map((f) => `/familles/${f}/`),
      ...questionsActives().map((q) => `/pour-ou-contre/${q.question.id}/`),
    ];
    for (const chemin of attendus) expect(() => getPage(chemin)).not.toThrow();
  });

  it('n’a ni doublon, ni description vide ou trop longue', () => {
    expect(doublons(pages.map((p) => titreComplet(p.titre)))).toEqual([]);
    expect(doublons(pages.map((p) => p.description))).toEqual([]);
    expect(doublons(pages.map((p) => nomImage(p.chemin)))).toEqual([]);
    for (const p of pages) {
      expect(p.description.length, p.chemin).toBeGreaterThan(50);
      expect(p.description.length, p.chemin).toBeLessThanOrEqual(200);
      expect(p.description, p.chemin).toMatch(/[.…]$/);
    }
  });

  it('n’annonce un programme que s’il existe, pour une candidature en cours', () => {
    for (const c of candidats) {
      const { titre } = getPage(`/candidats/${c.id}/`);
      if (titre.includes('programme')) {
        expect(enLice(c.statut)).toBe(true);
        expect(documentsDuCandidat(c.id).length).toBeGreaterThan(0);
      }
      if (titre.includes('candidature')) expect(enLice(c.statut)).toBe(true);
      if (propositionsDuCandidat(c.id).length === 0) expect(titre).not.toContain('positions');
    }
  });

  it('donne à chaque page son image et son adresse', () => {
    const m = metadonnees('/themes/retraites/');
    expect(m.alternates?.canonical).toBe('/themes/retraites/');
    expect(JSON.stringify(m.openGraph)).toContain('/partage/themes-retraites.png');
    expect(filAriane('/themes/retraites/').map((p) => p.court)).toEqual(['Accueil', 'Thèmes', 'Retraites']);
  });
});

describe('données structurées', () => {
  it('ne rattache jamais une personne à un parti', () => {
    for (const c of candidats) {
      const texte = JSON.stringify(donneesStructurees(`/candidats/${c.id}/`));
      expect(texte).not.toMatch(/affiliation|memberOf|worksFor/);
    }
  });
});

describe('images de partage', () => {
  it('crédite chaque portrait', () => {
    for (const c of candidats.filter((c) => c.photo !== null)) {
      expect(getPage(`/candidats/${c.id}/`).vignette.portrait?.credit).toContain(c.photo!.auteur);
    }
  });

  it('produit un PNG de 1200 × 630', async () => {
    const image = await sharp(await dessiner(getPage('/').vignette)).metadata();
    expect([image.format, image.width, image.height]).toEqual(['png', 1200, 630]);
  });
});
