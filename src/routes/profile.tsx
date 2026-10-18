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
      <h1 className="mt-6 font-display text-3xl">Profile</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">This is the context Nudge uses to personalise your prep and in-room suggestions.</p>
      {isDemo && <p className="mt-2 text-xs text-muted-foreground">Fictional sample profile</p>}
      {profile && <>
        {[
          { title: "Professional context", rows: [["Professional situation", profile.stage], ["Field", profile.industry], ["Industry or specialty", profile.specialty]] },
          { title: "Networking", rows: [["Networking goal", profile.goal], ["Focus", profile.challenges?.map(challengeDisplay).join(" · ")], ["Building your network in", profile.location], ["Network here", profile.placeTenure]] },
        ].map(({title, rows}) => <section key={title} className="mt-6">
          <h2 className="border-b border-border pb-2 text-base font-semibold">{title}</h2>
          <dl className="mt-3 space-y-3">{rows.filter(([, value]) => value?.trim()).map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-[15px] leading-snug">{value}</dd></div>)}</dl>
        </section>)}
        <Link to="/onboarding" search={{ edit: true }} className="mt-5 flex min-h-11 items-center justify-center rounded-2xl border border-border bg-card px-5 py-3 text-sm font-medium text-primary">Edit profile</Link>
      </>}
      <h2 className="mt-7 border-b border-border pb-2 text-base font-semibold">Settings</h2>
      <section className="mt-4"><h3 className="text-xs text-muted-foreground">Appearance</h3>
        <GhostButton onClick={toggle} className="mt-1 flex items-center justify-between border-0 bg-transparent px-0 text-sm text-foreground">
          <span>{dark ? "Dark mode" : "Light mode"}</span>{dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </GhostButton>
      </section>
      <section className="mt-3 border-t border-border pt-3"><h3 className="text-xs text-muted-foreground">Demo</h3><GhostButton onClick={loadDemo} className="mt-1 border-0 bg-transparent px-0 text-left text-sm text-foreground">{isDemo ? "Restart demo" : "Try the demo"}</GhostButton></section>
      {!isDemo && <section className="mt-3 border-t border-border pt-3"><h3 className="text-xs text-muted-foreground">Data</h3><GhostButton onClick={() => { if (confirm("Reset Nudge data? This removes your profile, saved events, saved conversations and local Nudge data from this browser. This cannot be undone.")) { actions.reset(); void nav({ to: "/" }); } }} className="mt-1 border-0 bg-transparent px-0 text-left text-sm text-destructive">Reset Nudge data</GhostButton></section>}
    </Shell>
  );
}
