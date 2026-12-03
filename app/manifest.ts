import type { MetadataRoute } from "next";

/** Web app manifest — makes CareerCommand installable as a PWA. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CareerCommand",
    short_name: "CareerCommand",
    description:
      "Your personal career command center — dual-track resumes, application tracker, interview prep and certifications.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0e0d",
    theme_color: "#0b0e0d",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      // Full-bleed Pine squares with the Mark (rendered from icon.svg's arcs);
      // the platform applies its own rounded mask, so no transparent corners.
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
