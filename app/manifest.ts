import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Homeseed", short_name: "Homeseed", description: "Tu plan de homeschool, semana a semana.", lang: "es",
    start_url: "/hoy", display: "standalone", background_color: "#f6f8f7", theme_color: "#f6f8f7",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }, { src: "/apple-icon", sizes: "180x180", type: "image/png" }],
  };
}
