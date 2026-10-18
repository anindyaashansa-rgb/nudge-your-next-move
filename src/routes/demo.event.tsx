import { createFileRoute } from "@tanstack/react-router";
import { DemoEvent } from "@/components/nudge/demo-story";
export const Route = createFileRoute("/demo/event")({
  head: () => ({ meta: [{ title: "Maya’s event — Nudge demo" }, { name: "description", content: "A fictional Product & AI Community Night in Warsaw." }, { property: "og:title", content: "Maya’s event — Nudge demo" }, { property: "og:description", content: "A fictional Product & AI Community Night in Warsaw." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DemoEvent,
});
