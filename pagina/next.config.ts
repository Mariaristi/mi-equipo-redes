import type { NextConfig } from "next";

// El panel sale como archivos sueltos (HTML, CSS y JS): los sirve server/index.mjs en tu computador.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  turbopack: {
    // Solo esta carpeta: afuera están la base y los videos del panel.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
