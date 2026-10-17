import { createFileRoute } from "@tanstack/react-router";
import { DemoNextTime } from "@/components/nudge/demo-story";
export const Route = createFileRoute("/demo/next-time")({
  head: () => ({ meta: [{ title: "For next time — Nudge demo" }, { name: "description", content: "Approve a fictional reflection for Maya’s next networking event." }, { property: "og:title", content: "For next time — Nudge demo" }, { property: "og:description", content: "Keep what worked, without personality labels." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DemoNextTime,
});