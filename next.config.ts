import type { NextConfig } from 'next';

/**
 * GitHub Pages sert un dépôt de projet depuis un sous-chemin
 * (`/nom-du-depot/`). La variable permet de construire pour ce sous-chemin
 * sans changer le comportement en local, où le site reste à la racine.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const LECTEUR_POLICE = 'next/dist/compiled/@next/font/dist/fontkit';

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath || undefined,
  // Le lecteur de polices des images de partage est déjà empaqueté : passé une
  // seconde fois dans webpack, il ne fonctionne plus. Il est chargé tel quel.
  webpack: (config, { isServer }) => {
    if (isServer) config.externals.push({ [LECTEUR_POLICE]: `commonjs ${LECTEUR_POLICE}` });
    return config;
  },
};

export default nextConfig;
