import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Decide India",
    short_name: "Decide India",
    description: "Your City. Your Voice. Your Budget.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#131416",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
