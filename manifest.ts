import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AI Study Tutor",
    short_name: "Study Tutor",
    description: "Personalised multimodal AI study tutor for your private study group.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#F7F3EB",
    theme_color: "#3E4C6B",
    orientation: "any",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
