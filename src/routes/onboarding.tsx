import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { actions } from "@/lib/nudge/store";
import { FEELINGS, GOALS, GOAL_HELPERS, INDUSTRIES, INDUSTRY_HELPERS, STAGES, STAGE_HELPERS, fallbackIntros, professionalContext, resolveGoal, resolveStage } from "@/lib/nudge/content";
import { ai } from "@/lib/nudge/ai.functions";
import type { Profile } from "@/lib/nudge/types";
import { Card, Chip, GhostButton, OptionButton, PrimaryButton, Shell, Wordmark } from "@/components/nudge/ui";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Set up Nudge" },
      { name: "description", content: "Five quick taps to tailor Nudge to you." },
      { property: "og:title", content: "Set up Nudge" },
      { property: "og:description", content: "Five quick taps to tailor Nudge to you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Onboarding,
});

function Onboarding() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Partial<Profile>>({ intro: "" });
  const [goalSelection, setGoalSelection] = useState<string | null>(null);
  const [otherGoal, setOtherGoal] = useState("");
  const [fieldSelection, setFieldSelection] = useState<string | null>(null);
  const [otherField, setOtherField] = useState("");
  const [exploring, setExploring] = useState<string | null>(null);
  const [otherStage, setOtherStage] = useState("");
  const [stageSelection, setStageSelection] = useState<string | null | undefined>(undefined);
  const [gen, setGen] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);

  const pick = (k: keyof Profile, v: string) => {
    setP((x) => ({ ...x, [k]: v }));
    setTimeout(() => setStep((s) => s + 1), 180);
  };

  const generate = async () => {
    setLoading(true);
    setGen(fallbackIntros(p));
    const r = await ai<{ items: string[] }>("intros", `${professionalContext(p.stage)}; field: ${p.industry}; goal: ${p.goal}.`);
    if (r?.items?.length) setGen(r.items.slice(0, 3));
    setLoading(false);
  };

  const total = 5;
  const Q = ({ children }: { children: React.ReactNode }) => <h1 className="font-display text-[28px] leading-tight">{children}</h1>;

  return (
    <Shell nav={false}>
      <div className="flex items-center justify-between">
        <button onClick={() => (step === 0 ? nav({ to: "/" }) : setStep(step - 1))} className="-ml-2 rounded-full p-2" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Wordmark className="text-xl" />
        <span className="w-9" />
      </div>
      {step < total && (
        <div className="mt-5 flex gap-1.5">
          {Array.from({ length: total }).map((_, i) => (
            <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= step ? "bg-primary" : "bg-border"}`} />
          ))}
        </div>
      )}

      <div key={step} className="animate-rise mt-8 flex flex-1 flex-col">
        {step === 0 && (
          <>
             <Q>Which best describes where you are professionally right now?</Q>
             <div role="radiogroup" aria-label="Professional situation" className="mt-6 space-y-2.5">
               {STAGES.map((o) => (
                 <OptionButton key={o} showCheck selected={stageSelection === o} onClick={() => setStageSelection(o)}>
                   <span className="block font-medium">{o}</span>
                   {STAGE_HELPERS[o] && <span className="mt-1 block text-sm text-muted-foreground">{STAGE_HELPERS[o]}</span>}
                 </OptionButton>
               ))}
             </div>
             {stageSelection === "Other" && (
               <div className="mt-4">
                 <label htmlFor="other-stage" className="mb-2 block text-sm font-medium">Tell us briefly</label>
                 <input id="other-stage" required maxLength={120} value={otherStage} onChange={(e) => setOtherStage(e.target.value)} className="w-full rounded-2xl border border-border bg-card px-4 py-3 outline-none focus:border-primary" />
               </div>
             )}
             <GhostButton className="mt-4 w-auto self-center rounded-none border-0 bg-transparent px-3 py-2 text-sm text-muted-foreground shadow-none" onClick={() => { setStageSelection(null); setP((x) => ({ ...x, stage: null })); setStep(1); }}>Skip for now</GhostButton>
             <div className="flex-1" />
             <PrimaryButton className="mt-5" disabled={resolveStage(stageSelection, otherStage) === undefined} onClick={() => {
               const stage = resolveStage(stageSelection, otherStage);
               if (stage === undefined) return;
               setP((x) => ({ ...x, stage }));
               setStep(1);
             }}>Continue</PrimaryButton>
          </>
        )}
        {step === 1 && (
          <>
            <Q>What's your main field?</Q>
            <div role="radiogroup" aria-label="Main field" className="mt-6 grid grid-cols-2 gap-2.5">
              {INDUSTRIES.map((o) => (
                <OptionButton key={o} showCheck selected={fieldSelection === o} onClick={() => { setFieldSelection(o); if (exploring === o) setExploring(null); }}>
                  <span className="block text-sm font-medium leading-snug">{o}</span>
                  {INDUSTRY_HELPERS[o] && <span className="mt-0.5 block text-xs text-muted-foreground">{INDUSTRY_HELPERS[o]}</span>}
                </OptionButton>
              ))}
            </div>
            {fieldSelection === "Other" && (
              <div className="mt-4">
                <label htmlFor="other-field" className="mb-2 block text-sm font-medium">Tell us briefly</label>
                <input id="other-field" required maxLength={60} value={otherField} onChange={(e) => setOtherField(e.target.value)} placeholder="e.g. Urban planning" className="w-full rounded-2xl border border-border bg-card px-4 py-3 outline-none focus:border-primary" />
              </div>
            )}
            {fieldSelection && fieldSelection !== "Other" && (
              <div className="mt-6">
                <p className="text-sm font-medium">Exploring another field?</p>
                <p className="text-xs text-muted-foreground">Optional — choose one</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {INDUSTRIES.filter((o) => o !== fieldSelection && o !== "Other").map((o) => (
                    <Chip key={o} selected={exploring === o} onClick={() => setExploring(exploring === o ? null : o)}>{o}</Chip>
                  ))}
                </div>
              </div>
            )}
            <div className="flex-1" />
            <PrimaryButton className="mt-6" disabled={!fieldSelection || (fieldSelection === "Other" && !otherField.trim())} onClick={() => {
              setP((x) => ({ ...x, industry: fieldSelection === "Other" ? otherField.trim() : fieldSelection!, exploring: exploring ?? undefined }));
              setStep(2);
            }}>Continue</PrimaryButton>
          </>
        )}
        {step === 2 && (
          <>
            <Q>What are you hoping networking will lead to right now?</Q>
            <div role="radiogroup" aria-label="Primary networking goal" className="mt-6 space-y-2.5">
              {GOALS.map((o) => (
                <OptionButton key={o} showCheck selected={goalSelection === o} onClick={() => setGoalSelection(o)}>
                  <span className="block font-semibold">{o}</span>
                  {GOAL_HELPERS[o] && <span className="mt-1 block text-sm text-muted-foreground">{GOAL_HELPERS[o]}</span>}
                </OptionButton>
              ))}
            </div>
            {goalSelection === "Something else" && (
              <div className="mt-4">
                <label htmlFor="other-goal" className="mb-2 block text-sm font-medium">Tell us briefly</label>
                <input id="other-goal" required maxLength={120} value={otherGoal} onChange={(e) => setOtherGoal(e.target.value)} className="w-full rounded-2xl border border-border bg-card px-4 py-3 outline-none focus:border-primary" />
              </div>
            )}
            <div className="flex-1" />
            <PrimaryButton className="mt-6" disabled={resolveGoal(goalSelection, otherGoal) === undefined} onClick={() => {
              const goal = resolveGoal(goalSelection, otherGoal);
              if (goal === undefined) return;
              setP((x) => ({ ...x, goal }));
              setStep(3);
            }}>Continue</PrimaryButton>
          </>
        )}
        {step === 3 && (
          <>
            <Q>How do professional events usually feel for you?</Q>
            <div className="mt-6 space-y-2.5">{FEELINGS.map((o) => <OptionButton key={o} selected={p.feeling === o} onClick={() => pick("feeling", o)}>{o}</OptionButton>)}</div>
          </>
        )}
        {step === 4 && (
          <>
            <Q>When someone asks “What do you do?”, what do you usually say?</Q>
            <textarea
              value={p.intro}
              onChange={(e) => setP({ ...p, intro: e.target.value })}
              rows={3}
              placeholder="e.g. “I’m studying data science at unimelb and interested in climate tech.”"
              className="mt-6 w-full resize-none rounded-2xl border border-border bg-card px-4 py-3.5 text-[15px] outline-none focus:border-primary"
            />
            {!gen && (
              <button onClick={generate} className="mt-3 inline-flex items-center gap-2 self-start rounded-full bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary">
                <Sparkles className="h-4 w-4" /> I don't have a good one yet — suggest 3
              </button>
            )}
            {gen && (
              <div className="mt-4 space-y-2">
                <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">Tap one to use it {loading && <Loader2 className="h-3 w-3 animate-spin" />}</p>
                {gen.map((g) => <OptionButton key={g} selected={p.intro === g} onClick={() => setP({ ...p, intro: g })}>{g}</OptionButton>)}
              </div>
            )}
            <div className="flex-1" />
            <PrimaryButton className="mt-6" disabled={!p.intro?.trim()} onClick={() => setStep(5)}>Continue</PrimaryButton>
          </>
        )}
        {step === 5 && (
          <>
            <Q>You're all set.</Q>
            <Card className="mt-6 space-y-3">
               {[["Where you are", p.stage ?? "Not specified"], ["Field", p.industry], ["Goal", p.goal], ["Your line", `“${p.intro}”`]].map(([k, v]) => (
                <div key={k}><p className="text-xs uppercase tracking-wider text-muted-foreground">{k}</p><p className="text-[15px]">{v}</p></div>
              ))}
            </Card>
            <p className="mt-6 font-display text-xl leading-snug text-primary">You don't need to work the room. You only need one or two good conversations.</p>
            <div className="flex-1" />
            <PrimaryButton className="mt-8" onClick={() => { actions.setProfile(p as Profile); nav({ to: "/events/new" }); }}>Add your first event</PrimaryButton>
          </>
        )}
      </div>
    </Shell>
  );
}
