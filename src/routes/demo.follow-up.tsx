import { createFileRoute } from "@tanstack/react-router";
import { DemoFollowUp } from "@/components/nudge/demo-story";
export const Route = createFileRoute("/demo/follow-up")({
  head: () => ({ meta: [{ title: "Follow-up draft — Nudge demo" }, { name: "description", content: "Review an editable fictional follow-up. Nothing is sent." }, { property: "og:title", content: "Follow-up draft — Nudge demo" }, { property: "og:description", content: "A natural follow-up grounded in Maya’s sample note." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DemoFollowUp,
});