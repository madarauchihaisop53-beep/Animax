import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standard fetch-caching semantics (explicit `next: { revalidate }` per fetch).
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Anikoto catalogue artwork: posters on their CDN, banners via AniList CDN.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.anipixcdn.co",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "s4.anilist.co",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "img.anili.st",
        pathname: "/**",
      },
    ],
    // Smart TV browsers are slow at decoding huge images; keep sizes sane.
    deviceSizes: [360, 480, 640, 750, 828, 1080, 1280],
    imageSizes: [92, 154, 185, 300, 342, 500, 780],
  },
};

export default nextConfig;
