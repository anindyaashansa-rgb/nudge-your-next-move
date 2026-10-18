import { createFileRoute } from "@tanstack/react-router";
import { DemoDecision } from "@/components/nudge/demo-story";
export const Route = createFileRoute("/demo/decision")({
  head: () => ({ meta: [{ title: "Keep this going? — Nudge demo" }, { name: "description", content: "Choose whether to follow up with a fictional connection." }, { property: "og:title", content: "Keep this going? — Nudge demo" }, { property: "og:description", content: "Choose whether to follow up with a fictional connection." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DemoDecision,
});
