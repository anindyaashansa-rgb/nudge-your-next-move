import { fallbackPrep } from "./content";
import type { NudgeState, Profile } from "./types";

export const DEMO_EVENT_ID = "shebuilds-sample";

export function createDemoState(): NudgeState {
  const profile: Profile = {
    stage: "In transition",
    industry: "Product",
    exploring: "AI & Data",
    goal: "Explore jobs & career opportunities",
    challenges: ["Joining an existing group", "Following up afterward"],
    location: "Warsaw, Poland",
    feeling: "",
    intro: "",
  };
  const prep = fallbackPrep(profile, "Meetup");
  return {
    profile,
    activeEventId: DEMO_EVENT_ID,
    events: [{
      id: DEMO_EVENT_ID,
      name: "Product & AI Community Night",
      type: "Meetup",
      dateText: "Thursday, 22 October 2026 · 18:00–20:30",
      venue: "Studio Nowa · fictional community space, Warsaw, Poland",
      topic: "Building useful AI products, product discovery, and career paths in product",
      language: "English",
      format: "Two short product demos, a Q&A, and open networking",
      target: "Have 1 real conversation",
      confirmed: true,
      isSample: true,
      steps: 0,
      createdAt: 0,
      prep: {
        ...prep,
        openers: [
          "What did you think of the AI product demos?",
          "What brought you to Product & AI Community Night?",
          "Are you working in product, or exploring it too?",
        ],
        keepGoing: [
          "How does your team decide whether a product really needs AI?",
          "What helped you find your first product opportunity in Warsaw?",
        ],
      },
    }],
  };
}