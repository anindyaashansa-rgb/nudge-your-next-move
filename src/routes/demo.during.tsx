import { createFileRoute } from "@tanstack/react-router";
import { DemoDuring } from "@/components/nudge/demo-story";
export const Route = createFileRoute("/demo/during")({
  head: () => ({ meta: [{ title: "Maya arrives — Nudge demo" }, { name: "description", content: "A sample moment before using Nudge at the event." }, { property: "og:title", content: "Maya arrives — Nudge demo" }, { property: "og:description", content: "A sample moment before using Nudge at the event." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DemoDuring,
});
