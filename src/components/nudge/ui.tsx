import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { CalendarDays, Check, ClipboardList, Compass, Copy, NotebookPen, UserCircle, Volume2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { actions, useNudge } from "@/lib/nudge/store";

export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("font-display text-2xl tracking-tight text-foreground", className)}>Nudge<span className="text-primary">.</span></span>;
}

export function Shell({ children, nav = true, className }: { children: ReactNode; nav?: boolean; className?: string }) {
  return (
    <div className={cn("min-h-screen bg-background text-foreground", className)}>
      <div className={cn("mx-auto flex min-h-screen max-w-md flex-col px-5 pt-6", nav ? "pb-28" : "pb-8")}><DemoBanner />{children}</div>
      {nav && <BottomNav />}
    </div>
  );
}

export function DemoBanner() {
  const { isDemo } = useNudge();
  const navigate = useNavigate();
  if (!isDemo) return null;
  return <div className="sticky top-0 z-30 mb-5 flex items-center justify-between gap-3 border-b border-border bg-background py-3">
    <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">Demo · Sample data</span>
    <GhostButton className="w-auto border-0 bg-transparent px-2 py-2 text-xs text-muted-foreground" onClick={() => { actions.exitDemo(); void navigate({ to: "/" }); }}>Exit demo</GhostButton>
  </div>;
}

export function ProfileLink() {
  return <Link to="/profile" aria-label="Profile" title="Profile" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><UserCircle aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} /></Link>;
}

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { events, activeEventId } = useNudge();
  const latest = events.find((e) => e.id === activeEventId) ?? events[0];
  const items = [
    { to: "/", label: "Events", icon: CalendarDays, match: (p: string) => p === "/" },
    latest
      ? { to: `/prep/${latest.id}`, label: "Prep", icon: ClipboardList, match: (p: string) => p.startsWith("/prep") }
      : { to: "/events/new", label: "Prep", icon: ClipboardList, match: (p: string) => p.startsWith("/events") },
    latest
      ? { to: `/room/${latest.id}`, label: "Nudge", icon: Compass, match: (p: string) => p.startsWith("/room") }
      : { to: "/events/new", label: "Nudge", icon: Compass, match: () => false },
    { to: "/conversations", label: "Conversations", icon: NotebookPen, match: (p: string) => p.startsWith("/conversations") },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/90 backdrop-blur">
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 pb-[env(safe-area-inset-bottom)]">
        {items.map((it) => {
          const active = it.match(path);
          return (
            <Link key={it.label} to={it.to} aria-current={active ? "page" : undefined} className={cn("flex min-h-11 min-w-0 flex-col items-center gap-1 whitespace-nowrap py-3 text-[11px] font-medium transition-colors", active ? "text-primary" : "text-muted-foreground")}>
              <it.icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function OptionButton({ selected, onClick, children, showCheck = false, multiple = false }: { selected?: boolean; onClick: () => void; children: ReactNode; showCheck?: boolean; multiple?: boolean }) {
  return (
    <button
      onClick={onClick}
      role={showCheck ? (multiple ? "checkbox" : "radio") : undefined}
      aria-checked={showCheck ? !!selected : undefined}
      className={cn(
        "w-full rounded-2xl border px-5 py-4 text-left text-[15px] leading-snug transition-all active:scale-[0.98]",
        showCheck && "flex items-center justify-between gap-3",
        selected ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card hover:border-primary/40",
      )}
    >
      {showCheck ? <><span className="min-w-0 flex-1">{children}</span><span className="flex h-5 w-5 shrink-0 items-center justify-center">{selected && <Check aria-hidden="true" className="h-5 w-5 text-primary" />}</span></> : children}
    </button>
  );
}

export function Chip({ selected, onClick, children }: { selected?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-2.5 text-sm transition-all active:scale-95",
        selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40",
      )}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({ className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={cn(
        "w-full rounded-2xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground shadow-soft transition-all active:scale-[0.98] disabled:opacity-40",
        className,
      )}
    />
  );
}

export function GhostButton({ className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={cn("w-full rounded-2xl border border-border bg-card px-6 py-3.5 text-[15px] font-medium transition-all active:scale-[0.98]", className)}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("animate-rise rounded-3xl border border-border bg-card p-5 shadow-soft", className)}>{children}</div>;
}

export function CardLabel({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">{children}</p>;
}

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      aria-label="Copy"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted"
    >
      {done ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}

export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.9;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang.startsWith("en") && /natural|google|samantha|karen/i.test(x.name)) ?? voices.find((x) => x.lang.startsWith("en"));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

export function SpeakButton({ text }: { text: string }) {
  return (
    <button
      aria-label="Listen"
      onClick={() => speak(text)}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted"
    >
      <Volume2 className="h-4 w-4" />
    </button>
  );
}

export function Phrase({ text, quiet }: { text: string; quiet?: boolean }) {
  return (
    <div className={cn("flex items-start gap-1 rounded-2xl px-4 py-3", quiet ? "bg-muted/60" : "bg-muted")}>
      <p className="flex-1 pt-2 text-[15px] leading-snug">“{text}”</p>
      <SpeakButton text={text} />
    </div>
  );
}

export function PrepLine({ text, quiet }: { text: string; quiet?: boolean }) {
  return (
    <div className={cn("flex items-start gap-1 rounded-2xl px-4 py-3", quiet ? "bg-muted/60" : "bg-muted")}>
      <p className="flex-1 pt-2 text-[15px] leading-snug">“{text}”</p>
      <CopyButton text={text} />
    </div>
  );
}
