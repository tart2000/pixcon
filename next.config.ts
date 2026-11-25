import type { NextConfig } from "next";

export default function config(): NextConfig {
  return {
    // Native addon rendering the merch print files; load it from node_modules instead of bundling it.
    serverExternalPackages: ["@resvg/resvg-js"],
    // Read from disk by the icons' share images: ship them with that function.
    outputFileTracingIncludes: { "/icons/[name]/opengraph-image": ["./src/assets/*.ttf", "./src/app/icon.svg"] },
  };
}
