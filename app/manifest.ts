import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mileage Tracker Pro",
    short_name: "Mileage Tracker",
    description: "Track your business mileage and expenses",
    start_url: "/tracker",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f7f5",
    theme_color: "#ffffff",
    icons: [
      {
        src: "/road-mark-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/road-mark-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/road-mark-180.png",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
  }
}
