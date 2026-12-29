import { dessiner } from '@/lib/image-partage';
import { nomImage, pages } from '@/lib/pages';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return pages.map((page) => ({ image: nomImage(page.chemin) }));
}

export async function GET(_: Request, { params }: { params: Promise<{ image: string }> }) {
  const { image } = await params;
  const page = pages.find((p) => nomImage(p.chemin) === image);
  if (!page) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(await dessiner(page.vignette)), {
    headers: { 'Content-Type': 'image/png' },
  });
}
