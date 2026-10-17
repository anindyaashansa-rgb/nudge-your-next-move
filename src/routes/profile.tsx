import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { Card, GhostButton, Shell, Wordmark } from "@/components/nudge/ui";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile & settings — Nudge" },
      { name: "description", content: "Your Nudge profile, theme and demo data." },
      { property: "og:title", content: "Profile & settings — Nudge" },
      { property: "og:description", content: "Your Nudge profile, theme and demo data." },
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
      <h1 className="mt-8 font-display text-3xl">Profile</h1>
      {isDemo && <p className="mt-2 text-sm text-muted-foreground">Fictional sample profile</p>}
      {isDemo && <section className="mt-5"><h2 className="font-display text-2xl">Meet Maya</h2><p className="mt-2 text-[15px] text-muted-foreground">Product professional building her network in Warsaw</p><GhostButton className="mt-4" onClick={() => void nav({ to: "/demo" })}>Back to Maya’s event</GhostButton></section>}
      {profile && !isDemo && (
        <Card className="mt-5 space-y-3">
          {[["Where you are", profile.stage], ["Field", profile.industry], ["Exploring", profile.exploring], ["Goal", profile.goal], ["Challenges", profile.challenges?.join("; ")], ["Location", profile.location], ["How events feel", profile.feeling], ["Your line", profile.intro]].filter(([, value]) => value).map(([k, v]) => (
            <div key={k}><p className="text-xs uppercase tracking-wider text-muted-foreground">{k}</p><p className="text-[15px]">{v}</p></div>
          ))}
          {!isDemo && <Link to="/onboarding" className="inline-block pt-1 text-sm font-medium text-primary">Edit profile</Link>}
        </Card>
      )}
      <Link to="/say" className="mt-3 flex items-center justify-between rounded-3xl border border-border bg-card p-5">
        <span className="font-medium">Say it naturally</span><ArrowRight className="h-4 w-4 text-muted-foreground" />
      </Link>
      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Settings</h2>
      <div className="mt-3 space-y-2.5">
        <GhostButton onClick={toggle} className="flex items-center justify-between">
          <span>{dark ? "Dark mode" : "Light mode"}</span>{dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </GhostButton>
        <GhostButton onClick={loadDemo}>{isDemo ? "Restart demo" : "Try the demo"}</GhostButton>
        {!isDemo && <GhostButton onClick={() => { if (confirm("Reset all Nudge data?")) { actions.reset(); nav({ to: "/" }); } }} className="text-destructive">Reset Nudge data</GhostButton>}
      </div>
    </Shell>
  );
}
