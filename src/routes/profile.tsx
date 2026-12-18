import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Download, Moon, Share2, Sun, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { GhostButton, PrimaryButton, Shell, Wordmark } from "@/components/nudge/ui";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { challengeDisplay } from "@/lib/nudge/content";
import { localToday } from "@/lib/nudge/relationship-follow-up";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile & settings — Nudge" },
      { name: "description", content: "Review your profile context, appearance, local backup and privacy controls." },
      { property: "og:title", content: "Profile & settings — Nudge" },
      { property: "og:description", content: "Review your profile context, appearance, local backup and privacy controls." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { profile, events, people, isDemo } = useNudge();
  const nav = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dark, setDark] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState("");
  const [exportStatus, setExportStatus] = useState("");
  const [exportIsError, setExportIsError] = useState(false);
  const [pendingRestoreJson, setPendingRestoreJson] = useState<string | null>(null);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const n = !dark;
    setDark(n);
    document.documentElement.classList.toggle("dark", n);
    try {
      localStorage.setItem("nudge.theme", n ? "dark" : "light");
    } catch {
      /* theme still applies for current session */
    }
  };

  const loadDemo = () => {
    actions.startDemo();
    void nav({ to: "/demo" });
  };

  const exportBackup = () => {
    setExportStatus("");
    setExportIsError(false);
    try {
      const raw = localStorage.getItem("nudge.v1") ?? JSON.stringify({ profile: null, events: [], activeEventId: null });
      const blob = new Blob([JSON.stringify(JSON.parse(raw), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `nudge-backup-${localToday()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setExportStatus("Backup downloaded to your device.");
    } catch {
      setExportIsError(true);
      setExportStatus("Couldn’t download backup in this browser.");
    }
  };

  const shareBackupToDevice = async () => {
    setExportStatus("");
    setExportIsError(false);
    try {
      const raw = localStorage.getItem("nudge.v1") ?? JSON.stringify({ profile: null, events: [], activeEventId: null });
      const formatted = JSON.stringify(JSON.parse(raw), null, 2);
      const filename = `nudge-backup-${localToday()}.json`;
      const file = new File([formatted], filename, { type: "application/json" });
      const navWithShare = typeof navigator !== "undefined" ? navigator : undefined;
      if (
        navWithShare &&
        typeof navWithShare.share === "function" &&
        (typeof navWithShare.canShare !== "function" || navWithShare.canShare({ files: [file] }))
      ) {
        await navWithShare.share({
          title: "Nudge backup",
          text: "Restore this backup file in Nudge → Profile on your other device.",
          files: [file],
        });
        setExportStatus("Backup shared. Open Nudge → Profile → Restore on your other device.");
        return;
      }
      exportBackup();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      exportBackup();
    }
  };

  const applyRestore = (rawJson: string) => {
    const res = actions.restoreBackup(rawJson);
    setPendingRestoreJson(null);
    if (res.ok) {
      setExportIsError(false);
      setExportStatus(
        `Backup restored (${res.peopleCount} ${res.peopleCount === 1 ? "person" : "people"}, ${res.eventsCount} ${res.eventsCount === 1 ? "event" : "events"}).`,
      );
    } else {
      setExportIsError(true);
      setExportStatus(res.error);
    }
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    setExportStatus("");
    setExportIsError(false);
    try {
      const text = await file.text();
      // Validate structure early before asking to overwrite existing data
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || !Array.isArray(parsed.events)) {
        setExportIsError(true);
        setExportStatus("This file doesn’t look like a valid Nudge backup.");
        return;
      }
      const hasExistingData = Boolean(profile || events.length > 0 || (people?.length ?? 0) > 0);
      if (hasExistingData) {
        setPendingRestoreJson(text);
      } else {
        applyRestore(text);
      }
    } catch {
      setExportIsError(true);
      setExportStatus("Couldn’t read this file. Choose a JSON backup exported from Nudge.");
    }
  };

  return (
    <Shell>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
            else void nav({ to: "/" });
          }}
          className="inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back
        </button>
        <Wordmark className="text-xl" />
      </div>
      <h1 className="mt-3 font-display text-3xl">Profile</h1>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Context Nudge uses to personalise your experience.</p>
      {profile ? (
        <>
          {[
            { title: "Professional", rows: [["Situation", profile.stage], ["Field", profile.industry], ["Specialty", profile.specialty]] },
            { title: "Networking", rows: [["Goal", profile.goal], ["Focus", profile.challenges?.map(challengeDisplay).join(" · ")], ["Location", profile.location], ["Network here", profile.placeTenure]] },
          ].map(({ title, rows }) => (
            <section key={title} className="mt-4">
              <h2 className="border-b border-border pb-1.5 text-base font-semibold">{title}</h2>
              <dl className="mt-1">
                {rows
                  .filter(([, value]) => value?.trim())
                  .map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-baseline gap-x-3 py-1.5">
                      <dt className="min-w-0 break-words text-sm leading-snug text-muted-foreground">{label}</dt>
                      <dd className="min-w-0 break-words text-[15px] leading-snug">{value}</dd>
                    </div>
                  ))}
              </dl>
            </section>
          ))}
          <Link
            to="/onboarding"
            search={{ edit: true }}
            className="mt-3 flex min-h-11 items-center justify-center rounded-2xl border border-border bg-card px-4 py-2 text-sm font-medium text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            Edit profile
          </Link>
        </>
      ) : (
        <section className="mt-5 rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold">No profile saved yet</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Take 30 seconds to tailor your self-introductions, event prep, and follow-up context.
          </p>
          <Link
            to="/onboarding"
            className="mt-4 flex min-h-11 items-center justify-center rounded-2xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            Set up profile
          </Link>
        </section>
      )}

      <section className="mt-6">
        <h2 className="border-b border-border pb-1.5 text-base font-semibold">Settings</h2>
        <GhostButton
          aria-label={dark ? "Dark mode" : "Light mode"}
          onClick={toggle}
          className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 rounded-none border-0 bg-transparent px-0 py-2.5 text-left text-sm font-normal text-foreground"
        >
          <span className="min-w-0 text-muted-foreground">Appearance</span>
          <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <span className="min-w-0 break-words">{dark ? "Dark mode · Switch to light" : "Light mode · Switch to dark"}</span>
            {dark ? <Moon aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" /> : <Sun aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />}
          </span>
        </GhostButton>

        <GhostButton
          aria-label={isDemo ? "Restart demo" : "Try the demo"}
          onClick={loadDemo}
          className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 rounded-none border-0 border-t border-border bg-transparent px-0 py-2.5 text-left text-sm font-normal text-foreground"
        >
          <span className="min-w-0 text-muted-foreground">Demo</span>
          <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <span className="min-w-0 break-words">{isDemo ? "Restart sample demo" : "Walk through sample demo"}</span>
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
          </span>
        </GhostButton>

        <Link
          to="/privacy"
          className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 border-t border-border py-2.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="min-w-0 text-muted-foreground">Privacy</span>
          <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <span className="min-w-0 break-words">Storage & AI notice</span>
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
          </span>
        </Link>

        {!isDemo && (
          <>
            <GhostButton
              aria-label="Send backup to another device"
              onClick={() => void shareBackupToDevice()}
              className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 rounded-none border-0 border-t border-border bg-transparent px-0 py-2.5 text-left text-sm font-normal text-foreground"
            >
              <span className="min-w-0 text-muted-foreground">Handoff</span>
              <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <span className="min-w-0 break-words">Send backup to phone / device</span>
                <Share2 aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
              </span>
            </GhostButton>

            <GhostButton
              aria-label="Export backup"
              onClick={exportBackup}
              className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 rounded-none border-0 border-t border-border bg-transparent px-0 py-2.5 text-left text-sm font-normal text-foreground"
            >
              <span className="min-w-0 text-muted-foreground">Backup</span>
              <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <span className="min-w-0 break-words">Export my notes & data</span>
                <Download aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
              </span>
            </GhostButton>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              aria-label="Restore backup file"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                void handleRestoreFile(file);
              }}
            />

            <GhostButton
              aria-label="Restore backup"
              onClick={() => fileInputRef.current?.click()}
              className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 rounded-none border-0 border-t border-border bg-transparent px-0 py-2.5 text-left text-sm font-normal text-foreground"
            >
              <span className="min-w-0 text-muted-foreground">Restore</span>
              <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <span className="min-w-0 break-words">Restore from backup file</span>
                <Upload aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
              </span>
            </GhostButton>
          </>
        )}

        {!isDemo && (
          <GhostButton
            aria-label="Reset Nudge data"
            onClick={() => {
              setResetError("");
              setResetting(true);
            }}
            className="grid min-h-11 grid-cols-[minmax(0,32fr)_minmax(0,68fr)] items-center gap-x-3 rounded-none border-0 border-t border-border bg-transparent px-0 py-2.5 text-left text-sm font-normal text-destructive"
          >
            <span className="min-w-0 text-muted-foreground">Data</span>
            <span className="min-w-0 break-words">Reset Nudge data</span>
          </GhostButton>
        )}
      </section>

      {exportStatus && (
        <p role={exportIsError ? "alert" : "status"} className={`mt-2 text-xs ${exportIsError ? "text-destructive" : "text-primary"}`}>
          {exportStatus}
        </p>
      )}
      <p className="mt-4 text-xs text-muted-foreground">Saved automatically on this device · Export or restore a backup anytime</p>

      <AlertDialog open={Boolean(pendingRestoreJson)} onOpenChange={(open) => { if (!open) setPendingRestoreJson(null); }}>
        <AlertDialogContent className="w-[calc(100%-2.5rem)] max-w-sm rounded-lg shadow-soft">
          <AlertDialogTitle>Restore from this backup?</AlertDialogTitle>
          <AlertDialogDescription>
            This replaces the current profile, events, people, and notes on this device with the selected backup file.
          </AlertDialogDescription>
          <PrimaryButton
            onClick={() => {
              if (pendingRestoreJson) applyRestore(pendingRestoreJson);
            }}
          >
            Restore backup
          </PrimaryButton>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={resetting} onOpenChange={setResetting}>
        <AlertDialogContent className="w-[calc(100%-2.5rem)] max-w-sm rounded-lg shadow-soft">
          <AlertDialogTitle>Reset all Nudge data?</AlertDialogTitle>
          <AlertDialogDescription>
            This will remove your profile, events, preparation, active event, saved people, conversation notes, relationship memory, reminders, drafts and recorded outcomes from this browser. This can’t be undone.
          </AlertDialogDescription>
          {resetError && <p role="alert" className="text-sm text-destructive">{resetError}</p>}
          <PrimaryButton
            className="bg-destructive text-destructive-foreground"
            onClick={() => {
              if (!actions.reset()) {
                setResetError("Couldn’t reset data in this browser. Your data is still here. Please try again.");
                return;
              }
              document.documentElement.classList.remove("dark");
              setResetting(false);
              void nav({ to: "/" });
            }}
          >
            Reset data
          </PrimaryButton>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </Shell>
  );
}
