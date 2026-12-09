import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Spark classic Hosting: fully static export only (no SSR / App Hosting).
  output: "export",
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
