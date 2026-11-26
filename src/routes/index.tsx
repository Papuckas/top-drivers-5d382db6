import { createFileRoute } from "@tanstack/react-router";
import App from "@/game/App";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Top Drivers — Taktické automobilové preteky" },
      { name: "description", content: "Zbieraj autá, otváraj balíčky a vyhrávaj taktické preteky v kampani aj náhodných závodoch." },
      { property: "og:title", content: "Top Drivers — Taktické automobilové preteky" },
      { property: "og:description", content: "Zbieraj autá, otváraj balíčky a vyhrávaj taktické preteky." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});
