
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "VACANT RENTALS",
    short_name: "VACANT",
    description:
      "Discover vacant rental houses across Kenya. Search, compare and connect with property owners.",

    start_url: "/",
    scope: "/",

    display: "standalone",
    display_override: ["standalone"],

    background_color: "#F7F9F7",
    theme_color: "#102D23",

    orientation: "portrait",
    categories: ["lifestyle", "business"],

    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
