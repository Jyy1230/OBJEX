import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permit this Cloud preview and local loopback checks to load dev resources.
  allowedDevOrigins: [
    "127.0.0.1",
    "d61b5b7ed2548191b29e85aa206078c8--3000--preview.chatgpt.site",
  ],
  async headers() {
    return [
      {
        source: "/models/catalogue/:version/:asset.glb",
        headers: [{ key: "Content-Type", value: "model/gltf-binary" }],
      },
      {
        source: "/models/catalogue/:version/:asset.usdz",
        headers: [{ key: "Content-Type", value: "model/vnd.usdz+zip" }],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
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
