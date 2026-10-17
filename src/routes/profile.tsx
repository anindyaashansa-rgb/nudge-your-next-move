import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { PRESETS, fallbackPrep } from "@/lib/nudge/content";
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
  const { profile } = useNudge();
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
    const p = profile ?? { stage: "International student", industry: "Tech / Software", goal: "Meet peers in similar roles", feeling: "I find it hard to start conversations", intro: "I'm studying data science and I'm curious about climate tech." };
    actions.setProfile(p);
    PRESETS.slice(0, 2).forEach((pr, i) => {
      const id = actions.addEvent({ ...pr, target: i === 0 ? "Have 1 real conversation" : "Have 2–3 conversations" });
      actions.updateEvent(id, { prep: fallbackPrep(p, pr.type) });
    });
    nav({ to: "/" });
  };

  return (
    <Shell>
      <Wordmark />
      <h1 className="mt-8 font-display text-3xl">Profile</h1>
      {profile && (
        <Card className="mt-5 space-y-3">
          {[["Where you are", profile.stage], ["Field", profile.industry], ["Goal", profile.goal], ["How events feel", profile.feeling], ["Your line", `“${profile.intro}”`]].map(([k, v]) => (
            <div key={k}><p className="text-xs uppercase tracking-wider text-muted-foreground">{k}</p><p className="text-[15px]">{v}</p></div>
          ))}
          <Link to="/onboarding" className="inline-block pt-1 text-sm font-medium text-primary">Edit profile</Link>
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
        <GhostButton onClick={loadDemo}>Load demo events</GhostButton>
        <GhostButton onClick={() => { if (confirm("Reset all Nudge data?")) { actions.reset(); nav({ to: "/" }); } }} className="text-destructive">Reset demo data</GhostButton>
      </div>
    </Shell>
  );
}
