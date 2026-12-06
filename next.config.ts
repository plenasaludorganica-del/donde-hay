import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // van acá y no en netlify.toml: Netlify aplica sus [[headers]] solo a los archivos estáticos,
  // no a las páginas que arma Next
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          // la ubicación la usan el buscador y el mapa de /sumate
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // el CSS va dentro del HTML: en celulares con mala señal se pinta sin esperar otro pedido
  experimental: { inlineCss: true },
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
