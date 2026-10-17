import { createFileRoute, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { INTENTS } from "@/lib/nudge/content";
import { Chip, Phrase, Shell } from "@/components/nudge/ui";

export const Route = createFileRoute("/say")({
  head: () => ({
    meta: [
      { title: "Say it naturally — Nudge" },
      { name: "description", content: "Natural, polite phrases for networking, with audio you can listen to quietly." },
      { property: "og:title", content: "Say it naturally — Nudge" },
      { property: "og:description", content: "Natural, polite phrases for networking, with audio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Say,
});

function Say() {
  const router = useRouter();
  const [sel, setSel] = useState(INTENTS[0]!.id);
  const intent = INTENTS.find((i) => i.id === sel)!;
  return (
    <Shell>
      <button onClick={() => router.history.back()} className="-ml-2 self-start rounded-full p-2" aria-label="Back"><ArrowLeft className="h-5 w-5" /></button>
      <h1 className="mt-2 font-display text-3xl">Say it naturally</h1>
      <p className="mt-1 text-muted-foreground">Pick what you want to do. Tap the speaker to listen quietly.</p>
      <div className="mt-6 flex flex-col gap-2">
        {INTENTS.map((i) => <Chip key={i.id} selected={sel === i.id} onClick={() => setSel(i.id)}>{i.label}</Chip>)}
      </div>
      <div key={sel} className="animate-rise mt-6 space-y-2">
        {intent.phrases.map((p) => <Phrase key={p} text={p} />)}
      </div>
    </Shell>
  );
}
