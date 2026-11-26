import { createFileRoute } from "@tanstack/react-router";
import App from "@/game/App";

// The game keeps its own screen paths (/mainmenu.php, /garage.php, ...);
// every path renders the game, which picks the screen from the URL.
export const Route = createFileRoute("/$")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Top Drivers — Hra" },
      { name: "description", content: "Garáž, obchod, kampaň a náhodné závody v Top Drivers." },
      { property: "og:title", content: "Top Drivers — Hra" },
      { property: "og:description", content: "Garáž, obchod, kampaň a náhodné závody v Top Drivers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});
