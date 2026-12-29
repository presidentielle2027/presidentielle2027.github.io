import { dessiner } from '@/lib/image-partage';
import { getPage } from '@/lib/pages';

/** Adresse d'origine de l'image, encore citée par les pages de redirection. */
export const dynamic = 'force-static';

export async function GET() {
  return new Response(new Uint8Array(await dessiner(getPage('/').vignette)), {
    headers: { 'Content-Type': 'image/png' },
  });
}
