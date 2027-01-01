/** Identifiant d'une vidéo, depuis une adresse « watch?v= » ou « /shorts/ ». */
export function idYoutube(url: string): string | null {
  const { pathname, searchParams } = new URL(url);
  const id = searchParams.get('v') ?? pathname.match(/^\/shorts\/([^/]+)/)?.[1] ?? '';
  return /^[\w-]{11}$/.test(id) ? id : null;
}
