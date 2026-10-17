import { createFileRoute } from "@tanstack/react-router";
import { DemoEntry } from "@/components/nudge/demo-story";
export const Route = createFileRoute("/demo/")({
  head: () => ({ meta: [{ title: "Meet Maya — Nudge demo" }, { name: "description", content: "Meet a fictional product professional networking in Warsaw." }, { property: "og:title", content: "Meet Maya — Nudge demo" }, { property: "og:description", content: "Experience Nudge with Maya and a fictional community event." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DemoEntry,
});