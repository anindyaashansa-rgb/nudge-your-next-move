import { createFileRoute } from "@tanstack/react-router";
import { DemoEnd } from "@/components/nudge/demo-story";
export const Route = createFileRoute("/demo/end")({
  head: () => ({ meta: [{ title: "That’s Nudge — Nudge demo" }, { name: "description", content: "Finish the guided journey and explore fictional sample data." }, { property: "og:title", content: "That’s Nudge — Nudge demo" }, { property: "og:description", content: "Finish the guided journey and explore fictional sample data." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DemoEnd,
});
