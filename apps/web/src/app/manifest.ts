import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UangRumah — Keuangan Keluarga",
    short_name: "UangRumah",
    description:
      "Catat dan rencanakan keuangan rumah tangga dengan sederhana, privat, dan siap di-self-host.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7f4",
    theme_color: "#176b4b",
    categories: ["finance", "productivity"],
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}