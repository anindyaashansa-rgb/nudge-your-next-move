import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { GhostButton, Shell, Wordmark } from "@/components/nudge/ui";

import { challengeDisplay } from "@/lib/nudge/content";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile & settings — Nudge" },
      { name: "description", content: "Review the context Nudge uses to personalise your prep and in-room suggestions." },
      { property: "og:title", content: "Profile & settings — Nudge" },
      { property: "og:description", content: "Review the context Nudge uses to personalise your prep and in-room suggestions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { profile, isDemo } = useNudge();
  const nav = useNavigate();
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const n = !dark;
    setDark(n);
    document.documentElement.classList.toggle("dark", n);
    localStorage.setItem("nudge.theme", n ? "dark" : "light");
  };

  const loadDemo = () => {
    actions.startDemo();
    void nav({ to: "/demo" });
  };

  return (
    <Shell>
      <Wordmark />
      <h1 className="mt-4 font-display text-3xl">Profile</h1>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Context Nudge uses to personalise your experience.</p>
      {isDemo && <p className="mt-2 text-xs text-muted-foreground">Fictional sample profile</p>}
      {profile && <>
        {[
          { title: "Professional", rows: [["Situation", profile.stage], ["Field", profile.industry], ["Specialty", profile.specialty]] },
          { title: "Networking", rows: [["Goal", profile.goal], ["Focus", profile.challenges?.map(challengeDisplay).join(" · ")], ["Location", profile.location], ["Network here", profile.placeTenure]] },
        ].map(({title, rows}) => <section key={title} className="mt-4">
          <h2 className="border-b border-border pb-1.5 text-base font-semibold">{title}</h2>
          <dl className="mt-1">{rows.filter(([, value]) => value?.trim()).map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-baseline gap-x-3 py-1.5"><dt className="min-w-0 break-words text-sm leading-snug text-muted-foreground">{label}</dt><dd className="min-w-0 break-words text-[15px] leading-snug">{value}</dd></div>)}</dl>
        </section>)}
        <Link to="/onboarding" search={{ edit: true }} className="mt-2 flex min-h-11 items-center justify-center rounded-2xl border border-border bg-card px-4 py-2 text-sm font-medium text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">Edit profile</Link>
      </>}
      <section className="mt-4">
        <h2 className="border-b border-border pb-1.5 text-base font-semibold">Settings</h2>
        <GhostButton aria-label={dark ? "Dark mode" : "Light mode"} onClick={toggle} className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 rounded-none border-0 bg-transparent px-0 py-2 text-left text-sm font-normal text-foreground">
          <span className="min-w-0 text-muted-foreground">Appearance</span><span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><span className="min-w-0 break-words">{dark ? "Dark mode" : "Light mode"}</span>{dark ? <Moon aria-hidden="true" className="h-4 w-4 shrink-0" /> : <Sun aria-hidden="true" className="h-4 w-4 shrink-0" />}</span>
        </GhostButton>
        <GhostButton aria-label={isDemo ? "Restart demo" : "Try the demo"} onClick={loadDemo} className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 rounded-none border-0 border-t border-border bg-transparent px-0 py-2 text-left text-sm font-normal text-foreground"><span className="min-w-0 text-muted-foreground">Demo</span><span className="min-w-0 break-words">{isDemo ? "Restart demo" : "Try the demo"}</span></GhostButton>
        {!isDemo && <GhostButton aria-label="Reset Nudge data" onClick={() => { if (confirm("Reset Nudge data? This removes your profile, saved events, saved conversations and local Nudge data from this browser. This cannot be undone.")) { actions.reset(); void nav({ to: "/" }); } }} className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 rounded-none border-0 border-t border-border bg-transparent px-0 py-2 text-left text-sm font-normal text-destructive"><span className="min-w-0 text-muted-foreground">Data</span><span className="min-w-0 break-words">Reset Nudge data</span></GhostButton>}
      </section>
    </Shell>
  );
}
