import { fallbackPrep } from "./content";
import type { NudgeCard, NudgeState, Profile } from "./types";

export const DEMO_EVENT_ID = "shebuilds-sample";

export const DEMO_STORY = {
  name: "Maya",
  goal: "Have one conversation with someone working around AI or product and learn what brought them here.",
  opener: "Hey, I’m Maya. I work in product and I’m exploring AI. What brought you here?",
  intro: "I work in product. I’m figuring out my next move here in Warsaw, with a growing interest in AI.",
  questions: ["What did you think of the last session?", "Are you working with AI in your product already?"],
  firstMove: "After a session ends, say something to one person nearby before everyone disperses.",
  note: "Met Lena, who works in fintech product. We talked about my AI project. She said she’d like to see it when it’s ready.",
  discussed: "AI product + fintech",
  interest: "She’d be interested in seeing the project when it’s ready.",
  commitment: "No explicit promise recorded.",
  nextStep: "Share it when you’re ready, if you’d like to.",
  draft: "Hi Lena, it was great meeting you at Product & AI Community Night and talking about fintech and AI product work. I’m still working on the project we discussed — happy to share it once it’s ready.",
  reflection: "Maya found it easier to start conversations immediately after a session than during an unstructured break.",
  worked: "Talking immediately after a session felt easier.",
  nextTime: "Start your first conversation within five minutes of a session ending.",
};

export const DEMO_GROUP_NUDGES: NudgeCard[] = [
  { action: "Don’t make joining a group your first task. Stay near the next session area and wait for a natural transition when people start moving.", words: "Hey, what did you think of that session?", why: "Start one two-minute conversation." },
  { action: "Look for someone leaving the session on their own. Walk alongside them briefly, with space to leave.", words: "What stood out to you in that session?", why: "Exchange one thought. You don’t need to join a group." },
];
export const DEMO_SMALLER_GROUP: NudgeCard = {
  action: "Move closer to where people are gathering for the next session. You don’t need to approach anyone yet.",
  words: "If someone sits nearby: ‘Hey, is this seat free?’",
  why: "Just get comfortable in the space.",
};

export function createDemoState(): NudgeState {
  const profile: Profile = {
    stage: "In transition",
    industry: "Product",
    exploring: "AI & Data",
    goal: "Explore jobs & career opportunities",
    challenges: ["Joining an existing group", "Following up afterward"],
    location: "Warsaw, Poland",
    feeling: "",
    intro: DEMO_STORY.intro,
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
      topic: "Product; AI; Startups",
      language: "English",
      format: "Two short product demos, a Q&A, and open networking",
      target: "Have 1 real conversation",
      confirmed: true,
      isSample: true,
      steps: 0,
      createdAt: 0,
      prep: {
        ...prep,
        anchors: [DEMO_STORY.intro],
        openers: [DEMO_STORY.opener],
        keepGoing: [...DEMO_STORY.questions],
      },
    }],
  };
}