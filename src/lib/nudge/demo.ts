import { fallbackPrep } from "./content";
import type { NudgeCard, NudgeState, Profile } from "./types";

export const DEMO_EVENT_ID = "shebuilds-sample";

export const DEMO_STORY = {
  name: "Maya",
  goal: "Have one useful conversation about how AI is changing product work and notice where your interests might fit.",
  startTip: "Start with something you already share: the session, the event, or what’s happening around you.",
  opener: "What brought you to this event?",
  intro: "I’m figuring out my next step around product and fintech, and I’ve been getting more interested in AI product work.",
  questions: ["Are you already working with AI in your product, or mostly exploring it?", "Marta, which product skills become most important when moving an AI prototype into production?"],
  knowBefore: [
    "Prototype → production: Marta will discuss reliability, evaluation, and user trust.",
    "Responsible AI: Daniel will cover guardrails and the balance between experimentation and reliability.",
    "Conversation fuel: listen for one point you agree with, disagree with, or want an example of. You can use it later when networking starts.",
  ],
  firstMove: "Look for a small group with space for another person. Listen for a moment, then join when there’s a natural pause.",
  firstMoveWords: "Mind if I join?",
  note: "Met Lena, who works in fintech product. We talked about my AI project. She said she’d like to see it when it’s ready.",
  discussed: "AI product + fintech",
  interest: "She’d be interested in seeing the project when it’s ready.",
  commitment: "No explicit promise recorded.",
  nextStep: "Share it when you’re ready, if you’d like to.",
  draft: "Hi Lena, it was great meeting you at Product & AI Community Night and talking about fintech and AI product work. I’m still working on the project we discussed — happy to share it once it’s ready.",
  reflection: "Maya found it easier to start conversations immediately after a session than during an unstructured break.",
  worked: "Talking immediately after a session felt easier.",
  nextTime: "Start your first conversation within five minutes of a session ending.",
  deeper: {
    angle: "Your interest in AI gives you an easy way into conversations about how it's changing product work in practice.",
    listenFor: "Listen for one concrete example of where AI reliability became difficult in practice. That gives you something specific to ask about later.",
    whoToLookFor: "Look for someone working in product or AI who seems interested in how AI gets used with real customers.",
    speakerQuestions: [] as string[],
    speakerListen: "",
    exitLine: "Really nice talking. I'm going to look around a bit before the next session.",
    whenToConnect: "Connect when there's a clear reason to continue the conversation later, not just because you met.",
    success: "A good night could simply be one useful conversation and one new idea you want to follow up on.",
  },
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
      startDateTime: "2026-10-22T18:00",
      endDateTime: "2026-10-22T20:30",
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
        secondIsSpeaker: true,
        knowBefore: [...DEMO_STORY.knowBefore],
        startTip: DEMO_STORY.startTip,
        firstMove: DEMO_STORY.firstMove,
        firstMoveWords: DEMO_STORY.firstMoveWords,
        deeper: { ...DEMO_STORY.deeper },
      },
    }],
  };
}