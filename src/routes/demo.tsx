import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { actions, useNudge } from "@/lib/nudge/store";
import { GhostButton, PrimaryButton, Shell } from "@/components/nudge/ui";

export const Route = createFileRoute("/demo")({ component: DemoLayout });

function DemoLayout() {
  const { isDemo, hydrated } = useNudge();
  const nav = useNavigate();
  if (!hydrated) return <Shell nav={false}><span /></Shell>;
  return <Shell nav={false}>{isDemo ? <Outlet /> : <>
    <h1 className="font-display text-3xl">Try Nudge with Maya</h1>
    <p className="mt-3 text-muted-foreground">No sign-up · Uses fictional sample data</p>
    <PrimaryButton className="mt-6" onClick={() => { actions.startDemo(); void nav({ to: "/demo" }); }}>Try the demo</PrimaryButton>
    <GhostButton className="mt-3" onClick={() => void nav({ to: "/" })}>Back to Nudge</GhostButton>
  </>}</Shell>;
}