/** Lecteur de polices fourni avec Next, qui s'en sert pour `next/font`. */
declare module 'next/dist/compiled/@next/font/dist/fontkit' {
  interface Police {
    unitsPerEm: number;
    layout(texte: string): {
      glyphs: { id: number; path: { toSVG(): string } }[];
      positions: { xAdvance: number }[];
    };
  }
  const ouvrir: (contenu: Buffer) => Police;
  export default ouvrir;
}
