import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ouvrir from 'next/dist/compiled/@next/font/dist/fontkit';
import sharp, { type OverlayOptions } from 'sharp';
import type { Vignette } from './pages';

/**
 * Images de partage, 1200 × 630, dessinées à la compilation.
 *
 * Le texte est tracé glyphe par glyphe avec la police des titres du site :
 * l'image est la même sur toutes les machines, sans police à installer. Les
 * couleurs sont celles de l'interface ; celle du parti n'est jamais utilisée.
 */

const L = 1200;
const H = 630;
const MARGE = 72;
const FOND = '#221d63';
const MIEL = '#ffc34d';
const PALE = '#d4d1ff';

const police = ouvrir(readFileSync(join(process.cwd(), 'app/polices/bricolage-latin.woff2')));

const nettoyer = (texte: string) => texte.replace(/[\u00a0\u202f]/g, ' ').replaceAll("'", '’');

function largeur(texte: string, corps: number): number {
  const avances = police.layout(nettoyer(texte)).positions;
  return (avances.reduce((s, p) => s + p.xAdvance, 0) * corps) / police.unitsPerEm;
}

function tracer(texte: string, x: number, y: number, corps: number, couleur: string): string {
  const { glyphs, positions } = police.layout(nettoyer(texte));
  const echelle = corps / police.unitsPerEm;
  let avance = 0;
  const traits = glyphs.map((glyphe, i) => {
    const trait =
      glyphe.id === 0 ? '' : `<path transform="translate(${avance} 0)" d="${glyphe.path.toSVG()}"/>`;
    avance += positions[i].xAdvance;
    return trait;
  });
  return `<g fill="${couleur}" transform="translate(${x} ${y}) scale(${echelle} ${-echelle})">${traits.join('')}</g>`;
}

/** Coupe aux espaces, sans jamais isoler une ponctuation haute. */
function couper(texte: string, corps: number, max: number): string[] {
  const mots = nettoyer(texte).replace(/ ([?!:;»])/g, '\u0001$1').replace(/« /g, '«\u0001').split(' ');
  const lignes: string[] = [];
  for (const mot of mots.map((m) => m.replaceAll('\u0001', ' '))) {
    const essai = lignes.length > 0 ? `${lignes.at(-1)} ${mot}` : mot;
    if (lignes.length > 0 && largeur(essai, corps) <= max) lignes[lignes.length - 1] = essai;
    else lignes.push(mot);
  }
  return lignes;
}

/** Resserre les lignes tant qu'il n'en faut pas une de plus : aucun mot seul en fin. */
function equilibrer(texte: string, corps: number, max: number, lignes: string[]): string[] {
  let retenues = lignes;
  for (let l = max - 24; l > max / 2; l -= 24) {
    const essai = couper(texte, corps, l);
    if (essai.length > lignes.length || essai.some((e) => largeur(e, corps) > l)) break;
    retenues = essai;
  }
  return retenues;
}

/** Le plus grand corps qui tient dans la largeur et le nombre de lignes. */
function ajuster(texte: string, corps: number[], max: number, lignesMax: number) {
  for (const c of corps) {
    const lignes = couper(texte, c, max);
    if (lignes.length <= lignesMax && lignes.every((l) => largeur(l, c) <= max)) {
      return { corps: c, lignes: equilibrer(texte, c, max, lignes) };
    }
  }
  const c = corps.at(-1)!;
  return { corps: c, lignes: couper(texte, c, max) };
}

const COMPTEURS = [
  ['favorable', '+', 'pour', '#d5eef1', '#0a5a66'],
  ['oppose', '−', 'contre', '#ffe5d1', '#8f3a00'],
  ['nuance', '±', 'entre les deux', '#e4e3f1', '#4d4a72'],
] as const;

export async function dessiner(vignette: Vignette): Promise<Buffer> {
  const { portrait, avis } = vignette;
  const COTE = 380;
  const max = portrait ? L - 2 * MARGE - COTE - 56 : L - 2 * MARGE;

  const traits: string[] = [tracer(vignette.etiquette, MARGE, 112, 30, MIEL)];

  const titre = ajuster(vignette.titre, portrait ? [88, 76, 66, 58] : [84, 74, 64, 56], max, 3);
  let y = 112 + 36 + titre.corps * 0.9;
  for (const ligne of titre.lignes) {
    traits.push(tracer(ligne, MARGE, y, titre.corps, '#ffffff'));
    y += titre.corps * 1.06;
  }

  y += 4;
  for (const texte of vignette.lignes) {
    const bloc = ajuster(texte, [36, 32, 28], max, 2);
    for (const ligne of bloc.lignes) {
      traits.push(tracer(ligne, MARGE, y, bloc.corps, PALE));
      y += bloc.corps * 1.35;
    }
  }

  if (avis) {
    let x = MARGE;
    for (const [cle, signe, libelle, fond, encre] of COMPTEURS) {
      if (avis[cle] === 0) continue;
      const nombre = `${signe} ${avis[cle]}`;
      const l = largeur(nombre, 56) + 14 + largeur(libelle, 32) + 56;
      traits.push(`<rect x="${x}" y="408" width="${l}" height="92" rx="46" fill="${fond}"/>`);
      traits.push(tracer(nombre, x + 28, 473, 56, encre));
      traits.push(tracer(libelle, x + 28 + largeur(nombre, 56) + 14, 471, 32, encre));
      x += l + 20;
    }
  }

  traits.push(`<rect x="${MARGE}" y="548" width="56" height="6" rx="3" fill="${MIEL}"/>`);
  traits.push(tracer('presidentielle2027.github.io', MARGE, 592, 26, '#ffffff'));

  const xPortrait = L - MARGE - COTE;
  const yPortrait = 92;
  if (portrait) {
    if (portrait.fichier === null) {
      traits.push(
        `<rect x="${xPortrait}" y="${yPortrait}" width="${COTE}" height="${COTE}" rx="40" fill="#3b349c"/>`,
        tracer(
          portrait.initiales,
          xPortrait + (COTE - largeur(portrait.initiales, 130)) / 2,
          yPortrait + COTE / 2 + 46,
          130,
          '#ffffff',
        ),
      );
    }
    if (portrait.credit) {
      const credit = ajuster(portrait.credit, [17, 15, 13], COTE, 3);
      credit.lignes.forEach((ligne, i) =>
        traits.push(tracer(ligne, xPortrait, yPortrait + COTE + 32 + i * credit.corps * 1.4, credit.corps, PALE)),
      );
    }
  }

  const fond = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}"><rect width="${L}" height="${H}" fill="${FOND}"/>${traits.join('')}</svg>`,
  );
  const calques: OverlayOptions[] = [];
  if (portrait?.fichier) {
    const masque = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${COTE}" height="${COTE}"><rect width="${COTE}" height="${COTE}" rx="40"/></svg>`,
    );
    calques.push({
      input: await sharp(join(process.cwd(), 'public/photos', portrait.fichier))
        .resize(COTE, COTE, { fit: 'cover' })
        .composite([{ input: masque, blend: 'dest-in' }])
        .png()
        .toBuffer(),
      left: xPortrait,
      top: yPortrait,
    });
  }
  return sharp(fond).composite(calques).png({ palette: true, quality: 90 }).toBuffer();
}
