import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel memakai output standar. Image Docker self-hosted memakai standalone.
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, max-age=0",
          },
        ],
      },
    ];
  },
};

export default nextConfig;