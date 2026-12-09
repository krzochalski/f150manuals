/** @type {import("@serwist/cli").BuildOptions} */
export default {
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  globDirectory: "out",
  globPatterns: ["**/*.{js,css,html,ico,png,webp,json,webmanifest,txt}"],
  globIgnores: [
    "**/node_modules/**",
    "**/content/pages/**",
    "**/content/pdfs/**",
    "sw.js",
    "sw.js.map",
  ],
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
  additionalPrecacheEntries: [
    { url: "/", revision: null },
    { url: "/offline", revision: null },
    { url: "/manifest.webmanifest", revision: null },
    { url: "/content/manual.json", revision: null },
    { url: "/content/search-index.json", revision: null },
    { url: "/content/quick-ref.json", revision: null },
    { url: "/content/towing.json", revision: null },
    { url: "/content/warning-lights.json", revision: null },
    { url: "/content/vehicle.json", revision: null },
  ],
  injectionPoint: "self.__SW_MANIFEST",
};