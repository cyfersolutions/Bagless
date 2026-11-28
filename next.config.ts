import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins:[
    "192.168.18.110"
  ],
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Story videos rarely change, so browsers and the CDN may keep them for a day, and use an old copy
  // for up to a week while fetching a new one. Rename a file to publish a changed video straight away.
  async headers() {
    return [
      {
        source: "/videos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
  turbopack: {
    // Pin the root to this folder so a stray postcss/tailwind config in a parent folder (D:\) is not picked up.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
