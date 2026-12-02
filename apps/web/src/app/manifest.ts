import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UangRumah — Keuangan Keluarga",
    short_name: "UangRumah",
    description:
      "Catat dan rencanakan keuangan rumah tangga dengan elegan, praktis, dan tersinkron.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f8f4",
    theme_color: "#0a4230",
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