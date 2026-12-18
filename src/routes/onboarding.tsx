import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { CHALLENGES, GOALS, INDUSTRIES, PLACE_TENURES, STAGES, STAGE_HELPERS, cityOptions, replaceChallenge, resolveChallenges, resolveGoal, resolveStage, toggleChallenge, challengeDisplay } from "@/lib/nudge/content";
import type { Profile } from "@/lib/nudge/types";
import { Card, Chip, GhostButton, OptionButton, PrimaryButton, Shell, Wordmark } from "@/components/nudge/ui";

export const Route = createFileRoute("/onboarding")({
  validateSearch: (search: Record<string, unknown>): { edit?: boolean } => search["edit"] === true || search["edit"] === "true" ? { edit: true } : {},
  head: () => ({
    meta: [
      { title: "Set up Nudge" },
      { name: "description", content: "Four quick steps to tailor Nudge to you." },
      { property: "og:title", content: "Set up Nudge" },
      { property: "og:description", content: "Four quick steps to tailor Nudge to you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Onboarding,
});

function Onboarding() {
  const { edit } = Route.useSearch();
  const nav = useNavigate();
  const { isDemo, hydrated, profile, demoJourney } = useNudge();
  const initialized = useRef(false);
  const [step, setStepValue] = useState(0);
  const setStep = (value: number) => { setStepValue(value); if (isDemo && !edit) actions.updateDemoJourney({ onboardingStep: value }); };
  const [p, setP] = useState<Partial<Profile>>({ intro: "" });
  const [goalSelection, setGoalSelection] = useState<string | null>(null);
  const [otherGoal, setOtherGoal] = useState("");
  const [challengeSelections, setChallengeSelections] = useState<string[]>([]);
  const [otherChallenge, setOtherChallenge] = useState("");
  const [pendingChallenge, setPendingChallenge] = useState<string | null>(null);
  const [fieldSelection, setFieldSelection] = useState<string | null>(null);
  const [otherField, setOtherField] = useState("");
  const [specialtyOpen, setSpecialtyOpen] = useState(false);
  const [specialty, setSpecialty] = useState("");
  const [otherStage, setOtherStage] = useState("");
  const [stageSelection, setStageSelection] = useState<string | null | undefined>(undefined);
  const [cityQuery, setCityQuery] = useState("");
  const [location, setLocation] = useState<string | null>(null);
  const [tenure, setTenure] = useState<string | null>(null);
  const [saveError, setSaveError] = useState("");
  useEffect(() => {
    if (!hydrated || (!isDemo && !edit) || !profile || initialized.current) return;
    initialized.current = true;
    setP(profile); setStageSelection(profile.stage == null ? null : STAGES.includes(profile.stage) ? profile.stage : "Other"); setOtherStage(profile.stage ?? ""); setFieldSelection(INDUSTRIES.includes(profile.industry) ? profile.industry : "Other");
    setOtherField(profile.industry); setSpecialty(profile.specialty ?? ""); setSpecialtyOpen(!!profile.specialty);
    setGoalSelection(GOALS.includes(profile.goal) ? profile.goal : "Something else"); setOtherGoal(profile.goal);
    setChallengeSelections((profile.challenges ?? []).map(value => CHALLENGES.includes(value) ? value : "Something else")); setOtherChallenge(profile.challenges?.find(value => !CHALLENGES.includes(value)) ?? ""); setCityQuery(profile.location ?? ""); setLocation(profile.location ?? null); setTenure(profile.placeTenure ?? null);
    setStepValue(edit ? 0 : demoJourney?.onboardingStep ?? 0);
  }, [hydrated, isDemo, edit, profile, demoJourney]);
  useEffect(() => {
    if (isDemo && !edit && initialized.current && profile) actions.setProfile({ ...profile, ...p, location: location ?? "", placeTenure: tenure });
  }, [p, location, tenure, isDemo, edit]);
  const cityMatches = location ? [] : cityOptions(cityQuery);
  const total = 5;
  const Q = ({ children }: { children: React.ReactNode }) => <h1 className="font-display text-[25px] leading-tight sm:text-[27px]">{children}</h1>;

  return (
    <Shell nav={false}>
      <div className="flex items-center justify-between">
        <button onClick={() => (step === 0 ? nav({ to: edit ? "/profile" : "/" }) : setStep(step - 1))} className="-ml-2 rounded-full p-2" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Wordmark className="text-xl" />
        <span className="w-9" />
      </div>
      {step < total && (
        <div className="mt-3 flex gap-1.5">
          {Array.from({ length: total }).map((_, i) => (
            <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= step ? "bg-primary" : "bg-border"}`} />
          ))}
        </div>
      )}

      <div key={step} className="animate-rise mt-5 flex flex-1 flex-col">
        {step === 0 && (
          <>
             <Q>Which best describes where you are professionally right now?</Q>
             <div role="radiogroup" aria-label="Professional situation" className="mt-4 space-y-2">
               {STAGES.map((o) => (
                 <OptionButton key={o} showCheck selected={stageSelection === o} onClick={() => setStageSelection(o)}>
                   <span className="block text-sm font-medium">{o}</span>
                   {STAGE_HELPERS[o] && <span className="mt-0.5 block text-xs text-muted-foreground">{STAGE_HELPERS[o]}</span>}
                 </OptionButton>
               ))}
             </div>
             {stageSelection === "Other" && (
               <div className="mt-3">
                 <label htmlFor="other-stage" className="mb-1.5 block text-sm font-medium">Tell us briefly</label>
                 <input id="other-stage" required maxLength={120} value={otherStage} onChange={(e) => setOtherStage(e.target.value)} className="w-full rounded-2xl border border-border bg-card px-4 py-2.5 outline-none focus:border-primary" />
               </div>
             )}
             <div className="flex-1" />
             <div className="sticky bottom-0 -mx-5 mt-4 bg-gradient-to-t from-background via-background to-transparent px-5 pb-2 pt-3">
               <PrimaryButton disabled={resolveStage(stageSelection, otherStage) === undefined} onClick={() => {
                 const stage = resolveStage(stageSelection, otherStage);
                 if (stage === undefined) return;
                 setP((x) => ({ ...x, stage }));
                 setStep(1);
               }}>Continue</PrimaryButton>
               <GhostButton className="mx-auto mt-1 block w-auto rounded-none border-0 bg-transparent px-3 py-1.5 text-sm text-muted-foreground shadow-none" onClick={() => { setStageSelection(null); setP((x) => ({ ...x, stage: null })); setStep(1); }}>Skip for now</GhostButton>
             </div>
          </>
        )}
        {step === 1 && (
          <>
            <Q>What kind of work do you do, or want to do?</Q>
            <div role="radiogroup" aria-label="Kind of work" className="mt-4 grid grid-cols-2 gap-2">
              {INDUSTRIES.map((o) => (
                <OptionButton key={o} showCheck selected={fieldSelection === o} onClick={() => setFieldSelection(o)}>
                  <span className="block text-sm font-medium leading-snug">{o}</span>
                </OptionButton>
              ))}
            </div>
            {fieldSelection === "Other" && (
              <div className="mt-3">
                <label htmlFor="other-field" className="mb-1.5 block text-sm font-medium">Tell us briefly</label>
                <input id="other-field" required maxLength={60} value={otherField} onChange={(e) => setOtherField(e.target.value)} className="w-full rounded-2xl border border-border bg-card px-4 py-2.5 outline-none focus:border-primary" />
              </div>
            )}
            {specialtyOpen ? (
              <div className="mt-4">
                <label htmlFor="specialty" className="mb-1.5 block text-sm font-medium">Industry or specialty</label>
                <input id="specialty" maxLength={60} value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="Fintech, SaaS, healthcare…" className="w-full rounded-2xl border border-border bg-card px-4 py-2.5 outline-none focus:border-primary" />
              </div>
            ) : (
              <button type="button" onClick={() => setSpecialtyOpen(true)} className="mt-4 flex items-baseline gap-2 self-start py-1 text-sm font-medium text-primary hover:underline">+ Add industry or specialty<span className="text-xs font-normal text-muted-foreground">Optional</span></button>
            )}
            <div className="flex-1" />
            <div className="sticky bottom-0 -mx-5 mt-4 bg-gradient-to-t from-background via-background to-transparent px-5 pb-2 pt-3">
            <PrimaryButton disabled={!fieldSelection || (fieldSelection === "Other" && !otherField.trim())} onClick={() => {
              setP((x) => ({ ...x, industry: fieldSelection === "Other" ? otherField.trim() : fieldSelection ?? "", specialty: specialty.trim() || undefined, exploring: undefined }));
              setStep(2);
            }}>Continue</PrimaryButton>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <Q>What do you want most from networking right now?</Q>
            <div role="radiogroup" aria-label="Primary networking goal" className="mt-4 space-y-2">
              {GOALS.map((o) => (
                <OptionButton key={o} showCheck selected={goalSelection === o} onClick={() => setGoalSelection(o)}>
                  <span className="block text-sm font-semibold">{o}</span>
                </OptionButton>
              ))}
            </div>
            {goalSelection === "Something else" && (
              <div className="mt-3">
                <label htmlFor="other-goal" className="mb-1.5 block text-sm font-medium">Tell us briefly</label>
                <input id="other-goal" required maxLength={120} value={otherGoal} onChange={(e) => setOtherGoal(e.target.value)} className="w-full rounded-2xl border border-border bg-card px-4 py-2.5 outline-none focus:border-primary" />
              </div>
            )}
            <div className="flex-1" />
            <div className="sticky bottom-0 -mx-5 mt-4 bg-gradient-to-t from-background via-background to-transparent px-5 pb-2 pt-3">
            <PrimaryButton disabled={resolveGoal(goalSelection, otherGoal) === undefined} onClick={() => {
              const goal = resolveGoal(goalSelection, otherGoal);
              if (goal === undefined) return;
              setP((x) => ({ ...x, goal }));
              setStep(3);
            }}>Continue</PrimaryButton>
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <Q>What part of networking feels hardest?</Q>
            <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <p>Choose up to 2</p>
              <p role="status" aria-live="polite">{challengeSelections.length > 0 ? `${challengeSelections.length} of 2 selected` : ""}</p>
            </div>
            <div role="group" aria-label="Networking challenges" className="mt-3.5 space-y-2">
              {CHALLENGES.map((o) => (
                <OptionButton key={o} showCheck multiple selected={challengeSelections.includes(o)} onClick={() => {
                  if (!challengeSelections.includes(o) && challengeSelections.length === 2) {
                    setPendingChallenge(o);
                    return;
                  }
                  setChallengeSelections(toggleChallenge(challengeSelections, o));
                  setPendingChallenge(null);
                }}><span className="block text-sm font-medium">{o}</span></OptionButton>
              ))}
            </div>
            {pendingChallenge && (
              <div className="mt-3 space-y-2">
                <p role="alert" className="text-sm font-medium text-primary">Choose up to two for now</p>
                {challengeSelections.map((choice) => (
                  <GhostButton key={choice} onClick={() => {
                    setChallengeSelections(replaceChallenge(challengeSelections, choice, pendingChallenge));
                    setPendingChallenge(null);
                  }}>Replace {choice}</GhostButton>
                ))}
                <GhostButton onClick={() => setPendingChallenge(null)}>Keep current choices</GhostButton>
              </div>
            )}
            {challengeSelections.includes("Something else") && (
              <div className="mt-3">
                <label htmlFor="other-challenge" className="mb-1.5 block text-sm font-medium">Tell us briefly</label>
                <input id="other-challenge" required maxLength={120} value={otherChallenge} onChange={(e) => setOtherChallenge(e.target.value)} className="w-full rounded-2xl border border-border bg-card px-4 py-2.5 outline-none focus:border-primary" />
              </div>
            )}
            <div className="flex-1" />
            <div className="sticky bottom-0 -mx-5 mt-4 bg-gradient-to-t from-background via-background to-transparent px-5 pb-2 pt-3">
              <PrimaryButton disabled={resolveChallenges(edit && challengeSelections.length === 0 ? null : challengeSelections, otherChallenge) === undefined} onClick={() => {
                const challenges = resolveChallenges(edit && challengeSelections.length === 0 ? null : challengeSelections, otherChallenge);
                if (challenges === undefined) return;
                setP((x) => ({ ...x, feeling: "", challenges }));
                setPendingChallenge(null);
                setStep(4);
              }}>Continue</PrimaryButton>
              <GhostButton className="mx-auto mt-1 block w-auto rounded-none border-0 bg-transparent px-3 py-1.5 text-sm text-muted-foreground shadow-none" onClick={() => {
                setChallengeSelections([]);
                setOtherChallenge("");
                setPendingChallenge(null);
                setP((x) => ({ ...x, feeling: "", challenges: null }));
                setStep(4);
              }}>Skip for now</GhostButton>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <Q>Almost done</Q>
            <label htmlFor="location" className="mt-3.5 block text-[15px] font-semibold">Where are you building your network?</label>
            <div className="relative mt-2">
              <input id="location" role="combobox" aria-expanded={cityMatches.length > 0} aria-controls="city-list" autoComplete="off" value={cityQuery} placeholder="Search city, e.g. Warsaw" onChange={(e) => { setCityQuery(e.target.value); setLocation(null); }} className="w-full rounded-2xl border border-border bg-card px-4 py-3 text-[15px] outline-none focus:border-primary" />
              {cityMatches.length > 0 && (
                <ul id="city-list" role="listbox" className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
                  {cityMatches.map((c) => (
                    <li key={c} role="presentation">
                      <GhostButton type="button" role="option" aria-selected={false} onClick={() => { setLocation(c); setCityQuery(c); }} className="rounded-none border-0 px-4 py-2.5 text-left text-[15px] hover:bg-muted">{c === cityQuery.trim() ? `Use “${c}”` : c}</GhostButton>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="mt-4">
              <p className="text-[15px] font-semibold leading-snug">How established is your professional network here?</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Optional</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {PLACE_TENURES.map((t) => (
                  <button key={t} type="button" aria-pressed={tenure === t} onClick={() => setTenure(tenure === t ? null : t)} className={`min-h-10 rounded-2xl border px-3 py-2 text-center text-[13px] font-medium leading-tight transition-colors ${tenure === t ? "border-primary bg-primary text-primary-foreground" : "border-border/70 bg-card hover:border-primary/50"}`}>{t}</button>
                ))}
              </div>
              <button type="button" onClick={() => setTenure(null)} className="mt-1.5 px-1 py-0.5 text-xs text-muted-foreground">Skip</button>
            </div>
            {location && (
              <section aria-label="You're ready" className="animate-rise mt-4 rounded-3xl bg-primary/[0.07] px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-3 w-3" strokeWidth={3} /></span>
                  <h2 className="text-lg font-semibold leading-tight text-foreground">You’re ready</h2>
                </div>
                {[p.stage, p.industry, p.specialty].filter((v) => v && v.trim()).length > 0 && (
                  <p className="mt-1.5 text-sm font-medium leading-snug text-foreground">{[p.stage, p.industry, p.specialty].filter((v): v is string => !!v && !!v.trim()).map((v) => v.charAt(0).toUpperCase() + v.slice(1)).join(" · ")}</p>
                )}
                {p.goal?.trim() && (<div className="mt-2"><p className="text-xs text-muted-foreground">Goal</p><p className="mt-0.5 text-sm leading-snug text-foreground/90">{p.goal}</p></div>)}
                {p.challenges?.length ? (<div className="mt-1.5"><p className="text-xs text-muted-foreground">Focus</p><p className="mt-0.5 text-sm leading-snug text-foreground/90">{p.challenges.map(challengeDisplay).join(" · ")}</p></div>) : null}
              </section>
            )}
            <div className="flex-1" />
            <div className="sticky bottom-0 -mx-5 mt-4 bg-gradient-to-t from-background via-background to-transparent px-5 pb-2 pt-3">
              {saveError && <p role="alert" className="mb-3 text-center text-sm text-muted-foreground">{saveError}</p>}
              <PrimaryButton disabled={!location} onClick={() => {
                if (!location) return;
                if (!actions.setProfile({ ...p, location, placeTenure: tenure } as Profile)) {
                  setSaveError("Couldn’t save on this device. Please try again.");
                  return;
                }
                setSaveError("");
                if (edit) void nav({ to: "/profile" });
                else if (isDemo) void nav({ to: "/" });
                else void nav({ to: "/events/new" });
              }}>{edit ? "Save profile" : isDemo ? "Continue to Maya’s event" : "Add my first event"}</PrimaryButton>
              {!edit && !isDemo && (
                <GhostButton disabled={!location} className="mt-2.5" onClick={() => {
                  if (!location) return;
                  if (!actions.setProfile({ ...p, location, placeTenure: tenure } as Profile)) {
                    setSaveError("Couldn’t save on this device. Please try again.");
                    return;
                  }
                  setSaveError("");
                  void nav({ to: "/conversations", search: {} });
                }}>Record someone I already met</GhostButton>
              )}
              {location && <button type="button" onClick={() => setStep(0)} className="mx-auto mt-2 block px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">Edit answers</button>}
            </div>
          </>
        )}
      </div>
    </Shell>
  );
}
