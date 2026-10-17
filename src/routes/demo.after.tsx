import { createFileRoute } from "@tanstack/react-router";
import { DemoAfter } from "@/components/nudge/demo-story";
export const Route = createFileRoute("/demo/after")({
  head: () => ({ meta: [{ title: "Lena’s note — Nudge demo" }, { name: "description", content: "A fictional after-event note, with interest kept separate from promises." }, { property: "og:title", content: "Lena’s note — Nudge demo" }, { property: "og:description", content: "Remember the conversation without inventing a commitment." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DemoAfter,
});